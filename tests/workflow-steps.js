import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

/**
 * The script of one step, as GitHub hands it to Bash.
 * @param {string} workflow
 * @param {string} name
 */
function readStepScript(workflow, name) {
  const [, step = ""] = workflow.split(`      - name: ${name}\n`);
  const [, script = ""] = /^ {8}run: \|\n((?: {10}.*\n|\n)+)/m.exec(step) ?? [];
  assert.notEqual(script, "", `no step called ${name} runs a script`);
  return script.replace(/^ {10}/gm, "");
}

/**
 * Runs the steps of one workflow on this machine.
 * @param {string} path
 */
export function createStepRunner(path) {
  const workflow = readFileSync(path, "utf8");
  /**
   * @param {string} name
   * @param {Record<string, string>} env
   * @param {string} [folder] Where it runs.
   */
  return (name, env, folder) => {
    const { status, stdout, stderr } = spawnSync(
      "bash",
      ["-e", "-o", "pipefail", "-c", readStepScript(workflow, name)],
      { cwd: folder, env: { PATH: process.env.PATH, ...env }, encoding: "utf8" },
    );
    return { status, output: stdout + stderr };
  };
}
