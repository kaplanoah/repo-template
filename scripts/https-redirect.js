const REQUEST_TIMEOUT_MS = 10_000;

/** Cloudflare's "Always Use HTTPS" answers with this. The Worker's own redirect is a 308. */
const CLOUDFLARE_REDIRECT_STATUS = 301;

/**
 * Asks for an address over plain HTTP, and gives the status that sends it to the same address over
 * HTTPS, or null when anything else comes back.
 * @param {string} siteUrl
 * @param {typeof fetch} fetcher
 */
export async function readHttpsRedirect(siteUrl, fetcher) {
  const secure = new URL("/health", siteUrl);
  const plain = new URL(secure);
  plain.protocol = "http:";
  const { status, headers } = await fetcher(plain, {
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const isRedirect = status === 301 || status === 308;
  return isRedirect && headers.get("location") === secure.href ? status : null;
}

/**
 * Whether Cloudflare enforces HTTPS before the Worker runs. Its setting belongs to a domain of
 * your own; workers.dev is Cloudflare's, so there the Worker's redirect is all there is.
 * @param {string} siteUrl
 * @param {typeof fetch} fetcher
 */
export async function isHttpsEnforced(siteUrl, fetcher) {
  if (new URL(siteUrl).hostname.endsWith(".workers.dev")) return true;
  return (await readHttpsRedirect(siteUrl, fetcher)) === CLOUDFLARE_REDIRECT_STATUS;
}
