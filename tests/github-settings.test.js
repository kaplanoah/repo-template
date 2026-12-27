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
    ["failed   Dependabot alerts"],
  );
  assert.ok(lines.includes("           Refused (HTTP 403)"));
  assert.ok(lines.includes('changed  Ruleset "Protect main"'));
});

test("differences ignore GitHub's own fields and the order of a list", () => {
  assert.deepEqual(findDifferences({ a: [1, { b: 2 }] }, { a: [{ b: 2, c: 3 }, 1], d: 4 }), []);
  assert.deepEqual(findDifferences({ a: { b: true } }, null), ["a.b: not set, should be true"]);
  assert.deepEqual(findDifferences({ a: [1] }, { a: [1, 1] }), ["a: has extra 1"]);
  assert.deepEqual(findDifferences({ a: [] }, {}), []);
});
