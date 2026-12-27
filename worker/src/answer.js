import { answerJson, answerText } from "./responses.js";

/**
 * Decides which endpoint answers a request.
 * @param {Request} request
 */
export function answerRequest(request) {
  const { pathname } = new URL(request.url);
  if (pathname !== "/health") return answerText("There's nothing at this address.", 404);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return answerText("This address only answers GET requests.", 405, { Allow: "GET, HEAD" });
  }
  return answerJson({ ok: true });
}
