import test from "node:test";
import assert from "node:assert/strict";
import { findSourceGaps, parseRepositoryName } from "../scripts/own-repository.js";

test("a copy's repository is read from its address, however it was cloned", () => {
  for (const address of [
    "https://github.com/ada/my.project",
    "https://github.com/ada/my.project.git\n",
    "git@example.com:ada/my.project.git",
    "ssh://git@example.com/ada/my.project.git",
  ]) {
    assert.equal(parseRepositoryName(address), "ada/my.project");
  }
  assert.throws(() => parseRepositoryName("project"), /isn't the address/);
});

test("a website that links to another repository's code is told what to change", () => {
  const config = 'HOST_NAME = "ada"\nSOURCE_URL = "https://github.com/Ada/project"\n';
  assert.deepEqual(findSourceGaps(config, "ada/project"), []);
  assert.match(
    findSourceGaps(config, "grace/project").join(),
    /link to https:\/\/github\.com\/Ada\/project .*Set SOURCE_URL to "https:\/\/github\.com\/grace\/project"/,
  );
  assert.match(findSourceGaps("", "grace/project").join(), /link to nothing/);
});
