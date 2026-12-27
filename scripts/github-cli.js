import { spawn } from "node:child_process";

/**
 * Sends a request through the GitHub CLI, which holds the owner's sign-in, so this project never
 * handles a GitHub token.
 * @type {import("./setting-steps.js").Api}
 */
export async function callGitHub(method, path, body) {
  const args = ["api", "--method", method, path, ...(body ? ["--input", "-"] : [])];
  const { code, output, errors } = await runGh(args, body ? JSON.stringify(body) : "");
  if (code === 0) return output.trim() === "" ? {} : JSON.parse(output);
  // GitHub answers 409 for the list of allowed actions while every action is allowed.
  if (method === "GET" && /\(HTTP 40[49]\)/.test(errors)) return null;
  throw new Error(errors.trim() || `gh stopped with code ${code}`);
}

/**
 * What GitHub answers as plain text, such as a log.
 * @param {string} path
 */
export async function readGitHubText(path) {
  const { code, output, errors } = await runGh(["api", path], "");
  if (code !== 0) throw new Error(errors.trim() || `gh stopped with code ${code}`);
  return output;
}

/**
 * @param {string[]} args
 * @param {string} input
 * @returns {Promise<{ code: number | null, output: string, errors: string }>}
 */
function runGh(args, input) {
  return new Promise((resolve, reject) => {
    const gh = spawn("gh", args);
    let output = "";
    let errors = "";
    gh.stdout.setEncoding("utf8").on("data", (chunk) => (output += chunk));
    gh.stderr.setEncoding("utf8").on("data", (chunk) => (errors += chunk));
    gh.on("error", () =>
      reject(new Error("The GitHub CLI isn't installed. Get it at https://cli.github.com.")),
    );
    gh.on("close", (code) => resolve({ code, output, errors }));
    // gh can stop before reading its input; its exit code says why.
    gh.stdin.on("error", () => {});
    gh.stdin.end(input);
  });
}
