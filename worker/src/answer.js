import { answerJson, answerRedirect, answerText } from "./responses.js";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** @param {Request} request */
const isReading = ({ method }) => method === "GET" || method === "HEAD";

/**
 * Answers a request sent over plain HTTP, whose contents anyone on the way could have read, or
 * gives null for one that came safely. Local development has no HTTPS.
 * @param {Request} request
 */
function refusePlainHttp(request) {
  const url = new URL(request.url);
  if (url.protocol !== "http:" || LOCAL_HOSTS.has(url.hostname)) return null;
  if (!isReading(request)) return answerText("Send this over HTTPS.", 403);
  url.protocol = "https:";
  return answerRedirect(url);
}

/**
 * Decides which endpoint answers a request.
 * @param {Request} request
 * @param {import("./env.js").Env} env
 */
function answerRequest(request, env) {
  const { pathname } = new URL(request.url);
  if (pathname !== "/health") return answerText("There's nothing at this address.", 404);
  if (!isReading(request)) {
    return answerText("This address only answers GET requests.", 405, { Allow: "GET, HEAD" });
  }
  return answerJson({ ok: true, release: env.VERSION.tag });
}

/**
 * Answers every request, and keeps an unexpected error's details in the Worker's own log.
 * @param {Request} request
 * @param {import("./env.js").Env} env
 */
export async function answerSafely(request, env) {
  try {
    return refusePlainHttp(request) ?? (await answerRequest(request, env));
  } catch (error) {
    console.error(error);
    return answerText("Something went wrong here. Try again in a minute.", 500);
  }
}
