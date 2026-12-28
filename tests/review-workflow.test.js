import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { labels } from "../settings/github.js";

const workflow = readFileSync(".github/workflows/review.yml", "utf8");

/**
 * The script of one step, as GitHub hands it to Bash.
 * @param {string} name
 */
function readStepScript(name) {
  const [, step = ""] = workflow.split(`      - name: ${name}\n`);
  const [, script = ""] = /^ {8}run: \|\n((?: {10}.*\n|\n)+)/m.exec(step) ?? [];
  assert.notEqual(script, "", `no step called ${name} runs a script`);
  return script.replace(/^ {10}/gm, "");
}

/**
 * @param {string} name
 * @param {Record<string, string>} env
 * @param {string} [folder] Where it runs.
 */
function runStep(name, env, folder) {
  const { status, stdout, stderr } = spawnSync(
    "bash",
    ["-e", "-o", "pipefail", "-c", readStepScript(name)],
    { cwd: folder, env: { PATH: process.env.PATH, ...env }, encoding: "utf8" },
  );
  return { status, output: stdout + stderr };
}

/** @param {string} token */
const checkToken = (token) =>
  runStep("Check the token's shape", { CLAUDE_CODE_OAUTH_TOKEN: token });

/**
 * Runs the step that decides who reviews a pull request, with a stand-in for `gh`.
 * @param {Record<string, string>} pullRequest
 */
function decideReviewer(pullRequest) {
  const folder = mkdtempSync(join(tmpdir(), "review-"));
  const outputs = join(folder, "outputs");
  const summary = join(folder, "summary");
  for (const path of [outputs, summary]) writeFileSync(path, "");
  const gh = `#!/bin/bash\nif [ "$1" = api ]; then echo "$CHANGED"; else echo "$HEAD"; fi\n`;
  writeFileSync(join(folder, "gh"), gh, { mode: 0o755 });
  const result = runStep(
    "Check whether this PR can be reviewed by automation",
    {
      PATH: `${folder}:${process.env.PATH}`,
      AUTOMATED_REVIEW: "",
      IS_DRAFT: "false",
      AUTHOR: "owner",
      HEAD_REPO: "owner/project",
      REPO: "owner/project",
      PR: "7",
      HEAD: "newest",
      CHANGED: "README.md",
      BASE: "main",
      DEFAULT_BRANCH: "main",
      GITHUB_OUTPUT: outputs,
      GITHUB_STEP_SUMMARY: summary,
      ...pullRequest,
    },
    folder,
  );
  return {
    ...result,
    outputs: readFileSync(outputs, "utf8"),
    summary: readFileSync(summary, "utf8"),
  };
}

/** @param {Record<string, string>} results */
const finish = (results) =>
  runStep("Require the selected review to succeed", {
    SELECTION: "success",
    CLAUDE: "skipped",
    CODEX: "skipped",
    ...results,
  }).status;

test("the public log says nothing about a review token that looks right", () => {
  assert.deepEqual(checkToken("sk-ant-oat01-" + "x".repeat(30)), { status: 0, output: "" });
});

