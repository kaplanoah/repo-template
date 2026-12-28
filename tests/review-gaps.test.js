import test from "node:test";
import assert from "node:assert/strict";
import { findReviewGaps } from "../scripts/review-gaps.js";
import { createFakeGitHub } from "./fake-github.js";

/** @param {{ secrets?: string[], variables?: Record<string, string> }} world */
function findGaps({ secrets = [], variables = {} }) {
  const github = createFakeGitHub();
  for (const name of secrets) github.setSecret(name);
  for (const [name, value] of Object.entries(variables)) github.setVariable(name, value);
  return findReviewGaps(github.api, "someone/project");
}

test("a reviewer with its secret leaves no gap", async () => {
  assert.deepEqual(await findGaps({ secrets: ["CLAUDE_CODE_OAUTH_TOKEN"] }), []);
  assert.deepEqual(await findGaps({ secrets: ["ANTHROPIC_API_KEY"] }), []);
  const variables = { TRUSTED_REVIEW_DEFAULT_PROVIDER: "codex" };
  assert.deepEqual(await findGaps({ secrets: ["TRUSTED_REVIEW_OPENAI_API_KEY"], variables }), []);
});

test("a missing secret is a gap, also when only the other reviewer has one", async () => {
  assert.match((await findGaps({})).join(), /CLAUDE_CODE_OAUTH_TOKEN isn't set/);
  const variables = { TRUSTED_REVIEW_DEFAULT_PROVIDER: "codex" };
  const gaps = await findGaps({ secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], variables });
  assert.match(gaps.join(), /TRUSTED_REVIEW_OPENAI_API_KEY isn't set/);
});

test("only the exact choice to go without reviews is accepted", async () => {
  assert.deepEqual(await findGaps({ variables: { AUTOMATED_REVIEW: "off" } }), []);
  for (const value of ["", "on", "OFF", "false"]) {
    assert.equal((await findGaps({ variables: { AUTOMATED_REVIEW: value } })).length, 2, value);
  }
});

test("an unknown reviewer is a gap", async () => {
  const variables = { TRUSTED_REVIEW_DEFAULT_PROVIDER: "other" };
  assert.match((await findGaps({ variables })).join(), /claude or codex/);
});
