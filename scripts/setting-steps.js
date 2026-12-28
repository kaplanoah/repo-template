import * as wanted from "../settings/github.js";
import { findDifferences } from "./find-differences.js";
import { findReviewGaps } from "./review-gaps.js";

/**
 * Sends one REST request, to GitHub or Cloudflare. A read of something that isn't set up gives null; any other
 * refusal throws.
 * @typedef {(method: string, path: string, body?: object) => Promise<any>} Api
 */

/**
 * One group of settings: how it differs from what's wanted, and how to fix that.
 * @typedef {object} Step
 * @property {string} name
 * @property {(api: Api) => Promise<string[]>} check
 * @property {(api: Api) => Promise<void>} apply
 */

/**
 * Settings that are read and written at one address.
 * @param {string} name
 * @param {string} path
 * @param {object} settings
 * @param {string} [method]
 * @returns {Step}
 */
const plainStep = (name, path, settings, method = "PUT") => ({
  name,
  check: async (api) => findDifferences(settings, await api("GET", path)),
  apply: async (api) => {
    await api(method, path, settings);
  },
});

/**
 * A feature that a PUT with no body turns on.
 * @param {string} name
 * @param {string} path
 * @param {(current: any) => boolean} isOn
 * @returns {Step}
 */
const switchStep = (name, path, isOn) => ({
  name,
  check: async (api) => (isOn(await api("GET", path)) ? [] : ["off, should be on"]),
  apply: async (api) => {
    await api("PUT", path);
  },
});

/**
 * Keeps every workflow on. GitHub turns off the scheduled ones in a new fork, and in a repository
 * where nothing has happened for 60 days.
 * @param {string} path
 * @returns {Step}
 */
const workflowsStep = (path) => {
  /** @param {Api} api @returns {Promise<{ id: number, path: string, state: string }[]>} */
  const readWorkflows = async (api) => {
    const all = (await api("GET", `${path}?per_page=100`))?.workflows ?? [];
    return all.filter(
      (/** @type {{ path: string, state: string }} */ workflow) =>
        workflow.path.startsWith(".github/workflows/") && workflow.state !== "deleted",
    );
  };
  return {
    name: "Workflows",
    check: async (api) => {
      const workflows = await readWorkflows(api);
      if (workflows.length === 0) return ["none are on: turn them on in the Actions tab"];
      return workflows
        .filter(({ state }) => state !== "active")
        .map((workflow) => `${workflow.path}: ${workflow.state}, should be active`);
    },
    apply: async (api) => {
      for (const { id, state } of await readWorkflows(api)) {
        if (state !== "active") await api("PUT", `${path}/${id}/enable`);
      }
    },
  };
};

/**
 * @param {string} path
 * @returns {Step}
 */
const productionBranchStep = (path) => {
  /** @param {Api} api @returns {Promise<{ id: number, name: string, type?: string }[]>} */
  const readPolicies = async (api) =>
    (await api("GET", `${path}?per_page=100`))?.branch_policies ?? [];
  /** @param {{ name: string, type?: string }} policy */
  const isMain = ({ name, type = "branch" }) =>
    name === wanted.PRODUCTION_BRANCH && type === "branch";
  return {
    name: "Branches that can use production",
    check: async (api) => {
      const policies = await readPolicies(api);
      const extra = policies.filter((policy) => !isMain(policy));
      return [
        ...(policies.some(isMain) ? [] : [`${wanted.PRODUCTION_BRANCH} isn't allowed`]),
        ...extra.map(({ name, type = "branch" }) => `the ${type} ${name} is allowed too`),
      ];
    },
    apply: async (api) => {
      const policies = await readPolicies(api);
      for (const policy of policies) {
        if (!isMain(policy)) await api("DELETE", `${path}/${policy.id}`);
      }
      if (!policies.some(isMain)) {
        await api("POST", path, { name: wanted.PRODUCTION_BRANCH, type: "branch" });
      }
    },
  };
};

/**
 * @param {string} path
 * @returns {Step}
 */
const rulesetStep = (path) => {
  const { name } = wanted.mainRuleset;
  /** @param {Api} api @returns {Promise<{ id: number } | undefined>} */
  const find = async (api) =>
    (await api("GET", `${path}?includes_parents=false&per_page=100`))?.find(
      (/** @type {{ name: string }} */ ruleset) => ruleset.name === name,
    );
  return {
    name: `Ruleset "${name}"`,
    check: async (api) => {
      const found = await find(api);
      if (!found) return ["doesn't exist"];
      return findDifferences(wanted.mainRuleset, await api("GET", `${path}/${found.id}`));
    },
    apply: async (api) => {
      const found = await find(api);
      if (found) await api("PUT", `${path}/${found.id}`, wanted.mainRuleset);
      else await api("POST", path, wanted.mainRuleset);
    },
  };
};

/**
 * @param {string} path
 * @param {{ name: string, color: string, description: string }} label
 * @returns {Step}
 */
const labelStep = (path, label) => ({
  name: `Label ${label.name}`,
  check: async (api) =>
    (await api("GET", `${path}/${encodeURIComponent(label.name)}`)) ? [] : ["doesn't exist"],
  apply: async (api) => {
    await api("POST", path, label);
  },
});

/**
 * Only the owner can give a reviewer its secret, so applying says what to do.
 * @param {string} repo
 * @returns {Step}
 */
const reviewStep = (repo) => ({
  name: "Automated reviews",
  check: (api) => findReviewGaps(api, repo),
  apply: async (api) => {
    throw new Error((await findReviewGaps(api, repo)).join(" "));
  },
});

/**
 * Every group of settings, in the order to apply them: main is protected last, once the checks it
 * requires can run.
 * @param {string} repo Its full name, like owner/name.
 * @returns {Step[]}
 */
export function listSteps(repo) {
  const root = `repos/${repo}`;
  const actions = `${root}/actions/permissions`;
  const production = `${root}/environments/production`;
  return [
    plainStep("Repository", root, wanted.repositorySettings, "PATCH"),
    switchStep(
      "Private vulnerability reports",
      `${root}/private-vulnerability-reporting`,
      (current) => current?.enabled === true,
    ),
    // This turns on the dependency graph too, which CI's check of new packages needs. GitHub
    // answers with an empty success when it's on, and "not found" when it's off.
    switchStep("Dependabot alerts", `${root}/vulnerability-alerts`, (current) => current !== null),
    switchStep(
      "Dependabot security updates",
      `${root}/automated-security-fixes`,
      (current) => current?.enabled === true,
    ),
    switchStep(
      "Releases that can't be changed",
      `${root}/immutable-releases`,
      (current) => current?.enabled === true,
    ),
    plainStep("Actions", actions, wanted.actionsPermissions),
    plainStep("Allowed actions", `${actions}/selected-actions`, wanted.allowedActions),
    plainStep("Workflow token", `${actions}/workflow`, wanted.workflowPermissions),
    plainStep(
      "Workflow approval for forks",
      `${actions}/fork-pr-contributor-approval`,
      wanted.forkApproval,
    ),
    workflowsStep(`${root}/actions/workflows`),
    plainStep("Production environment", production, wanted.productionEnvironment),
    productionBranchStep(`${production}/deployment-branch-policies`),
    ...wanted.labels.map((label) => labelStep(`${root}/labels`, label)),
    plainStep(
      "GitHub's own CodeQL setup is off",
      `${root}/code-scanning/default-setup`,
      wanted.defaultCodeScanning,
      "PATCH",
    ),
    reviewStep(repo),
    rulesetStep(`${root}/rulesets`),
  ];
}
