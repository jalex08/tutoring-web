/**
 * Booking-form endpoint for josediaztutoring.com.
 *
 * POST /api/contact (JSON) -> emails the request to Jose and a confirmation to
 * the client, through any SMTP server (Gmail by default).
 *
 * Pages: /, /es/ and /llms.txt are served here, with the prices filled in from
 * the JSON secret `site-pricing` (cached PRICING_TTL = 10 minutes; see
 * pricing.js). If the secret is missing or invalid, the built-in fallback
 * prices are used and a warning is logged; if filling fails, the built file
 * (which already holds the fallback prices) is sent as is. Every other page is
 * a static file (see app.yaml), except the exam calendar pages below; any URL without a static handler reaches this
 * code and gets a 301 (/index.html, /es, /es/index.html, legal pages without
 * the trailing slash) or a real 404 page.
 *
 * Resources (free interactive tools): /resources/, /es/recursos/, each tool's page, the sandboxed tool
 * itself (/frame/...), its preview cards and /sitemap.xml are served by resources.js, from Firestore and
 * Cloud Storage (published from the admin service, admin/). The home pages get the 3 newest tools.
 *
 * /admin and /admin/: 302 to the admin service (env ADMIN_URL), which asks for Google sign-in.
 *
 * Language preference: /, /exams/, /resources/, /book/, /college/, /college/physics/ and /college/calculus/ send a visitor with the cookie lang=es (saved by the EN/ES
 * toggle) to their Spanish twins (302). See LANG_ENTRY below.
 *
 * Exam calendar: /exams/, /es/examenes/ and every exam guide (the list is www/exam-pages.json, written by the
 * build: one pair per file in data/exams/guides/) are built templates (www/exams.html, ...) filled here at request
 * time from the JSON secret `site-exams` (cached EXAMS_TTL = 10 minutes; see exam-calendar.js), with dates worked
 * out for today in Florida. The same data is served at /exams/data.json. If the secret is missing or invalid, the
 * copy built into the templates (data/exams/<year>.json) is used and a warning is logged. A guide whose exam isn't
 * pageLive in that data is noindex (meta + X-Robots-Tag) and left out of /sitemap.xml, so `pageLive: true` in the
 * secret publishes it with no deploy.
 *
 * Google Ads landing page: /tutor/ and /es/tutor/ (?topic=calculus|physics|engineering|highschool; anything else ->
 * calculus; &v=<id> picks one of the topic's headline variants from the config, anything else -> the topic's default
 * headline) are built templates (www/tutor.html, www/es/tutor.html + www/tutor-parts.json) filled here at request time
 * from the JSON secret `site-ads` (cached ADS_TTL = 10 minutes, same rules as the prices; see ads.js) and the prices.
 * Missing or invalid -> the bundled data/ads/ads-config.json, with a warning. The new-student offer shows only while
 * it's active, before its ends_at and while every promo price computed from site-pricing equals the config's
 * expected_prices; otherwise the page has regular prices and no offer (one error line logged per mismatch).
 * noindex (meta + X-Robots-Tag), Cache-Control: private, no-cache (the offer switches off at a fixed time),
 * not in /sitemap.xml, no lang-cookie redirect.
 *
 * Everything about the mail server lives in Secret Manager (never in this
 * repo), so it can be changed without a redeploy: values are re-read every
 * SECRET_TTL (5 minutes). The mail server is one JSON secret, `smtp-config`:
 *   {"user": "...", "password": "...", "host": "smtp.gmail.com", "port": 465,
 *    "secure": true, "from": "...", "ownerEmail": "..."}
 * Required keys:
 *   user        the SMTP login (for Gmail, the address that sends the mail)
 *   password    the SMTP password / App Password / API key
 * Optional keys (default in brackets):
 *   host        SMTP server [smtp.gmail.com]
 *   port        465 = implicit TLS, 587 = STARTTLS [465]
 *   secure      true = implicit TLS, false = STARTTLS (TLS still required)
 *               [true on port 465, false otherwise]
 *   from        the From address, if the login isn't an email address
 *               (e.g. SendGrid's "apikey") [user]
 *   ownerEmail  where requests go [the From address]
 * Other optional secrets (default in brackets):
 *   mail-ip-hourly-limit     form submissions per IP address per hour [20]
 *   mail-email-hourly-limit  form submissions per client email per hour [3]
 *   mail-daily-limit         form submissions per day in total [40]
 */
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const nodemailer = require("nodemailer");
const pricingLib = require("./pricing.js");
const examCal = require("./exam-calendar.js");
const resources = require("./resources.js");
const adsLib = require("./ads.js");

const PORT = Number(process.env.PORT) || 8080;
const PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "";
const SITE_NAME = "Jose Diaz Tutoring";
const EMAIL_RE = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[^@\s<>"',;]+$/;
const LIMITS = { name: 100, email: 254, phone: 40, level: 60, course: 150, message: 4000 };
const MAX_BODY = 16 * 1024;

// --- secrets (Secret Manager REST API, token from the metadata server) -------
// Cached for SECRET_TTL so a changed value takes effect without a redeploy. If
// a refresh fails, the last good value keeps being used. Values put straight
// into `secrets` (the dev server's stubs) never expire.
const SECRET_TTL = 5 * 60e3;
const secrets = new Map();
const fetchedAt = new Map();

async function accessToken() {
  const r = await fetch(
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
    { headers: { "Metadata-Flavor": "Google" } }
  );
  if (!r.ok) throw new Error(`metadata token: HTTP ${r.status}`);
  return (await r.json()).access_token;
}

async function fetchSecret(name, required) {
  const url = `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${name}/versions/latest:access`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } });
  if (r.ok) return Buffer.from((await r.json()).payload.data, "base64").toString("utf8").trim();
  // An optional secret that doesn't exist reads as 403, not 404, when access
  // is granted per secret, so both mean "not set" for optional secrets.
  if (!required && r.status === 404) return "";
  if (!required && r.status === 403) {
    // Either the secret doesn't exist, or it does and the app may not read it.
    // Say so: silently falling back to a default hides a missing IAM binding.
    console.warn(
      `Secret ${name}: permission denied (HTTP 403), using its default. If this secret exists, ` +
      "grant the app's service account roles/secretmanager.secretAccessor on it."
    );
    return "";
  }
  throw new Error(`secret ${name}: HTTP ${r.status}`);
}

