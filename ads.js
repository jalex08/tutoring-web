/**
 * Google Ads landing page (/tutor/, /es/tutor/): one source for the server (fills the page at request time),
 * the build (checks the bundled config against the template) and scripts/check-ads.js (validates a file before
 * scripts/set-ads.sh sends it to Secret Manager). No dependencies.
 *
 * The live config is the JSON secret `site-ads`; data/ads/ads-config.json is the bundled fallback (and the file
 * you edit). Everything ad-specific comes from it: the offer and its deadline, each topic's eyebrow, H1, sub,
 * "why" heading and WhatsApp text, and the stats. Prices come from `site-pricing` (pricing.js), never from here:
 *
 *   single session  promo = floor(regular × (1 − p))                                   p = percent_off / 100
 *   plan            promo = floor(planPrice − n × (planPrice ÷ planSessions) × p)      n = sessions
 *   plan per hour   round(promoPlan ÷ planSessions)                                    (the "about $71/hour" note)
 *
 * (computed in whole numbers, so there is no floating-point rounding). The offer shows only while
 * promo.active, starts_at (if set) ≤ now ≤ ends_at, AND every computed price equals promo.expected_prices.
 * Otherwise the page shows the regular prices with no offer anywhere.
 *
 * Validate a file:  node ads.js data/ads/ads-config.json [pricing.json]
 */
"use strict";

const pricingLib = require("./pricing.js");

const TOPICS = ["calculus", "physics", "engineering", "highschool"];
const TOPIC_TEXT_KEYS = ["eyebrow", "h1", "sub", "why_heading", "whatsapp"];
const LANGS = ["en", "es"];
const LEVELS = ["college", "hs"];
const PRICING_KEYS = { hs: { rate: "highSchool", plan: "hs-monthly" }, college: { rate: "college", plan: "college-semester" }, engineering: { rate: "engineering", plan: "engineering-semester" } };
const PROBLEMS = ["ladder", "projectile", "rc"];
const TOKENS = ["pct", "n", "date", "date_short", "regular", "per_hour"];
// the stat line has page text only for these topics (pages/tutor-parts.html, stat-data-<topic>)
const STAT_TOPICS = ["calculus", "physics"];
// promo.expected_prices: item -> what it is computed from
const EXPECTED = {
  hs_single: { key: "hs", kind: "single" },
  college_single: { key: "college", kind: "single" },
  engineering_single: { key: "engineering", kind: "single" },
  hs_monthly_first_month: { key: "hs", kind: "plan" },
  college_semester: { key: "college", kind: "plan" },
  engineering_semester: { key: "engineering", kind: "plan" },
};
// "FIU public grade data for MAC 2311, 2022–2025, via Stats For Good. Withdrawals not counted." (years optional):
// the Spanish footer line is built from these parts; any other wording is shown in English (lang="en").
const SOURCE_RE = /^(\S+) public grade data for ([^,]+?)(?:, (\d{4}–\d{4}))?, via Stats For Good\. Withdrawals not counted\.$/;

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isStr = (v) => typeof v === "string" && v.trim() !== "";
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
// headline variants (?v=): topics[t].variants[id] = { en: { h1, eyebrow? }, es: { h1, eyebrow? }, stat? }
const VARIANT_ID_RE = /^[a-z0-9-]{1,20}$/;
const H1_MAX = 70;
const OFFSET_RE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;

