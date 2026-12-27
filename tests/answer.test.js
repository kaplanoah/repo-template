import test from "node:test";
import assert from "node:assert/strict";
import { answerRequest } from "../worker/src/answer.js";

/**
 * @param {string} path
 * @param {RequestInit} [options]
 */
const ask = (path, options) => answerRequest(new Request(`https://example.com${path}`, options));

test("/health says the Worker is up", async () => {
  const response = ask("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test("/health refuses anything but reading it", () => {
  const response = ask("/health", { method: "POST" });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, HEAD");
});

test("an unknown address is not found", () => {
  assert.equal(ask("/").status, 404);
  assert.equal(ask("/health/more").status, 404);
});

test("every answer carries the safe headers", () => {
  for (const response of [ask("/health"), ask("/health", { method: "POST" }), ask("/")]) {
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'none'/);
  }
});
