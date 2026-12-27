const ROOT = "repos/someone/project";
const PRODUCTION = `${ROOT}/environments/production`;
const POLICIES = `${PRODUCTION}/deployment-branch-policies`;
const RULESETS = `${ROOT}/rulesets`;

/**
 * Plays the GitHub addresses the settings use, starting from a repository with none of
 * them set as wanted, and adds the extra fields GitHub sends back.
 */
export function createFakeGitHub() {
  /** @type {Map<string, any>} */
  const stored = new Map([
    [ROOT, { full_name: "someone/project", has_wiki: true, allow_merge_commit: true }],
    [`${ROOT}/actions/permissions`, { enabled: true, allowed_actions: "all" }],
    [`${ROOT}/code-scanning/default-setup`, { state: "configured" }],
  ]);
  /** @type {{ id: number, name: string, type?: string }[]} */
  let policies = [];
  /** @type {any[]} */
  let rulesets = [];
  /** @type {string[]} */
  const writes = [];
  let nextId = 1;

  /** @type {import("../scripts/setting-steps.js").Api} */
  const api = async (method, fullPath, body) => {
    const [path] = fullPath.split("?");
    if (method === "GET") {
      if (path === POLICIES) return stored.has(PRODUCTION) ? { branch_policies: policies } : null;
      if (path === RULESETS) return rulesets.map(({ id, name }) => ({ id, name }));
      return stored.get(path) ?? null;
    }
    writes.push(`${method} ${path}`);
    const id = Number(path.split("/").at(-1));
    if (path.startsWith(POLICIES)) {
      if (method === "DELETE") policies = policies.filter((policy) => policy.id !== id);
      else policies.push({ id: nextId++, .../** @type {{ name: string }} */ (body) });
    } else if (path.startsWith(RULESETS)) {
      const ruleset = { created_at: "now", ...body, id: method === "POST" ? nextId++ : id };
      rulesets = [...rulesets.filter((other) => other.id !== id), ruleset];
      stored.set(`${RULESETS}/${ruleset.id}`, ruleset);
    } else if (path === `${ROOT}/labels`) {
      const { name } = /** @type {{ name: string }} */ (body);
      stored.set(`${path}/${encodeURIComponent(name)}`, body);
    } else {
      stored.set(path, { ...stored.get(path), ...(body ?? { enabled: true }) });
    }
    return {};
  };

  return {
    api,
    writes,
    /** @param {string} name */
    allowBranch: (name) => policies.push({ id: nextId++, name, type: "branch" }),
    /** @param {(ruleset: any) => void} change */
    changeRuleset: (change) => change(rulesets[0]),
  };
}