// --- validation -------------------------------------------------------------------------------
/** Every problem with an ads config (empty array = valid). Prices are checked separately (priceProblems). */
function problems(c) {
  const out = [];
  if (!isObj(c)) return ["the ads config must be a JSON object"];
  if (!isInt(c.revision, 1, 1e6)) out.push(`revision must be a whole number ≥ 1, got ${JSON.stringify(c.revision)}`);

  const pg = c.page;
  if (!isObj(pg)) out.push("page must be an object");
  else {
    if (!/^1\d{10}$/.test(String(pg.whatsapp_number || ""))) out.push(`page.whatsapp_number must be 11 digits starting with 1 (U.S.), got ${JSON.stringify(pg.whatsapp_number)}`);
    if (!/^https:\/\//.test(String(pg.google_reviews_url || ""))) out.push(`page.google_reviews_url must be an https URL, got ${JSON.stringify(pg.google_reviews_url)}`);
    if (pg.default_topic !== undefined && !TOPICS.includes(pg.default_topic)) out.push(`page.default_topic must be one of ${TOPICS.join(", ")}, got ${JSON.stringify(pg.default_topic)}`);
    if (pg.routes !== undefined && (!isObj(pg.routes) || pg.routes.en !== "/tutor/" || pg.routes.es !== "/es/tutor/")) out.push('page.routes must be {"en": "/tutor/", "es": "/es/tutor/"} (the routes are in server.js)');
    if (pg.noindex !== undefined && pg.noindex !== true) out.push("page.noindex must be true (the page is noindex by design)");
    if (pg.in_sitemap !== undefined && pg.in_sitemap !== false) out.push("page.in_sitemap must be false");
    if (pg.variant_param !== undefined && pg.variant_param !== "v") out.push(`page.variant_param must be "v" (the parameter is read in server.js), got ${JSON.stringify(pg.variant_param)}`);
  }

  const pr = c.promo;
  if (!isObj(pr)) out.push("promo must be an object");
  else {
    if (typeof pr.active !== "boolean") out.push(`promo.active must be true or false, got ${JSON.stringify(pr.active)}`);
    if (!isInt(pr.percent_off, 1, 50)) out.push(`promo.percent_off must be a whole number 1–50, got ${JSON.stringify(pr.percent_off)}`);
    if (!isInt(pr.sessions, 1, 100)) out.push(`promo.sessions must be a whole number ≥ 1, got ${JSON.stringify(pr.sessions)}`);
    const t = (k) => {
      const v = pr[k];
      if (typeof v !== "string" || !OFFSET_RE.test(v)) { out.push(`promo.${k} must be an ISO date-time with an explicit offset (e.g. 2027-01-31T23:59:59-05:00), got ${JSON.stringify(v)}`); return NaN; }
      const ms = Date.parse(v);
      if (Number.isNaN(ms)) out.push(`promo.${k} doesn't parse: ${JSON.stringify(v)}`);
      return ms;
    };
    const end = t("ends_at");
    if (pr.starts_at !== null && pr.starts_at !== undefined) {
      const start = t("starts_at");
      if (start >= end) out.push(`promo.starts_at (${pr.starts_at}) must be before promo.ends_at (${pr.ends_at})`);
    }
    try { new Intl.DateTimeFormat("en-US", { timeZone: pr.timezone }); } catch { out.push(`promo.timezone is not a time zone: ${JSON.stringify(pr.timezone)}`); }
    if (pr.rounding !== undefined && pr.rounding !== "floor_to_whole_dollar") out.push(`promo.rounding must be "floor_to_whole_dollar" (the only rule the page implements), got ${JSON.stringify(pr.rounding)}`);

    const ep = pr.expected_prices;
    if (!isObj(ep)) out.push("promo.expected_prices must be an object");
    else {
      const keys = Object.keys(ep).filter((k) => !k.startsWith("_"));
      const extra = keys.filter((k) => !EXPECTED[k]), missing = Object.keys(EXPECTED).filter((k) => !(k in ep));
      if (extra.length) out.push(`promo.expected_prices: unknown item(s) ${extra.join(", ")}`);
      if (missing.length) out.push(`promo.expected_prices: missing ${missing.join(", ")}`);
      for (const k of keys.filter((k) => EXPECTED[k])) {
        if (!isObj(ep[k]) || !isInt(ep[k].regular, 1, 1e6) || !isInt(ep[k].promo, 1, 1e6)) out.push(`promo.expected_prices.${k} needs whole-dollar "regular" and "promo"`);
      }
    }

    const cp = pr.copy;
    if (!isObj(cp) || !LANGS.every((l) => isObj(cp[l]))) out.push("promo.copy needs en and es");
    else {
      const a = Object.keys(cp.en).sort().join(), b = Object.keys(cp.es).sort().join();
      if (a !== b) out.push(`promo.copy: en and es must have the same keys\n  en ${a}\n  es ${b}`);
      const need = ["badge", "chip_suffix", "per_hour_note", "first_month", "then_month", "short", "terms_college", "terms_hs", "semester_note"];
      for (const l of LANGS) {
        for (const k of need) if (!isStr(cp[l][k])) out.push(`promo.copy.${l}.${k} is missing or empty`);
        for (const [k, s] of Object.entries(cp[l])) {
          if (typeof s !== "string") { out.push(`promo.copy.${l}.${k} must be text`); continue; }
          for (const m of s.matchAll(/\{([^{}]*)\}/g)) if (!TOKENS.includes(m[1])) out.push(`promo.copy.${l}.${k}: unknown token {${m[1]}} (allowed: ${TOKENS.map((x) => `{${x}}`).join(" ")})`);
        }
      }
    }
  }

  const tp = c.topics;
  if (!isObj(tp)) out.push("topics must be an object");
  else {
    const extra = Object.keys(tp).filter((k) => !TOPICS.includes(k));
    if (extra.length) out.push(`topics: unknown topic(s) ${extra.join(", ")} (the page has ${TOPICS.join(", ")})`);
    for (const t of TOPICS) {
      const x = tp[t];
      if (!isObj(x)) { out.push(`topics.${t} is missing`); continue; }
      if (!LEVELS.includes(x.level)) out.push(`topics.${t}.level must be one of ${LEVELS.join(", ")}, got ${JSON.stringify(x.level)}`);
      if (!PRICING_KEYS[x.pricing_key]) out.push(`topics.${t}.pricing_key must be one of ${Object.keys(PRICING_KEYS).join(", ")}, got ${JSON.stringify(x.pricing_key)}`);
      if (!PROBLEMS.includes(x.worked_problem)) out.push(`topics.${t}.worked_problem must be one of ${PROBLEMS.join(", ")}, got ${JSON.stringify(x.worked_problem)}`);
      for (const l of LANGS) {
        if (!isObj(x[l])) { out.push(`topics.${t}.${l} is missing`); continue; }
        for (const k of TOPIC_TEXT_KEYS) if (!isStr(x[l][k])) out.push(`topics.${t}.${l}.${k} is missing or empty`);
      }
      if (x.stat !== null && x.stat !== undefined) {
        const s = x.stat;
        if (!STAT_TOPICS.includes(t)) out.push(`topics.${t}.stat must be null: the page has a stat line only for ${STAT_TOPICS.join(" and ")}`);
        else if (!isObj(s) || !isInt(s.value, 1, 100) || !isStr(s.source) || !isStr(s.course) || !isStr(s.school)) out.push(`topics.${t}.stat needs value (1–100), course, school and source`);
      }
      if (x.variants !== undefined) out.push(...variantProblems(`topics.${t}.variants`, x.variants));
    }
  }
  return out;
}

/** Problems with one topic's variants object (keyed by variant id). */
function variantProblems(at, vs) {
  const out = [];
  if (!isObj(vs)) return [`${at} must be an object keyed by variant id`];
  const unknown = (where, o, allowed) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) out.push(`${where}: unknown key "${k}" (allowed: ${allowed.join(", ")})`); };
  for (const [id, v] of Object.entries(vs)) {
    const w = `${at}.${id}`;
    if (!VARIANT_ID_RE.test(id)) out.push(`${at}: variant id ${JSON.stringify(id)} must be 1–20 characters a–z, 0–9 or "-"`);
    if (!isObj(v)) { out.push(`${w} must be an object`); continue; }
    unknown(w, v, ["en", "es", "stat"]);
    for (const l of LANGS) {
      if (!isObj(v[l])) { out.push(`${w}.${l} is missing`); continue; }
      unknown(`${w}.${l}`, v[l], ["h1", "eyebrow"]);
      if (!isStr(v[l].h1)) out.push(`${w}.${l}.h1 is missing or empty`);
      else if ([...v[l].h1].length > H1_MAX) out.push(`${w}.${l}.h1 is ${[...v[l].h1].length} characters (at most ${H1_MAX})`);
      if (v[l].eyebrow !== undefined && !isStr(v[l].eyebrow)) out.push(`${w}.${l}.eyebrow must be non-empty text`);
    }
    if (isObj(v.en) && isObj(v.es) && ("eyebrow" in v.en) !== ("eyebrow" in v.es)) out.push(`${w}: eyebrow must be in both en and es, or in neither`);
    if (v.stat !== undefined) {
      const st = v.stat;
      if (!isObj(st)) { out.push(`${w}.stat must be an object`); continue; }
      unknown(`${w}.stat`, st, ["value", "text", "source"]);
      const okValue = (typeof st.value === "number" && Number.isFinite(st.value) && st.value >= 1 && st.value <= 100) || isStr(st.value);
      if (!okValue) out.push(`${w}.stat.value must be a number 1–100 or non-empty text, got ${JSON.stringify(st.value)}`);
      if (!isObj(st.text)) out.push(`${w}.stat.text must have en and es`);
      else {
        unknown(`${w}.stat.text`, st.text, LANGS);
        for (const l of LANGS) if (!isStr(st.text[l])) out.push(`${w}.stat.text.${l} is missing or empty`);
      }
      if (st.source !== null) {
        if (!isObj(st.source)) out.push(`${w}.stat.source must be null or have en and es`);
        else {
          unknown(`${w}.stat.source`, st.source, LANGS);
          for (const l of LANGS) if (!isStr(st.source[l])) out.push(`${w}.stat.source.${l} is missing or empty`);
        }
      }
    }
  }
  return out;
}

