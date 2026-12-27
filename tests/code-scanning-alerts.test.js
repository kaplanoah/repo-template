import test from "node:test";
import assert from "node:assert/strict";
import { listAlerts } from "../scripts/code-scanning-alerts.js";
import { createFakeRepository } from "./fake-repository.js";

const ALERT = {
  number: 3,
  rule: { id: "js/xss", severity: "error", security_severity_level: "high" },
  most_recent_instance: { location: { path: "worker/src/answer.js", start_line: 12 } },
};

const OTHER = { number: 4, rule: { id: "js/unused", severity: "warning" } };

test("alerts are listed for main, or for a pull request's head", async () => {
  const query = "/code-scanning/alerts?tool_name=CodeQL&state=open&ref=";
  const { github } = createFakeRepository({
    [`${query}refs/heads/main`]: [ALERT, OTHER],
    [`${query}refs/pull/8/head`]: [],
  });
  assert.deepEqual(await listAlerts(github, ""), {
    summary: "2 open CodeQL alerts on refs/heads/main: 1 high, 1 warning",
    details: "#3 high js/xss worker/src/answer.js:12\n#4 warning js/unused unknown file:?",
  });
  assert.deepEqual(await listAlerts(github, "8"), {
    summary: "0 open CodeQL alerts on refs/pull/8/head",
    details: "",
  });
});

test("anything but a number is refused", async () => {
  const { github } = createFakeRepository({});
  await assert.rejects(listAlerts(github, "8&state=closed"), /isn't a pull request's number/);
});
