// Pre-renders the Turkish course for dailyturkish.app, so search engines read it without JavaScript.
//
//   node scripts/turkish/static.mjs <mirror folder>
//
// Run from the repo root by .github/workflows/sync-dailyturkish.yml, on the folder it is about to publish
// (turkish*.html, index.html = turkish.html, assets/...). Needs Playwright with Chromium.
// It serves that folder on localhost, opens each page in headless Chromium (outside requests blocked,
// window.TRK_STATIC_GUIDES = true so links point to the static guide pages), copies the rendered HTML
// into the page's own source, and writes:
//   guides/<unit>-grammar.html, guides/<unit>-culture.html   one page per guide and interlude
//                                                            (units not written yet: noindex)
//   turkishguide.html                                         the index, filled in
//   turkish.html, index.html                                  the hub, with the path filled in
//   words/index.html, words/1-100.html … words/901-1000.html  the 1,000 flashcard words as a list (the cards page
//                                                            shows them only through JavaScript); footers link to it
//   verbs/index.html, verbs/<verb>.html                       the 100 most common verbs, conjugated (static-verbs.mjs)
//   grammar-cheat-sheet.html                                  grammar on one page (static-cheatsheet.mjs)
//   tys-practice-test.html, conversations.html, about.html    what the course offers, readable without JavaScript, and
//   llms.txt                                                  an index of the site for AI assistants (static-pages.mjs, SEO-9)
//   404.html                                                  the page for addresses that don't exist (noindex)
//   assets/img/og/<page>.jpg                                  share images (1200×630): one per written guide and word-list
//                                                            page, daily-turkish.jpg for the rest; og:image on every page
//   + schema.org JSON-LD: WebSite, Organization, Course and MobileApplication on the hub, BreadcrumbList and LearningResource
//     on the guides and the generated pages, FAQPage on about.html
//   sitemap.xml                                               the hub, the index, cards, culture, privacy, every written guide,
//                                                            the word list, the verbs, the cheat sheet, the three pages above
// and changes every href="/turkish.html…" in the mirror to "/…" (index.html is the hub, so it keeps one address).
// SEO-9, on the hub of the mirror: no gregoiremaillard.com notice; Today's
// first cards (the first lesson, Conversations, TYS practice) in the HTML, where "Loading the course…" was; the path's
// repeated icons drawn once (<symbol> + <use>); levels folded in the HTML. On every page: no comments in the <style>
// blocks, no redirect script for gregoiremaillard.com (dt-move) and no string markers (data-i18n…, read by
// scripts/turkish/pages.mjs in the repo only, turkish/FR.md 4.4).
// The pages keep their scripts: in a browser they render again as usual (progress, speaker buttons, quiz).
// The French edition (FR-PUBLISH, turkish/FR.md 3), once i18n/fr.json's "_live" is true, the same way under fr/ (the workflow
// copies fr/turkish*.html, and fr/turkish.html as fr/index.html):
//   fr/guides/<unit>-grammar.html, -culture.html   one page per guide and interlude in French (a unit not in French yet:
//                                                  « Bientôt disponible », noindex); the switch « EN » opens the English one
//   fr/turkishguide.html, fr/turkish.html, fr/index.html   the French index and hub, filled in
//   assets/img/og/fr/<id>.jpg, assets/img/og/daily-turkish-fr.jpg   the French share images
//   + in sitemap.xml the French hub, index, privacy policy (and flashcards and Culture once they have French content) and
//     every guide written in French, with xhtml:link hreflang alternates (en, fr, x-default) on each page that exists in
//     both editions. While "_beta" is true the English pages carry nothing of the French edition (FR.md 3.5): the sitemap
//     is where the two meet, and every English file of the mirror is as it was. Once "_beta" is false, each English
//     static guide also gets its French twin in its switch, notice and hreflang links.
//   (The French word list, verbs, cheat sheet, TYS, conversations and About pages and llms.txt are FR-SEO's; the French
//   pages' footers don't link the English ones. The French words around the pages come from static-pages.mjs, FRENCH.)
// Exits 1 if any page fails to render, so the workflow publishes nothing rather than a broken mirror.

import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, extname, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { writeVerbPages } from "./static-verbs.mjs";
import { cheatSheetBody, CHEAT_CSS } from "./static-cheatsheet.mjs";
import { writeFeaturePages, llmsTxt, courseCta, PAGES_CSS, APP_URL, FRENCH, frenchHomeLd, frenchResourceLd } from "./static-pages.mjs";
const M = createRequire(import.meta.url)("../../assets/js/turkish-morph.js");   // the morphology engine, for the verb pages and the cheat sheet

const SITE = "https://dailyturkish.app";
const OUT = resolve(process.argv[2] || "");
if (!process.argv[2] || !existsSync(join(OUT, "turkishguide.html"))) {
  console.error("usage: node scripts/turkish/static.mjs <mirror folder containing turkishguide.html>");
  process.exit(2);
}

// The pages' string markers (data-i18n, data-i18n-html, data-i18n-attr) go first: scripts/turkish/pages.mjs reads them in
// the repo to write the French pages (turkish/FR.md 4.4), nothing reads them in a browser, and the templates below match
// the markup without them.
const UNMARK = / data-i18n(?:-html|-attr)?="[^"]*"/g;
for (const f of readdirSync(OUT, { recursive: true })) {
  if (!String(f).endsWith(".html")) continue;
  const src = readFileSync(join(OUT, f), "utf8"), out = src.replace(UNMARK, "");
  if (out !== src) writeFileSync(join(OUT, f), out);
}

