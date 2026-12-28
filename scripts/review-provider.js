const PROVIDER_LABELS = new Map([
  ["review-provider:claude", "claude"],
  ["review-provider:codex", "codex"],
]);

const OWNER_REVIEW_LABEL = "reviewed-by-owner";

/** @typedef {{ event: string, created_at?: string, actor?: { login: string }, label?: { name: string } }} PullRequestEvent */

/**
 * GitHub lists PR events oldest first. Only the owner can set or clear an override.
 * @param {PullRequestEvent[]} events
 * @param {string} owner
 * @param {string} defaultProvider
 */
export function selectReviewProvider(events, owner, defaultProvider) {
  if (defaultProvider !== "claude" && defaultProvider !== "codex") {
    throw new Error("TRUSTED_REVIEW_DEFAULT_PROVIDER must be claude or codex.");
  }
  const active = new Set();
  for (const event of events) {
    const provider = PROVIDER_LABELS.get(event.label?.name ?? "");
    if (provider === undefined || event.actor?.login !== owner) continue;
    if (event.event === "labeled") {
      active.delete(provider);
      active.add(provider);
    } else if (event.event === "unlabeled") {
      active.delete(provider);
    }
  }
  return [...active].at(-1) ?? defaultProvider;
}

/**
 * Whether the owner's label is on a pull request, and was added after its newest commit arrived.
 * @param {PullRequestEvent[]} events Oldest first.
 * @param {string} owner
 * @param {string} pushedAt When that commit arrived, written like GitHub's own times.
 */
export function hasOwnerReviewed(events, owner, pushedAt) {
  const latest = events.findLast((event) => event.label?.name === OWNER_REVIEW_LABEL);
  return (
    latest?.event === "labeled" &&
    latest.actor?.login === owner &&
    Date.parse(latest.created_at ?? "") > Date.parse(pushedAt)
  );
}
