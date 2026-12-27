import { writeAgentPage } from "./pages/agent-page.js";
import { writeFrontPage } from "./pages/page.js";
import { STYLE } from "./pages/style.js";
import { linkToFile } from "./repository.js";
import { answerHtml, answerJson, answerRedirect, answerText } from "./responses.js";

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
  return answerRedirect(url, 308);
}

/**
 * What each public address answers. None of them asks who is reading. The documents are only on
 * GitHub, so what they promise can't differ from the code.
 * @type {Record<string, (env: import("./env.js").Env) => Response>}
 */
const PUBLIC_PAGES = {
  "/": (env) => answerHtml(writeFrontPage(env)),
  "/privacy": (env) => answerRedirect(linkToFile("docs/privacy.md", env), 302),
  "/security": (env) => answerRedirect(linkToFile("docs/security.md", env), 302),
  "/llms.txt": (env) => answerText(writeAgentPage(env)),
  "/style.css": () => answerText(STYLE, 200, { "Content-Type": "text/css; charset=utf-8" }),
  "/health": (env) => answerJson({ ok: true, release: env.VERSION.tag }),
};

/**
 * Decides which endpoint answers a request.
 * @param {Request} request
 * @param {import("./env.js").Env} env
 */
function answerRequest(request, env) {
  const { pathname } = new URL(request.url);
  if (!Object.hasOwn(PUBLIC_PAGES, pathname)) {
    return answerText("There's nothing at this address.", 404);
  }
  if (!isReading(request)) {
    return answerText("This address only answers GET requests.", 405, { Allow: "GET, HEAD" });
  }
  return PUBLIC_PAGES[pathname](env);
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
