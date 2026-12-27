import test from "node:test";
import assert from "node:assert/strict";
import { answerSafely } from "../worker/src/answer.js";
import { writeAgentPage } from "../worker/src/pages/agent-page.js";

const ENV = {
  SITE_NAME: "Things & more",
  HOST_NAME: "Sam <b>",
  SOURCE_URL: "https://github.com/someone/things",
  VERSION: { tag: "0123456789ab" },
};
const DOCUMENTS = {
  privacy: "# Privacy\n\n## What is stored and why\n\nNothing.\n",
  security: "# Security\n\n## What it protects\n\nA `<script>` is only text.\n",
};

/**
 * @param {string} address
 * @param {RequestInit} [options]
 */
const ask = (address, options) =>
  answerSafely(new Request(new URL(address, "https://example.com"), options), ENV, DOCUMENTS);

test("/health says the Worker is up, and at which release", async () => {
  const response = await ask("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, release: "0123456789ab" });
  assert.equal((await ask("/health", { method: "HEAD" })).status, 200);
});

test("/health refuses anything but reading it", async () => {
  const response = await ask("/health", { method: "POST" });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, HEAD");
  assert.match(await response.text(), /GET/);
});

test("an unknown address is not found", async () => {
  const response = await ask("/nothing");
  assert.equal(response.status, 404);
  assert.match(await response.text(), /nothing at this address/);
  assert.equal((await ask("/health/more")).status, 404);
  assert.equal((await ask("/toString")).status, 404);
});

test("every page says who runs the website and links to what it promises", async () => {
  for (const address of ["/", "/privacy", "/security"]) {
    const response = await ask(address);
    assert.equal(response.status, 200, address);
    assert.equal(response.headers.get("Content-Type"), "text/html; charset=utf-8");
    const policy = String(response.headers.get("Content-Security-Policy"));
    assert.match(policy, /^default-src 'none'; style-src 'self';/);
    const page = await response.text();
    assert.match(page, /Sam &lt;b&gt; runs this website/);
    for (const link of ["/privacy", "/security", "/llms.txt", ENV.SOURCE_URL]) {
      assert.ok(page.includes(`href="${link}"`), `${address} ${link}`);
    }
  }
});

test("the documents are shown as pages, and what they hold never becomes code", async () => {
  assert.match(await (await ask("/privacy")).text(), /What is stored and why[^]*Nothing\./);
  const security = await (await ask("/security")).text();
  assert.match(security, /A <code>&lt;script&gt;<\/code> is only text\./);
  assert.doesNotMatch(security, /<script/);
});

test("the page for agents holds both documents and links to the running commit", async () => {
  const response = await ask("/llms.txt");
  assert.equal(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
  const text = await response.text();
  assert.match(text, /https:\/\/github\.com\/someone\/things\/tree\/0123456789ab/);
  assert.match(text, /proves nothing on its own/);
  assert.match(text, /^## Privacy$[^]*^### What is stored and why$/m);
  assert.match(text, /^## Security$/m);
});

test("a version that names no commit isn't passed off as one", () => {
  const env = { ...ENV, VERSION: { tag: "" } };
  const text = writeAgentPage(env, DOCUMENTS);
  assert.match(text, /doesn't name a public commit/);
  assert.doesNotMatch(text, /\/tree\//);
});

test("the stylesheet is served as one", async () => {
  const response = await ask("/style.css");
  assert.equal(response.headers.get("Content-Type"), "text/css; charset=utf-8");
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
    DOCUMENTS,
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
    ask("/nothing"),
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
