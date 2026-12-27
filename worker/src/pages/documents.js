import { html } from "./html.js";

/**
 * Shows docs/privacy.md and docs/security.md. The website, the page for agents and the repository
 * all use these same files, so they can't disagree.
 *
 * Where the running code is published: its repository, and the commit, or main when the Worker
 * names no public commit.
 * @typedef {{ url: string, version: string }} Source
 *
 * @typedef {{ kind: "heading", level: number, text: string }} Heading
 * @typedef {{ kind: "paragraph", text: string }} Paragraph
 * @typedef {{ kind: "list", isNumbered: boolean, items: string[] }} List
 * @typedef {{ kind: "table", header: string[], rows: string[][] }} Table
 * @typedef {Heading | Paragraph | List | Table} Block
 */

const HEADING = /^(#{1,3}) (.+)$/;
const LIST_ITEM = /^(-|\d+\.) (.+)$/;
const TABLE_RULE = /^\|( -+ \|)+$/;
const STYLED_TEXT =
  /\*\*(?<bold>[^*`[\]]+)\*\*|`(?<code>[^`]+)`|\[(?<label>[^*`[\]]+)\]\((?<target>[^()\s]+)\)/g;
const UNREAD_MARKUP = /[*`[\]<>|_\\]/;
const PUBLIC_COMMIT = /^[\da-f]{12}$/;
const DOCUMENT_FOLDER = "docs/";
const PAGES = new Map([
  ["docs/privacy.md", "/privacy"],
  ["docs/security.md", "/security"],
]);

/**
 * @param {import("../env.js").Env} env
 * @returns {Source}
 */
export const readSource = ({ SOURCE_URL, VERSION }) => ({
  url: SOURCE_URL,
  version: PUBLIC_COMMIT.test(VERSION.tag) ? VERSION.tag : "main",
});

/** Says which text can't be shown, so a test catches it before anyone sees a page with stray marks. */
const makeMarkupError = (/** @type {string} */ text) =>
  new Error(`documents.js can't show this Markdown: ${text}`);

/** @param {string} line */
const readTableRow = (line) => line.slice(2, -2).split(" | ");

/**
 * @param {string} chunk Lines with no blank line between them.
 * @returns {Block}
 */
function readBlock(chunk) {
  const lines = chunk.split("\n");
  const heading = HEADING.exec(chunk);
  if (heading !== null) return { kind: "heading", level: heading[1].length, text: heading[2] };
  if (lines.length > 2 && TABLE_RULE.test(lines[1])) {
    const [header, , ...rows] = lines;
    return { kind: "table", header: readTableRow(header), rows: rows.map(readTableRow) };
  }
  const items = lines.map((line) => LIST_ITEM.exec(line));
  if (items.every((item) => item !== null)) {
    const isNumbered = items[0][1] !== "-";
    return { kind: "list", isNumbered, items: items.map((item) => item[2]) };
  }
  if (lines.length > 1) throw makeMarkupError(chunk);
  return { kind: "paragraph", text: chunk };
}

/**
 * Reads the small part of Markdown the documents use, and refuses the rest.
 * @param {string} markdown
 * @returns {{ title: string, blocks: Block[] }}
 */
export function readDocument(markdown) {
  const [title, ...blocks] = markdown
    .trim()
    .split(/\n{2,}/)
    .map(readBlock);
  if (title.kind !== "heading" || title.level !== 1) throw makeMarkupError("a missing title");
  return { title: title.text, blocks };
}

/**
 * Where a link in a document leads from outside the repository: to the same version of the file
 * that the website runs.
 * @param {string} target
 * @param {Source} source
 */
function resolveLink(target, source) {
  if (target.startsWith("https://")) return target;
  if (target.includes(":")) throw makeMarkupError(target);
  const { pathname, hash } = new URL(target, `https://repository.invalid/${DOCUMENT_FOLDER}`);
  return `${source.url}/blob/${source.version}${pathname}${hash}`;
}

/**
 * @param {string} target
 * @param {Source} source
 */
function resolvePageLink(target, source) {
  return PAGES.get(DOCUMENT_FOLDER + target) ?? resolveLink(target, source);
}

/** @param {string} text */
function checkPlain(text) {
  if (UNREAD_MARKUP.test(text)) throw makeMarkupError(text);
  return text;
}

/**
 * @param {string} text
 * @param {Source} source
 */
function writeStyledText(text, source) {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(STYLED_TEXT)) {
    const { bold, code, label, target } = match.groups ?? {};
    parts.push(checkPlain(text.slice(end, match.index)));
    if (bold !== undefined) parts.push(html`<strong>${bold}</strong>`);
    else if (code !== undefined) parts.push(html`<code>${code}</code>`);
    else parts.push(html`<a href="${resolvePageLink(target, source)}">${label}</a>`);
    end = match.index + match[0].length;
  }
  parts.push(checkPlain(text.slice(end)));
  return parts;
}

/**
 * @param {Block} block
 * @param {Source} source
 */
function writeBlock(block, source) {
  const write = (/** @type {string} */ text) => writeStyledText(text, source);
  switch (block.kind) {
    case "heading":
      return block.level === 2
        ? html`<h2>${write(block.text)}</h2>`
        : html`<h3>${write(block.text)}</h3>`;
    case "paragraph":
      return html`<p>${write(block.text)}</p>`;
    case "list": {
      const items = block.items.map((item) => html`<li>${write(item)}</li>`);
      return block.isNumbered
        ? html`<ol>
            ${items}
          </ol>`
        : html`<ul>
            ${items}
          </ul>`;
    }
    case "table":
      return html`<table>
        <thead>
          <tr>
            ${block.header.map((cell) => html`<th scope="col">${write(cell)}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${block.rows.map(
            (row) =>
              html`<tr>
                ${row.map((cell) => html`<td>${write(cell)}</td>`)}
              </tr>`,
          )}
        </tbody>
      </table>`;
  }
}

/**
 * @param {Block[]} blocks
 * @param {Source} source
 */
export const writeDocument = (blocks, source) =>
  html`${blocks.map((block) => writeBlock(block, source))}`;

/**
 * The document as plain text inside a longer page: headings one level down, and links that work
 * from anywhere.
 * @param {string} markdown
 * @param {Source} source
 */
export const quoteDocument = (markdown, source) =>
  markdown
    .trim()
    .replace(/^#/gm, "##")
    .replace(/\]\(([^()\s]+)\)/g, (_link, target) => `](${resolveLink(target, source)})`);