async function secret(name, required = true) {
  if (secrets.has(name)) {
    const at = fetchedAt.get(name);
    if (at === undefined || Date.now() - at < SECRET_TTL) return secrets.get(name);
  }
  let value;
  try {
    value = await fetchSecret(name, required);
  } catch (err) {
    if (!secrets.has(name)) throw err;
    console.error(`Using cached ${name}; refresh failed:`, err.message);
    fetchedAt.set(name, Date.now()); // don't retry on every request
    return secrets.get(name);
  }
  secrets.set(name, value);
  fetchedAt.set(name, Date.now());
  return value;
}

function parseInt_(name, raw, def, min, max) {
  if (!raw) return def;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be an integer ${min}-${max}, got "${raw}"`);
  return n;
}

function parseBool(name, raw, def) {
  if (!raw) return def;
  const v = raw.toLowerCase();
  if (["true", "1", "yes"].includes(v)) return true;
  if (["false", "0", "no"].includes(v)) return false;
  throw new Error(`${name} must be true or false, got "${raw}"`);
}

/**
 * Parses an email address setting: "addr@x.com" or "Name <addr@x.com>" (the
 * name becomes the display name; default SITE_NAME). Returns { name, address },
 * or null when empty.
 */
function parseAddress(name, raw) {
  if (!raw) return null;
  const m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^<>]+)>\s*$/);
  const address = (m ? m[2] : raw).trim();
  if (!EMAIL_RE.test(address) || /\s/.test(address)) {
    throw new Error(`${name} must be an email address like jose@example.com or "Name <jose@example.com>", got "${raw}"`);
  }
  return { name: (m && m[1].trim()) || SITE_NAME, address };
}

/**
 * The mail server settings, from the JSON secret `smtp-config` (see the top of
 * this file). Throws with a clear message if the secret is missing or invalid.
 */
const SMTP_KEYS = ["user", "password", "host", "port", "secure", "from", "ownerEmail"];
async function smtpConfig() {
  const raw = await secret("smtp-config");
  let c;
  try {
    c = JSON.parse(raw);
  } catch {
    throw new Error("secret smtp-config must be a JSON object (see README), and isn't valid JSON");
  }
  if (!c || typeof c !== "object" || Array.isArray(c)) throw new Error("secret smtp-config must be a JSON object");
  const unknown = Object.keys(c).filter((k) => !SMTP_KEYS.includes(k));
  if (unknown.length) throw new Error(`smtp-config: unknown key(s) ${unknown.join(", ")}; allowed: ${SMTP_KEYS.join(", ")}`);
  const str = (k) => {
    const v = c[k];
    if (v === undefined || v === null) return "";
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    throw new Error(`smtp-config.${k} must be a string`);
  };
  for (const k of ["user", "password"]) if (!str(k)) throw new Error(`smtp-config.${k} is required`);
  const port = parseInt_("smtp-config.port", str("port"), 465, 1, 65535);
  if (!str("from") && !EMAIL_RE.test(str("user"))) {
    throw new Error(`smtp-config.from is required: user "${str("user")}" isn't an email address`);
  }
  const from = parseAddress("smtp-config.from", str("from")) || parseAddress("smtp-config.user", str("user"));
  return {
    host: str("host") || "smtp.gmail.com",
    port,
    secure: parseBool("smtp-config.secure", str("secure"), port === 465),
    user: str("user"),
    password: String(c.password), // untrimmed: a password may legitimately have spaces at the ends
    from,
    owner: parseAddress("smtp-config.ownerEmail", str("ownerEmail")) || from,
  };
}

// A bad limit value is logged and replaced by its default: it shouldn't stop bookings.
async function limit(name, def) {
  try {
    return parseInt_(name, await secret(name, false), def, 1, 100000);
  } catch (err) {
    console.error(`Using ${name} = ${def}:`, err.message);
    return def;
  }
}

async function limits() {
  return {
    ip: await limit("mail-ip-hourly-limit", 20),       // per IP address per hour
    email: await limit("mail-email-hourly-limit", 3),  // per client email per hour
    day: await limit("mail-daily-limit", 40),          // in total per day
  };
}

// --- abuse limits (in memory; app.yaml keeps this to one instance) -----------
// A school or university shares one IP among many students, so the IP limit is
// generous; the per-email limit is what stops one inbox from being flooded with
// confirmations, and the daily total caps everything (2 emails per request;
// keep it well under the provider's limit, e.g. Gmail ~500/day).
const HOUR = 3600e3;
const DAY = 86400e3;
const byIp = new Map();
const byEmail = new Map();
let all = [];

function recent(map, key, now) {
  const q = (map.get(key) || []).filter((t) => now - t < HOUR);
  if (q.length) map.set(key, q);
  else map.delete(key);
  return q;
}

