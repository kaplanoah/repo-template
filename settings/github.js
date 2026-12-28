// The GitHub settings every project gets. `npm run settings` compares a repository with these, and
// `npm run settings -- --apply` changes it to match.

/** GitHub Actions' own app id, so no other app can report a required check as passed. */
const GITHUB_ACTIONS_APP_ID = 15368;

export const repositorySettings = {
  pull_request_creation_policy: "all",
  // Off in a new fork, and the workflows report problems as issues.
  has_issues: true,
  has_wiki: false,
  has_projects: false,
  allow_squash_merge: true,
  allow_merge_commit: false,
  allow_rebase_merge: false,
  allow_auto_merge: false,
  delete_branch_on_merge: true,
  squash_merge_commit_title: "COMMIT_OR_PR_TITLE",
  squash_merge_commit_message: "COMMIT_MESSAGES",
  security_and_analysis: {
    secret_scanning: { status: "enabled" },
    secret_scanning_push_protection: { status: "enabled" },
  },
};

export const actionsPermissions = {
  enabled: true,
  allowed_actions: "selected",
  sha_pinning_required: true,
};

/** Actions the workflows use, and the ones those use in turn. */
export const allowedActions = {
  github_owned_allowed: true,
  verified_allowed: false,
  patterns_allowed: [
    "anthropics/claude-code-action@*",
    "openai/codex-action@*",
    "oven-sh/setup-bun@*",
    "zizmorcore/zizmor-action@*",
  ],
};

export const workflowPermissions = {
  default_workflow_permissions: "read",
  can_approve_pull_request_reviews: false,
};

/** A stranger's pull request runs no workflow until the owner allows it. */
export const forkApproval = { approval_policy: "all_external_contributors" };

export const productionEnvironment = {
  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
};

export const PRODUCTION_BRANCH = "main";

/** Off, because .github/workflows/codeql.yml scans instead, and GitHub refuses results from both. */
export const defaultCodeScanning = { state: "not-configured" };

export const labels = [
  { name: "review-provider:claude", color: "d97757", description: "Review with Claude" },
  { name: "review-provider:codex", color: "10a37f", description: "Review with Codex" },
  {
    name: "reviewed-by-owner",
    color: "0e8a16",
    description: "The owner read this, where automation can't review",
  },
];

/** No one bypasses it, the owner included. Reviews need no second person, since there is one. */
export const mainRuleset = {
  name: "Protect main",
  target: "branch",
  enforcement: "active",
  bypass_actors: [],
  conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
  rules: [
    { type: "deletion" },
    { type: "non_fast_forward" },
    {
      type: "pull_request",
      parameters: {
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: true,
        allowed_merge_methods: ["squash"],
      },
    },
    {
      type: "required_status_checks",
      parameters: {
        strict_required_status_checks_policy: false,
        do_not_enforce_on_create: false,
        required_status_checks: [
          { context: "check", integration_id: GITHUB_ACTIONS_APP_ID },
          { context: "review", integration_id: GITHUB_ACTIONS_APP_ID },
        ],
      },
    },
    {
      type: "code_scanning",
      parameters: {
        code_scanning_tools: [
          {
            tool: "CodeQL",
            security_alerts_threshold: "high_or_higher",
            alerts_threshold: "errors",
          },
        ],
      },
    },
  ],
};
