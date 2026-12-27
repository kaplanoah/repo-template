// Run right after a deploy: waits for the live Worker to answer from the new release, and fails
// when it doesn't, which puts the version before back (.github/workflows/ci.yml).
import { setTimeout as wait } from "node:timers/promises";
import { checkHealth } from "./check-health.js";

const ATTEMPTS = 12;
const PAUSE_MS = 5_000;

const problem = await checkHealth({
  siteUrl: String(process.env.SITE_URL),
  fetcher: fetch,
  release: String(process.env.RELEASE),
  attempts: ATTEMPTS,
  pause: () => wait(PAUSE_MS),
});
if (problem === null) {
  console.log("The live Worker answers from the new release.");
} else {
  console.log(`::error::The new release is broken: ${problem}.`);
  process.exitCode = 1;
}
