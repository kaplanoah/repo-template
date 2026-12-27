/** A version that isn't a commit was built somewhere else, such as on a developer's computer. */
const PUBLIC_COMMIT = /^[\da-f]{12}$/;

/**
 * The public commit the live version was built from, or null when it names none.
 * @param {import("./env.js").Env} env
 */
export const findPublicCommit = ({ VERSION }) =>
  PUBLIC_COMMIT.test(VERSION.tag) ? VERSION.tag : null;

/**
 * Where to read a file as it is in the live version, or as it is now when that names no commit.
 * @param {string} path
 * @param {import("./env.js").Env} env
 */
export const linkToFile = (path, env) =>
  new URL(`${env.SOURCE_URL}/blob/${findPublicCommit(env) ?? "main"}/${path}`);
