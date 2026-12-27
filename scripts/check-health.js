// Asks the live Worker how it is. A reason is shown in public logs and issues, so it never holds
// the Worker's address or an error's own words, which can.

import { readHttpsRedirect } from "./https-redirect.js";

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Asks once.
 * @param {string} siteUrl
 * @param {typeof fetch} fetcher
 * @param {string} [release] The commit that should be live, or none to accept any.
 * @returns {Promise<string | null>} What's wrong, or null when all is well.
 */
async function findHealthProblem(siteUrl, fetcher, release) {
  try {
    const response = await fetcher(new URL("/health", siteUrl), {
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return `/health answered ${response.status}`;
    const body = await response.json().catch(() => null);
    if (body?.ok !== true) return "/health answered, but didn't say it's ok";
    if (response.headers.get("x-content-type-options") !== "nosniff") {
      return "/health answered without its security headers";
    }
    if (release !== undefined && body.release !== release) {
      return "/health answered from another release";
    }
    if ((await readHttpsRedirect(siteUrl, fetcher)) === null) {
      return "plain HTTP isn't sent to HTTPS";
    }
    return null;
  } catch (error) {
    return error instanceof Error && error.name === "TimeoutError"
      ? `/health didn't answer within ${REQUEST_TIMEOUT_MS / 1000} seconds`
      : "/health couldn't be reached";
  }
}

/**
 * Asks until all is well or the attempts run out, so a moment's hiccup isn't an outage.
 * @param {object} options
 * @param {string} options.siteUrl
 * @param {typeof fetch} options.fetcher
 * @param {string} [options.release]
 * @param {number} options.attempts
 * @param {() => Promise<unknown>} options.pause Waits between attempts.
 * @returns {Promise<string | null>} What's wrong, or null when all is well.
 */
export async function checkHealth({ siteUrl, fetcher, release, attempts, pause }) {
  let problem = await findHealthProblem(siteUrl, fetcher, release);
  for (let attempt = 1; attempt < attempts && problem !== null; attempt++) {
    await pause();
    problem = await findHealthProblem(siteUrl, fetcher, release);
  }
  return problem;
}
