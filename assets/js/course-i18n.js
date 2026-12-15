/* © 2026 Grégoire Maillard. All rights reserved. Not open source: see /LICENSE.txt */
/* What the two courses' editions share (turkish/FR.md 4.5, turkmen/TM-FR.md 4): Daily Turkish (/turkish*.html,
   assets/js/turkish.js) and Daily Turkmen (its pages in turkmen/, assets/js/turkmen.js) each have an English and a French edition,
   and both read them the same way. Written once here, in FR-BUILD-1 of the Turkish French edition, from turkmen.js.

   A classic script like the course scripts: every page of both courses loads it before its course script,
   <script defer src="/assets/js/course-i18n.js"></script>, and it exposes window.CourseI18n. In Node, require()
   returns the same object (the course scripts, both validators and both test.mjs use it).

     1. The edition: the page's <html lang> ("fr": French, anything else English)
     2. Interface strings: t() with Intl.PluralRules, num(), date(), time() (TM-FR.md 4.4)
     3. The language switch and the French-browser notice (TM-FR.md 3.3), which each course's pages.mjs writes, and the
        language chosen with it, saved to a signed-in learner's profile (FR.md 12.1)
     4. The French answer checker (TM-FR.md 7.2; FR.md 7.2), with the course's letter fold as a parameter

   No dependencies, no build step. Typed answers never leave the page. */