// ── the French edition (FR-PUBLISH, FR.md 3): live once fr.json's "_live" is true; in beta while "_beta" is true too ──
const frPath = join(OUT, "assets/data/turkish/i18n/fr.json");
const frStrings = existsSync(frPath) ? JSON.parse(readFileSync(frPath, "utf8")) : {};
const FR_LIVE = frStrings._live === true, FR_PROMOTE = FR_LIVE && frStrings._beta !== true;
const FR = join(OUT, "fr");
if (FR_LIVE && !["turkish.html", "index.html", "turkishguide.html", "turkishcards.html", "turkishlesson.html", "turkishculture.html"].every((f) => existsSync(join(FR, f)))) {
  console.error("turkish-static: fr.json says the French edition is live, but fr/ isn't in the mirror (sync-dailyturkish.yml copies it)");
  process.exit(2);
}
const tf = (k, vars = {}) => {
  if (typeof frStrings[k] !== "string") throw new Error(`fr.json has no string “${k}”`);
  return frStrings[k].replace(/\{(\w+)\}/g, (m, v) => (v in vars ? vars[v] : m));
};
const indexFr = FR_LIVE ? JSON.parse(readFileSync(join(OUT, "assets/data/turkish/fr/index.json"), "utf8")) : null;
const unitsFr = FR_LIVE ? indexFr.levels.flatMap((lv) => lv.units) : [];
const frReady = new Set(unitsFr.filter((u) => u.status === "ready").map((u) => u.id));
const pair = (en, fr) => [["en", en], ["fr", fr], ["x-default", en]];   // hreflang alternates of a page in both editions
// The edition's links on a page (the header's switch, and the French-browser notice once out of beta; pages.mjs marks them
// data-trk-ed="en|fr"), and a static guide's hreflang links: the template's (the index's, data-trk-ed) out, the guide's own
// in, only when it is written in both editions (FR.md 3.2: an alternate that says « Bientôt disponible » is dropped).
const edLinks = (src, href) => src.replace(/(<a\b[^>]*?\bhref=")[^"]*("[^>]*\bdata-trk-ed="(?:en|fr)")/g, (m, a, b) => a + href + b);
const ALT_LINK = /\n[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*" data-trk-ed>/g;
function guideAlternates(src, id, both, what) {
  src = src.replace(ALT_LINK, "");
  if (!both) return src;
  const re = /(\n([ \t]*)<link rel="canonical" href="[^"]*">)/;
  if ((src.match(new RegExp(re.source, "g")) || []).length !== 1) throw new Error(`template: expected one canonical in ${what}`);
  return src.replace(re, (m, line, ind) => line + pair(`${SITE}/guides/${id}.html`, `${SITE}/fr/guides/${id}.html`)
    .map(([l, h]) => `\n${ind}<link rel="alternate" hreflang="${l}" href="${h}" data-trk-ed>`).join(""));
}

// ── a static server for the mirror folder ──
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = join(OUT, p);
  if (!f.startsWith(OUT) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" });
  res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const BASE = "http://127.0.0.1:" + server.address().port;

// ── helpers ──
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Replace exactly one occurrence, or stop: a changed page template must not publish half-filled pages.
function swap(src, re, by, what) {
  const n = (src.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) || []).length;
  if (n !== 1) throw new Error(`template: expected one ${what}, found ${n}`);
  return src.replace(re, () => by);
}
function setHead(src, m) {
  src = swap(src, /<title>[^<]*<\/title>/, `<title>${text(m.title)}</title>`, "<title>");
  src = swap(src, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${attr(m.description)}">` +
    (m.noindex ? `\n    <meta name="robots" content="noindex">` : ""), "meta description");
  src = swap(src, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${attr(m.ogTitle)}">`, "og:title");
  src = swap(src, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${attr(m.ogDescription)}">`, "og:description");
  src = swap(src, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${attr(m.canonical)}">`, "canonical");
  src = swap(src, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${attr(m.canonical)}">`, "og:url");
  return src;
}
// SEO-9: an <svg> that comes back 3 times or more (the path's locks, stars, waves, ferry) is written once as a <symbol>
// in a hidden sprite at the start of the HTML, and each copy becomes <svg …><use href="#id"></use></svg> with its own
// attributes (class, size, viewBox). The symbols keep the copies' coordinates and may draw outside their box, as the
// inline icons did. Icons with ids, clip paths or other references are left as they are.
function spriteSvgs(html, prefix) {
  const re = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/g, seen = new Map(), ids = new Map();
  for (const m of html.matchAll(re)) seen.set(m[0], (seen.get(m[0]) || 0) + 1);
  let n = 0, symbols = "";
  const out = html.replace(re, (all, attrs, inner) => {
    if (seen.get(all) < 3 || inner.length < 60 || /\bid=|<svg|url\(#|href=/.test(inner)) return all;
    let id = ids.get(all);
    if (!id) { id = prefix + (++n); ids.set(all, id); symbols += `<symbol id="${id}" overflow="visible">${inner}</symbol>`; }
    return `<svg${attrs}><use href="#${id}"></use></svg>`;
  });
  return n ? `<svg class="dt-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>${out}` : html;
}
const today = new Date().toISOString().slice(0, 10);
function lastmod(files) {
  let best = "";
  for (const f of files) {
    try { const d = execFileSync("git", ["log", "-1", "--format=%cs", "--", f], { encoding: "utf8" }).trim(); if (d > best) best = d; } catch { /* not in git */ }
  }
  return best || today;
}
// The footer of the mirror's pages gets a line linking to the word list (dailyturkish.app only: gregoiremaillard.com and
// the iPhone app have no words/ pages).
const WORDS_LINK = '<p style="margin-bottom:6px"><a href="/words/">1,000 common words</a> · <a href="/verbs/">100 verbs conjugated</a> · <a href="/grammar-cheat-sheet.html">Grammar cheat sheet</a> · ' +
  '<a href="/conversations.html">Conversations</a> · <a href="/tys-practice-test.html">TYS practice test</a> · <a href="/about.html">About</a></p>';
const addWordsLink = (src, what) => swap(src, /<footer class="dt-foot">/, `<footer class="dt-foot">${WORDS_LINK}`, `footer of ${what}`);

// ── structured data (schema.org JSON-LD), for the mirror only ──
// The home page says what the site is called (Google shows that name above its results) and who makes it;
// guides and word-list pages carry a breadcrumb trail (Daily Turkish › Grammar guides › A1 · Unit 5: …).
const ld = (o) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...o }).replace(/</g, "\\u003c")}</script>`;
const crumbs = (trail) => ld({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
// SEO-9: a page that teaches something (guides, word list, verbs, cheat sheet), part of the course described on the hub
const resourceLd = (o) => ld({ "@type": "LearningResource", inLanguage: "en", isAccessibleForFree: true, isPartOf: { "@id": SITE + "/#course" },
  publisher: { "@id": SITE + "/#org" }, ...o });
const HOME_LD = ld({ "@graph": [
  { "@type": "WebSite", "@id": SITE + "/#website", name: "Daily Turkish", alternateName: "dailyturkish.app", url: SITE + "/", inLanguage: "en",
    description: "A free Turkish course from A1 to C2: short lessons, grammar guides, culture notes and 1,000 flashcards.", publisher: { "@id": SITE + "/#org" } },
  { "@type": "Organization", "@id": SITE + "/#org", name: "Daily Turkish", url: SITE + "/",
    logo: { "@type": "ImageObject", url: SITE + "/assets/img/daily-turkish-apple-touch-icon.png", width: 180, height: 180 },
    founder: { "@type": "Person", name: "Grégoire Maillard", url: "https://gregoiremaillard.com/" },
    email: "gregoire.maillard@yahoo.fr", sameAs: [APP_URL, "https://buymeacoffee.com/dailyturkish"] },
  // SEO-9: what the course is, and the iPhone app, as facts a machine can read (Google no longer shows Course results;
  // AI assistants and other search engines still read them)
  { "@type": "Course", "@id": SITE + "/#course", name: "Daily Turkish: Turkish from A1 to C2", url: SITE + "/", inLanguage: "en",
    description: "A free Turkish course for English speakers, from CEFR A1 to C2: short interactive lessons, a grammar guide and a culture note in every unit, 1,000 flashcards with spaced repetition, everyday conversations and a TYS practice test.",
    teaches: "Turkish language", educationalLevel: "CEFR A1 to C2", isAccessibleForFree: true, provider: { "@id": SITE + "/#org" },
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", category: "Free" } },
  { "@type": "MobileApplication", "@id": SITE + "/#app", name: "Daily Turkish", operatingSystem: "iOS", applicationCategory: "EducationalApplication",
    url: APP_URL, installUrl: APP_URL, isAccessibleForFree: true, inLanguage: "en", publisher: { "@id": SITE + "/#org" },
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }
] });
const addLd = (src, block, what) => swap(src, /\n\s*<\/head>/, `\n    ${block}\n  </head>`, `</head> of ${what}`);
const HOME_CRUMB = ["Daily Turkish", SITE + "/"];

// ── the word list: words/ and words/<from>-<to>.html, built from the flashcard deck ──
// The page frame (Google tag, icons, styles, header bar, footer) is taken from turkishcards.html, so the list looks like
// the flashcards and follows any change to them. Each word: rank, Turkish, part of speech, meanings, example, forms,
// note, level and the unit that first teaches it. The order is the CC BY-SA 4.0 adaptation of FrequencyWords
// (LICENSE.txt), credited on every page.
const POS_LABEL = { noun: "noun", verb: "verb", adj: "adjective", adv: "adverb", pron: "pronoun", num: "number", postp: "postposition",
  conj: "conjunction", interj: "interjection", det: "determiner", particle: "particle", phrase: "phrase" };
const FORM_LABEL = { aor: "aorist", prog: "present", past: "past", fut: "future", acc: "accusative", poss3: "his, her, its", pl: "plural" };
const WORDS_CSS = `
      /* The word list (words/), generated by scripts/turkish/static.mjs */
      .wl-intro { max-width: 46em; font-size: 15.5px; line-height: 1.6; margin: 0 0 12px; }
      .wl-cta { max-width: 46em; margin: 0 0 22px; font-size: 14.5px; }
      .wl-cta a { font-weight: 600; }
      .wl-pager { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 18px; }
      .wl-pager a { display: inline-flex; align-items: center; min-height: 36px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; font-size: 13.5px; color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
      .wl-pager a:hover { background: var(--blue-tint); color: var(--ink); }
      .wl-pager a[aria-current="page"] { background: var(--ink); border-color: var(--ink); color: #fff; }
      @media (max-width: 599px) { .wl-pager a { min-height: 32px; padding: 0 10px; font-size: 13px; } }
      .wl { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
      .wl > li { display: grid; grid-template-columns: 40px minmax(140px, 220px) minmax(0, 1fr); gap: 4px 16px; padding: 16px 4px; border-bottom: 1px solid var(--line); scroll-margin-top: 80px; }
      .wl-rk { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; text-align: right; padding-top: 4px; }
      .wl-w b { display: block; color: var(--ink); font-size: 17px; font-weight: 650; line-height: 1.35; overflow-wrap: anywhere; }
      .wl-pos { display: block; font-size: 12.5px; color: var(--muted); font-style: italic; }
      .wl-d { min-width: 0; display: grid; gap: 8px; }
      .wl-en { color: var(--ink); font-size: 15px; }
      .wl-forms { font-size: 13px; color: var(--muted); }
      .wl-forms span { color: var(--ink); font-style: italic; white-space: nowrap; }
      .wl-note { font-size: 13.5px; }
      .wl-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 12.5px; color: var(--muted); }
      @media (max-width: 699px) {
        .wl > li { grid-template-columns: 30px minmax(0, 1fr); gap: 2px 10px; padding: 14px 0; }
        .wl-d { grid-column: 2; margin-top: 4px; }
      }
      .wl-next { display: flex; justify-content: space-between; gap: 12px; margin: 24px 0 0; font-size: 15px; font-weight: 600; }
      .wl-about { max-width: 46em; margin-top: 40px; padding-top: 20px; border-top: 1px solid var(--line); font-size: 13.5px; color: var(--muted); }
      .wl-about h2 { font-size: 16px; margin-bottom: 6px; }
      .wl-about p + p { margin-top: 8px; }
      .wl-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
      .wl-grid a { display: block; height: 100%; border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; color: var(--body); }
      .wl-grid a:hover { background: var(--blue-tint); border-color: rgb(40 122 158 / 35%); color: var(--body); }
      .wl-grid b { display: block; color: var(--ink); font-size: 16px; font-weight: 650; margin-bottom: 4px; font-variant-numeric: tabular-nums; }
      .wl-grid span { font-size: 13.5px; font-style: italic; }
    `;
function one(src, re, what) {
  const m = src.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) || [];
  if (m.length !== 1) throw new Error(`template: expected one ${what}, found ${m.length}`);
  return m[0];
}
// The frame of a generated page (Google tag, icons, styles, header bar, footer), taken from turkishcards.html,
// plus the app invitation script (GETAPP-1: the iPhone banner; nothing until the app is live).
// m: { title, description, canonical (none: noindex, as for the 404 page), kicker, h1, body, noTab (no tab marked current) }
function pageFrame(cardsSrc) {
  const headSrc = cardsSrc.slice(0, cardsSrc.indexOf("</head>"));
  const gtag = one(headSrc, /<!-- Google tag \(gtag\.js\) -->[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/, "Google tag");
  const icons = headSrc.match(/<link rel="(?:icon|apple-touch-icon|preload)"[^>]*>/g) || [];
  const styles = headSrc.match(/<style>[\s\S]*?<\/style>/g) || [];
  if (icons.length < 3 || !styles.length) throw new Error("template: turkishcards.html lost its icons or styles");
  one(cardsSrc, /<body>/, "<body>"); one(cardsSrc, /<main class="wrap">/, '<main class="wrap">');
  const header = cardsSrc.slice(cardsSrc.indexOf("<body>") + 6, cardsSrc.indexOf('<main class="wrap">'));
  if (!/class="at-hdr"/.test(header)) throw new Error("template: no header bar before <main> in turkishcards.html");
  const footer = one(cardsSrc, /<footer class="dt-foot">[\s\S]*?<\/footer>/, "footer");

  return (m) => `<!doctype html>
<!-- © 2026 Grégoire Maillard. All rights reserved, except the order of the words (CC BY-SA 4.0): see /LICENSE.txt -->
<!-- Generated by scripts/turkish/static.mjs: edit the script or its data (the word list: assets/data/turkish/flashcards/), not this page. -->
<html lang="en">
  <head>
${gtag}
    <meta charset="utf-8">
    <title>${text(m.title)}</title>
    <meta name="description" content="${attr(m.description)}">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${icons.join("\n    ")}
    ${m.canonical ? `<link rel="canonical" href="${attr(m.canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Daily Turkish">
    <meta property="og:title" content="${attr(m.title)}">
    <meta property="og:description" content="${attr(m.description)}">
    <meta property="og:url" content="${attr(m.canonical)}">` : '<meta name="robots" content="noindex">'}
    ${styles.join("\n    ")}
    <style>${WORDS_CSS}${PAGES_CSS}</style>${m.css ? "\n    <style>" + m.css + "</style>" : ""}${m.ld ? "\n    " + m.ld : ""}
    <script defer src="/assets/js/turkish-getapp.js"></script>
  </head>
  <body>${m.noTab ? header.replace(/ aria-current="page"/, "") : header}<main class="wrap">
      <div class="head"><div><p class="kicker">${m.kicker}</p><h1>${text(m.h1)}</h1></div></div>
${m.body}
    </main>
    ${footer}
  </body>
</html>
`;
}
// Writes the eleven pages into OUT/words; returns their sitemap entries.
function writeWordList(frame, deck, notes, unitInfo, fileOfRank, verbLinks, ctaBox) {
  const ranges = [];
  for (let from = 1; from <= deck.length; from += 100) ranges.push({ from, to: Math.min(from + 99, deck.length), file: `${from}-${Math.min(from + 99, deck.length)}.html` });
  const tr = (s) => `<span lang="tr">${text(s)}</span>`;
  const about = `<section class="wl-about" aria-labelledby="about-h">
        <h2 id="about-h">About this list</h2>
        <p>The words are ranked by how often they come up in film and TV dialogue, so the list leans towards spoken Turkish. Words are listed in their dictionary form (verbs in the infinitive, <span lang="tr">gelmek</span>), names and fragments are left out, and ranks are estimates rather than exact counts.</p>
        <p>The order of the list is adapted from the 2018 Turkish list of <a href="https://github.com/hermitdave/FrequencyWords" rel="noopener">FrequencyWords</a> by Hermit Dave, made from the OpenSubtitles2018 corpus via OPUS, and is licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener">CC BY-SA 4.0</a>. The meanings, example sentences and notes are original to Daily Turkish.</p>
      </section>`;
  const cta = `<p class="wl-cta">Learn them with spaced repetition, Anki-style: <a href="/turkishcards.html">open the flashcards</a>. Free, no account needed.</p>`;
  const pager = (cur) => `<nav class="wl-pager" aria-label="Pages of the list"><a href="/words/"${cur ? "" : ' aria-current="page"'}>Overview</a>` +
    ranges.map((r) => `<a href="/words/${r.file}"${r === cur ? ' aria-current="page"' : ""}>${r.from}–${r.to}</a>`).join("") + "</nav>";
  const item = (c, note) => {
    const u = c.unit && unitInfo.get(c.unit);
    const forms = c.forms ? Object.keys(FORM_LABEL).filter((k) => c.forms[k]).map((k) => `${FORM_LABEL[k]} ${tr(c.forms[k])}`).join(" · ") : "";
    return `        <li id="r${c.rank}" data-lvl="${attr(c.level)}">
          <span class="wl-rk">${c.rank}</span>
          <div class="wl-w"><b lang="tr">${text(c.tr)}</b><span class="wl-pos">${text(POS_LABEL[c.pos] || c.pos)}</span></div>
          <div class="wl-d">
            <p class="wl-en">${c.en.map(text).join("; ")}</p>
            <div class="ex"><p class="tr" lang="tr">${text(c.ex.tr)}</p><p class="en">${text(c.ex.en)}</p></div>` +
      (forms ? `\n            <p class="wl-forms">${forms}</p>` : "") + (note ? `\n            <p class="wl-note">${note}</p>` : "") + `
            <p class="wl-meta"><span class="lv-tag">${text(c.level.toUpperCase())}</span>${u ? `<span>First taught in <a href="/guides/${u.id}-grammar.html">${text(u.label)}: ${text(u.title)}</a></span>` : ""}${verbLinks.has(c.tr) ? `<span>· <a href="${verbLinks.get(c.tr)}">Conjugation</a></span>` : ""}</p>
          </div>
        </li>`;
  };
  const list = (words) => (n) => words.slice(0, n).map((c) => c.tr);
  mkdirSync(join(OUT, "words"), { recursive: true });
  const out = [];
  ranges.forEach((r, k) => {
    const words = deck.slice(r.from - 1, r.to), first = k === 0;
    const prev = ranges[k - 1], next = ranges[k + 1];
    const some = list(words)(3).join(", "), taught = words.filter((c) => unitInfo.has(c.unit)).length;
    const m = {
      title: first ? "100 most common Turkish words, with examples" : `Most common Turkish words ${r.from}–${r.to}, with examples`,
      h1: first ? "The 100 most common Turkish words" : `Turkish words ${r.from}–${r.to}`,
      description: (first ? `The 100 most common Turkish words (${some}…)` : `Turkish words ${r.from} to ${r.to} by frequency (${some}…)`) +
        ": English meanings, an example sentence for each, and verb forms.",
      canonical: `${SITE}/words/${r.file}`,
      ld: crumbs([HOME_CRUMB, ["Word list", SITE + "/words/"], [`Words ${r.from}–${r.to}`, `${SITE}/words/${r.file}`]]),
      kicker: `<a href="/words/">Turkish · 1,000 words</a>`,
      body: `      <p class="wl-intro">${first ? "The 100 Turkish words you'll hear most often" : `Turkish words ${r.from} to ${r.to}, by how often they're used`}, each with its meaning in English, an example sentence and, for verbs, the main forms (he, she or it).${taught ? ` ${taught === words.length ? "All" : taught} of them are taught in the lessons of the course.` : ""}</p>
      ${cta}
      ${pager(r)}
      <ol class="wl" start="${r.from}">
${words.map((c) => item(c, notes[c.rank - 1])).join("\n")}
      </ol>
      <nav class="wl-next" aria-label="Previous and next">${prev ? `<a href="/words/${prev.file}" rel="prev">← Words ${prev.from}–${prev.to}</a>` : `<a href="/words/">← Overview</a>`}${next ? `<a href="/words/${next.file}" rel="next">Words ${next.from}–${next.to} →</a>` : ""}</nav>
${ctaBox}
      ${about}`
    };
    m.ld += "\n    " + resourceLd({ name: m.h1, url: m.canonical, learningResourceType: "Vocabulary list", teaches: "Turkish vocabulary" });
    writeFileSync(join(OUT, "words", r.file), frame(m));
    out.push({ loc: m.canonical, lastmod: lastmod([fileOfRank(r.from), fileOfRank(r.to)]) });
  });
  const hub = {
    title: "1,000 most common Turkish words, with examples",
    h1: "The 1,000 most common Turkish words",
    description: "The 1,000 most common Turkish words, ranked by how often they're used in film and TV dialogue, each with its English meanings and an example sentence.",
    canonical: `${SITE}/words/`,
    ld: crumbs([HOME_CRUMB, ["Word list", SITE + "/words/"]]),
    kicker: "Turkish · Word list",
    body: `      <p class="wl-intro">These are the 1,000 Turkish words you'll meet most often, ranked by how often they're used in film and TV dialogue. Each one comes with its English meanings, a natural example sentence and, where it helps, its forms and a short note. Together they make up the Daily Turkish flashcard deck.</p>
      ${cta}
      <ol class="wl-grid">
${ranges.map((r) => `        <li><a href="/words/${r.file}"><b>Words ${r.from}–${r.to}</b><span lang="tr">${list(deck.slice(r.from - 1, r.to))(8).map(text).join(", ")}…</span></a></li>`).join("\n")}
      </ol>
${ctaBox}
      ${about}`
  };
  hub.ld += "\n    " + resourceLd({ name: hub.h1, url: hub.canonical, learningResourceType: "Vocabulary list", teaches: "Turkish vocabulary" });
  writeFileSync(join(OUT, "words", "index.html"), frame(hub));
  out.unshift({ loc: hub.canonical, lastmod: lastmod([...new Set(deck.map((c) => fileOfRank(c.rank)))]) });
  return out;
}

// ── share images ──
// Each card is a small HTML page drawn in the headless browser and saved as JPEG: the level's colour (İznik palette,
// as in the course), the logo and name, a kicker, the title (shrunk to fit three lines) and, in Lora italic, the
// Turkish title of the unit or the first words of the list.
const LEVEL_COLOUR = { a1: "#11847f", a2: "#2452a0", b1: "#2b7d50", b2: "#c2462c", c1: "#6c3f9e", c2: "#b8861a" };
async function drawShareCards(cardsSrc) {
  const logo = one(cardsSrc, /<svg class="at-logo"[\s\S]*?<\/svg>/, "logo in the header bar").replace(/ width="28" height="28"/, ' width="64" height="64"');
  mkdirSync(join(OUT, "assets/img/og"), { recursive: true });
  if (shareCards.some((c) => c.name.startsWith("fr/"))) mkdirSync(join(OUT, "assets/img/og/fr"), { recursive: true });
  const card = await context.newPage();
  await card.setViewportSize({ width: 1200, height: 630 });
  for (const c of shareCards) {
    const colour = LEVEL_COLOUR[c.level] || "#287a9e";
    await card.setContent(`<!doctype html><html lang="${c.lang || "en"}"><head><meta charset="utf-8"><style>
      @font-face { font-family: "Inter Fleet"; src: url("${BASE}/assets/fonts/inter-fleet.woff2") format("woff2"); font-weight: 100 900; }
      @font-face { font-family: "Lora"; font-style: italic; src: url("${BASE}/assets/fonts/lora-latin-italic.woff2") format("woff2"); unicode-range: U+0000-00FF, U+2013-2026; }
      @font-face { font-family: "Lora"; font-style: italic; src: url("${BASE}/assets/fonts/lora-latin-ext-italic.woff2") format("woff2"); unicode-range: U+0100-024F, U+1E00-1EFF; }
      html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #fff; }
      body { position: relative; font-family: "Inter Fleet", sans-serif; color: #242424; -webkit-font-smoothing: antialiased; }
      .band { position: absolute; inset: 0 auto 0 0; width: 28px; background: ${colour}; }
      .disc { position: absolute; right: -170px; bottom: -230px; width: 640px; height: 640px; border-radius: 50%; background: ${colour}; opacity: .08; }
      .disc2 { position: absolute; right: -50px; bottom: -110px; width: 280px; height: 280px; border-radius: 50%; border: 3px solid ${colour}; opacity: .18; }
      .wrap { position: absolute; left: 100px; right: 110px; top: 72px; bottom: 70px; display: flex; flex-direction: column; }
      .brand { display: flex; align-items: center; gap: 18px; font-size: 38px; letter-spacing: -0.02em; }
      .brand svg { display: block; }
      .d { color: #e34b4f; font-weight: 600; } .t { color: #242424; font-weight: 750; margin-left: .22em; }
      .kicker { margin-top: auto; font-size: 25px; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: ${colour}; }
      .title { margin-top: 14px; font-size: 78px; line-height: 1.06; font-weight: 700; letter-spacing: -0.025em; max-width: 880px; }
      .sub { margin-top: 20px; font-size: 38px; color: #555; max-width: 880px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sub.tr { font-family: "Lora", serif; font-style: italic; }
      .url { position: absolute; right: 110px; top: 88px; font-size: 26px; color: #8a8a86; }
    </style></head><body>
      <div class="band"></div><div class="disc"></div><div class="disc2"></div>
      <div class="url">dailyturkish.app</div>
      <div class="wrap">
        <div class="brand">${logo}<span><span class="d">Daily</span><span class="t">Turkish</span></span></div>
        <div class="kicker">${text(c.kicker)}</div>
        <div class="title">${text(c.title)}</div>
        ${c.sub ? `<div class="sub${c.subTr ? " tr" : ""}"${c.subTr ? ' lang="tr"' : ""}>${text(c.sub)}</div>` : ""}
      </div></body></html>`, { waitUntil: "load" });
    await card.evaluate(async () => {
      await document.fonts.ready;
      const t = document.querySelector(".title"); let size = 78;
      while (t.scrollHeight > 3.3 * size && size > 40) { size -= 4; t.style.fontSize = size + "px"; }
    });
    await card.screenshot({ path: join(OUT, "assets/img/og", c.name + ".jpg"), type: "jpeg", quality: 86 });
  }
  await card.close();
}

// ── the browser ──
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-CA" });
await context.route("**/*", (route) => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
await context.addInitScript(() => {
  window.TRK_STATIC_GUIDES = true;
  // No reading is "seen" while rendering: a guide must not come out marked as read.
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
});
const page = await context.newPage();
const problems = [];
page.on("pageerror", (e) => problems.push("script error: " + e.message));
page.on("requestfailed", (r) => { if (r.url().startsWith(BASE)) problems.push("failed: " + r.url()); });
page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) problems.push(r.status() + ": " + r.url()); });

async function render(path, ready) {
  problems.length = 0;
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForFunction(ready, null, { timeout: 15000 });
  if (problems.length) throw new Error(path + ": " + problems.join("; "));
  return page.evaluate(() => {
    const v = (sel, a) => { const el = document.querySelector(sel); return el ? el.getAttribute(a) : ""; };
    const h = (id) => { const el = document.getElementById(id); return el ? el.innerHTML : null; };
    return {
      title: document.title, description: v('meta[name="description"]', "content"),
      ogTitle: v('meta[property="og:title"]', "content"), ogDescription: v('meta[property="og:description"]', "content"),
      canonical: v('link[rel="canonical"]', "href"),
      rail: h("rail"), main: h("main"), lvlNav: h("lvl-nav"), levels: h("levels")
    };
  });
}
const guideDone = () => !!document.querySelector("#main h1.doc-title") || (!!document.querySelector("#main") && !document.querySelector("#main .loading") && document.querySelector("#main").children.length > 0);

// ── guide pages ──
const guideSrc = addWordsLink(readFileSync(join(OUT, "turkishguide.html"), "utf8"), "turkishguide.html");
function guidePage(r, id, noindex) {
  let s = setHead(guideSrc, { ...r, noindex });
  s = swap(s, /<header id="rail"><\/header>/, `<header id="rail">${r.rail}</header>`, "#rail");
  s = swap(s, /<div id="main"><p class="loading">[^<]*<\/p><\/div>/, `<div id="main">${r.main}</div>`, "#main");
  s = swap(s, /\n\s*<noscript><p class="notice">The grammar guides need JavaScript to show\.<\/p><\/noscript>/, "", "noscript");
  if (id) s = swap(s, /<body>/, `<body data-guide="${attr(id)}">`, "<body>");
  const trail = [HOME_CRUMB, ["Grammar guides", SITE + "/turkishguide.html"]];
  if (id) {
    const m = /^(.+)-(grammar|culture)$/.exec(id), u = unitMeta.get(m[1]);
    trail.push([`${u.label}: ${m[2] === "grammar" ? u.title : "Interlude, " + u.interlude}`, `${SITE}/guides/${id}.html`]);
  }
  if (!noindex) s = addLd(s, crumbs(trail), id || "turkishguide.html");
  if (id && !noindex) {
    const m = /^(.+)-(grammar|culture)$/.exec(id), u = unitMeta.get(m[1]), g = m[2] === "grammar";
    s = addLd(s, resourceLd({ name: g ? `${u.label}: ${u.title}` : `${u.label}, interlude: ${u.interlude}`, url: `${SITE}/guides/${id}.html`,
      learningResourceType: g ? "Grammar guide" : "Culture note", educationalLevel: `CEFR ${u.cefr}`,
      teaches: g ? u.points.map((p) => index.points[p] && index.points[p].label).filter(Boolean).join("; ") : "Turkish culture and history" }), id);
  }
  return s;
}

const index = JSON.parse(readFileSync(join(OUT, "assets/data/turkish/index.json"), "utf8"));
const units = index.levels.flatMap((lv) => lv.units);
const unitMeta = new Map();
index.levels.forEach((lv) => lv.units.forEach((u, i) => unitMeta.set(u.id, { label: `${lv.cefr} · Unit ${i + 1}`, cefr: lv.cefr, num: i + 1, level: lv.id,
  title: u.title, titleTr: u.titleTr, interlude: u.interlude, points: u.points || [], ready: u.status === "ready" })));
// a grammar point's section in its guide, if the unit is written: { href, label (the point), unit ("A1 · Unit 6") }
const guideLink = (gp) => {
  const pt = index.points[gp], u = pt && unitMeta.get(pt.unit);
  if (!pt) throw new Error(`unknown grammar point ${gp}`);
  return u && u.ready ? { href: `/guides/${pt.unit}-grammar.html#${gp}`, label: pt.label, unit: u.label } : null;
};
const shareCards = [];   // { file (page in OUT), name (image), kicker, title, sub, subTr, level, alt }, drawn once the pages are written
mkdirSync(join(OUT, "guides"), { recursive: true });
const sitemap = [];
let written = 0, soon = 0, wordPages = [], verbPages = [], cheatPage = null, featurePages = [], writtenFr = 0, soonFr = 0;
const sitemapFr = [];
try {
  for (const u of units) {
    for (const kind of ["grammar", "culture"]) {
      const id = `${u.id}-${kind}`, ready = u.status === "ready";
      const r = await render(`/turkishguide.html?id=${id}`, guideDone);
      if (!r.main || !/doc-title/.test(r.main)) throw new Error(id + ": no guide rendered");
      const want = `${SITE}/guides/${id}.html`;
      if (r.canonical !== want) throw new Error(`${id}: canonical ${r.canonical}, expected ${want}`);
      let out = guidePage(r, id, !ready);
      // once out of beta (FR.md 3.5), the switch « FR » and the notice open the same guide in French, and hreflang links it
      if (FR_PROMOTE) out = guideAlternates(edLinks(out, `/fr/guides/${id}.html`), id, ready && frReady.has(u.id), id);
      writeFileSync(join(OUT, "guides", id + ".html"), out);
      if (ready) {
        written++; sitemap.push({ loc: want, lastmod: lastmod([`assets/data/turkish/${kind}/${u.id}.json`, "turkishguide.html"]) });
        const m = unitMeta.get(u.id), g = kind === "grammar";
        shareCards.push({ file: `guides/${id}.html`, name: id, level: m.level, kicker: g ? `${m.cefr} grammar · Unit ${m.num}` : `Turkish culture · ${m.label}`,
          title: g ? m.title : m.interlude, sub: g ? m.titleTr : "", subTr: true, alt: `Daily Turkish · ${g ? m.cefr + " grammar: " + m.title : "Turkish culture: " + m.interlude}` });
      }
      else soon++;
    }
  }

  // ── the index of guides ──
  const ix = await render("/turkishguide.html", guideDone);
  writeFileSync(join(OUT, "turkishguide.html"), guidePage(ix, null, false));

  // ── the hub: the path (levels, units, lessons, links to every guide). "Today" stays personal, but for a new visitor
  // its first cards (the first lesson, Conversations, TYS practice) are the same for everyone: they go in the HTML
  // (SEO-9) in place of "Loading the course…", and the page script redraws the column as usual. ──
  // (it also waits for every level's summary, which arrives after the first draw: TK-PUBLISH saw one missing)
  const hub = await render("/turkish.html", () => !!document.querySelector("#levels details.level") && !!document.querySelector("#today .card.next h3") &&
    Array.prototype.every.call(document.querySelectorAll("#levels details.level.has-content"), (d) => !!d.querySelector(".lvl-sum")));
  const todayCards = await page.evaluate(() => ["#today .card.next", "#today .dlg-mini", "#today .tys-mini"].map((q) => {
    const el = document.querySelector(q);
    if (!el) throw new Error("no " + q + " in Today");
    return el.outerHTML;
  }).join("\n          "));
  // Levels: folded in the HTML (from 900 px the page opens the learner's level itself), and the icons repeated
  // hundreds of times (locks, stars, waves, the ferry) written once as <symbol>s, which the page script redraws anyway.
  const levelsHtml = spriteSvgs(hub.levels.replace(/<details\b[^>]*>/g, (t) => t.replace(/ open(?=[ >])/, "")), "dts");
  const firstLesson = "/turkishlesson.html?id=" + index.levels[0].units[0].lessons[0].id;
  for (const f of ["turkish.html", "index.html"]) {
    let s = readFileSync(join(OUT, f), "utf8");
    s = swap(s, /<nav class="lvl-nav" id="lvl-nav" aria-label="Levels"><\/nav>/, `<nav class="lvl-nav" id="lvl-nav" aria-label="Levels">${hub.lvlNav}</nav>`, "#lvl-nav");
    s = swap(s, /<div id="levels"><\/div>/, `<div id="levels">${levelsHtml}</div>`, "#levels");
    s = swap(s, /<div class="card next"><p class="eyebrow">Loading the course…<\/p><\/div>/, todayCards, "Today's loading card");
    // the notice for gregoiremaillard.com (SEO-1) has no use here, and its hidden text came first in the page's text
    s = swap(s, /\n\s*<p class="notice" id="dt-home" hidden>[\s\S]*?<\/p>\n\s*<script>if \(\/\(\^\|\\\.\)gregoiremaillard[^<]*<\/script>/, "", "gregoiremaillard.com notice");
    writeFileSync(join(OUT, f), addLd(addWordsLink(s, f), HOME_LD, f));
  }

  // ── the flashcards page links to the word list (footer, and next to Browse's note on ranks) ──
  let cards = addWordsLink(readFileSync(join(OUT, "turkishcards.html"), "utf8"), "turkishcards.html");
  cards = swap(cards, /<span>Rank = how common the word is<\/span>/, '<span>Rank = how common the word is · <a href="/words/">the whole list as a page</a></span>', "Browse note on ranks");
  writeFileSync(join(OUT, "turkishcards.html"), cards);

  // ── the word list: the deck in rank order, notes rendered by turkish.js (still loaded from the hub) ──
  const fcFiles = index.flashcards.files.map((f) => ({ path: "assets/data/turkish/" + f, range: (f.match(/fc-(\d+)-(\d+)\.json$/) || []).slice(1).map(Number) }));
  const deck = fcFiles.flatMap((f) => JSON.parse(readFileSync(join(OUT, f.path), "utf8")).cards).sort((a, b) => a.rank - b.rank);
  if (deck.length !== index.flashcards.count || deck.some((c, i) => c.rank !== i + 1)) throw new Error(`word list: ranks are not 1 to ${index.flashcards.count}`);
  const fileOfRank = (rank) => fcFiles.find((f) => rank >= f.range[0] && rank <= f.range[1]).path;
  const notes = await page.evaluate((ns) => ns.map((n) => (n ? window.TRK.rich(n) : "")), deck.map((c) => c.note || ""));
  const unitInfo = new Map();
  index.levels.forEach((lv) => lv.units.forEach((u, i) => { if (u.status === "ready") unitInfo.set(u.id, { id: u.id, label: `${lv.cefr} · Unit ${i + 1}`, title: u.title }); }));
  const frame = pageFrame(cards);
  const crumbsGuide = ["Grammar guides", SITE + "/turkishguide.html"];

  // ── conjugation pages (static-verbs.mjs) and the grammar cheat sheet (static-cheatsheet.mjs), built by the engine ──
  const verbs = writeVerbPages({ OUT, SITE, M, deck, notes, frame, crumbs, HOME_CRUMB, text, attr, guideLink, lastmod, fileOfRank, writeFileSync, mkdirSync, join,
    resourceLd, cta: (c) => {   // SEO-9: the box at the end of a verb page: the unit that first teaches the verb, the first lesson, the card
      const u = unitInfo.get(c.unit), q = "/turkishcards.html?view=browse&q=" + encodeURIComponent(c.tr);
      return courseCta({ title: `Practice ${c.tr} in the course`, primary: [firstLesson, "Start the first lesson"], secondary: u ? ["/#" + u.id, "Go to " + u.label] : ["/", "See the course"],
        link: [q, `Find ${c.tr} in the flashcards`],
        text: `${u ? `<i lang="tr">${text(c.tr)}</i> is first taught in <a href="/guides/${u.id}-grammar.html">${text(u.label)}: ${text(u.title)}</a>, and it's in the flashcard deck. ` : ""}Daily Turkish is a free course from A1 to C2, with short lessons and instant feedback. No account needed.` }, text);
    } });
  verbPages = verbs.pages; shareCards.push(...verbs.cards);
  const cs = cheatSheetBody({ M, text, guideLink, verbLinks: verbs.links });
  const csPage = {
    title: "Turkish grammar cheat sheet: suffixes, cases, tenses", h1: "Turkish grammar cheat sheet", kicker: '<a href="/turkishguide.html">Turkish · Grammar</a>',
    description: "Turkish grammar on one page: vowel harmony, consonant changes, the six cases, possessives, pronouns, personal endings, every tense, participles, voices and word order, with examples.",
    canonical: `${SITE}/grammar-cheat-sheet.html`, css: CHEAT_CSS, ld: crumbs([HOME_CRUMB, crumbsGuide, ["Cheat sheet", `${SITE}/grammar-cheat-sheet.html`]]) + "\n    " +
      resourceLd({ name: "Turkish grammar cheat sheet", url: `${SITE}/grammar-cheat-sheet.html`, learningResourceType: "Reference sheet", educationalLevel: "CEFR A1 to C1", teaches: "Turkish grammar" }),
    body: `      <p class="wl-intro">The essentials of Turkish grammar on one page, from vowel harmony to word order. Every example is built by the course's own conjugation engine, and each section links to the guide that explains it.</p>
      <ol class="cs-toc">${cs.toc.map(([id, t]) => `<li><a href="#${id}">${text(t)}</a></li>`).join("")}</ol>
${cs.html}
${courseCta({ title: "Practice it, one step at a time", text: "The course teaches this grammar in order, a few points per unit, each with a guide and short lessons with instant feedback. Free, from A1 to C2, no account needed.",
  primary: [firstLesson, "Start the first lesson"], secondary: ["/turkishguide.html", "All grammar guides"] }, text)}`
  };
  writeFileSync(join(OUT, "grammar-cheat-sheet.html"), frame(csPage));
  cheatPage = { loc: csPage.canonical, lastmod: lastmod(["assets/js/turkish-morph.js", "scripts/turkish/static-cheatsheet.mjs", "scripts/turkish/static-verbs.mjs"]) };
  shareCards.push({ file: "grammar-cheat-sheet.html", name: "grammar-cheat-sheet", kicker: "Turkish · Grammar", title: "Turkish grammar cheat sheet",
    sub: "Cases, endings, tenses and suffixes on one page", subTr: false, alt: "Daily Turkish · Turkish grammar cheat sheet" });

  wordPages = writeWordList(frame, deck, notes, unitInfo, fileOfRank, verbs.links, courseCta({ title: "Learn these words in the course",
    text: "Every word on this list is in the Daily Turkish flashcard deck, and most of them are taught in the lessons, in sentences, a unit at a time. Free, from A1 to C2, no account needed.",
    primary: [firstLesson, "Start the first lesson"], secondary: ["/turkishcards.html", "Open the flashcards"] }, text));
  const firstWords = (from, n) => deck.slice(from - 1, from - 1 + n).map((c) => c.tr).join(", ") + "…";
  shareCards.push({ file: "words/index.html", name: "words", kicker: "Word list", title: "The 1,000 most common Turkish words", sub: firstWords(1, 6), subTr: true,
    alt: "Daily Turkish · The 1,000 most common Turkish words" });
  for (let from = 1; from <= deck.length; from += 100) {
    const to = Math.min(from + 99, deck.length), title = from === 1 ? "The 100 most common Turkish words" : `Turkish words ${from}–${to}`;
    shareCards.push({ file: `words/${from}-${to}.html`, name: `words-${from}-${to}`, kicker: "Word list", title, sub: firstWords(from, 5), subTr: true, alt: `Daily Turkish · ${title}` });
  }

  // ── SEO-9: the TYS practice test, the conversations and About as pages, and llms.txt (static-pages.mjs) ──
  const exam = JSON.parse(readFileSync(join(OUT, "assets/data/turkish/exams/tys-1.json"), "utf8"));
  const dialogues = (index.dialogues || []).map((d) => JSON.parse(readFileSync(join(OUT, `assets/data/turkish/dialogues/${d.id}.json`), "utf8")));
  const richs = await page.evaluate(([ex, ds]) => ({ examIntro: window.TRK.rich(ex),
    dlg: Object.fromEntries(ds.map((d) => [d.id, { setting: window.TRK.rich(d.setting), goal: window.TRK.rich(d.goal) }])) }),
    [exam.intro, dialogues.map((d) => ({ id: d.id, setting: d.setting, goal: d.goal }))]);
  const hubSrc = readFileSync(join(OUT, "turkish.html"), "utf8");
  const aboutHtml = one(hubSrc, /<h2>The course<\/h2>[\s\S]*?(?=\n\s*<h2>Your progress<\/h2>)/, "the hub's About text (The course, The method)")
    .replace(/ target="_blank"/g, "").split("\n").map((l) => "        " + l.trim()).join("\n");
  const feat = writeFeaturePages({ OUT, SITE, frame, crumbs, ld, HOME_CRUMB, text, attr, index, unitMeta, guideLink, exam, dialogues, rich: richs, lastmod,
    writeFileSync, join, firstLesson, aboutHtml, written });
  featurePages = feat.pages; shareCards.push(...feat.cards);
  writeFileSync(join(OUT, "llms.txt"), llmsTxt({ SITE, index, unitMeta, dialogues, written }));

  // ── 404.html: GitHub Pages serves it for any address that doesn't exist ──
  writeFileSync(join(OUT, "404.html"), frame({
    title: "Page not found · Daily Turkish", description: "This page doesn't exist on Daily Turkish.", noTab: true,
    kicker: "Not found", h1: "This page doesn't exist",
    body: `      <p class="wl-intro">The address may be mistyped, or the page has moved. Everything in the course is one click away:</p>
      <ul class="wl-grid">
        <li><a href="/"><b>The course</b><span>Lessons from A1 to C2</span></a></li>
        <li><a href="/turkishguide.html"><b>Grammar guides</b><span>Every guide and grammar point</span></a></li>
        <li><a href="/turkishcards.html"><b>Flashcards</b><span>The 1,000 most useful words, Anki-style</span></a></li>
        <li><a href="/words/"><b>Word list</b><span>The 1,000 most common Turkish words</span></a></li>
        <li><a href="/about.html"><b>About</b><span>What Daily Turkish is, and questions and answers</span></a></li>
      </ul>`
  }));

  // ── the French edition (FR-PUBLISH, FR.md 3): its guides, index and hub, as above, under fr/ ──
  if (FR_LIVE) {
    const unitMetaFr = new Map();
    indexFr.levels.forEach((lv) => lv.units.forEach((u, i) => unitMetaFr.set(u.id, { label: tf("common.unitLabel", { cefr: lv.cefr, num: i + 1 }), cefr: lv.cefr, num: i + 1,
      level: lv.id, title: u.title, titleTr: u.titleTr, interlude: u.interlude, points: u.points || [] })));
    const HOME_CRUMB_FR = [FRENCH.home, SITE + "/fr/"], GUIDES_CRUMB_FR = [FRENCH.guides, SITE + "/fr/turkishguide.html"];
    // the frame: fr/turkishguide.html as pages.mjs wrote it (no footer line to the English word list, verbs and cheat sheet)
    const guideSrcFr = readFileSync(join(FR, "turkishguide.html"), "utf8");
    const guidePageFr = (r, id, noindex) => {
      let t = setHead(guideSrcFr, { ...r, noindex });
      t = swap(t, /<header id="rail"><\/header>/, `<header id="rail">${r.rail}</header>`, "#rail of the French guide");
      t = swap(t, /<div id="main"><p class="loading">[^<]*<\/p><\/div>/, `<div id="main">${r.main}</div>`, "#main of the French guide");
      t = swap(t, /\n\s*<noscript><p class="notice">[^<]*<\/p><\/noscript>/, "", "noscript of the French guide");
      const trail = [HOME_CRUMB_FR, GUIDES_CRUMB_FR];
      if (id) {
        t = swap(t, /<body>/, `<body data-guide="${attr(id)}">`, "<body> of the French guide");
        t = edLinks(t, `/guides/${id}.html`);   // the switch « EN »: the same guide in English, also while this one isn't in French yet
        const m = /^(.+)-(grammar|culture)$/.exec(id), u = unitMetaFr.get(m[1]), g = m[2] === "grammar";
        const name = g ? FRENCH.unit(u.label, u.title) : FRENCH.interlude(u.label, u.interlude), url = `${SITE}/fr/guides/${id}.html`;
        trail.push([name, url]);
        if (!noindex) t = addLd(t, frenchResourceLd(SITE, ld, { name, url, learningResourceType: g ? FRENCH.grammarType : FRENCH.cultureType,
          educationalLevel: FRENCH.level(u.cefr), teaches: g ? u.points.map((p) => indexFr.points[p] && indexFr.points[p].label).filter(Boolean).join("; ") : FRENCH.culture }), "fr/" + id);
        t = guideAlternates(t, id, !noindex && unitMeta.get(m[1]).ready, "fr/" + id);
      }
      if (!noindex) t = addLd(t, crumbs(trail), id ? "fr/" + id : "fr/turkishguide.html");
      return t;
    };
    mkdirSync(join(FR, "guides"), { recursive: true });
    for (const u of unitsFr) {
      for (const kind of ["grammar", "culture"]) {
        const id = `${u.id}-${kind}`, ready = u.status === "ready";
        const r = await render(`/fr/turkishguide.html?id=${id}`, guideDone);
        if (!r.main || !/doc-title/.test(r.main)) throw new Error("fr/" + id + ": no guide rendered");
        const want = `${SITE}/fr/guides/${id}.html`;
        if (r.canonical !== want) throw new Error(`fr/${id}: canonical ${r.canonical}, expected ${want}`);
        if (!ready && !/class="soon-box"/.test(r.main)) throw new Error(`fr/${id}: not in French, but no « Bientôt disponible »`);
        writeFileSync(join(FR, "guides", id + ".html"), guidePageFr(r, id, !ready));
        if (ready) {
          writtenFr++;
          sitemapFr.push({ loc: want, lastmod: lastmod([`assets/data/turkish/fr/${kind}/${u.id}.json`, "fr/turkishguide.html"]), en: `${SITE}/guides/${id}.html` });
          const m = unitMetaFr.get(u.id), g = kind === "grammar";
          shareCards.push({ file: `fr/guides/${id}.html`, name: `fr/${id}`, lang: "fr", level: m.level, kicker: g ? FRENCH.card.grammar(m.cefr, m.num) : FRENCH.card.culture(m.label),
            title: g ? m.title : m.interlude, sub: g ? m.titleTr : "", subTr: true, alt: g ? FRENCH.card.altGrammar(m.cefr, m.title) : FRENCH.card.altCulture(m.interlude) });
        }
        else soonFr++;
      }
    }
    const ixFr = await render("/fr/turkishguide.html", guideDone);
    if (ixFr.canonical !== SITE + "/fr/turkishguide.html") throw new Error(`fr/turkishguide.html: canonical ${ixFr.canonical}, expected ${SITE}/fr/turkishguide.html`);
    writeFileSync(join(FR, "turkishguide.html"), guidePageFr(ixFr, null, false));

    // the hub, as the English one: the path, and Today's first cards for a new visitor (the TYS and Conversations cards say
    // « Bientôt disponible » while nothing of them is in French)
    const hubFr = await render("/fr/turkish.html", () => !!document.querySelector("#levels details.level") && !!document.querySelector("#today .card.next h3") &&
      Array.prototype.every.call(document.querySelectorAll("#levels details.level.has-content"), (d) => !!d.querySelector(".lvl-sum")));
    if (hubFr.canonical !== SITE + "/fr/") throw new Error(`fr/turkish.html: canonical ${hubFr.canonical}, expected ${SITE}/fr/`);
    const todayFr = await page.evaluate(() => ["#today .card.next", "#today .dlg-mini", "#today .tys-mini"].map((q) => {
      const el = document.querySelector(q);
      if (!el) throw new Error("no " + q + " in the French Today");
      return el.outerHTML;
    }).join("\n          "));
    const levelsFr = spriteSvgs(hubFr.levels.replace(/<details\b[^>]*>/g, (t) => t.replace(/ open(?=[ >])/, "")), "dts");
    for (const f of ["fr/turkish.html", "fr/index.html"]) {
      let t = readFileSync(join(OUT, f), "utf8");
      t = swap(t, /<nav class="lvl-nav" id="lvl-nav" aria-label="([^"]*)"><\/nav>/, `<nav class="lvl-nav" id="lvl-nav" aria-label="${attr(tf("hub.path.levels"))}">${hubFr.lvlNav}</nav>`, "#lvl-nav of the French hub");
      t = swap(t, /<div id="levels"><\/div>/, `<div id="levels">${levelsFr}</div>`, "#levels of the French hub");
      t = swap(t, /<div class="card next"><p class="eyebrow">[^<]*<\/p><\/div>/, todayFr, "Today's loading card of the French hub");
      t = swap(t, /\n\s*<p class="notice" id="dt-home" hidden>[\s\S]*?<\/p>\n\s*<script>if \(\/\(\^\|\\\.\)gregoiremaillard[^<]*<\/script>/, "", "gregoiremaillard.com notice of the French hub");
      writeFileSync(join(OUT, f), addLd(t, frenchHomeLd(SITE, ld), f));
    }
    shareCards.push({ file: null, fr: true, name: "daily-turkish-fr", lang: "fr", ...FRENCH.card.site, subTr: false });
  }

  // ── share images: a 1200×630 card per guide and word-list page, and one for every other page ──
  shareCards.push({ file: null, name: "daily-turkish", kicker: "Turkish · A1 → C2", title: "A free Turkish course, from A1 to C2",
    sub: "Lessons, grammar guides and 1,000 flashcards", subTr: false, alt: "Daily Turkish · A free Turkish course, from A1 to C2" });
  await drawShareCards(cards);
} catch (e) {
  console.error("turkish-static: " + e.message);
  await browser.close(); server.close();
  process.exit(1);
}
await browser.close();
server.close();

// ── share-image tags on every page (404 aside): its own card if it has one, else the site's ──
const cardOf = new Map(shareCards.filter((c) => c.file).map((c) => [c.file, c]));
const siteCard = shareCards.find((c) => !c.file && !c.fr), siteCardFr = shareCards.find((c) => !c.file && c.fr) || siteCard;
let tagged = 0;
(function tag(dir, rel) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name), r = rel ? rel + "/" + name : name;
    if (statSync(f).isDirectory()) { if (name !== "assets") tag(f, r); continue; }
    if (!name.endsWith(".html") || r === "404.html") continue;
    const s = readFileSync(f, "utf8");
    if (/property="og:image"/.test(s)) continue;
    const c = cardOf.get(r) || (r.startsWith("fr/") ? siteCardFr : siteCard);
    writeFileSync(f, addLd(s, `<meta property="og:image" content="${SITE}/assets/img/og/${c.name}.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${attr(c.alt)}">
    <meta name="twitter:card" content="summary_large_image">`, r));
    tagged++;
  }
})(OUT, "");

// ── one address for the hub: index.html serves "/", so every link to /turkish.html becomes "/" ──
// (pages rendered above already use "/": turkish.js sets PAGES.hub to "/" on dailyturkish.app; this catches the
// header bars and other links written in the HTML itself)
let relinked = 0;
(function relink(dir) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { if (name !== "assets") relink(f); continue; }
    if (!name.endsWith(".html")) continue;
    const s = readFileSync(f, "utf8");
    let t = s.replace(/href="\/turkish\.html(?=["#])/g, 'href="/').replace(/href="\/fr\/turkish\.html(?=["#])/g, 'href="/fr/');
    if (t !== s) relinked++;
    // SEO-9: the redirect for gregoiremaillard.com (dt-move) does nothing here, and the notes in the <style> blocks
    // are for whoever edits the pages, not for visitors and crawlers (Daily Turkmen's pages are left to its own script)
    if (!f.startsWith(join(OUT, "turkmen") + "/")) t = t.replace(/\n\s*<!-- SEO-9: on gregoiremaillard\.com[^>]*-->\n\s*<script id="dt-move">[\s\S]*?<\/script>/, "")
      .replace(/<style>([\s\S]*?)<\/style>/g, (all, css) => "<style>" + css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*\n/g, "\n") + "</style>");
    if (t !== s) writeFileSync(f, t);
  }
})(OUT);

// ── sitemap.xml ──
const head = [
  { loc: SITE + "/", lastmod: lastmod(["turkish.html", "assets/data/turkish/index.json"]) },
  { loc: SITE + "/turkishguide.html", lastmod: lastmod(["turkishguide.html", "assets/data/turkish/index.json"]) },
  { loc: SITE + "/turkishcards.html", lastmod: lastmod(["turkishcards.html"]) },
  { loc: SITE + "/turkishculture.html", lastmod: lastmod(["turkishculture.html", "assets/data/turkish/timeline.json"]) },
  { loc: SITE + "/turkishprivacy.html", lastmod: lastmod(["turkishprivacy.html"]) }
];
// The French edition (FR-PUBLISH): its hub, index, privacy policy, flashcards and Culture page once they have French content
// (until then they say « Bientôt disponible » and are noindex, FR.md 3.5) and every guide written in French; on each page
// that exists in both editions, the hreflang alternates of the two (FR.md 3.2), as xhtml:link (Google's sitemap form of
// hreflang), on the English entry and on the French one. The English entries keep their order; the French ones follow.
const frHead = [];
if (FR_LIVE) {
  const frData = ["assets/data/turkish/fr/index.json", "assets/data/turkish/i18n/fr.json"];
  frHead.push({ loc: SITE + "/fr/", lastmod: lastmod(["fr/turkish.html", ...frData]), en: SITE + "/" },
    { loc: SITE + "/fr/turkishguide.html", lastmod: lastmod(["fr/turkishguide.html", ...frData]), en: SITE + "/turkishguide.html" });
  if (indexFr.flashcards && indexFr.flashcards.count > 0) frHead.push({ loc: SITE + "/fr/turkishcards.html", lastmod: lastmod(["fr/turkishcards.html", ...frData]), en: SITE + "/turkishcards.html" });
  if (indexFr.timeline && indexFr.regions) frHead.push({ loc: SITE + "/fr/turkishculture.html", lastmod: lastmod(["fr/turkishculture.html", "assets/data/turkish/fr/timeline.json"]), en: SITE + "/turkishculture.html" });
  if (existsSync(join(FR, "turkishprivacy.html"))) frHead.push({ loc: SITE + "/fr/turkishprivacy.html", lastmod: lastmod(["fr/turkishprivacy.html"]), en: SITE + "/turkishprivacy.html" });
  const enOf = new Map(head.concat(sitemap).map((x) => [x.loc, x]));
  for (const x of frHead.concat(sitemapFr)) {
    const en = enOf.get(x.en);
    if (!en) throw new Error(`sitemap: ${x.loc} has no English twin ${x.en}`);
    x.alts = en.alts = pair(x.en, x.loc);
  }
}
const urls = head.concat(featurePages, sitemap, wordPages, verbPages, cheatPage ? [cheatPage] : [], frHead, sitemapFr);
const xhtml = urls.some((x) => x.alts);
writeFileSync(join(OUT, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' +
  (xhtml ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : "") + '>\n' +
  urls.map((x) => `  <url><loc>${text(x.loc)}</loc><lastmod>${x.lastmod}</lastmod>` +
    (x.alts ? x.alts.map(([l, h]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${text(h)}"/>`).join("") + "\n  " : "") + "</url>").join("\n") + "\n</urlset>\n");

if (FR_LIVE) console.log(`turkish-static: French edition${FR_PROMOTE ? "" : " (beta: the English pages left as they are)"}: ${writtenFr} guide pages, ${soonFr} not in French yet (noindex), index and hub filled in, ${frHead.length + sitemapFr.length} French URLs in the sitemap`);
console.log(`turkish-static: ${written} guide pages, ${soon} coming-soon pages (noindex), ${wordPages.length} word-list pages, ${verbPages.length} verb pages, the cheat sheet, 404 page, ${shareCards.length} share images on ${tagged} pages, links to /turkish.html made "/" in ${relinked} pages, index and hub filled in, ${featurePages.length} feature pages, llms.txt, sitemap with ${head.length + featurePages.length + sitemap.length + wordPages.length + verbPages.length + 1} URLs`);
