// Run after a deploy's live check: fails when the project has its own domain and Cloudflare isn't
// enforcing HTTPS on it, which means settings/cloudflare.js was never applied there.
import { isHttpsEnforced } from "./https-redirect.js";

if (await isHttpsEnforced(String(process.env.SITE_URL), fetch)) {
  console.log("Cloudflare's HTTPS settings are in place, or the Worker is on workers.dev.");
} else {
  console.log(
    "::error::The new release is live, but Cloudflare isn't enforcing HTTPS on its domain. Apply the domain's settings, as \"Your own domain\" in docs/setup.md says, then re-run this job.",
  );
  process.exitCode = 1;
}
