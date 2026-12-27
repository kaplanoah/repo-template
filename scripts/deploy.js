// The only way to deploy, by hand the first time and from CI after that. It refuses while the
// privacy or security page is unfinished, so nothing goes live with a promise nobody checked:
//   npm run deploy -- --tag 1a2b3c4d5e6f
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { POLICY_PATHS, findPolicyGaps } from "./policy-gaps.js";

const gaps = POLICY_PATHS.flatMap((path) =>
  findPolicyGaps(path, readFileSync(new URL(`../${path}`, import.meta.url), "utf8")),
);
if (gaps.length > 0) {
  console.error(
    ["Nothing was deployed. Finish these first, from what the code does:", ...gaps].join("\n"),
  );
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
