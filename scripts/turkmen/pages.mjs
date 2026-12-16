#!/usr/bin/env node
// Turkmen course: the interface strings of the pages (turkmen/TM-FR.md 4; FR-BUILD-1). No dependencies; Node 18 or later.
//
//   node scripts/turkmen/pages.mjs                 fill the strings into turkmen/*.html from assets/data/turkmen/i18n/en.json,
//                                                  and write the French pages turkmen/fr/*.html (FR-BUILD-2)
//   node scripts/turkmen/pages.mjs --check         exit 1 if a page, English or French, is out of date or a key is missing
//                                                  (test.mjs runs it)
//   node scripts/turkmen/pages.mjs --preview dir [--live]
//                                                  write both editions into dir as turkmen/ holds them (dir/*.html and
//                                                  dir/fr/*.html), for a look; --live as they will be once the edition is
//                                                  out of beta ("_live" true, "_beta" false): the switch and hreflang on the
//                                                  English pages too, the French-browser notice, no noindex
//
// The generator itself is shared with the Turkish course (scripts/courses/pages.mjs, turkish/FR.md 4.5): how the pages
// carry their strings (data-i18n, data-i18n-html, data-i18n-attr, and the keys their scripts read inlined before
// turkmen.js as window.TKM_STRINGS), and what each edition's page holds (TM-FR.md 3: the French head, the switch « EN »,
// noindex while fr.json's "_live" is false; once live, the English pages' switch "FR", beta included; once "_beta" is
// false too, hreflang, the French-browser notice and the hub's redirect). This file is the Turkmen course's configuration. Every line the
// generator adds carries data-tkm-ed, so it can take them out again: a page is never edited by hand there.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makePages } from "../courses/pages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TM = path.join(ROOT, "turkmen");
const FR_DIR = path.join(TM, "fr");

// The French deck's size (assets/data/turkmen/fr/index.json, written by validate.mjs --lang fr --index): while it is 0 the
// French flashcards page only says « Bientôt disponible » (TM-FR.md 5.3), so it stays noindex and has no hreflang
// (3.2: an alternate that points to « Bientôt disponible » is a page search engines would drop). FR-FC-1's --index
// changes the count, and --check then asks for the page to be written again.
export const frDeckSize = () => {
  try { return (JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/turkmen/fr/index.json"), "utf8")).flashcards || {}).count || 0; }
  catch (e) { return 0; }
};

const G = makePages({
  name: "turkmen", spec: "TM-FR.md", root: ROOT, dir: TM, frDir: FR_DIR, writeFrench: true,
  i18n: path.join(ROOT, "assets/data/turkmen/i18n"),
  js: ["assets/js/turkmen.js", "assets/js/turkmen-account.js"],
  // The pages and the key groups their scripts read (TM-FR.md 4.4). 404.html has no script: markup only.
  pages: {
    "index.html": ["common", "core", "account", "hub", "ach", "char"],
    "lesson.html": ["common", "core", "account", "lesson"],
    "guide.html": ["common", "core", "account", "guide"],
    "cards.html": ["common", "core", "account", "cards", "tag", "pos", "form"],
    "404.html": null,
  },
  // The pages that exist in both editions, and their address under https://dailyturkmen.app/ (TM-FR.md 3.1): the hub is
  // the folder itself, as its English canonical is.
  editionPages: { "index.html": "", "lesson.html": "lesson.html", "guide.html": "guide.html", "cards.html": "cards.html" },
  site: "https://dailyturkmen.app/",
  // The order of the groups in the string files.
  groups: ["common", "meta", "core", "account", "hub", "char", "ach", "lesson", "guide", "cards", "tag", "pos", "form", "notfound"],
  keyFile: /^(?:index|lesson|guide|cards|404|privacy)\.html$/,
  global: "TKM_STRINGS", stringsId: "tkm-strings", core: '<script defer src="/assets/js/turkmen.js"></script>',
  ed: "data-tkm-ed", cls: "tkm", storageKey: "tkm:v1:edition",
  // once live, the English pages carry the switch, beta included, so a learner can go both ways (FR-PUBLISH follow-up)
  switchInBeta: true,
  hub: "index.html", betaAfter: 'data-i18n-html="hub.lede.html"', redirect: "fr/index.html",
  // the pages link to each other relatively within turkmen/ (TM-PROJECT.md 3)
  href: (page, fr) => (fr ? "../" : "fr/") + page,
  frLinks: src => {
    // the privacy policy is English until FR-PUBLISH writes turkmen/fr/privacy.html (4.2): link the English one meanwhile
    if (!fs.existsSync(path.join(FR_DIR, "privacy.html"))) src = src.replace(/href="privacy\.html"/g, 'href="../privacy.html" hreflang="en"');
    // Daily Turkish (the header's mark, About, My Profile): its French edition since its FR-PUBLISH (turkish/FR.md 3.3),
    // /fr/turkish.html here, https://dailyturkish.app/fr/ on dailyturkmen.app (scripts/turkmen/static.mjs)
    src = src.replace(/href="\/turkish\.html(?=["#])/g, 'href="/fr/turkish.html');
    return src;
  },
  // what a French page must not keep (--check): a link to the English edition of Daily Turkish
  frForbid: [[/href="\/turkish\.html/, "a link to Daily Turkish in English (turkish/FR.md 3.3: its French edition)"]],
  frHead: src => {
    // the share image with French words on it (FR-PUBLISH, 3.2), once it is in the repo
    if (fs.existsSync(path.join(ROOT, "assets/img/daily-turkmen-share-fr.png"))) src = src.replace(/(<meta property="og:image" content="[^"]*\/daily-turkmen-share)(\.png")/, "$1-fr$2");
    return src;
  },
  // a page with nothing in French yet: the flashcards without a French deck
  soon: page => page === "cards.html" && !frDeckSize(),
  // turkmen/fr/ also holds the French privacy policy and feedback page (FEEDBACK-1), written by hand
  frAllowed: ["privacy.html", "feedback.html", ".DS_Store"],
});

export const { PAGES, EDITION_PAGES, SITE, GROUPS, readStrings, markupKeys, scriptKeys, inlineFor, withInline, fill, extract, strip,
               stateOf, isLive, isBeta, render, problems } = G;

// ── command line ──
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(G.main(process.argv.slice(2)));