/**
 * Keys that appear twice in the same JSON object (JSON.parse keeps the last one without a word; a repeated variant
 * id would silently drop a variant). Returns ["topics.calculus.variants: \"calc2\" twice", ...]; [] if none or not JSON.
 */
function duplicateKeys(raw) {
  const out = [], stack = []; // each: { keys: Set, path, isObj, pendingKey }
  let i = 0, path = [];
  const str = () => { let j = i + 1, v = ""; while (j < raw.length && raw[j] !== '"') { if (raw[j] === "\\") { v += raw[j] + raw[j + 1]; j += 2; } else v += raw[j++]; } i = j + 1; try { return JSON.parse(`"${v}"`); } catch { return v; } };
  try {
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === "{" || ch === "[") {
        const top = stack[stack.length - 1];
        const name = top ? (top.isObj ? top.lastKey : String(top.index)) : "";
        stack.push({ isObj: ch === "{", keys: new Set(), index: 0, lastKey: null, expectKey: ch === "{", path: top ? [...top.path, name] : [] });
        i++;
      } else if (ch === "}" || ch === "]") { stack.pop(); i++; }
      else if (ch === '"') {
        const top = stack[stack.length - 1], v = str();
        if (top && top.isObj && top.expectKey) {
          if (top.keys.has(v)) out.push(`${top.path.join(".") || "(top level)"}: ${JSON.stringify(v)} twice`);
          top.keys.add(v); top.lastKey = v; top.expectKey = false;
        }
      } else if (ch === ",") { const top = stack[stack.length - 1]; if (top) { if (top.isObj) top.expectKey = true; else top.index++; } i++; }
      else i++;
    }
  } catch { return out; }
  return out;
}

