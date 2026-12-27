/** @type {Record<string, string>} */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** HTML that is already safe to place in a page. */
class SafeHtml {
  /** @param {string} text */
  constructor(text) {
    this.text = text;
  }
}

/**
 * Builds HTML with every value escaped, unless it is HTML this function already built.
 * @param {TemplateStringsArray} strings
 * @param {unknown[]} values
 */
export function html(strings, ...values) {
  return new SafeHtml(String.raw({ raw: strings }, ...values.map(renderValue)));
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function renderValue(value) {
  if (value instanceof SafeHtml) return value.text;
  if (Array.isArray(value)) return value.map(renderValue).join("");
  return String(value).replace(/[&<>"']/g, (character) => ESCAPES[character]);
}
