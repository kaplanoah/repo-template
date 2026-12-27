// The words of the issues and comments the workflows post. They are public.

/**
 * @param {string | null} problem
 * @param {string} runUrl
 * @returns {import("./problem-issue.js").Problem}
 */
export const describeOutage = (problem, runUrl) => ({
  title: "The live Worker isn't answering",
  failure:
    problem &&
    `Checked twice a minute apart, ${problem}.\n\nLook at the Worker's logs in the Cloudflare dashboard and at the latest CI run on main. See [the check's run](${runUrl}). This issue closes itself once the Worker answers again.`,
  recovery: `The Worker answers again, as of [this run](${runUrl}).`,
});

/**
 * @param {boolean} isDeployed
 * @param {string} commit
 * @param {string} runUrl
 * @returns {import("./problem-issue.js").Problem}
 */
export const describeDeploy = (isDeployed, commit, runUrl) => ({
  title: "Deploys are failing",
  failure: isDeployed
    ? null
    : `Deploying ${commit}, or a check after it, failed, so the live Worker may be out of date or unsafe. Read [the run's log](${runUrl}), fix what it names, and re-run the deploy. This issue closes itself once a deploy works.`,
  recovery: `Deployed ${commit}, as of [this run](${runUrl}).`,
});