/** The warnings for an otherwise valid config (printed, never fatal). */
function warnings(c) {
  const out = [];
  for (const t of TOPICS) {
    const s = c.topics[t].stat;
    if (s && !SOURCE_RE.test(s.source)) out.push(`topics.${t}.stat.source doesn't follow "<school> public grade data for <course>[, <years>], via Stats For Good. Withdrawals not counted.": the Spanish page shows it in English`);
    if (s && !s.source.includes(s.course)) out.push(`topics.${t}.stat.source doesn't name the course ${s.course}`);
  }
  const lv = c.tracking && c.tracking.launch_variants; // informational (not used by the page): flag ids that don't exist
  if (isObj(lv)) for (const [t, ids] of Object.entries(lv)) for (const id of Array.isArray(ids) ? ids : []) {
    if (id !== "(default)" && !(c.topics[t] && c.topics[t].variants && c.topics[t].variants[id])) out.push(`tracking.launch_variants.${t} lists "${id}", which isn't a variant of topics.${t}`);
  }
  return out;
}

/** Parses + validates a JSON string. Returns the config or throws with every problem listed. */
function parse(raw) {
  let c;
  try { c = JSON.parse(raw); } catch (e) { throw new Error(`not valid JSON: ${e.message}`); }
  const errs = [...duplicateKeys(raw).map((d) => `duplicate key: ${d}`), ...problems(c)];
  if (errs.length) throw new Error(errs.join("; "));
  return deepFreeze(c);
}
function deepFreeze(o) {
  for (const v of Object.values(o)) if (v && typeof v === "object") deepFreeze(v);
  return Object.freeze(o);
}

