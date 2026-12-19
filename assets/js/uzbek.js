/* © 2026 Grégoire Maillard. All rights reserved. Not open source: see /LICENSE.txt */
/* Uzbek A1 → B2 (Daily Uzbek, /uzbek/): the one shared script, see uzbek/UZ-PROJECT.md. Forked from
   assets/js/turkmen.js in UZ-BUILD-1; it never loads a Turkish or Turkmen file, nor assets/js/course-i18n.js, which the
   two sisters share, so the other two courses can change without breaking this one (UZ-PROJECT.md 2).

   Loaded by every page of the course with <script defer src="/assets/js/uzbek.js"></script>; it exposes
   window.UZB. In Node, require() returns the same object, which scripts/uzbek/test.mjs uses to test the
   answer checker, the spelling layer and the flashcard scheduler.

   UZB has the members of Daily Turkmen's TKM (turkmen/TM-PROJECT.md 6.7) renamed for Uzbek (UZ-PROJECT.md 6.7):
   uzLower, uzUpper and uzRich for tkLower, tkUpper and tkRich (plain case mapping: Uzbek has no dotted and dotless i
   pair); card directions uz-en and en-uz; an achievement's Uzbek name in `uz`; the CSS classes uzb-nw, uzb-seg and
   uzb-soon. It adds the spelling layer of UZ-PROJECT.md 7.1: spell(text, "2027" | "1995"), the mechanical conversion
   both ways; spelling() and setSpelling(v), the display setting (localStorage uzb:v1:spelling, outside the progress
   and its export); show(text), an Uzbek string as the setting shows it; fold(text), the checker's spelling fold;
   bare(text), the four marked letters without their marks; and joinParticle(), the checker's joining of -mi typed apart.

   English only for now (UZ-PROJECT.md 2). Interface strings come from assets/data/uzbek/i18n/en.json, which the pages
   inline as window.UZB_STRINGS (UZ-BUILD-2); UZB.t(key, vars) reads them (in Node, the file itself). The strings helper
   is the sisters' (course-i18n.js), forked here in English only, so a French edition can follow as it did for them.

     1. Constants (PROJECT.md 6, UZ-PROJECT.md 6)
     2. Helpers: escaping, learning days, Uzbek case; interface strings
     3. The spelling: 2027 and 1995, the setting, the checker's fold (UZ-PROJECT.md 7.1, 6.4)
     4. Inline markup renderer, in the chosen spelling (5.1, UZ-PROJECT.md 5.0)
     5. Answer checker (UZ-PROJECT.md 6.4)
     6. Data loading through index.json and its ?v= version (3, 5.10)
     7. The path: order, unlocking, what comes next (6.1)
     8. Progress: defaults, XP, streak, mistakes, export file checks (5.9, 6.3)
     9. Progress store: localStorage, or memory when it is unavailable (3, 5.9)
    10. Flashcard scheduler: Anki SM-2 with Anki's default settings, the daily session with undo, suspending,
        and the statistics of the flashcards page (6.6), as in the sister courses
    11. Typed input (6.5); no speech (UZ-PROJECT.md 2)
    12. Analytics: the two allowed events (3)

   No dependencies, no build step. Typed answers never leave the page. */
