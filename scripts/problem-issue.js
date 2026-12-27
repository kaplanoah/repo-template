import { isFromWorkflow, postComment, readAllPages } from "./github-rest.js";

/**
 * Something that can go wrong with the live Worker.
 * @typedef {object} Problem
 * @property {string} title The issue's title, which is how a later run finds it again.
 * @property {string | null} failure What's wrong and how to fix it, or null when all is well. The
 *   issue is public, so it never holds the Worker's address.
 * @property {string} recovery What's right again, for the comment that closes the issue.
 */

/**
 * Keeps one open issue while a problem lasts, and closes it once it's over.
 * @param {import("./github-rest.js").GitHub} github
 * @param {Problem} problem
 * @returns {Promise<string>} What it did.
 */
export async function trackProblem(github, { title, failure, recovery }) {
  const issues = await readAllPages(github, "/issues?state=open");
  const issue = issues.find(
    (open) => open.title === title && isFromWorkflow(open) && !open.pull_request,
  );
  if (failure === null) {
    if (!issue) return "All is well.";
    await postComment(github, issue.number, recovery);
    const body = { state: "closed", state_reason: "completed" };
    await github(`/issues/${issue.number}`, { method: "PATCH", body });
    return `All is well again, so #${issue.number} is closed.`;
  }
  if (issue) return `::warning::${title}: #${issue.number} is still open.`;
  const opened = await github("/issues", { method: "POST", body: { title, body: failure } });
  return `::warning::${title}: opened #${opened.number}.`;
}