// --- promo prices -----------------------------------------------------------------------------
/** Promo price of one single session, whole dollars rounded down (integer math). */
const promoSingle = (regular, pct) => Math.floor((regular * (100 - pct)) / 100);
/** Promo price of a plan's first period: planPrice − n × (planPrice ÷ planSessions) × p, rounded down (integer math). */
const promoPlan = (price, planSessions, n, pct) => Math.floor((price * planSessions * 100 - n * price * pct) / (planSessions * 100));

/** Every promo price computed from a pricing object: { item: { regular, promo } } (the expected_prices items). */
function computed(c, p) {
  const d = pricingLib.derive(p), pct = c.promo.percent_off, n = c.promo.sessions, out = {};
  for (const [item, { key, kind }] of Object.entries(EXPECTED)) {
    const k = PRICING_KEYS[key];
    if (kind === "single") { const r = d.rates[k.rate]; out[item] = { regular: r, promo: promoSingle(r, pct) }; }
    else { const x = d.plans[k.plan]; out[item] = { regular: x.price, promo: promoPlan(x.price, x.sessions, n, pct), sessions: x.sessions }; }
  }
  return out;
}

/** The items whose computed price differs from promo.expected_prices (empty = they all match). */
function priceProblems(c, p) {
  const got = computed(c, p), ep = c.promo.expected_prices, out = [];
  for (const item of Object.keys(EXPECTED)) {
    const want = ep[item], g = got[item];
    if (!want) { out.push(`${item}: no expected price`); continue; }
    if (want.regular !== g.regular) out.push(`${item}: regular price is $${g.regular} in site-pricing, expected $${want.regular}`);
    if (want.promo !== g.promo) out.push(`${item}: promo price computes to $${g.promo}, expected $${want.promo}`);
  }
  return out;
}

/** Whether the offer shows at `now` (ms): { on, reason }. reason: "inactive" | "not_started" | "ended" | "prices" (+ errors). */
function offerState(c, p, now) {
  const pr = c.promo;
  if (!pr.active) return { on: false, reason: "inactive" };
  if (pr.starts_at && now < Date.parse(pr.starts_at)) return { on: false, reason: "not_started" };
  if (now > Date.parse(pr.ends_at)) return { on: false, reason: "ended" };
  const errs = priceProblems(c, p);
  if (errs.length) return { on: false, reason: "prices", errors: errs };
  return { on: true, reason: "on" };
}

// --- rendering --------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n) => "$" + n.toLocaleString("en-US");
const L = {
  en: { regular: "Regular price ", now: "now ", hour: "per hour", group: "per student, per hour", pct: (n) => `${n}%` },
  es: { regular: "Precio normal ", now: "ahora ", hour: "por hora", group: "por estudiante, por hora", pct: (n) => `${n} %` },
};

/** "$90", or (offer on) the crossed-out regular price + the promo price, with screen-reader words. */
function priceHtml(regular, promo, lang) {
  if (promo === undefined) return money(regular);
  return `<s class="was"><span class="sr-only">${L[lang].regular}</span>${money(regular)}</s> <span class="sr-only">${L[lang].now}</span>${money(promo)}`;
}

/** The offer's end date in its time zone: { date: "January 31, 2027", short: "January 31" } (es: "31 de enero de 2027", "31 de enero"). */
function endDate(c, lang) {
  const f = (o) => new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { timeZone: c.promo.timezone, ...o }).format(new Date(c.promo.ends_at));
  return { date: f({ month: "long", day: "numeric", year: "numeric" }), short: f({ month: "long", day: "numeric" }) };
}

/** A promo.copy string with its {tokens} filled in (then HTML-escaped). */
function copy(c, lang, key, extra = {}) {
  const d = endDate(c, lang);
  const v = { pct: c.promo.percent_off, n: c.promo.sessions, date: d.date, date_short: d.short, ...extra };
  return esc(c.promo.copy[lang][key].replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m)));
}

const waNumberText = (num) => `(${num.slice(1, 4)}) ${num.slice(4, 7)}-${num.slice(7)}`;
/** wa.me link with the topic's text, for an href attribute. */
const waHref = (c, topic, lang) => esc(`https://wa.me/${c.page.whatsapp_number}?text=${encodeURIComponent(c.topics[topic][lang].whatsapp).replace(/'/g, "%27")}`);

