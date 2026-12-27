import { execFileSync } from "node:child_process";

/**
 * The full name, like owner/name, of the GitHub repository at an address Git uses.
 * @param {string} address
 */
export function parseRepositoryName(address) {
  const name = /[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(address.trim())?.[1];
  if (name === undefined) throw new Error(`"${address}" isn't the address of a GitHub repository.`);
  return name;
}

/**
 * The repository this copy was cloned from. In a fork's copy that is the fork, which GitHub's own
 * command line tool can mistake for the project it was forked from.
 */
export function readOwnRepository() {
  let address;
  try {
    address = execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      "This folder isn't a copy of a GitHub repository. Clone yours with `git clone`, and run this there.",
      { cause: error },
    );
  }
  return parseRepositoryName(address);
}

/**
 * What's wrong with the website's link to its code, if anything. A fork starts with the original's
 * address, where the fork's own commits don't exist.
 * @param {string} config The text of worker/wrangler.toml.
 * @param {string} repository Like owner/name.
 * @returns {string[]}
 */
export function findSourceGaps(config, repository) {
  const wanted = `https://github.com/${repository}`;
  const linked = /^SOURCE_URL = "(.*)"$/m.exec(config)?.[1];
  if (linked?.toLowerCase() === wanted.toLowerCase()) return [];
  return [
    `worker/wrangler.toml: the website would link to ${linked ?? "nothing"} for its code. Set SOURCE_URL to "${wanted}", and HOST_NAME to who runs this copy.`,
  ];
}
