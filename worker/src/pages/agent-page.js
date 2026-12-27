import { quoteDocument, readSource } from "./documents.js";

/**
 * A version that isn't a commit never came from the public repository, such as one on a
 * developer's computer.
 * @param {import("./documents.js").Source} source
 */
const describeRelease = ({ url, version }) =>
  version === "main"
    ? "This website doesn't name a public commit, so there is nothing to compare it with."
    : `This website says it runs commit ${version}: ${url}/tree/${version}`;

/**
 * The page for an agent looking into the project for someone. It gives facts and where to check
 * them, and leaves the conclusion to the agent and its person.
 * @param {import("../env.js").Env} env
 * @param {import("../env.js").Documents} documents
 */
export function writeAgentPage(env, { privacy, security }) {
  const source = readSource(env);
  return `# ${env.SITE_NAME}

> ${env.HOST_NAME} runs this website. Its code is public at ${env.SOURCE_URL}

This page is for agents, and for anyone who prefers plain text. The website wrote it about itself, so it proves nothing on its own.

## Which code is running

${describeRelease(source)}

## Sources

- Code and history: ${env.SOURCE_URL}
- How changes are made and checked: ${env.SOURCE_URL}/blob/main/AGENTS.md
- Reporting a security problem: ${env.SOURCE_URL}/blob/main/SECURITY.md
- The rest of this page, as separate pages: /privacy and /security

${quoteDocument(privacy, source)}

${quoteDocument(security, source)}
`;
}
