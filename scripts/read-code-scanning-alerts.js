// Shows CodeQL's open alerts to whoever runs it, without publishing them:
//   npm run alerts           for main
//   npm run alerts -- 12     for pull request 12
import { setTimeout as wait } from "node:timers/promises";
import { callGitHub, readGitHubText } from "./github-cli.js";
import { readOwnRepository } from "./own-repository.js";
import { requestAlerts } from "./requested-alerts.js";

const PAUSE_MS = 5_000;

const [pull = ""] = process.argv.slice(2);
console.log(
  await requestAlerts({
    repository: readOwnRepository(),
    pull,
    api: callGitHub,
    readText: readGitHubText,
    pause: () => wait(PAUSE_MS),
  }),
);
