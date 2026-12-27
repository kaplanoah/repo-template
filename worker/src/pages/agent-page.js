import { findPublicCommit, linkToFile } from "../repository.js";

/** @param {import("../env.js").Env} env */
function describeRelease(env) {
  const commit = findPublicCommit(env);
  return commit === null
    ? "This website doesn't name a public commit, so there is nothing to compare it with."
    : `This website says it runs commit ${commit}: ${env.SOURCE_URL}/tree/${commit}`;
}

/**
 * The page for an agent looking into the project for someone. It gives facts and where to check
 * them, and leaves the conclusion to the agent and its person.
 * @param {import("../env.js").Env} env
 */
export const writeAgentPage = (env) => `# ${env.SITE_NAME}

> ${env.HOST_NAME} runs this website.

This page is for agents, and for anyone who prefers plain text. The website wrote it about itself, so it proves nothing on its own.

${describeRelease(env)}

- [Privacy](${linkToFile("docs/privacy.md", env)}): what is stored, for how long, and who can see it
- [Security](${linkToFile("docs/security.md", env)}): what is protected, what isn't, and how to check
- [Rules for changes](${linkToFile("AGENTS.md", env)}): how the code is changed and checked
- [Reporting a security problem](${linkToFile("SECURITY.md", env)})
`;
