import { readAllPages } from "./github-rest.js";

/**
 * @typedef {object} Alert
 * @property {number} number
 * @property {{ id: string, severity?: string | null, security_severity_level?: string | null }} rule
 * @property {{ location?: { path?: string, start_line?: number } }} [most_recent_instance]
 */

/** @param {Alert} alert */
function renderAlert({ number, rule, most_recent_instance: instance }) {
  const severity = rule.security_severity_level ?? rule.severity ?? "unknown";
  const { path = "unknown file", start_line: line = "?" } = instance?.location ?? {};
  return `#${number} ${severity} ${rule.id} ${path}:${line}`;
}

/**
 * CodeQL's open alerts, a line each. The log that shows them is public, so they name only the rule
 * and the place, both of which anyone can find by running CodeQL on the public code.
 * @param {import("./github-rest.js").GitHub} github
 * @param {string} pull A pull request's number, or nothing for main.
 */
export async function listAlerts(github, pull) {
  if (pull !== "" && !/^[1-9]\d*$/.test(pull)) {
    throw new Error(`"${pull}" isn't a pull request's number.`);
  }
  const ref = pull === "" ? "refs/heads/main" : `refs/pull/${pull}/head`;
  const alerts = await readAllPages(
    github,
    `/code-scanning/alerts?tool_name=CodeQL&state=open&ref=${ref}`,
  );
  return [`${alerts.length} open CodeQL alerts on ${ref}`, ...alerts.map(renderAlert)];
}
