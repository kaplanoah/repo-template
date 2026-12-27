import { zoneSettings } from "../settings/cloudflare.js";
import { findDifferences } from "./find-differences.js";

/**
 * Every group of settings for one domain, in the same shape as the GitHub ones.
 * @param {string} zoneId
 * @returns {import("./setting-steps.js").Step[]}
 */
export function listZoneSteps(zoneId) {
  const root = `zones/${zoneId}`;
  return [
    ...Object.entries(zoneSettings).map(([id, value]) => ({
      name: id,
      /** @param {import("./setting-steps.js").Api} api */
      check: async (api) => findDifferences({ value }, await api("GET", `${root}/settings/${id}`)),
      /** @param {import("./setting-steps.js").Api} api */
      apply: async (api) => {
        await api("PATCH", `${root}/settings/${id}`, { value });
      },
    })),
    {
      name: "DNSSEC",
      // It stays pending until the domain's registrar publishes the key.
      check: async (api) => {
        const { status } = await api("GET", `${root}/dnssec`);
        return status === "active" || status === "pending" ? [] : [`${status}, should be active`];
      },
      apply: async (api) => {
        await api("PATCH", `${root}/dnssec`, { status: "active" });
      },
    },
  ];
}
