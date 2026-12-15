// The interface strings of a course's pages, and its French pages (turkish/FR.md 4.1, 4.5; turkmen/TM-FR.md 4). Shared by
// Daily Turkish (scripts/turkish/pages.mjs) and Daily Turkmen (scripts/turkmen/pages.mjs), each a short configuration
// for makePages(); written once in FR-BUILD-1 of the Turkish French edition, from the Turkmen script. No dependencies.
//
// The pages stay single sources. Their text lives in the course's two string files, i18n/en.json and fr.json:
//   - markup carries data-i18n="key" (the element's own text: its one run of text, the child elements kept),
//     data-i18n-html="key" (the element's whole content, as markup) or data-i18n-attr="title:key;aria-label:key";
//   - the keys the page's scripts read (T.t in the page, the course's scripts) are inlined before the course script as
//     <script id="…-strings">window.…_STRINGS = {…};</script>: the page's groups, minus the keys only the markup uses, so
//     each text appears once in a page.
// A key missing from fr.json shows the English string on a French page (validate.mjs --lang fr reports it).
//
// The two editions (TM-FR.md 3, FR.md 3): a French page is its English page with <html lang="fr">, the French strings,
// its canonical and og:url under the course's site + fr/, og:locale, hreflang links to both editions, and the language
// switch in the header bar (« EN »). While fr.json's "_live" is false the French pages are noindex and the English pages
// get nothing. While "_live" and "_beta" are both true the French pages are indexed, the French hub says it's a beta, and
// the English pages still get nothing: they stay byte for byte as they were. Once "_beta" is false too, the English
// pages get the switch ("FR"), the hreflang links, the French-browser notice and, on the hub, the redirect for a browser
// whose stored choice is French. Every line this script adds carries the course's data attribute (data-trk-ed,
// data-tkm-ed), so it can take them out again: a page is never edited by hand there.
import fs from "fs";
import path from "path";

// ── a small HTML scanner: enough for the courses' own pages ──
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW = new Set(["script", "style"]);
export const escText = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const escAttr = s => escText(s).replace(/"/g, "&quot;");
const decode = s => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " }[e]));
const attrOf = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? m[1] : null; };
export const isPlural = v => v && typeof v === "object" && !Array.isArray(v);

