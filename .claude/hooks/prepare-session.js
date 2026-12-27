// Readies a Claude session, which starts from a fresh clone: turns on the repository's Git hooks,
// and installs packages when package-lock.json changed since the last install. Any failure is
// reported and lets the session start.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

/** @param {string} path */
const readModifiedTime = (path) => statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? 0;

try {
  process.chdir(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  execFileSync("git", ["config", "--local", "core.hooksPath", ".githooks"], { stdio: "ignore" });
  // npm rewrites this file on every install.
  const installedTime = readModifiedTime("node_modules/.package-lock.json");
  if (installedTime < readModifiedTime("package-lock.json")) {
    execFileSync("npm", ["ci"], { stdio: "ignore" });
    console.log("Installed packages with npm ci.");
  }
} catch {
  console.log(
    "Setup failed. Run npm ci, then git config --local core.hooksPath .githooks, before changing anything.",
  );
}
