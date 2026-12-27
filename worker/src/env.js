/**
 * What the Worker is given, as worker/wrangler.toml sets it up.
 * @typedef {object} Env
 * @property {string} SITE_NAME
 * @property {string} HOST_NAME Who runs this copy of the project.
 * @property {string} SOURCE_URL The public repository this copy is built from.
 * @property {{ tag: string }} VERSION The live version. Its tag is the commit it was deployed from.
 */

/**
 * The text of the documents the website shows, as Markdown.
 * @typedef {object} Documents
 * @property {string} privacy
 * @property {string} security
 */

export {};
