// The Cloudflare settings every project's own domain gets. `npm run settings:cloudflare` compares
// a domain with these, and `--apply` changes it to match. The Worker's own settings are in
// worker/wrangler.toml, and it sends its own HSTS header, so other sites on the domain aren't
// forced to HTTPS by this.

/** Each setting's id in Cloudflare's API, and its value. */
export const zoneSettings = {
  ssl: "strict",
  always_use_https: "on",
  automatic_https_rewrites: "on",
  min_tls_version: "1.2",
  tls_1_3: "on",
};
