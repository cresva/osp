// Smoke test for @cresva/sdk against the live api.cresva.ai endpoint.
// Runs three real network calls and reports per-method status.
//
// Usage: node test/smoke-test.mjs

import {
  CresvaClient,
  CresvaApiError,
  CresvaNetworkError,
  NotImplementedError,
} from "../dist/index.js";

const BRAND = "demo_acp_store_v1";
const client = new CresvaClient();

const results = [];

async function step(name, fn) {
  const t0 = Date.now();
  try {
    const value = await fn();
    const ms = Date.now() - t0;
    results.push({ name, ok: true, ms, value });
    console.log(`✓ ${name} (${ms}ms)`);
    return value;
  } catch (err) {
    const ms = Date.now() - t0;
    const kind =
      err instanceof CresvaApiError
        ? `CresvaApiError ${err.status} ${err.code}`
        : err instanceof CresvaNetworkError
          ? "CresvaNetworkError"
          : err.constructor?.name || "Error";
    results.push({ name, ok: false, ms, kind, message: err.message });
    console.log(`✗ ${name} (${ms}ms) — ${kind}: ${err.message}`);
    return null;
  }
}

console.log(`Target: https://api.cresva.ai`);
console.log(`Brand:  ${BRAND}\n`);

const acp = await step("client.discover(brand)", () => client.discover(BRAND));
if (acp) {
  console.log(
    `   brand_name=${acp.brand_name} acp_version=${acp.acp_version} ` +
      `capabilities=${acp.capabilities.join(",")}`,
  );
}

const list = await step("client.products.list(brand)", () =>
  client.products.list(BRAND),
);
if (list) {
  console.log(
    `   ${list.products.length}/${list.meta.total} products, ` +
      `first=${list.products[0]?.id ?? "(none)"}`,
  );
}

const search = await step(
  'client.products.search(brand, "running marathon")',
  () => client.products.search(BRAND, "running marathon"),
);
if (search) {
  console.log(
    `   query="${search.query}" matched=${search.products.length}, ` +
      `top=${search.products[0]?.id ?? "(none)"} ` +
      `relevance=${search.products[0]?.relevance ?? "(n/a)"}`,
  );
}

// Bonus: confirm NotImplementedError surfaces cleanly for the deferred API.
let niThrew = false;
try {
  await client.transactions.create(BRAND, {});
} catch (err) {
  niThrew = err instanceof NotImplementedError;
}
console.log(
  `${niThrew ? "✓" : "✗"} client.transactions.create throws NotImplementedError`,
);

console.log("\n--- Summary ---");
const passed = results.filter((r) => r.ok).length;
console.log(`${passed}/${results.length} live methods passed`);
for (const r of results) {
  const tag = r.ok ? "PASS" : "FAIL";
  console.log(`  [${tag}] ${r.name}${r.ok ? "" : ` — ${r.kind}: ${r.message}`}`);
}
if (passed !== results.length) {
  process.exitCode = 1;
}
