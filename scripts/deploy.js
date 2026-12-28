// The only way to deploy, by hand the first time and from CI after that. It refuses while the
// privacy or security page is unfinished, so nothing goes live with a promise nobody checked, and
// while the website would link to another repository's code. By hand, it also refuses while nothing
// reviews pull requests, which CI checks in its own step:
//   npm run deploy -- --tag 1a2b3c4d5e6f
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { callGitHub } from "./github-cli.js";
import { findSourceGaps, readOwnRepository } from "./own-repository.js";
import { POLICY_PATHS, findPolicyGaps } from "./policy-gaps.js";
import { findReviewGaps } from "./review-gaps.js";

/** @param {string} path */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const repository = readOwnRepository();
const gaps = [
  ...POLICY_PATHS.flatMap((path) => findPolicyGaps(path, read(path))),
  ...findSourceGaps(read("worker/wrangler.toml"), repository),
  ...(process.env.GITHUB_ACTIONS ? [] : await findReviewGaps(callGitHub, repository)),
];
if (gaps.length > 0) {
  console.error(["Nothing was deployed. Fix these first:", ...gaps].join("\n"));
  process.exitCode = 1;
} else {
  const { status } = spawnSync(
    "npx",
    [
      "--no-install",
      "wrangler",
      "deploy",
      "--config",
      "worker/wrangler.toml",
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
  process.exitCode = status ?? 1;
}
