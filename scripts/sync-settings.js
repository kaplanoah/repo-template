/**
 * Compares each step with GitHub and, when asked to, fixes the ones that differ. One step's failure
 * doesn't stop the rest.
 * @param {import("./setting-steps.js").Step[]} steps
 * @param {import("./setting-steps.js").Api} api
 * @param {boolean} shouldApply
 * @returns {Promise<{ lines: string[], isMatching: boolean }>}
 */
export async function syncSettings(steps, api, shouldApply) {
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
      const after = shouldApply ? await step.check(api) : before;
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
