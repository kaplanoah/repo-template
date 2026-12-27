// Run after each deploy: comments on the pull request that brought the commit, so whoever drives it
// hears the result, and keeps one open issue while deploys fail.
import { createWorkflowGitHub, postComment } from "./github-rest.js";
import { trackProblem } from "./problem-issue.js";
import { describeDeploy } from "./reports.js";

const github = createWorkflowGitHub();
const commit = String(process.env.GITHUB_SHA);
const problem = describeDeploy(
  process.env.DEPLOY_RESULT === "success",
  commit,
  String(process.env.RUN_URL),
);

/** @type {{ number: number, merge_commit_sha: string }[]} */
const pulls = await github(`/commits/${commit}/pulls`);
const pull = pulls.find((candidate) => candidate.merge_commit_sha === commit);
if (pull) await postComment(github, pull.number, problem.failure ?? problem.recovery);
console.log(await trackProblem(github, problem));
