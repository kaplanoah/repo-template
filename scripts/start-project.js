// Turns a fresh copy of the template into a project of its own, once, then removes itself:
//   npm run start-project -- owner/name "What it does."
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { readProject, writeProjectFiles } from "./project-files.js";

const ONE_TIME_FILES = [
  "docs/project-readme.md",
  "scripts/project-files.js",
  "scripts/start-project.js",
  "tests/project-files.test.js",
];

/** @param {string} path */
const locate = (path) => new URL(`../${path}`, import.meta.url);
/** @param {string} path */
const read = (path) => readFileSync(locate(path), "utf8");

try {
  const project = readProject(process.argv[2], process.argv[3]);
  const files = writeProjectFiles(
    {
      "package.json": read("package.json"),
      "package-lock.json": read("package-lock.json"),
      "worker/wrangler.toml": read("worker/wrangler.toml"),
      "docs/project-readme.md": read("docs/project-readme.md"),
      "CONTRIBUTING.md": read("CONTRIBUTING.md"),
    },
    project,
  );
  for (const [path, text] of Object.entries(files)) writeFileSync(locate(path), text);
  for (const path of ONE_TIME_FILES) rmSync(locate(path));
  console.log(`This is now ${project.owner}/${project.name}. Next: docs/setup.md, step 3.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