(function (root, factory) {
  var CI = factory(root);
  if (typeof module === "object" && module.exports) module.exports = CI;
  if (root && root.document) root.CourseI18n = CI;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }

  // ───────────────────────────── 1. the edition ─────────────────────────────
  // A French page (written by the course's pages.mjs) says <html lang="fr">; every other page, and Node, is English.
  function edition() {
    try { var el = root && root.document && root.document.documentElement; return el && /^fr(?:-|$)/i.test(el.getAttribute("lang") || "") ? "fr" : "en"; }
    catch (e) { return "en"; }
  }

  // ───────────────────────────── 2. interface strings ─────────────────────────────
  // strings({ edition, locale, inline, load }) → { STR, t, num, date, time }
  //   inline: the object a page inlines (window.TRK_STRINGS, window.TKM_STRINGS), used when it is there;
  //   load(lang): in Node, the course's string file for "en" or "fr" (the French over the English for a French edition).
  // One flat object of keys; a key missing from both shows itself.
  function strings(o) {
    var ed = o.edition === "fr" ? "fr" : "en", locale = o.locale;
    var STR = (function () {
      if (o.inline && typeof o.inline === "object") return o.inline;
      if (typeof o.load === "function") {
        try {
          var en = o.load("en"), out = {};
          Object.keys(en).forEach(function (k) { out[k] = en[k]; });
          if (ed === "fr") { var fr = o.load("fr"); Object.keys(fr).forEach(function (k) { if (k.charAt(0) !== "_") out[k] = fr[k]; }); }
          return out;
        } catch (e) { /* no string files: keys are shown */ }
      }
      return {};
    })();
    var PLURALS = typeof Intl === "object" && typeof Intl.PluralRules === "function" ? new Intl.PluralRules(ed) : null;
    // t("common.lessons", { n: 3 }) → "3 lessons". A count is an object { one, other }, chosen with the edition's plural rules
    // from vars.count, or vars.n when it's a number (in French 0 and 1 are "one"). {name} placeholders are filled as given:
    // the caller escapes them for HTML, except in a key ending in .html, whose value is markup.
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
    // Numbers and dates in the edition's language: 1,000 and 2.5 in English, 1 000 and 2,5 in French.
    function asDate(d) { return d instanceof Date ? d : new Date(d); }
    function num(n, opts) { return Number(n).toLocaleString(locale, opts); }
    function date(d, opts) { return asDate(d).toLocaleDateString(locale, opts); }
    function time(d, opts) { return asDate(d).toLocaleTimeString(locale, opts); }
    return { STR: STR, t: t, num: num, date: date, time: time };
  }

  // ───────────────────────────── 3. the switch and the notice ─────────────────────────────
  // editionLinks({ attr, key, note, fr }): the links the course's pages.mjs writes into the pages (attr: data-trk-ed or
  // data-tkm-ed). The switch opens the same page, query and hash in the other edition, and stores the choice in
  // localStorage `key` first ("en" or "fr", outside the progress and its export), so the English hub's redirect, which
  // reads it, never bounces; the notice ([attr="note"]) shows on an English page to a browser whose first language is
  // French, until it is closed (`note`) or a choice is stored. Nothing happens on a page without them.
  function lsGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { root.localStorage.setItem(k, v); } catch (e) { /* storage blocked: the switch still works */ } }
  // o.path (optional): the other edition's path from this page's own (Daily Turkish, FR.md 3.3: /fr added or removed, so
  // dailyturkish.app's hub / ↔ /fr/ and a static guide /guides/<id>.html ↔ /fr/guides/<id>.html work too); without it the
  // link's own address is kept and only the query and hash are added.
  function editionLinks(o) {
    var d = root && root.document, attr = o.attr;
    if (!d || !d.querySelectorAll) return;
    var links = d.querySelectorAll("a[" + attr + "]");
    if (!links.length) return;
    var target = function (a) {
      var p = o.path ? o.path(root.location.pathname) : null;
      return (p || a.getAttribute("href").replace(/[?#].*$/, "")) + root.location.search + root.location.hash;
    };
    var refresh = function () { for (var i = 0; i < links.length; i++) links[i].setAttribute("href", target(links[i])); };
    refresh();
    root.addEventListener("hashchange", refresh);
    root.addEventListener("popstate", refresh);
    for (var i = 0; i < links.length; i++) links[i].addEventListener("click", function (e) {
      var a = e.currentTarget;
      lsSet(o.key, a.getAttribute(attr));
      a.setAttribute("href", target(a));
    });
    var note = d.querySelector("[" + attr + '="note"]');
    if (note && !o.fr && !lsGet(o.key) && !lsGet(o.note)) {
      var langs = (root.navigator && (root.navigator.languages && root.navigator.languages.length ? root.navigator.languages : [root.navigator.language])) || [];
      if (/^fr(?:-|$)/i.test(String(langs[0] || ""))) {
        note.hidden = false;
        var x = note.querySelector("[" + attr + "-x]");
        if (x) x.addEventListener("click", function () { lsSet(o.note, "closed"); note.hidden = true; });
      }
    }
  }
  // Runs editionLinks once the page has loaded (the course scripts call it as they start).
  function installEditionLinks(o) {
    if (!(root && root.document)) return;
    var go = function () { editionLinks(o); };
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", go);
    else go();
  }
  // The language a signed-in learner chose with the switch, for profiles.ui_locale (FR.md 12.1, both courses): the
  // switch stores the choice under `key` before it leaves, and the page it opens, once signed in and synced, writes it to
  // the profile when its language differs from the one there (fr-CA stays fr-CA for « fr »). Only on a page of the
  // chosen edition, and never from the device's language; nothing reads it back on the pages (the emails will).
  // uiLocale({ key, edition, current }) → "fr", "en" or null (nothing to write). `stored` replaces localStorage in tests.
  function uiLocale(o) {
    var c = o.stored !== undefined ? o.stored : lsGet(o.key);
    if ((c !== "fr" && c !== "en") || c !== o.edition) return null;
    var now = String(o.current || "").slice(0, 2).toLowerCase();
    return now === c ? null : c;
  }

  // ───────────────────────────── 4. the French answer checker ─────────────────────────────
  // frChecker({ fold, typoMin }) → the steps of TM-FR.md 7.2 for a French answer, for a course whose letters French
  // doesn't write are folded by `fold` (Turkmen: ä ž ň ö ş ü ý; Turkish: ğ ı ö ş ü; ç stays in both, French writes it).
  // The course's norm(s, "fr") lowercases, calls question() before punctuation and dashes go, and words() at the end;
  // check() then runs steps 4b to 7. Both validators use the same functions (through createRequire).
  function frChecker(o) {
    var foldLetters = o.fold || function (s) { return s; };
    var TYPO_MIN = o.typoMin || 5;

    // Question forms, read before hyphens become spaces: a leading est-ce que is dropped, and a subject inverted with a
    // hyphen is put back (es-tu → tu es, a-t-il → il a, allez-vous → vous allez), so the three ways of asking are one answer.
    var FR_SUBJECTS = "je|tu|il|elle|on|nous|vous|ils|elles";
    var FR_INVERTED = new RegExp("(^|[\\s(¿¡])([a-zà-öø-ÿœæ']+)-(?:t-)?(" + FR_SUBJECTS + ")(?=$|[\\s.,;:!?…)])", "g");
    // est-ce que after a question word goes too (FR-QA-1): où est-ce que tu vas → où tu vas, d'où est-ce que vous venez →
    // d'où vous venez, quel temps est-ce qu'il fait → quel temps il fait, qu'est-ce que tu manges → que tu manges (= que manges-tu)
    var FR_WH_ESTCE = /(^|[\s(¿¡,;:—–])((?:d'|jusqu')?(?:où|quand|comment|pourquoi|combien|qui|quoi|que|qu'|quel|quelle|quels|quelles|lequel|laquelle|lesquels|lesquelles)(?:\s+[^\s.,;:!?…]*[^\s.,;:!?…']){0,2}?)(?:\s+|(?<='))est[- ]ce qu(?:e(?=\s)|')\s*/g;
    function question(s) {
      s = s.replace(/^[\s(¿¡]*est[- ]ce qu(?:e(?=\s)|')\s*/, "");
      s = s.replace(FR_WH_ESTCE, "$1$2 ");
      return s.replace(FR_INVERTED, "$1$3 $2");
    }
    // Ligatures, î and û (the 1990 spellings: connaitre, aout), the course's letters French doesn't write, elision undone,
    // typed with or without the apostrophe (l'école, l école → le école; s'il → si il), and the articles inside au and aux
    // (au marché → à le marché).
    var FR_ELIDED = { l: "le", d: "de", j: "je", m: "me", n: "ne", s: "se", t: "te", c: "ce", qu: "que", jusqu: "jusque", lorsqu: "lorsque", puisqu: "puisque" };
    function words(s) {
      s = s.replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/î/g, "i").replace(/û/g, "u");
      s = foldLetters(s);
      s = s.replace(/(^|\s)(?<!(?:^|\s)tu\s)t'?\s*(es|as|[ée]tais|avais)(?=\s|$)/g, "$1tu $2");   // spoken t'es, t'as for tu es, tu as (FR-QA-1), not the te of tu t'es, tu t'étais (FR-QA-2)
      s = s.replace(/(^|\s)(jusqu|lorsqu|puisqu|qu|[ldjmnstc])'\s*/g, function (m, a, w) { return a + FR_ELIDED[w] + " "; });
      s = s.replace(/(^|\s)(qu|[ldjmnstc])(?=\s|$)/g, function (m, a, w) { return a + FR_ELIDED[w]; });
      s = s.replace(/(^|\s)se (ils?)(?=\s|$)/g, "$1si $2");
      s = s.replace(/(^|\s)au(?=\s|$)/g, "$1à le").replace(/(^|\s)aux(?=\s|$)/g, "$1à les");
      return s.replace(/\s+/g, " ").trim();
    }
    // The "almost" folds (step 5): accents and the cedilla; then also the ne of a negation (je sais pas).
    function accents(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC"); }
    function noNe(s) { return accents(s).replace(/(^|\s)ne(?=\s|$)/g, "$1").replace(/\s+/g, " ").trim(); }
    // Articles (step 4b): le, la, les, un, une, des, du, de la, de l' (and the le, les of au, aux); le and la count as one
    // article, un and une as one. le, la, les are pronouns, not articles, after a subject pronoun, ne or another object
    // pronoun, before y, en, moi, toi, lui, leur, and as the last word (je le vois, je ne la vois pas, prends-le).
    var FR_ARTICLE = { le: "le", la: "le", les: "les", un: "un", une: "un", des: "des", du: "du" };
    var FR_BEFORE_PRONOUN = { je: 1, tu: 1, il: 1, elle: 1, on: 1, nous: 1, vous: 1, ils: 1, elles: 1, ne: 1, me: 1, te: 1, se: 1, le: 1, la: 1, les: 1, lui: 1, leur: 1 };
    var FR_AFTER_PRONOUN = { y: 1, en: 1, moi: 1, toi: 1, lui: 1, leur: 1 };
    function articleAt(w, i) {
      var x = w[i];
      if (!has(FR_ARTICLE, x)) return null;
      if (x === "le" || x === "la" || x === "les") {
        if (i === w.length - 1 || (i > 0 && has(FR_BEFORE_PRONOUN, w[i - 1])) || has(FR_AFTER_PRONOUN, w[i + 1] || "")) return null;
      }
      return FR_ARTICLE[x];
    }
    // A normalized answer as its words, each with the articles in front of it ("de le" for de la and de l').
    function parse(s) {
      var w = s ? s.split(" ") : [], art = [], ws = [], groups = [], cur = [], i;
      for (i = 0; i < w.length; i++) art[i] = articleAt(w, i);
      for (i = 0; i < w.length - 1; i++) if (w[i] === "de" && art[i + 1] === "le") art[i] = "de";
      for (i = 0; i < w.length; i++) {
        if (art[i]) { cur.push(art[i]); continue; }
        ws.push(w[i]); groups.push(cur.join(" ")); cur = [];
      }
      if (cur.length) { ws.push(""); groups.push(cur.join(" ")); }
      return { words: ws, groups: groups };
    }
    // One letter that changes a verb's tense is not a typo (FR-QA-2): an r before -ais, -ait, -aient (imparfait ↔ conditionnel:
    // mangeais, mangerais) or an i before -ons, -ez (présent or futur ↔ imparfait or conditionnel: irons, irions; devons, devions).
    function tense(x, y) {
      var s = x.length < y.length ? x : y, l = x.length < y.length ? y : x, m;
      if (l.length !== s.length + 1) return false;
      m = /^(.{2,})r(ais|ait|aient)$/.exec(l);
      if (m && s === m[1] + m[2]) return true;
      m = /^(.{2,})i(ons|ez)$/.exec(l);
      return !!(m && s === m[1] + m[2]);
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
    // Two normalized answers the same give or take articles left out or added in front of a word, never one article changed
    // for another (J'achète un pain is not J'achète le pain); with typo, also one typo in one word of five letters or more.
    function same(a, b, typo) {
      if (a === b) return true;
      var p = parse(a), q = parse(b), typos = 0;
      if (p.words.length !== q.words.length) return false;
      for (var i = 0; i < p.words.length; i++) {
        var x = p.words[i], y = q.words[i];
        if (x !== y) {
          if (!typo || typos || y.replace(/'/g, "").length < TYPO_MIN || distance(x, y) !== 1 || tense(x, y)) return false;
          typos += 1;
        }
        if (p.groups[i] && q.groups[i] && p.groups[i] !== q.groups[i]) return false;
      }
      return true;
    }
    // Steps 4b to 7 for a French answer a (normalized), once steps 3 and 4 have found no exact match: articles → correct;
    // accents, then the ne of a negation → almost; a rejected answer give or take the same → wrong with its feedback; one
    // typo → almost; otherwise wrong. As in English, a known mistake is recognized before a typo is forgiven.
    // exps: [{ text, n }] the accepted expansions and their normalized forms; normFr: the course's norm(s, "fr").
    function check(a, exps, rejected, canonical, normFr) {
      var i, r, steps = [[null, function (x) { return x; }], ["accents", accents], ["negation", noNe]];
      for (var k = 0; k < steps.length; k++) {
        var key = steps[k][1], ka = key(a);
        for (i = 0; i < exps.length; i++) if (same(ka, key(exps[i].n))) {
          return steps[k][0] ? { verdict: "almost", note: steps[k][0], matched: exps[i].text, canonical: canonical } : { verdict: "correct", matched: exps[i].text, canonical: canonical };
        }
      }
      var na = noNe(a);
      for (i = 0; i < rejected.length; i++) {
        r = rejected[i];
        if (same(na, noNe(normFr(r.answer)))) return { verdict: "wrong", why: r.why, rejected: r.answer, canonical: canonical };
      }
      for (i = 0; i < exps.length; i++) if (same(na, noNe(exps[i].n), true)) return { verdict: "almost", note: "typo", matched: exps[i].text, canonical: canonical };
      return { verdict: "wrong", canonical: canonical };
    }
    return { question: question, words: words, accents: accents, noNe: noNe, articleAt: articleAt, parse: parse, tense: tense,
             same: same, distance: distance, check: check };
  }

  return { edition: edition, strings: strings, editionLinks: editionLinks, installEditionLinks: installEditionLinks, uiLocale: uiLocale, frChecker: frChecker };
});
