#!/usr/bin/env node
// Turkish course: the interface strings of the pages (turkish/FR.md 4; FR-BUILD-1). No dependencies; Node 18 or later.
//
//   node scripts/turkish/pages.mjs                 fill the strings into turkish*.html from assets/data/turkish/i18n/en.json,
//                                                  and write the French pages fr/turkish*.html (since FR-BUILD-2)
//   node scripts/turkish/pages.mjs --check         exit 1 if a page (English or French) is out of date, a key is missing,
//                                                  or a French page keeps a link to an English course page (test.mjs runs it)
//   node scripts/turkish/pages.mjs --preview dir [--live]
//                                                  write both editions into dir as the site will hold them (dir/turkish*.html
//                                                  and dir/fr/turkish*.html), for a look; --live as they will be once the
//                                                  edition is out of beta ("_live" true, "_beta" false): the switch and
//                                                  hreflang on the English pages too, the French-browser notice, no noindex
//
// The generator itself is shared with the Turkmen course (scripts/courses/pages.mjs, FR.md 4.5). The pages stay single
// sources at the site root, and their text lives in the two string files, assets/data/turkish/i18n/en.json and fr.json:
// markup carries data-i18n="key" (the element's own text), data-i18n-html="key" (its content, as markup) or
// data-i18n-attr="title:key;aria-label:key"; the keys the pages' scripts read (T.t in the page, turkish.js,
// turkish-account.js, turkish-cast.js) are inlined before turkish.js as window.TRK_STRINGS. Pages are edited only at
// the root, strings only in the two JSON files. A French page (FR.md 3, 4.2) is its English page with
// <html lang="fr">, the French strings, its canonical and og:url under https://dailyturkish.app/fr/, og:locale, hreflang,
// the switch « EN » and its links under /fr/; noindex and without the gregoiremaillard.com redirect (dt-move) while
// fr.json's "_live" is false. Every line the generator adds carries data-trk-ed, so it can take them out again (and so
// can the app's build). turkishprivacy.html (by hand at FR-PUBLISH), turkishfeedback.html (FEEDBACK-1; by hand, if a French
// one is wanted) and turkishget.html (none until FR-APP) aren't here.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makePages } from "../courses/pages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FR_DIR = path.join(ROOT, "fr");
const FR_DATA = path.join(ROOT, "assets/data/turkish/fr");

// The French deck's size (assets/data/turkish/fr/index.json, written by validate.mjs --lang fr --index): while it is 0 the
// French flashcards page only says « Bientôt disponible » (FR.md 5.3), so it stays noindex and has no hreflang (3.5).
export const frDeckSize = () => {
  try { return (JSON.parse(fs.readFileSync(path.join(FR_DATA, "index.json"), "utf8")).flashcards || {}).count || 0; }
  catch (e) { return 0; }
};
// The Culture page has nothing in French until fr/timeline.json and fr/regions.json exist (FR-CULTURE, 3.5).
export const frCultureReady = () => fs.existsSync(path.join(FR_DATA, "timeline.json")) && fs.existsSync(path.join(FR_DATA, "regions.json"));

