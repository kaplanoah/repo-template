import test from "node:test";
import assert from "node:assert/strict";
import { hasOwnerReviewed, selectReviewProvider } from "../scripts/review-provider.js";
import { labels } from "../settings/github.js";

const OWNER = { login: "owner" };
const CODEX = { name: "review-provider:codex" };
const CLAUDE = { name: "review-provider:claude" };

test("selects the newest active provider label from the owner", () => {
  const claude = { event: "labeled", actor: OWNER, label: CLAUDE };
  const codex = { event: "labeled", actor: OWNER, label: CODEX };
  assert.equal(selectReviewProvider([claude, codex], OWNER.login, "claude"), "codex");
  const removed = { event: "unlabeled", actor: OWNER, label: CODEX };
  assert.equal(selectReviewProvider([claude, codex, removed], OWNER.login, "codex"), "claude");
});

test("ignores provider changes from other people and validates the default", () => {
  const codex = { event: "labeled", actor: { login: "member" }, label: CODEX };
  assert.equal(selectReviewProvider([codex], OWNER.login, "claude"), "claude");
  assert.equal(selectReviewProvider([], OWNER.login, "codex"), "codex");
  assert.throws(() => selectReviewProvider([], OWNER.login, "other"), /claude or codex/);
});

const PUSHED_AT = "2026-12-28T12:00:00Z";
const BEFORE_PUSH = "2026-12-28T11:59:00Z";
const AFTER_PUSH = "2026-12-28T12:01:00Z";

/**
 * @param {string} event
 * @param {string} created_at
 * @param {string} [login]
 */
const markReviewed = (event, created_at, login = OWNER.login) => ({
  event,
  created_at,
  actor: { login },
  label: { name: "reviewed-by-owner" },
});

/** @param {Parameters<typeof hasOwnerReviewed>[0]} events */
const isReviewed = (events) => hasOwnerReviewed(events, OWNER.login, PUSHED_AT);

test("a change to the review counts as read once the owner labels its newest commit", () => {
  assert.equal(isReviewed([markReviewed("labeled", AFTER_PUSH)]), true);
  const labeledAgain = ["labeled", "unlabeled", "labeled"].map((event, index) =>
    markReviewed(event, index === 0 ? BEFORE_PUSH : AFTER_PUSH),
  );
  assert.equal(isReviewed(labeledAgain), true);
  const other = { event: "labeled", created_at: AFTER_PUSH, actor: OWNER, label: CODEX };
  assert.equal(isReviewed([markReviewed("labeled", AFTER_PUSH), other]), true);
});

test("a change to the review doesn't count as read without the owner's label on it now", () => {
  assert.equal(isReviewed([]), false);
  assert.equal(isReviewed([markReviewed("labeled", BEFORE_PUSH)]), false);
  assert.equal(isReviewed([markReviewed("labeled", AFTER_PUSH, "member")]), false);
  for (const remover of [OWNER.login, "member"]) {
    const removed = markReviewed("unlabeled", AFTER_PUSH, remover);
    assert.equal(isReviewed([markReviewed("labeled", AFTER_PUSH), removed]), false);
  }
  const labeled = [markReviewed("labeled", AFTER_PUSH)];
  assert.equal(hasOwnerReviewed(labeled, OWNER.login, "null"), false);
});

test("the settings create the owner's label", () => {
  assert.ok(labels.some(({ name }) => name === "reviewed-by-owner"));
});
