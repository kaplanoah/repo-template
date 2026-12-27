import test from "node:test";
import assert from "node:assert/strict";
import { flagConflicts } from "../scripts/find-conflicts.js";
import { createFakeRepository } from "./fake-repository.js";

/**
 * @param {boolean | null} mergeable
 * @param {{ body: string, user: { login: string } }[]} [comments]
 */
function createPull(mergeable, comments = []) {
  return createFakeRepository({
    "/pulls?state=open&base=main": [{ number: 4 }],
    "/pulls/4": { mergeable, head: { sha: "abc" } },
    "/issues/4/comments": comments,
  });
}

const WORKFLOW = { login: "github-actions[bot]" };
const skipPause = async () => {};

test("a pull request in conflict gets one comment for each pushed commit", async () => {
  const first = createPull(false, [{ body: "<!-- merge-conflict:older -->", user: WORKFLOW }]);
  assert.deepEqual(await flagConflicts(first.github, skipPause), [4]);
  const [{ path, body }] = first.writes;
  assert.equal(path, "/issues/4/comments");
  const second = createPull(false, [{ ...body, user: WORKFLOW }]);
  assert.deepEqual(await flagConflicts(second.github, skipPause), []);
  assert.deepEqual(second.writes, []);
  const copied = createPull(false, [{ ...body, user: { login: "someone" } }]);
  assert.deepEqual(await flagConflicts(copied.github, skipPause), [4]);
});

test("one that merges cleanly, or that GitHub never works out, gets none", async () => {
  for (const mergeable of [true, null]) {
    const { github, writes } = createPull(mergeable);
    assert.deepEqual(await flagConflicts(github, skipPause), []);
    assert.deepEqual(writes, []);
  }
});