function sweep(map, now) {
  if (map.size < 5000) return;
  for (const key of [...map.keys()]) recent(map, key, now);
}

function allowed(ip, email, max = { ip: 20, email: 3, day: 40 }) {
  const now = Date.now();
  sweep(byIp, now);
  sweep(byEmail, now);
  email = email.toLowerCase();
  const qi = recent(byIp, ip, now);
  const qe = recent(byEmail, email, now);
  all = all.filter((t) => now - t < DAY);
  if (qi.length >= max.ip || qe.length >= max.email || all.length >= max.day) return false;
  byIp.set(ip, [...qi, now]);
  byEmail.set(email, [...qe, now]);
  all.push(now);
  return true;
}

// --- email -------------------------------------------------------------------
const LABELS = {
  en: { name: "Name", email: "Email", phone: "Phone", level: "Level", course: "Course", message: "Message" },
  es: { name: "Nombre", email: "Correo", phone: "Teléfono", level: "Nivel", course: "Curso", message: "Mensaje" },
};

const CONFIRM = {
  en: {
    subject: "I got your tutoring request",
    body: (v) =>
      `Hi ${v.name},\n\n` +
      "Thanks for reaching out. I received your request for a free 20-minute intro " +
      "and I'll reply within one business day to set up a time.\n\n" +
      `Level: ${v.level}\nCourse: ${v.course}\n\n` +
      "If you need to add anything, just reply to this email.\n\n" +
      "Jose Diaz\nhttps://josediaztutoring.com\n" +
      "\n-- \n" +
      "Jose Diaz Tutoring · Broward & Miami-Dade · Online anywhere\n" +
      "You're receiving this because you sent a request on josediaztutoring.com.\n" +
      "Privacy Policy: https://josediaztutoring.com/privacy/\n" +
      "Terms: https://josediaztutoring.com/terms/\n",
  },
  es: {
    subject: "Recibí tu solicitud de tutoría",
    body: (v) =>
      `Hola ${v.name}:\n\n` +
      "Gracias por escribirme. Recibí tu solicitud para una intro gratis de 20 minutos " +
      "y te respondo en un día hábil para coordinar el horario.\n\n" +
      `Nivel: ${v.level}\nCurso: ${v.course}\n\n` +
      "Si quieres agregar algo, solo responde a este correo.\n\n" +
      "Jose Diaz\nhttps://josediaztutoring.com\n" +
      "\n-- \n" +
      "Jose Diaz Tutoring · Broward y Miami-Dade · En línea desde cualquier lugar\n" +
      "Recibes este correo porque enviaste una solicitud en josediaztutoring.com.\n" +
      "Política de privacidad: https://josediaztutoring.com/es/privacidad/\n" +
      "Términos: https://josediaztutoring.com/es/terminos/\n",
  },
};

// Where the lead came from (the page's ?src=, kept by the form): owner's email only, never the client's.
const SOURCE_LABEL = { card: "business card", share: "share link", "": "website" };

const oneLine = (s) => s.split(/\s+/).filter(Boolean).join(" ");

async function buildMessages(d, lang) {
  const { from, owner } = await smtpConfig();
  const L = LABELS[lang];

  // To Jose: everything the client typed. Reply goes straight to the client.
  const lines = ["name", "email", "phone", "level", "course"]
    .filter((k) => d[k])
    .map((k) => `${L[k]}: ${oneLine(d[k])}`);
  if (d.message) lines.push(`\n${L.message}:\n${d.message}`);
  lines.push(`\nSource: ${SOURCE_LABEL[d.source] || SOURCE_LABEL[""]}`);
  lines.push(`(Form language: ${lang.toUpperCase()})`);
  const toOwner = {
    from,
    to: owner,
    replyTo: { name: oneLine(d.name), address: d.email },
    subject: `New tutoring request: ${oneLine(d.name)}`,
    text: lines.join("\n"),
  };

  // To the client: a fixed confirmation. Their free-text message is NOT echoed,
  // so the form can't be used to send arbitrary text to arbitrary addresses.
  const c = CONFIRM[lang];
  const toClient = {
    from,
    to: d.email,
    replyTo: owner,
    subject: c.subject,
    text: c.body({
      name: oneLine(d.name).slice(0, 60),
      level: oneLine(d.level).slice(0, 60) || "-",
      course: oneLine(d.course).slice(0, 100) || "-",
    }),
  };
  return [toOwner, toClient];
}

async function send(messages) {
  const smtp = await smtpConfig();
  console.log(`Sending via ${smtp.host}:${smtp.port} (${smtp.secure ? "TLS" : "STARTTLS"})`);
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    requireTLS: !smtp.secure, // STARTTLS is mandatory: never send the password in clear text
    auth: { user: smtp.user, pass: smtp.password },
    connectionTimeout: 20000,
  });
  try {
    for (const m of messages) await transport.sendMail(m);
  } finally {
    transport.close();
  }
}

// --- HTTP --------------------------------------------------------------------
function reply(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) tooLarge = true; // keep draining so we can still reply
      else chunks.push(c);
    });
    req.on("end", () =>
      tooLarge ? reject(Object.assign(new Error("too_large"), { status: 413 }))
               : resolve(Buffer.concat(chunks).toString("utf8"))
    );
    req.on("error", reject);
  });
}