/** The topic a request asks for: ?topic= if it's one of the four, else the config's default (calculus). */
function topicOf(c, q) {
  const t = String(q || "").toLowerCase();
  if (TOPICS.includes(t)) return t;
  return c && TOPICS.includes(c.page.default_topic) ? c.page.default_topic : "calculus";
}

/** The headline variant a request asks for (?v=, lowercased) if the topic has it, else null (the topic's default). */
function variantOf(c, topic, q) {
  const id = String(q || "").toLowerCase();
  const vs = c && c.topics[topic] && c.topics[topic].variants;
  return vs && VARIANT_ID_RE.test(id) && Object.prototype.hasOwnProperty.call(vs, id) ? id : null;
}

/** Spanish footer source line, from the English one's parts; null if the English one has another wording. */
function sourceEs(s) {
  const m = s.source.match(SOURCE_RE);
  if (!m) return null;
  return `Datos públicos de notas de ${m[1]} para ${m[2]}${m[3] ? `, ${m[3]}` : ""}, vía Stats For Good. No incluye retiros.`;
}

/**
 * The page for one topic and language: the built template (www/tutor.html or www/es/tutor.html) with every
 * {{ad:…}} token and <!--ad:…--> part filled. parts = www/tutor-parts.json[lang]. offer = offerState(...).on.
 */
function fill(tpl, parts, c, p, { lang, topic, offer, variant = null }) {
  const T = c.topics[topic], level = T.level, k = PRICING_KEYS[T.pricing_key];
  const V = variant && T.variants && Object.prototype.hasOwnProperty.call(T.variants, variant) ? T.variants[variant] : null;
  // a variant replaces the H1 (and so the <title>), the eyebrow if it has one, and the stat if it has one; the rest is the topic's
  const X = V ? { ...T[lang], h1: V[lang].h1, eyebrow: V[lang].eyebrow || T[lang].eyebrow } : T[lang];
  const d = pricingLib.derive(p), plan = d.plans[k.plan], rate = d.rates[k.rate];
  const got = computed(c, p);
  const item = (kind) => Object.keys(EXPECTED).find((i) => EXPECTED[i].key === T.pricing_key && EXPECTED[i].kind === kind);
  const ps = offer ? got[item("single")].promo : undefined, pp = offer ? got[item("plan")].promo : undefined;
  const part = (name) => { if (!(name in parts)) throw new Error(`tutor parts: no "${name}"`); return parts[name]; };

  // plan row note: HS (monthly) "first month · then $429/month"; semester "about $71/hour this semester"; no offer: "about $75/hour"
  let planNote;
  if (!offer) planNote = esc(pricingLib.value(`plan.${k.plan}.perHour`, d, lang));
  else if (plan.period === "month") planNote = `${copy(c, lang, "first_month")} · ${copy(c, lang, "then_month", { regular: plan.price.toLocaleString("en-US") })}`;
  else planNote = copy(c, lang, "semester_note", { per_hour: Math.round(pp / plan.sessions) });

  const stat = T.stat;
  let statPart, src = "";
  if (V && V.stat) {
    // the variant's own stat: a number as a percentage in the page's style, text as written; a source adds the
    // "Source ¹" marker (same words as the topic stat's, from the parts) and the footer line
    const vs = V.stat, value = typeof vs.value === "number" ? L[lang].pct(vs.value) : esc(vs.value);
    const marker = vs.source ? (part("stat-data-calculus").match(/<small\b[^>]*>[\s\S]*?<\/small>/) || [""])[0] : "";
    statPart = `      <div class="stat"><span class="n">${value}</span><p><span>${esc(vs.text[lang])}</span>${marker}</p></div>`;
    if (vs.source) src = `¹ ${esc(vs.source[lang])}`;
  } else {
    statPart = stat && parts[`stat-data-${topic}`] ? parts[`stat-data-${topic}`].replace("{{ad:statValue}}", L[lang].pct(stat.value)) : part(level === "hs" ? "stat-hs" : "stat-eng");
    if (stat && parts[`stat-data-${topic}`]) {
      const es = lang === "es" ? sourceEs(stat) : null;
      src = lang === "es" && !es ? `¹ <span lang="en">${esc(stat.source)}</span>` : `¹ ${esc(es || stat.source)}`;
    }
  }
  const problem = T.worked_problem === "projectile" && level === "hs" ? "projectile-hs" : T.worked_problem;

  const v = {
    title: esc(`${X.h1} | Jose Diaz Tutoring`), desc: esc(X.sub),
    eyebrow: esc(X.eyebrow), h1: esc(X.h1), sub: esc(X.sub), whyH: esc(X.why_heading),
    wa: waHref(c, topic, lang), waPhone: waNumberText(String(c.page.whatsapp_number)), reviews: esc(c.page.google_reviews_url),
    chipPrice: priceHtml(rate, ps, lang), chipSuffix: offer ? ` · ${copy(c, lang, "chip_suffix")}` : "",
    single: priceHtml(rate, ps, lang), singleNote: offer ? copy(c, lang, "per_hour_note") : L[lang].hour,
    plan: priceHtml(plan.price, pp, lang), planNote, planSessions: String(plan.sessions),
    group: money(d.rates.groupPerStudent), groupNote: L[lang].group,
    offerBox: offer ? `<div class="offer"><p class="opill">${copy(c, lang, "badge")}</p><p>${copy(c, lang, `terms_${level}`)}</p></div>` : "",
    offerShort: offer ? `<p class="boffer">${copy(c, lang, "short")}</p>` : "",
    src,
  };
  const P = {
    chips: part(`chips-${level}`), schools: part(`schools-${level}`), stat: statPart, bens: part(`bens-${topic}`),
    example: part(`example-${problem}`), rows: part(`rows-${level}`), faq: part(`faq-${level}`), steps: part(`steps-${level}`),
  };
  let out = tpl.replace(/<!--ad:(\w+)-->/g, (m, name) => { if (!(name in P)) throw new Error(`tutor template: unknown part ${m}`); return P[name]; });
  out = out.replace(/\{\{ad:(\w+)\}\}/g, (m, name) => { if (name === "hrefEn" || name === "hrefEs") return m; if (!(name in v)) throw new Error(`tutor template: unknown token ${m}`); return v[name]; });
  if (!src) out = out.replace(/\n?<p class="src" id="stat-src">\s*<\/p>/, "");
  return out;
}

