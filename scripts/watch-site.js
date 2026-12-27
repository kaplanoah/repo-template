// Run on a schedule by .github/workflows/watch.yml: keeps one open issue while the live Worker
// isn't answering, which closes itself once it answers again.
import { setTimeout as wait } from "node:timers/promises";
import { checkHealth } from "./check-health.js";
import { createWorkflowGitHub } from "./github-rest.js";
import { trackProblem } from "./problem-issue.js";
import { describeOutage } from "./reports.js";

const PAUSE_MS = 60_000;

const problem = await checkHealth({
  siteUrl: String(process.env.SITE_URL),
  fetcher: fetch,
  attempts: 2,
  pause: () => wait(PAUSE_MS),
});
if (problem) console.log(`The Worker isn't answering: ${problem}.`);
console.log(
  await trackProblem(createWorkflowGitHub(), describeOutage(problem, String(process.env.RUN_URL))),
);