// The marked elements of a page: [{ start, openEnd, close, tag, name, text?, html?, attrs? }], close = index of its end tag.
function marked(src, file) {
  const out = [];
  const startRe = /<([a-zA-Z][\w-]*)\b((?:[^<>"]|"[^"]*")*?)(\/?)>/g;
  let m;
  while ((m = startRe.exec(src))) {
    const [tag, name, attrs, selfClose] = m;
    if (RAW.has(name.toLowerCase())) { const end = src.indexOf(`</${name}>`, m.index); startRe.lastIndex = end < 0 ? src.length : end; continue; }
    if (!/\sdata-i18n/.test(attrs)) continue;
    const el = { start: m.index, openEnd: m.index + tag.length, tag, name: name.toLowerCase(), text: attrOf(tag, "data-i18n"), html: attrOf(tag, "data-i18n-html"), attrs: attrOf(tag, "data-i18n-attr") };
    if (el.text || el.html) {
      if (VOID.has(el.name) || selfClose) throw new Error(`${file}: <${name}> with data-i18n has no content`);
      el.close = closeOf(src, el.openEnd, el.name, file);
    }
    out.push(el);
  }
  return out;
}
// The index of the end tag that closes an element whose content starts at `from`.
function closeOf(src, from, name, file) {
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b(?:[^<>"]|"[^"]*")*?(\/?)>/g;
  re.lastIndex = from;
  let depth = 0, m;
  while ((m = re.exec(src))) {
    if (m[0].startsWith("<!--")) continue;
    const [all, closing, n, self] = m, low = n.toLowerCase();
    if (RAW.has(low) && !closing) { const end = src.indexOf(`</${n}>`, re.lastIndex); re.lastIndex = end < 0 ? src.length : end + n.length + 3; continue; }
    if (closing) { if (depth === 0) { if (low !== name) throw new Error(`${file}: </${n}> closes <${name}>`); return m.index; } depth--; }
    else if (!VOID.has(low) && !self) depth++;
  }
  throw new Error(`${file}: <${name}> is never closed`);
}
// The direct text runs of an element's content: [{ from, to }] (positions in src), between its child elements.
function textRuns(src, from, to) {
  const runs = [], re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b(?:[^<>"]|"[^"]*")*?(\/?)>/g;
  re.lastIndex = from;
  let depth = 0, pos = from, m;
  while ((m = re.exec(src)) && m.index < to) {
    if (depth === 0 && m.index > pos) runs.push({ from: pos, to: m.index });
    if (!m[0].startsWith("<!--")) {
      const low = m[2].toLowerCase();
      if (m[1]) depth--; else if (!VOID.has(low) && !m[3]) depth++;
    }
    pos = re.lastIndex;
  }
  if (pos < to) runs.push({ from: pos, to });
  return runs.filter(r => src.slice(r.from, r.to).trim());
}

// The keys a page's markup uses: { key: [kinds] }.
export function markupKeys(src, file) {
  const keys = new Map();
  const add = (k, kind) => { if (!keys.has(k)) keys.set(k, new Set()); keys.get(k).add(kind); };
  for (const el of marked(src, file)) {
    if (el.text) add(el.text, "text");
    if (el.html) add(el.html, "html");
    if (el.attrs) for (const pair of el.attrs.split(";")) { const [, k] = pair.split(":").map(s => s.trim()); if (k) add(k, "attr"); }
  }
  return keys;
}
// A string for markup: plural objects aren't allowed there.
function value(strings, key, file) {
  const v = strings[key];
  if (typeof v !== "string") throw new Error(`${file}: key “${key}” ${v === undefined ? "is not in en.json" : "is a count, which markup can't show"}`);
  return v;
}

// Fills every marked element from `strings` (the English, or the French over the English). Returns the new source.
export function fill(src, strings, file) {
  const els = marked(src, file);
  const edits = [];   // [from, to, text]
  for (const el of els) {
    if (el.attrs) {
      let tag = el.tag;
      for (const pair of el.attrs.split(";")) {
        const [attr, key] = pair.split(":").map(s => s.trim());
        if (!attr || !key) throw new Error(`${file}: data-i18n-attr="${el.attrs}" should read name:key;name:key`);
        const re = new RegExp(`(\\s${attr}=")[^"]*(")`);
        if (!re.test(tag)) throw new Error(`${file}: <${el.name}> has no ${attr} attribute for ${key}`);
        tag = tag.replace(re, (mm, a, b) => a + escAttr(value(strings, key, file)) + b);
      }
      edits.push([el.start, el.openEnd, tag]);
    }
    if (el.html) edits.push([el.openEnd, el.close, value(strings, el.html, file)]);
    else if (el.text) {
      const runs = textRuns(src, el.openEnd, el.close);
      if (runs.length !== 1) throw new Error(`${file}: data-i18n="${el.text}" needs exactly one run of text in its element (found ${runs.length}); use data-i18n-html`);
      const raw = src.slice(runs[0].from, runs[0].to), lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
      edits.push([runs[0].from + lead.length, runs[0].to - trail.length, escText(value(strings, el.text, file))]);
    }
  }
  edits.sort((a, b) => b[0] - a[0]);
  let out = src;
  for (const [a, b, t] of edits) out = out.slice(0, a) + t + out.slice(b);
  return out;
}
// The text a marked element shows today (the English pages' source), to build en.json from the pages.
export function extract(src, file) {
  const out = {};
  for (const el of marked(src, file)) {
    if (el.html) out[el.html] = src.slice(el.openEnd, el.close);
    else if (el.text) {
      const runs = textRuns(src, el.openEnd, el.close);
      if (runs.length === 1) out[el.text] = decode(src.slice(runs[0].from, runs[0].to).trim());
    }
    if (el.attrs) for (const pair of el.attrs.split(";")) { const [attr, key] = pair.split(":").map(s => s.trim()); const v = attrOf(el.tag, attr); if (v !== null) out[key] = decode(v); }
  }
  return out;
}

// Inserts `lines` before the line that holds `at` (a string or a regex), with that line's indent.
function before(src, at, lines, file) {
  const m = typeof at === "string" ? { index: src.indexOf(at) } : at.exec(src);
  if (!m || m.index < 0) throw new Error(`${file}: no ${at} to put the edition's lines before`);
  const start = src.lastIndexOf("\n", m.index) + 1, ind = src.slice(start).match(/^[ \t]*/)[0];
  return src.slice(0, start) + lines.map(l => ind + l + "\n").join("") + src.slice(start);
}
// Inserts `lines` after the line that holds `at`.
function after(src, at, lines, file) {
  const i = src.indexOf(at);
  if (i < 0) throw new Error(`${file}: no ${at} to put the edition's lines after`);
  const start = src.lastIndexOf("\n", i) + 1, end = src.indexOf("\n", i) + 1, ind = src.slice(start).match(/^[ \t]*/)[0];
  return src.slice(0, end) + lines.map(l => ind + l + "\n").join("") + src.slice(end);
}

export const isLive = fr => fr && fr._live === true;
export const isBeta = fr => fr && fr._beta === true;
// The edition's state (TM-FR.md 3.4, FR.md 3.5): `live`, the French pages are indexed; `promote`, the English pages link
// to them (switch, hreflang, notice, redirect); `beta`, the French hub says « Version bêta ». From fr.json, unless `live`
// is given: true is the edition out of beta, false the edition before FR-PUBLISH.
export const stateOf = (fr, live) => live === undefined
  ? { live: isLive(fr), promote: isLive(fr) && !isBeta(fr), beta: isBeta(fr) }
  : { live: !!live, promote: !!live, beta: false };

// makePages(cfg) → the course's generator. cfg:
//   name            the course's scripts folder ("turkish", "turkmen"), for messages
//   root, dir       the repo root, and the folder of the English pages (the root itself for Daily Turkish)
//   frDir           the folder of the French pages; writeFrench: whether the generator writes them yet (else --preview only)
//   i18n            the folder of en.json and fr.json; js: the course scripts whose keys count
//   pages           { file: [groups] | null }: the pages and the key groups their scripts read (null: markup only)
//   editionPages    { file: address under site } for the pages that exist in both editions; site: the course's address
//   groups          the order of the groups in the string files; keyFile: a literal that names a file, not a key
//   global, stringsId, core   window.…_STRINGS, the inline script's id, and the course script's tag
//   ed, cls         the data attribute of the edition's lines (data-trk-ed), and the class prefix (trk → trk-beta)
//   storageKey      localStorage key of the stored choice (the hub's redirect reads it)
//   hub             the hub's file; betaAfter: the marker after which the beta line goes
//   href(page, fr)  the switch's link from a page of one edition to the other; redirect: the French hub's address
//   frLinks(src, page, state), frHead(src, page, state)  course rules for a French page: its links, its head
//   soon(page)      a page with nothing in French yet: noindex in French, no hreflang (FR.md 3.5, TM-FR.md 3.2)
//   switchInBeta    the English pages get the switch once the French edition is live, during the beta too (Daily Turkmen
//                   since its FR-PUBLISH); without it they stay as they were until the end of the beta (FR.md 3.5)
//   frAllowed       file names allowed in frDir besides the generated pages
//   switchStyle     CSS for the header bar with the switch in it, written as one <style> line after the page's first
//                   <style> block wherever the switch goes (Daily Turkish, FR-BUILD-2: so the English pages stay byte for
//                   byte as they were until they get the switch too); without it the pages carry their own rules (Daily
//                   Turkmen, under .at-wrap:has(.at-lang))
//   frForbid        [[regex, message]]: what must not be left in a French page, its edition's own lines (the switch) aside;
//                   --check fails on it
export function makePages(cfg) {
  const { root: ROOT, dir: DIR, frDir: FR_DIR, i18n: I18N } = cfg;
  const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
  const JS = cfg.js.map(f => path.join(ROOT, f));
  const PAGES = cfg.pages, EDITION_PAGES = cfg.editionPages, SITE = cfg.site, GROUPS = cfg.groups;
  const ED = cfg.ed;

  const readStrings = lang => {
    const f = path.join(I18N, lang + ".json");
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  };

  // The keys the scripts name: every string literal that reads like a key of a group ("hub.wall.h"; T.t(a ? "x.y" : "x.z")
  // included). Keys built at run time ("ach." + id + ".name") are covered by their page's groups.
  const KEY_LITERAL = new RegExp(`"((?:${GROUPS.join("|")})\\.[\\w.-]*[\\w-])"`, "g");
  function scriptKeys(text) {
    const keys = new Set();
    for (const m of text.matchAll(KEY_LITERAL)) if (!cfg.keyFile.test(m[1])) keys.add(m[1]);   // not a page's file name
    return keys;
  }
  const inlineRe = new RegExp(`window\\.${cfg.global} = `);
  const scriptsOf = src => [...src.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => !inlineRe.test(s)).join("\n");

  // The strings inlined into a page: the page's groups, minus the keys only its markup uses, plus any other key its scripts
  // read (a page that sets document.title from a meta key).
  function inlineFor(page, src, strings, file) {
    const groups = PAGES[page];
    if (!groups) return null;
    const mk = markupKeys(src, file), used = scriptKeys(scriptsOf(src) + "\n" + JS.map(f => fs.readFileSync(f, "utf8")).join("\n"));
    const out = {};
    for (const k of Object.keys(strings)) {
      if (k.startsWith("_") || (!groups.includes(k.split(".")[0]) && !used.has(k))) continue;
      if (mk.has(k) && !used.has(k)) continue;
      if (k.startsWith("common.edition.") && !used.has(k)) continue;   // the switch and the notice: this script writes them
      out[k] = strings[k];
    }
    return out;
  }
  const TAG = new RegExp(`<script id="${cfg.stringsId}">[^\\n]*<\\/script>\\n\\s*`);
  function withInline(src, obj, file) {
    src = src.replace(TAG, "");
    if (!obj) return src;
    const i = src.indexOf(cfg.core);
    if (i < 0) throw new Error(`${file}: no ${cfg.core}`);
    const json = JSON.stringify(obj).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    const indent = src.slice(src.lastIndexOf("\n", i) + 1, i);
    return src.slice(0, i) + `<script id="${cfg.stringsId}">window.${cfg.global} = ${json};</script>\n` + indent + src.slice(i);
  }

  // Every line edition() adds carries the course's attribute, on its own line: strip() takes them all out again.
  const ED_LINE = new RegExp(`^[ \\t]*<[^\\n]*\\s${ED}(?:[\\s=>])[^\\n]*\\n`, "gm");
  const strip = src => src.replace(ED_LINE, "");
  // The hub's redirect (3.3): opened from outside the site by a browser whose stored choice is French, the English hub
  // replaces itself with the French one. The switch stores the choice before it leaves, so it never bounces.
  const REDIRECT = `<script ${ED}>try{if(localStorage.getItem("${cfg.storageKey}")==="fr"&&!(document.referrer&&new URL(document.referrer).host===location.host))location.replace("${cfg.redirect}"+location.search+location.hash)}catch(e){}</script>`;
  // The page in its edition: the head, the switch, the notice. `strings` are the edition's (French over English); `state`
  // as stateOf() gives it.
  function edition(src, page, lang, strings, state, file) {
    const { promote, beta } = state;
    const fr = lang === "fr", other = fr ? "en" : "fr";
    // a page with nothing in French yet stays as before FR-PUBLISH, on its own: the French one noindex, and neither
    // edition's has hreflang links once live
    const soon = !!(cfg.soon && cfg.soon(page)), live = state.live && !(fr && soon), linked = fr ? !(soon && state.live) : promote && !soon;
    const url = l => SITE + (l === "fr" ? "fr/" : "") + EDITION_PAGES[page];
    const head = [];
    if (fr) {
      for (const [re, name] of [[/(<link rel="canonical" href=")([^"]*)(")/, "canonical"], [/(<meta property="og:url" content=")([^"]*)(")/, "og:url"]]) {
        const m = re.exec(src);
        if (!m) throw new Error(`${file}: no ${name}`);
        if (m[2] !== url("en")) throw new Error(`${file}: its ${name} is ${m[2]}, not ${url("en")}`);
        src = src.replace(re, (all, a, b, c) => a + url("fr") + c);
      }
      if (cfg.frLinks) src = cfg.frLinks(src, page, state);
      if (!live && !/<meta name="robots" content="noindex">/.test(src)) head.push(`<meta name="robots" content="noindex" ${ED}>`);
      head.push(`<meta property="og:locale" content="fr_FR" ${ED}>`);
      if (cfg.frHead) src = cfg.frHead(src, page, state);
    }
    if (linked) {
      head.push(`<link rel="alternate" hreflang="en" href="${url("en")}" ${ED}>`,
                `<link rel="alternate" hreflang="fr" href="${url("fr")}" ${ED}>`,
                `<link rel="alternate" hreflang="x-default" href="${url("en")}" ${ED}>`);
    }
    if (!fr && promote && page === cfg.hub) head.push(REDIRECT);
    if (head.length) src = after(src, '<link rel="canonical" href="', head, file);
    if (fr || promote || (cfg.switchInBeta && state.live && !soon)) {
      // The switch (3.3): two letters in the header bar, before the sister course's mark. Its href is the same page in
      // the other edition; the course script adds the query and the hash, and stores the choice, when it's used.
      // With cfg.switchInBeta, the English pages carry it as soon as the French edition is live, beta included, so a
      // learner can go both ways; the hreflang links, the notice and the redirect still wait for the end of the beta.
      const href = cfg.href(page, fr), name = escAttr(value(strings, "common.edition.switchName", file));
      src = before(src, '<a class="at-tab at-set at-sis"', [`<a class="at-tab at-set at-lang" href="${href}" hreflang="${other}" lang="${other}" aria-label="${name}" title="${name}" ${ED}="${other}">${escText(value(strings, "common.edition.switch", file))}</a>`], file);
      if (cfg.switchStyle) src = after(src, "</style>", [`<style ${ED}>${cfg.switchStyle.replace(/\s*\n\s*/g, " ").trim()}</style>`], file);
    }
    if (fr && beta && page === cfg.hub) {
      // The beta line (FR-PUBLISH): under the French hub's lede, while fr.json's "_beta" is true.
      src = after(src, cfg.betaAfter, [`<p class="${cfg.cls}-beta" style="margin:10px 0 0;font-size:13.5px;line-height:1.45;color:var(--muted)" ${ED}="beta">${escText(value(strings, "common.edition.beta", file))}</p>`], file);
    }
    if (!fr && promote) {
      // The notice for a browser whose first language is French (3.3), hidden until the course script shows it; in
      // French, as the page it links to.
      const note = `<div class="${cfg.cls}-ed-note" lang="fr" hidden ${ED}="note"><a href="${cfg.href(page, false)}" hreflang="fr" ${ED}="fr">${escText(value(strings, "common.edition.notice", file))}</a><button type="button" aria-label="${escAttr(value(strings, "common.edition.noticeClose", file))}" ${ED}-x>×</button></div>`;
      src = before(src, /<main\b/, [note], file);
    }
    return src;
  }

  // A page in one edition: English from en.json; French from fr.json over en.json, with <html lang="fr"> and the French
  // head. `live` defaults to fr.json's "_live" and "_beta" (stateOf).
  function render(page, src, lang, en = readStrings("en"), fr = readStrings("fr"), live) {
    const file = rel(path.join(DIR, page));
    const strings = lang === "fr" ? { ...en, ...Object.fromEntries(Object.entries(fr).filter(([k]) => !k.startsWith("_"))) } : en;
    let out = fill(strip(src), strings, file);
    out = withInline(out, inlineFor(page, out, strings, file), file);
    if (page in EDITION_PAGES) out = edition(out, page, lang, strings, stateOf(fr, live), file);
    if (lang === "fr") out = out.replace(/<html lang="en">/, '<html lang="fr">');
    return out;
  }

  // Checks shared by --check and test.mjs: every key used exists in en.json; returns a list of problems.
  function problems() {
    const en = readStrings("en"), out = [];
    if (!Object.keys(en).length) return [`${rel(path.join(I18N, "en.json"))} is missing or empty`];
    for (const k of Object.keys(en)) {
      const v = en[k];
      if (!GROUPS.includes(k.split(".")[0]) && !k.startsWith("_")) out.push(`en.json: key “${k}” is in no group (${GROUPS.join(", ")})`);
      if (isPlural(v) && (typeof v.one !== "string" || typeof v.other !== "string")) out.push(`en.json: count “${k}” needs “one” and “other”`);
      else if (!isPlural(v) && typeof v !== "string") out.push(`en.json: “${k}” should be a string or { one, other }`);
    }
    const files = Object.keys(PAGES).map(p => path.join(DIR, p));
    for (const f of files.concat(JS)) {
      const text = fs.readFileSync(f, "utf8");
      for (const k of scriptKeys(/\.html$/.test(f) ? scriptsOf(text) : text)) if (!(k in en)) out.push(`${rel(f)}: script reads “${k}”, which is not in en.json`);
      if (/\.html$/.test(f)) for (const k of markupKeys(text, rel(f)).keys()) if (!(k in en)) out.push(`${rel(f)}: markup uses “${k}”, which is not in en.json`);
    }
    return out;
  }

  // The command line: fill, --check, --preview dir [--live].
  function main(args) {
    const check = args.includes("--check"), pi = args.indexOf("--preview");
    const preview = pi >= 0 ? path.resolve(args[pi + 1] || "") : null, liveOpt = args.includes("--live");
    const en = readStrings("en"), fr = readStrings("fr");
    const bad = problems();
    let changed = 0;
    const write = (f, text) => {
      const now = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
      if (now === text) return;
      changed++;
      if (check) bad.push(`${rel(f)} is ${now === null ? "missing" : "out of date"}: run node scripts/${cfg.name}/pages.mjs`);
      else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
    };
    for (const page of Object.keys(PAGES)) {
      const f = path.join(DIR, page), src = fs.readFileSync(f, "utf8");
      try {
        write(f, render(page, src, "en", en, fr));
        if (cfg.writeFrench && page in EDITION_PAGES) {
          const out = render(page, src, "fr", en, fr);
          for (const [re, msg] of cfg.frForbid || []) { const m = strip(out).match(re); if (m) bad.push(`${rel(path.join(FR_DIR, page))}: ${msg} (${m[0]})`); }
          write(path.join(FR_DIR, page), out);
        }
        if (preview) {
          const live = liveOpt ? true : undefined;
          fs.mkdirSync(path.join(preview, "fr"), { recursive: true });
          fs.writeFileSync(path.join(preview, page), render(page, src, "en", en, fr, live));
          if (page in EDITION_PAGES) fs.writeFileSync(path.join(preview, "fr", page), render(page, src, "fr", en, fr, live));
        }
      } catch (e) { bad.push(e.message); }
    }
    // the French folder holds the generated pages, and the French privacy policy once FR-PUBLISH writes it by hand
    if (cfg.writeFrench && fs.existsSync(FR_DIR)) for (const name of fs.readdirSync(FR_DIR)) {
      if (!(name in EDITION_PAGES) && !cfg.frAllowed.includes(name)) bad.push(`${rel(path.join(FR_DIR, name))}: not a page this script writes (${cfg.spec} 4.2)`);
    }
    for (const b of bad) console.log("ERROR  " + b);
    console.log(check ? `pages.mjs --check: ${bad.length ? bad.length + " problem(s)" : `every page is up to date${cfg.writeFrench ? ", English and French" : ""}`}.`
      : `pages.mjs: ${changed} page(s) written${isLive(fr) ? (isBeta(fr) ? " (French live as a beta: the English pages unchanged)" : "") : cfg.writeFrench ? " (French not live: noindex)" : ""}${preview ? `, preview in ${preview}${liveOpt ? " (as if live)" : ""}` : ""}${bad.length ? `, ${bad.length} problem(s)` : ""}.`);
    return bad.length ? 1 : 0;
  }

  return { PAGES, EDITION_PAGES, SITE, GROUPS, readStrings, markupKeys, scriptKeys, inlineFor, withInline, fill, extract, strip,
           stateOf, isLive, isBeta, render, problems, main, rel };
}
