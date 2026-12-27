// Run after each push to main (.github/workflows/conflicts.yml).
import { setTimeout as wait } from "node:timers/promises";
import { flagConflicts } from "./find-conflicts.js";
import { createWorkflowGitHub } from "./github-rest.js";

const PAUSE_MS = 5_000;

const flagged = await flagConflicts(createWorkflowGitHub(), () => wait(PAUSE_MS));
console.log(
  flagged.length > 0
    ? `In conflict with main: ${flagged.map((number) => `#${number}`).join(", ")}.`
    : "No pull request is newly in conflict with main.",
);
