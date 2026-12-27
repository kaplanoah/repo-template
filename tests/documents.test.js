import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { POLICY_PATHS } from "../scripts/policy-gaps.js";

test("every file the privacy and security documents link to exists", () => {
  for (const path of POLICY_PATHS) {
    const links = [...readFileSync(path, "utf8").matchAll(/\]\((?!https:)([^)#]+)/g)];
    assert.ok(links.length > 0, path);
    for (const [, linked] of links) assert.ok(existsSync(`docs/${linked}`), linked);
  }
});
