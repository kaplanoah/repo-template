import test from "node:test";
import assert from "node:assert/strict";
import { requestAlerts } from "../scripts/requested-alerts.js";
import { sealText } from "../scripts/sealed-text.js";

const RUNS = "repos/owner/name/actions/workflows/code-scanning.yml/runs?per_page=20";
const DETAILS = "1 open CodeQL alerts\n#3 high js/xss worker/src/answer.js:12";

/**
 * GitHub with one old run, where a request starts one from another session and then its own.
 * @param {(readerKey: string) => string} writeLog
 */
function createFakeActions(writeLog) {
  const runs = [{ id: 1, status: "completed" }];
  /** @type {Map<string, string>} */
  const logs = new Map([["1", "an old log"]]);
  /** @type {any[]} */
  const requests = [];
  /** @type {import("../scripts/setting-steps.js").Api} */
  const api = async (method, path, body) => {
    if (method === "POST") {
      requests.push(body);
      runs.unshift({ id: 3, status: "queued" }, { id: 2, status: "completed" });
      logs.set("2", "2027-01-01T00:00:00Z sealed:AAAA.AAAA.AAAA.AAAA");
      logs.set("3", writeLog(requests[0].inputs.reader_key));
      return {};
    }
    if (path === RUNS) return { workflow_runs: runs };
    return { jobs: [{ id: path.split("/").at(-2) }] };
  };
  return {
    requests,
    options: {
      repository: "owner/name",
      pull: "12",
      api,
      readText: async (/** @type {string} */ path) => logs.get(path.split("/").at(-2) ?? "") ?? "",
      pause: async () => {
        if (runs.length > 1) runs[0] = { id: 3, status: "completed" };
      },
    },
  };
}

test("only the one who asked can read the details, from a log that doesn't show them", async () => {
  let log = "";
  const { requests, options } = createFakeActions((readerKey) => {
    log = `2027-01-01T00:00:00Z ${sealText(DETAILS, readerKey)}\n2027-01-01T00:00:01Z Done`;
    return log;
  });
  assert.equal(await requestAlerts(options), DETAILS);
  assert.doesNotMatch(log, /xss|answer/);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].ref, "main");
  assert.equal(requests[0].inputs.pull, "12");
});

test("a run that fails says where to look", async () => {
  const { options } = createFakeActions(() => "Error");
  await assert.rejects(requestAlerts(options), /code-scanning\.yml for what went wrong/);
});
