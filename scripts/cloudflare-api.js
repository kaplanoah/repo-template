const API = "https://api.cloudflare.com/client/v4";
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * @param {string} token
 * @param {typeof fetch} fetcher
 * @returns {import("./setting-steps.js").Api}
 */
export const createCloudflareApi = (token, fetcher) => async (method, path, body) => {
  const response = await fetcher(`${API}/${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  /** @type {any} */
  const answer = await response.json().catch(() => null);
  if (!response.ok || answer?.success !== true) {
    const reason = answer?.errors?.[0]?.message ?? "no reason given";
    throw new Error(`Cloudflare answered ${response.status}: ${reason}`);
  }
  return answer.result;
};
