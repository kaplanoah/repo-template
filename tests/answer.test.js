import test from "node:test";
import assert from "node:assert/strict";
import { answerSafely } from "../worker/src/answer.js";

const ENV = { VERSION: { tag: "abc1234" } };

/**
 * @param {string} address
 * @param {RequestInit} [options]
 */
const ask = (address, options) =>
  answerSafely(new Request(new URL(address, "https://example.com"), options), ENV);

test("/health says the Worker is up, and at which release", async () => {
  const response = await ask("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, release: "abc1234" });
  assert.equal((await ask("/health", { method: "HEAD" })).status, 200);
});

test("/health refuses anything but reading it", async () => {
  const response = await ask("/health", { method: "POST" });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, HEAD");
  assert.match(await response.text(), /GET/);
});

test("an unknown address is not found", async () => {
  const response = await ask("/");
  assert.equal(response.status, 404);
  assert.match(await response.text(), /nothing at this address/);
  assert.equal((await ask("/health/more")).status, 404);
});

test("plain HTTP is sent to HTTPS, and never accepted with contents", async () => {
  const moved = await ask("http://example.com/health?a=1");
  assert.equal(moved.status, 308);
  assert.equal(moved.headers.get("Location"), "https://example.com/health?a=1");
  assert.equal((await ask("http://example.com/health", { method: "HEAD" })).status, 308);
  const refused = await ask("http://example.com/health", { method: "POST" });
  assert.equal(refused.status, 403);
  assert.match(await refused.text(), /HTTPS/);
});

test("local development works over plain HTTP", async () => {
  for (const host of ["localhost:8787", "127.0.0.1:8787", "[::1]:8787"]) {
    assert.equal((await ask(`http://${host}/health`)).status, 200, host);
  }
});

test("an unexpected error gives a plain apology and no details", async (context) => {
  const log = context.mock.method(console, "error", () => {});
  const broken = Object.defineProperty({}, "VERSION", {
    get() {
      throw new Error("private detail");
    },
  });
  const response = await answerSafely(
    new Request("https://example.com/health"),
    /** @type {import("../worker/src/env.js").Env} */ (broken),
  );
  assert.equal(response.status, 500);
  const text = await response.text();
  assert.match(text, /Something went wrong/);
  assert.doesNotMatch(text, /private detail/);
  assert.equal(log.mock.callCount(), 1);
});

test("every answer carries the safe headers", async () => {
  const answers = await Promise.all([
    ask("/health"),
    ask("/health", { method: "POST" }),
    ask("/"),
    ask("http://example.com/health"),
  ]);
  for (const { headers } of answers) {
    assert.equal(headers.get("Cache-Control"), "no-store");
    assert.equal(
      headers.get("Content-Security-Policy"),
      "default-src 'none'; frame-ancestors 'none'",
    );
    assert.equal(headers.get("Referrer-Policy"), "no-referrer");
    assert.equal(headers.get("Strict-Transport-Security"), "max-age=31536000");
    assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  }
  assert.equal(answers[2].headers.get("Content-Type"), "text/plain; charset=utf-8");
});
