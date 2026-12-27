import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readProject, writeProjectFiles } from "../scripts/project-files.js";

/** @param {string} path */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const TEXTS = {
  "package.json": read("package.json"),
  "package-lock.json": read("package-lock.json"),
  "worker/wrangler.toml": read("worker/wrangler.toml"),
  "docs/project-readme.md": read("docs/project-readme.md"),
  "CONTRIBUTING.md": read("CONTRIBUTING.md"),
};

test("a new project's files name it, not the template", () => {
  const project = { owner: "someone", name: "new-thing", description: "Costs $& nothing." };
  const files = writeProjectFiles(TEXTS, project);
  const manifest = JSON.parse(files["package.json"]);
  assert.equal(manifest.name, "new-thing");
  assert.equal(manifest.description, "Costs $& nothing.");
  assert.equal(manifest.repository.url, "https://github.com/someone/new-thing");
  assert.equal(manifest.scripts["start-project"], undefined);
  assert.match(files["worker/wrangler.toml"], /^name = "new-thing"$/m);
  assert.match(files["worker/wrangler.toml"], /^SITE_NAME = "new-thing"$/m);
  assert.match(files["worker/wrangler.toml"], /^HOST_NAME = "someone"$/m);
  assert.match(
    files["worker/wrangler.toml"],
    /^SOURCE_URL = "https:\/\/github\.com\/someone\/new-thing"$/m,
  );
  assert.match(
    files["CONTRIBUTING.md"],
    /^ *https:\/\/github\.com\/someone\/new-thing\/compare\/main\.\.\./m,
  );
  assert.match(files["README.md"], /^# new-thing\n\nCosts \$& nothing\.\n/);
  for (const [path, text] of Object.entries(files)) {
    assert.doesNotMatch(text, /repo-template|PROJECT_/, path);
  }
});

test("a name that can't be a Worker's is refused", () => {
  assert.equal(readProject("someone/a1", "Does it.").name, "a1");
  for (const name of [
    undefined,
    "new-thing",
    "someone/New",
    "someone/-a",
    "someone/a_b",
    "a/b/c",
  ]) {
    assert.throws(() => readProject(name, "Does it."), /owner\/name/, name);
  }
  assert.throws(() => readProject(`someone/${"a".repeat(64)}`, "Does it."), /63/);
});

test("a missing description is refused", () => {
  assert.throws(() => readProject("someone/new-thing", undefined), /description/);
  assert.throws(() => readProject("someone/new-thing", " "), /description/);
  assert.throws(() => readProject("someone/new-thing", "two\nlines"), /description/);
});
