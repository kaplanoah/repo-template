// Weekly mutation testing (.github/workflows/mutation.yml): Stryker changes the Worker's code
// one small edit at a time and checks that a test fails each time.
export default {
  mutate: ["worker/src/**/*.js", "!worker/src/index.js", "!worker/src/pages/style.js"],
  testRunner: "command",
  // The secrets test reads what Git tracks, and Stryker's copy of the project isn't a repository.
  commandRunner: { command: "node --test 'tests/!(no-secrets).test.js'" },
  coverageAnalysis: "off",
  // The command runner needs no TypeScript, and Stryker trips over TypeScript 7 configs.
  ignorePatterns: ["tsconfig.json", "dist", ".wrangler", "reports", "node_modules"],
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ["clear-text", "progress", "html", "json"],
  htmlReporter: { fileName: "reports/mutation/mutation.html" },
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
};
