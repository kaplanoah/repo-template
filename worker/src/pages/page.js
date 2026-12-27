import { readDocument, readSource, writeDocument } from "./documents.js";
import { html } from "./html.js";

/**
 * A whole page, ending with who runs the website and where to look closer.
 * @param {string} title
 * @param {ReturnType<typeof html>} body
 * @param {import("../env.js").Env} env
 */
const writePage = (title, body, env) =>
  html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <main>${body}</main>
        <footer>
          <nav aria-label="About this website">
            <a href="/">Home</a>
            <a href="/privacy">Privacy</a>
            <a href="/security">Security</a>
            <a href="/llms.txt">For agents</a>
            <a href="${env.SOURCE_URL}">Code</a>
          </nav>
          <p>${env.HOST_NAME} runs this website.</p>
        </footer>
      </body>
    </html>`.text;

/**
 * @param {string} markdown
 * @param {import("../env.js").Env} env
 */
export function writeDocumentPage(markdown, env) {
  const { title, blocks } = readDocument(markdown);
  const body = html`<h1>${title}</h1>
    ${writeDocument(blocks, readSource(env))}`;
  return writePage(title, body, env);
}

/**
 * The front page. Replace its body with the project's own.
 * @param {import("../env.js").Env} env
 */
export const writeFrontPage = (env) =>
  writePage(env.SITE_NAME, html`<h1>${env.SITE_NAME}</h1>`, env);
