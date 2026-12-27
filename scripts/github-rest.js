// Calls GitHub's REST API from a workflow, with the token GitHub gives that workflow.

const API = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 10_000;
const PAGE_SIZE = 100;

/**
 * A client for one repository. Its paths start after /repos/owner/name.
 * @param {object} options
 * @param {string} options.repository As owner/name.
 * @param {string} options.token
 * @param {typeof fetch} options.fetcher
 */
export function createGitHub({ repository, token, fetcher }) {
  /**
   * @param {string} path
   * @param {{ method?: string, body?: unknown }} [request]
   * @returns {Promise<any>}
   */
  return async (path, { method = "GET", body } = {}) => {
    const response = await fetcher(`${API}/repos/${repository}${path}`, {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "x-github-api-version": "2022-11-28",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${method} ${path}`);
    return response.json();
  };
}

/** @typedef {ReturnType<typeof createGitHub>} GitHub */

/** The client for the repository the workflow runs in. */
export const createWorkflowGitHub = () =>
  createGitHub({
    repository: String(process.env.GITHUB_REPOSITORY),
    token: String(process.env.GH_TOKEN),
    fetcher: fetch,
  });

/**
 * Every item of a list, a page at a time.
 * @param {GitHub} github
 * @param {string} path
 * @returns {Promise<any[]>}
 */
export async function readAllPages(github, path) {
  const items = [];
  for (let page = 1; ; page++) {
    const joiner = path.includes("?") ? "&" : "?";
    const batch = await github(`${path}${joiner}per_page=${PAGE_SIZE}&page=${page}`);
    items.push(...batch);
    if (batch.length < PAGE_SIZE) return items;
  }
}

/**
 * Whether a workflow wrote an issue or a comment. Anyone can write one here, with any words, but
 * GitHub allows no person a name with brackets.
 * @param {{ user?: { login?: string } | null }} item
 */
export const isFromWorkflow = ({ user }) => user?.login === "github-actions[bot]";

/**
 * Comments on an issue or a pull request, which GitHub numbers together.
 * @param {GitHub} github
 * @param {number} number
 * @param {string} body
 */
export const postComment = (github, number, body) =>
  github(`/issues/${number}/comments`, { method: "POST", body: { body } });