/**
 * The EN/ES links of a filled page: the twin page with the request's whole query string (topic, gclid, utm_*), so
 * the switch keeps them even without JavaScript (the shared switchLanguage() does the same and adds the #section).
 * Done per request, after the cached fill(). `search` = the raw "?…" (or "").
 */
function links(html, lang, search) {
  const q = new URLSearchParams(search || "").toString();
  const href = (p) => esc(p + (q ? "?" + q : ""));
  return html.replace("{{ad:hrefEn}}", href("/tutor/")).replace("{{ad:hrefEs}}", href("/es/tutor/"));
}

/** A readable summary (for check-ads.js and the server log). */
function summary(c, p, now = Date.now()) {
  const s = offerState(c, p, now), got = computed(c, p);
  const lines = [`revision ${c.revision}: offer ${c.promo.active ? "active" : "inactive"}, ${c.promo.percent_off}% off the first ${c.promo.sessions} sessions, ends ${c.promo.ends_at}`];
  if (p) for (const [k, g] of Object.entries(got)) lines.push(`  ${k}: $${g.regular} -> $${g.promo}${g.sessions ? ` (about $${Math.round(g.promo / g.sessions)}/hour)` : ""}`);
  lines.push(`offer now: ${s.on ? "ON" : `off (${s.reason})`}`);
  return lines.join("\n");
}

module.exports = { TOPICS, PROBLEMS, TOKENS, EXPECTED, problems, warnings, parse, duplicateKeys, variantOf, computed, priceProblems, offerState, fill, links, topicOf, summary, endDate, sourceEs, promoSingle, promoPlan };

if (require.main === module) {
  const [file, pfile] = process.argv.slice(2);
  if (!file) { console.error("usage: node ads.js ads-config.json [pricing.json]"); process.exit(2); }
  const fs = require("node:fs");
  try {
    const c = parse(fs.readFileSync(file, "utf8"));
    const p = pfile ? pricingLib.parse(fs.readFileSync(pfile, "utf8")) : pricingLib.FALLBACK;
    console.log(`${file}: valid\n${summary(c, p)}`);
  } catch (e) {
    console.error(`${file}: INVALID: ${e.message}`);
    process.exit(1);
  }
}
