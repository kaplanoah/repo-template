import test from "node:test";
import assert from "node:assert/strict";
import { trackProblem } from "../scripts/problem-issue.js";
import { describeDeploy, describeOutage } from "../scripts/reports.js";
import { createFakeRepository } from "./fake-repository.js";

const RUN_URL = "https://github.com/owner/name/actions/runs/1";
const ISSUES = "/issues?state=open";
const OUTAGE = describeOutage("/health answered 500", RUN_URL);
const WORKFLOW = { login: "github-actions[bot]" };
const RECOVERY = describeOutage(null, RUN_URL);

test("a new problem opens one issue that says what's wrong", async () => {
  const { github, writes } = createFakeRepository({ [ISSUES]: [] });
  await trackProblem(github, OUTAGE);
  assert.deepEqual(
    writes.map(({ method, path }) => `${method} ${path}`),
    ["POST /issues"],
  );
  assert.equal(writes[0].body.title, OUTAGE.title);
  assert.match(writes[0].body.body, /answered 500/);
});

test("a lasting problem keeps its issue, even behind a page of others", async () => {
  const others = Array.from({ length: 100 }, (_, index) => ({ number: index, title: "Other" }));
  const { github, writes } = createFakeRepository({
    [ISSUES]: [...others, { number: 700, title: OUTAGE.title, user: WORKFLOW }],
  });
  await trackProblem(github, OUTAGE);
  assert.deepEqual(writes, []);
});

test("someone else's issue with the same title neither hides a problem nor gets closed", async () => {
  for (const user of [{ login: "someone" }, null]) {
    const answers = { [ISSUES]: [{ number: 7, title: OUTAGE.title, user }] };
    const during = createFakeRepository(answers);
    await trackProblem(during.github, OUTAGE);
    assert.deepEqual(
      during.writes.map(({ method, path }) => `${method} ${path}`),
      ["POST /issues"],
    );
    const after = createFakeRepository(answers);
    await trackProblem(after.github, RECOVERY);
    assert.deepEqual(after.writes, []);
  }
});

test("a pull request with the same title isn't the issue", async () => {
  const { github, writes } = createFakeRepository({
    [ISSUES]: [{ number: 7, title: OUTAGE.title, user: WORKFLOW, pull_request: {} }],
  });
  await trackProblem(github, RECOVERY);
  assert.deepEqual(writes, []);
});

test("a problem that's over closes its issue and says so", async () => {
  const { github, writes } = createFakeRepository({
    [ISSUES]: [{ number: 7, title: OUTAGE.title, user: WORKFLOW }],
  });
  await trackProblem(github, RECOVERY);
  assert.deepEqual(writes, [
    { method: "POST", path: "/issues/7/comments", body: { body: RECOVERY.recovery } },
    { method: "PATCH", path: "/issues/7", body: { state: "closed", state_reason: "completed" } },
  ]);
});

test("a deploy's report names its commit, and is a problem only when it failed", () => {
  assert.equal(describeDeploy(true, "abc123", RUN_URL).failure, null);
  assert.match(describeDeploy(true, "abc123", RUN_URL).recovery, /abc123/);
  assert.match(String(describeDeploy(false, "abc123", RUN_URL).failure), /Deploying abc123/);
});
