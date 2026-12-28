import test from "node:test";
import assert from "node:assert/strict";
import { findDifferences } from "../scripts/find-differences.js";
import { listSteps } from "../scripts/setting-steps.js";
import { syncSettings } from "../scripts/sync-settings.js";
import { createFakeGitHub } from "./fake-github.js";

const steps = listSteps("someone/project");

/** A repository that already has every setting. */
async function createSettledGitHub() {
  const github = createFakeGitHub();
  github.setSecret("CLAUDE_CODE_OAUTH_TOKEN");
  await syncSettings(steps, github.api, true);
  github.writes.length = 0;
  return github;
}

test("comparing a new repository finds every step and changes nothing", async () => {
  const github = createFakeGitHub();
  const { lines, isMatching } = await syncSettings(steps, github.api, false);
  assert.equal(isMatching, false);
  assert.equal(lines.filter((line) => line.startsWith("differs")).length, steps.length);
  assert.deepEqual(github.writes, []);
});

test("applying fixes everything, and a second run changes nothing", async () => {
  const github = createFakeGitHub();
  github.setSecret("CLAUDE_CODE_OAUTH_TOKEN");
  const first = await syncSettings(steps, github.api, true);
  assert.equal(first.isMatching, true, first.lines.join("\n"));
  github.writes.length = 0;
  const second = await syncSettings(steps, github.api, true);
  assert.deepEqual(
    second.lines,
    steps.map(({ name }) => `ok       ${name}`),
  );
  assert.deepEqual(github.writes, []);
});

test("only the repository's own workflows that are off get turned on", async () => {
  const github = createFakeGitHub();
  const { lines } = await syncSettings(steps, github.api, true);
  assert.ok(
    lines.includes("           .github/workflows/watch.yml: disabled_fork, should be active"),
  );
  assert.deepEqual(
    github.writes.filter((write) => write.includes("/actions/workflows/")),
    ["PUT repos/someone/project/actions/workflows/2/enable"],
  );
});

test("a repository where Actions was never turned on is told where to do it", async () => {
  const github = createFakeGitHub();
  const { lines, isMatching } = await syncSettings(
    steps,
    async (method, path, body) =>
      path.includes("/actions/workflows") ? { workflows: [] } : github.api(method, path, body),
    true,
    async () => {},
  );
  assert.equal(isMatching, false);
  assert.ok(lines.includes("           none are on: turn them on in the Actions tab"));
});

test("a repository where nothing reviews pull requests isn't finished, and is told what to do", async () => {
  const { lines, isMatching } = await syncSettings(steps, createFakeGitHub().api, true);
  assert.equal(isMatching, false);
  const reason = lines[lines.indexOf("failed   Automated reviews") + 1];
  assert.match(reason, /gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo someone\/project/);
});

test("another branch that can use production is found and removed", async () => {
  const github = await createSettledGitHub();
  github.allowBranch("*");
  const compared = await syncSettings(steps, github.api, false);
  assert.match(compared.lines.join("\n"), /the branch \* is allowed too/);
  assert.equal((await syncSettings(steps, github.api, true)).isMatching, true);
  assert.equal((await syncSettings(steps, github.api, false)).isMatching, true);
});

test("a weakened ruleset is found and restored in place", async () => {
  const github = await createSettledGitHub();
  github.changeRuleset((ruleset) => {
    ruleset.bypass_actors = [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "always" }];
  });
  const compared = await syncSettings(steps, github.api, false);
  assert.match(compared.lines.join("\n"), /bypass_actors: has extra/);
  assert.equal((await syncSettings(steps, github.api, true)).isMatching, true);
  assert.deepEqual(
    github.writes.map((write) => write.split(" ")[0]),
    ["PUT"],
  );
});

test("one refused setting is reported, and the rest still apply", async () => {
  const github = createFakeGitHub();
  const { lines, isMatching } = await syncSettings(
    steps,
    (method, path, body) => {
      if (path.endsWith("/vulnerability-alerts")) throw new Error("Refused (HTTP 403)");
      return github.api(method, path, body);
    },
    true,
  );
  assert.equal(isMatching, false);
  assert.deepEqual(
    lines.filter((line) => line.startsWith("failed")),
    ["failed   Dependabot alerts", "failed   Automated reviews"],
  );
  assert.ok(lines.includes("           Refused (HTTP 403)"));
  assert.ok(lines.includes('changed  Ruleset "Protect main"'));
});

/**
 * Applies one setting whose new value shows only after `staleReads` reads of the old one.
 * @param {number} staleReads
 */
async function applyWithStaleReads(staleReads) {
  let isApplied = false;
  let pauses = 0;
  /** @type {import("../scripts/setting-steps.js").Step} */
  const step = {
    name: "Slow to show",
    check: async () => (isApplied && staleReads-- <= 0 ? [] : ["old value"]),
    apply: async () => {
      isApplied = true;
    },
  };
  const api = createFakeGitHub().api;
  const result = await syncSettings([step], api, true, async () => pauses++);
  return { ...result, pauses };
}

test("a change that GitHub is slow to show counts as applied", async () => {
  const { lines, isMatching, pauses } = await applyWithStaleReads(2);
  assert.equal(isMatching, true);
  assert.equal(lines[0], "changed  Slow to show");
  assert.equal(pauses, 2);
});

test("a change that never shows is reported after a few tries", async () => {
  const { lines, isMatching, pauses } = await applyWithStaleReads(Infinity);
  assert.equal(isMatching, false);
  assert.deepEqual(lines, ["differs  Slow to show", "           old value"]);
  assert.equal(pauses, 5);
});

test("differences ignore GitHub's own fields and the order of a list", () => {
  assert.deepEqual(findDifferences({ a: [1, { b: 2 }] }, { a: [{ b: 2, c: 3 }, 1], d: 4 }), []);
  assert.deepEqual(findDifferences({ a: { b: true } }, null), ["a.b: not set, should be true"]);
  assert.deepEqual(findDifferences({ a: [1] }, { a: [1, 1] }), ["a: has extra 1"]);
  assert.deepEqual(findDifferences({ a: [] }, {}), []);
});
