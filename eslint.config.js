import js from "@eslint/js";
import globals from "globals";

// Each turns text into HTML, so text someone else wrote could run as code. Use textContent.
const HTML_WRITERS = ["innerHTML", "outerHTML", "insertAdjacentHTML"];

export default [
  { ignores: ["**/dist/", "node_modules/", "**/.wrangler/", ".stryker-tmp/", "reports/"] },
  js.configs.recommended,
  {
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      eqeqeq: "error",
      "no-restricted-properties": [
        "error",
        { object: "document", property: "write" },
        ...HTML_WRITERS.map((property) => ({ property })),
      ],
    },
  },
  {
    files: ["worker/**/*.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: [
      "tests/**/*.js",
      "scripts/**/*.js",
      "settings/**/*.js",
      ".claude/**/*.js",
      "*.{js,mjs}",
    ],
    languageOptions: { globals: { ...globals.node } },
  },
];
