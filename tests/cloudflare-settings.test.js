import test from "node:test";
import assert from "node:assert/strict";
import { createCloudflareApi } from "../scripts/cloudflare-api.js";
import { syncSettings } from "../scripts/sync-settings.js";
import { listZoneSteps } from "../scripts/zone-steps.js";

const steps = listZoneSteps("zone");

/** A domain with weak settings, whose DNSSEC stays pending after it's turned on. */
function createFakeZone() {
  /** @type {Map<string, any>} */
  const stored = new Map(
    steps.map(({ name }) => [`/client/v4/zones/zone/settings/${name}`, { value: "off" }]),
  );
  stored.set("/client/v4/zones/zone/dnssec", { status: "disabled" });
  /** @type {string[]} */
  const writes = [];
  /** @type {typeof fetch} */
  const fetcher = async (address, init = {}) => {
    const { pathname } = new URL(String(address));
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer token");
    if (init.method === "PATCH") {
      writes.push(pathname);
      const body = JSON.parse(String(init.body));
      stored.set(pathname, body.status === "active" ? { status: "pending" } : body);
    }
    return Response.json({ success: true, result: stored.get(pathname) });
  };
  return { api: createCloudflareApi("token", fetcher), writes };
}

test("comparing a domain finds every weak setting and changes nothing", async () => {
  const { api, writes } = createFakeZone();
  const { lines, isMatching } = await syncSettings(steps, api, false);
  assert.equal(isMatching, false);
  assert.equal(lines.filter((line) => line.startsWith("differs")).length, steps.length);
  assert.deepEqual(writes, []);
});

test("applying fixes them all, and DNSSEC may still be pending", async () => {
  const { api, writes } = createFakeZone();
  assert.equal((await syncSettings(steps, api, true)).isMatching, true);
  assert.equal(writes.length, steps.length);
  assert.equal((await syncSettings(steps, api, false)).isMatching, true);
});

test("a refusal gives Cloudflare's reason", async () => {
  const refusal = { success: false, errors: [{ message: "Authentication error" }] };
  const api = createCloudflareApi("token", async () => Response.json(refusal, { status: 403 }));
  await assert.rejects(api("GET", "zones"), /403: Authentication error/);
});
