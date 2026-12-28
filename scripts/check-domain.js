// Run after a deploy's live check: fails when the project has its own domain and Cloudflare isn't
// enforcing HTTPS on it, which means settings/cloudflare.js was never applied there.
import { findDomainProblem } from "./https-redirect.js";

const problem = await findDomainProblem(String(process.env.SITE_URL), fetch);
if (problem === null) {
  console.log("Cloudflare's HTTPS settings are in place, or the Worker is on workers.dev.");
} else {
  console.log(`::error::The new release is live, but ${problem}`);
  process.exitCode = 1;
}
