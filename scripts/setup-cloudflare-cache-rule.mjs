#!/usr/bin/env node
/**
 * Creates (or updates) the Cloudflare Cache Rule that makes Cloudflare cache
 * public storefront HTML at the edge.
 *
 * Why: the app sends `Cloudflare-CDN-Cache-Control: public, s-maxage=60,
 * stale-while-revalidate=300` from apps/web/proxy.ts. Cloudflare only uses that
 * header for HTML once a Cache Rule marks the path as cache-eligible. After the
 * rule is active, visitors in the USA and Europe get HTML from the nearest
 * Cloudflare location instead of waiting for the origin.
 *
 * Usage:
 *   1. Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID in apps/web/.env.local
 *      (or the shell environment). Token needs Zone → Cache Rules → Edit and
 *      Zone → Zone → Read, scoped to this zone.
 *   2. Run from the repo root: node scripts/setup-cloudflare-cache-rule.mjs
 *   3. Verify with: curl -sI https://rankcoterie.abelocreative.com/ | grep -i cf-cache-status
 *      The first request is MISS; the next one should be HIT.
 */
import fs from "node:fs";
import path from "node:path";

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  const text = fs.readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!match || line.trim().startsWith("#")) continue;
    const [, key, raw] = match;
    let value = raw;
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const root = process.cwd();
for (const rel of [".env.local", ".env", "apps/web/.env.local", "apps/web/.env"]) {
  loadEnvFile(path.join(root, rel));
}

const token = (process.env.CLOUDFLARE_API_TOKEN ?? "").trim();
const zoneId = (process.env.CLOUDFLARE_ZONE_ID ?? "").trim();
if (!token || !zoneId) {
  console.error(
    "Missing CLOUDFLARE_API_TOKEN or CLOUDFLARE_ZONE_ID. Add them to apps/web/.env.local and run again.",
  );
  process.exit(1);
}

const RULE_DESCRIPTION = "Rank Coterie storefront HTML at the edge";

// Same paths that apps/web/proxy.ts marks cacheable; transactional and
// signed-in areas stay out of the edge cache.
const EXCLUDED_PREFIXES = [
  "/admin",
  "/api",
  "/apply",
  "/cart",
  "/checkout",
  "/claim",
  "/company",
  "/listing/login",
  "/orders",
  "/pay",
  "/search",
  "/upgrade",
  "/wishlist",
];

const expression = [
  'http.request.method in {"GET" "HEAD"}',
  ...EXCLUDED_PREFIXES.map(
    (prefix) => `not starts_with(http.request.uri.path, "${prefix}")`,
  ),
].join(" and ");

const rule = {
  action: "set_cache_settings",
  description: RULE_DESCRIPTION,
  enabled: true,
  expression,
  action_parameters: {
    cache: true,
    // Use the origin's Cloudflare-CDN-Cache-Control s-maxage=60 value.
    edge_ttl: { mode: "respect_origin" },
    browser_ttl: { mode: "respect_origin" },
  },
};

const base = `https://api.cloudflare.com/client/v4/zones/${zoneId}`;
const headers = {
  authorization: `Bearer ${token}`,
  "content-type": "application/json",
};

async function request(url, init = {}) {
  const res = await fetch(url, { ...init, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const detail = JSON.stringify(json.errors ?? json.messages ?? json);
    throw new Error(`Cloudflare API ${res.status}: ${detail}`);
  }
  return json.result;
}

const entryUrl = `${base}/rulesets/phases/http_request_cache_settings/entrypoint`;
let entrypoint = null;
const entryRes = await fetch(entryUrl, { headers });
if (entryRes.ok) {
  const json = await entryRes.json().catch(() => ({}));
  if (json.success) entrypoint = json.result;
}

const existingRules = Array.isArray(entrypoint?.rules) ? entrypoint.rules : [];
const rules = [
  ...existingRules.filter((r) => r.description !== RULE_DESCRIPTION),
  rule,
];

let saved;
if (entrypoint?.id) {
  saved = await request(`${base}/rulesets/${entrypoint.id}`, {
    method: "PUT",
    body: JSON.stringify({ rules }),
  });
} else {
  saved = await request(`${base}/rulesets`, {
    method: "POST",
    body: JSON.stringify({
      name: "default",
      kind: "zone",
      phase: "http_request_cache_settings",
      rules,
    }),
  });
}

console.log(`Saved cache rule "${RULE_DESCRIPTION}" in ruleset ${saved?.id ?? "(unknown)"}.`);
console.log("Wait ~1 minute, then check the response header cf-cache-status (first MISS, then HIT).");
