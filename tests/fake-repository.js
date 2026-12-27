import assert from "node:assert/strict";
import { createGitHub } from "../scripts/github-rest.js";

/**
 * A GitHub client whose repository answers reads from `answers`, by path without its paging, and
 * keeps each write.
 * @param {Record<string, unknown>} answers A list is served a page at a time.
 */
export function createFakeRepository(answers) {
  /** @type {{ method: string, path: string, body: any }[]} */
  const writes = [];
  /** @type {typeof fetch} */
  const fetcher = async (address, init = {}) => {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer token");
    const [path, page = "1"] = String(address)
      .replace("https://api.github.com/repos/owner/name", "")
      .split(/[?&]per_page=100&page=/);
    if (init.method !== "GET") {
      writes.push({ method: String(init.method), path, body: JSON.parse(String(init.body)) });
      return Response.json({ number: 9 });
    }
    if (!(path in answers)) return new Response("{}", { status: 404 });
    const answer = answers[path];
    return Response.json(
      Array.isArray(answer) ? answer.slice((Number(page) - 1) * 100, Number(page) * 100) : answer,
    );
  };
  return { github: createGitHub({ repository: "owner/name", token: "token", fetcher }), writes };
}