async function contact(req, res) {
  let raw;
  try {
    raw = JSON.parse(await readBody(req));
  } catch (err) {
    if (err.status === 413) return reply(res, 413, { ok: false, error: "too_large" });
    return reply(res, 400, { ok: false, error: "bad_request" });
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return reply(res, 400, { ok: false, error: "bad_request" });
  }

  // Honeypot: real visitors never see or fill the "website" field.
  if (String(raw.website ?? "").trim()) return reply(res, 200, { ok: true });

  const d = {};
  for (const [k, n] of Object.entries(LIMITS)) d[k] = String(raw[k] ?? "").trim().slice(0, n);
  const lang = raw.lang === "es" ? "es" : "en";
  d.source = raw.source === "card" || raw.source === "share" ? raw.source : ""; // whitelist; anything else = website
  if (!d.name || !EMAIL_RE.test(d.email)) return reply(res, 400, { ok: false, error: "invalid" });

  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (!allowed(ip, d.email, await limits())) return reply(res, 429, { ok: false, error: "rate_limited" });

  try {
    await send(await buildMessages(d, lang));
  } catch (err) {
    console.error("Failed to send booking email:", err);
    return reply(res, 502, { ok: false, error: "send_failed" });
  }
  console.log(JSON.stringify({ event: "booking_request", lang }));
  return reply(res, 200, { ok: true });
}

// --- prices (JSON secret site-pricing) ------------------------------------------------
// Cached for PRICING_TTL. Missing or invalid -> the fallback, with a warning. A failed
// refresh (network, Secret Manager down) keeps the last good value.
const PRICING_TTL = 10 * 60e3;
const PRICING_SECRET = "site-pricing";
let pricingSource = () => fetchSecret(PRICING_SECRET, false); // "" = not set; the dev server swaps this
let pricingCache = null; // { value, at }
let pricingLoad = null;

async function loadPricing() {
  let raw;
  try {
    raw = await pricingSource();
  } catch (err) {
    console.warn(`Pricing: couldn't read secret ${PRICING_SECRET} (${err.message}); using ${pricingCache ? "the last good prices" : "the fallback prices"}.`);
    return pricingCache ? pricingCache.value : pricingLib.FALLBACK;
  }
  if (!raw) {
    console.warn(`Pricing: secret ${PRICING_SECRET} is not set; using the fallback prices.`);
    return pricingLib.FALLBACK;
  }
  try {
    const value = pricingLib.parse(raw);
    if (!pricingCache || JSON.stringify(pricingCache.value) !== JSON.stringify(value)) {
      console.log(`Pricing: loaded ${PRICING_SECRET}: ${pricingLib.summary(value).replace(/\n/g, " | ")}`);
    }
    return value;
  } catch (err) {
    console.warn(`Pricing: secret ${PRICING_SECRET} is invalid (${err.message}); using the fallback prices.`);
    return pricingLib.FALLBACK;
  }
}

async function currentPricing() {
  if (pricingCache && Date.now() - pricingCache.at < PRICING_TTL) return pricingCache.value;
  pricingLoad ??= loadPricing()
    .then((value) => (pricingCache = { value, at: Date.now() }).value)
    .finally(() => (pricingLoad = null));
  return pricingLoad;
}

// --- pages: priced pages, redirects and the 404 page ----------------------------------
const PRICED = {
  "/": { file: "www/index.html", type: "text/html; charset=utf-8", fill: pricingLib.fillHtml },
  "/es/": { file: "www/es/index.html", type: "text/html; charset=utf-8", fill: pricingLib.fillHtml },
  "/llms.txt": { file: "www/llms.txt", type: "text/plain; charset=utf-8", fill: pricingLib.fillLlms },
};
const pageFiles = new Map(); // path -> built file (read once)
const rendered = new WeakMap(); // pricing value -> { path: filled page }

async function pricedPage(req, res, pathname) {
  const pg = PRICED[pathname];
  if (!pageFiles.has(pathname)) pageFiles.set(pathname, fs.readFileSync(path.join(__dirname, pg.file), "utf8"));
  const built = pageFiles.get(pathname);
  let body = built;
  try {
    const p = await currentPricing();
    if (!rendered.has(p)) rendered.set(p, {});
    const cache = rendered.get(p);
    body = cache[pathname] ??= pg.fill(built, p);
  } catch (err) {
    console.error(`Pricing: couldn't fill ${pathname}, sending the built page (fallback prices):`, err.message);
  }
  if (pathname === "/" || pathname === "/es/") body = await resources.fillHome(body, pathname === "/es/" ? "es" : "en");
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": pg.type,
    ...(pg.type.startsWith("text/html") ? htmlHeaders(req, pathname) : { "Cache-Control": "public, max-age=600" }),
  });
  res.end(req.method === "HEAD" ? undefined : body);
}

// --- Google Ads landing page (JSON secret site-ads) ---------------------------------------------
// Same pattern as the prices: cached for ADS_TTL; missing or invalid -> the bundled data/ads/ads-config.json, with a
// warning; a failed refresh keeps the last good config. The clock is injectable (tests: the offer's deadline).
const ADS_TTL = 10 * 60e3;
const ADS_SECRET = "site-ads";
const ADS_FILE = path.join(__dirname, "data/ads/ads-config.json");
const TUTOR = { "/tutor/": { lang: "en", file: "www/tutor.html" }, "/es/tutor/": { lang: "es", file: "www/es/tutor.html" } };
let adsSource = () => fetchSecret(ADS_SECRET, false); // "" = not set; tests swap this
let adsCache = null; // { value, at }
let adsLoad = null;
let adsNow = () => Date.now();
let adsBundled = null, tutorParts = null;
const bundledAds = () => (adsBundled ??= adsLib.parse(fs.readFileSync(ADS_FILE, "utf8")));

