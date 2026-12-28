import test from "node:test";
import assert from "node:assert/strict";
import { checkHealth } from "../scripts/check-health.js";
import { findDomainProblem } from "../scripts/https-redirect.js";

const SITE_URL = "https://private.example.com";
const HEADERS = { "X-Content-Type-Options": "nosniff" };

const answerWell = (release = "new") => Response.json({ ok: true, release }, { headers: HEADERS });

/** @param {number} status @param {string} location */
const redirect = (status, location) =>
  new Response(null, { status, headers: { Location: location } });
const redirectWell = () => redirect(308, `${SITE_URL}/health`);

/**
 * Checks a Worker that gives these answers in turn, and counts the pauses.
 * @param {(() => Response)[]} answers
 * @param {string} [release]
 * @param {() => Response} [answerPlainHttp]
 */
async function check(answers, release, answerPlainHttp = redirectWell) {
  let asked = 0;
  let pauses = 0;
  const problem = await checkHealth({
    siteUrl: SITE_URL,
    release,
    attempts: answers.length,
    pause: async () => pauses++,
    fetcher: async (url) => {
      if (String(url).startsWith("http:")) return answerPlainHttp();
      assert.equal(String(url), `${SITE_URL}/health`);
      return answers[asked++]();
    },
  });
  return { problem, pauses };
}

test("a well Worker passes on the first try", async () => {
  assert.deepEqual(await check([answerWell, answerWell]), { problem: null, pauses: 0 });
});

test("a moment's failure isn't a problem", async () => {
  const answers = [() => new Response("", { status: 500 }), answerWell];
  assert.deepEqual(await check(answers), { problem: null, pauses: 1 });
});

test("a deploy waits for its own release", async () => {
  const older = () => answerWell("old");
  assert.equal((await check([older, answerWell], "new")).problem, null);
  assert.equal(
    (await check([older, older], "new")).problem,
    "/health answered from another release",
  );
});

test("each kind of failure is named without the Worker's address", async () => {
  const cases = /** @type {[() => Response, RegExp][]} */ ([
    [() => new Response("", { status: 503 }), /answered 503/],
    [() => Response.json({ ok: false }, { headers: HEADERS }), /didn't say it's ok/],
    [() => new Response("<html>", { headers: HEADERS }), /didn't say it's ok/],
    [() => Response.json({ ok: true }), /without its security headers/],
    [
      () => {
        throw new Error(`connect failed: ${SITE_URL}`);
      },
      /couldn't be reached/,
    ],
    [
      () => {
        throw new DOMException("late", "TimeoutError");
      },
      /within 10 seconds/,
    ],
  ]);
  for (const [answer, expected] of cases) {
    const { problem } = await check([answer]);
    assert.match(String(problem), expected);
    assert.doesNotMatch(String(problem), /example\.com/);
  }
});

test("a Worker that answers over plain HTTP, or redirects elsewhere, isn't well", async () => {
  for (const answerPlainHttp of [
    answerWell,
    () => redirect(308, "https://elsewhere.example.com/health"),
    () => redirect(302, `${SITE_URL}/health`),
  ]) {
    const { problem } = await check([answerWell], undefined, answerPlainHttp);
    assert.equal(problem, "plain HTTP isn't sent to HTTPS");
  }
});

test("a domain passes only when Cloudflare redirects before the Worker does", async () => {
  const location = `${SITE_URL}/health`;
  assert.equal(await findDomainProblem(SITE_URL, async () => redirect(301, location)), null);
  for (const answer of [redirect(308, location), answerWell()]) {
    assert.match(String(await findDomainProblem(SITE_URL, async () => answer)), /isn't enforcing/);
  }
});

test("a domain that can't be reached is a problem, named without its address", async () => {
  const problem = await findDomainProblem(SITE_URL, async () => {
    throw new Error(`getaddrinfo ENOTFOUND ${SITE_URL}`);
  });
  assert.match(String(problem), /couldn't be asked/);
  assert.doesNotMatch(String(problem), /example\.com/);
});

test("workers.dev has no such setting to check", async () => {
  const refuse = async () => assert.fail("asked");
  assert.equal(await findDomainProblem("https://things.example.workers.dev", refuse), null);
  assert.notEqual(await findDomainProblem("https://notworkers.dev", refuse), null);
});
