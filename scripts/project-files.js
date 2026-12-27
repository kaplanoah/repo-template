const TEMPLATE_NAME = "repo-template";

/**
 * @typedef {object} Project
 * @property {string} owner Its GitHub owner.
 * @property {string} name Its repository name, which is also its Worker's.
 * @property {string} description One sentence saying what it does.
 */

/**
 * Reads what to call the new project, or says what's wrong with it.
 * @param {string | undefined} fullName Like owner/name.
 * @param {string | undefined} description
 * @returns {Project}
 */
export function readProject(fullName, description) {
  // A Worker's name allows only these, and its workers.dev address only 63 characters.
  const match = /^([\w-]+)\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)$/.exec(fullName ?? "");
  if (!match) {
    throw new Error(
      "Give the repository as owner/name. The name can hold lowercase letters, digits, and dashes, up to 63 characters.",
    );
  }
  if (!description?.trim() || /[\r\n]/.test(description)) {
    throw new Error("Give a description too: one line, in quotes, saying what the project does.");
  }
  return { owner: match[1], name: match[2], description: description.trim() };
}

/**
 * The files that name the template, rewritten for the new project.
 * @param {Record<"package.json" | "package-lock.json" | "worker/wrangler.toml" | "docs/project-readme.md" | "CONTRIBUTING.md", string>} texts
 * @param {Project} project
 * @returns {Record<string, string>}
 */
export function writeProjectFiles(texts, { owner, name, description }) {
  const manifest = JSON.parse(texts["package.json"]);
  manifest.name = name;
  manifest.description = description;
  manifest.repository.url = `https://github.com/${owner}/${name}`;
  delete manifest.scripts["start-project"];

  const lock = JSON.parse(texts["package-lock.json"]);
  lock.name = name;
  lock.packages[""].name = name;

  return {
    "package.json": `${JSON.stringify(manifest, null, 2)}\n`,
    "package-lock.json": `${JSON.stringify(lock, null, 2)}\n`,
    "worker/wrangler.toml": texts["worker/wrangler.toml"]
      .replace(/^HOST_NAME = .*$/m, () => `HOST_NAME = "${owner}"`)
      .replace(/^SOURCE_URL = .*$/m, () => `SOURCE_URL = "https://github.com/${owner}/${name}"`)
      .replaceAll(`"${TEMPLATE_NAME}"`, () => `"${name}"`),
    "CONTRIBUTING.md": texts["CONTRIBUTING.md"].replaceAll(
      `kaplanoah/${TEMPLATE_NAME}`,
      () => `${owner}/${name}`,
    ),
    "README.md": texts["docs/project-readme.md"]
      .replaceAll("PROJECT_OWNER", () => owner)
      .replaceAll("PROJECT_NAME", () => name)
      .replaceAll("PROJECT_DESCRIPTION", () => description),
  };
}