async function loadAds() {
  let raw;
  try {
    raw = await adsSource();
  } catch (err) {
    console.warn(`Ads: couldn't read secret ${ADS_SECRET} (${err.message}); using ${adsCache ? "the last good config" : "the bundled config"}.`);
    return adsCache ? adsCache.value : bundledAds();
  }
  if (!raw) {
    if (!adsCache) console.warn(`Ads: secret ${ADS_SECRET} is not set; using the bundled config (${path.relative(__dirname, ADS_FILE)}).`);
    return bundledAds();
  }
  try {
    const value = adsLib.parse(raw);
    if (!adsCache || adsCache.value.revision !== value.revision) console.log(`Ads: loaded ${ADS_SECRET} revision ${value.revision}.`);
    return value;
  } catch (err) {
    console.warn(`Ads: secret ${ADS_SECRET} is invalid (${err.message}); using the bundled config.`);
    return bundledAds();
  }
}

async function currentAds() {
  if (adsCache && Date.now() - adsCache.at < ADS_TTL) return adsCache.value;
  adsLoad ??= loadAds()
    .then((value) => (adsCache = { value, at: Date.now() }).value)
    .finally(() => (adsLoad = null));
  return adsLoad;
}

const tutorRendered = new WeakMap(); // ads config -> WeakMap(pricing -> Map("path|topic|offer" -> page))
const priceErrorsLogged = new WeakMap(); // ads config -> WeakSet(pricing): one error line per config + prices
/** Whether the offer shows now, logging a price mismatch once per config + prices. */
function tutorOffer(c, p) {
  const s = adsLib.offerState(c, p, adsNow());
  if (s.reason === "prices") {
    if (!priceErrorsLogged.has(c)) priceErrorsLogged.set(c, new WeakSet());
    const seen = priceErrorsLogged.get(c);
    if (!seen.has(p)) {
      seen.add(p);
      console.error(`Ads: offer hidden on /tutor/: promo prices don't match ${ADS_SECRET} revision ${c.revision} expected_prices: ${s.errors.join("; ")}`);
    }
  }
  return s.on;
}

async function tutorPage(req, res, pathname, query, search) {
  const pg = TUTOR[pathname];
  if (!pageFiles.has(pathname)) pageFiles.set(pathname, fs.readFileSync(path.join(__dirname, pg.file), "utf8"));
  tutorParts ??= JSON.parse(fs.readFileSync(path.join(__dirname, "www/tutor-parts.json"), "utf8"));
  let c, p;
  try { c = await currentAds(); } catch (err) { console.error(`Ads: ${err.message}; using the bundled config.`); c = bundledAds(); }
  try { p = await currentPricing(); } catch { p = pricingLib.FALLBACK; }
  const topic = adsLib.topicOf(c, query.get("topic"));
  const variant = adsLib.variantOf(c, topic, query.get("v")); // headline variant, or null = the topic's default
  const offer = tutorOffer(c, p);
  if (!tutorRendered.has(c)) tutorRendered.set(c, new WeakMap());
  const byPrice = tutorRendered.get(c);
  if (!byPrice.has(p)) byPrice.set(p, new Map());
  const cache = byPrice.get(p), key = `${pathname}|${topic}|${variant || ""}|${offer}`;
  if (!cache.has(key)) {
    let body;
    try {
      body = adsLib.fill(pageFiles.get(pathname), tutorParts[pg.lang], c, p, { lang: pg.lang, topic, offer, variant });
    } catch (err) {
      // a config the template can't take (shouldn't pass ads.js parse): the bundled config, no offer
      console.error(`Ads: couldn't fill ${pathname} (${err.message}); using the bundled config without the offer.`);
      body = adsLib.fill(pageFiles.get(pathname), tutorParts[pg.lang], bundledAds(), p, { lang: pg.lang, topic, offer: false, variant: adsLib.variantOf(bundledAds(), topic, query.get("v")) });
    }
    cache.set(key, body);
  }
  const body = adsLib.links(cache.get(key), pg.lang, search);
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/html; charset=utf-8",
    ...htmlHeaders(req, pathname),
    "Cache-Control": "private, no-cache", // the offer switches off at a fixed time: never served from a cache unchecked
    "X-Robots-Tag": "noindex",
  });
  res.end(req.method === "HEAD" ? undefined : body);
}

// --- exam calendar (JSON secret site-exams) ---------------------------------------------------
// Same pattern as the prices: cached for EXAMS_TTL; missing or invalid -> the copy built into the
// page templates (the bundled fallback file), with a warning; a failed refresh keeps the last good data.
const EXAMS_TTL = 10 * 60e3;
const EXAMS_SECRET = "site-exams";
let examsSource = () => fetchSecret(EXAMS_SECRET, false); // "" = not set; the dev server swaps this
let examsCache = null; // { value, at }
let examsLoad = null;
let examsToday = () => examCal.todayInFlorida(); // tests can pin the day

// URL -> { file, exam }: the hub and the guides, from the build (www/exam-pages.json); exam = the guide's exam id
const EXAM_PAGES = {};
for (const p of JSON.parse(fs.readFileSync(path.join(__dirname, "www/exam-pages.json"), "utf8"))) {
  for (const lang of ["en", "es"]) EXAM_PAGES[p[lang]] = { file: p.files[lang], exam: p.exam };
}
const EXAM_DATA_URL = "/exams/data.json";
let examFallback = null; // the data built into the templates

