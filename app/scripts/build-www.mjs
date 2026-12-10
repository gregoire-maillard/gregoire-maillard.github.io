// Builds app/www, the web content of the Daily Turkish iOS app, from the website's own files.
//
// The website stays the source of truth: nothing in the repo root is changed. This script copies
// the same files the dailyturkish.app mirror uses (.github/workflows/sync-dailyturkish.yml, keep the
// two lists in step; one exception: the Culture page, turkishculture.html, and its data stay out of the app
// while Grégoire keeps the page on pause, PROJECT.md APP-7), then, in the copies only:
//   - makes turkish.html the start page (index.html), as the mirror does;
//   - removes the Google tag snippet from every page, the privacy page too (no analytics in the app, and it works offline);
//   - flags every page with <html data-app="ios">: turkish.js reads it as TRK.app, so the pages say "on this iPhone",
//     sign in with email and password only (APP-9) and get the app's bottom tab bar (src/turkish-app.js);
//   - copies the sign-in library (app/vendor, APP-9), which turkish-account.js loads only when someone signs in;
//   - adds the app-only scripts after turkish-account.js: Capacitor's runtime, the Local
//     Notifications plugin and src/turkish-app.js (reminder, Export/Import, haptics, keyboard; the other
//     plugins are reached through Capacitor's runtime, so they need no script of their own);
//   - draws every page edge to edge: viewport-fit=cover, and src/turkish-app.css (notch, home indicator)
//     linked at the end of the <head> (APP-4);
//   - leaves out "Buy me a Turkish coffee" (the footer line and the About section): App Review wants tips
//     through in-app purchase (APP-4);
//   - leaves out the invitations to get the app (GETAPP-1): the script assets/js/turkish-getapp.js (not in FILES)
//     and the About section's slot for it;
//   - leaves out the French edition until FR-APP (turkish/FR.md 13): the French tree assets/data/turkish/fr/ and the
//     interface strings assets/data/turkish/i18n/ (the pages carry theirs inline), and every line of the website's
//     language switch (marked data-trk-ed by scripts/turkish/pages.mjs); the build fails if a link to /fr/ is left;
//   - leaves out of the course, or rewords, what would keep the App Store age rating above 4+: alcohol, tobacco,
//     drugs, swearing, weapons and violence, and the darker passages of the history interludes. The rules, each
//     with the exact text it expects, are in content-4plus.mjs; content-filter.mjs applies them, recounts
//     index.json and fails the build when a rule no longer matches or a new such word appears (APP-6);
//   - then checks that no Google tag or coffee link is left and that every local file a page refers to is in www.
// Run with `npm run build` (or `npm run sync` to also copy into the Xcode project).

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { filterCourse } from "./content-filter.mjs";

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = resolve(APP, "..");
const OUT = join(APP, "www");

const FILES = [
  "turkish.html", "turkishcards.html", "turkishguide.html", "turkishlesson.html", "turkishprivacy.html",
  "assets/js/course-i18n.js", "assets/js/turkish.js", "assets/js/turkish-account.js", "assets/js/turkish-cast.js",
  "assets/data/turkish", "assets/fonts",
  "assets/img/favicon.png", "assets/img/ataturk.png", "assets/img/ataturk.webp",
  "assets/img/daily-turkish-favicon.svg", "assets/img/daily-turkish-favicon.png",
  "assets/img/daily-turkish-apple-touch-icon.png", "assets/img/daily-turkish-logo.svg",
  "stylesheets/styles.css",
];
// Paused for the app (APP-7): the Culture page's data, copied with assets/data/turkish, is removed again.
const PAUSED_DATA = ["assets/data/turkish/timeline.json", "assets/data/turkish/regions.json"];
const PAGES = ["turkish.html", "turkishcards.html", "turkishguide.html", "turkishlesson.html"];

