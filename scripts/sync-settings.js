import { setTimeout as wait } from "node:timers/promises";

/** For about ten seconds after a change, a read can still answer with the old values. */
const RECHECKS = 5;
const RECHECK_PAUSE_MS = 2_000;

/** @returns {Promise<unknown>} */
const pauseForRecheck = () => wait(RECHECK_PAUSE_MS);

/**
 * Checks a setting that was just changed, until it matches or the rechecks run out.
 * @param {import("./setting-steps.js").Step} step
 * @param {import("./setting-steps.js").Api} api
 * @param {() => Promise<unknown>} pause
 */
async function checkChange(step, api, pause) {
  let differences = await step.check(api);
  for (let recheck = 0; recheck < RECHECKS && differences.length > 0; recheck++) {
    await pause();
    differences = await step.check(api);
  }
  return differences;
}

/**
 * Compares each step with GitHub and, when asked to, fixes the ones that differ. One step's failure
 * doesn't stop the rest.
 * @param {import("./setting-steps.js").Step[]} steps
 * @param {import("./setting-steps.js").Api} api
 * @param {boolean} shouldApply
 * @param {() => Promise<unknown>} [pause] Waits before checking a change again.
 * @returns {Promise<{ lines: string[], isMatching: boolean }>}
 */
export async function syncSettings(steps, api, shouldApply, pause = pauseForRecheck) {
  const lines = [];
  let isMatching = true;
  for (const step of steps) {
    try {
      const before = await step.check(api);
      if (before.length === 0) {
        lines.push(`ok       ${step.name}`);
        continue;
      }
      if (shouldApply) await step.apply(api);
      if (shouldApply && step.isSlow) {
        lines.push(`started  ${step.name}`);
        lines.push("           GitHub finishes this in a few minutes.");
        continue;
      }
      const after = shouldApply ? await checkChange(step, api, pause) : before;
      const isFixed = after.length === 0;
      lines.push(`${isFixed ? "changed " : "differs "} ${step.name}`);
      lines.push(...(isFixed ? before : after).map((difference) => `           ${difference}`));
      if (!isFixed) isMatching = false;
    } catch (error) {
      isMatching = false;
      lines.push(`failed   ${step.name}`);
      lines.push(`           ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { lines, isMatching };
}
