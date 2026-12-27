/**
 * Sent with every answer: nothing on the way keeps a copy, browsers don't guess the content type,
 * no page can frame an answer, and an answer can't load or run anything.
 */
const SAFE_HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
};

/**
 * @param {string} text
 * @param {number} [status]
 * @param {Record<string, string>} [headers]
 */
export function answerText(text, status = 200, headers = {}) {
  return new Response(text, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...SAFE_HEADERS, ...headers },
  });
}

/**
 * @param {unknown} body
 * @param {number} [status]
 */
export function answerJson(body, status = 200) {
  return Response.json(body, { status, headers: SAFE_HEADERS });
}

/**
 * A page of the website. It can load this website's own stylesheet, and nothing else.
 * @param {string} html
 */
export function answerHtml(html) {
  return new Response(html, {
    headers: {
      ...SAFE_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

/**
 * @param {URL} url
 * @param {302 | 308} status 308 when the address has moved for good.
 */
export function answerRedirect(url, status) {
  return new Response(null, { status, headers: { Location: url.href, ...SAFE_HEADERS } });
}