const G = makePages({
  name: "turkish", spec: "FR.md", root: ROOT, dir: ROOT, frDir: FR_DIR, writeFrench: true,
  i18n: path.join(ROOT, "assets/data/turkish/i18n"),
  js: ["assets/js/turkish.js", "assets/js/turkish-account.js", "assets/js/turkish-cast.js"],
  // The pages and the key groups their scripts read (FR.md 4.4). turkish-account.js, on every page, reads its keys by
  // name (account.*, char.*), which inlines them everywhere.
  pages: {
    "turkish.html": ["common", "core", "account", "hub", "ach", "char"],
    "turkishlesson.html": ["common", "core", "account", "lesson", "dlg", "tys", "cast"],
    "turkishguide.html": ["common", "core", "account", "guide"],
    "turkishcards.html": ["common", "core", "account", "cards", "tag", "pos", "form"],
    "turkishculture.html": ["common", "core", "account", "culture"],
  },
  // The pages that exist in both editions, and their address under https://dailyturkish.app/ (FR.md 3.1).
  editionPages: { "turkish.html": "", "turkishlesson.html": "turkishlesson.html", "turkishguide.html": "turkishguide.html", "turkishcards.html": "turkishcards.html", "turkishculture.html": "turkishculture.html" },
  site: "https://dailyturkish.app/",
  // The order of the groups in the string files (FR.md 4.4).
  groups: ["common", "meta", "core", "account", "hub", "char", "ach", "lesson", "dlg", "tys", "cast", "guide", "cards", "culture", "tag", "pos", "form"],
  keyFile: /^(?:turkish\w*|lesson|guide|cards|culture|404|privacy)\.html$/,
  global: "TRK_STRINGS", stringsId: "trk-strings", core: '<script defer src="/assets/js/turkish.js?v=20261214"></script>',
  ed: "data-trk-ed", cls: "trk", storageKey: "trk:v1:edition",
  hub: "turkish.html", betaAfter: 'data-i18n-html="hub.lede.html"', redirect: "/fr/turkish.html",
  // root-absolute addresses: the French page is the English path with /fr in front (FR.md 3.1)
  href: (page, fr) => (fr ? "/" : "/fr/") + page,
  frLinks: (src, page, state) => {
    // every link of the markup to a course page goes to its French page (4.1), but the privacy policy and the feedback page
    // (English until someone writes fr/turkishprivacy.html, at FR-PUBLISH, and fr/turkishfeedback.html) and the
    // get-the-app page (none until FR-APP)
    const english = f => (f === "turkishprivacy.html" || f === "turkishfeedback.html") && !fs.existsSync(path.join(FR_DIR, f));
    src = src.replace(/href="\/(turkish\w*\.html)/g, (m, f) => f === "turkishget.html" || english(f) ? m : `href="/fr/${f}`);
    src = src.replace(/href="\/(turkish(?:privacy|feedback)\.html)"(?![^>]*hreflang)/g, (m, f) => english(f) ? `href="/${f}" hreflang="en"` : m);
    // the sister course's mark: its French edition (3.3)
    src = src.replace(/(<a class="at-tab at-set at-sis" href=")https:\/\/dailyturkmen\.app\/(")/, "$1https://dailyturkmen.app/fr/$2");
    // the move to dailyturkish.app (dt-move, 3.4), and the comment above it: not while the French edition isn't live there
    if (!state.live) src = src.replace(/[ \t]*<!-- SEO-9:[^\n]*-->\n/, "").replace(/[ \t]*<script id="dt-move">[\s\S]*?<\/script>\n/, "");
    return src;
  },
  // what a French page must not keep (--check, FR.md 4.1): a link of the markup to an English course page, and the
  // sister course's English hub
  frForbid: [[/href="\/turkish(?!get|privacy|feedback)\w*\.html/, "a link to an English page (FR.md 4.1)"],
             [/href="https:\/\/dailyturkmen\.app\/"/, "the Daily Turkmen mark points to the English edition (FR.md 3.3)"]],
  // The header bar with the switch (FR.md 3.3, FR-BUILD-2): eight links from 320 to 1,400 px, in both editions. Written into
  // the pages that carry the switch (as a data-trk-ed line), so the English pages stay as they were during the beta.
  // From 360 px the tabs keep 12 px type and 32 px; below, French "Grammaire" and "Flashcards" can't hold both, so (as in
  // the Turkmen edition) the type goes to 11.5 px and the three icons to 28 px, 26 px below 340 px (FR.md 3.3, as built).
  switchStyle: `
    .at-hdr .at-lang { justify-content: center; font-size: 12.5px; font-weight: 650; letter-spacing: .05em; }
    .at-hdr .at-wrap:has(.at-lang) .at-tab { white-space: nowrap; }
    @media (min-width: 768px) and (max-width: 1023px) { .at-hdr .at-wrap:has(.at-lang) .at-tabs { gap: 2px; } }
    @media (max-width: 767px) {
      .at-hdr .at-wrap:has(.at-lang) .at-name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
      .at-hdr .at-wrap:has(.at-lang) .at-home { min-width: 44px; justify-content: center; }
      .at-hdr .at-wrap:has(.at-lang) .at-tabs { margin-left: auto; }
    }
    @media (max-width: 599px) { .at-hdr .at-wrap:has(.at-lang) .at-tab:not(.at-set) { padding: 0 6px; } .at-hdr .at-wrap:has(.at-lang) .at-set { min-width: 42px; } }
    @media (max-width: 479px) {
      .at-hdr .at-wrap:has(.at-lang) { gap: 0; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab:not(.at-set) { padding: 0 4px; }
      .at-hdr .at-wrap:has(.at-lang) .at-set { min-width: 36px; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab[aria-current="page"]::after { left: 4px; right: 4px; }
    }
    @media (max-width: 419px) {
      .at-hdr .at-wrap:has(.at-lang) .at-home { min-width: 36px; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab:not(.at-set) { padding: 0 3px; font-size: 12px; }
      .at-hdr .at-wrap:has(.at-lang) .at-set { min-width: 32px; }
      .at-hdr .at-wrap:has(.at-lang) .at-lang { font-size: 12px; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab[aria-current="page"]::after { left: 3px; right: 3px; }
    }
    @media (max-width: 359px) {
      .at-hdr:has(.at-lang) { --at-m: 4px; }
      .at-hdr .at-wrap:has(.at-lang) .at-home { min-width: 32px; margin-left: -2px; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab:not(.at-set) { padding: 0 2px; font-size: 11.5px; }
      .at-hdr .at-wrap:has(.at-lang) .at-set { min-width: 28px; }
      .at-hdr .at-wrap:has(.at-lang) .at-lang { font-size: 11.5px; }
      .at-hdr .at-wrap:has(.at-lang) .at-tab[aria-current="page"]::after { left: 2px; right: 2px; }
    }
    @media (max-width: 339px) { .at-hdr .at-wrap:has(.at-lang) .at-set { min-width: 26px; } }`,
  // a page with nothing in French yet: the flashcards without a French deck, the Culture page without its timeline
  soon: page => (page === "turkishcards.html" && !frDeckSize()) || (page === "turkishculture.html" && !frCultureReady()),
  frAllowed: ["turkishprivacy.html", "turkishfeedback.html", ".DS_Store"],
});

export const { PAGES, EDITION_PAGES, SITE, GROUPS, readStrings, markupKeys, scriptKeys, inlineFor, withInline, fill, extract, strip,
               stateOf, isLive, isBeta, render, problems } = G;

// ── command line ──
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(G.main(process.argv.slice(2)));
