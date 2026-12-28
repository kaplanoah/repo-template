/** The secrets that let a reviewer in, by which one reviews. */
const REVIEWER_SECRETS = new Map([
  ["claude", ["CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY"]],
  ["codex", ["TRUSTED_REVIEW_OPENAI_API_KEY"]],
]);

/**
 * Why no pull request would be reviewed, if so. Going without reviews has to be the owner's own
 * choice, so a missing secret alone counts as a gap.
 * @param {import("./setting-steps.js").Api} api
 * @param {string} repo Its full name, like owner/name.
 * @returns {Promise<string[]>}
 */
export async function findReviewGaps(api, repo) {
  const actions = `repos/${repo}/actions`;
  /** @param {string} name @returns {Promise<string | undefined>} */
  const readVariable = async (name) => (await api("GET", `${actions}/variables/${name}`))?.value;
  if ((await readVariable("AUTOMATED_REVIEW")) === "off") return [];
  const provider = (await readVariable("TRUSTED_REVIEW_DEFAULT_PROVIDER")) ?? "claude";
  const secrets = REVIEWER_SECRETS.get(provider);
  if (secrets === undefined) {
    return [`TRUSTED_REVIEW_DEFAULT_PROVIDER is "${provider}". Set it to claude or codex.`];
  }
  for (const name of secrets) {
    if ((await api("GET", `${actions}/secrets/${name}`)) !== null) return [];
  }
  return [
    `Nothing reviews pull requests, because the secret ${secrets[0]} isn't set. Set it with: gh secret set ${secrets[0]} --repo ${repo}`,
    `docs/setup.md, step 3, says where to get it, and how to choose to go without reviews.`,
  ];
}
