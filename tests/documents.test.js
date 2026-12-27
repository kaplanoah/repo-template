import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { quoteDocument, readDocument, writeDocument } from "../worker/src/pages/documents.js";

const SOURCE = { url: "https://github.com/someone/things", version: "0123456789ab" };

/** @param {string} markdown */
const show = (markdown) =>
  writeDocument(readDocument(`# Title\n\n${markdown}`).blocks, SOURCE).text;

test("the project's documents can be shown, and every file they link to exists", () => {
  for (const path of ["docs/privacy.md", "docs/security.md"]) {
    const markdown = readFileSync(path, "utf8");
    assert.match(writeDocument(readDocument(markdown).blocks, SOURCE).text, /<h2>/);
    const links = quoteDocument(markdown, SOURCE).matchAll(/\/blob\/0123456789ab\/([^)#]+)/g);
    for (const [, linked] of links) assert.ok(existsSync(linked), linked);
  }
});

test("each kind of block and text is shown as what it is", () => {
  assert.equal(show("## Part"), "<h2>Part</h2>");
  assert.equal(show("### Smaller"), "<h3>Smaller</h3>");
  assert.equal(
    show("**Bold** and `code_1`."),
    "<p><strong>Bold</strong> and <code>code_1</code>.</p>",
  );
  assert.match(show("- One\n- Two"), /<ul>\s*<li>One<\/li><li>Two<\/li>\s*<\/ul>/);
  assert.match(show("1. One\n2. Two"), /<ol>\s*<li>One<\/li><li>Two<\/li>\s*<\/ol>/);
  const table = show("| A | B |\n| --- | --- |\n| 1 | 2 |");
  assert.match(table, /<th scope="col">A<\/th><th scope="col">B<\/th>/);
  assert.match(table, /<td>1<\/td><td>2<\/td>/);
});

test("a link leads to the website's own page, or to the version of the file it runs", () => {
  assert.equal(show("[P](privacy.md)"), '<p><a href="/privacy">P</a></p>');
  assert.equal(
    show("[R](../README.md#check)"),
    `<p><a href="${SOURCE.url}/blob/${SOURCE.version}/README.md#check">R</a></p>`,
  );
  assert.equal(show("[E](https://example.com/)"), '<p><a href="https://example.com/">E</a></p>');
  assert.equal(
    quoteDocument("# T\n\n[P](privacy.md)", SOURCE),
    `## T\n\n[P](${SOURCE.url}/blob/${SOURCE.version}/docs/privacy.md)`,
  );
});

test("text is never taken for HTML, and Markdown the pages can't show is refused", () => {
  assert.match(show("`<script>`"), /&lt;script&gt;/);
  for (const markdown of [
    "<b>Hi</b>",
    "*Slanted*",
    "_Slanted_",
    "[Run](javascript:alert)",
    "[Broken](a b)",
    "One line\nand another",
    "- One\n  - Inside",
    "```\ncode\n```",
  ]) {
    assert.throws(() => show(markdown), /can't show this Markdown/, markdown);
  }
  assert.throws(() => readDocument("No title"));
});
