import { readAllPages } from "./github-rest.js";

/**
 * @typedef {object} Alert
 * @property {number} number
 * @property {{ id: string, severity?: string | null, security_severity_level?: string | null }} rule
 * @property {{ location?: { path?: string, start_line?: number } }} [most_recent_instance]
 */

/** @param {Alert} alert */
const readSeverity = ({ rule }) => rule.security_severity_level ?? rule.severity ?? "unknown";

/** @param {Alert} alert */
function renderAlert(alert) {
  const { number, rule, most_recent_instance: instance } = alert;
  const { path = "unknown file", start_line: line = "?" } = instance?.location ?? {};
  return `#${number} ${readSeverity(alert)} ${rule.id} ${path}:${line}`;
}

/** @param {Alert[]} alerts */
function countSeverities(alerts) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const severity of alerts.map(readSeverity)) {
    counts.set(severity, (counts.get(severity) ?? 0) + 1);
  }
  return [...counts].map(([severity, count]) => `${count} ${severity}`).join(", ");
}

/**
 * CodeQL's open alerts: a summary fit for a public log, and a line for each alert, which points at
 * a problem that may not be fixed yet.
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
  const counts = alerts.length > 0 ? `: ${countSeverities(alerts)}` : "";
  return {
    summary: `${alerts.length} open CodeQL alerts on ${ref}${counts}`,
    details: alerts.map(renderAlert).join("\n"),
  };
}
