#!/usr/bin/env node
/**
 * Checks an ads config (the /tutor/ landing page; see ads.js) before it goes to Secret Manager.
 *
 *   node scripts/check-ads.js [data/ads/ads-config.json] [--pricing pricing.json | --live]
 *
 * 1. The config's own rules (ads.js problems()): four topics with en + es text, pricing_key, a parseable
 *    ends_at with an explicit offset (after starts_at when set), percent_off 1–50, sessions ≥ 1, only known
 *    {tokens} in promo.copy and the same keys in both languages; headline variants (topics.<t>.variants, chosen
 *    with ?v=): ids a–z/0–9/"-" (1–20), no id twice, en.h1 + es.h1 (≤ 70 characters), eyebrow in both languages or
 *    neither, a stat with value (1–100 or text), text.en/es and source null or en/es, and no unknown key anywhere.
 * 2. The prices: every promo price is computed from the regular prices and compared with
 *    promo.expected_prices; any mismatch fails and names the item. The regular prices come from
 *      --live               the current `site-pricing` secret (gcloud, project jalex-hub; scripts/set-ads.sh uses this)
 *      --pricing <file>     a local pricing file (the format of scripts/set-pricing.sh)
 *      (neither)            the built-in prices in pricing.js, which the site shows when site-pricing isn't set
 *                           (npm test checks the repo file this way)
 * Warnings print but don't fail. Exit 1 on any error.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const ads = require(path.join(ROOT, "ads.js"));
const pricing = require(path.join(ROOT, "pricing.js"));

const args = process.argv.slice(2);
let file = path.join(ROOT, "data/ads/ads-config.json"), pricingFile = null, live = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--pricing") pricingFile = args[++i];
  else if (args[i] === "--live") live = true;
  else if (args[i].startsWith("-")) { console.error(`unknown option ${args[i]}`); process.exit(2); }
  else file = args[i];
}
const rel = path.relative(process.cwd(), file) || file;
const fail = (msgs) => {
  console.error(`check-ads: ${rel}: ${msgs.length} error(s)`);
  for (const m of msgs) console.error(`  - ${m}`);
  process.exit(1);
};

let c, raw;
try { raw = fs.readFileSync(file, "utf8"); c = JSON.parse(raw); } catch (e) { fail([`can't read it as JSON: ${e.message}`]); }
const errs = [...ads.duplicateKeys(raw).map((d) => `duplicate key: ${d}`), ...ads.problems(c)];
if (errs.length) fail(errs);

let p, from;
try {
  if (live) {
    const raw = require("node:child_process").execFileSync("gcloud", ["secrets", "versions", "access", "latest", "--secret=site-pricing", "--project=jalex-hub"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    p = pricing.parse(raw);
    from = "the site-pricing secret (latest version)";
  } else if (pricingFile) {
    p = pricing.parse(fs.readFileSync(pricingFile, "utf8"));
    from = pricingFile;
  } else {
    p = pricing.FALLBACK;
    from = "the built-in prices (pricing.js)";
  }
} catch (e) {
  fail([`can't read the regular prices${live ? " from site-pricing" : ""}: ${e.message.split("\n")[0]}`]);
}
const priceErrs = ads.priceProblems(c, p);
if (priceErrs.length) fail(priceErrs.map((m) => `price check against ${from}: ${m}`));

for (const w of ads.warnings(c)) console.warn(`check-ads: warning: ${w}`);
console.log(`check-ads: ${rel}: valid; prices match ${from}\n${ads.summary(c, p)}`);