// App-only scripts: [file in www, source]
const APP_SCRIPTS = [
  ["assets/js/app/capacitor.js", "node_modules/@capacitor/core/dist/capacitor.js"],
  ["assets/js/app/local-notifications.js", "node_modules/@capacitor/local-notifications/dist/plugin.js"],
  ["assets/js/app/turkish-app.js", "src/turkish-app.js"],
];
// Loaded on demand, not linked from the pages: the sign-in library turkish-account.js asks for in the app (APP-9),
// the same version as the website's CDN copy, kept in app/vendor so the app downloads no code. [file in www, source]
const APP_LIBS = [["assets/js/app/supabase.js", "vendor/supabase-2.117.3.umd.js"]];
// App-only stylesheet, linked from every page's <head>: [file in www, source]
const APP_CSS = ["assets/css/app/turkish-app.css", "src/turkish-app.css"];

// Left out of assets/data/turkish (turkish/FR.md 13.2): the French tree, not filtered for 4+ yet and English-only in the
// app until FR-APP, and the interface strings, which the pages already carry inline.
const SKIP = new Set(["assets/data/turkish/fr", "assets/data/turkish/i18n"].map((p) => join(SITE, p)));

// A plain recursive copy (fs.cpSync's native directory copy fails on some mounted folders).
function cp(from, to) {
  if (statSync(from).isDirectory()) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) if (name !== ".DS_Store" && !SKIP.has(join(from, name))) cp(join(from, name), join(to, name));
  } else {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
}

function fail(msg) { console.error("build-www: " + msg); process.exit(1); }

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const p of FILES) {
  const from = join(SITE, p);
  if (!existsSync(from)) { console.warn("build-www: skipped missing " + p); continue; }
  cp(from, join(OUT, p));
}
for (const p of PAUSED_DATA) rmSync(join(OUT, p), { force: true });
for (const [to, from] of [...APP_SCRIPTS, ...APP_LIBS, APP_CSS]) {
  const src = join(APP, from);
  if (!existsSync(src)) fail(from + " not found (run npm install in app/)");
  cp(src, join(OUT, to));
}

// The course for a 4+ age rating (APP-6): only the copies in www change.
const filtered = filterCourse(OUT, fail);

