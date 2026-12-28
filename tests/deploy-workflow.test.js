import test from "node:test";
import assert from "node:assert/strict";
import { createStepRunner } from "./workflow-steps.js";

const runStep = createStepRunner(".github/workflows/ci.yml");

/** @param {Record<string, string>} [secrets] */
const checkSecrets = (secrets) =>
  runStep("Check the deploy's secrets are set", {
    CLOUDFLARE_API_TOKEN: "token",
    CLOUDFLARE_ACCOUNT_ID: "account",
    SITE_URL: "https://things.example.workers.dev",
    ...secrets,
  });

/** @param {Record<string, string>} [settings] */
const checkReviews = (settings) =>
  runStep("Check that pull requests get reviewed", {
    AUTOMATED_REVIEW: "",
    PROVIDER: "claude",
    CLAUDE: "false",
    CODEX: "false",
    ...settings,
  });

test("a deploy hides the live Worker's address from the public log, however it was set", () => {
  for (const end of ["", "/"]) {
    const { status, output } = checkSecrets({
      SITE_URL: `https://things.example.workers.dev${end}`,
    });
    assert.deepEqual(
      { status, output },
      { status: 0, output: "::add-mask::things.example.workers.dev\n" },
    );
  }
});

test("a deploy stops before it starts when a secret is missing or the address is wrong", () => {
  const missing = checkSecrets({ CLOUDFLARE_ACCOUNT_ID: "" });
  assert.equal(missing.status, 1);
  assert.match(missing.output, /^::error::.*no CLOUDFLARE_ACCOUNT_ID secret/);
  for (const SITE_URL of [
    "things.example.workers.dev",
    "http://things.example.workers.dev",
    "https://things.example.workers.dev/health",
    "https://things.example.workers.dev\nmore",
  ]) {
    const { status, output } = checkSecrets({ SITE_URL });
    assert.equal(status, 1);
    assert.match(output, /^::error::SITE_URL has to be/);
    assert.doesNotMatch(output, /example/);
  }
});

test("a deploy stops when nothing reviews pull requests, unless the owner chose that", () => {
  assert.equal(checkReviews().status, 1);
  assert.equal(checkReviews({ CODEX: "true" }).status, 1);
  assert.equal(checkReviews({ PROVIDER: "codex", CLAUDE: "true" }).status, 1);
  assert.equal(checkReviews({ AUTOMATED_REVIEW: "no" }).status, 1);
  assert.equal(checkReviews({ CLAUDE: "true" }).status, 0);
  assert.equal(checkReviews({ PROVIDER: "codex", CODEX: "true" }).status, 0);
  const off = checkReviews({ AUTOMATED_REVIEW: "off" });
  assert.equal(off.status, 0);
  assert.match(off.output, /^::warning::Deploying without automated reviews/);
});
