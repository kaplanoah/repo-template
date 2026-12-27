/**
 * Sent with every answer: nothing on the way keeps a copy, browsers don't guess the content type,
 * no page can frame an answer, no other website can load one or keep hold of its window, and an
 * answer can't load or run anything, or ask for the camera and the like.
 *
 * A project that apps sign in to, perhaps from a pop-up, must leave Cross-Origin-Opener-Policy out:
 * it cuts a pop-up off from the page that waits for it.
 */
const SAFE_HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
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
