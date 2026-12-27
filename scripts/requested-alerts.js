import { generateKeyPairSync } from "node:crypto";
import { findSealedText, writePublicKey } from "./sealed-text.js";

const WORKFLOW = "actions/workflows/code-scanning.yml";
const CHECKS = 60;

/**
 * Has the workflow list CodeQL's open alerts, and opens its answer. The key is made for this one
 * request and never saved, so nobody else can read the details in the public log.
 * @param {object} options
 * @param {string} options.repository Like owner/name.
 * @param {string} options.pull A pull request's number, or nothing for main.
 * @param {import("./setting-steps.js").Api} options.api
 * @param {(path: string) => Promise<string>} options.readText
 * @param {() => Promise<unknown>} options.pause Waits before asking GitHub again.
 */
export async function requestAlerts({ repository, pull, api, readText, pause }) {
  const root = `repos/${repository}`;
  const listRuns = async () => {
    const { workflow_runs: runs } = await api("GET", `${root}/${WORKFLOW}/runs?per_page=20`);
    return /** @type {{ id: number, status: string }[]} */ (runs);
  };
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 3072 });
  const oldRuns = new Set((await listRuns()).map(({ id }) => id));
  const inputs = { pull, reader_key: writePublicKey(publicKey) };
  await api("POST", `${root}/${WORKFLOW}/dispatches`, { ref: "main", inputs });
  for (let check = 0; check < CHECKS; check++) {
    await pause();
    for (const { id, status } of await listRuns()) {
      if (oldRuns.has(id) || status !== "completed") continue;
      // Another session may have asked at the same time, and its answer doesn't open.
      oldRuns.add(id);
      const { jobs } = await api("GET", `${root}/actions/runs/${id}/jobs`);
      const answer = findSealedText(
        await readText(`${root}/actions/jobs/${jobs[0].id}/logs`),
        privateKey,
      );
      if (answer !== null) return answer;
    }
  }
  throw new Error(
    `No run answered. Look at https://github.com/${repository}/${WORKFLOW} for what went wrong, then try again.`,
  );
}