function examTemplate(pathname) {
  if (!pageFiles.has(pathname)) pageFiles.set(pathname, fs.readFileSync(path.join(__dirname, EXAM_PAGES[pathname].file), "utf8"));
  return pageFiles.get(pathname);
}
function bundledExams() {
  return (examFallback ??= examCal.embedded(examTemplate("/exams/")));
}

async function loadExams() {
  let raw;
  try {
    raw = await examsSource();
  } catch (err) {
    console.warn(`Exams: couldn't read secret ${EXAMS_SECRET} (${err.message}); using ${examsCache ? "the last good data" : "the bundled data"}.`);
    return examsCache ? examsCache.value : bundledExams();
  }
  if (!raw) {
    console.warn(`Exams: secret ${EXAMS_SECRET} is not set; using the bundled data.`);
    return bundledExams();
  }
  try {
    const value = examCal.parse(raw);
    if (!examsCache || examsCache.value.revision !== value.revision || JSON.stringify(examsCache.value) !== JSON.stringify(value)) {
      console.log(`Exams: loaded ${EXAMS_SECRET}: ${examCal.summary(value)}`);
    }
    return value;
  } catch (err) {
    console.warn(`Exams: secret ${EXAMS_SECRET} is invalid (${err.message}); using the bundled data.`);
    return bundledExams();
  }
}

async function currentExams() {
  if (examsCache && Date.now() - examsCache.at < EXAMS_TTL) return examsCache.value;
  examsLoad ??= loadExams()
    .then((value) => (examsCache = { value, at: Date.now() }).value)
    .finally(() => (examsLoad = null));
  return examsLoad;
}

const examRendered = new WeakMap(); // data -> { "path|day": page }
function renderExam(pathname, data, day) {
  if (!examRendered.has(data)) examRendered.set(data, new Map());
  const cache = examRendered.get(data), key = `${pathname}|${day}`;
  if (!cache.has(key)) {
    if (cache.size > 40) cache.clear(); // a new day: drop yesterday's pages
    cache.set(key, examCal.fill(examTemplate(pathname), data, day));
  }
  return cache.get(key);
}

async function examPage(req, res, pathname) {
  const day = examsToday();
  let body, data;
  try {
    data = await currentExams();
    body = renderExam(pathname, data, day);
  } catch (err) {
    console.error(`Exams: couldn't fill ${pathname} from the live data (${err.message}); using the bundled data.`);
    data = bundledExams();
    try {
      body = renderExam(pathname, data, day);
    } catch (err2) {
      // still a working page: the script renders everything from the data built into it
      console.error(`Exams: couldn't fill ${pathname} from the bundled data either (${err2.message}); sending the template.`);
      body = examTemplate(pathname);
    }
  }
  // a guide stays out of search engines until its exam is pageLive in the data it was filled from
  const { exam } = EXAM_PAGES[pathname];
  const robots = exam && !examCal.guideLive(data, exam) ? { "X-Robots-Tag": "noindex" } : {};
  res.writeHead(200, { ...SECURITY_HEADERS, "Content-Type": "text/html; charset=utf-8", ...robots, ...htmlHeaders(req, pathname) });
  res.end(req.method === "HEAD" ? undefined : body);
}

async function examData(req, res) {
  let data;
  try { data = await currentExams(); } catch { data = bundledExams(); }
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=600",
    "X-Robots-Tag": "noindex",
  });
  res.end(req.method === "HEAD" ? undefined : JSON.stringify(data));
}

const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
const REDIRECTS = { "/index.html": "/", "/es": "/es/", "/es/index.html": "/es/" };
// legal pages: /privacy, /privacy.html and /privacy/index.html -> /privacy/ (the slash URLs are static, see app.yaml)
for (const p of ["/privacy", "/terms", "/accessibility", "/es/privacidad", "/es/terminos", "/es/accesibilidad"]) {
  REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
}
// exam pages: /exams, /exams.html and /exams/index.html -> /exams/ (and the same for every exam page)
for (const p of Object.keys(EXAM_PAGES).map((u) => u.slice(0, -1))) {
  REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
}
// resources library: /resources, /resources.html, /resources/index.html -> /resources/ (and /es/recursos)
for (const p of ["/resources", "/es/recursos"]) REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
// booking page: /book, /book.html, /book/index.html -> /book/ (and /es/reservar)
for (const p of ["/book", "/es/reservar"]) REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
// college pages: /college, /college.html, /college/index.html -> /college/ (and the other three)
const COLLEGE_PAGES = ["college", "college/physics", "college/calculus", "es/universidad", "es/universidad/fisica", "es/universidad/calculo"];
for (const p of COLLEGE_PAGES.map((x) => `/${x}`)) REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
// ad landing page: /tutor, /tutor.html, /tutor/index.html -> /tutor/ (and /es/tutor); query kept by the normalizer
for (const p of ["/tutor", "/es/tutor"]) REDIRECTS[p] = REDIRECTS[`${p}.html`] = REDIRECTS[`${p}/index.html`] = `${p}/`;
let page404 = null;

// legal pages, the booking page and the college pages (built files, no filling). Served here, not as static files, so they can
// re-send the lang cookie. The booking page embeds Cal.com's scheduler (pages/book.js); no CSP is sent.
const LEGAL_PAGES = {};
for (const p of ["privacy", "terms", "accessibility", "es/privacidad", "es/terminos", "es/accesibilidad", "book", "es/reservar", ...COLLEGE_PAGES]) LEGAL_PAGES[`/${p}/`] = `www/${p}.html`;
function legalPage(req, res, pathname) {
  if (!pageFiles.has(pathname)) pageFiles.set(pathname, fs.readFileSync(path.join(__dirname, LEGAL_PAGES[pathname])));
  res.writeHead(200, { ...SECURITY_HEADERS, "Content-Type": "text/html; charset=utf-8", ...htmlHeaders(req, pathname) });
  res.end(req.method === "HEAD" ? undefined : pageFiles.get(pathname));
}

