// Compares a repository's GitHub settings with settings/github.js. Run it from the owner's computer:
//   npm run settings                          compare this repository
//   npm run settings -- --apply               change it to match
//   npm run settings -- owner/name            compare another repository
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { callGitHub } from "./github-cli.js";
import { listSteps } from "./setting-steps.js";
import { syncSettings } from "./sync-settings.js";

const { values, positionals } = parseArgs({
  options: { apply: { type: "boolean", default: false } },
  allowPositionals: true,
});

/** This repository's full name, from package.json. */
function readOwnName() {
  const { repository } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  return new URL(repository.url).pathname.slice(1).replace(/\.git$/, "");
}

const repo = positionals[0] ?? readOwnName();
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  console.error(`"${repo}" isn't a repository name. Write it as owner/name.`);
  process.exit(2);
}

try {
  const repository = await callGitHub("GET", `repos/${repo}`);
  if (repository === null) {
    throw new Error("GitHub can't find it, or your sign-in can't see it. Check gh auth status.");
  }
  if (repository.private) {
    throw new Error(
      "It's private, and GitHub's free plan protects branches and scans for secrets only in public repositories. Make it public first.",
    );
  }
  const { lines, isMatching } = await syncSettings(listSteps(repo), callGitHub, values.apply);
  console.log([repo, ...lines].join("\n"));
  if (!isMatching) {
    console.log(
      values.apply
        ? "\nNot everything was applied."
        : `\nTo fix these: npm run settings -- --apply ${repo}`,
    );
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`${repo}: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