(function (root, factory) {
  var UZB = factory(root);
  if (typeof module === "object" && module.exports) module.exports = UZB;
  if (root && root.document) root.UZB = UZB;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";

  // ───────────────────────────── 1. constants ─────────────────────────────
  var C = {
    EDITION: "en",         // the learner's language: English only for now (UZ-PROJECT.md 2)
    LOCALE: "en-CA",       // numbers and dates, as on the sisters' English pages
    DATA: "/assets/data/uzbek/",
    APP: "daily-uzbek",
    LANG: "uz",            // the course's language code: its rows in Supabase (enrollments, activity_days…; UZ-ACCT)
    APP_TURKISH: "gregoiremaillard.com/turkish",   // a Daily Turkish export: import refuses it with its own message
    APP_TURKMEN: "daily-turkmen",                   // a Daily Turkmen export, likewise (UZ-PROJECT.md 5.9)
    KEYS: { course: "uzb:v1:course", cards: "uzb:v1:cards", settings: "uzb:v1:settings" },
    // The spelling the pages show (UZ-PROJECT.md 3, 7.1): "2027" (the default) or "1995". Stored apart from the progress,
    // like Daily Turkmen's avatar: it isn't exported, imported or synced.
    SPELLING_KEY: "uzb:v1:spelling", SPELLINGS: ["2027", "1995"],
    // The pages sit in /uzbek/ and link to each other relatively (UZ-PROJECT.md 3), so the same links work on
    // gregoiremaillard.com/uzbek/ and at the root of dailyuzbek.app. A page one folder down (the mirror's
    // guides/<id>.html) sets window.UZB_BASE = "../" before this script runs, and every link starts with it.
    BASE: root && typeof root.UZB_BASE === "string" ? root.UZB_BASE : "",
    PAGES: { hub: "index.html", lesson: "lesson.html", guide: "guide.html", cards: "cards.html" },
    GUIDES: "guides/",   // static page of each guide, e.g. guides/a1-u02-grammar.html (mirror only, UZ-PUBLISH; see guideHref)
    LEVELS: ["a1", "a2", "b1", "b2"],
    PERSONS: ["men", "sen", "u", "biz", "siz", "ular"],
    // Card directions (UZ-PROJECT.md 5.9): recognition first. Each direction has its own schedule on the card IDs;
    // settings.directions holds one or both. ALL_DIRS is the same pair (one edition), kept for the pages forked from
    // Daily Turkmen, whose settings code reads it.
    DIRS: ["uz-en", "en-uz"],
    ALL_DIRS: ["uz-en", "en-uz"],
    // 6.1 path: pass mark and session sizes
    PASS: 0.8, TEST_SIZE: 20, REVIEW_SIZE: 15, PRACTICE_SIZE: 15,
    // 6.2 lesson flow: a lesson plays at most LESSON_SIZE of its exercises, and a wrong exercise comes back at most
    // RETRIES times (Daily Turkmen's shorter lessons, UZ-PROJECT.md 6)
    LESSON_SIZE: 10, RETRIES: 1,
    // 6.3 XP and streak
    XP: { correct: 1, finish: 5, perfect: 5, review: 10, repeat: 0.5, card: 1 },
    CARD_XP_DAY: 15,       // flashcards: the first 15 cards studied each day earn XP.card each (a card answered again the same day earns nothing)
    STREAK_CARDS: 10,      // cards studied (new + reviews) that count a day toward the streak
    KEEP_DAYS: 400,        // xp.days and cards.days are kept this long
    MAX_MISTAKES: 1000,
    // 6.4 answer checking
    EXPAND_MAX: 200, TYPO_MIN: 5,
    // 6.5 typing: the letter bar (UZ-PROJECT.md 3): the four letters of 2027, then the tutuq belgisi, typed as U+02BC
    LETTERS: ["ö", "ğ", "ş", "ç", "\u02bc"], LETTERS_UP: ["Ö", "Ğ", "Ş", "Ç", "\u02bc"],
    // 6.6 scheduler: steps in minutes, intervals in days (Anki's defaults)
    SRS: {
      learn: [1, 10], relearn: [10], graduate: 1, easy: 4,
      ease: 2.5, minEase: 1.3, hard: 1.2, easyBonus: 1.3, lapse: 0,
      maxIvl: 3650, leech: 8, fuzzFrom: 3, fuzz: 0.05,
      learnAhead: 20,      // minutes: at the end of a session, learning cards due this soon are shown early (Anki's learn-ahead limit)
      mature: 21           // days: a review card with an interval this long or longer is mature, shorter is young (as in Anki's stats)
    },
    // 5.9 settings defaults: the Turkish ones without speech (UZ-PROJECT.md 5.9)
    SETTINGS: {
      schema: 1, dailyGoal: 20, newPerDay: 15, reviewsPerDay: 200, directions: ["uz-en", "en-uz"], dayStartHour: 4,
      keyboardBar: true, unlockAll: false, onlyTaughtWords: false
    },
    GOALS: [10, 20, 30, 50]
  };

  // ───────────────────────────── 2. helpers ─────────────────────────────
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function isObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(t) { return new Date(t == null ? Date.now() : t).toISOString(); }
  function ms(t) { return t == null ? Date.now() : typeof t === "number" ? t : new Date(t).getTime(); }

  // A learning day (PROJECT.md 5.9) is a local date that starts at settings.dayStartHour:
  // with the default 4, Tuesday 02:30 still belongs to Monday. Local clock arithmetic, so DST is safe.
  function dayOf(t, hour) {
    var d = new Date(ms(t));
    if (d.getHours() < (hour || 0)) d.setDate(d.getDate() - 1);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function parseDay(s) { var p = String(s).split("-"); return [+p[0], +p[1], +p[2]]; }
  function dayStart(day, hour) { var p = parseDay(day); return new Date(p[0], p[1] - 1, p[2], hour || 0, 0, 0, 0).getTime(); }
  function addDays(day, n) {
    var p = parseDay(day), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function daysBetween(a, b) { // b − a, in days
    var p = parseDay(a), q = parseDay(b);
    return Math.round((Date.UTC(q[0], q[1] - 1, q[2]) - Date.UTC(p[0], p[1] - 1, p[2])) / 864e5);
  }
  function hourOf(settings) { return settings && typeof settings.dayStartHour === "number" ? settings.dayStartHour : C.SETTINGS.dayStartHour; }

  // Uzbek has no dotted and dotless i pair, so plain case mapping is right (UZ-PROJECT.md 6.4, 6.7).
  function uzLower(s) { return String(s).toLowerCase(); }
  function uzUpper(s) { return String(s).toUpperCase(); }

  // Interface strings (UZ-PROJECT.md 2), forked from the sisters' course-i18n.js in English only: one flat object of
  // keys. A page gets the keys its scripts read inlined as window.UZB_STRINGS (UZ-BUILD-2); in Node, i18n/en.json itself.
  // t("common.lessons", { n: 3 }) → "3 lessons". A count is an object { one, other }, chosen from vars.count, or vars.n
  // when it's a number. {name} placeholders are filled as given: the caller escapes them for HTML, except in a key
  // ending in .html, whose value is markup. A key missing from the strings shows itself.
  var STR = (function () {
    if (root && root.UZB_STRINGS && typeof root.UZB_STRINGS === "object") return root.UZB_STRINGS;
    if (typeof require === "function" && typeof module === "object") {
      try { return require("../data/uzbek/i18n/en.json"); } catch (e) { /* no string file: keys are shown */ }
    }
    return {};
  })();
  var PLURALS = typeof Intl === "object" && typeof Intl.PluralRules === "function" ? new Intl.PluralRules("en") : null;
  function t(key, vars) {
    var v = has(STR, key) ? STR[key] : null;
    if (isObj(v)) {
      var n = vars ? (typeof vars.count === "number" ? vars.count : Number(vars.n)) : NaN;
      var form = !isFinite(n) ? "other" : PLURALS ? PLURALS.select(n) : n === 1 ? "one" : "other";
      v = has(v, form) ? v[form] : v.other;
    }
    if (typeof v !== "string") return key;
    return vars ? v.replace(/\{(\w+)\}/g, function (m, k) { return has(vars, k) ? String(vars[k]) : m; }) : v;
  }
  // Numbers and dates in the edition's language: 1,000 and 2.5.
  function asDate(d) { return d instanceof Date ? d : new Date(d); }
  function num(n, opts) { return Number(n).toLocaleString(C.LOCALE, opts); }
  function date(d, opts) { return asDate(d).toLocaleDateString(C.LOCALE, opts); }
  function time(d, opts) { return asDate(d).toLocaleTimeString(C.LOCALE, opts); }

  // ───────────────────────────── 3. the spelling (UZ-PROJECT.md 7.1, 6.4) ─────────────────────────────
  // Content is written in the 2027 alphabet: ö, ğ, ş, ç for the 1995 oʻ, gʻ, sh, ch, and the tutuq belgisi ʼ (U+02BC).
  // spell(text, "1995") shows it in the 1995 spelling, letter by letter; spell(text, "2027") turns 1995 text (a
  // reviewer's correction, pasted text) into the course spelling. Both change letters only: what the new spelling
  // rules change beyond the letters, and Cyrillic, are out of their reach (7.1, "What the conversion can't do").
  var TUTUQ = "\u02bc", OKINA = "\u02bb";
  // Every apostrophe a learner, a keyboard or a 1995 text may use: ʻ ʼ ' ` ‘ ’ ´ ′ ʹ ʽ ‛ ＇
  var APOS = /[\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/g, APOS1 = /[\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/;
  function isLetter(c) { return !!c && c.toLowerCase() !== c.toUpperCase(); }
  function isUpper(c) { return isLetter(c) && c === c.toUpperCase(); }
  // 2027 → 1995, one character at a time with its neighbours: what replaces chars[i] (7.1's table). Ş and Ç become
  // Sh and Ch, or SH and CH when the next letter is a capital (at the end of a word, the one before it); s before h is
  // the 1995 sʼh, s and h said apart (Ishoq → Isʼhoq).
  function char1995(chars, i) {
    var c = chars[i];
    switch (c) {
      case "ö": return "o" + OKINA;
      case "Ö": return "O" + OKINA;
      case "ğ": return "g" + OKINA;
      case "Ğ": return "G" + OKINA;
      case "ş": return "sh";
      case "ç": return "ch";
      case "Ş": case "Ç":
        var n = chars[i + 1], up = isLetter(n) ? isUpper(n) : isUpper(chars[i - 1]);
        return (c === "Ş" ? "S" : "C") + (up ? "H" : "h");
      case "s": case "S": return chars[i + 1] === "h" || chars[i + 1] === "H" ? c + TUTUQ : c;
    }
    return c;
  }
  function spell1995(s) {
    var chars = String(s).normalize("NFC").split(""), out = "";
    for (var i = 0; i < chars.length; i++) out += char1995(chars, i);
    return out;
  }
  // 1995 → 2027: any apostrophe-like character right after o, O, g or G is part of the letter (ö, Ö, ğ, Ğ); any other
  // between two letters is the tutuq belgisi; then sh and ch become ş and ç with their capitals; then the 1995 sʼh,
  // s and h said apart, becomes sh. An apostrophe that isn't between two letters (a quote mark, feet) stays.
  var O_G = { o: "ö", O: "Ö", g: "ğ", G: "Ğ" };
  function spell2027(s) {
    s = String(s).normalize("NFC").replace(/([oOgG])[\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/g, function (m, c) { return O_G[c]; });
    var out = "", i, c;
    for (i = 0; i < s.length; i++) { c = s.charAt(i); out += APOS1.test(c) && isLetter(s.charAt(i - 1)) && isLetter(s.charAt(i + 1)) ? TUTUQ : c; }
    return out.replace(/([sScC])([hH])/g, function (m, a) { return { s: "ş", S: "Ş", c: "ç", C: "Ç" }[a]; })
      .replace(/([sS])\u02bc([hH])/g, "$1$2");
  }
  function spell(text, to) {
    if (to === "1995") return spell1995(text == null ? "" : text);
    if (to === "2027") return spell2027(text == null ? "" : text);
    throw new Error('spell(text, to): to is "2027" or "1995"');
  }
  // The setting (UZ-PROJECT.md 3): spelling() → "2027" or "1995"; setSpelling(v) stores it in this browser only and tells
  // the page (event "uzb:spelling" on window). In Node, or with storage blocked, it lasts as long as the script.
  var spellingMem = "2027";
  function spellingStorage() {
    if (!root || !root.document) return null;
    try { return root.localStorage || null; } catch (e) { return null; }
  }
  function spelling() {
    var ls = spellingStorage(), v = null;
    if (ls) { try { v = ls.getItem(C.SPELLING_KEY); } catch (e) { v = null; } }
    if (v == null) v = spellingMem;
    return C.SPELLINGS.indexOf(v) >= 0 ? v : "2027";
  }
  function setSpelling(v) {
    if (C.SPELLINGS.indexOf(v) < 0) throw new Error('setSpelling(v): v is "2027" or "1995"');
    spellingMem = v;
    var ls = spellingStorage();
    if (ls) { try { ls.setItem(C.SPELLING_KEY, v); } catch (e) { /* blocked: the setting lasts until the page is closed */ } }
    try { if (typeof root.dispatchEvent === "function" && typeof root.CustomEvent === "function") root.dispatchEvent(new root.CustomEvent("uzb:spelling", { detail: v })); } catch (e) { /* never break a page */ }
    return v;
  }
  // The spelling to show: opts.spelling when a page asks for one, otherwise the setting.
  function spellingOf(opts) { return opts && (opts.spelling === "1995" || opts.spelling === "2027") ? opts.spelling : spelling(); }
  // An Uzbek string of a plain field (an option, a card's word, the answer shown after a mistake) as the setting shows it.
  function show(text, opts) { var x = text == null ? "" : String(text); return spellingOf(opts) === "1995" ? spell1995(x) : x; }

  // The checker's spelling fold (UZ-PROJECT.md 6.4), on lowercase text: the look-alike letters to the 2027 ones
  // (Romanian ș, ǧ, ŏ), every apostrophe to ʼ, an apostrophe right after o or g to ö or ğ, sh and the 1995 sʼh to ş, ch
  // to ç, and an apostrophe that isn't between two letters (a quote mark) dropped. So the 1995 spelling, and the 2027
  // one typed with any apostrophe, give the same key. No other letter folds: k is never q, h never x.
  function spellFold(s) {
    s = s.replace(/\u0219/g, "ş").replace(/\u01e7/g, "ğ").replace(/\u014f/g, "ö").replace(APOS, TUTUQ);
    s = s.replace(/([og])\u02bc/g, function (m, c) { return c === "o" ? "ö" : "ğ"; });
    s = s.replace(/s\u02bch|sh/g, "ş").replace(/ch/g, "ç");
    if (s.indexOf(TUTUQ) < 0) return s;
    var out = "", i, c;
    for (i = 0; i < s.length; i++) { c = s.charAt(i); if (c !== TUTUQ || (isLetter(s.charAt(i - 1)) && isLetter(s.charAt(i + 1)))) out += c; }
    return out;
  }
  // The fold as a key for any text (the flashcards' search, comparisons): NFC, lowercase, a stray U+0307 removed, then
  // the spelling fold. choy, çoy and Çoy give one key; ozbek and özbek don't (bare() takes them together).
  function fold(s) { return spellFold(String(s == null ? "" : s).normalize("NFC").toLowerCase().replace(/\u0307/g, "")); }
  // The four marked letters without their marks (o for ö, g for ğ, s for ş, c for ç): the checker's "almost" in a lenient
  // exercise (6.4), on folded text.
  function bare(s) { return s.replace(/ö/g, "o").replace(/ğ/g, "g").replace(/ş/g, "s").replace(/ç/g, "c"); }

  // ───────────────────────────── 4. inline markup (PROJECT.md 5.1, UZ-PROJECT.md 5.0) ─────────────────────────────
  // Rich:   *Uzbek*  ~cited as written~  ^Cyrillic^  **bold**  `code`  [label](ref), and \* \~ \^ for the characters
  //         themselves. Everything else is escaped. *Uzbek* shows in the chosen spelling; ~…~ and ^…^ never change (7.1).
  // UzRich: **bold** and [label](ref) only, paragraphs separated by a blank line; all of it Uzbek, in the chosen spelling.
  // opts.spelling ("2027" or "1995") overrides the setting, for a page that shows both.
  var RE = {
    unit: /^(?:a1|a2|b1|b2)-u\d{2}$/,
    lesson: /^(?:a1|a2|b1|b2)-u\d{2}-l\d{2}$/,
    exercise: /^(?:a1|a2|b1|b2)-u\d{2}-l\d{2}-e\d{2}$/,
    grammar: /^(?:a1|a2|b1|b2)-u\d{2}-grammar$/,
    culture: /^(?:a1|a2|b1|b2)-u\d{2}-culture$/,
    level: /^(?:a1|a2|b1|b2)$/,
    gp: /^gp-[a-z0-9]+(?:-[a-z0-9]+)*$/,
    card: /^fc-\d{4}$/,
    cardKey: /^fc-\d{4}:(?:uz-en|en-uz)$/,
    day: /^\d{4}-\d{2}-\d{2}$/,
    iso: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/,
    url: /^https:\/\/\S+$/
  };

  Object.keys(C.PAGES).forEach(function (k) { C.PAGES[k] = C.BASE + C.PAGES[k]; });

  // Link to a grammar guide or interlude ("a1-u02-grammar"). The mirror on dailyuzbek.app will have a static page per
  // guide at guides/<id>.html (uzbek/guides/ before the workflow moves it to the root), pre-rendered by
  // scripts/uzbek/static.mjs (UZ-PUBLISH, UZ-PROJECT.md 3); its pages set window.UZB_STATIC_GUIDES = true before this
  // script runs. Otherwise links go to guide.html?id=.
  // guidePath is the static address within the course's folder, for canonical URLs.
  function staticGuides() { return !!(root && root.UZB_STATIC_GUIDES === true); }
  function guidePath(id) { return C.GUIDES + id + ".html"; }
  function guideHref(id, hash) { return (staticGuides() ? C.BASE + guidePath(id) : C.PAGES.guide + "?id=" + id) + (hash ? "#" + hash : ""); }

  // Where a reference points (PROJECT.md 3, "Links inside content"), and whether it exists yet.
  // Without an index every internal target counts as ready; grammar points need the index to find their unit.
  function href(ref, index) {
    var P = C.PAGES;
    if (RE.url.test(ref)) return { href: ref, ready: true, external: true };
    if (ref === "cards") return { href: P.cards, ready: !index || !!(index.flashcards && index.flashcards.count > 0) };
    var flat = index ? flatten(index) : null;
    var unitReady = function (u) { return !flat || !!(flat.unit[u] && flat.unit[u].status === "ready"); };
    if (RE.gp.test(ref)) {
      var pt = index && index.points ? index.points[ref] : null;
      if (!pt) return { href: P.guide + "#" + ref, ready: !index };
      return { href: guideHref(pt.unit + "-grammar", ref), ready: !!pt.ready };
    }
    if (RE.unit.test(ref)) return { href: P.hub + "#" + ref, ready: unitReady(ref) };
    if (RE.lesson.test(ref)) return { href: P.lesson + "?id=" + ref, ready: !flat || !!flat.lesson[ref] };
    if (RE.grammar.test(ref) || RE.culture.test(ref)) return { href: guideHref(ref), ready: unitReady(ref.slice(0, 6)) };
    return null;
  }

  var SLOT = /\u0002(\d+)\u0003/g;
  function richInline(s, opts) {
    opts = opts || {};
    var o = { uz: !!opts.uz, index: opts.index, sp: spellingOf(opts) };
    var slots = [];
    var slot = function (html) { slots.push(html); return "\u0002" + (slots.length - 1) + "\u0003"; };
    var t = String(s == null ? "" : s).replace(/[\u0002\u0003]/g, "");
    if (!o.uz) {
      t = t.replace(/\\([*~^])/g, function (m, c) { return slot(c); });
      t = t.replace(/`([^`\n]*)`/g, function (m, inner) { return slot("<code" + nw(inner) + ">" + esc(inner) + "</code>"); });
    }
    t = t.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, function (m, label, ref) { return slot(link(label, ref, o)); });
    if (o.uz && o.sp === "1995") t = spell1995(t);
    var h = emphasis(esc(t), o);
    for (var i = 0; i < 4 && SLOT.test(h); i++) h = h.replace(SLOT, function (m, k) { return slots[+k]; });
    return h;
  }
  // **bold**; outside Uzbek text also *Uzbek* (in the chosen spelling), ~cited as written~ (never converted: a 1995
  // spelling, or a 2027 letter shown as a letter) and ^Cyrillic^ (UZ-PROJECT.md 5.0, 7.1).
  function emphasis(h, o) {
    h = h.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    if (o.uz) return h;
    h = h.replace(/\*([^*\n]+)\*/g, function (m, inner) { return '<i lang="uz"' + nw(inner) + ">" + (o.sp === "1995" ? spell1995(inner) : inner) + "</i>"; });
    h = h.replace(/~([^~\n]+)~/g, function (m, inner) { return '<i lang="uz" data-fixed' + nw(inner) + ">" + inner + "</i>"; });
    h = h.replace(/\^([^^\n]+)\^/g, function (m, inner) { return '<i lang="uz-Cyrl"' + nw(inner) + ">" + inner + "</i>"; });
    return h;
  }
  // A suffix or stem written with a hyphen (-im, öqi-, -(i)b) must not break after the hyphen: class uzb-nw (white-space: nowrap).
  function nw(inner) { return /^\S*-\S*$/.test(inner) ? ' class="uzb-nw"' : ""; }
  function link(label, ref, o) {
    var inner = emphasis(esc(o.uz && o.sp === "1995" ? spell1995(label) : label), o);
    var to = href(ref, o.index);
    if (!to) return inner;
    if (!to.ready) return '<span class="uzb-soon">' + inner + " <small>" + esc(t("core.soon")) + "</small></span>";
    if (to.external) return '<a href="' + esc(to.href) + '" target="_blank" rel="noopener">' + inner + "</a>";
    return '<a href="' + esc(to.href) + '">' + inner + "</a>";
  }
  // Rich text → HTML (inline). opts.index resolves links and marks unwritten targets "coming soon"; opts.spelling as above.
  function rich(s, opts) { return richInline(s, { index: opts && opts.index, spelling: opts && opts.spelling }); }
  // UzRich → <p lang="uz"> paragraphs.
  function uzRich(s, opts) {
    var o = { uz: true, index: opts && opts.index, spelling: opts && opts.spelling };
    return String(s == null ? "" : s).split(/\n\n+/).map(function (p) { return '<p lang="uz">' + richInline(p, o) + "</p>"; }).join("");
  }
  // Seg ("uy|lar|da") → stem and suffix spans, with the classes of stylesheets/styles.css: .stem and .suf. Standard Uzbek
  // has no vowel harmony, so there are no front and back colours (UZ-PROJECT.md 3). Punctuation stays outside the
  // spans. In a seg of several words, a word without bars is left plain ("Kitob|lar qizil."); a one-word seg is always
  // a stem, so a paradigm's bare "talaba" matches its rows. opts.lastStem makes the last word a stem even without bars
  // (a paradigm row's "talaba emas" beside "talaba emas|man"). In the 1995 spelling a word is converted as a whole and
  // cut where its bars were, so the letters that depend on their neighbours (sʼh, SH) come out right at a boundary.
  var SEG_WORD = /^([^A-Za-z0-9À-ɏ'\u02bc|]*)(.*?)([^A-Za-z0-9À-ɏ'\u02bc|]*)$/;
  function segParts(parts, sp) {
    if (sp !== "1995") return parts;
    var chars = parts.join("").normalize("NFC").split(""), out = [], k = 0;
    for (var i = 0; i < parts.length; i++) {
      var x = "", len = parts[i].normalize("NFC").length;
      for (var j = 0; j < len; j++, k++) x += char1995(chars, k);
      out.push(x);
    }
    return out;
  }
  function seg(s, opts) {
    var sp = spellingOf(opts), words = String(s == null ? "" : s).split(" ");
    var last = words.length - 1;
    while (last > 0 && !words[last]) last--;
    return '<span lang="uz" class="uzb-seg">' + words.map(function (word, i) {
      var m = SEG_WORD.exec(word), parts = m[2].split("|");
      if (!m[2] || (parts.length === 1 && words.length > 1 && !(opts && opts.lastStem && i === last))) return esc(sp === "1995" ? spell1995(word) : word);
      return esc(m[1]) + segParts(parts, sp).map(function (p, k) { return p ? '<span class="' + (k ? "suf" : "stem") + '">' + esc(p) + "</span>" : ""; }).join("") + esc(m[3]);
    }).join(" ") + "</span>";
  }
  // Markup removed (*Uzbek* in the chosen spelling): for aria-labels and titles.
  function plain(s, opts) {
    var sp = spellingOf(opts), lit = { "*": "\u0001", "~": "\u0004", "^": "\u0005" };
    return String(s == null ? "" : s).replace(/\\([*~^])/g, function (m, c) { return lit[c]; }).replace(/`([^`]*)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, function (m, x) { return sp === "1995" ? spell1995(x) : x; })
      .replace(/[*~^|]/g, "").replace(/\u0001/g, "*").replace(/\u0004/g, "~").replace(/\u0005/g, "^");
  }

  // ───────────────────────────── 5. answer checker (UZ-PROJECT.md 6.4) ─────────────────────────────
  // expand(), norm(), fold(), bare() and joinParticle() are the validator's (scripts/uzbek/validate.mjs),
  // character for character in behaviour; scripts/uzbek/test.mjs fails if they ever drift apart.
  function expand(entry) {
    var parts = [], i = 0, lit = "";
    while (i < entry.length) {
      var ch = entry[i];
      if (ch === "[" || ch === "(") {
        var close = ch === "[" ? "]" : ")";
        var j = entry.indexOf(close, i + 1);
        if (j < 0) return { error: "unclosed “" + ch + "”" };
        var inner = entry.slice(i + 1, j);
        if (/[[\]()]/.test(inner)) return { error: "nested brackets are not allowed" };
        var alts = inner.split("|");
        var empty = alts.some(function (a) { return !a.trim(); });
        if (empty && ch === "[") return { error: "empty alternative in [ ]" };
        if (empty && ch === "(") return { error: "empty alternative in ( )" };
        if (ch === "[" && alts.length < 2) return { error: "[ ] needs at least two alternatives; use plain text" };
        parts.push([lit]); lit = "";
        parts.push(ch === "[" ? alts : [""].concat(alts));
        i = j + 1;
      } else if (ch === "]" || ch === ")" || ch === "|") {
        return { error: "stray “" + ch + "”" };
      } else { lit += ch; i++; }
    }
    parts.push([lit]);
    var out = [""];
    for (var k = 0; k < parts.length; k++) {
      var next = [];
      for (var a = 0; a < out.length; a++) for (var b = 0; b < parts[k].length; b++) next.push(out[a] + parts[k][b]);
      out = next;
      if (out.length > C.EXPAND_MAX) return { error: "more than " + C.EXPAND_MAX + " expansions" };
    }
    // a run of spaces keeps French typography's narrow no-break or no-break space (« téléphone (sur toi) ? » → « téléphone ? »),
    // so an expansion shown to a learner keeps it (FR-QA-1)
    return { list: out.map(function (s) { return s.replace(/\s+/g, function (m) { return m.indexOf("\u202f") >= 0 ? "\u202f" : m.indexOf("\u00a0") >= 0 ? "\u00a0" : " "; }).replace(/ +([.,!?;:…])/g, "$1").trim(); }) };
  }

  var CONTRACTION_LIST = [
    ["i'm", "i am"], ["you're", "you are"], ["we're", "we are"], ["they're", "they are"], ["he's", "he is"], ["she's", "she is"],
    ["it's", "it is"], ["that's", "that is"], ["there's", "there is"], ["here's", "here is"], ["what's", "what is"], ["where's", "where is"],
    ["who's", "who is"], ["how's", "how is"], ["isn't", "is not"], ["aren't", "are not"], ["wasn't", "was not"], ["weren't", "were not"],
    ["don't", "do not"], ["doesn't", "does not"], ["didn't", "did not"], ["haven't", "have not"], ["hasn't", "has not"], ["hadn't", "had not"],
    ["won't", "will not"], ["wouldn't", "would not"], ["can't", "can not"], ["cannot", "can not"], ["couldn't", "could not"],
    ["shouldn't", "should not"], ["mustn't", "must not"], ["i'll", "i will"], ["you'll", "you will"], ["he'll", "he will"],
    ["she'll", "she will"], ["it'll", "it will"], ["we'll", "we will"], ["they'll", "they will"], ["i've", "i have"], ["you've", "you have"],
    ["we've", "we have"], ["they've", "they have"], ["i'd", "i would"], ["you'd", "you would"], ["he'd", "he would"], ["she'd", "she would"],
    ["we'd", "we would"], ["they'd", "they would"], ["it'd", "it would"], ["that'd", "that would"],
    ["there'd", "there would"], ["who'd", "who would"], ["could've", "could have"], ["should've", "should have"],
    ["would've", "would have"], ["might've", "might have"], ["must've", "must have"], ["who've", "who have"], ["let's", "let us"],
    // the same without the apostrophe, which phone keyboards leave out (inputs have autocorrect off); not its, lets, were, well, ill, id, hed, shed, wed
    ["im", "i am"], ["youre", "you are"], ["theyre", "they are"], ["hes", "he is"], ["shes", "she is"], ["thats", "that is"],
    ["theres", "there is"], ["heres", "here is"], ["whats", "what is"], ["wheres", "where is"], ["whos", "who is"], ["hows", "how is"],
    ["isnt", "is not"], ["arent", "are not"], ["wasnt", "was not"], ["werent", "were not"], ["dont", "do not"], ["doesnt", "does not"],
    ["didnt", "did not"], ["havent", "have not"], ["hasnt", "has not"], ["hadnt", "had not"], ["wont", "will not"], ["wouldnt", "would not"],
    ["cant", "can not"], ["couldnt", "could not"], ["shouldnt", "should not"], ["mustnt", "must not"], ["ive", "i have"], ["youve", "you have"],
    ["weve", "we have"], ["theyve", "they have"], ["youll", "you will"], ["theyll", "they will"], ["itll", "it will"], ["youd", "you would"],
    ["theyd", "they would"], ["couldve", "could have"], ["shouldve", "should have"], ["wouldve", "would have"],
    ["mightve", "might have"], ["mustve", "must have"]
  ];
  // a learner's 'd is tried as "would" and as "had" (6.4; ported from the Turkish course's QA-2 in QA-TK-2):
  // the same list with "had" for the 'd forms
  function compileContractions(had) {
    return CONTRACTION_LIST.map(function (p) {
      var to = had && /d$/.test(p[0]) && /would$/.test(p[1]) ? p[1].replace(/would$/, "had") : p[1];
      return [new RegExp("(^|\\s)" + p[0] + "(?=\\s|$)", "g"), "$1" + to];
    });
  }
  var CONTRACTIONS = compileContractions(false), CONTRACTIONS_HAD = compileContractions(true);
  // 's before "been" is "has" (it's been, it has been), also typed without the apostrophe
  var HAS_BEEN = /(^|\s)(it|that|there|here|what|who|where|how|he|she)'?s been(?=\s|$)/g;

  // Normalization (UZ-PROJECT.md 6.4): NFC, every apostrophe to one form (ʼ in Uzbek, ' in English), plain lowercasing
  // (Uzbek has no dotted and dotless i pair; a stray U+0307 is removed), punctuation and hyphens to spaces. Uzbek
  // answers then get the spelling fold (spellFold), so the 1995 spelling and any apostrophe are the same answer.
  // English answers expand contractions and spell the Uzbek letters of names as English does (enNames).
  // had: read every 'd as "had" instead of "would" (the second reading check() tries for an English answer).
  function norm(s, lang, had) {
    s = String(s == null ? "" : s).normalize("NFC").replace(APOS, lang === "en" ? "'" : TUTUQ).replace(/[“”„"«»]/g, " ");
    s = s.toLowerCase();
    s = s.replace(/\u0307/g, "").replace(/[.,!?;:()…¿¡]/g, " ").replace(/[-–—/]/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    if (lang === "en") {
      var list = had ? CONTRACTIONS_HAD : CONTRACTIONS;
      s = s.replace(HAS_BEEN, "$1$2 has been");
      for (var i = 0; i < list.length; i++) s = s.replace(list[i][0], list[i][1]);
      s = enNames(s).replace(/\s+/g, " ").trim();
    } else s = spellFold(s);
    return s;
  }
  // The Uzbek letters of a name in an English answer, as English writes them, on both sides: Şahlo = Shahlo, Uluğbek =
  // Ulugbek = Ulug'bek, Özbekiston = Ozbekiston (an apostrophe after o or g goes with the letter).
  function enNames(s) {
    return s.replace(/\u0219/g, "ş").replace(/\u01e7/g, "ğ").replace(/\u014f/g, "ö").replace(/([og])'/g, "$1")
      .replace(/ş/g, "sh").replace(/ç/g, "ch").replace(/ö/g, "o").replace(/ğ/g, "g");
  }
  // A normalized Uzbek answer with the question particle typed apart joined back to its word: talaba misiz →
  // talabamisiz, kelasiz mi → kelasizmi, emas mi → emasmi (UZ-PROJECT.md 6.4).
  function joinParticle(s) { return s.replace(/(\S) (mi(?:san|siz(?:lar)?|di\S*)?)(?= |$)/g, "$1$2"); }

  // The "had" readings of an English answer: each 'd after a pronoun (also youd, theyd) read "had" in turn, every
  // combination of them (4 at most); [] when there is none. norm() reads 'd as "would" (QA-TK-2, 6.4).
  function hadReadings(s) {
    s = String(s == null ? "" : s).replace(APOS, "'");
    var re = /(^|[^A-Za-z'])(i|you|he|she|it|we|they|who|there|that)'d(?![A-Za-z'])|(^|[^A-Za-z'])(you|they)d(?![A-Za-z'])/gi, m, at = [], out = [];
    while ((m = re.exec(s))) {
      var lead = m[1] != null ? m[1] : m[3], pron = m[2] || m[4];
      at.push({ start: m.index + lead.length + pron.length, end: m.index + m[0].length });
    }
    if (!at.length || at.length > 4) return out;
    for (var mask = 1; mask < (1 << at.length); mask++) {
      var r = s;
      for (var k = at.length - 1; k >= 0; k--) if (mask & (1 << k)) r = r.slice(0, at[k].start) + " had" + r.slice(at[k].end);
      out.push(r);
    }
    return out;
  }

  // Edit distance with a swap of two neighbouring letters counted as one edit (optimal string alignment).
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }

  var expCache = {};
  function expansions(entry) {
    if (has(expCache, entry)) return expCache[entry];
    var e = expand(entry);
    return (expCache[entry] = e.error ? [entry] : e.list);
  }

  // check(answer, accepted[], rejected[], lang, mode) → { verdict: "correct" | "almost" | "wrong", note?, matched?, why?, canonical }
  //   lang: the language of the answer ("uz" or "en"); mode: "strict" or "lenient" (Uzbek only).
  //   matched: the accepted expansion that matched (or nearly); canonical: accepted[0], shown after a mistake.
  //   An Uzbek answer is folded first (norm): typed in the 1995 spelling or with any apostrophe it is "correct".
  //   note, with "almost": "tutuq belgisi" (one missing or extra: mano for maʼno), "Uzbek letters" (marks left out in a
  //   lenient exercise: o for ö, g for ğ, s for ş, c for ç), "particle" (-mi typed apart); with "wrong": "empty".
  //   English answers can be "almost" with "apostrophe" or "typo". No other letter folds: k is never q, h never x, and
  //   letters outside both alphabets (ı, ä, ü, w…) make an answer wrong.
  function check(answer, accepted, rejected, lang, mode) {
    lang = lang === "en" ? "en" : "uz";
    mode = mode === "strict" ? "strict" : "lenient";
    accepted = accepted || []; rejected = rejected || [];
    var canonical = accepted[0];
    var a = norm(answer, lang);
    if (!a) return { verdict: "wrong", note: "empty", canonical: canonical };
    // English: a learner's 'd is tried as "would" and as "had" (I'd known → I had known), each 'd on its own
    // (If I'd known, I'd have told you), so the answer can have several readings
    var as = [a];
    if (lang === "en") hadReadings(answer).forEach(function (t) { var n = norm(t, lang); if (as.indexOf(n) < 0) as.push(n); });
    var i, r;
    for (i = 0; i < rejected.length; i++) {                                                   // 3. a predictable mistake
      r = rejected[i];
      if (as.indexOf(norm(r.answer, lang)) >= 0) return { verdict: "wrong", why: r.why, rejected: r.answer, canonical: canonical };
    }
    var exps = [];
    accepted.forEach(function (entry) { expansions(entry).forEach(function (s) { exps.push({ text: s, n: norm(s, lang) }); }); });
    for (i = 0; i < exps.length; i++) if (as.indexOf(exps[i].n) >= 0) return { verdict: "correct", matched: exps[i].text, canonical: canonical };   // 4.
    // 5–6. the same answer give or take the tutuq belgisi (an English answer: its apostrophes), in any mode; in a
    // lenient Uzbek exercise, also give or take the marks of ö, ğ, ş and ç. Each key is looser than the one before.
    var noApos = lang === "en" ? function (s) { return s.replace(/'/g, ""); } : function (s) { return s.replace(/\u02bc/g, ""); };
    var folds = lang === "uz" && mode === "lenient";
    var keys = [[lang === "en" ? "apostrophe" : "tutuq belgisi", noApos]];
    if (folds) keys.push(["Uzbek letters", function (s) { return bare(noApos(s)); }]);
    var near = function (x) {
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k][1], kx = key(x);
        for (var j = 0; j < exps.length; j++) if (key(exps[j].n) === kx) return { note: keys[k][0], matched: exps[j].text };
      }
      return null;
    };
    var hit = null;
    for (i = 0; i < as.length && !hit; i++) hit = near(as[i]);
    if (hit) return { verdict: "almost", note: hit.note, matched: hit.matched, canonical: canonical };
    // 6a. the question particle typed apart (talaba misiz), in any mode: Uzbek writes it attached
    var joined = lang === "uz" ? joinParticle(a) : a;
    if (joined !== a) {
      for (i = 0; i < exps.length; i++) if (exps[i].n === joined) return { verdict: "almost", note: "particle", matched: exps[i].text, canonical: canonical };
      hit = near(joined);
      if (hit) return { verdict: "almost", note: "particle", matched: hit.matched, canonical: canonical };
    }
    // 6b. a rejected answer give or take the same differences: still wrong, with its feedback
    var relax = keys[keys.length - 1][1];
    for (i = 0; i < rejected.length; i++) {
      r = rejected[i];
      var rr = relax(norm(r.answer, lang));
      if (as.some(function (x) { return relax(x) === rr; }) || rr === relax(joined)) return { verdict: "wrong", why: r.why, rejected: r.answer, canonical: canonical };
    }
    if (lang === "en") for (var v = 0; v < as.length; v++) {                                 // 7. one typo in a long word
      var aw = as[v].split(" ");
      for (i = 0; i < exps.length; i++) {
        var ew = exps[i].n.split(" ");
        if (ew.length !== aw.length) continue;
        var diff = [];
        for (var k = 0; k < ew.length && diff.length < 2; k++) if (ew[k] !== aw[k]) diff.push(k);
        if (diff.length !== 1) continue;
        var w = ew[diff[0]];
        if (w.replace(/'/g, "").length >= C.TYPO_MIN && distance(aw[diff[0]], w) === 1) return { verdict: "almost", note: "typo", matched: exps[i].text, canonical: canonical };
      }
    }
    return { verdict: "wrong", canonical: canonical };                                        // 8.
  }

  // What a typed answer is checked against, for the exercise types that take text (6.4 defaults; no listen).
  // index: the blank (cloze) or cell (conjugate). Returns null for types that compare tiles or option indexes.
  function answerSpec(ex, index) {
    switch (ex.type) {
      case "translate": return { accept: ex.accept, reject: ex.reject || [], lang: ex.from === "uz" ? "en" : "uz", mode: ex.diacritics || "lenient" };
      case "cloze": {
        var b = ex.blanks[index || 0];
        return b && b.accept ? { accept: b.accept, reject: b.reject || [], lang: "uz", mode: ex.diacritics || "strict" } : null;
      }
      case "conjugate": {
        var c = ex.cells[index || 0];
        return c ? { accept: c.accept, reject: [], lang: "uz", mode: ex.diacritics || "strict" } : null;
      }
    }
    return null;
  }
  function checkExercise(ex, answer, index) {
    var s = answerSpec(ex, index);
    if (!s) throw new Error(ex.type + " exercises are not checked as text");
    var r = check(answer, s.accept, s.reject, s.lang, s.mode);
    // conjugate: the cell's own pronoun typed in front of the form (men kelaman in the men row) is the same answer
    // (Daily Turkmen's QA-TK-1, UZ-PROJECT.md 6.4)
    if (ex.type === "conjugate" && r.verdict === "wrong" && r.note !== "empty") {
      var p = ex.cells[index || 0].p, a = norm(answer, "uz");
      if (a.indexOf(p + " ") === 0) {
        var r2 = check(a.slice(p.length + 1), s.accept, s.reject, s.lang, s.mode);
        if (r2.verdict !== "wrong") return r2;
      }
    }
    return r;
  }

  // ───────────────────────────── 6. data loading (PROJECT.md 3, 5.10) ─────────────────────────────
  // index.json is fetched with cache: "no-cache"; every other file with ?v=<index.version>, so a new
  // deploy changes every URL at once. Requests are shared and remembered for the life of the page.
  var fetched = {};
  function fetchJson(url, init) {
    if (fetched[url]) return fetched[url];
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch is not available"));
    var p = fetch(url, init).then(function (r) {
      if (!r.ok) throw new Error("Could not load " + url + " (HTTP " + r.status + ")");
      return r.json();
    });
    fetched[url] = p;
    p.catch(function () { delete fetched[url]; });   // a later call retries
    return p;
  }
  // The file of any content ID: "a1", "a1-u05", "a1-u05-l01", "a1-u05-grammar", "a1-u05-culture",
  // or a flashcard file as listed in index.flashcards.files ("flashcards/uz-fc-0001-0200.json").
  function dataPath(id) {
    if (/^flashcards\/uz-fc-\d{4}-\d{4}\.json$/.test(id)) return id;
    if (RE.level.test(id)) return "levels/" + id + ".json";
    if (RE.unit.test(id)) return "units/" + id + ".json";
    if (RE.lesson.test(id)) return "lessons/" + id + ".json";
    if (RE.grammar.test(id)) return "grammar/" + id.slice(0, 6) + ".json";
    if (RE.culture.test(id)) return "culture/" + id.slice(0, 6) + ".json";
    throw new Error("Unknown content id " + id);
  }
  var data = {
    index: function () { return fetchJson(C.DATA + "index.json", { cache: "no-cache" }); },
    url: function (id, version) { return C.DATA + dataPath(id) + (version ? "?v=" + encodeURIComponent(version) : ""); },
    get: function (id) { return data.index().then(function (ix) { return fetchJson(data.url(id, ix.version)); }); },
    // Is this ID, or this card, in the edition's language yet? Always: English is the only edition. Kept for the pages
    // forked from Daily Turkmen, whose French edition asks.
    ready: function () { return true; },
    cardReady: function () { return true; },
    // every flashcard, sorted by rank
    deck: function () {
      return data.index().then(function (ix) {
        var files = (ix.flashcards && ix.flashcards.files) || [];
        return Promise.all(files.map(function (f) { return fetchJson(data.url(f, ix.version)); })).then(function (all) {
          var cards = [];
          all.forEach(function (f) { cards = cards.concat(f.cards || []); });
          return cards.sort(function (a, b) { return a.rank - b.rank; });
        });
      });
    }
  };

  // ───────────────────────────── 7. the path (PROJECT.md 6.1) ─────────────────────────────
  // flatten(index): units in course order (planned ones included) and the lessons of ready units in order.
  var flatMemo = typeof WeakMap === "function" ? new WeakMap() : null;
  function flatten(index) {
    if (flatMemo && flatMemo.has(index)) return flatMemo.get(index);
    var f = { units: [], lessons: [], unit: {}, lesson: {}, level: {} };
    (index.levels || []).forEach(function (lv) {
      f.level[lv.id] = lv;
      (lv.units || []).forEach(function (u, i) {
        var o = { id: u.id, level: lv.id, cefr: lv.cefr, num: i + 1, title: u.title, titleUz: u.titleUz, status: u.status,
                  interlude: u.interlude, points: u.points || [], batch: u.batch, lessons: [] };
        f.units.push(o); f.unit[u.id] = o;
        if (u.status !== "ready") return;
        (u.lessons || []).forEach(function (l, k) {
          var lo = { id: l.id, unit: u.id, level: lv.id, num: k + 1, title: l.title, exercises: Math.min(l.exercises, C.LESSON_SIZE), pos: f.lessons.length };   // what the lesson plays (6.2)
          o.lessons.push(lo); f.lessons.push(lo); f.lesson[l.id] = lo;
        });
      });
    });
    if (flatMemo) flatMemo.set(index, f);
    return f;
  }
  function lessonDone(course, id) { return !!(course && course.lessons && course.lessons[id]); }
  // A lesson opens when the lesson before it in course order is done (the first lesson of a unit: the last
  // lesson of the previous ready unit). settings.unlockAll opens everything.
  function lessonUnlocked(index, course, settings, id) {
    var f = flatten(index), l = f.lesson[id];
    if (!l) return false;
    if ((settings && settings.unlockAll) || l.pos === 0 || lessonDone(course, id)) return true;
    return lessonDone(course, f.lessons[l.pos - 1].id);
  }
  // planned | locked | open (unlocked, nothing done) | started | done; plus counts and the next lesson in it.
  function unitState(index, course, settings, unitId) {
    var u = flatten(index).unit[unitId];
    if (!u) return null;
    var units = (course && course.units && course.units[unitId]) || {};
    if (u.status !== "ready") return { status: "planned", done: 0, total: 0, next: null, mastered: false, reviewed: units.reviewed };
    var done = u.lessons.filter(function (l) { return lessonDone(course, l.id); }).length;
    var next = null;
    for (var i = 0; i < u.lessons.length; i++) if (!lessonDone(course, u.lessons[i].id)) { next = u.lessons[i].id; break; }
    var status = done === u.lessons.length ? "done" : done > 0 ? "started" : lessonUnlocked(index, course, settings, u.lessons[0].id) ? "open" : "locked";
    return { status: status, done: done, total: u.lessons.length, next: next, mastered: !!units.reviewed, reviewed: units.reviewed,
             viaTest: u.lessons.some(function (l) { return course.lessons[l.id] && course.lessons[l.id].via === "test"; }) };
  }
  function unitDone(index, course, unitId) {
    var u = flatten(index).unit[unitId];
    return !!u && u.status === "ready" && u.lessons.length > 0 && u.lessons.every(function (l) { return lessonDone(course, l.id); });
  }
  // The "continue" target: the first lesson not done, in course order (null when every written lesson is done).
  function nextLesson(index, course) {
    var L = flatten(index).lessons;
    for (var i = 0; i < L.length; i++) if (!lessonDone(course, L[i].id)) return L[i];
    return null;
  }
  // The first planned unit after the written ones: what the hub announces as coming next.
  function nextPlanned(index) {
    var U = flatten(index).units;
    for (var i = 0; i < U.length; i++) if (U[i].status !== "ready") return U[i];
    return null;
  }
  // "Jump here" (?test=<unit>): the lessons a passed test would mark done.
  function testLessons(index, course, unitId) {
    var f = flatten(index), out = [];
    for (var i = 0; i < f.units.length && f.units[i].id !== unitId; i++)
      f.units[i].lessons.forEach(function (l) { if (!lessonDone(course, l.id)) out.push(l.id); });
    return out;
  }

  // ───────────────────────────── 8. progress (PROJECT.md 5.9, 6.3) ─────────────────────────────
  function defaults(name, now) {
    if (name === "settings") return clone(C.SETTINGS);
    if (name === "course") return { schema: 1, updated: iso(now), lessons: {}, units: {}, mistakes: {}, xp: { total: 0, days: {} }, streak: { current: 0, best: 0, last: null } };
    if (name === "cards") return { schema: 1, updated: iso(now), cards: {}, days: {} };
    throw new Error("Unknown progress part " + name);
  }

  // The schemas of PROJECT.md 5.9, as the validator's --progress checks them.
  var S = {
    int: function (min, max) { return { t: "int", min: min, max: max }; },
    num: function (min, max) { return { t: "num", min: min, max: max }; },
    str: function (re, what) { return { t: "str", re: re, what: what }; },
    lit: function (v) { return { t: "lit", v: v }; },
    one: function (vs) { return { t: "one", vs: vs }; },
    bool: { t: "bool" },
    obj: function (f) { return { t: "obj", f: f }; },
    map: function (re, v, what) { return { t: "map", re: re, v: v, what: what }; },
    arr: function (item, min, max) { return { t: "arr", item: item, min: min, max: max }; },
    opt: function (spec) { var o = clone(spec) || {}; for (var k in spec) o[k] = spec[k]; o.opt = true; return o; },
    dayOrNull: { t: "dayOrNull" }
  };
  var T_ISO = S.str(RE.iso, "an ISO date-time"), T_DAY = S.str(RE.day, "a day (YYYY-MM-DD)");
  var SPEC = {};
  SPEC.course = S.obj({
    schema: S.lit(1), updated: T_ISO,
    lessons: S.map(RE.lesson, S.obj({ first: T_DAY, last: T_ISO, runs: S.int(1), best: S.num(0, 1), xp: S.int(0), via: S.opt(S.lit("test")) }), "a lesson id"),
    units: S.map(RE.unit, S.obj({ reviewed: S.opt(T_ISO), reviewBest: S.opt(S.num(0, 1)), tested: S.opt(T_ISO), guide: S.opt(T_ISO), culture: S.opt(T_ISO) }), "a unit id"),
    mistakes: S.map(RE.exercise, S.obj({ n: S.int(0), ok: S.int(0), last: T_ISO }), "an exercise id"),
    xp: S.obj({ total: S.int(0), days: S.map(RE.day, S.int(0), "a day") }),
    streak: S.obj({ current: S.int(0), best: S.int(0), last: S.dayOrNull })
  });
  SPEC.cards = S.obj({
    schema: S.lit(1), updated: T_ISO,
    cards: S.map(RE.cardKey, S.obj({
      s: S.one(["learning", "review", "relearning", "suspended"]), due: S.int(0), ivl: S.num(0, 36500), ease: S.num(1.3, 10),
      step: S.int(0), reps: S.int(0), lapses: S.int(0), last: S.int(0), leech: S.opt(S.lit(true)),
      was: S.opt(S.one(["learning", "review", "relearning"]))
    }), "a card key (fc-0042:uz-en)"),
    days: S.map(RE.day, S.obj({ "new": S.int(0), reviews: S.int(0), again: S.int(0),
                                lapses: S.opt(S.int(0)), mature: S.opt(S.int(0)), matureLapses: S.opt(S.int(0)), xp: S.opt(S.int(0)) }), "a day")
  });
  SPEC.settings = S.obj({
    schema: S.lit(1), dailyGoal: S.one(C.GOALS), newPerDay: S.int(0, 100), reviewsPerDay: S.int(10, 9999),
    directions: S.arr(S.one(C.ALL_DIRS), 1, 2), dayStartHour: S.int(0, 23),
    keyboardBar: S.bool, unlockAll: S.bool, onlyTaughtWords: S.bool
  });
  SPEC.progress = S.obj({ app: S.lit(C.APP), schema: S.lit(1), exported: T_ISO, course: SPEC.course, cards: SPEC.cards, settings: SPEC.settings });

  function vcheck(spec, v, p, errs, strict) {
    var say = function (m) { errs.push((p || "file") + ": " + m); };
    switch (spec.t) {
      case "int": if (!Number.isInteger(v)) return say("expected a whole number");
        if (spec.min != null && v < spec.min) say(v + " is below " + spec.min);
        if (spec.max != null && v > spec.max) say(v + " is above " + spec.max);
        return;
      case "num": if (typeof v !== "number" || !isFinite(v)) return say("expected a number");
        if (spec.min != null && v < spec.min) say(v + " is below " + spec.min);
        if (spec.max != null && v > spec.max) say(v + " is above " + spec.max);
        return;
      case "str": if (typeof v !== "string" || !spec.re.test(v)) say("expected " + spec.what); return;
      case "lit": if (v !== spec.v) say("must be " + JSON.stringify(spec.v)); return;
      case "one": if (spec.vs.indexOf(v) < 0) say("must be one of " + spec.vs.map(function (x) { return JSON.stringify(x); }).join(", ")); return;
      case "bool": if (typeof v !== "boolean") say("expected true or false"); return;
      case "dayOrNull": if (v !== null && !(typeof v === "string" && RE.day.test(v))) say("expected a day (YYYY-MM-DD) or null"); return;
      case "arr":
        if (!Array.isArray(v)) return say("expected a list");
        if (spec.min != null && v.length < spec.min) say("needs at least " + spec.min + " item(s)");
        if (spec.max != null && v.length > spec.max) say("allows at most " + spec.max + " item(s)");
        var seen = {};
        v.forEach(function (x, i) { var k = JSON.stringify(x); if (seen[k]) say("duplicate item " + k); seen[k] = 1; vcheck(spec.item, x, p + "[" + i + "]", errs, strict); });
        return;
      case "obj":
        if (!isObj(v)) return say("expected an object");
        if (strict) Object.keys(v).forEach(function (k) { if (!has(spec.f, k)) errs.push((p ? p + "." : "") + k + ": unknown field"); });
        Object.keys(spec.f).forEach(function (k) {
          var q = p ? p + "." + k : k;
          if (!has(v, k)) { if (!spec.f[k].opt) say("missing field “" + k + "”"); return; }
          vcheck(spec.f[k], v[k], q, errs, strict);
        });
        return;
      case "map":
        if (!isObj(v)) return say("expected an object");
        Object.keys(v).forEach(function (k) {
          if (!spec.re.test(k)) errs.push(p + "." + k + ": key is not " + spec.what);
          vcheck(spec.v, v[k], p + "." + k, errs, strict);
        });
        return;
    }
  }
  function valid(spec, v, strict) { var e = []; vcheck(spec, v, "", e, strict); return !e.length; }
  // Keeps what is valid in a stored object: bad map entries are dropped, bad fields fall back to the default.
  // Fields it doesn't know are kept as they are (COMPAT-1): a newer version of the course (the website after an
  // update, or a newer app) may have written them, and an older reader must neither refuse nor drop them.
  function repair(spec, v, d) {
    if (valid(spec, v)) return v;
    if (spec.t === "obj" && isObj(v)) {
      var o = {};
      Object.keys(spec.f).forEach(function (k) {
        var dk = isObj(d) && has(d, k) ? d[k] : undefined;
        var r = has(v, k) ? repair(spec.f[k], v[k], dk) : clone(dk);
        if (r !== undefined) o[k] = r;
      });
      Object.keys(v).forEach(function (k) { if (!has(spec.f, k)) o[k] = v[k]; });
      return o;
    }
    if (spec.t === "map" && isObj(v)) {
      var m = {};
      Object.keys(v).forEach(function (k) { if (spec.re.test(k) && valid(spec.v, v[k])) m[k] = v[k]; });
      return m;
    }
    return clone(d);
  }
  // Progress files and online copies (UZ-PROJECT.md 5.9, COMPAT-1). check(obj) sorts what's wrong with one:
  //   fatal    the file can't be used at all: not a progress file, the other course's, or saved by a newer
  //            version whose format this one doesn't know (schema above 1);
  //   fixable  entries that don't match the format: an import or a sync skips them (repair) and keeps the rest.
  // Unknown fields are neither: they are kept, so files and online copies from newer versions still load.
  var NEWER = t("core.newerFile");
  function progressCheck(obj) {
    if (!isObj(obj)) return { fatal: [t("core.notProgress")], fixable: [] };
    if (obj.app === C.APP_TURKISH) return { fatal: [t("core.turkishFile")], fixable: [] };   // one clear message each (UZ-PROJECT.md 5.9)
    if (obj.app === C.APP_TURKMEN) return { fatal: [t("core.turkmenFile")], fixable: [] };
    var parts = ["course", "cards", "settings"], fatal = [];
    var newer = [obj.schema].concat(parts.map(function (n) { return isObj(obj[n]) ? obj[n].schema : null; }))
      .some(function (n) { return typeof n === "number" && n > 1; });
    if (newer) return { fatal: [NEWER], fixable: [] };
    if (obj.app !== C.APP) fatal.push("app: this isn't a Daily Uzbek progress file (must be " + JSON.stringify(C.APP) + ")");
    if (obj.schema !== 1) fatal.push("schema: must be 1");
    parts.forEach(function (n) {
      if (!isObj(obj[n])) fatal.push(n + ": missing");
      else if (obj[n].schema !== 1) fatal.push(n + ".schema: must be 1");
    });
    var fixable = [], said = {};
    vcheck(SPEC.progress, obj, "", fixable, false);
    if (fatal.length) {                                   // the rest of the report, without saying the same thing twice
      fatal.forEach(function (m) { said[m.split(":")[0]] = 1; });
      return { fatal: fatal.concat(fixable.filter(function (m) { var k = m.split(":")[0]; return !said[k] && !said[k.split(".")[0]]; })), fixable: [] };
    }
    return { fatal: [], fixable: fixable };
  }
  // Errors in an exported progress file, as messages (empty when it matches the format exactly).
  // opts.strict also reports unknown fields: our own exports must have none.
  function validateProgress(obj, opts) {
    var c = progressCheck(obj), e = c.fatal.concat(c.fixable);
    if (opts && opts.strict && !c.fatal.length) { e = []; vcheck(SPEC.progress, obj, "", e, true); }
    return e;
  }
  // Two copies of the progress made into one (sync, and "Combine" when importing a file). Nothing done on
  // either side is lost: lessons and units keep the best of both, cards and mistakes the latest answer, and
  // XP and the day logs what was earned on each. Fields this version doesn't know are carried along.
  function laterIso(a, b) { return !a ? b : !b ? a : (a > b ? a : b); }
  function maxDays(a, b) {
    var out = {};
    [a || {}, b || {}].forEach(function (d) { Object.keys(d).forEach(function (k) { out[k] = Math.max(out[k] || 0, d[k] || 0); }); });
    return out;
  }
  function carry(out, b) { Object.keys(b || {}).forEach(function (k) { if (!has(out, k)) out[k] = clone(b[k]); }); }
  function mergeCourse(a, b, now) {
    var out = clone(a);
    carry(out, b);
    Object.keys(b.lessons || {}).forEach(function (id) {
      var x = out.lessons[id], y = b.lessons[id];
      if (!x) { out.lessons[id] = clone(y); return; }
      var m = Object.assign({}, y, x, { first: x.first < y.first ? x.first : y.first, last: laterIso(x.last, y.last), runs: Math.max(x.runs, y.runs), best: Math.max(x.best, y.best), xp: Math.max(x.xp, y.xp) });
      delete m.via;
      if (x.via === "test" && y.via === "test") m.via = "test";           // done for real on either side beats "tested out"
      out.lessons[id] = m;
    });
    Object.keys(b.units || {}).forEach(function (id) {
      var x = out.units[id] || {}, y = b.units[id], m = Object.assign({}, y, x);
      ["reviewed", "tested", "guide", "culture"].forEach(function (k) { var v = laterIso(x[k], y[k]); if (v) m[k] = v; else delete m[k]; });
      if (x.reviewBest != null || y.reviewBest != null) m.reviewBest = Math.max(x.reviewBest || 0, y.reviewBest || 0);
      out.units[id] = m;
    });
    Object.keys(b.mistakes || {}).forEach(function (id) {
      var x = out.mistakes[id], y = b.mistakes[id];
      if (!x || y.last > x.last) out.mistakes[id] = clone(y);
    });
    // XP: start from the copy with more, and add what the other earned on days the first doesn't know about.
    var big = a.xp.total >= b.xp.total ? a.xp : b.xp, small = big === a.xp ? b.xp : a.xp, extra = 0;
    Object.keys(small.days || {}).forEach(function (d) { extra += Math.max(0, (small.days[d] || 0) - ((big.days || {})[d] || 0)); });
    out.xp = Object.assign({}, clone(b.xp), clone(a.xp), { total: big.total + extra, days: maxDays(a.xp.days, b.xp.days) });
    var sa = a.streak, sb = b.streak, newer = (sb.last || "") > (sa.last || "") ? sb : sa;
    out.streak = Object.assign({}, clone(sb), clone(sa), { current: newer.current, best: Math.max(sa.best, sb.best, newer.current), last: newer.last });
    out.updated = iso(now);
    return out;
  }
  function mergeCards(a, b, now) {
    var out = clone(a);
    carry(out, b);
    Object.keys(b.cards || {}).forEach(function (k) {
      var x = out.cards[k], y = b.cards[k];
      if (!x || (y.last || 0) > (x.last || 0)) out.cards[k] = clone(y);
    });
    Object.keys(b.days || {}).forEach(function (d) {
      var x = out.days[d] || {}, y = b.days[d], m = {};
      Object.keys(x).concat(Object.keys(y)).forEach(function (f) { m[f] = Math.max(x[f] || 0, y[f] || 0); });
      out.days[d] = m;
    });
    out.updated = iso(now);
    return out;
  }

  function xpOn(course, day) { return (course.xp.days && course.xp.days[day]) || 0; }
  function addXp(course, settings, n, now) {
    n = Math.max(0, Math.round(n || 0));
    var day = dayOf(now, hourOf(settings));
    course.xp.total += n;
    course.xp.days[day] = xpOn(course, day) + n;
    return n;
  }
  // Takes back XP given today (Undo of a flashcard answer), never below zero.
  function removeXp(course, settings, n, now) {
    var day = dayOf(now, hourOf(settings));
    n = Math.min(Math.max(0, Math.round(n || 0)), xpOn(course, day));
    course.xp.total = Math.max(0, course.xp.total - n);
    if (course.xp.days[day] !== undefined) course.xp.days[day] -= n;
    return n;
  }
  // A day counts toward the streak once a lesson (or a unit review, or a mistakes practice) is finished,
  // or once 10 cards have been studied (6.3). Missing a day starts again from 1.
  function creditDay(course, settings, now) {
    var day = dayOf(now, hourOf(settings)), s = course.streak;
    if (s.last === day) return false;
    s.current = s.last && daysBetween(s.last, day) === 1 ? s.current + 1 : 1;
    if (s.current > s.best) s.best = s.current;
    s.last = day;
    return true;
  }
  // The streak as the learner sees it today: 0 once a whole day has been missed.
  function streakView(course, settings, now) {
    var day = dayOf(now, hourOf(settings)), s = course.streak;
    var gap = s.last ? daysBetween(s.last, day) : null;
    var alive = gap !== null && gap <= 1;
    return { current: alive ? s.current : 0, best: s.best, done: gap === 0 || gap < 0, last: s.last };
  }
  function goalView(course, settings, now) {
    var today = xpOn(course, dayOf(now, hourOf(settings))), goal = settings.dailyGoal;
    return { xp: today, goal: goal, met: today >= goal, ratio: Math.min(1, today / goal) };
  }
  function round3(x) { return Math.round(x * 1000) / 1000; }
  function goalAfter(course, settings, now, before) {
    var g = goalView(course, settings, now);
    return { today: g.xp, goal: g.goal, met: g.met, justMet: g.met && before < g.goal };
  }

  // result: { correct: exercises right on the first try, counted: exercises counted } (6.2)
  function finishLesson(course, settings, lessonId, result, now) {
    now = ms(now);
    var counted = Math.max(0, result.counted | 0), correct = Math.min(Math.max(0, result.correct | 0), counted);
    var score = counted ? round3(correct / counted) : 0, perfect = counted > 0 && correct === counted;
    var rec = course.lessons[lessonId], repeat = !!rec && !rec.via;
    var full = correct * C.XP.correct + C.XP.finish + (perfect ? C.XP.perfect : 0);
    var before = xpOn(course, dayOf(now, hourOf(settings)));
    var xp = addXp(course, settings, repeat ? full * C.XP.repeat : full, now);
    course.lessons[lessonId] = {
      first: rec ? rec.first : dayOf(now, hourOf(settings)), last: iso(now), runs: repeat ? rec.runs + 1 : 1,
      best: repeat ? Math.max(rec.best, score) : score, xp: (repeat ? rec.xp : 0) + xp
    };
    var newDay = creditDay(course, settings, now);
    return { xp: xp, score: score, perfect: perfect, repeat: repeat, streak: streakView(course, settings, now), streakUp: newDay, goal: goalAfter(course, settings, now, before) };
  }
  function finishReview(course, settings, unitId, result, now) {
    now = ms(now);
    var counted = Math.max(0, result.counted | 0), correct = Math.min(Math.max(0, result.correct | 0), counted);
    var score = counted ? round3(correct / counted) : 0, passed = score >= C.PASS;
    var before = xpOn(course, dayOf(now, hourOf(settings)));
    var u = course.units[unitId] || (course.units[unitId] = {});
    u.reviewBest = Math.max(u.reviewBest || 0, score);
    if (passed) u.reviewed = iso(now);
    var xp = addXp(course, settings, correct * C.XP.correct + (passed ? C.XP.review : 0), now);
    var newDay = creditDay(course, settings, now);
    return { xp: xp, score: score, passed: passed, streak: streakView(course, settings, now), streakUp: newDay, goal: goalAfter(course, settings, now, before) };
  }
  // A passed "jump here" test marks the given lessons done, without XP (6.1).
  function finishTest(course, settings, unitId, lessonIds, result, now) {
    now = ms(now);
    var counted = Math.max(0, result.counted | 0), correct = Math.min(Math.max(0, result.correct | 0), counted);
    var score = counted ? round3(correct / counted) : 0, passed = score >= C.PASS, marked = [];
    if (passed) {
      (lessonIds || []).forEach(function (id) {
        if (course.lessons[id]) return;
        course.lessons[id] = { first: dayOf(now, hourOf(settings)), last: iso(now), runs: 1, best: score, xp: 0, via: "test" };
        marked.push(id);
      });
      (course.units[unitId] || (course.units[unitId] = {})).tested = iso(now);
    }
    return { score: score, passed: passed, marked: marked };
  }
  function finishPractice(course, settings, result, now) {
    now = ms(now);
    var before = xpOn(course, dayOf(now, hourOf(settings)));
    var xp = addXp(course, settings, Math.max(0, result.correct | 0) * C.XP.correct, now);
    var newDay = creditDay(course, settings, now);
    return { xp: xp, streak: streakView(course, settings, now), streakUp: newDay, goal: goalAfter(course, settings, now, before) };
  }
  // Every answered exercise: a wrong answer is remembered; a right one counts toward clearing it (6.1, practice).
  function answered(course, exerciseId, correct, now) {
    var m = course.mistakes[exerciseId];
    if (!correct) { m = m || { n: 0, ok: 0, last: iso(now) }; m.n += 1; m.last = iso(now); course.mistakes[exerciseId] = m; }
    else if (m) { m.ok += 1; m.last = iso(now); }
    var keys = Object.keys(course.mistakes);
    if (keys.length > C.MAX_MISTAKES) {
      keys.sort(function (a, b) { return course.mistakes[a].last < course.mistakes[b].last ? -1 : course.mistakes[a].last > course.mistakes[b].last ? 1 : 0; });
      keys.slice(0, keys.length - C.MAX_MISTAKES).forEach(function (k) { delete course.mistakes[k]; });
    }
    return course.mistakes[exerciseId] || null;
  }
  // Exercises still to practice (n > ok), oldest first.
  function mistakesDue(course) {
    return Object.keys(course.mistakes).filter(function (k) { var m = course.mistakes[k]; return m.n > m.ok; })
      .sort(function (a, b) { var x = course.mistakes[a].last, y = course.mistakes[b].last; return x < y ? -1 : x > y ? 1 : a < b ? -1 : 1; });
  }
  function markRead(course, unitId, kind, now) {
    if (kind !== "guide" && kind !== "culture") throw new Error("kind is guide or culture");
    (course.units[unitId] || (course.units[unitId] = {}))[kind] = iso(now);
  }
  function pruneDays(days, settings, now) {
    var cut = addDays(dayOf(now, hourOf(settings)), -C.KEEP_DAYS);
    Object.keys(days).forEach(function (d) { if (d < cut) delete days[d]; });
  }
  // Achievements (the Turkish course's UI-5): read from the progress, so nothing new is stored and they follow the
  // learner with an exported file. Each: { id, uz, en, text, have, need, done, glyph, hue } (hue: a level id or "gold").
  // The streak titles are the ranks of Uzbek crafts: şogird (apprentice), usta (craftsman), ustoz (master and teacher).
  // The Uzbek names are AI-written and wait for the native review (UZ-PROJECT.md 9), like all Uzbek text; they are
  // listed in the progress log (UZ-BUILD-1).
  function achievements(index, course, cards, settings, now) {
    now = ms(now);
    var f = flatten(index), ready = f.units.filter(function (u) { return u.status === "ready"; });
    var lessonIds = Object.keys(course.lessons), perfect = 0;
    lessonIds.forEach(function (id) { var r = course.lessons[id]; if (r.best >= 1 && !r.via) perfect += 1; });
    var unitsDone = ready.filter(function (u) { return unitDone(index, course, u.id); }).length;
    var units = Object.keys(course.units), count = function (k) { return units.filter(function (id) { return !!course.units[id][k]; }).length; };
    var lvlDone = function (lv) {   // [units done, units in the level] (unwritten units count toward the total)
      var us = f.units.filter(function (u) { return u.level === lv; });
      return [us.filter(function (u) { return u.status === "ready" && unitDone(index, course, u.id); }).length, us.length || 12];
    };
    var a1 = lvlDone("a1"), a2 = lvlDone("a2"), b1 = lvlDone("b1"), b2 = lvlDone("b2");
    var best = Math.max(course.streak.best || 0, streakView(course, settings, now).current);
    var goal = settings.dailyGoal, xpDays = course.xp.days;
    var goalDays = Object.keys(xpDays).filter(function (d) { return xpDays[d] >= goal; }).length;
    var bigDay = Object.keys(xpDays).reduce(function (m, d) { return Math.max(m, xpDays[d]); }, 0);
    var cdays = (cards && cards.days) || {}, active = {}, cardDay = 0;
    Object.keys(xpDays).forEach(function (d) { if (xpDays[d] > 0) active[d] = true; });
    Object.keys(cdays).forEach(function (d) { var n = (cdays[d]["new"] || 0) + (cdays[d].reviews || 0); if (n > 0) active[d] = true; cardDay = Math.max(cardDay, n); });
    var words = {}, known = {};
    Object.keys((cards && cards.cards) || {}).forEach(function (k) { var c = cards.cards[k], w = k.split(":")[0]; if (c.ivl > 0) words[w] = true; if (c.ivl >= 21) known[w] = true; });
    var nWords = Object.keys(words).length, nKnown = Object.keys(known).length;
    var cleared = Object.keys(course.mistakes).filter(function (k) { var m = course.mistakes[k]; return m.n > 0 && m.ok >= m.n; }).length;
    var repeats = lessonIds.filter(function (id) { return course.lessons[id].runs > 1; }).length;
    var list = [
      // lessons and units
      ["first-lesson", "Birinçi qadam", lessonIds.length, 1, "1", "a1"],
      ["lessons-10", "Ön dars", lessonIds.length, 10, "10", "a1"],
      ["lessons-50", "Ellik dars", lessonIds.length, 50, "50", "a1"],
      ["perfect", "Xatosiz", perfect, 1, "✓", "gold"],
      ["perfect-10", "Mukammal", perfect, 10, "✓✓", "gold"],
      ["repeat-5", "Qaytadan", repeats, 5, "↻", "a2"],
      ["first-unit", "Birinçi bölim", unitsDone, 1, "◆", "a2"],
      ["units-5", "Beş bölim", unitsDone, 5, "5◆", "a2"],
      ["golden-tile", "Oltin bölim", count("reviewed"), 1, "★", "gold"],
      ["golden-5", "Oltin devor", count("reviewed"), 5, "5★", "gold"],
      ["mistakes-10", "Tuzatiş", cleared, 10, "✗→✓", "b1"],
      // levels
      ["a1", "A1 tamom", a1[0], a1[1], "A1", "a1"],
      ["a2", "A2 tamom", a2[0], a2[1], "A2", "a2"],
      ["b1", "B1 tamom", b1[0], b1[1], "B1", "b1"],
      ["b2", "B2 tamom", b2[0], b2[1], "B2", "b2"],
      // regularity
      ["streak-3", "Şogird", best, 3, "3", "a1"],
      ["streak-7", "Usta", best, 7, "7", "a1"],
      ["streak-30", "Ustoz", best, 30, "30", "a1"],
      ["streak-100", "Uluğ ustoz", best, 100, "100", "gold"],
      ["goal-7", "Maqsad", goalDays, 7, "◎", "b1"],
      ["goal-30", "Iroda", goalDays, 30, "◎◎", "b1"],
      ["days-50", "Sodiq", Object.keys(active).length, 50, "50d", "b1"],
      ["big-day", "Mehnatkaş", bigDay, 100, "⚡", "a1"],
      // words: the deck has 1,600 (UZ-PROJECT.md 7.8)
      ["words-100", "Yuz söz", nWords, 100, "100", "a2"],
      ["words-500", "Beş yuz söz", nWords, 500, "500", "a2"],
      ["words-1600", "Ming olti yuz söz", nWords, 1600, "1600", "a2"],
      ["known-100", "Kuçli xotira", nKnown, 100, "∞", "a2"],
      ["cards-100", "Uzoq yöl", cardDay, 100, "🂠", "a2"],
      // reading
      ["guides-12", "Kitobsevar", count("guide"), 12, "§", "b1"],
      ["culture-12", "Sayyoh", count("culture"), 12, "✦", "b1"],
      // XP
      ["xp-1000", "Ming XP", course.xp.total, 1000, "1K", "gold"],
      ["xp-5000", "Beş ming XP", course.xp.total, 5000, "5K", "gold"],
      ["xp-10000", "Ön ming XP", course.xp.total, 10000, "10K", "gold"]
    ];
    // Each: [id, Uzbek name, have, need, glyph, hue]; the name and text in the learner's language are ach.<id>.name and .text.
    return list.map(function (a) {
      return { id: a[0], uz: a[1], en: t("ach." + a[0] + ".name"), text: t("ach." + a[0] + ".text", { n: a[3] }), have: Math.min(a[2], a[3]), need: a[3], done: a[2] >= a[3], glyph: a[4], hue: a[5] };
    });
  }

  // ───────────────────────────── 9. progress store (PROJECT.md 3, 5.9) ─────────────────────────────
  // createStore(storage): storage is window.localStorage or anything with getItem/setItem/removeItem;
  // null keeps everything in memory. store.problem tells the page what to say:
  //   "unavailable"  storage blocked or missing: progress lasts until the page is closed
  //   "quota"        a write failed: the latest progress is only in memory
  //   "corrupt"      a saved key couldn't be read and was replaced by defaults (store.corrupt keeps the raw text)
  var NAMES = ["course", "cards", "settings"];
  function createStore(storage) {
    var mem = {}, cache = {}, subs = [];
    var store = { persistent: false, problem: null, corrupt: {} };
    if (storage) {
      try { storage.setItem("uzb:v1:probe", "1"); storage.removeItem("uzb:v1:probe"); store.persistent = true; }
      catch (e) { store.problem = "unavailable"; }
    } else store.problem = "unavailable";

    function raw(name) {
      var k = C.KEYS[name];
      if (store.persistent) { try { var v = storage.getItem(k); if (v !== null) return v; } catch (e) { /* fall through */ } }
      return has(mem, k) ? mem[k] : null;
    }
    function get(name) {
      if (cache[name]) return cache[name];
      var r = raw(name), v = defaults(name);
      if (r !== null) {
        var parsed;
        try { parsed = JSON.parse(r); } catch (e) { parsed = null; }
        if (isObj(parsed) && parsed.schema === 1) v = repair(SPEC[name], parsed, defaults(name));
        else { store.corrupt[name] = r; store.problem = store.problem || "corrupt"; }
      }
      return (cache[name] = v);
    }
    function put(name, v, now) {
      var s = get("settings");
      if (name === "course") { v.updated = iso(now); pruneDays(v.xp.days, s, now); }
      if (name === "cards") { v.updated = iso(now); pruneDays(v.days, s, now); }
      var text = JSON.stringify(v), k = C.KEYS[name];
      cache[name] = v; mem[k] = text;
      if (store.persistent) { try { storage.setItem(k, text); } catch (e) { store.problem = "quota"; } }
      emit(name);
    }
    function emit(name) { subs.slice().forEach(function (fn) { try { fn(name); } catch (e) { setTimeout(function () { throw e; }); } }); }

    store.course = function () { return get("course"); };
    store.cards = function () { return get("cards"); };
    store.settings = function () { return get("settings"); };
    // update("course", fn): fn changes the object in place; the store saves it and returns fn's result
    store.update = function (name, fn, now) { var v = get(name); var r = fn(v); put(name, v, ms(now)); return r; };
    store.setSettings = function (patch) {
      var merged = clone(get("settings"));
      Object.keys(patch || {}).forEach(function (k) { if (has(C.SETTINGS, k) && k !== "schema") merged[k] = patch[k]; });
      var fixed = repair(SPEC.settings, merged, get("settings"));
      put("settings", fixed);
      return fixed;
    };
    store.exportData = function (now) {
      return { app: C.APP, schema: 1, exported: iso(now), course: clone(get("course")), cards: clone(get("cards")), settings: clone(get("settings")) };
    };
    // Replaces all progress with an exported file (or an online copy, when syncing). Returns { ok, errors, skipped }.
    // Entries that don't match the format are skipped (skipped: how many problems were found), unknown fields
    // are kept (COMPAT-1). opts.combine: merges the file into this device's progress instead of replacing it,
    // and keeps this device's settings.
    store.importData = function (obj, opts) {
      var chk = progressCheck(obj);
      if (chk.fatal.length) return { ok: false, errors: chk.fatal, skipped: 0 };
      var now = Date.now(), parts = {
        settings: repair(SPEC.settings, clone(obj.settings), get("settings")),
        course: repair(SPEC.course, clone(obj.course), defaults("course", now)),
        cards: repair(SPEC.cards, clone(obj.cards), defaults("cards", now))
      };
      if (opts && opts.combine) {
        parts.course = mergeCourse(get("course"), parts.course, now);
        parts.cards = mergeCards(get("cards"), parts.cards, now);
        parts.settings = clone(get("settings"));
      }
      cache = {};
      put("settings", parts.settings);
      ["course", "cards"].forEach(function (n) {           // keep the file's own "updated" times
        var v = parts[n], text = JSON.stringify(v), k = C.KEYS[n];
        cache[n] = v; mem[k] = text;
        if (store.persistent) { try { storage.setItem(k, text); } catch (e) { store.problem = "quota"; } }
        emit(n);
      });
      store.corrupt = {};
      if (store.problem === "corrupt") store.problem = null;
      return { ok: true, errors: [], skipped: chk.fixable.length };
    };
    store.reset = function () {
      NAMES.forEach(function (n) { put(n, defaults(n)); });
      store.corrupt = {};
      if (store.problem === "corrupt") store.problem = null;
    };
    // fn(name) after every save here, and when another tab changes the progress
    store.onChange = function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; };
    store.forget = function (name) { if (name) delete cache[name]; else cache = {}; };

    // Shortcuts for the pages: each one changes the course progress and saves it.
    var S_ = store.settings;
    store.finishLesson = function (id, result, now) { return store.update("course", function (c) { return finishLesson(c, S_(), id, result, ms(now)); }, now); };
    store.finishReview = function (unitId, result, now) { return store.update("course", function (c) { return finishReview(c, S_(), unitId, result, ms(now)); }, now); };
    store.finishTest = function (unitId, lessonIds, result, now) { return store.update("course", function (c) { return finishTest(c, S_(), unitId, lessonIds, result, ms(now)); }, now); };
    store.finishPractice = function (result, now) { return store.update("course", function (c) { return finishPractice(c, S_(), result, ms(now)); }, now); };
    store.answered = function (exerciseId, correct, now) { return store.update("course", function (c) { return answered(c, exerciseId, correct, ms(now)); }, now); };
    store.markRead = function (unitId, kind, now) { return store.update("course", function (c) { return markRead(c, unitId, kind, ms(now)); }, now); };
    // A flashcard session wired to this store (6.6): answers are saved, and the 10th card of the day credits the streak.
    store.cardSession = function (deck, opts) {
      opts = opts || {};
      return session({
        deck: deck, cards: get("cards"), settings: get("settings"), course: get("course"), index: opts.index, now: opts.now, rng: opts.rng,
        save: function (cards, now) { put("cards", cards, now); },
        onCredit: function (now) { store.update("course", function (c) { creditDay(c, get("settings"), now); }, now); },
        onXp: function (n, now) { store.update("course", function (c) { if (n > 0) addXp(c, get("settings"), n, now); else removeXp(c, get("settings"), -n, now); }, now); }
      });
    };
    // Suspends (on = true) or unsuspends flashcards by key ("fc-0042:uz-en"); returns how many changed.
    // A suspended card keeps its schedule and returns to it; a card never studied goes back to new.
    store.setSuspended = function (keys, on, now) {
      now = ms(now);
      return store.update("cards", function (c) {
        var n = 0;
        (keys || []).forEach(function (k) {
          if (!RE.cardKey.test(k)) return;
          var s = c.cards[k], susp = !!s && s.s === "suspended";
          if (!!on === susp) return;
          if (on) c.cards[k] = suspend(s || null, now);
          else { var u = unsuspend(s); if (u) c.cards[k] = u; else delete c.cards[k]; }
          n++;
        });
        return n;
      }, now);
    };

    if (storage && root && root.localStorage === storage && typeof root.addEventListener === "function") {
      root.addEventListener("storage", function (e) {
        if (e.key === null) { cache = {}; NAMES.forEach(emit); return; }
        NAMES.forEach(function (n) { if (e.key === C.KEYS[n]) { delete cache[n]; emit(n); } });
      });
    }
    return store;
  }
  var defaultStore = null;
  function browserStorage() {
    if (!root || !root.document) return null;           // Node: memory only
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  // ───────────────────────────── 10. flashcard scheduler (PROJECT.md 6.6) ─────────────────────────────
  var GRADES = { again: 1, hard: 2, good: 3, easy: 4 };
  function gradeOf(g) { var n = typeof g === "string" ? GRADES[g] : g; if (!(n >= 1 && n <= 4)) throw new Error("grade is again, hard, good or easy (1–4)"); return n; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function fuzzed(ivl, rng) {
    var K = C.SRS;
    ivl = Math.min(K.maxIvl, Math.max(1, Math.round(ivl)));
    if (ivl < K.fuzzFrom) return ivl;
    var f = Math.max(1, Math.round(ivl * K.fuzz));
    return Math.min(K.maxIvl, Math.max(1, ivl + Math.floor(rng() * (2 * f + 1)) - f));
  }
  function stepDelay(steps, step, grade) {      // minutes, for learning and relearning cards
    if (grade === 1) return steps[0];
    if (grade === 2) return step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[Math.min(step, steps.length - 1)];
    return steps[step];
  }
  // answer(state or null for a new card, grade, now, settings, rng) → the card's new state (the input is not changed).
  function answer(prev, grade, now, settings, rng) {
    var K = C.SRS, g = gradeOf(grade), hour = hourOf(settings);
    now = ms(now); rng = rng || Math.random;
    var today = dayOf(now, hour);
    var s = prev ? clone(prev) : { s: "learning", due: now, ivl: 0, ease: K.ease, step: 0, reps: 0, lapses: 0, last: now };
    var toReview = function (ivl) { s.s = "review"; s.ivl = ivl; s.step = 0; s.due = dayStart(addDays(today, ivl), hour); };
    var wait = function (min) { s.due = Math.round(now + min * 60000); };
    if (s.s === "suspended") throw new Error("a suspended card can't be answered");

    if (s.s === "learning" || s.s === "relearning") {
      var steps = s.s === "learning" ? K.learn : K.relearn;
      var step = Math.min(s.step, steps.length - 1);
      var relearn = s.s === "relearning";
      if (g === 1) { s.step = 0; wait(stepDelay(steps, 0, 1)); }
      else if (g === 2) { s.step = step; wait(stepDelay(steps, step, 2)); }
      else if (g === 3) {
        if (step + 1 < steps.length) { s.step = step + 1; wait(steps[step + 1]); }
        else toReview(relearn ? Math.max(1, s.ivl) : fuzzed(K.graduate, rng));
      } else toReview(relearn ? Math.max(1, s.ivl) + 1 : fuzzed(K.easy, rng));
    } else {                                                     // review
      var late = Math.max(0, daysBetween(dayOf(s.due, hour), today));
      var ivl = s.ivl, ease = s.ease;
      if (g === 1) {
        s.lapses += 1; s.ease = r2(Math.max(K.minEase, ease - 0.2));
        s.s = "relearning"; s.step = 0; s.ivl = Math.max(1, Math.round(ivl * K.lapse));
        wait(K.relearn[0]);
        if (s.lapses >= K.leech) s.leech = true;
      } else {
        var cap = function (x) { return Math.min(K.maxIvl, Math.round(x)); };
        var hard = cap(Math.max(ivl + 1, ivl * K.hard));
        var good = cap(Math.max(hard + 1, (ivl + late / 2) * ease));
        var easy = cap(Math.max(good + 1, (ivl + late) * ease * K.easyBonus));
        if (g === 2) { s.ease = r2(Math.max(K.minEase, ease - 0.15)); toReview(fuzzed(hard, rng)); }
        else if (g === 3) toReview(fuzzed(good, rng));
        else { s.ease = r2(ease + 0.15); toReview(fuzzed(easy, rng)); }
      }
    }
    s.reps += 1; s.last = now;
    return s;
  }
  // The four buttons' next intervals, without fuzz: [{ ms } or { days }] for again, hard, good, easy.
  function preview(prev, now, settings) {
    now = ms(now);
    return [1, 2, 3, 4].map(function (g) {
      var s = answer(prev, g, now, settings, function () { return 0.5; });
      return s.s === "review" ? { days: s.ivl } : { ms: s.due - now };
    });
  }
  function formatInterval(p) {
    var f = function (key, x) { return t("core.ivl." + key, { n: x, num: num(x) }); };   // 1.5 h in English, 1,5 h in French
    if (p.ms != null) {
      var m = p.ms / 60000;
      if (m < 60) return f("min", Math.round(m * 10) / 10);
      var h = m / 60;
      return h < 24 ? f("h", Math.round(h * 10) / 10) : f("d", Math.round(h / 24));
    }
    var d = p.days;
    if (d < 30) return f("days", d);
    if (d < 365) return f("mo", Math.round(d / 30 * 10) / 10);
    return f("yr", Math.round(d / 365 * 10) / 10);
  }
  function isDue(state, now, settings) {
    if (!state || state.s === "suspended") return false;
    now = ms(now);
    if (state.s === "review") return dayOf(state.due, hourOf(settings)) <= dayOf(now, hourOf(settings));
    return state.due <= now;
  }
  // The other direction of the same card: uz-en and en-uz. A card answered in one direction today buries the other.
  var SIBLING = { "uz-en": "en-uz", "en-uz": "uz-en" };
  function siblingKey(key) { return key.slice(0, 7) + ":" + (SIBLING[key.slice(8)] || "en-uz"); }

  // Suspending (deck browser): the card leaves every session but keeps its schedule; `was` remembers the state
  // to go back to. A card never studied is stored as suspended with reps 0 and no `was`, and unsuspend() → null
  // (new again). Neither function changes its input.
  function suspend(prev, now) {
    if (prev && prev.s === "suspended") return clone(prev);
    if (!prev) return { s: "suspended", due: ms(now), ivl: 0, ease: C.SRS.ease, step: 0, reps: 0, lapses: 0, last: 0 };
    var s = clone(prev);
    s.was = s.s; s.s = "suspended";
    return s;
  }
  function unsuspend(prev) {
    if (!prev) return null;
    if (prev.s !== "suspended") return clone(prev);
    if (!prev.was && !prev.reps) return null;
    var s = clone(prev);
    s.s = prev.was || (prev.ivl > 0 ? "review" : "learning");   // a file without `was`: guess from the interval
    delete s.was;
    return s;
  }

  // The directions that are on: settings.directions holds one or both; when it holds neither, both are on.
  function dirsOf(settings) {
    var list = (settings && settings.directions) || C.DIRS, on = C.DIRS.filter(function (d) { return list.indexOf(d) >= 0; });
    return on.length ? on : C.DIRS.slice();
  }
  // settings.directions set to `mine` (kept in this form for the pages forked from Daily Turkmen, which has two editions).
  function withDirections(list, mine) {
    var keep = (list || []).filter(function (d) { return C.DIRS.indexOf(d) < 0; });
    return C.ALL_DIRS.filter(function (d) { return keep.indexOf(d) >= 0 || (mine || []).indexOf(d) >= 0; });
  }
  // Statistics for the flashcards page. o: { deck, cards: CardsProgress, settings }; only the directions turned on count.
  // How many cards are new (never studied), learning, relearning, young, mature or suspended; leeches counted apart.
  function cardCounts(o) {
    var c = { "new": 0, learning: 0, relearning: 0, young: 0, mature: 0, suspended: 0, leech: 0, total: 0 };
    var dirs = dirsOf(o.settings), all = o.cards.cards;
    o.deck.forEach(function (card) {
      dirs.forEach(function (dir) {
        var s = all[card.id + ":" + dir];
        c.total++;
        if (!s) { c["new"]++; return; }
        if (s.s === "review") c[s.ivl >= C.SRS.mature ? "mature" : "young"]++;
        else c[s.s]++;
        if (s.leech) c.leech++;
      });
    });
    return c;
  }
  // The next n learning days (0 = today): review cards due each day, young and mature, and learning cards due.
  // Overdue cards count for today. Daily limits and burying are not applied: this is what falls due.
  function forecast(o, now, n) {
    now = ms(now); n = n || 30;
    var hour = hourOf(o.settings), today = dayOf(now, hour), out = [], dirs = dirsOf(o.settings), all = o.cards.cards;
    for (var i = 0; i < n; i++) out.push({ day: addDays(today, i), young: 0, mature: 0, learning: 0 });
    o.deck.forEach(function (card) {
      dirs.forEach(function (dir) {
        var s = all[card.id + ":" + dir];
        if (!s || s.s === "suspended") return;
        var k = Math.max(0, daysBetween(today, dayOf(s.due, hour)));
        if (k >= n) return;
        out[k][s.s === "review" ? (s.ivl >= C.SRS.mature ? "mature" : "young") : "learning"]++;
      });
    });
    return out;
  }
  // Retention over the last n learning days, today included (n null: every day kept): the share of answers to
  // cards in review that weren't Again, for young cards, mature cards and all. rate is null without answers.
  // Days saved before the lapse counters existed (5.9) are left out.
  function retention(prog, now, settings, n) {
    var today = dayOf(now, hourOf(settings)), from = n ? addDays(today, -(n - 1)) : "";
    var r = { young: { reviews: 0, lapses: 0 }, mature: { reviews: 0, lapses: 0 }, all: { reviews: 0, lapses: 0 } };
    Object.keys(prog.days).forEach(function (d) {
      var x = prog.days[d];
      if (d < from || d > today || typeof x.lapses !== "number") return;
      var m = x.mature || 0, ml = x.matureLapses || 0;
      r.all.reviews += x.reviews; r.all.lapses += x.lapses;
      r.mature.reviews += m; r.mature.lapses += ml;
      r.young.reviews += x.reviews - m; r.young.lapses += x.lapses - ml;
    });
    ["young", "mature", "all"].forEach(function (k) { r[k].rate = r[k].reviews ? round3(1 - r[k].lapses / r[k].reviews) : null; });
    return r;
  }

  // queue(o, now): what the daily session holds right now (6.6).
  //   o: { deck: cards sorted by rank, cards: CardsProgress, settings, course?, index? }
  //   → { learnNow, learnToday, reviews, news, main (reviews with new cards spread among them), counts }
  function queue(o, now) {
    now = ms(now);
    var st = o.settings, hour = hourOf(st), today = dayOf(now, hour);
    var prog = o.cards, cards = prog.cards, rec = prog.days[today] || { "new": 0, reviews: 0, again: 0 };
    var dirs = dirsOf(st);
    var both = dirs.length === 2, words = {};
    var learnNow = [], learnToday = [], due = [], news = [];
    var buried = function (key) { var b = cards[siblingKey(key)]; return !!(b && b.last && dayOf(b.last, hour) === today); };
    o.deck.forEach(function (card) {
      dirs.forEach(function (dir) {
        var key = card.id + ":" + dir, s = cards[key];
        if (!s) return;
        if (s.s === "learning" || s.s === "relearning") {
          if (s.due <= now) learnNow.push(key); else if (dayOf(s.due, hour) <= today) learnToday.push(key); else return;
          words[card.id] = true;
        } else if (s.s === "review" && dayOf(s.due, hour) <= today) due.push(key);
      });
    });
    var byDue = function (a, b) { return cards[a].due - cards[b].due || (a < b ? -1 : 1); };
    learnNow.sort(byDue); learnToday.sort(byDue); due.sort(byDue);
    var reviews = [], revLeft = Math.max(0, st.reviewsPerDay - rec.reviews);
    due.forEach(function (key) {
      var id = key.slice(0, 7);
      if (reviews.length >= revLeft || words[id] || buried(key)) return;
      words[id] = true; reviews.push(key);
    });
    var newLeft = Math.max(0, st.newPerDay - rec["new"]);
    var taught = function (unit) { return !!(unit && o.course && o.index && unitDone(o.index, o.course, unit)); };
    for (var i = 0; i < o.deck.length && news.length < newLeft; i++) {
      var card = o.deck[i];
      for (var j = 0; j < dirs.length && news.length < newLeft; j++) {
        var key = card.id + ":" + dirs[j];
        if (cards[key] || words[card.id] || buried(key)) continue;
        if (dirs[j] === C.DIRS[1] && both) { var uz = cards[card.id + ":" + C.DIRS[0]]; if (!uz || !(uz.ivl > 0)) continue; }   // production after recognition graduates
        if (st.onlyTaughtWords && !taught(card.unit)) continue;
        words[card.id] = true; news.push(key);
      }
    }
    var main = [], T = reviews.length + news.length, ri = 0, ni = 0;
    for (var k = 0; k < T; k++) {                                // spread the new cards evenly among the reviews
      var isNew = Math.floor((k + 1) * news.length / T) > Math.floor(k * news.length / T);
      main.push(isNew ? news[ni++] : reviews[ri++]);
    }
    return {
      learnNow: learnNow, learnToday: learnToday, reviews: reviews, news: news, main: main,
      counts: { learning: learnNow.length + learnToday.length, review: reviews.length, "new": news.length, total: learnNow.length + learnToday.length + reviews.length + news.length }
    };
  }

  // session(o): one review session. o as for queue(), plus save(cards, now), onCredit(now), onXp(n, now) (n < 0 on Undo), rng.
  //   next(now) → { key, id, dir, kind: "new" | "learning" | "review", card } or { done: true, waitUntil }
  //   answer(key, grade, now) → the card's new state
  //   undo(now) → the key of the last answer, put back as it was (card, day counters, queue) and shown next; null if none.
  //     One step only; a streak day already credited stays credited.
  function session(o) {
    var st = o.settings, hour = hourOf(st), prog = o.cards;
    var byId = {};
    o.deck.forEach(function (c) { byId[c.id] = c; });
    var main = queue(o, o.now).main.slice();
    var stats = { answered: 0, again: 0, "new": 0, reviews: 0, xp: 0 };
    var last = null, redo = null;   // what undo() restores; the key it put back
    var dirsOn = function (key) { return dirsOf(st).indexOf(key.slice(8)) >= 0 && byId[key.slice(0, 7)]; };
    var learning = function (until) {
      return Object.keys(prog.cards).filter(function (k) {
        var s = prog.cards[k];
        return (s.s === "learning" || s.s === "relearning") && s.due <= until && dirsOn(k);
      }).sort(function (a, b) { return prog.cards[a].due - prog.cards[b].due; });
    };
    var item = function (key) {
      var s = prog.cards[key];
      return { key: key, id: key.slice(0, 7), dir: key.slice(8), kind: !s ? "new" : s.s === "review" ? "review" : "learning", card: byId[key.slice(0, 7)] };
    };
    var dayRec = function (now) { return prog.days[dayOf(now, hour)] || { "new": 0, reviews: 0, again: 0 }; };
    var stillOk = function (key, now) {
      var s = prog.cards[key], today = dayOf(now, hour), b = prog.cards[siblingKey(key)];
      if (b && b.last && dayOf(b.last, hour) === today) return false;
      if (!s) return dayRec(now)["new"] < st.newPerDay;
      return s.s === "review" && dayOf(s.due, hour) <= today && dayRec(now).reviews < st.reviewsPerDay;
    };
    return {
      stats: stats,
      next: function (now) {
        now = ms(now);
        if (redo) { var r = prog.cards[redo]; if ((!r || r.s !== "suspended") && dirsOn(redo)) return item(redo); redo = null; }
        var l = learning(now);
        if (l.length) return item(l[0]);
        while (main.length) { if (stillOk(main[0], now)) return item(main[0]); main.shift(); }
        l = learning(now + C.SRS.learnAhead * 60000);
        if (l.length) return item(l[0]);
        var later = learning(dayStart(addDays(dayOf(now, hour), 1), hour) - 1);
        return { done: true, waitUntil: later.length ? prog.cards[later[0]].due : null };
      },
      answer: function (key, grade, now) {
        now = ms(now);
        var prev = prog.cards[key] || null, g = gradeOf(grade);
        var s = answer(prev, g, now, st, o.rng);
        var day = dayOf(now, hour);
        last = { key: key, prev: prev ? clone(prev) : null, day: day, rec: clone(prog.days[day]) || null, main: main.slice(), stats: clone(stats) };
        redo = null;
        prog.cards[key] = s;
        var d = prog.days[day] || (prog.days[day] = { "new": 0, reviews: 0, again: 0, lapses: 0, mature: 0, matureLapses: 0 });
        var before = d["new"] + d.reviews;
        if (!prev) { d["new"] += 1; stats["new"] += 1; }
        else if (prev.s === "review") {                  // retention counters (5.9): Again on a card in review is a lapse
          var mature = prev.ivl >= C.SRS.mature;
          d.reviews += 1; stats.reviews += 1;
          d.lapses = (d.lapses || 0) + (g === 1 ? 1 : 0);
          if (mature) { d.mature = (d.mature || 0) + 1; d.matureLapses = (d.matureLapses || 0) + (g === 1 ? 1 : 0); }
        }
        if (g === 1) { d.again += 1; stats.again += 1; }
        stats.answered += 1;
        // XP for flashcards: 1 per card for the first C.CARD_XP_DAY cards of the day; a card already answered today earns nothing
        var earned = 0;
        if (!(prev && prev.last && dayOf(prev.last, hour) === day) && (d.xp || 0) < C.CARD_XP_DAY) { d.xp = (d.xp || 0) + 1; earned = C.XP.card; }
        last.xp = earned; stats.xp += earned;
        main = main.filter(function (k) { return k !== key; });
        if (o.save) o.save(prog, now);
        if (earned && o.onXp) o.onXp(earned, now);
        if (before < C.STREAK_CARDS && d["new"] + d.reviews >= C.STREAK_CARDS && o.onCredit) o.onCredit(now);
        return s;
      },
      undo: function (now) {
        if (!last) return null;
        var u = last;
        last = null;
        if (u.prev) prog.cards[u.key] = u.prev; else delete prog.cards[u.key];
        if (u.rec) prog.days[u.day] = u.rec; else delete prog.days[u.day];
        main = u.main;
        Object.keys(u.stats).forEach(function (k) { stats[k] = u.stats[k]; });
        redo = u.key;
        if (o.save) o.save(prog, ms(now));
        if (u.xp && o.onXp) o.onXp(-u.xp, ms(now));
        return u.key;
      },
      canUndo: function () { return !!last; },
      // XP the last answer earned (0 when none), and how many of today's flashcard XP are taken
      lastXp: function () { return last ? last.xp || 0 : 0; },
      xpToday: function (now) { var r = prog.days[dayOf(now == null ? Date.now() : ms(now), hour)]; return { xp: (r && r.xp) || 0, max: C.CARD_XP_DAY }; },
      counts: function (now) { return queue(o, now == null ? Date.now() : now).counts; }
    };
  }

  // ───────────────────────────── 11. typed input (PROJECT.md 6.5) ─────────────────────────────
  // No speech in this course (UZ-PROJECT.md 2): most browsers and the iPhone have no Uzbek voice. When recordings come,
  // audio arrives with an `audio` field in the schemas (UZ-PROJECT.md 5.0).
  // Typed answers: Uzbek input fields, and inserting a letter from the keyboard bar (ʼ is U+02BC) at the caret.
  function prepInput(el, lang) {
    el.setAttribute("lang", lang || "uz");
    el.setAttribute("autocapitalize", "off");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("autocomplete", "off");
    el.setAttribute("spellcheck", "false");
    return el;
  }
  function insertText(el, text) {
    var a = el.selectionStart, b = el.selectionEnd;
    if (typeof a === "number" && typeof el.setRangeText === "function") el.setRangeText(text, a, b, "end");
    else el.value += text;
    el.dispatchEvent(new root.Event("input", { bubbles: true }));
    el.focus();
  }

  // ───────────────────────────── 12. analytics (PROJECT.md 3) ─────────────────────────────
  var EVENTS = { uzb_lesson_complete: ["lesson", "score"], uzb_cards_session: ["reviewed"] };
  function track(name, params) {
    if (!EVENTS[name]) return false;
    var p = {};
    EVENTS[name].forEach(function (k) { if (params && has(params, k)) p[k] = params[k]; });
    try { if (root && typeof root.gtag === "function") { root.gtag("event", name, p); return true; } } catch (e) { /* never break a page */ }
    return false;
  }

  // The Turkish course's iPhone app marks its copies of the pages <html data-app="ios">. The Uzbek course has no app
  // (UZ-PROJECT.md 1) and no page sets it, so this is null; it stays for the pages forked from Daily Turkmen.
  var APP = (root && root.document && root.document.documentElement && root.document.documentElement.getAttribute("data-app")) || null;

  var UZB = {
    C: C, RE: RE, app: APP,
    // the edition (English only) and its strings
    EDITION: "en", t: t, num: num, date: date, time: time,
    // the exercise ID sent to item_stats (5.4): one edition, so the ID itself (UZ-ACCT)
    statId: function (id) { return id; },
    // helpers
    esc: esc, iso: iso, dayOf: dayOf, today: function (settings, now) { return dayOf(now, hourOf(settings)); },
    dayStart: dayStart, addDays: addDays, daysBetween: daysBetween, uzLower: uzLower, uzUpper: uzUpper,
    // 7.1 the spelling, and the checker's folds (6.4)
    spell: spell, spelling: spelling, setSpelling: setSpelling, show: show, fold: fold, bare: bare,
    // 5.1 markup
    rich: rich, uzRich: uzRich, seg: seg, plain: plain, href: href, guideHref: guideHref, guidePath: guidePath,
    // 6.4 checker
    expand: expand, norm: norm, joinParticle: joinParticle, check: check, answerSpec: answerSpec, checkExercise: checkExercise, distance: distance,
    // data
    data: data,
    // 6.1 path
    path: { flatten: flatten, lessonDone: lessonDone, lessonUnlocked: lessonUnlocked, unitState: unitState, unitDone: unitDone,
            nextLesson: nextLesson, nextPlanned: nextPlanned, testLessons: testLessons },
    // 5.9, 6.3 progress (pure functions on the stored objects)
    progress: { defaults: defaults, finishLesson: finishLesson, finishReview: finishReview, finishTest: finishTest,
                finishPractice: finishPractice, answered: answered, mistakesDue: mistakesDue, markRead: markRead,
                addXp: addXp, creditDay: creditDay, streak: streakView, goal: goalView, validate: validateProgress, check: progressCheck, repair: repair, SPEC: SPEC, NEWER: NEWER,
                mergeCourse: mergeCourse, mergeCards: mergeCards,
                achievements: achievements },
    createStore: createStore,
    // 6.6 scheduler
    srs: { answer: answer, preview: preview, format: formatInterval, isDue: isDue, queue: queue, session: session, sibling: siblingKey, GRADES: GRADES,
           suspend: suspend, unsuspend: unsuspend, cardCounts: cardCounts, forecast: forecast, retention: retention,
           directions: dirsOf, withDirections: withDirections },
    // 6.5 typing (no speech)
    prepInput: prepInput, insertText: insertText,
    track: track
  };
  // UZB.store: the page's store on localStorage, created on first use.
  Object.defineProperty(UZB, "store", {
    enumerable: true,
    get: function () { return defaultStore || (defaultStore = createStore(browserStorage())); }
  });
  return UZB;
});
