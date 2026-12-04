#!/usr/bin/env node
/**
 * Local checks for routing, the booking form (email stubbed), the Spanish page,
 * the legal pages, links and the structured data. Run: npm test
 */
"use strict";

const assert = require("node:assert/strict");
const { createDevServer } = require("./dev-server.js");
const app = require("../server.js");
const pricing = require("../pricing.js");

let sent = [];
const srv = createDevServer({ onSend: (m) => sent.push(m), pricingFile: "", resourcesStore: require("../lib/resources/store.js").memoryStore() });
srv.keepAliveTimeout = 120e3; // some checks run for several seconds between requests
let failures = 0;

async function check(name, fn) {
  try {
    await fn();
    console.log(`  ok   ${name}`);
  } catch (e) {
    failures++;
    console.log(`  FAIL ${name}\n       ${e.message.split("\n").join("\n       ")}`);
  }
}

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const visible = (html) =>
  decode(
    html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ")
      .replace(/<\/?(span|a|strong|b|i|em)\b[^>]*>/g, "").replace(/<[^>]*>/g, " ") // inline tags add no space
  ).replace(/\s+/g, " ");

srv.listen(0, async () => {
  const base = `http://localhost:${srv.address().port}`;
  const get = (p, opts = {}) => fetch(base + p, { redirect: "manual", ...opts });

  console.log("routes");
  const ok = {
    "/": "text/html", "/es/": "text/html", "/robots.txt": "text/plain", "/sitemap.xml": "application/xml",
    "/llms.txt": "text/plain", "/og-image.png": "image/png", "/favicon.ico": "image/x-icon",
    "/favicon.svg": "image/svg+xml", "/apple-touch-icon.png": "image/png",
    "/privacy/": "text/html", "/terms/": "text/html", "/accessibility/": "text/html",
    "/es/privacidad/": "text/html", "/es/terminos/": "text/html", "/es/accesibilidad/": "text/html",
  };
  for (const [p, type] of Object.entries(ok)) {
    await check(`${p} -> 200 ${type}`, async () => {
      const r = await get(p);
      assert.equal(r.status, 200);
      assert.ok(r.headers.get("content-type").startsWith(type), r.headers.get("content-type"));
      assert.ok(r.headers.get("strict-transport-security"));
    });
  }
  for (const p of ["/foo", "/.well-known/ard.json", "/es/foo", "/index.htm", "/api", "/privacy/foo", "/es/privacy/", "/privacidad/"]) {
    await check(`${p} -> 404 html, noindex`, async () => {
      const r = await get(p);
      assert.equal(r.status, 404);
      assert.match(r.headers.get("content-type"), /text\/html/);
      assert.equal(r.headers.get("x-robots-tag"), "noindex");
      assert.match(await r.text(), /This page doesn't exist[\s\S]*Esta página no existe/);
    });
  }
  const redirects = { "/index.html": "/", "/es": "/es/", "/es/index.html": "/es/", "/index.html?lang=es": "/es/" };
  for (const p of ["/privacy", "/terms", "/accessibility", "/es/privacidad", "/es/terminos", "/es/accesibilidad"]) {
    redirects[p] = redirects[`${p}.html`] = redirects[`${p}/index.html`] = `${p}/`;
  }
  for (const [p, to] of Object.entries(redirects)) {
    await check(`${p} -> 301 ${to}`, async () => {
      const r = await get(p);
      assert.equal(r.status, 301);
      assert.equal(r.headers.get("location"), to);
    });
  }
  await check("/?lang=es&topic=calculus -> 301 /es/?topic=calculus", async () => {
    const r = await get("/?lang=es&topic=calculus");
    assert.equal(r.status, 301);
    assert.equal(r.headers.get("location"), "/es/?topic=calculus");
  });
  await check("/?lang=es&src=card&utm_source=x -> 301 /es/ keeps src and utm_*", async () => {
    const r = await get("/?lang=es&src=card&utm_source=x&topic=calculus");
    assert.equal(r.status, 301);
    assert.equal(r.headers.get("location"), "/es/?src=card&utm_source=x&topic=calculus");
  });

  console.log("path normalization (lowercase, no /en prefix): one 301, query kept");
  for (const [p, to] of [
    ["/en", "/"], ["/en/", "/"], ["/EN", "/"], ["/En/", "/"], ["/en/exams/?for=g10", "/exams/?for=g10"], ["/EN/Exams/", "/exams/"],
    ["/en/exams", "/exams/"], ["/ES", "/es/"], ["/Es/Examenes/", "/es/examenes/"], ["/Privacy", "/privacy/"], ["/PRIVACY/", "/privacy/"],
    ["/en/en/terms/", "/terms/"], ["/en?lang=es&topic=calculus", "/es/?topic=calculus"], ["/EN/?utm_campaign=Card&X=Y", "/?utm_campaign=Card&X=Y"],
    ["/OG-IMAGE.PNG", "/og-image.png"], ["/en/does-not-exist", "/does-not-exist"], ["/Caf%C3%A9", "/caf%C3%A9"],
  ]) {
    await check(`${p} -> 301 ${to}`, async () => {
      for (const method of ["GET", "HEAD"]) {
        const r = await get(p, { method });
        assert.equal(r.status, 301, method);
        assert.equal(r.headers.get("location"), to, method);
      }
      // one hop: the target never redirects again for a visitor without a lang cookie
      const next = await get(to);
      assert.ok(next.status === 200 || next.status === 404, `${to} -> ${next.status} ${next.headers.get("location") || ""}`);
    });
  }
  for (const p of ["/", "/es/", "/?utm_campaign=Card", "/exams/?for=g10", "/english/", "/es/en/", "/env"]) {
    await check(`${p}: not normalized`, async () => {
      const r = await get(p);
      assert.notEqual(r.status, 301);
    });
  }
  await check("POST /EN, POST /api/contact, GET /API/contact: no normalization redirect", async () => {
    assert.equal((await get("/EN", { method: "POST" })).status, 404);
    assert.equal((await get("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 400);
    assert.notEqual((await get("/API/contact")).status, 301);
  });

  console.log("www.josediaztutoring.com -> josediaztutoring.com: one 301, path + query kept");
  const viaHost = (p, host, method = "GET") => new Promise((resolve, reject) => {
    const r = require("node:http").request(base + p, { method, headers: { host } }, (res) => { res.resume(); resolve(res); });
    r.on("error", reject);
    r.end();
  });
  for (const [p, to] of [
    ["/", "/"], ["/exams/?for=g10", "/exams/?for=g10"], ["/EN/Exams/", "/exams/"], ["/es/", "/es/"], ["/privacy", "/privacy/"],
    ["/?lang=es&topic=calculus", "/es/?topic=calculus"], ["/does-not-exist", "/does-not-exist"],
  ]) {
    await check(`www ${p} -> 301 https://josediaztutoring.com${to}`, async () => {
      for (const host of ["www.josediaztutoring.com", "WWW.JosediazTutoring.com:443"]) {
        for (const method of ["GET", "HEAD"]) {
          const r = await viaHost(p, host, method);
          assert.equal(r.statusCode, 301, `${host} ${method}`);
          assert.equal(r.headers.location, "https://josediaztutoring.com" + to, `${host} ${method}`);
        }
      }
    });
  }
  await check("www POST /api/contact and the main host: no www redirect", async () => {
    assert.notEqual((await viaHost("/api/contact", "www.josediaztutoring.com", "POST")).statusCode, 301);
    assert.equal((await viaHost("/exams/", "josediaztutoring.com")).statusCode, 200);
  });

  console.log("language preference (cookie lang)");
  const withLang = (v, opts = {}) => ({ ...opts, headers: { cookie: `_ga=GA1.1.1; lang=${v}; _ga_X=GS1.1` } });
  for (const [p, cookieVal, status, to] of [
    ["/", null, 200], ["/", "en", 200], ["/", "es", 302, "/es/"], ["/?src=card&utm_source=x", "es", 302, "/es/?src=card&utm_source=x"],
    ["/exams/", "es", 302, "/es/examenes/"], ["/exams/?for=hs9", "es", 302, "/es/examenes/?for=hs9"], ["/exams/", "en", 200], ["/exams/", null, 200],
    ["/es/", "es", 200], ["/es/", "en", 200], ["/es/examenes/", "es", 200], ["/exams/algebra-1-eoc/", "es", 200],
    ["/privacy/", "es", 200], ["/terms/", "es", 200], ["/?lang=es&topic=calculus", "en", 301, "/es/?topic=calculus"],
    ["/book/", "es", 302, "/es/reservar/"], ["/book/?utm_source=x", "es", 302, "/es/reservar/?utm_source=x"], ["/book/", "en", 200], ["/es/reservar/", "es", 200],
  ]) {
    await check(`${p} ${cookieVal ? "lang=" + cookieVal : "no cookie"} -> ${status}${to ? " " + to : ""}`, async () => {
      for (const method of ["GET", "HEAD"]) {
        const r = await get(p, cookieVal ? withLang(cookieVal, { method }) : { method });
        assert.equal(r.status, status, method);
        assert.equal(r.headers.get("location"), to || null, method);
        if (status === 302) {
          assert.equal(r.headers.get("cache-control"), "private, no-store");
          assert.equal(r.headers.get("vary"), "Cookie");
        }
      }
    });
  }
  // Fix for Safari's 7-day limit on JS-set cookies: every HTML page re-sends a valid lang cookie
  const html = ["/", "/es/", "/exams/", "/exams/algebra-1-eoc/", "/es/examenes/", "/es/examenes/eoc-algebra-1/",
    "/privacy/", "/terms/", "/accessibility/", "/es/privacidad/", "/es/terminos/", "/es/accesibilidad/", "/book/", "/es/reservar/", "/college/", "/college/physics/", "/college/calculus/", "/es/universidad/", "/es/universidad/fisica/", "/es/universidad/calculo/", "/nope"];
  const SET = (v) => `lang=${v}; Path=/; Max-Age=31536000; Secure; SameSite=Lax`;
  for (const p of html) {
    await check(`${p}: HTML private; Set-Cookie only echoes a valid lang cookie`, async () => {
      for (const [c, want] of [[null, null], ["en", SET("en")], ["es", SET("es")], ["fr", null]]) {
        if (c === "es" && (p === "/" || p === "/exams/" || p === "/book/" || p === "/college/" || p === "/college/physics/" || p === "/college/calculus/")) continue; // those 302 (checked above)
        const r = await get(p, c ? withLang(c) : {});
        assert.match(r.headers.get("content-type"), /^text\/html/);
        assert.match(r.headers.get("cache-control"), /^private/, `${p} ${c}`);
        assert.equal(r.headers.get("set-cookie"), want, `${p} cookie ${c}`);
      }
    });
  }
  await check("non-HTML stays public and never sets the cookie", async () => {
    for (const p of ["/llms.txt", "/exams/data.json", "/robots.txt", "/og-image.png", "/favicon.svg"]) {
      const r = await get(p, withLang("es"));
      assert.equal(r.headers.get("set-cookie"), null, p);
      assert.ok(!/private/.test(r.headers.get("cache-control") || ""), p);
    }
  });
  await check("lang=es doesn't touch /api/contact", async () => {
    const r = await get("/api/contact", withLang("es", { method: "POST", headers: { cookie: "lang=es", "Content-Type": "application/json" }, body: "{}" }));
    assert.equal(r.status, 400);
  });

  console.log("booking form (email stubbed)");
  await check("GET /api/contact -> 405", async () => {
    const r = await get("/api/contact");
    assert.equal(r.status, 405);
    assert.equal(r.headers.get("allow"), "POST");
  });
  await check("GET /api/nope -> JSON 404", async () => {
    const r = await get("/api/nope");
    assert.equal(r.status, 404);
    assert.deepEqual(await r.json(), { ok: false, error: "not_found" });
  });
  const post = (body) =>
    get("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const form = { name: "Test Student", email: "student@example.test", level: "Universidad", course: "Cálculo II", message: "hola", lang: "es", website: "" };
  await check("valid POST -> 200, two emails (stub)", async () => {
    sent = [];
    const r = await post(form);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { ok: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].length, 2);
    assert.equal(sent[0][1].subject, "Recibí tu solicitud de tutoría");
    const body = sent[0][1].text;
    assert.ok(body.includes("Recibes este correo porque enviaste una solicitud en josediaztutoring.com."), "email footer missing");
    assert.ok(body.includes("https://josediaztutoring.com/es/privacidad/") && body.includes("https://josediaztutoring.com/es/terminos/"));
  });
  await check("English confirmation has the English footer", async () => {
    sent = [];
    await post({ ...form, email: "student2@example.test", lang: "en" });
    const body = sent[0][1].text;
    assert.ok(body.includes("You're receiving this because you sent a request on josediaztutoring.com."));
    assert.ok(body.includes("Privacy Policy: https://josediaztutoring.com/privacy/") && body.includes("Terms: https://josediaztutoring.com/terms/"));
  });
  for (const [source, label] of [["card", "business card"], ["share", "share link"], ["", "website"], ["evil\nBcc: x@y", "website"], [undefined, "website"]]) {
    await check(`source ${JSON.stringify(source)} -> owner email says "Source: ${label}", client email doesn't`, async () => {
      sent = [];
      await post({ ...form, email: `src-${label.replace(/\W/g, "")}-${sent.length}${Math.random().toString(36).slice(2, 7)}@example.test`, lang: "en", source });
      assert.equal(sent.length, 1);
      assert.ok(sent[0][0].text.includes(`\nSource: ${label}\n`), sent[0][0].text);
      assert.ok(!/Source:/i.test(sent[0][1].text), "source leaked into the client's confirmation");
    });
  }
  await check("honeypot filled -> 200 but nothing sent", async () => {
    sent = [];
    const r = await post({ ...form, website: "http://spam.example" });
    assert.equal(r.status, 200);
    assert.equal(sent.length, 0);
  });
  await check("missing email -> 400", async () => {
    const r = await post({ ...form, email: "" });
    assert.equal(r.status, 400);
  });

  console.log("pages");
  const pages = { en: await (await get("/")).text(), es: await (await get("/es/")).text() };
  const url = { en: "https://josediaztutoring.com/", es: "https://josediaztutoring.com/es/" };
  for (const lang of ["en", "es"]) {
    const html = pages[lang];
    const other = lang === "en" ? "es" : "en";
    await check(`${lang}: lang, canonical, hreflang, og`, () => {
      assert.match(html, new RegExp(`<html lang="${lang}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${url[lang]}">`));
      for (const [hl, u] of [["en", url.en], ["es", url.es], ["x-default", url.en]])
        assert.ok(html.includes(`<link rel="alternate" hreflang="${hl}" href="${u}">`), hl);
      assert.ok(html.includes(`<meta property="og:url" content="${url[lang]}">`));
      assert.ok(html.includes(`<meta property="og:locale" content="${lang}_US">`));
      assert.ok(html.includes(`<meta property="og:locale:alternate" content="${other}_US">`));
      assert.ok(html.includes('<meta property="og:site_name" content="Jose Diaz Tutoring">'));
      assert.ok(!html.includes("data:image/svg+xml"), "favicon data: URI still present");
      assert.equal((html.match(/<a [^>]*aria-current="page"/g) || []).length, 1);
      assert.match(html, new RegExp(`data-lang="${lang}"[^>]*aria-current="page"`));
    });
    await check(`${lang}: Google Tag Manager in <head> and right after <body>`, () => {
      const head = html.slice(0, html.indexOf("</head>"));
      assert.ok(head.includes("'dataLayer','GTM-TG7DX6ZB')"), "GTM head snippet missing");
      assert.ok(head.indexOf("GTM-TG7DX6ZB") < head.indexOf("<title>"), "GTM snippet should be high in <head>");
      assert.match(html, /<body>\n<!-- Google Tag Manager \(noscript\) -->\n<noscript><iframe src="https:\/\/www\.googletagmanager\.com\/ns\.html\?id=GTM-TG7DX6ZB"/);
      assert.ok(html.includes('track("generate_lead"'), "booking-form lead event missing");
    });
    await check(`${lang}: title and description`, () => {
      const title = decode(html.match(/<title>([^<]*)<\/title>/)[1]);
      const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)[1]);
      const ogTitle = decode(html.match(/<meta property="og:title" content="([^"]*)"/)[1]);
      assert.equal(title, lang === "en" ? "Math, Physics & Engineering Tutor in Miami & Broward" : "Tutor de matemáticas, física e ingeniería en Miami y Broward");
      assert.equal(ogTitle, title);
      assert.ok(desc.length <= 155, `description is ${desc.length} chars`);
    });
    await check(`${lang}: compact header menu (button, panel, labels by state, no-JS row)`, () => {
      const t = lang === "es" ? { open: "Abrir menú", close: "Cerrar menú" } : { open: "Open menu", close: "Close menu" };
      const btn = (html.match(/<button class="menu-btn"[^>]*>[\s\S]*?<\/button>/) || [""])[0];
      assert.ok(btn.includes('aria-expanded="false"') && btn.includes('aria-controls="site-menu"'), "menu button: aria-expanded / aria-controls");
      assert.ok(btn.includes(`aria-label="${t.open}"`) && btn.includes(`data-open="${t.open}"`) && btn.includes(`data-close="${t.close}"`), "menu button: names by state");
      assert.ok(/<\/svg><\/button>$/.test(btn) && btn.includes('<svg viewBox="0 0 24 24" aria-hidden="true">'), "menu button: icon only (name from aria-label)");
      const panel = (html.match(/<div class="head-menu" id="site-menu">[\s\S]*?<\/div>/) || [""])[0];
      assert.equal((panel.match(/<a /g) || []).length, 8, "panel: six nav links + EN/ES");
      assert.ok(/<noscript><style>@media \(max-width:959px\)/.test(html), "no-JS fallback style");
    });
    await check(`${lang}: brand, footer, testimonials hidden`, () => {
      // " Tutoring" is its own span: the compact header (< 960px) shows "Jose Diaz" only
      assert.match(html, /<a class="mark" href="#top">Jose Diaz<span class="mark-x"> Tutoring<\/span><small/);
      assert.match(html, /© <span id="yr">\d+<\/span> Jose Diaz Tutoring\./);
      assert.match(html, /<a class="contact-row" href="tel:\+17868329107">[\s\S]*?<span class="contact-detail">\(786\) 832-9107<\/span>/);
      for (const id of ["foot-wa", "foot-tel", "foot-mail", "foot-li"]) assert.ok(html.includes(`<li id="${id}">`), `footer row ${id}`);
      assert.match(html, /<section id="reviews" hidden>/);
      assert.ok(!/\[(University|Parent|First name)/.test(visible(html)), "placeholder testimonial text is visible");
    });
    await check(`${lang}: JSON-LD parses and matches the page`, () => {
      const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
      assert.equal(blocks.length, 1);
      const ld = JSON.parse(blocks[0][1]);
      const types = ld["@graph"].map((n) => n["@type"]);
      assert.deepEqual(types, ["WebSite", "ProfessionalService", "Person", "FAQPage"]);
      assert.ok(!/"(Review|AggregateRating|PostalAddress)"|streetAddress/.test(blocks[0][1]));
      const page = visible(html);
      // every human-readable string must be on the page (URLs, ids, codes and a few known facts aside)
      const allowed = new Set(["Jalex Diaz", "Universidad Tecnológica de La Habana José Antonio Echeverría", "$40–$110",
        "Broward County, FL", "Miami-Dade County, FL", "USD", "HOUR", "MONTH", "HUR", "MON", "en", "es", "degree",
        "students", "estudiantes", "Math, physics and engineering tutor", "Tutor de matemáticas, física e ingeniería",
        "MCAT physics and math (Chem/Phys section)", "Física y matemáticas del MCAT (sección Chem/Phys)"]);
      const walk = (v, key) => {
        if (Array.isArray(v)) return v.forEach((x) => walk(x, key));
        if (v && typeof v === "object") return Object.entries(v).forEach(([k, x]) => walk(x, k));
        if (typeof v !== "string" || key.startsWith("@") || /^(https?:|\+1-)/.test(v) || allowed.has(v)) return;
        const metaDesc = decode(html.match(/<meta name="description" content="([^"]*)"/)[1]);
        assert.ok(page.includes(v) || v === metaDesc, `not on the page: ${key} = ${JSON.stringify(v)}`);
      };
      walk(ld, "");
      const biz = ld["@graph"][1];
      const prices = biz.hasOfferCatalog.itemListElement.map((o) => o.price);
      assert.deepEqual(prices, [65, 90, 110, 40, 429, 899, 1099]);
      for (const p of prices) assert.ok(page.includes("$" + p.toLocaleString("en-US")), `$${p} not visible`);
      assert.equal(biz.priceRange, "$40–$110");
      assert.ok(page.includes("(786) 832-9107") && biz.telephone === "+1-786-832-9107");
      const faq = ld["@graph"][3].mainEntity;
      assert.equal(faq.length, 7);
      assert.equal((html.match(/<details><summary data-i18n="q\d+">/g) || []).length, 7, "7 questions on the page");
      for (const q of faq) {
        assert.ok(page.includes(q.name), q.name);
        assert.ok(page.includes(q.acceptedAnswer.text), q.acceptedAnswer.text);
      }
      assert.equal(ld["@graph"][0].inLanguage, lang);
    });
  }
  await check("es: every translated element is Spanish", () => {
    const en = visible(pages.en), es = visible(pages.es);
    for (const s of ["How it works", "Book your free intro", "What I teach", "Send request", "Questions"])
      assert.ok(en.includes(s) && !es.includes(s), s);
    assert.match(pages.es, /placeholder="p\. ej\., Calculus II en FIU"/);
    assert.match(pages.es, /aria-label="Escríbele a Jose por WhatsApp"/);
  });
  await check("home: honeypot hidden from assistive tech and keyboard, still posted", () => {
    for (const h of [pages.en, pages.es]) {
      assert.match(h, /<div class="hp" aria-hidden="true"><label for="f-website">Website<\/label><input id="f-website" name="website" tabindex="-1" autocomplete="off"><\/div>/);
      assert.match(h, /website: f\.website\.value/);
    }
  });
  await check("home: privacy notice under the form, in the page's language", () => {
    assert.match(pages.en, /<p class="form-note"[^>]*>By sending this form, you agree to the <a href="\/privacy\/">Privacy Policy<\/a>/);
    assert.match(pages.es, /<p class="form-note"[^>]*>Al enviar este formulario, aceptas la <a href="\/es\/privacidad\/">Política de privacidad<\/a>/);
  });

  console.log("prices (site-pricing secret, filled by the server)");
  const rates = (h) => h.slice(h.indexOf('<section id="rates"'), h.indexOf("<!-- FAQ -->"));
  const OLD = /\b(From|Desde) \$|\$480|\$970|\$60\/|\$81|10%/;
  const shown = {
    en: ["$65", "$90", "$110", "$40", "Save about 17%", "$429", "about $54/hour, save $91", "$899", "about $75/hour, save $181", "$1,099", "about $92/hour, save $221"],
    es: ["$65", "$90", "$110", "$40", "Ahorra alrededor de un 17%", "$429", "unos $54/hora, ahorras $91", "$899", "unos $75/hora, ahorras $181", "$1,099", "unos $92/hora, ahorras $221"],
  };
  for (const lang of ["en", "es"]) {
    await check(`${lang}: rates show the computed prices, no "From"/"Desde", no old prices`, () => {
      const t = visible(rates(pages[lang]));
      for (const s of shown[lang]) assert.ok(t.includes(s), s);
      assert.ok(!OLD.test(t), String(t.match(OLD)));
      // every $ amount in the rates section is a filled value
      assert.ok(!/\$\d/.test(visible(rates(pages[lang]).replace(/<span data-price="[^"]+">[^<]*<\/span>/g, ""))), "hard-coded $ amount");
    });
    await check(`${lang}: one highlighter on the rates screen (the guarantee); form line has the check icon`, () => {
      const r = rates(pages[lang]);
      assert.equal((r.match(/<div class="guarantee">/g) || []).length, 1);
      assert.ok(!/\.rate\.featured \.price span\{background/.test(pages[lang]), "old featured-price highlighter CSS");
      assert.match(pages[lang], /\.guarantee strong\{[^}]*background:var\(--hi\)/);
      assert.match(pages[lang], /<p class="form-promise"><svg class="check" viewBox="0 0 24 24" aria-hidden="true">/);
    });
  }
  await check("/llms.txt public, max-age=600; /es/ private, max-age=600; / private, no-cache, Vary: Cookie", async () => {
    for (const p of ["/", "/es/", "/llms.txt"]) {
      const r = await get(p);
      assert.equal(r.status, 200);
      assert.equal(r.headers.get("cache-control"), { "/": "private, no-cache", "/es/": "private, max-age=600", "/llms.txt": "public, max-age=600" }[p]);
      assert.equal(r.headers.get("vary"), p === "/" ? "Cookie" : null);
      assert.ok(r.headers.get("strict-transport-security"));
    }
    assert.equal((await get("/", { method: "HEAD" })).status, 200);
  });
  await check("built files hold the fallback prices (filling them with the fallback changes nothing)", () => {
    const fs = require("node:fs");
    for (const f of ["www/index.html", "www/es/index.html"]) {
      const h = fs.readFileSync(f, "utf8");
      assert.equal(pricing.fillHtml(h, pricing.FALLBACK), h, f);
    }
    const l = fs.readFileSync("www/llms.txt", "utf8");
    assert.equal(pricing.fillLlms(l, pricing.FALLBACK), l);
  });
  await check("a changed secret shows up without a rebuild; invalid or missing -> fallback", async () => {
    const changed = JSON.parse(JSON.stringify(pricing.FALLBACK));
    changed.rates.college = 95;
    changed.plans[2].price = 1199;
    const quiet = console.warn, warnings = [];
    console.warn = (...a) => warnings.push(a.join(" "));
    try {
      app._setPricingSource(async () => JSON.stringify(changed));
      const en = await (await get("/")).text(), es = await (await get("/es/")).text(), llms = await (await get("/llms.txt")).text();
      assert.ok(visible(rates(en)).includes("$95") && visible(rates(en)).includes("$1,199"), "new prices not shown");
      assert.ok(visible(rates(en)).includes("about $100/hour, save $121"), "engineering plan per hour/save");
      assert.ok(visible(rates(es)).includes("unos $100/hora, ahorras $121"));
      assert.ok(visible(rates(en)).includes("Save about 16%"), String(visible(rates(en)).match(/Save about \d+%/)));
      const ld = JSON.parse(en.match(/<script type="application\/ld\+json" id="ld">([\s\S]*?)<\/script>/)[1]);
      const offers = ld["@graph"][1].hasOfferCatalog.itemListElement;
      assert.deepEqual(offers.map((o) => o.price), [65, 95, 110, 40, 429, 899, 1199]);
      assert.equal(offers[6].priceSpecification.price, 1199);
      assert.equal(ld["@graph"][1].priceRange, "$40–$110");
      assert.ok(llms.includes("College, one-on-one: $95 per hour") && llms.includes("$1,199 for 12"), "llms.txt not filled");
      // cached: the secret is read once, then not again within 10 minutes
      let reads = 0;
      const realSource = async () => { reads++; return JSON.stringify(changed); };
      app._setPricingSource(realSource);
      await get("/"); await get("/es/"); await get("/");
      assert.equal(reads, 1, "secret read more than once within the cache window");

      for (const [what, raw] of [["invalid JSON", "{nope"], ["a from flag", JSON.stringify({ ...changed, from: true })], ["missing", ""]]) {
        app._setPricingSource(async () => raw);
        const h = await (await get("/")).text();
        assert.ok(visible(rates(h)).includes("$90") && visible(rates(h)).includes("$1,099"), `${what}: fallback not served`);
      }
      assert.ok(warnings.some((w) => /invalid/.test(w)) && warnings.some((w) => /not set/.test(w)), "no warning logged");
    } finally {
      console.warn = quiet;
      app._setPricingSource(async () => "");
    }
  });

  console.log("legal pages");
  const LEGAL = [
    { en: "/privacy/", es: "/es/privacidad/", title: ["Privacy Policy", "Política de privacidad"], strict: true },
    { en: "/terms/", es: "/es/terminos/", title: ["Terms of Service", "Términos del servicio"], strict: true, noPrices: true },
    { en: "/accessibility/", es: "/es/accesibilidad/", title: ["Accessibility Statement", "Declaración de accesibilidad"] },
  ];
  const main = (h) => h.slice(h.indexOf('<main id="main">'), h.indexOf("</main>"));
  const sections = (h) => [...h.matchAll(/<section class="sec"[^>]*>\s*<h2 id="[^"]+"[^>]*>/g)].length;
  // each legal heading names its twin on the other-language page (the EN/ES toggle keeps the section)
  const twins = (h) => [...h.matchAll(/<h2 id="([^"]+)" data-twin-id="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  const all = { "/": pages.en, "/es/": pages.es };
  for (const page of LEGAL) {
    const html = { en: await (await get(page.en)).text(), es: await (await get(page.es)).text() };
    Object.assign(all, { [page.en]: html.en, [page.es]: html.es });
    for (const [i, lang] of ["en", "es"].entries()) {
      const h = html[lang], p = page[lang];
      await check(`${p}: head, toggle, footer`, () => {
        assert.match(h, new RegExp(`<html lang="${lang}">`));
        assert.ok(h.includes(`<title>${page.title[i]} | Jose Diaz Tutoring</title>`));
        assert.ok(h.includes(`<link rel="canonical" href="https://josediaztutoring.com${p}">`));
        for (const [hl, u] of [["en", page.en], ["es", page.es], ["x-default", page.en]])
          assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://josediaztutoring.com${u}">`), hl);
        assert.ok(decode(h.match(/<meta name="description" content="([^"]*)"/)[1]).length <= 155);
        assert.ok(h.slice(0, h.indexOf("<title>")).includes("'dataLayer','GTM-TG7DX6ZB')"), "GTM missing");
        assert.ok(h.includes(`<a href="${page.en}" hreflang="en"`) && h.includes(`<a href="${page.es}" hreflang="es"`), "EN/ES toggle");
        assert.ok(h.includes(`<a href="${p}" aria-current="page"`), "footer aria-current");
        assert.match(h, /<a class="wa-float wa-link" id="wa-float"[^>]*aria-label="[^"]+"/);
        assert.match(h, /<nav class="toc"[\s\S]*?<ol>\s*<li><a href="#/);
        assert.ok(!h.includes("data:image") && !/Kalam/.test(h.slice(0, h.indexOf("</head>")).replace(/--hand:[^;]*;/, "")), "Kalam/base64 on legal page");
      });
      await check(`${p}: content rules`, () => {
        const text = visible(main(h));
        assert.ok(!/\[[^\]]*\]/.test(text) && !h.includes('class="confirm"'), "placeholder left");
        // phone: no tel: link and no number in the text (the floating WhatsApp button's wa.me URL is fine)
        if (page.strict) assert.ok(!/tel:/.test(main(h)) && !/786|832-?9107/.test(text), "phone number on page");
        if (page.noPrices) assert.ok(!/\$|\d+\s+(sessions|sesiones)\b/.test(text), "price or package size on page");
      });
    }
    await check(`${page.en} and ${page.es}: same sections in the same order`, () => {
      assert.ok(sections(html.en) > 0);
      assert.equal(sections(html.en), sections(html.es));
      const keys = (h) => [...h.matchAll(/<section class="sec" data-i18n="(\w+)"/g)].map((m) => m[1]).join();
      assert.equal(keys(html.en), keys(html.es));
      // data-twin-id: every heading points at the heading in the same position on the other page
      assert.equal(twins(html.en).length, sections(html.en));
      assert.deepEqual(twins(html.en), twins(html.es).map(([a, b]) => [b, a]));
      for (const h of [html.en, html.es]) assert.ok(h.includes("/* lang-switch:start"), "toggle script");
    });
  }
  await check("404 has the footer with policy links in both languages", async () => {
    const h = await (await get("/nope")).text();
    for (const p of ["/privacy/", "/terms/", "/accessibility/", "/es/privacidad/", "/es/terminos/", "/es/accesibilidad/"])
      assert.ok(h.includes(`<a href="${p}"`), p);
    assert.ok(h.includes("Independent tutoring service.") && h.includes("Servicio independiente de tutorías."));
  });
  // ---- exam calendar ------------------------------------------------------------------------------
  console.log("booking page (Cal.com inline embed)");
  const BOOK = { en: "/book/", es: "/es/reservar/" };
  for (const p of ["/book", "/book.html", "/book/index.html", "/es/reservar", "/es/reservar.html", "/es/reservar/index.html"]) {
    await check(`${p} -> 301 ${p.startsWith("/es") ? BOOK.es : BOOK.en}`, async () => {
      const r = await get(p);
      assert.equal(r.status, 301);
      assert.equal(r.headers.get("location"), p.startsWith("/es") ? BOOK.es : BOOK.en);
    });
  }
  const bookHtml = {};
  for (const lang of ["en", "es"]) bookHtml[lang] = await (await get(BOOK[lang])).text();
  await check("booking pages: language, H1, canonical + hreflang pair, EN/ES switch links to the twin", () => {
    for (const lang of ["en", "es"]) {
      const h = bookHtml[lang];
      assert.match(h, new RegExp(`<html lang="${lang}">`));
      assert.match(h, lang === "es" ? /<h1[^>]*>Agenda tu llamada gratis de 20 minutos<\/h1>/ : /<h1[^>]*>Book your free 20-minute intro<\/h1>/);
      assert.ok(h.includes(`<link rel="canonical" href="https://josediaztutoring.com${BOOK[lang]}">`));
      assert.ok(h.includes('<link rel="alternate" hreflang="en" href="https://josediaztutoring.com/book/">'));
      assert.ok(h.includes('<link rel="alternate" hreflang="es" href="https://josediaztutoring.com/es/reservar/">'));
      assert.ok(h.includes('<a href="/book/" hreflang="en"') && h.includes('<a href="/es/reservar/" hreflang="es"'));
    }
  });
  await check("booking pages: same section ids in both languages; fallback links to the form and WhatsApp", () => {
    const ids = (h) => [...h.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]).join();
    assert.equal(ids(bookHtml.en), "book,scheduler");
    assert.equal(ids(bookHtml.es), ids(bookHtml.en));
    assert.match(bookHtml.en, /<strong>Prefer to message first\?<\/strong> <a href="\/#contact">/);
    assert.match(bookHtml.es, /<strong>¿Prefieres escribirme primero\?<\/strong> <a href="\/es\/#contact">/);
    for (const h of Object.values(bookHtml)) assert.match(h, /id="message-first"[\s\S]*?class="wa-link" href="https:\/\/wa\.me\/\d+"/);
  });
  await check("booking pages: Cal.com inline embed (light, brand color, utm_* only, generate_lead on bookingSuccessfulV2)", () => {
    for (const h of Object.values(bookHtml)) {
      assert.ok(h.includes('<div id="cal-inline" class="cal-inline"></div>'));
      assert.ok(h.includes('"https://app.cal.com"') && h.includes('/embed/embed.js'));
      assert.ok(h.includes('var LINK = LANG === "es" ? "josediaztutoring/20min-es" : "josediaztutoring/20min";'));
      assert.match(h, /"cal-brand": "#1C4C9E"/);
      assert.match(h, /theme: "light"/);
      assert.match(h, /\^utm_/);
      assert.match(h, /action: "bookingSuccessfulV2"[\s\S]*?track\("generate_lead", \{ contact_method: "cal_booking" \}\)/);
      assert.doesNotMatch(h, /forwardQueryParams/);
    }
  });
  await check("booking pages: each language links its own Cal.com event (fallback link too)", () => {
    assert.match(bookHtml.en, /const LANG = "en";/);
    assert.match(bookHtml.es, /const LANG = "es";/);
    assert.ok(bookHtml.en.includes('href="https://cal.com/josediaztutoring/20min" target'));
    assert.ok(bookHtml.es.includes('href="https://cal.com/josediaztutoring/20min-es" target'));
  });
  await check("every booking CTA points to the booking page (header, mobile bar, hero, exam pages, resource bar)", async () => {
    for (const [p, to] of [["/", BOOK.en], ["/es/", BOOK.es], ["/exams/", BOOK.en], ["/es/examenes/", BOOK.es], ["/exams/algebra-1-eoc/", BOOK.en], ["/es/examenes/eoc-algebra-1/", BOOK.es], ["/privacy/", BOOK.en], ["/es/privacidad/", BOOK.es], [BOOK.en, BOOK.en], [BOOK.es, BOOK.es]]) {
      const h = await (await get(p)).text();
      assert.ok(h.includes(`<a class="btn btn-primary head-cta bar-cta" href="${to}">`), `${p}: mobile bar`);
      assert.match(h, new RegExp(`<a class="btn btn-primary head-cta" href="${to}"`), `${p}: header`);
      assert.doesNotMatch(h, /href="(\/es)?\/?#contact"[^>]*>(<span[^>]*>)?(Book a free|Agenda una llamada|Llamada gratis)/, `${p}: a booking CTA still points to the form`);
    }
    for (const lang of ["en", "es"]) {
      const h = await (await get(lang === "es" ? "/es/" : "/")).text();
      assert.ok(h.includes(`<a class="btn btn-primary" href="${BOOK[lang]}" data-i18n="ctaLong">`), `hero ${lang}`);
      assert.ok(h.includes('<form'), "the home-page form stays");
    }
  });
  await check("privacy policy lists Cal.com in both languages", async () => {
    assert.match(await (await get("/privacy/")).text(), /<tr><td>Cal\.com<\/td><td>Scheduling[^<]*<\/td><td>Your name, email address and your answers to the booking questions<\/td><\/tr>/);
    assert.match(await (await get("/es/privacidad/")).text(), /<tr><td>Cal\.com<\/td><td>Agenda[^<]*<\/td><td>Tu nombre, tu correo y tus respuestas a las preguntas de la reserva<\/td><\/tr>/);
  });

  console.log("college pages (/college/, /college/physics/, /college/calculus/ + Spanish)");
  const COLLEGE = [
    { en: "/college/", es: "/es/universidad/", h1: ["College tutoring", "Tutorías universitarias"], crumbs: 2 },
    { en: "/college/physics/", es: "/es/universidad/fisica/", h1: ["Find your physics course", "Encuentra tu curso de física"], crumbs: 3 },
    { en: "/college/calculus/", es: "/es/universidad/calculo/", h1: ["Find your calculus course", "Encuentra tu curso de cálculo"], crumbs: 3, faq: true },
  ];
  const courseData = JSON.parse(require("node:fs").readFileSync("data/courses/physics.json", "utf8"));
  const collegeHtml = {};
  for (const pg of COLLEGE) {
    for (const p of [pg.en, pg.es]) {
      const base = p.slice(0, -1);
      for (const v of [base, `${base}.html`, `${base}/index.html`]) {
        await check(`${v} -> 301 ${p} (one hop)`, async () => {
          const r = await get(v);
          assert.equal(r.status, 301);
          assert.equal(r.headers.get("location"), p);
          assert.equal((await get(p)).status, 200);
        });
      }
    }
    await check(`${pg.en} with lang=es -> 302 ${pg.es} (query kept); ${pg.es} with lang=es -> 200`, async () => {
      const r = await get(`${pg.en}?utm_source=x`, withLang("es"));
      assert.equal(r.status, 302);
      assert.equal(r.headers.get("location"), `${pg.es}?utm_source=x`);
      assert.equal((await get(pg.es, withLang("es"))).status, 200);
      assert.equal((await get(pg.en, withLang("en"))).status, 200);
    });
    for (const [i, lang] of ["en", "es"].entries()) {
      const p = pg[lang];
      const r = await get(p);
      const h = await r.text();
      collegeHtml[p] = h;
      all[p] = h;
      await check(`${p}: 200, lang, canonical, hreflang trio, one H1, BreadcrumbList${pg.faq ? " + FAQPage" : ""}, OG image`, () => {
        assert.equal(r.status, 200);
        assert.match(r.headers.get("cache-control"), /^private/);
        assert.match(h, new RegExp(`<html lang="${lang}">`));
        assert.ok(h.includes(`<link rel="canonical" href="https://josediaztutoring.com${p}">`));
        assert.ok(h.includes(`<link rel="alternate" hreflang="en" href="https://josediaztutoring.com${pg.en}">`));
        assert.ok(h.includes(`<link rel="alternate" hreflang="es" href="https://josediaztutoring.com${pg.es}">`));
        assert.ok(h.includes(`<link rel="alternate" hreflang="x-default" href="https://josediaztutoring.com${pg.en}">`));
        assert.ok(h.includes('<meta property="og:image" content="https://josediaztutoring.com/og-image.png">'));
        assert.equal((h.match(/<h1\b/g) || []).length, 1);
        assert.match(h, new RegExp(`<h1[^>]*>${pg.h1[i]}</h1>`));
        assert.ok(h.includes(`<a href="${pg.en}" hreflang="en"`) && h.includes(`<a href="${pg.es}" hreflang="es"`), "EN/ES toggle links to the twin");
        const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
        assert.equal(ld.length, pg.faq ? 2 : 1);
        assert.equal(ld[0]["@type"], "BreadcrumbList");
        assert.equal(ld[0].itemListElement.length, pg.crumbs);
        assert.equal(ld[0].itemListElement.at(-1).item, `https://josediaztutoring.com${p}`);
        assert.doesNotMatch(h, /"@type": "Course"/);
        if (pg.faq) assert.equal(ld[1]["@type"], "FAQPage");
        else assert.doesNotMatch(h, /"@type": "FAQPage"/);
        const desc = h.match(/<meta name="description" content="([^"]*)">/)[1];
        assert.ok(desc.length < 160, `description ${desc.length} chars`);
        assert.doesNotMatch(visible(h.slice(h.indexOf("<main"), h.indexOf("</main>"))), /\$\s?\d/, "no prices");
      });
    }
    await check(`${pg.en} / ${pg.es}: same section ids`, () => {
      const ids = (h) => [...h.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]).join();
      assert.equal(ids(collegeHtml[pg.es]), ids(collegeHtml[pg.en]));
    });
  }
  const cpEn = collegeHtml["/college/physics/"], cpEs = collegeHtml["/es/universidad/fisica/"];
  await check("physics: section ids tracks, find, browse, notice, help", () => {
    assert.equal([...cpEn.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]).join(), "tracks,find,browse,notice,help");
  });
  await check("physics: all 29 codes in the HTML 'Browse by school', every card, the two-track codes (no JavaScript needed)", () => {
    for (const h of [cpEn, cpEs]) {
      const browse = h.slice(h.indexOf('<ul class="browse">'), h.indexOf("</ul>", h.indexOf('<ul class="browse">')));
      assert.equal(courseData.courses.length, 29);
      for (const c of courseData.courses) {
        assert.ok(browse.includes(`<a href="#${c.id}" data-course="${c.id}">${c.code}</a>`), `browse ${c.id}`);
        assert.ok(h.includes(`<article class="card" id="${c.id}"`), `card ${c.id}`);
      }
      const steps = [...h.matchAll(/<button class="step"[^>]*data-group="(\w+)"[\s\S]*?<\/button>/g)];
      assert.equal(steps.length, 4);
      for (const [b, g] of steps) for (const c of courseData.courses.filter((x) => x.group === g)) {
        const num = c.code.split(" ")[1];
        assert.ok(visible(b).includes(num), `step ${g} lacks ${c.code}`);
      }
    }
  });
  await check("physics: cards link the right language's tools and booking page; 'some sections'; sources", () => {
    assert.ok(cpEn.includes('<a class="unit" href="/resources/motion-graphs-lab/" target="_blank" rel="noopener">'));
    assert.ok(cpEs.includes('<a class="unit" href="/es/recursos/laboratorio-de-graficas-de-movimiento/" target="_blank" rel="noopener">'));
    assert.doesNotMatch(cpEs, /href="\/resources\//);
    assert.ok(cpEn.includes('href="/book/?topic=physics&amp;course=fiu-phy2048" data-course="fiu-phy2048">Get help with PHY 2048</a>'));
    assert.ok(cpEs.includes('href="/es/reservar/?topic=physics&amp;course=fiu-phy2048" data-course="fiu-phy2048">Ayuda con PHY 2048</a>'));
    // card CTA: primary button, note, WhatsApp link with the prefilled message (number from CONFIG), right after "What it covers"
    const wa = (h, id) => (h.match(new RegExp(`<a class="cta-wa" href="([^"]+)" target="_blank" rel="noopener" data-wa-course="${id}">`)) || [])[1];
    assert.equal(wa(cpEn, "fiu-phy2053"), "https://wa.me/17868329107?text=Hi%20Jose%2C%20I%27m%20taking%20PHY%202053%20at%20FIU%20and%20I%27d%20like%20help.");
    assert.equal(wa(cpEn, "um-phy221"), "https://wa.me/17868329107?text=Hi%20Jose%2C%20I%27m%20taking%20PHY%20221%20at%20UM%20and%20I%27d%20like%20help.");
    assert.equal(wa(cpEs, "fiu-phy2053"), "https://wa.me/17868329107?text=Hola%20Jose%2C%20estoy%20en%20PHY%202053%20en%20FIU%20y%20quiero%20ayuda.");
    assert.equal(wa(cpEs, "um-phy221"), "https://wa.me/17868329107?text=Hola%20Jose%2C%20estoy%20en%20PHY%20221%20en%20UM%20y%20quiero%20ayuda.");
    for (const [h, note, link] of [[cpEn, "Free 20-min intro call. Bring your syllabus.", "or message me on WhatsApp"], [cpEs, "Llamada gratis de 20 min. Trae tu syllabus.", "o escríbeme por WhatsApp"]]) {
      assert.equal((h.match(/<\/ul><\/div>\n\s*<div class="card-cta">\n\s*<a class="btn btn-primary btn-sm" href="\/(es\/reservar|book)\/\?topic=physics&amp;course=[\w-]+" data-course="[\w-]+">[^<]+<\/a>\n\s*<p class="cta-note">([^<]+)<\/p>\n\s*<a class="cta-wa"[^>]*>([^<]+)<\/a>/g) || []).length, 29);
      assert.ok(h.includes(`<p class="cta-note">${note}</p>`) && h.includes(`>${link}</a>`));
      assert.match(h, /track\("contact_click", \{ contact_method: "whatsapp_from_course", item_id: w\.dataset\.waCourse/);
    }
    const fiu2053 = (h) => h.slice(h.indexOf('id="fiu-phy2053"'), h.indexOf("</article>", h.indexOf('id="fiu-phy2053"')));
    assert.match(fiu2053(cpEn), /Heat &amp; thermodynamics <span class="some">· some sections<\/span>/);
    assert.match(fiu2053(cpEs), /Calor y termodinámica <span class="some">· algunas secciones<\/span>/);
    assert.match(fiu2053(cpEn), /<a href="https:\/\/catalog\.fiu\.edu\/courses\/0275781" target="_blank" rel="noopener" aria-label="Source for PHY 2053 at FIU \(opens in a new tab\)">Source<\/a>/);
    assert.doesNotMatch(cpEn, /college-course-map\.md/, "internal sources never linked");
    assert.equal((cpEn.match(/<mark\b/g) || []).length, 1, "one highlighter");
  });
  await check("physics: notice with the checked date, WhatsApp + email, independence line", () => {
    assert.match(cpEn, /checked <time class="cp-checked" datetime="2026-11-29">November 29, 2026<\/time>/);
    assert.match(cpEs, /revisados el <time class="cp-checked" datetime="2026-11-29">29 de noviembre de 2026<\/time>/);
    for (const h of [cpEn, cpEs]) {
      assert.match(h, /<aside class="sheet notice"[\s\S]*?class="wa-link" href="https:\/\/wa\.me\/\d+"[\s\S]*?href="mailto:/);
    }
    assert.ok(cpEn.includes("Not affiliated with any school named on this site."));
  });
  await check("/es/universidad/fisica/: no English UI strings left", () => {
    const v = visible(cpEs.slice(cpEs.indexOf("<main"), cpEs.indexOf("</main>")));
    for (const s of ["Find your", "Typical year", "Before this course", "Who takes it", "What it covers", "Credits", "some sections", "Get help", "Source",
      "Lab included", "Pick your school", "Browse by school", "Algebra track", "Calculus track", "See your course", "Physics I is the harder", "Spotted a change", "Want help",
      "Algebra-based", "Calculus-based", "Year 1", "Year 2", "Based on an older", "Biology", "Engineering majors", "Book a free"])
      assert.ok(!v.includes(s), `English left: "${s}"`);
    assert.doesNotMatch(v, /(?<!\/)\blab\b/i, "English \"lab\" left (official titles like \"Physics I/Lab\" are fine)");
    const vh = visible(collegeHtml["/es/universidad/"].slice(collegeHtml["/es/universidad/"].indexOf("<main"), collegeHtml["/es/universidad/"].indexOf("</main>")));
    for (const s of ["College tutoring", "Courses I teach", "Book a free", "See rates", "Find your"]) assert.ok(!vh.includes(s), `hub: English left: "${s}"`);
  });
  await check("hub: links to the physics page, the booking page and the home page's rates, in its language; no prices", () => {
    assert.ok(collegeHtml["/college/"].includes('href="/college/physics/"') && collegeHtml["/college/"].includes('href="/#rates"') && collegeHtml["/college/"].includes('href="/book/"'));
    const es = collegeHtml["/es/universidad/"];
    assert.ok(es.includes('href="/es/universidad/fisica/"') && es.includes('href="/es/#rates"') && es.includes('href="/es/reservar/"'));
  });
  await check("physics: finder script, analytics events, noscript fallback", () => {
    for (const h of [cpEn, cpEs]) {
      assert.match(h, /send\("course_finder_school", school\)/);
      assert.match(h, /send\("course_finder_group", group\)/);
      assert.match(h, /send\("course_finder_search", first\.id\)/);
      assert.match(h, /track\("contact_click", \{ contact_method: "book_from_course", item_id: a\.dataset\.course/);
      assert.match(h, /<noscript><style>\.cp-controls[^<]*\.results \.card\{display:block !important\}/);
    }
  });
  await check("booking page: course labels bundled (physics + calculus), prefill skipped while the Cal.com identifier is a placeholder", async () => {
    const h = await (await get("/book/?topic=physics&course=fiu-phy2048")).text();
    assert.ok(h.includes('var CAL_CLASS_FIELD = "[identifier from Cal.com]";'));
    assert.ok(h.includes('"fiu-phy2048":"PHY 2048 (FIU)"'));
    assert.ok(h.includes('"fiu-mac2311":"MAC 2311 (FIU)"') && h.includes('"nsu-math2200":"MATH 2200 (NSU)"') && h.includes('"bc-mac1147":"MAC 1147 (Broward College)"'));
    assert.match(h, /!\/\^\\\[\.\*\\\]\$\/\.test\(CAL_CLASS_FIELD\)/);
    assert.equal((await get("/book/?topic=calculus&course=fiu-mac2311")).status, 200);
  });

  // --- college calculus ------------------------------------------------------------------------------------------
  const calc = JSON.parse(require("node:fs").readFileSync("data/courses/calculus.json", "utf8"));
  const cxEn = collegeHtml["/college/calculus/"], cxEs = collegeHtml["/es/universidad/calculo/"];
  const mainOf = (h) => h.slice(h.indexOf("<main"), h.indexOf("</main>"));
  await check("calculus: section ids in order", () => {
    for (const h of [cxEn, cxEs])
      assert.equal([...h.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]).join(), "tracks,find,browse,notice,lose-points,example,tools,about,rates,ap,faq,help");
  });
  await check("calculus: all 34 codes in 'Browse by school', every card, the track steps list the codes (no JavaScript needed)", () => {
    assert.equal(calc.courses.length, 34);
    for (const h of [cxEn, cxEs]) {
      const browse = h.slice(h.indexOf('<ul class="browse">'), h.indexOf("</ul>", h.indexOf('<ul class="browse">')));
      assert.equal((browse.match(/<a href="#/g) || []).length, 34);
      for (const c of calc.courses) {
        assert.ok(browse.includes(`<a href="#${c.id}" data-course="${c.id}">${c.code}</a>`), `browse ${c.id}`);
        assert.ok(h.includes(`<article class="card" id="${c.id}"`), `card ${c.id}`);
      }
      const steps = [...h.matchAll(/<button class="step"[^>]*data-group="(\w+)"[\s\S]*?<\/button>/g)];
      assert.deepEqual(steps.map((m) => m[1]), ["prealg", "trig", "precomb", "calc1", "calc2"]);
      for (const [b, g] of steps) for (const c of calc.courses.filter((x) => x.group === g)) assert.ok(visible(b).includes(c.code.split(" ")[1]), `step ${g} lacks ${c.code}`);
      assert.doesNotMatch(mainOf(h), /class="lab"|Lab included|Laboratorio incluido/, "no lab line");
    }
  });
  await check("calculus: booking links, variant tags, older-description flags, physics links and trig chips in the page's language", () => {
    assert.ok(cxEn.includes('href="/book/?topic=calculus&amp;course=fiu-mac2311" data-course="fiu-mac2311">Get help with MAC 2311</a>'));
    assert.ok(cxEs.includes('href="/es/reservar/?topic=calculus&amp;course=fiu-mac2311" data-course="fiu-mac2311">Ayuda con MAC 2311</a>'));
    const card = (h, id) => h.slice(h.indexOf(`id="${id}"`), h.indexOf("</article>", h.indexOf(`id="${id}"`)));
    const tag = (h, id) => (card(h, id).match(/<span class="tag">([^<]*)<\/span>/) || [])[1];
    const want = { "fiu-mac2281": "engineering", "fiu-mac2282": "engineering", "um-mth151": "engineering", "um-mth140": "stretched", "um-mth141": "stretched", "um-mth171": "conceptual", "um-mth172": "conceptual" };
    for (const c of calc.courses) {
      for (const [h, lang] of [[cxEn, "en"], [cxEs, "es"]]) {
        assert.equal(tag(h, c.id), want[c.id] ? calc.variants[want[c.id]][lang] : undefined, `${c.id} ${lang} tag`);
        assert.equal(/Based on an older catalog|descripción más antigua/.test(card(h, c.id)), c.status === "older-description", `${c.id} older flag`);
        const rel = calc.groups[c.group].related;
        const link = card(h, c.id).match(/<p class="related"><a href="([^"]+)">([^<]*) <span aria-hidden="true">→<\/span><\/a><\/p>/);
        if (rel) assert.deepEqual([link && link[1], link && link[2]], [lang === "es" ? "/es/universidad/fisica/#find" : "/college/physics/#find", rel[lang]], `${c.id} ${lang} related`);
        else assert.ok(!link, `${c.id}: no related link`);
      }
    }
    assert.equal(tag(cxEn, "fiu-mac2281"), "Engineering version");
    assert.ok(cxEn.includes('<a class="unit" href="/resources/trigonometry-playground/" target="_blank" rel="noopener">'));
    assert.ok(cxEs.includes('<a class="unit" href="/es/recursos/laboratorio-de-trigonometria/" target="_blank" rel="noopener">'));
    assert.doesNotMatch(mainOf(cxEs), /href="\/(resources|college|book|exams)\//, "Spanish page links Spanish pages");
    const wa = (cxEn.match(/<a class="cta-wa" href="([^"]+)"[^>]*data-wa-course="fiu-mac2311">/) || [])[1];
    assert.equal(wa, "https://wa.me/17868329107?text=Hi%20Jose%2C%20I%27m%20taking%20MAC%202311%20at%20FIU%20and%20I%27d%20like%20help.");
    assert.ok(cxEn.includes('data-loc="college_calculus"') && cxEs.includes('data-loc="college_calculus"'));
  });
  await check("calculus: FAQPage matches the visible FAQ word for word (EN + ES), 8 questions", () => {
    for (const h of [cxEn, cxEs]) {
      const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "FAQPage");
      const shown = [...h.matchAll(/<details><summary[^>]*>([\s\S]*?)<\/summary><p[^>]*>([\s\S]*?)<\/p><\/details>/g)].map((m) => [visible(m[1]).trim(), visible(m[2]).trim()]);
      assert.equal(shown.length, 8);
      assert.deepEqual(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), shown);
    }
  });
  await check("calculus: one highlighter each (tracks note, worked answer, guarantee); no animation; external links in a new tab", () => {
    for (const h of [cxEn, cxEs]) {
      const m = mainOf(h);
      assert.equal((m.match(/<mark\b/g) || []).length, 1);
      assert.equal((m.match(/class="answer-hi"/g) || []).length, 1);
      assert.equal((m.match(/<div class="guarantee">/g) || []).length, 1);
      assert.doesNotMatch(m, /anim-|<animate|@keyframes/);
      for (const [a] of m.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) assert.match(a, /target="_blank" rel="noopener"/, a);
      for (const doi of ["10.1007/BF00305619", "10.1016/S0732-3123(97)90015-8", "10.1016/S0732-3123(97)90012-2", "10.1007/BF03217077", "10.1007/s10649-012-9401-2"])
        assert.ok(m.includes(`href="https://doi.org/${doi}" target="_blank" rel="noopener"`), doi);
      assert.match(m, /<tspan font-size="11" dy="-7">2<\/tspan>/, "real superscripts");
    }
    assert.ok(cxEn.includes(">dy/dt = −1.5 ft/s</text>") && cxEs.includes(">dy/dt = −1.5 pies/s</text>"));
  });
  await check("finder no-match message: the example is the page's own placeholder code (EN + ES)", () => {
    for (const [h, ex, ph] of [[cpEn, "e.g. 2048", "PHY 2048"], [cpEs, "por ejemplo, 2048", "PHY 2048"], [cxEn, "e.g. 2311", "MAC 2311"], [cxEs, "por ejemplo, 2311", "MAC 2311"]]) {
      assert.ok(h.includes(`placeholder="${ph}"`));
      const none = JSON.parse(`"${h.match(/"none":"((?:[^"\\]|\\.)*)"/)[1]}"`);
      assert.ok(none.includes(`(${ex})`) && !none.includes("{ex}"), none);
    }
  });
  await check("calculus: trap 3 cites the chain-rule paper with its question mark; 'Then Calculus I' boxes fit their content", () => {
    for (const h of [cxEn, cxEs]) {
      assert.ok(h.includes(">Constructing a schema: The case of the chain rule?</a>"));
      assert.equal((h.match(/<div class="dest dest-fit">/g) || []).length, 2);
      assert.match(h, /@media \(min-width:761px\)\{\.dest-fit\{align-self:center\}\}/);
    }
  });
  await check("/es/universidad/calculo/: no English UI strings left", () => {
    const v = visible(mainOf(cxEs).replace(/<span lang="en">[\s\S]*?<\/span><\/p>/g, "</p>")); // the citations stay in English
    for (const s of ["Find your", "Typical year", "Before this course", "Who takes it", "What it covers", "Credits", "Get help", "Source", "Pick your school",
      "Browse by school", "Two ways", "Precalculus in", "See your course", "Then Calculus", "Spotted a change", "Want help", "Where students", "Where it costs",
      "Worked below", "Same idea", "the way I teach", "Now the moment", "true at every", "chain rule", "plug in", "minus sign", "ft/s", "Free tools", "All resources",
      "Who you'll", "Rates", "See rates", "first session isn't", "Taking AP", "See the AP", "Questions", "Engineering version", "More conceptual", "two semesters",
      "Year 1", "Students who", "Engineering, science", "Book a free", "needs Calculus"])
      assert.ok(!v.includes(s), `English left: "${s}"`);
  });
  await check("calculus: content sections link the right language's pages", () => {
    for (const [h, l] of [[cxEn, "en"], [cxEs, "es"]]) {
      const T = l === "es"
        ? ["/es/recursos/laboratorio-de-trigonometria/", "/es/recursos/laboratorio-de-graficas-de-movimiento/", "/es/recursos/", "/es/#rates", "/es/examenes/", "/es/universidad/fisica/", "/es/reservar/"]
        : ["/resources/trigonometry-playground/", "/resources/motion-graphs-lab/", "/resources/", "/#rates", "/exams/", "/college/physics/", "/book/"];
      for (const t of T) assert.ok(mainOf(h).includes(`href="${t}"`), `${l}: ${t}`);
      assert.ok(mainOf(h).includes('<img class="portrait"'), "portrait");
    }
  });
  await check("links into the college pages: physics tracks sheet, hub, home 'What I teach', footer (legal page, 404)", async () => {
    assert.match(cpEn, /<p class="src-line cross-link"><span data-i18n="cpCalcQ">Need help with Calculus I or II too\?<\/span> <a href="\/college\/calculus\/"/);
    assert.match(cpEs, /¿También necesitas ayuda con Cálculo I o II\?<\/span> <a href="\/es\/universidad\/calculo\/"/);
    assert.ok(collegeHtml["/college/"].includes('<a class="btn btn-primary btn-sm" href="/college/calculus/" data-i18n="chMathLink">Find your calculus course'));
    assert.ok(collegeHtml["/es/universidad/"].includes('href="/es/universidad/calculo/" data-i18n="chMathLink">Encuentra tu curso de cálculo'));
    const home = { en: await (await get("/")).text(), es: await (await get("/es/")).text() };
    assert.ok(home.en.includes('<b data-i18n="u1"><a href="/college/calculus/">') && home.en.includes('<b data-i18n="u2"><a href="/college/calculus/">') && home.en.includes('<b data-i18n="u4"><a href="/college/physics/">') && home.en.includes('<a href="/college/" data-i18n="uAll">'));
    assert.ok(home.es.includes('<b data-i18n="u1"><a href="/es/universidad/calculo/">') && home.es.includes('<b data-i18n="u4"><a href="/es/universidad/fisica/">') && home.es.includes('<a href="/es/universidad/" data-i18n="uAll">Todos los cursos universitarios'));
    for (const [p, href, t] of [["/", "/college/", "College courses"], ["/privacy/", "/college/", "College courses"], ["/es/terminos/", "/es/universidad/", "Cursos universitarios"], ["/college/calculus/", "/college/", "College courses"]])
      assert.ok((await (await get(p)).text()).includes(`<a href="${href}" data-i18n="footCollege">${t}</a>`), `footer on ${p}`);
    assert.ok(collegeHtml["/college/"].includes('<a href="/college/" aria-current="page" data-i18n="footCollege">'), "hub footer link is the current page");
    const nf = await (await get("/nope")).text();
    assert.ok(nf.includes('<a href="/college/" data-i18n="footCollege">College courses</a> · <a href="/es/universidad/" lang="es">Cursos universitarios</a>'), "404 bilingual footer");
  });

  console.log("exam calendar (site-exams secret, filled by the server)");
  const fsx = require("node:fs");
  const examCal = require("../exam-calendar.js");
  const bundled = JSON.parse(fsx.readFileSync("data/exams/2026-27.json", "utf8"));
  const EXAMS = [
    { en: "/exams/", es: "/es/examenes/", title: ["Florida exam calendar 2026–27 | Jose Diaz Tutoring", "Calendario de exámenes de Florida 2026–27 | Jose Diaz Tutoring"],
      desc: ["Florida test dates for 2026–27: Algebra 1 and Geometry EOC, SAT, ACT, AP and college finals. Pick your student's grade to see what matters and when.",
        "Fechas de exámenes en Florida 2026–27: EOC de Álgebra 1 y Geometría, SAT, ACT, AP y finales universitarios. Elige el grado y mira qué importa."] },
    { en: "/exams/algebra-1-eoc/", es: "/es/examenes/eoc-algebra-1/", guide: true,
      title: ["Algebra 1 EOC: passing score, dates and how to prepare | Jose Diaz Tutoring", "EOC de Álgebra 1: nota para aprobar, fechas y cómo prepararse | Jose Diaz Tutoring"],
      desc: ["Florida Algebra 1 EOC: passing score 400, 2026–27 testing windows, other scores that meet the requirement, and free official practice.",
        "EOC de Álgebra 1 en Florida: se aprueba con 400, períodos 2026–27, otras notas que cumplen el requisito y práctica oficial gratis."] },
  ];
  app._setExamsToday(() => "2026-11-19");
  const examHtml = {};
  for (const page of EXAMS) {
    for (const [i, lang] of ["en", "es"].entries()) {
      const p = page[lang];
      const r = await get(p);
      const h = await r.text();
      examHtml[p] = h;
      Object.assign(all, { [p]: h });
      await check(`${p}: 200, cached 10 min, head, toggle, footer`, () => {
        assert.equal(r.status, 200);
        assert.equal(r.headers.get("cache-control"), p === "/exams/" ? "private, no-cache" : "private, max-age=600");
        assert.equal(r.headers.get("vary"), p === "/exams/" ? "Cookie" : null);
        assert.ok(h.includes("/* lang-switch:start"), "toggle script");
        assert.ok(r.headers.get("strict-transport-security"));
        assert.match(h, new RegExp(`<html lang="${lang}">`));
        assert.equal(decode(h.match(/<title>([^<]*)<\/title>/)[1]), page.title[i]);
        assert.equal(decode(h.match(/<meta name="description" content="([^"]*)"/)[1]), page.desc[i]);
        assert.ok(h.includes(`<link rel="canonical" href="https://josediaztutoring.com${p}">`));
        for (const [hl, u] of [["en", page.en], ["es", page.es], ["x-default", page.en]])
          assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://josediaztutoring.com${u}">`), hl);
        assert.ok(h.includes(`<meta property="og:url" content="https://josediaztutoring.com${p}">`));
        assert.ok(h.includes('<meta property="og:image" content="https://josediaztutoring.com/og-image.png">'));
        assert.ok(h.includes('<meta name="twitter:card" content="summary_large_image">'));
        assert.ok(h.slice(0, h.indexOf("<title>")).includes("'dataLayer','GTM-TG7DX6ZB')"), "GTM missing");
        assert.ok(h.includes(`<a href="${page.en}" hreflang="en"`) && h.includes(`<a href="${page.es}" hreflang="es"`), "EN/ES toggle");
        assert.match(h, /<a class="wa-float wa-link" id="wa-float"[^>]*aria-label="[^"]+"/);
        assert.ok(h.includes(lang === "es" ? "SAT, AP y PSAT/NMSQT son marcas registradas de College Board." : "SAT, AP and PSAT/NMSQT are trademarks registered by College Board."), "trademark line");
        assert.ok(h.includes(lang === "es" ? "Servicio independiente de tutorías." : "Independent tutoring service."), "independence line");
        assert.ok(!/\{\{x:[\w.-]+\}\}/.test(h), "unfilled token");
        assert.ok(!h.includes("data-price") && !/\$(65|90|110|40|429|899|1,099)\b/.test(visible(h)), "a price on an exam page");
        if (page.guide) assert.match(h, /<body data-exam="alg1">/);
      });
      await check(`${p}: JSON-LD (BreadcrumbList${page.guide ? ", FAQPage word for word" : ""}, no Event)`, () => {
        const blocks = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
        assert.deepEqual(blocks.map((b) => b["@type"]), page.guide ? ["BreadcrumbList", "FAQPage"] : ["BreadcrumbList"]);
        assert.ok(!/"Event"/.test(JSON.stringify(blocks)));
        const crumbs = blocks[0].itemListElement;
        assert.equal(crumbs[crumbs.length - 1].item, `https://josediaztutoring.com${p}`);
        assert.equal(crumbs[0].item, `https://josediaztutoring.com${lang === "es" ? "/es/" : "/"}`);
        const text = visible(h);
        for (const c of crumbs) assert.ok(text.includes(c.name), c.name);
        if (page.guide) {
          const faq = blocks[1].mainEntity;
          assert.equal(faq.length, 4);
          assert.equal(blocks[1].inLanguage, lang);
          for (const q of faq) {
            assert.ok(text.includes(q.name), q.name);
            assert.ok(text.includes(q.acceptedAnswer.text), q.acceptedAnswer.text);
          }
          assert.ok(faq[0].acceptedAnswer.text.includes(lang === "es" ? "420 en SAT Math" : "SAT Math 420"));
        }
      });
      await check(`${p}: data inlined (</ escaped) and server-rendered content`, () => {
        const m = h.match(/<script id="exam-data" type="application\/json">([\s\S]*?)<\/script>/);
        assert.ok(m, "no #exam-data");
        assert.ok(!m[1].includes("</"), "</ not escaped");
        assert.deepEqual(JSON.parse(m[1]), bundled);
        const t = visible(h);
        const [ckY, ckM, ckD] = bundled.checked.split("-").map(Number); // the data's "checked" date
        const ckText = `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][ckM - 1]} ${ckD}, ${ckY}`;
        if (lang === "en") assert.ok(t.includes(`Dates checked ${ckText}`) || t.includes(`Sources, checked ${ckText}`), "checked date");
        else assert.ok(t.includes(`${+bundled.checked.slice(8)} de ${["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][+bundled.checked.slice(5, 7) - 1]} de ${bundled.checked.slice(0, 4)}`), "checked date");
        if (!page.guide) {
          // every date of the year, grouped by month, with type and source link
          const ledger = h.slice(h.indexOf('id="ledger"'), h.indexOf("</section>", h.indexOf('id="ledger"')));
          assert.equal((ledger.match(/<li class="row/g) || []).length, bundled.events.length);
          assert.equal((ledger.match(/class="ibtn" href="https:/g) || []).length, bundled.events.length);
          assert.ok(visible(ledger).includes(lang === "es" ? "Diciembre de 2026" : "December 2026"));
          const panel = h.slice(h.indexOf('id="audPanel"'), h.indexOf('id="graph"'));
          assert.equal((panel.match(/<li class="aud-item">/g) || []).length, bundled.exams.length);
          assert.equal((panel.match(/>(Read the guide|Ver la guía)</g) || []).length, bundled.exams.filter((e) => e.pageLive).length, "guide link only for pageLive exams");
          assert.ok(panel.includes(lang === "es" ? 'href="/es/examenes/eoc-algebra-1/"' : 'href="/exams/algebra-1-eoc/"'));
          assert.ok(!/coming soon|pronto/i.test(visible(panel)));
          assert.match(h, /<svg id="yearsvg"[^>]*><title id="yeartitle">2026–27<\/title><\/svg>/);
          assert.ok(h.includes("<noscript><style>#graph,"), "graph hidden without JS");
        } else {
          assert.ok(t.includes(lang === "es" ? "Próxima oportunidad: invierno, del 30 de noviembre al 18 de diciembre." : "Next chance: winter window, Nov 30 – Dec 18."), "next window");
          assert.ok(t.includes(lang === "es" ? "Próximo período: Invierno, 30 nov – 18 dic" : "Next window: Winter, Nov 30 – Dec 18"), "status line");
          assert.equal((h.match(/<li( class="(past|now)")?><div class="w-name">/g) || []).length, 4, "four windows");
          assert.equal((h.match(/<div class="brk">/g) || []).length, JSON.parse(fsx.readFileSync("data/exams/guides/alg1.json", "utf8")).breaks.items.length, "field notes"); // the guide text moved to data/exams/guides/
          assert.equal((h.match(/<i class="on"><\/i>/g) || []).length, 38, "waffle");
          assert.ok(h.includes('href="https://flfast.org/families.html"'), "resource link");
          assert.match(h, /<ul id="srcList"><li><a href="https:/);
          assert.match(h, /<svg aria-label="[^"]+400\.?" class="ruler" id="heroRuler" role="img" viewBox="0 0 640 150"><g /);
          assert.match(h, /<a class="btn btn-ghost" href="https:\/\/claude\.ai\/new" id="claudeBtn" rel="noopener" target="_blank">/);
        }
      });
    }
  }
  // the hub's full date list, one line per row: "Dec 5 Sat | SAT | Test day SAT"
  const rowLines = (h) => [...h.slice(h.indexOf('id="ledger"')).matchAll(/<li class="row[^"]*">([\s\S]*?)<\/li>/g)].map((m) => {
    const g = (re) => decode(((m[1].match(re) || [])[1] || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    return `${g(/<span class="mon">(.*?)<\/span>/)} ${g(/<span class="day">(.*?)<\/span>/)} ${g(/<span class="dow">(.*?)<\/span>/)} | ${g(/<p class="title">(.*?)<\/p>/)} | ${g(/<p class="meta">(.*?)<\/p>/)}`;
  });
  await check("exam pages: date notice in every slot, page language, server-rendered; contact links from CONFIG", () => {
    const N = bundled.notice;
    const slots = (h) => Object.fromEntries([...h.matchAll(/<span data-notice="(\w+)">([^<]*)<\/span>/g)].map((m) => [m[1], decode(m[2])]));
    for (const page of EXAMS) for (const lang of ["en", "es"]) {
      const h = examHtml[page[lang]], got = slots(h);
      const want = page.guide ? ["short", "claude", "checker", "title", "body", "report"] : ["short", "title", "body", "report"];
      assert.deepEqual(Object.keys(got).sort(), [...want].sort(), page[lang]);
      for (const k of want) assert.equal(got[k], N[k][lang], `${page[lang]} ${k}`);
      assert.match(h, /<p class="notice-short"><svg aria-hidden="true"/);
      assert.match(h, /<aside class="sheet notice[^"]*" aria-labelledby="notice-h-(hub|exam)">/);
      const report = h.match(/<p class="notice-report">([\s\S]*?)<\/p>/)[1];
      assert.ok(report.includes('href="https://wa.me/17868329107"') && report.includes('href="mailto:jose@josediaztutoring.com"'), report);
      assert.ok(report.includes(lang === "es" ? ">Correo</a>" : ">Email</a>"));
      assert.ok(!/class="[^"]*\bhl\b/.test(h.slice(h.indexOf("<main"), h.indexOf("<script id=\"exam-data\""))), "no highlighter in the server-rendered page");
    }
    // a data file without "notice" -> the fallback text
    const D = examCal.parse(JSON.stringify({ ...bundled, notice: undefined }));
    const f = examCal.fill(fsx.readFileSync("www/es/examenes.html", "utf8"), D, "2026-11-19");
    assert.ok(f.includes(examCal.NOTICE_FALLBACK.short.es) && f.includes("Una nota sobre estas fechas"));
  });
  await check("exam pages: spot-check dates against the JSON", () => {
    const rows = rowLines(examHtml["/exams/"]), rowsEs = rowLines(examHtml["/es/examenes/"]);
    for (const s of ["Dec 5 Sat | SAT | Test day SAT", "Dec 12 Sat | ACT | Test day ACT", "Nov 30 Mon | Algebra 1 and Geometry EOC, winter window | Testing window Nov 30 – Dec 18",
      "May 10 Mon | AP Calculus AB and BC, 8 a.m. | Test day AP Calculus and Precalculus"]) assert.ok(rows.includes(s), `${s}\n${rows.join("\n")}`);
    assert.ok(rowsEs.some((r) => r.startsWith("Dic 5 Sáb | SAT |")), rowsEs.join("\n"));
    const guide = visible(examHtml["/exams/algebra-1-eoc/"]);
    assert.ok(guide.includes("Nov 30 – Dec 18, 2026"));
  });
  await check("/exams/data.json: the live data, JSON, cached 10 min, noindex", async () => {
    const r = await get("/exams/data.json");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type"), /^application\/json/);
    assert.equal(r.headers.get("cache-control"), "public, max-age=600");
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(await r.json(), bundled);
  });
  for (const p of ["/exams", "/exams.html", "/exams/index.html", "/exams/algebra-1-eoc", "/exams/algebra-1-eoc.html", "/es/examenes", "/es/examenes/eoc-algebra-1", "/es/examenes/index.html"]) {
    const to = p.replace(/(\.html|\/index\.html)$/, "") + "/";
    await check(`${p} -> 301 ${to}`, async () => {
      const r = await get(p);
      assert.equal(r.status, 301);
      assert.equal(r.headers.get("location"), to);
    });
  }
  // guides built from data/exams/guides/*.json other than Algebra 1: served, but noindex and out of the sitemap until
  // their exam has "pageLive": true in the data (no deploy needed to go live)
  const NEW_GUIDES = JSON.parse(fsx.readFileSync("www/exam-pages.json", "utf8")).filter((g) => g.exam && g.exam !== "alg1");
  assert.deepEqual(NEW_GUIDES.map((g) => g.exam).sort(), ["act", "geo", "sat"]);
  app._setExamsToday(() => "2026-12-02");
  for (const g of NEW_GUIDES) {
    const G = JSON.parse(fsx.readFileSync(`data/exams/guides/${g.exam}.json`, "utf8"));
    const live = bundled.exams.find((e) => e.id === g.exam).pageLive;
    for (const lang of ["en", "es"]) {
      const p = g[lang];
      await check(`${p}: guide page (${g.exam}), ${live ? "indexable" : "noindex until pageLive"}, one H1, FAQPage word for word`, async () => {
        const r = await get(p);
        const h = await r.text();
        all[p] = h;
        assert.equal(r.status, 200);
        assert.equal(r.headers.get("cache-control"), "private, max-age=600");
        assert.equal(r.headers.get("x-robots-tag"), live ? null : "noindex");
        assert.equal(h.includes('<meta name="robots" content="noindex">'), !live);
        assert.match(h, new RegExp(`<html lang="${lang}">`));
        assert.match(h, new RegExp(`<body data-exam="${g.exam}">`));
        assert.ok(!/\{\{[gx]:[\w.-]+\}\}/.test(h), "unfilled token");
        assert.equal((h.match(/<h1\b/g) || []).length, 1);
        assert.ok(G.head.title[lang].includes("{{") || decode(h.match(/<title>([^<]*)<\/title>/)[1]) === G.head.title[lang], "title");
        for (const [hl, u] of [["en", g.en], ["es", g.es], ["x-default", g.en]])
          assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://josediaztutoring.com${u}">`), hl);
        const blocks = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
        assert.deepEqual(blocks.map((b) => b["@type"]), ["BreadcrumbList", "FAQPage"]);
        assert.equal(blocks[0].itemListElement.at(-1).item, `https://josediaztutoring.com${p}`);
        const faq = blocks[1].mainEntity, text = visible(h);
        assert.equal(faq.length, G.faq.items[lang].length);
        assert.equal((h.match(/<details><summary>/g) || []).length, faq.length);
        for (const q of faq) assert.ok(text.includes(q.name) && text.includes(q.acceptedAnswer.text), q.name);
        assert.ok(h.includes('<script id="guide-config" type="application/json">'), "guide config");
      });
    }
    for (const p of [g.en.slice(0, -1), g.es.slice(0, -1)]) {
      await check(`${p} -> 301 ${p}/`, async () => {
        const r = await get(p);
        assert.equal(r.status, 301);
        assert.equal(r.headers.get("location"), `${p}/`);
      });
    }
  }
  await check("hub: no guide link for guides that aren't live; sitemap leaves them out", async () => {
    const xml = await (await get("/sitemap.xml")).text();
    for (const g of NEW_GUIDES) {
      const live = bundled.exams.find((e) => e.id === g.exam).pageLive;
      for (const lang of ["en", "es"]) {
        assert.equal(examHtml[lang === "es" ? "/es/examenes/" : "/exams/"].includes(`href="${g[lang]}"`), live, g[lang]);
        assert.equal(xml.includes(`<loc>https://josediaztutoring.com${g[lang]}</loc>`), live, g[lang]);
      }
    }
  });
  app._setExamsToday(() => "2026-11-19");
  for (const p of ["/exams/foo", "/exams/algebra-1-eoc/foo", "/exams/geometry-eoc/foo", "/exams/algebra-2-eoc/", "/es/examenes/foo", "/examenes/", "/es/exams/"]) {
    await check(`${p} -> 404 html, noindex`, async () => {
      const r = await get(p);
      assert.equal(r.status, 404);
      assert.equal(r.headers.get("x-robots-tag"), "noindex");
      assert.match(await r.text(), /This page doesn't exist/);
    });
  }
  await check("every page with the main footer links to the exam calendar", async () => {
    for (const [p, h] of Object.entries(all)) {
      const foot = h.slice(h.indexOf('<footer class="site-foot">'));
      assert.ok(foot.includes(p.startsWith("/es/") ? '<a href="/es/examenes/"' : '<a href="/exams/"'), p);
    }
    const h404 = await (await get("/nope")).text();
    assert.ok(h404.includes('<a href="/exams/"') && h404.includes('<a href="/es/examenes/" lang="es">'));
  });
  await check("home: subject links to the exam pages, and no Algebra 2 EOC", () => {
    assert.ok(pages.en.includes('incl. <a href="/exams/algebra-1-eoc/">Florida EOC</a> prep (Algebra 1)'));
    assert.ok(pages.es.includes('<a href="/es/examenes/eoc-algebra-1/">EOC de Florida</a> (Álgebra 1)'));
    for (const q of ["g10", "g11", "college"]) {
      assert.ok(pages.en.includes(`href="/exams/?for=${q}"`), q);
      assert.ok(pages.es.includes(`href="/es/examenes/?for=${q}"`), q);
    }
  });
  await check("a changed site-exams secret shows up without a rebuild; invalid or missing -> bundled data", async () => {
    const changed = JSON.parse(JSON.stringify(bundled));
    const sat = changed.events.find((e) => e.id === "sat-dec");
    sat.start = "2026-12-06";
    changed.revision = bundled.revision + 1;
    const quiet = console.warn, loud = console.log, warnings = [];
    console.warn = (...a) => warnings.push(a.join(" "));
    console.log = () => {};
    try {
      app._setExamsSource(async () => JSON.stringify(changed));
      const rows = rowLines(await (await get("/exams/")).text());
      assert.ok(rows.includes("Dec 6 Sun | SAT | Test day SAT") && !rows.includes("Dec 5 Sat | SAT | Test day SAT"), "new date not shown");
      assert.equal((await (await get("/exams/data.json")).json()).revision, bundled.revision + 1);
      // cached: the secret is read once, then not again within 10 minutes
      let reads = 0;
      app._setExamsSource(async () => { reads++; return JSON.stringify(changed); });
      await get("/exams/"); await get("/es/examenes/"); await get("/exams/data.json");
      assert.equal(reads, 1, "secret read more than once within the cache window");
      const broken = JSON.parse(JSON.stringify(changed));
      broken.events[0].exam = "nope";
      for (const [what, src] of [["invalid JSON", async () => "{nope"], ["bad data", async () => JSON.stringify(broken)], ["missing", async () => ""], ["unreadable", async () => { throw new Error("HTTP 403"); }]]) {
        app._setExamsSource(src);
        const rows = rowLines(await (await get("/exams/")).text());
        assert.ok(rows.includes("Dec 5 Sat | SAT | Test day SAT"), `${what}: bundled data not served`);
        assert.equal((await (await get("/exams/data.json")).json()).revision, bundled.revision, what);
      }
      assert.ok(warnings.some((w) => /invalid/.test(w)) && warnings.some((w) => /not set/.test(w)) && warnings.some((w) => /couldn't read/.test(w)), "no warning logged");
    } finally {
      console.warn = quiet;
      console.log = loud;
      app._setExamsSource(async () => "");
    }
  });
  await check("exam data: fill works for every day of the school year (EN + ES)", () => {
    const tpl = JSON.parse(fsx.readFileSync("www/exam-pages.json", "utf8")).flatMap((g) => [g.files.en, g.files.es]).map((f) => fsx.readFileSync(f, "utf8"));
    assert.equal(tpl.length, 10);
    const D = examCal.parse(JSON.stringify(bundled));
    for (let d = new Date(Date.UTC(2026, 6, 1)); d <= new Date(Date.UTC(2027, 8, 30)); d.setUTCDate(d.getUTCDate() + 1)) {
      const day = d.toISOString().slice(0, 10);
      for (const t of tpl) assert.ok(!/\{\{x:[\w.-]+\}\}/.test(examCal.fill(t, D, day)), day);
    }
    const end = visible(examCal.fill(tpl[2], D, "2027-08-02"));
    assert.ok(end.includes("2027-28 windows coming soon") && end.includes("Next chance: the 2027-28 schedule."), "end-of-year text");
  });
  app._setExamsToday(null);

  await check("every internal link and #anchor resolves", async () => {
    const seen = new Map();
    const ids = (h) => new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [from, h] of Object.entries(all)) {
      for (const [, href] of h.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) { // not inside scripts
        if (/^(https?:|mailto:|tel:)/.test(href) || href === "#") continue;
        // a tool's page (/resources/<slug>/) exists only once it's published; the test store has none
        if (/^\/(resources|es\/recursos)\/[^/#?]+\//.test(href)) continue;
        const [p, hash] = href.split("#");
        const target = p || from;
        if (!seen.has(target)) {
          let r;
          try { r = await get(target); } catch (e) { throw new Error(`${from}: ${href}: ${e.cause?.code || e.message}`); }
          seen.set(target, r.status === 200 ? await r.text() : r.status);
        }
        const t = seen.get(target);
        assert.equal(typeof t, "string", `${from}: ${href} -> ${t}`);
        if (hash) assert.ok(ids(t).has(hash), `${from}: ${href} -> no #${hash}`);
      }
    }
  });
  console.log("ads landing page (/tutor/, /es/tutor/)");
  {
    const adsLib = require("../ads.js");
    const adsFile = require("node:fs").readFileSync(require("node:path").join(__dirname, "../data/ads/ads-config.json"), "utf8");
    const cfg = adsLib.parse(adsFile);
    // the bundled config, on a clock pinned inside the offer (tests don't depend on today's date)
    app._setAdsSource(async () => "");
    app._setAdsNow(() => Date.parse("2026-12-10T12:00:00-05:00"));
    const TU = { en: "/tutor/", es: "/es/tutor/" };
    const tu = {};
    for (const [lang, p] of Object.entries(TU)) {
      await check(`${p}: 200, lang, noindex (meta + header), private no-cache, one H1, canonical, OG, no hreflang/JSON-LD`, async () => {
        const r = await get(p);
        assert.equal(r.status, 200);
        assert.equal(r.headers.get("x-robots-tag"), "noindex");
        assert.equal(r.headers.get("cache-control"), "private, no-cache");
        const h = (tu[lang] = await r.text());
        assert.match(h, new RegExp(`<html lang="${lang}"`));
        assert.match(h, /<meta name="robots" content="noindex[^"]*">/);
        assert.equal((h.match(/<h1\b/g) || []).length, 1);
        assert.ok(h.includes(`<link rel="canonical" href="https://josediaztutoring.com${p}">`), "canonical without the query");
        assert.match(h, /<meta property="og:image" content="https:\/\/josediaztutoring\.com\/og-image\.png">/);
        assert.doesNotMatch(h, /hreflang="(en|es|x-default)" href=|application\/ld\+json|FAQPage/);
        const h1 = cfg.topics.calculus[lang].h1;
        assert.ok(h.includes(`<title>${h1} | Jose Diaz Tutoring</title>`), "title = h1 + suffix");
        assert.doesNotMatch(h.replace(/<!--[\s\S]*?-->/g, ""), /\{\{ad:|<!--ad:|__PHOTO_/);
        assert.doesNotMatch(h.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)[\s\S]*?<\/\1>/g, ""), /-->/, "no comment text leaks onto the page");
      });
    }
    await check("/tutor/: sections hero, why, example, rates, about, book in that order, same ids in both languages", () => {
      for (const h of Object.values(tu)) assert.deepEqual([...h.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]), ["hero", "why", "example", "rates", "about", "book"]);
    });
    await check("/tutor/: every topic renders in both languages; unknown topic -> calculus", async () => {
      for (const [lang, p] of Object.entries(TU)) {
        for (const t of adsLib.TOPICS) assert.ok((await (await get(`${p}?topic=${t}`)).text()).includes(cfg.topics[t][lang].h1.replace(/&/g, "&amp;")), `${p}?topic=${t}`);
        const noQ = (h) => h.replace(/href="\/(es\/)?tutor\/[^"]*"/g, "");
        assert.equal(noQ(await (await get(`${p}?topic=bogus`)).text()), noQ(tu[lang]));
        assert.equal(noQ(await (await get(`${p}?topic=CALCULUS`)).text()), noQ(tu[lang]));
      }
    });
    await check("/tutor/: offer on -> promo prices with 'Regular price ... now' / 'Precio normal ... ahora'", async () => {
      const want = { calculus: ["$90", "$76", "$899", "$854", "$71"], physics: ["$90", "$76", "$899", "$854", "$71"], engineering: ["$110", "$93", "$1,099", "$1,044", "$87"], highschool: ["$65", "$55", "$429", "$396"] };
      for (const [lang, p] of Object.entries(TU))
        for (const [t, prices] of Object.entries(want)) {
          const h = await (await get(`${p}?topic=${t}`)).text(), v = visible(h);
          for (const x of prices) assert.ok(v.includes(x), `${p}?topic=${t}: ${x}`);
          assert.ok(h.includes(`<s class="was"><span class="sr-only">${lang === "en" ? "Regular price" : "Precio normal"} </span>${prices[0]}</s> <span class="sr-only">${lang === "en" ? "now" : "ahora"} </span>${prices[1]}`), `${p}?topic=${t}: single price markup`);
          assert.equal((h.match(/<mark\b/g) || []).length, 2, "two highlighters: the worked answer and the guarantee");
        }
    });
    await check("/tutor/: after ends_at (2027-02-01 00:00:01 ET) the offer is gone, regular prices only", async () => {
      app._setAdsNow(() => Date.parse("2027-02-01T00:00:01-05:00"));
      try {
        for (const [lang, p] of Object.entries(TU)) {
          const h = await (await get(`${p}?topic=engineering`)).text(), v = visible(h);
          assert.doesNotMatch(h, /class="was"|\$93|\$1,044|\$87\b/);
          assert.doesNotMatch(v, lang === "en" ? /15%|first 4 sessions|new student offer/i : /15 ?%|primeras 4 sesiones/i);
          assert.ok(v.includes("$110") && v.includes("$1,099"));
        }
      } finally { app._setAdsNow(() => Date.parse("2026-12-10T12:00:00-05:00")); }
    });
    await check("/tutor/: expected_prices mismatch -> no offer, one error line", async () => {
      const bad = JSON.parse(adsFile);
      bad.revision = 999;
      bad.promo.expected_prices.college_single.promo = 77;
      app._setAdsSource(async () => JSON.stringify(bad));
      const logged = [], orig = console.error;
      console.error = (...a) => logged.push(a.join(" "));
      try {
        for (let i = 0; i < 3; i++) for (const p of Object.values(TU)) assert.doesNotMatch(await (await get(`${p}?topic=calculus`)).text(), /class="was"/);
      } finally { console.error = orig; app._setAdsSource(async () => ""); }
      assert.equal(logged.length, 1, logged.join("\n"));
      assert.match(logged[0], /college_single/);
    });
    for (const [from, to] of [["/tutor", "/tutor/"], ["/tutor/index.html", "/tutor/"], ["/tutor.html", "/tutor/"], ["/es/tutor", "/es/tutor/"], ["/es/tutor/index.html", "/es/tutor/"], ["/TUTOR/", "/tutor/"], ["/Tutor", "/tutor/"], ["/ES/Tutor/", "/es/tutor/"],
      ["/tutor?topic=physics&gclid=X1&utm_source=google", "/tutor/?topic=physics&gclid=X1&utm_source=google"], ["/Es/Tutor?topic=highschool&gclid=X1", "/es/tutor/?topic=highschool&gclid=X1"]]) {
      await check(`${from} -> 301 ${to} (one hop, query kept)`, async () => {
        const r = await get(from);
        assert.equal(r.status, 301);
        assert.equal(r.headers.get("location"), to);
        assert.equal((await get(to)).status, 200);
      });
    }
    await check("/tutor/: EN/ES switch keeps topic, utm_* and gclid; no cookie redirect", async () => {
      const q = "topic=physics&utm_source=google&utm_campaign=c1&gclid=TEST123";
      const en = await (await get(`/tutor/?${q}`)).text();
      assert.ok(en.includes(`href="/es/tutor/?${q.replace(/&/g, "&amp;")}"`), "ES link");
      assert.ok(en.includes(`href="/tutor/?${q.replace(/&/g, "&amp;")}"`), "EN link");
      const r = await get(`/tutor/?${q}`, { headers: { Cookie: "lang=es" } });
      assert.equal(r.status, 200, "lang=es cookie doesn't redirect the ad page");
    });
    await check("/tutor/: WhatsApp links tagged ad_hero, ad_book_card, ad_sticky_bar; Cal.com embed as on /book/", () => {
      for (const h of Object.values(tu)) {
        for (const loc of ["ad_hero", "ad_book_card", "ad_sticky_bar"]) assert.match(h, new RegExp(`<a class="[^"]*wa-link[^"]*" href="https://wa\\.me/[^"]+"[^>]*data-loc="${loc}"`), loc);
        assert.ok(h.includes('id="cal-inline"') && h.includes("generate_lead") && h.includes("bookingSuccessfulV2"));
      }
      assert.match(tu.en, /josediaztutoring\/20min"/);
      assert.match(tu.es, /josediaztutoring\/20min-es"/);
    });
    // headline variants (?v=)
    const hero = (h) => ({
      h1: decode((h.match(/<h1 id="h1">([^<]*)<\/h1>/) || [])[1] || ""),
      title: decode((h.match(/<title>([^<]*)<\/title>/) || [])[1] || ""),
      eyebrow: decode((h.match(/<p class="eyebrow">([^<]*)<\/p>/) || [])[1] || ""),
      stat: decode((h.match(/<div class="stat"><span class="n">([^<]*)<\/span>/) || [])[1] || ""),
      marker: /<div class="stat">[^\n]*<small\b/.test(h),
      src: decode(((h.match(/<p class="src" id="stat-src">([\s\S]*?)<\/p>/) || [])[1] || "").replace(/<[^>]*>/g, "")).trim(), // keeps the no-break spaces
    });
    const NB = " ";
    await check("/tutor/: default headlines (no v): calculus and physics plain H1, codes in the eyebrow, topic stats", async () => {
      const want = [
        ["/tutor/?topic=calculus", "Calculus tutor for college students", `Calculus I & II · MAC${NB}2311 · MAC${NB}2312`, "40%"],
        ["/es/tutor/?topic=calculus", "Tutor de cálculo para estudiantes universitarios", `Cálculo I y II · MAC${NB}2311 · MAC${NB}2312`, "40 %"],
        ["/tutor/?topic=physics", "Physics tutor for college students", "Physics I & II · calculus- or algebra-based", "43%"],
        ["/es/tutor/?topic=physics", "Tutor de física para estudiantes universitarios", "Física I y II · con cálculo o con álgebra", "43 %"],
      ];
      for (const [u, h1, eyebrow, stat] of want) {
        const x = hero(await (await get(u)).text());
        assert.deepEqual([x.h1, x.title, x.eyebrow, x.stat, x.marker], [h1, `${h1} | Jose Diaz Tutoring`, eyebrow, stat, true], u);
      }
    });
    await check("/tutor/: every variant in the config, EN and ES: H1, title, eyebrow, stat", async () => {
      let n = 0;
      for (const t of adsLib.TOPICS) for (const [id, v] of Object.entries(cfg.topics[t].variants || {})) for (const [lang, p] of Object.entries(TU)) {
        const def = hero(await (await get(`${p}?topic=${t}`)).text());
        const x = hero(await (await get(`${p}?topic=${t}&v=${id}`)).text());
        const where = `${p}?topic=${t}&v=${id}`;
        assert.equal(x.h1, v[lang].h1, where);
        assert.equal(x.title, `${v[lang].h1} | Jose Diaz Tutoring`, where);
        assert.equal(x.eyebrow, v[lang].eyebrow || cfg.topics[t][lang].eyebrow, where);
        if (v.stat) {
          const val = typeof v.stat.value === "number" ? `${v.stat.value}${lang === "es" ? " %" : "%"}` : v.stat.value;
          assert.equal(x.stat, val, where);
          assert.equal(x.marker, !!v.stat.source, `${where}: footnote marker`);
          assert.equal(x.src, v.stat.source ? `¹ ${v.stat.source[lang]}` : "", `${where}: footer source`);
        } else assert.deepEqual([x.stat, x.marker, x.src], [def.stat, def.marker, def.src], `${where}: the topic's stat`);
        n++;
      }
      assert.equal(n, 30);
    });
    await check("/tutor/: v=bogus -> default; v=CALC2 -> calc2; a variant of another topic -> that topic's default", async () => {
      const g = async (u) => hero(await (await get(u)).text());
      assert.deepEqual(await g("/tutor/?topic=calculus&v=bogus"), await g("/tutor/?topic=calculus"));
      assert.deepEqual(await g("/tutor/?topic=calculus&v=CALC2"), await g("/tutor/?topic=calculus&v=calc2"));
      assert.deepEqual(await g("/es/tutor/?topic=engineering&v=calc2"), await g("/es/tutor/?topic=engineering"));
      assert.deepEqual(await g("/tutor/?v=calc2"), await g("/tutor/?topic=calculus&v=calc2"), "no topic = calculus, variant still applies");
    });
    await check("/tutor/: the EN/ES switch keeps topic, v, gclid and utm_*", async () => {
      const q = "topic=calculus&v=calc2&gclid=X&utm_source=google";
      const en = await (await get(`/tutor/?${q}`)).text(), es = await (await get(`/es/tutor/?${q}`)).text();
      assert.ok(en.includes(`href="/es/tutor/?${q.replace(/&/g, "&amp;")}"`));
      assert.ok(es.includes(`href="/tutor/?${q.replace(/&/g, "&amp;")}"`));
      assert.equal(hero(es).h1, "Tutor de Cálculo II");
    });
    await check("/tutor/: variant text is escaped; a repeated key in the config is rejected", async () => {
      const bad = JSON.parse(adsFile);
      bad.revision = 998;
      bad.topics.calculus.variants.calc2.en.h1 = 'Calc <img src=x onerror="alert(1)"> & II';
      bad.topics.calculus.variants.calc2.stat.text.en = "<b>bold</b>";
      app._setAdsSource(async () => JSON.stringify(bad));
      try {
        const h = await (await get("/tutor/?topic=calculus&v=calc2")).text();
        assert.ok(h.includes("<h1 id=\"h1\">Calc &lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; II</h1>"));
        assert.ok(h.includes("<title>Calc &lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; II | Jose Diaz Tutoring</title>"));
        assert.ok(h.includes("&lt;b&gt;bold&lt;/b&gt;") && !h.includes("<b>bold</b>"));
      } finally { app._setAdsSource(async () => ""); }
      assert.throws(() => adsLib.parse(adsFile.replace('"calc1": {', '"calc2": {"en":{"h1":"x"},"es":{"h1":"y"}},\n        "calc1": {')), /duplicate key: topics\.calculus\.variants: "calc2" twice/);
    });
    await check("ads.js: variant rules (id, h1, eyebrow in both languages, stat, unknown keys)", () => {
      const bad = (f) => { const x = JSON.parse(adsFile); f(x.topics.calculus.variants); return adsLib.problems(x).join("\n"); };
      assert.equal(adsLib.problems(JSON.parse(adsFile)).length, 0);
      assert.match(bad((v) => (v.Calc_2 = v.calc2)), /variant id "Calc_2"/);
      assert.match(bad((v) => delete v.calc1.es.h1), /calc1\.es\.h1 is missing/);
      assert.match(bad((v) => (v.calc1.en.h1 = "x".repeat(71))), /71 characters/);
      assert.match(bad((v) => delete v.calc1.es.eyebrow), /eyebrow must be in both/);
      assert.match(bad((v) => (v.calc2.stat.value = 101)), /stat\.value must be/);
      assert.match(bad((v) => delete v.calc2.stat.text.es), /stat\.text\.es/);
      assert.match(bad((v) => delete v.calc2.stat.source.es), /stat\.source\.es/);
      assert.match(bad((v) => (v.calc1.en.h1s = "x")), /unknown key "h1s"/);
      assert.match(bad((v) => (v.calc1.stats = {})), /unknown key "stats"/);
    });
    await check("/tutor/: bios (no CUJAE in English, once in Spanish); no testimonials while the list is empty", () => {
      assert.doesNotMatch(tu.en, /CUJAE/);
      assert.equal((tu.es.match(/CUJAE/g) || []).length, 1);
      if (!(cfg.testimonials || []).length) for (const h of Object.values(tu)) assert.doesNotMatch(h, /class="quotes?"|<blockquote/);
    });
    await check("/tutor/ is not in the sitemaps, llms.txt or published-pages, not blocked in robots.txt, not linked from other pages", async () => {
      for (const p of ["/sitemap.xml", "/llms.txt", "/robots.txt"]) assert.doesNotMatch(await (await get(p)).text(), /\/tutor\b/, p);
      assert.doesNotMatch(require("node:fs").readFileSync(require("node:path").join(__dirname, "../www/sitemap.xml"), "utf8"), /\/tutor\//);
      assert.doesNotMatch(require("node:fs").readFileSync(require("node:path").join(__dirname, "../seo/published-pages.json"), "utf8"), /\/tutor\//);
      for (const [p, h] of Object.entries(all)) assert.doesNotMatch(h, /href="\/(es\/)?tutor\//, p);
    });
    app._setAdsNow(null);
  }

  await check("consent defaults come before GTM loads (home, /tutor/, a legal page, booking)", async () => {
    for (const p of ["/", "/es/", "/tutor/", "/privacy/", "/es/terminos/", "/book/"]) {
      const h = await (await get(p)).text();
      const a = h.indexOf("gtag('consent','default',{ad_personalization:'denied'})"), b = h.indexOf("gtag('consent','default',{ad_storage:'denied'"), g = h.indexOf("googletagmanager.com/gtm.js");
      assert.ok(a > 0 && b > a && g > b, `${p}: ${a} ${b} ${g}`);
      assert.match(h.slice(b, b + 300), /region:\[/);
    }
  });
  await check("privacy + terms: Google Ads disclosures and the new-student offers section, both languages", async () => {
    const pe = visible(await (await get("/privacy/")).text()), ps = visible(await (await get("/es/privacidad/")).text());
    assert.ok(pe.includes("Google Ads Measures which of my ads lead to booked calls"));
    assert.ok(pe.includes("I advertise on Google Search."));
    assert.doesNotMatch(pe, /never use it for ads/);
    assert.ok(ps.includes("Google Ads"));
    assert.ok(visible(await (await get("/terms/")).text()).includes("Offers for new students"));
    assert.ok(visible(await (await get("/es/terminos/")).text()).includes("Ofertas para estudiantes nuevos"));
  });

  await check("sitemap lists all 26 pages, sitemap namespace only (hreflang lives in each page's <head>)", async () => {
    const xml = await (await get("/sitemap.xml")).text();
    assert.equal((xml.match(/<loc>/g) || []).length, 26); // 20 + the Geometry, SAT and ACT guides (exam data revision 7)
    assert.doesNotMatch(xml, /xhtml|hreflang|changefreq|priority/);
    assert.deepEqual([...new Set(xml.match(/<\/?[a-z]+/g).map((t) => t.replace(/[<\/]/g, "")))].sort(), ["lastmod", "loc", "url", "urlset"]);
    assert.ok(xml.includes("<loc>https://josediaztutoring.com/es/terminos/</loc>"));
    for (const p of ["/exams/", "/es/examenes/", "/exams/algebra-1-eoc/", "/es/examenes/eoc-algebra-1/", "/book/", "/es/reservar/", "/college/", "/es/universidad/", "/college/physics/", "/es/universidad/fisica/", "/college/calculus/", "/es/universidad/calculo/"])
      assert.match(xml, new RegExp(`<loc>https://josediaztutoring.com${p}</loc>\\n    <lastmod>\\d{4}-\\d\\d-\\d\\d</lastmod>`), p);
  });
  await check("robots.txt disallows /api/ and keeps the sitemap", async () => {
    const t = await (await get("/robots.txt")).text();
    assert.match(t, /^Disallow: \/api\/$/m);
    assert.match(t, /^Sitemap: https:\/\/josediaztutoring\.com\/sitemap\.xml$/m);
  });

  srv.close();
  console.log(failures ? `\n${failures} failed` : "\nall passed");
  process.exit(failures ? 1 : 0);
});
