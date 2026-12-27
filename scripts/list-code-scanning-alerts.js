// Run by hand from .github/workflows/code-scanning.yml.
import { listAlerts } from "./code-scanning-alerts.js";
import { createWorkflowGitHub } from "./github-rest.js";

console.log((await listAlerts(createWorkflowGitHub(), process.env.PULL ?? "")).join("\n"));
