// Run by .github/workflows/code-scanning.yml, whose log is public.
import { listAlerts } from "./code-scanning-alerts.js";
import { createWorkflowGitHub } from "./github-rest.js";
import { sealText } from "./sealed-text.js";

const { PULL = "", READER_KEY = "" } = process.env;
const { summary, details } = await listAlerts(createWorkflowGitHub(), PULL);
console.log(summary);
if (READER_KEY !== "") console.log(sealText(`${summary}\n${details}`.trim(), READER_KEY));
else if (details !== "") console.log("Run `npm run alerts` for the details.");