// --- language preference (cookie lang, set only by the EN/ES toggle's script) -------------------
// A visitor whose cookie says lang=es is sent from the English entry pages to their Spanish twins
// (302, query string kept; the browser keeps the #hash). Nothing else redirects: not lang=en, not a
// missing cookie, not the Spanish pages (so there's no loop), not the guides or legal pages.
// Accept-Language and IP are never used. These two pages depend on the cookie, so no shared cache
// may keep them (private + Vary: Cookie), and the redirect itself is never stored.
const LANG_ENTRY = {
  "/": "/es/", "/exams/": "/es/examenes/", "/resources/": "/es/recursos/", "/book/": "/es/reservar/",
  "/college/": "/es/universidad/", "/college/physics/": "/es/universidad/fisica/", "/college/calculus/": "/es/universidad/calculo/",
};
const LANG_ENTRY_CACHE = { "Cache-Control": "private, no-cache", Vary: "Cookie" };
// Every HTML page re-sends a valid lang cookie from the server (Safari deletes cookies set by
// JavaScript after 7 days, not server-set ones). Never created here: no cookie in, none out. A page
// that can carry Set-Cookie is never cached publicly: private, still 10 minutes in the browser.
const LANG_COOKIE_AGE = 31536000;
function htmlHeaders(req, pathname) {
  const h = LANG_ENTRY[pathname] ? { ...LANG_ENTRY_CACHE } : { "Cache-Control": "private, max-age=600" };
  const lang = cookie(req, "lang");
  if (lang === "en" || lang === "es") h["Set-Cookie"] = `lang=${lang}; Path=/; Max-Age=${LANG_COOKIE_AGE}; Secure; SameSite=Lax`;
  return h;
}
function cookie(req, name) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function notFoundPage(req, res, status = 404) {
  try {
    page404 ??= fs.readFileSync(path.join(__dirname, "www/404.html"));
  } catch {
    page404 = Buffer.from("<!doctype html><title>404</title><p>Page not found. <a href=\"/\">Home</a></p>");
  }
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/html; charset=utf-8",
    ...htmlHeaders(req, null),
    "X-Robots-Tag": "noindex",
  });
  res.end(req.method === "HEAD" ? undefined : page404);
}

// www.josediaztutoring.com -> https://josediaztutoring.com (301, path + query kept)
const WWW_HOST = "www.josediaztutoring.com";
const MAIN_ORIGIN = "https://josediaztutoring.com";

/** The 301 target for a path (the REDIRECTS table, old ?lang=es links), or undefined. */
function redirectFor(pathname, query) {
  // old ?lang=es links -> /es/, keeping the rest of the query (topic, src, utm_*); the browser keeps the #hash
  if ((pathname === "/" || pathname === "/index.html") && query.get("lang") === "es") {
    const q = new URLSearchParams(query);
    q.delete("lang");
    const rest = q.toString();
    return "/es/" + (rest ? "?" + rest : "");
  }
  const to = REDIRECTS[pathname];
  // the ad landing page keeps its query (topic, gclid, utm_*) through the 301
  if (to && TUTOR[to]) { const q = query.toString(); return to + (q ? "?" + q : ""); }
  return to;
}

/**
 * The normalized form of a raw request path: A-Z lowercased (%XX escapes untouched), then any
 * leading /en segment dropped (/en, /en/ -> /, /en/<path> -> /<path>; repeated, so /en/en/x is
 * one hop too). URLs are all lowercase and English has no /en/ prefix, except the file name in
 * /resources/<slug>/files/<Name>.pdf, which is kept as uploaded.
 */
function normalizePath(raw) {
  // a resource's attached file keeps its name's case: /resources/<slug>/files/<Name>.pdf (resources.js)
  const f = raw.match(/^((?:\/en)*\/resources\/[^/]*\/files\/)([^/]*)$/i);
  return f ? normalizeCase(f[1]) + f[2] : normalizeCase(raw);
}
function normalizeCase(raw) {
  let p = raw.replace(/%[0-9A-Fa-f]{2}|[A-Z]+/g, (m) => (m[0] === "%" ? m : m.toLowerCase()));
  while (p === "/en" || p.startsWith("/en/")) p = p.slice(3) || "/";
  return p;
}

/**
 * /admin and /admin/ -> the admin service (env ADMIN_URL in app.yaml), which asks for Google sign-in.
 * 302 + no-store so no browser or cache keeps it; noindex. Only an https URL counts; empty or invalid ->
 * the usual 404. Deeper paths (/admin/x) are never redirected. Not linked anywhere on the site.
 */
function adminUrl() {
  const v = String(process.env.ADMIN_URL || "").trim();
  if (!v) return "";
  try { if (new URL(v).protocol === "https:") return v; } catch {}
  console.warn(`ADMIN_URL is not an https URL ("${v}"); /admin stays a 404.`);
  return "";
}