const GTAG = /<!-- Google tag \(gtag\.js\) -->\s*<script async src="https:\/\/www\.googletagmanager\.com[^"]*"><\/script>\s*<script>[\s\S]*?<\/script>\s*/;
const ACCOUNT = /(<script defer src="\/assets\/js\/turkish-account\.js"><\/script>)/;
const HTML_TAG = /<html(?![^>]*data-app)([^>]*)>/;
const VIEWPORT = /(<meta name="viewport" content=")([^"]*)(")/;
const HEAD_END = /(\s*)<\/head>/;
const COFFEE_FOOT = /\s*<footer class="dt-foot">[\s\S]*?buymeacoffee[\s\S]*?<\/footer>/;
const COFFEE_ABOUT = /<h2>Support Daily Turkish<\/h2>[\s\S]*?buymeacoffee[\s\S]*?<\/p>\s*(?=<h2>)/;
const GETAPP = /\s*<script defer src="\/assets\/js\/turkish-getapp\.js"><\/script>/;
const SISTER = /\s*<a class="at-tab at-set at-sis" href="https:\/\/dailyturkmen\.app\/"[^>]*>[\s\S]*?<\/a>/;   // the header's link to Daily Turkmen (website only)
const GETAPP_ABOUT = /\s*<div id="getapp-about"><\/div>(?:<!--[\s\S]*?-->)?/;
// The French edition's lines on the English pages (the switch, hreflang, the French-browser notice, the hub's redirect):
// scripts/turkish/pages.mjs writes each on a line of its own, marked data-trk-ed (FR.md 4.1, 13.2). The app is English.
const EDITION = /^[ \t]*<[^\n]*\sdata-trk-ed(?:[\s=>])[^\n]*\n/gm;
// The first opening of the day (APP-9d): a red screen with the logo for about a second, then it fades (the look is
// in src/turkish-app.css). Inline in the hub's <head>, so it covers the page from the first paint; turkish-app.js
// calls window.TRKSplash() again when the app comes back to the foreground on a new day.
const SPLASH = "<script>window.TRKSplash=function(){try{var d=new Date(),k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),h=document.documentElement;" +
  "if(localStorage.getItem('trk:app:splash')===k)return;localStorage.setItem('trk:app:splash',k);h.classList.remove('app-splash-out');h.classList.add('app-splash');" +
  "setTimeout(function(){h.classList.add('app-splash-out')},1000);setTimeout(function(){h.classList.remove('app-splash','app-splash-out')},1500)}catch(e){}};window.TRKSplash();</script>";
const tags = APP_SCRIPTS.map(([to]) => '<script defer src="/' + to + '"></script>').join("\n    ");

// Every page of the app, the privacy page included: no Google tag, and <html data-app="ios">, the flag
// turkish.js reads as TRK.app ("on this iPhone"; PROJECT.md APP-3, APP-9). The course pages
// also get the app-only scripts.
const HTML = readdirSync(OUT).filter((f) => f.endsWith(".html"));
for (const page of HTML) {
  const file = join(OUT, page);
  let html = readFileSync(file, "utf8");
  if (/googletagmanager\.com/.test(html)) {
    if (!GTAG.test(html)) fail(page + ": Google tag snippet not found, update GTAG in build-www.mjs");
    html = html.replace(GTAG, "");
  }
  if (!HTML_TAG.test(html)) fail(page + ": no <html> tag to flag");
  html = html.replace(HTML_TAG, '<html$1 data-app="ios">');
  // Edge to edge, with the app's stylesheet keeping clear of the notch and the home indicator (APP-4).
  if (!VIEWPORT.test(html)) fail(page + ": no viewport meta tag, update VIEWPORT in build-www.mjs");
  // No zooming (APP-9c): iOS zooms in on a focused field with text under 16 px, and a zoomed page drifts
  // sideways and up under the fixed tab bar.
  html = html.replace(VIEWPORT, (m, a, c, z) => a + (/viewport-fit=/.test(c) ? c : c + ", viewport-fit=cover") + (/maximum-scale=/.test(c) ? "" : ", maximum-scale=1") + z);
  if (!HEAD_END.test(html)) fail(page + ": no </head>");
  html = html.replace(HEAD_END, '$1  <link rel="stylesheet" href="/' + APP_CSS[0] + '">' + (page === "turkish.html" ? "$1  " + SPLASH : "") + '$1</head>');
  // No tip jar in the app (APP-4).
  html = html.replace(COFFEE_FOOT, "").replace(COFFEE_ABOUT, "");
  // No invitation to get the app inside the app (GETAPP-1).
  html = html.replace(GETAPP, "").replace(GETAPP_ABOUT, "");
  // No link to the Turkmen course in the app (APP-7): the header's Daily Turkmen mark is for the website.
  html = html.replace(SISTER, "");
  // No French edition in the app until FR-APP (FR.md 13.1): its lines go.
  html = html.replace(EDITION, "");
  if (PAGES.includes(page)) {
    if (!ACCOUNT.test(html)) fail(page + ": turkish-account.js script tag not found, update ACCOUNT in build-www.mjs");
    html = html.replace(ACCOUNT, "$1\n    " + tags);
  }
  writeFileSync(file, html);
}
cp(join(OUT, "turkish.html"), join(OUT, "index.html"));

// Checks on the result: no analytics left, and every local file a page loads or links to is in www
// (a new script such as turkish-morph.js, a font or an icon added to a page but not to FILES fails here).
const missing = [];
for (const page of readdirSync(OUT).filter((f) => f.endsWith(".html"))) {
  const html = readFileSync(join(OUT, page), "utf8");
  if (/googletagmanager\.com|gtag\('config'/.test(html)) fail(page + ": the Google tag is still there");
  if (/data-trk-ed/.test(html)) fail(page + ": a line of the website's language switch is still there, update EDITION in build-www.mjs");
  if (/(?:href|src)="\/fr\//.test(html)) fail(page + ": a link to the French edition (/fr/) is left: the app is English until FR-APP");
  if (/href="[^"]*buymeacoffee/.test(html)) fail(page + ": a Buy me a coffee link is still there, update COFFEE_FOOT / COFFEE_ABOUT in build-www.mjs");
  if (/src="[^"]*turkish-getapp|id="getapp-about"|apps\.apple\.com\/app/.test(html)) fail(page + ": an invitation to get the app is still there, update GETAPP / GETAPP_ABOUT in build-www.mjs");
  if (!/viewport-fit=cover/.test(html) || !html.includes(APP_CSS[0])) fail(page + ": viewport-fit=cover or the app stylesheet is missing");
  if (!/<html[^>]*data-app="ios"/.test(html)) fail(page + ": <html data-app> missing");
  const refs = [...html.matchAll(/(?:src|href)="(\/[^"]*)"/g), ...html.matchAll(/url\(\s*["']?(\/[^)"']+)/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (ref.startsWith("//")) continue;
    let path = decodeURI(ref.replace(/[?#].*$/, "")).slice(1);
    if (path === "" || path.endsWith("/")) path += "index.html";
    if (!existsSync(join(OUT, path))) missing.push(page + " → /" + path);
  }
  if (/EMAIL_TODO/.test(html)) console.warn("build-www: " + page + " still has the EMAIL_TODO placeholder (contact email)");
}
// Nothing in the app may open the paused Culture page (APP-7) or the Turkmen course: no file, no link in a page,
// a script or the course data (page links, Markdown links, C.PAGES.culture used in a script).
if (existsSync(join(OUT, "turkishculture.html"))) fail("turkishculture.html is in www (the Culture page is paused in the app)");
const banned = [];
(function scan(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    if (!/\.(html|js|json|css)$/.test(e.name)) continue;
    let s = readFileSync(p, "utf8"), rel = p.slice(OUT.length + 1);
    // The sign-in hand-off between the two courses (HANDOFF-1) names Daily Turkmen's host, not a link: it only acts on a
    // click on the website's header link to the other course, which the app doesn't have (SISTER above). Its two lines
    // are set aside, word for word, so that any other mention of Daily Turkmen in that file still stops the build.
    if (rel === "assets/js/turkish-account.js") s = s.replace("  // dailyturkish.app and dailyturkmen.app use the same accounts,", "")
      .replace('  var SISTER_HOSTS = ["dailyturkish.app", "dailyturkmen.app", "gregoiremaillard.com", "www.gregoiremaillard.com"];', "");
    if (/turkishculture/.test(s.replace(/culture: (?:PREFIX \+ )?"\/turkishculture\.html"/, ""))) banned.push(rel + ": turkishculture");
    if (/PAGES\.culture|PAGES\[["']culture["']\]/.test(s)) banned.push(rel + ": PAGES.culture");
    // The privacy policy may name Daily Turkmen (the shared profile; it opens in Safari): only the course stays clear of it.
    if (rel !== "turkishprivacy.html" && /(?:href|src)\s*=\s*["'][^"']*turkmen|\]\([^)]*turkmen|["'(]\/?turkmen\/|dailyturkmen/i.test(s)) banned.push(rel + ": a Turkmen course link");
  }
})(OUT);
if (banned.length) fail("links the app must not have (APP-7):\n  " + banned.join("\n  "));
if (missing.length) fail("files the pages use but www lacks (add them to FILES and to sync-dailyturkish.yml):\n  " + [...new Set(missing)].join("\n  "));

let count = 0;
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(join(d, e.name)) : count++; })(OUT);
console.log("build-www: www/ ready, " + count + " files; course for 4+: " + filtered.cards + " cards (" + filtered.dropped.cards + " left out), " +
  filtered.lessons + " lessons, " + filtered.exercises + " exercises (" + filtered.dropped.exercises + " left out), " + filtered.edits + " edits");
