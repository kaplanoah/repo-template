import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { POLICY_PATHS, findPolicyGaps } from "../scripts/policy-gaps.js";

const FINISHED = `# Security

## What it protects

Things.

## What it doesn't protect against

Other things.

## Before you start

Think.

## Check it yourself

Here.

## If something goes wrong

Do this.
`;

test("a finished document has no gaps", () => {
  assert.deepEqual(findPolicyGaps("docs/security.md", FINISHED), []);
});

test("a line still to fill in is named with its place", () => {
  const text = FINISHED.replace("Things.", "FILL IN: say what.");
  assert.deepEqual(findPolicyGaps("docs/security.md", text), [
    "docs/security.md:5: FILL IN: say what.",
  ]);
});

test("a section that's gone or empty is named", () => {
  const gone = FINISHED.replace("## Check it yourself", "## Other");
  assert.match(findPolicyGaps("docs/security.md", gone).join(), /"Check it yourself" is missing/);
  const empty = FINISHED.replace("Here.\n", "");
  assert.match(findPolicyGaps("docs/security.md", empty).join(), /"Check it yourself" is missing/);
  const emptyEnd = FINISHED.replace("Do this.\n", "");
  assert.match(findPolicyGaps("docs/security.md", emptyEnd).join(), /"If something goes wrong"/);
});

test("the project's own documents have every section", () => {
  for (const path of POLICY_PATHS) {
    const gaps = findPolicyGaps(path, readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
    assert.deepEqual(
      gaps.filter((gap) => gap.includes("missing")),
      [],
    );
  }
});