function page(req, res, pathname, query, search = "") {
  const read = req.method === "GET" || req.method === "HEAD";
  if ((pathname === "/admin" || pathname === "/admin/") && read && adminUrl()) {
    res.writeHead(302, { ...SECURITY_HEADERS, Location: adminUrl(), "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
    return res.end();
  }
  const to = redirectFor(pathname, query);
  if (to && read) {
    res.writeHead(301, { ...SECURITY_HEADERS, Location: to, "Cache-Control": "public, max-age=3600" });
    return res.end();
  }
  if (LANG_ENTRY[pathname] && read && cookie(req, "lang") === "es") {
    res.writeHead(302, { ...SECURITY_HEADERS, Location: LANG_ENTRY[pathname] + search, "Cache-Control": "private, no-store", Vary: "Cookie" });
    return res.end();
  }
  if (EXAM_PAGES[pathname] && read) {
    return examPage(req, res, pathname).catch((err) => {
      console.error(err);
      if (!res.headersSent) notFoundPage(req, res);
    });
  }
  if (TUTOR[pathname] && read) {
    return tutorPage(req, res, pathname, query, search).catch((err) => {
      console.error(err);
      if (!res.headersSent) notFoundPage(req, res);
    });
  }
  if (LEGAL_PAGES[pathname] && read) {
    try { return legalPage(req, res, pathname); } catch (err) { console.error(err); if (!res.headersSent) return notFoundPage(req, res); return; }
  }
  if (pathname === EXAM_DATA_URL && read) {
    return examData(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) notFoundPage(req, res);
    });
  }
  if (resources.matches(pathname) && read) {
    return resources.handle(req, res, pathname, search).catch((err) => {
      console.error(err);
      if (!res.headersSent) notFoundPage(req, res);
    });
  }
  if (PRICED[pathname] && read) {
    return pricedPage(req, res, pathname).catch((err) => {
      console.error(err);
      if (!res.headersSent) notFoundPage(req, res);
    });
  }
  return notFoundPage(req, res);
}

/** The guide URLs that are noindex with the current exam data (exam not pageLive): /sitemap.xml leaves them out. */
async function hiddenExamPages() {
  let data;
  try { data = await currentExams(); } catch { data = bundledExams(); }
  return Object.entries(EXAM_PAGES).filter(([, p]) => p.exam && !examCal.guideLive(data, p.exam)).map(([u]) => u);
}
resources.init({ SECURITY_HEADERS, htmlHeaders, notFoundPage, hiddenExamPages });

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL("http://localhost" + (req.url || "/"));
  } catch {
    return notFoundPage(req, res);
  }
  // GET/HEAD: www.josediaztutoring.com, uppercase or /en/... paths -> one 301 to the main host +
  // normalized path + the original query (with the REDIRECTS table / old ?lang=es rule applied in
  // the same hop, so it never chains). /api/* is never redirected.
  if (req.method === "GET" || req.method === "HEAD") {
    const raw = String(req.url || "/"), q = raw.indexOf("?");
    const rawPath = q < 0 ? raw : raw.slice(0, q), rawQuery = q < 0 ? "" : raw.slice(q);
    const norm = normalizePath(rawPath);
    const www = String(req.headers.host || "").toLowerCase().replace(/:\d+$/, "") === WWW_HOST;
    if (rawPath.startsWith("/") && (www || norm !== rawPath) && norm !== "/api" && !norm.startsWith("/api/")) {
      let normUrl;
      try { normUrl = new URL("http://localhost" + norm + rawQuery); } catch { return notFoundPage(req, res); }
      const to = (www ? MAIN_ORIGIN : "") + (redirectFor(normUrl.pathname, normUrl.searchParams) || norm + rawQuery);
      res.writeHead(301, { ...SECURITY_HEADERS, Location: to, "Cache-Control": "public, max-age=3600" });
      return res.end();
    }
  }
  if (!url.pathname.startsWith("/api/")) return page(req, res, url.pathname, url.searchParams, url.search);
  if (url.pathname !== "/api/contact") return reply(res, 404, { ok: false, error: "not_found" });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return reply(res, 405, { ok: false, error: "method_not_allowed" });
  }
  contact(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) reply(res, 500, { ok: false, error: "server_error" });
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Listening on ${PORT}`);
    currentPricing().catch(() => {}); // warm the price cache before the first visitor
    currentExams().catch(() => {}); // and the exam data
    currentAds().catch(() => {}); // and the ads config
    smtpConfig().then(
      (c) => console.log(`SMTP server: ${c.host}:${c.port} (${c.secure ? "TLS" : "STARTTLS"})`),
      (err) => console.error("SMTP settings are invalid:", err.message)
    );
  });
}

module.exports = {
  server, secrets, smtpConfig, buildMessages, allowed, currentPricing,
  _setSend: (fn) => (send = fn),
  // dev server / tests: read prices from somewhere else; clear the 10-minute cache
  _setPricingSource: (fn) => { pricingSource = fn; pricingCache = null; },
  _clearPricingCache: () => { pricingCache = null; },
  // dev server / tests: read the exam data from somewhere else; clear its cache; pin "today"
  currentExams,
  _setExamsSource: (fn) => { examsSource = fn; examsCache = null; },
  _clearExamsCache: () => { examsCache = null; },
  _setExamsToday: (fn) => { examsToday = fn || (() => examCal.todayInFlorida()); },
  // dev server / tests: read the ads config from somewhere else; clear its cache; pin the clock (ms)
  currentAds,
  _setAdsSource: (fn) => { adsSource = fn; adsCache = null; },
  _clearAdsCache: () => { adsCache = null; },
  _setAdsNow: (fn) => { adsNow = fn || (() => Date.now()); },
  // dev server / tests: read resources from another store (lib/resources/store.js)
  resources,
};
