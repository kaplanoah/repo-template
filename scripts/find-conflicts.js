import { isFromWorkflow, postComment, readAllPages } from "./github-rest.js";

const MERGE_CHECKS = 6;

/**
 * GitHub works out whether a pull request conflicts only after something asks.
 * @param {import("./github-rest.js").GitHub} github
 * @param {number} number
 * @param {() => Promise<unknown>} pause
 * @returns {Promise<{ mergeable: boolean | null, head: { sha: string } }>}
 */
async function readMergeState(github, number, pause) {
  let pull = await github(`/pulls/${number}`);
  for (let check = 1; check < MERGE_CHECKS && pull.mergeable === null; check++) {
    await pause();
    pull = await github(`/pulls/${number}`);
  }
  return pull;
}

/**
 * Comments, once for each pushed commit, on every open pull request that conflicts with main.
 * @param {import("./github-rest.js").GitHub} github
 * @param {() => Promise<unknown>} pause Waits before asking GitHub again.
 * @returns {Promise<number[]>} The pull requests it commented on.
 */
export async function flagConflicts(github, pause) {
  const flagged = [];
  for (const { number } of await readAllPages(github, "/pulls?state=open&base=main")) {
    const { mergeable, head } = await readMergeState(github, number, pause);
    if (mergeable !== false) continue;
    const marker = `<!-- merge-conflict:${head.sha} -->`;
    const comments = await readAllPages(github, `/issues/${number}/comments`);
    if (comments.some((comment) => isFromWorkflow(comment) && comment.body?.includes(marker))) {
      continue;
    }
    await postComment(
      github,
      number,
      `This pull request conflicts with \`main\`, so GitHub runs no checks on it. Merge \`main\` into its branch and resolve the conflicts.\n\n${marker}`,
    );
    flagged.push(number);
  }
  return flagged;
}
