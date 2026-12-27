// Compares a domain's Cloudflare settings with settings/cloudflare.js. The token comes from the
// CLOUDFLARE_API_TOKEN environment variable (docs/setup.md):
//   npm run settings:cloudflare -- example.com           compare
//   npm run settings:cloudflare -- example.com --apply   change it to match
import { parseArgs } from "node:util";
import { createCloudflareApi } from "./cloudflare-api.js";
import { syncSettings } from "./sync-settings.js";
import { listZoneSteps } from "./zone-steps.js";

const { values, positionals } = parseArgs({
  options: { apply: { type: "boolean", default: false } },
  allowPositionals: true,
});

try {
  const [domain] = positionals;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!domain) throw new Error("Name the domain: npm run settings:cloudflare -- example.com");
  if (!token) throw new Error("Set CLOUDFLARE_API_TOKEN first, as docs/setup.md says.");
  const api = createCloudflareApi(token, fetch);
  const zones = await api("GET", `zones?name=${encodeURIComponent(domain)}`);
  if (zones.length === 0) throw new Error("This token can't see that domain.");
  const { lines, isMatching } = await syncSettings(listZoneSteps(zones[0].id), api, values.apply);
  console.log([domain, ...lines].join("\n"));
  if (!isMatching) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