test("a review token pasted wrong is refused, without a word about its length", () => {
  for (const token of ["sk-ant-oat01-xx xx", "sk-ant-oat01-xx\nxx", "some-other-token"]) {
    const { status, output } = checkToken(token);
    assert.equal(status, 1);
    assert.match(output, /^::error::CLAUDE_CODE_OAUTH_TOKEN (has spaces|doesn't start)/);
    assert.ok(!output.includes(String(token.length)) && !output.includes(token));
  }
});

test("without a token, the review fails and says how to set one", () => {
  const check = (/** @type {string} */ token) =>
    runStep("Check whether Claude is configured", {
      CLAUDE_CODE_OAUTH_TOKEN: token,
      ANTHROPIC_API_KEY: "",
    });
  const { status, output } = check("");
  assert.equal(status, 1);
  assert.match(output, /^::error::Nothing was reviewed.*docs\/setup\.md/);
  assert.equal(check("a-token").status, 0);
});

test("automation reviews an ordinary pull request", () => {
  const { status, outputs } = decideReviewer({});
  assert.deepEqual({ status, outputs }, { status: 0, outputs: "automation_reviews=true\n" });
});

test("the owner reviews what automation can't", () => {
  assert.equal(decideReviewer({ AUTHOR: "dependabot[bot]" }).outputs, "owner_reviews=true\n");
  assert.equal(decideReviewer({ HEAD_REPO: "someone/fork" }).outputs, "owner_reviews=true\n");
  for (const path of [".github/workflows/review.yml", "scripts/review-provider.js"]) {
    const { outputs } = decideReviewer({ CHANGED: `README.md\n${path}` });
    assert.equal(outputs, "owner_reviews=true\n");
  }
});

test("a draft fails, so nobody takes a pass for a review", () => {
  const { status, output, outputs } = decideReviewer({ IS_DRAFT: "true" });
  assert.equal(status, 1);
  assert.match(output, /^::error::A draft isn't reviewed/);
  assert.equal(outputs, "");
});

test("only the owner's setting turns reviews off, and the run says so", () => {
  const off = decideReviewer({ AUTOMATED_REVIEW: "off", IS_DRAFT: "true" });
  assert.equal(off.outputs, "provider=none\n");
  assert.match(off.output, /^::warning::Nothing was reviewed/);
  assert.match(off.summary, /^Nothing was reviewed/);
  assert.equal(decideReviewer({ AUTOMATED_REVIEW: "no" }).outputs, "automation_reviews=true\n");
});

test("the required check passes only for a finished review, or the owner's own decision", () => {
  assert.equal(finish({ PROVIDER: "claude", CLAUDE: "success" }), 0);
  assert.equal(finish({ PROVIDER: "codex", CODEX: "success" }), 0);
  assert.equal(finish({ PROVIDER: "none" }), 0);
  assert.notEqual(finish({ PROVIDER: "claude", CLAUDE: "failure" }), 0);
  assert.notEqual(finish({ PROVIDER: "claude" }), 0);
  assert.notEqual(finish({ PROVIDER: "" }), 0);
  assert.notEqual(finish({ PROVIDER: "", SELECTION: "failure" }), 0);
  assert.notEqual(finish({ PROVIDER: "claude", CLAUDE: "cancelled" }), 0);
  assert.notEqual(finish({ PROVIDER: "", SELECTION: "cancelled" }), 0);
});

test("the required check runs even when its run was cancelled, because a skipped one would pass", () => {
  const [, job = ""] = workflow.split("\n  review:\n");
  assert.match(job, /^ {4}if: \$\{\{ always\(\) \}\}$/m);
});

test("a pull request into another branch fails, because its pass would follow it to main", () => {
  const { status, output, outputs } = decideReviewer({ BASE: "other" });
  assert.equal(status, 1);
  assert.match(output, /^::error::Only a pull request into main is reviewed/);
  assert.equal(outputs, "");
});

test("the owner's label counts only in the run it starts", () => {
  const label = (/** @type {Record<string, string>} */ event) =>
    runStep("Require the owner's label where automation can't review", {
      ACTION: "labeled",
      LABEL: "reviewed-by-owner",
      SENDER: "owner",
      OWNER: "owner",
      HEAD: "abcdef1234",
      GITHUB_OUTPUT: "/dev/null",
      GITHUB_STEP_SUMMARY: "/dev/null",
      ...event,
    });
  assert.equal(label({}).status, 0);
  /** @type {Record<string, string>[]} */
  const others = [
    { ACTION: "synchronize", LABEL: "" },
    { ACTION: "unlabeled" },
    { LABEL: "bug" },
    { SENDER: "member" },
  ];
  for (const event of others) {
    const { status, output } = label(event);
    assert.equal(status, 1);
    assert.match(output, /^::error::.*reads commit abcdef1, then adds the label reviewed-by-owner/);
  }
});

test("the settings create the owner's label", () => {
  assert.ok(labels.some(({ name }) => name === "reviewed-by-owner"));
});

test("no other workflow has a job that could pass as the required review", () => {
  const names = readdirSync(".github/workflows").filter((name) =>
    /^ {2}review:|^ {4}name: ["']?review["']?$/m.test(
      readFileSync(join(".github/workflows", name), "utf8"),
    ),
  );
  assert.deepEqual(names, ["review.yml"]);
});
