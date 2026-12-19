#!/usr/bin/env node
// Uzbek course: tests for assets/js/uzbek.js — the answer checker with its spelling fold (UZ-PROJECT.md 6.4), the
// spelling layer (7.1), the flashcard scheduler (6.6, as in the sister courses), and the progress logic around them
// (5.9, 6.1, 6.3). Forked from scripts/turkmen/test.mjs in UZ-BUILD-1; it loads nothing from the Turkish or Turkmen
// course. No dependencies; Node 18 or later.
//
//   node scripts/uzbek/test.mjs            run everything; exit 1 on a failure
//   node scripts/uzbek/test.mjs --verbose  also list the tests that pass
//
// Besides hand-written cases it checks that:
//   - the checker's normalization, spelling fold, letter fold, particle joining and accept-list expansion behave exactly
//     like the validator's;
//   - every Uzbek string of the content (the word list, the cards, *…* spans) survives the round trip 2027 → 1995 → 2027,
//     and is marked correct when typed in the 1995 spelling;
//   - every accepted answer in the real content is marked correct, and every rejected one wrong with its feedback;
//   - every Rich text in the real content (flashcard notes included) renders without stray markup, and every link resolves;
//   - a progress file exported by the store passes `validate.mjs --progress`, and Daily Turkish and Daily Turkmen files
//     are refused;
//   - learning days and due dates hold in time zones with daylight saving time (the date tests run again
//     in child processes under America/Toronto and Australia/Lord_Howe).
// While units are still unwritten, the path tests run on FIX: index.json with a1-u01 to a1-u03 marked ready.
import fs from "fs";
import os from "os";
import path from "path";
import vm from "vm";
import assert from "assert/strict";
import { spawnSync } from "child_process";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "assets/data/uzbek");
const require = createRequire(import.meta.url);
const UZB = require(path.join(ROOT, "assets/js/uzbek.js"));
const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const CHILD = args.includes("--tz-child");

const tests = [];
const test = (name, fn, o = {}) => tests.push({ name, fn, tz: !!o.tz });

// ─────────────────────────── fixtures ───────────────────────────
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const listJson = dir => (fs.existsSync(path.join(DATA, dir)) ? fs.readdirSync(path.join(DATA, dir)).filter(f => f.endsWith(".json")).sort().map(f => readJson(path.join(DATA, dir, f))) : []);
const INDEX = readJson(path.join(DATA, "index.json"));
const LESSONS = listJson("lessons"), GRAMMAR = listJson("grammar"), CULTURE = listJson("culture"), UNITS = listJson("units"), LEVELS = listJson("levels");
const CARDS = listJson("flashcards").flatMap(f => f.cards);
const WORDLIST = fs.readFileSync(path.join(ROOT, "scripts/uzbek/uz-wordlist.tsv"), "utf8").trim().split("\n").slice(1).map(l => l.split("\t"));
const STRINGS = readJson(path.join(DATA, "i18n/en.json"));
const SETTINGS = () => JSON.parse(JSON.stringify(UZB.C.SETTINGS));
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();   // local time
const NOW = at(2026, 10, 14, 10);
const MIN = 60000;
const rngMid = () => 0.5;   // no fuzz
const dueDay = (s, set = SETTINGS()) => UZB.dayOf(s.due, set.dayStartHour);

// index.json with the first three units ready (four lessons each, as written or made up), so the path, the links
// and onlyTaughtWords can be tested before A1-1 is written. Units already written keep their own lessons.
const FIX = (() => {
  const ix = JSON.parse(JSON.stringify(INDEX));
  const first = ["a1-u01", "a1-u02", "a1-u03"];
  for (const u of ix.levels[0].units) if (first.includes(u.id) && u.status !== "ready") {
    u.status = "ready";
    u.lessons = [1, 2, 3, 4].map(k => ({ id: `${u.id}-l0${k}`, title: `Lesson ${k}`, exercises: 12 }));
  }
  for (const p of Object.values(ix.points)) if (first.includes(p.unit)) p.ready = true;
  const ready = ix.levels.flatMap(l => l.units).filter(u => u.status === "ready");
  ix.counts.units = ready.length;
  ix.counts.lessons = ready.reduce((n, u) => n + u.lessons.length, 0);
  return ix;
})();

// uzbek.js in a sandbox, as a page loads it (it needs nothing loaded before it); box.module.exports is then UZB.
function runUZB(box) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/uzbek.js"), "utf8"), box);
  return box.module.exports;
}
// a page's window, for the spelling setting: a document, localStorage and the event it sends
function pageBox(extra = {}) {
  const events = [];
  return {
    module: { exports: {} }, document: { documentElement: { getAttribute: () => null } }, localStorage: fakeStorage(),
    CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } },
    dispatchEvent: e => { events.push(e); return true; }, events, ...extra,
  };
}

// The validator's own normalization, taken from its source so the two can't drift apart silently.
function validatorText() {
  const src = fs.readFileSync(path.join(ROOT, "scripts/uzbek/validate.mjs"), "utf8");
  const m = src.match(/^const TUTUQ = [\s\S]*?^\/\/ \(end of the normalization/m);
  if (!m) throw new Error("validate.mjs: can't find the normalization region (const TUTUQ … // (end of the normalization)");
  return vm.runInNewContext(m[0].replace(/\/\/ \(end of the normalization$/, "") + "\n({ spellFold, fold, bare, expand, norm, joinParticle })", {});
}

// every typed-answer spec in the content: [where, exercise, index, spec]
function typedSpecs() {
  const out = [];
  for (const l of LESSONS) for (const e of l.exercises) {
    if (e.type === "translate") out.push([e.id, e, 0, UZB.answerSpec(e)]);
    if (e.type === "cloze") e.blanks.forEach((b, i) => { if (b.accept) out.push([`${e.id} blank ${i}`, e, i, UZB.answerSpec(e, i)]); });
    if (e.type === "conjugate") e.cells.forEach((c, i) => out.push([`${e.id} ${c.p}`, e, i, UZB.answerSpec(e, i)]));
  }
  return out;
}

// every Rich string in the content: [where, text]
function richStrings() {
  const out = [];
  const push = (w, s) => { if (typeof s === "string") out.push([w, s]); };
  const blocks = (w, bs) => bs.forEach((b, i) => {
    const bw = `${w}[${i}]`;
    if (b.type === "p" || b.type === "callout") push(bw, b.text);
    if (b.type === "list") b.items.forEach(x => push(bw, x));
    if (b.type === "table") { push(bw, b.caption); b.head.forEach(x => push(bw, x)); b.rows.forEach(r => r.forEach((c, k) => { if (b.cols[k] === "rich") push(bw, c); })); }
    if (b.type === "examples") b.items.forEach(x => push(bw, x.note));
    if (b.type === "paradigm") push(bw, b.title);
    if (b.type === "image") push(bw, b.caption);
    if (b.type === "see") push(bw, b.text);
  });
  for (const lv of LEVELS) push(lv.id, lv.summary);
  for (const u of UNITS) push(u.id, u.summary);
  for (const l of LESSONS) {
    if (l.intro) push(l.id, l.intro.text);
    for (const e of l.exercises) {
      ["hint", "explain", "question", "label", "task"].forEach(k => push(e.id, e[k]));
      Object.values(e.why || {}).forEach(x => push(e.id, x));
      (e.reject || []).forEach(r => push(e.id, r.why));
      (e.blanks || []).forEach(b => (b.reject || []).forEach(r => push(e.id, r.why)));
      (e.questions || []).forEach(q => { push(e.id, q.q); push(e.id, q.explain); });
      (e.checklist || []).forEach(x => push(e.id, x));
    }
  }
  for (const g of GRAMMAR) { push(g.id, g.intro); g.summary.forEach(x => push(g.id, x)); g.sections.forEach(s => blocks(`${g.id} ${s.point}`, s.blocks)); }
  for (const c of CULTURE) { blocks(c.id, c.blocks); (c.questions || []).forEach(q => { push(c.id, q.q); push(c.id, q.explain); }); }
  for (const c of CARDS) push(c.id, c.note);
  return out;
}

// every Uzbek string of the content that the spelling setting converts: the word list, the cards (word, example, forms),
// the *…* spans of Rich text, and the lessons' Uzbek fields. [where, text]
function uzbekStrings() {
  const out = [];
  for (const [rank, lemma] of WORDLIST) out.push([`word list ${rank}`, lemma]);
  for (const c of CARDS) { out.push([c.id, c.uz], [c.id, c.ex.uz], ...Object.values(c.forms || {}).map(f => [c.id, f])); }
  for (const [w, s] of richStrings()) for (const m of s.replace(/\\\*/g, " ").replace(/`[^`]*`/g, " ").replace(/\*\*[^*\n]+\*\*/g, " ").matchAll(/\*([^*\n]+)\*/g)) out.push([w, m[1]]);
  for (const [w, , , s] of typedSpecs()) if (s.lang === "uz") for (const a of s.accept) for (const x of UZB.expand(a).list) out.push([w, x]);
  return out.filter(([, s]) => s && !/\*\*/.test(s));
}

// a deck of n cards, ranks 1…n, all taught in a1-u01
const deckOf = n => Array.from({ length: n }, (_, i) => ({ id: `fc-${String(i + 1).padStart(4, "0")}`, rank: i + 1, unit: "a1-u01" }));
const emptyCards = () => UZB.progress.defaults("cards", NOW);
const reviewState = (ivl, dueAt, o = {}) => ({ s: "review", due: dueAt, ivl, ease: 2.5, step: 0, reps: 3, lapses: 0, last: dueAt - ivl * 864e5, ...o });

// in-memory localStorage stand-in
function fakeStorage({ failWrites = false, failAll = false } = {}) {
  const m = new Map();
  return {
    m,
    getItem: k => { if (failAll) throw new Error("SecurityError"); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (failAll) throw new Error("SecurityError"); if (failWrites && !k.endsWith("probe")) throw new Error("QuotaExceededError"); m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}
const verdict = r => [r.verdict, r.note];
const uz = (answer, accept, mode, reject = []) => UZB.check(answer, accept, reject, "uz", mode);
const en = (answer, accept, reject = []) => UZB.check(answer, accept, reject, "en");

// every apostrophe a learner may type (UZ-PROJECT.md 6.4): ʻ ʼ ' ` ‘ ’ ´ ′ ʹ ʽ ‛ ＇
const APOSTROPHES = ["\u02bb", "\u02bc", "'", "`", "\u2018", "\u2019", "\u00b4", "\u2032", "\u02b9", "\u02bd", "\u201b", "\uff07"];

// ─────────────────────────── 6.4 the checker ───────────────────────────
test("expand: [a|b], (a), (a|b), and tidy spaces before punctuation", () => {
  assert.deepEqual(UZB.expand("Jasur [uyda|maktabda].").list, ["Jasur uyda.", "Jasur maktabda."]);
  assert.deepEqual(UZB.expand("I am (very) tired.").list, ["I am tired.", "I am very tired."]);
  assert.deepEqual(UZB.expand("(Men|Sen) kelding (mi) ?").list.length, 6);
  assert.deepEqual(UZB.expand("Salom (döstim) !").list, ["Salom!", "Salom döstim!"]);
});
test("expand: syntax errors and the 200-expansion cap", () => {
  assert.match(UZB.expand("[a|(b)]").error, /nested/);
  assert.match(UZB.expand("a [b|c").error, /unclosed/);
  assert.match(UZB.expand("a ] b").error, /stray/);
  assert.match(UZB.expand("[a] b").error, /two alternatives/);
  assert.match(UZB.expand("a (|b)").error, /empty/);
  assert.match(UZB.expand("[a|b][a|b][a|b][a|b][a|b][a|b][a|b][a|b]").error, /200/);
  assert.equal(UZB.expand("[a|b][a|b][a|b][a|b][a|b][a|b][a|b]").list.length, 128);
});
test("norm: NFC, plain lowercasing (a stray U+0307 removed), punctuation, hyphens, then the spelling fold", () => {
  assert.equal(UZB.norm("TOŞKENTDA", "uz"), "toşkentda");
  assert.equal(UZB.norm("İLK", "uz"), "ilk", "an İ typed on a Turkish keyboard");
  assert.equal(UZB.norm("  “Salom”…  qalaysiz? ", "uz"), "salom qalaysiz");
  assert.equal(UZB.norm("Siz-çi? ota-ona/uka", "uz"), "siz çi ota ona uka");
  assert.equal(UZB.norm("o\u0308zbek", "uz"), "özbek", "a decomposed ö is composed");
  assert.equal(UZB.norm("O‘zbekiston", "uz"), "özbekiston", "the 1995 spelling folds to 2027");
  assert.equal(UZB.norm("Toshkent'ga", "uz"), "toşkentʼga", "an apostrophe between letters is kept, as ʼ, for the tutuq step");
});
test("norm: English contractions, and the Uzbek letters of names spelled as English does", () => {
  assert.equal(UZB.norm("I'm at home, aren't I?", "en"), "i am at home are not i");
  assert.equal(UZB.norm("Şahlo can’t come.", "en"), "shahlo can not come");
  assert.equal(UZB.norm("Uluğbek and Ulugʻbek in Farğona", "en"), "ulugbek and ulugbek in fargona");
  assert.equal(UZB.norm("Özbekiston, O'zbekiston, Çirçiq", "en"), "ozbekiston ozbekiston chirchiq");
  assert.equal(UZB.norm("Whats your name? Im Jasur, I dont know", "en"), "what is your name i am jasur i do not know");
  assert.equal(UZB.norm("Its colour, lets go, we were well", "en"), "its colour lets go we were well");
});
test("fold: the 1995 spelling, every apostrophe and the look-alike letters give the 2027 key", () => {
  for (const a of APOSTROPHES) {
    assert.equal(UZB.fold(`O${a}zbekiston`), "özbekiston", `O + U+${a.codePointAt(0).toString(16)}`);
    assert.equal(UZB.fold(`bog${a}`), "boğ", `g + U+${a.codePointAt(0).toString(16)}`);
    assert.equal(UZB.fold(`ma${a}no`), "maʼno", `a tutuq typed as U+${a.codePointAt(0).toString(16)}`);
  }
  assert.equal(UZB.fold("SHAHAR, Choy"), "şahar, çoy");
  assert.equal(UZB.fold("Isʼhoq"), UZB.fold("Ishoq"), "the 1995 sʼh and the 2027 sh fold together");
  assert.equal(UZB.fold("Toșkent Farǧona ŏzbek"), "toşkent farğona özbek", "Romanian ș, ǧ and ŏ are the 2027 letters");
  assert.equal(UZB.fold("'Yo'q' dedi"), "yöq dedi", "quote marks are dropped");
  assert.equal(UZB.fold("kalam xona"), "kalam xona", "k is never q, x never h");
  assert.equal(UZB.fold("üzüm ıl wagon"), "üzüm ıl wagon", "letters outside both alphabets stay");
});
test("bare and joinParticle", () => {
  assert.equal(UZB.bare("öğşç"), "ogsc");
  assert.equal(UZB.bare("ü ı w q x"), "ü ı w q x", "only the four marked letters");
  assert.equal(UZB.joinParticle("siz talaba misiz"), "siz talabamisiz");
  assert.equal(UZB.joinParticle("sen talaba misan"), "sen talabamisan");
  assert.equal(UZB.joinParticle("kelasiz mi"), "kelasizmi");
  assert.equal(UZB.joinParticle("u talaba emas mi"), "u talaba emasmi");
  assert.equal(UZB.joinParticle("uyda midingiz"), "uydamidingiz");
  assert.equal(UZB.joinParticle("talaba mısız"), "talaba mısız", "ı is not an Uzbek letter");
  assert.equal(UZB.joinParticle("mi talaba"), "mi talaba", "nothing to join at the start");
  assert.equal(UZB.joinParticle("bu misol"), "bu misol", "only the particle");
});
test("check: correct, with and without pronoun, punctuation and case ignored", () => {
  const acc = ["Uyga boraman.", "Men uyga boraman."];
  assert.equal(uz("uyga boraman", acc).verdict, "correct");
  assert.equal(uz("MEN UYGA BORAMAN!", acc).verdict, "correct");
  const r = uz("Men uyga boraman", acc);
  assert.equal(r.matched, "Men uyga boraman.");
  assert.equal(r.canonical, "Uyga boraman.");
});
test("check: every apostrophe a learner may type is correct, in both modes (UZ-PROJECT.md 6.4)", () => {
  for (const a of APOSTROPHES) for (const mode of ["lenient", "strict"]) {
    const name = `U+${a.codePointAt(0).toString(16).toUpperCase()} ${mode}`;
    assert.equal(uz(`O${a}zbekistonga boraman`, ["Özbekistonga boraman."], mode).verdict, "correct", `oʻ with ${name}`);
    assert.equal(uz(`Bog${a}da o${a}tiribman`, ["Boğda ötiribman."], mode).verdict, "correct", `gʻ with ${name}`);
    assert.equal(uz(`Bu so${a}zning ma${a}nosi`, ["Bu sözning maʼnosi"], mode).verdict, "correct", `the tutuq with ${name}`);
  }
});
test("check: oʻ against ö and gʻ against ğ, both ways; sh against ş, ch against ç (1995 or 2027 is correct)", () => {
  for (const mode of ["lenient", "strict"]) {
    assert.equal(uz("oʻzbek", ["özbek"], mode).verdict, "correct");
    assert.equal(uz("özbek", ["özbek"], mode).verdict, "correct");
    assert.equal(uz("Oʻgʻlim keldi", ["Öğlim keldi."], mode).verdict, "correct");
    assert.equal(uz("Toshkentda yashayman", ["Toşkentda yaşayman."], mode).verdict, "correct");
    assert.equal(uz("CHOY ICHAMIZ", ["Çoy içamiz."], mode).verdict, "correct");
    assert.equal(uz("Toşkentda yaşayman", ["Toşkentda yaşayman."], mode).verdict, "correct");
  }
  assert.equal(uz("Toșkent", ["Toşkent"], "strict").verdict, "correct", "Romanian ș is ş");
  assert.equal(uz("ŏzbek", ["özbek"], "strict").verdict, "correct", "ŏ is ö");
  assert.equal(uz("Farǧona", ["Farğona"], "strict").verdict, "correct", "ǧ is ğ");
  assert.equal(uz("o\u0308zbek", ["özbek"], "strict").verdict, "correct", "a decomposed ö");
});
test("check: Isʼhoq — the 1995 sʼh and the 2027 sh are the same answer", () => {
  for (const a of ["Isʼhoq keldi", "Is'hoq keldi", "Isʻhoq keldi", "Ishoq keldi", "ISHOQ KELDI"]) assert.equal(uz(a, ["Ishoq keldi."], "strict").verdict, "correct", a);
});
test("check: a missing or extra tutuq belgisi → almost (tutuq belgisi), in both modes", () => {
  for (const mode of ["lenient", "strict"]) {
    assert.deepEqual(verdict(uz("Bu sözning manosi", ["Bu sözning maʼnosi"], mode)), ["almost", "tutuq belgisi"], mode);
    assert.deepEqual(verdict(uz("Toshkent'ga boraman", ["Toşkentga boraman."], mode)), ["almost", "tutuq belgisi"], `an apostrophe before a suffix, ${mode}`);
  }
  assert.equal(uz("'Salom'", ["Salom."]).verdict, "correct", "quote marks are not a tutuq");
});
test("check: a missing mark (o for ö, g for ğ, s for ş, c for ç) → almost (Uzbek letters), in lenient mode only", () => {
  assert.deepEqual(verdict(uz("Ozbekistonga boraman", ["Özbekistonga boraman."])), ["almost", "Uzbek letters"]);
  assert.deepEqual(verdict(uz("Toskentda yasayman", ["Toşkentda yaşayman."])), ["almost", "Uzbek letters"]);
  assert.deepEqual(verdict(uz("coy icamiz", ["Çoy içamiz."])), ["almost", "Uzbek letters"]);
  assert.deepEqual(verdict(uz("gisht", ["ğişt"])), ["almost", "Uzbek letters"], "gisht folds to gişt, then g and s lose their marks");
  assert.deepEqual(verdict(uz("Oglim keldi", ["Öğlim keldi."])), ["almost", "Uzbek letters"]);
  for (const [a, acc] of [["Ozbekistonga boraman", "Özbekistonga boraman."], ["coy", "çoy"], ["Toskent", "Toşkent"]])
    assert.equal(uz(a, [acc], "strict").verdict, "wrong", `${a}: strict mode wants the letter`);
});
test("check: q typed as k, or h as x, is wrong in every mode: other letters, other words", () => {
  for (const mode of ["lenient", "strict"]) {
    assert.deepEqual(verdict(uz("kalam", ["qalam"], mode)), ["wrong", undefined], `k for q, ${mode}`);
    assert.deepEqual(verdict(uz("kishlokda", ["qişloqda"], mode)), ["wrong", undefined]);
    assert.deepEqual(verdict(uz("hona", ["xona"], mode)), ["wrong", undefined], `h for x, ${mode}`);
    assert.deepEqual(verdict(uz("qel", ["kel"], mode)), ["wrong", undefined], `q for k, ${mode}`);
  }
});
test("check: the particle -mi typed apart → almost (particle), in both modes", () => {
  for (const mode of ["lenient", "strict"]) {
    assert.deepEqual(verdict(uz("Siz talaba misiz?", ["Siz talabamisiz?"], mode)), ["almost", "particle"], mode);
    assert.deepEqual(verdict(uz("Sen talaba misan?", ["Sen talabamisan?"], mode)), ["almost", "particle"]);
    assert.deepEqual(verdict(uz("Kelasiz mi?", ["Kelasizmi?"], mode)), ["almost", "particle"]);
    assert.deepEqual(verdict(uz("U talaba emas mi?", ["U talaba emasmi?"], mode)), ["almost", "particle"]);
  }
  assert.deepEqual(verdict(uz("Siz oqituvchi misiz", ["Siz öqituvçimisiz?"])), ["almost", "particle"], "particle, 1995 spelling and a missing mark");
  assert.equal(uz("Siz talaba mısız?", ["Siz talabamisiz?"]).verdict, "wrong", "ı is not an Uzbek letter");
  assert.equal(uz("Siz talabamisiz", ["Siz talabamisiz?"]).verdict, "correct");
});
test("check: letters outside both alphabets are not folded (ı, ä, ü, w…)", () => {
  for (const [a, acc] of [["üzüm", "uzum"], ["yıl", "yil"], ["wagon", "vagon"], ["Bu bäland", "Bu baland."]])
    assert.deepEqual(verdict(uz(a, [acc])), ["wrong", undefined], a);
});
test("check: a rejected answer is wrong with its feedback, also typed in the 1995 spelling or without its marks (3, 6b)", () => {
  const rej = [{ answer: "Men talaba.", why: "With **I**, *talaba* takes *-man*: *talabaman*." }];
  assert.deepEqual([uz("Men talaba", ["Men talabaman."], "lenient", rej).verdict, uz("Men talaba", ["Men talabaman."], "lenient", rej).why], ["wrong", rej[0].why]);
  const rej2 = [{ answer: "Men öqituvçi.", why: "Add -man." }];
  assert.equal(uz("Men oʻqituvchi", ["Men öqituvçiman."], "lenient", rej2).why, "Add -man.", "1995 spelling");
  assert.equal(uz("Men oqituvci", ["Men öqituvçiman."], "lenient", rej2).why, "Add -man.", "marks left out");
  const rej3 = [{ answer: "Siz talabamidingiz?", why: "That is the past." }];
  assert.equal(uz("Siz talaba midingiz", ["Siz talabamisiz?"], "lenient", rej3).why, "That is the past.", "also with the particle joined");
  assert.equal(uz("Men talabaman", ["Men talabaman."], "lenient", rej).verdict, "correct");
});
test("check: English alternatives, contractions, articles, and Uzbek names written either way", () => {
  const acc = ["The teacher is at school.", "The teacher is [at|in] the school", "The teacher's at (the) school"];
  assert.equal(en("The teacher's at the school.", acc).verdict, "correct");
  assert.equal(en("the teacher is in the school", acc).verdict, "correct");
  assert.equal(en("The teacher is in school", acc).verdict, "wrong");
  assert.equal(en("I'm at home", ["I am at home."]).verdict, "correct");
  assert.equal(en("Shahlo is here", ["Şahlo is here."]).verdict, "correct");
  assert.equal(en("I live in Toshkent", ["I live in Toşkent."]).verdict, "correct");
  assert.equal(en("Ulug'bek was an astronomer", ["Uluğbek was an astronomer."]).verdict, "correct");
  assert.equal(en("We went to Bukhara", ["We went to Buxoro."]).verdict, "wrong", "the English spelling of a place is an accept entry (7.3), not a fold");
  assert.deepEqual(verdict(en("We went to Tashkent", ["We went to Toşkent."])), ["almost", "typo"], "one letter off a long name is a typo");
});
test("check: a learner's 'd is read as would and as had, each on its own; 's been is has been", () => {
  assert.equal(en("I'd seen him before.", ["I had seen him before."]).verdict, "correct");
  assert.equal(en("If I'd got up early, I'd have caught the train.", ["If I had got up early, I would have caught the train."]).verdict, "correct");
  assert.equal(en("Theyd left", ["They had left."]).verdict, "correct");
  assert.equal(en("I'd go", ["I had gone."]).verdict, "wrong");
  assert.equal(en("It's been raining", ["It has been raining."]).verdict, "correct");
  assert.equal(en("I’d seen him", ["I saw him."], [{ answer: "I had seen him", why: "x" }]).why, "x", "a reject is matched in either reading");
});
test("check: one typo in an English word of five letters or more → almost (typo); none in Uzbek", () => {
  const acc = ["Jasur is at the office."];
  assert.deepEqual(verdict(en("Jasur is at the ofice", acc)), ["almost", "typo"]);
  assert.equal(en("Jasur is at the offcie", acc).verdict, "almost");
  assert.equal(en("Jasur is at teh office", acc).verdict, "wrong");
  assert.equal(en("Jasur is at the ofic", acc).verdict, "wrong");
  assert.equal(uz("maktabde", ["maktabda"]).note, undefined, "no typo step for Uzbek");
});
test("check: empty answers are wrong; the canonical answer is accept[0]", () => {
  const r = uz("   ", ["Ha."]);
  assert.deepEqual([r.verdict, r.note, r.canonical], ["wrong", "empty", "Ha."]);
});
test("answerSpec: default diacritics modes by type, overrides, and no listen", () => {
  assert.equal(UZB.answerSpec({ type: "translate", from: "uz", accept: ["Yes."] }).lang, "en");
  assert.deepEqual(UZB.answerSpec({ type: "translate", from: "en", accept: ["Ha."] }), { accept: ["Ha."], reject: [], lang: "uz", mode: "lenient" });
  assert.equal(UZB.answerSpec({ type: "cloze", blanks: [{ accept: ["da"] }] }, 0).mode, "strict");
  assert.equal(UZB.answerSpec({ type: "cloze", diacritics: "lenient", blanks: [{ accept: ["da"] }] }, 0).mode, "lenient");
  assert.equal(UZB.answerSpec({ type: "cloze", blanks: [{ options: ["a", "b"], answer: 0 }] }, 0), null);
  assert.deepEqual(UZB.answerSpec({ type: "conjugate", cells: [{ p: "men", accept: ["kelaman"] }] }, 0), { accept: ["kelaman"], reject: [], lang: "uz", mode: "strict" });
  assert.equal(UZB.answerSpec({ type: "listen", mode: "type", uz: "Ha.", en: "Yes." }), null);
  assert.equal(UZB.answerSpec({ type: "mcq" }), null);
});
test("checkExercise: a conjugate cell takes its own pronoun typed in front of the form, not another one", () => {
  const ex = { type: "conjugate", cells: [{ p: "men", accept: ["öqiyman"] }, { p: "u", accept: ["öqiydi"] }, { p: "ular", accept: ["öqiydi", "öqiydilar"] }] };
  assert.equal(UZB.checkExercise(ex, "Men öqiyman", 0).verdict, "correct");
  assert.equal(UZB.checkExercise(ex, "men oʻqiyman", 0).verdict, "correct", "the 1995 spelling, even in a strict cell");
  assert.equal(UZB.checkExercise(ex, "men oqiyman", 0).verdict, "wrong", "conjugate is strict: no fold of marks");
  assert.equal(UZB.checkExercise(ex, "sen öqiyman", 0).verdict, "wrong");
  assert.equal(UZB.checkExercise(ex, "u öqiydi", 1).verdict, "correct");
  assert.equal(UZB.checkExercise(ex, "u öqiydi", 2).verdict, "wrong", "u is not the ular row's pronoun");
  assert.equal(UZB.checkExercise(ex, "ular öqiydilar", 2).verdict, "correct");
  assert.equal(UZB.checkExercise(ex, "men", 0).verdict, "wrong");
  for (const l of LESSONS) for (const e of l.exercises) if (e.type === "conjugate")
    e.cells.forEach((c, i) => assert.equal(UZB.checkExercise(e, c.p + " " + c.accept[0], i).verdict, "correct", `${e.id} ${c.p}`));
});
test("parity with validate.mjs: expand() on every accept entry in the content", () => {
  const V = validatorText();
  for (const [, , , s] of typedSpecs()) for (const a of s.accept) assert.equal(JSON.stringify(UZB.expand(a)), JSON.stringify(V.expand(a)), a);
  for (const x of ["[a|b] (c) d", "a [b", "(x|y|z) w.", "[a|b][a|b][a|b][a|b][a|b][a|b][a|b][a|b]", "(Men) [uyda|maktabda]."]) assert.equal(JSON.stringify(UZB.expand(x)), JSON.stringify(V.expand(x)), x);
});
test("parity with validate.mjs: norm(), fold(), bare() and joinParticle() on every text in the content, in both languages", () => {
  const V = validatorText();
  const strings = new Set(["TOŞKENTDA", "İLK", "I'm here, aren't I?", "O‘zbekiston’da… «salom»", "i̇yi", "can't—won't", "it’s ´ok` ", "Siz talaba misiz?",
    "uyda midingiz", "Isʼhoq Ishoq ISʼHOQ", "Toșkent Farǧona ŏzbek", "'Yo'q'", "kalam xona üzüm ıl", ...APOSTROPHES.map(a => `o${a}g${a}ma${a}no`)]);
  const walk = v => { if (typeof v === "string") strings.add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  [LESSONS, GRAMMAR, CULTURE, CARDS, LEVELS, WORDLIST].forEach(walk);
  for (const s of strings) {
    for (const lang of ["uz", "en"]) {
      const n = UZB.norm(s, lang);
      assert.equal(n, V.norm(s, lang), `${lang}: ${s}`);
      assert.equal(UZB.bare(n), V.bare(n), `bare: ${s}`);
      assert.equal(UZB.joinParticle(n), V.joinParticle(n), `joinParticle: ${s}`);
    }
    assert.equal(UZB.fold(s), V.fold(s), `fold: ${s}`);
  }
  assert.ok(strings.size > 1500, `only ${strings.size} strings`);
});
test("real content: every accepted answer is correct, every rejected answer wrong with its feedback", () => {
  let n = 0;
  for (const [w, e, i, s] of typedSpecs()) {
    for (const entry of s.accept) for (const x of UZB.expand(entry).list) {
      const r = UZB.checkExercise(e, x, i);
      assert.equal(r.verdict, "correct", `${w}: “${x}” → ${r.verdict}`);
      n++;
    }
    for (const rej of s.reject) {
      const r = UZB.checkExercise(e, rej.answer, i);
      assert.deepEqual([r.verdict, r.why], ["wrong", rej.why], `${w}: rejected “${rej.answer}”`);
    }
    assert.equal(UZB.checkExercise(e, s.accept[0], i).matched, s.accept[0], `${w}: canonical answer`);
  }
  if (LESSONS.length) assert.ok(n > 50, `only ${n} accepted answers found`);
});
test("real content: an accepted Uzbek answer typed in the 1995 spelling is correct", () => {
  for (const [w, e, i, s] of typedSpecs()) if (s.lang === "uz")
    for (const entry of s.accept) for (const x of UZB.expand(entry).list) {
      const r = UZB.checkExercise(e, UZB.spell(x, "1995"), i);
      assert.equal(r.verdict, "correct", `${w}: “${UZB.spell(x, "1995")}” → ${r.verdict}`);
    }
  for (const c of CARDS) assert.equal(uz(UZB.spell(c.ex.uz, "1995"), [c.ex.uz], "strict").verdict, "correct", `${c.id}: ${c.ex.uz}`);
});
test("real content: a question particle typed apart is almost (particle), in every exercise that asks with -mi", () => {
  // the particle is written attached (UZ-PROJECT.md 7.1); typed apart it is never accepted but "almost" (6.4, 7.3)
  const host = /^(\p{L}+?)(mi(?:san|siz)?)(\?)?$/u;
  for (const [w, e, i, s] of typedSpecs()) {
    if (s.lang !== "uz") continue;
    const words = s.accept[0].replace(/[.,!—–]/g, " ").split(/\s+/).filter(Boolean);
    const k = words.findIndex(x => host.test(x) && UZB.joinParticle(UZB.norm(x.replace(host, "$1 $2$3"), "uz")) === UZB.norm(x, "uz"));
    if (k < 0) continue;
    const apart = words.map((x, j) => j === k ? x.replace(host, "$1 $2$3") : x).join(" ");
    const r = UZB.checkExercise(e, apart, i);
    if (r.verdict === "correct") continue;   // a word that only looks like it ends in the particle is left alone
    assert.deepEqual([r.verdict, r.note], ["almost", "particle"], `${w}: “${apart}”`);
  }
});

// ─────────────────────────── 7.1 the spelling ───────────────────────────
// [2027, 1995]: real words and names, typed by hand from the 1995 spelling rules and the 2027 law's table (7.1)
const SPELLINGS = [
  ["özbek", "oʻzbek"], ["Özbekiston", "Oʻzbekiston"], ["Özbekistonga", "Oʻzbekistonga"], ["söz", "soʻz"], ["yöq", "yoʻq"],
  ["bölmoq", "boʻlmoq"], ["öğil", "oʻgʻil"], ["Öğlim", "Oʻgʻlim"], ["ğişt", "gʻisht"], ["boğ", "bogʻ"], ["Farğona", "Fargʻona"],
  ["Uluğbek", "Ulugʻbek"], ["Oğiz", "Ogʻiz"], ["şahar", "shahar"], ["Toşkent", "Toshkent"], ["Şahrisabz", "Shahrisabz"], ["çoy", "choy"],
  ["Çirçiq", "Chirchiq"], ["keça", "kecha"], ["qişloq", "qishloq"], ["köçmoq", "koʻchmoq"], ["Qöqon", "Qoʻqon"], ["öqituvçi", "oʻqituvchi"],
  ["duşanba", "dushanba"], ["çiqqan", "chiqqan"], ["Yaxşimisiz?", "Yaxshimisiz?"], ["Tanişganimdan xursandman", "Tanishganimdan xursandman"],
  ["Assalomu alaykum", "Assalomu alaykum"], ["tong", "tong"], ["yangi", "yangi"], ["maʼno", "maʼno"], ["sanʼat", "sanʼat"], ["şeʼr", "sheʼr"],
  ["taʼlim", "taʼlim"], ["Qurʼon", "Qurʼon"], ["eʼlon", "eʼlon"], ["Ishoq", "Isʼhoq"], ["ashob", "asʼhob"], ["maşhur", "mashhur"],
  ["ŞAHAR", "SHAHAR"], ["ÇOY", "CHOY"], ["TOŞKENT", "TOSHKENT"], ["TOŞ", "TOSH"], ["ÖZBEKISTON", "OʻZBEKISTON"], ["ISHOQ", "ISʼHOQ"],
  ["Ş", "Sh"], ["Ç", "Ch"], ["Ö", "Oʻ"], ["Ğ", "Gʻ"], ["2027-yil 22-aprel", "2027-yil 22-aprel"],
  ["Bu kitob Azizaniki.", "Bu kitob Azizaniki."], ["Men Toşkentda yaşayman, öqituvçiman.", "Men Toshkentda yashayman, oʻqituvchiman."],
];
test("spell: real words and names, 2027 → 1995 and 1995 → 2027", () => {
  for (const [a, b] of SPELLINGS) {
    assert.equal(UZB.spell(a, "1995"), b, `${a} → 1995`);
    assert.equal(UZB.spell(b, "2027"), a, `${b} → 2027`);
  }
  assert.throws(() => UZB.spell("x", "1940"), /2027.*1995/);
});
test("spell → 2027: any apostrophe after o or g makes the letter; between letters it is ʼ; quotes and feet stay", () => {
  for (const a of APOSTROPHES) {
    assert.equal(UZB.spell(`O${a}zbekiston`, "2027"), "Özbekiston", `U+${a.codePointAt(0).toString(16)}`);
    assert.equal(UZB.spell(`bog${a}`, "2027"), "boğ");
    assert.equal(UZB.spell(`ma${a}no`, "2027"), "maʼno");
    assert.equal(UZB.spell(`Is${a}hoq`, "2027"), "Ishoq");
  }
  assert.equal(UZB.spell("'Salom', dedi. 5' 2\"", "2027"), "'Salom', dedi. 5' 2\"");
  assert.equal(UZB.spell("SH sh Sh CH ch", "2027"), "Ş ş Ş Ç ç");
  assert.equal(UZB.spell("Ishoq", "2027"), "Işoq", "1995 text that left out the tutuq of sʼh can't be told apart (7.1)");
});
test("spell: every Uzbek string of the content survives 2027 → 1995 → 2027, and its 1995 form has no ö ğ ş ç", () => {
  const all = uzbekStrings();
  assert.ok(all.length > 1800, `only ${all.length} strings`);
  for (const [w, s] of all) {
    const old = UZB.spell(s, "1995");
    assert.equal(UZB.spell(old, "2027"), s, `${w}: ${s} → ${old}`);
    assert.ok(!/[öğşçÖĞŞÇ]/.test(old), `${w}: ${old}`);
    assert.equal(UZB.fold(old), UZB.fold(s), `${w}: fold`);
  }
});
test("the spelling setting: 2027 by default, stored in uzb:v1:spelling outside the progress, never exported", () => {
  assert.equal(UZB.spelling(), "2027");
  const box = pageBox(), U = runUZB(box);
  assert.equal(U.spelling(), "2027");
  assert.equal(U.setSpelling("1995"), "1995");
  assert.deepEqual([U.spelling(), box.localStorage.getItem("uzb:v1:spelling")], ["1995", "1995"]);
  assert.deepEqual(box.events.map(e => [e.type, e.detail]), [["uzb:spelling", "1995"]]);
  assert.throws(() => U.setSpelling("1940"));
  const s = U.createStore(box.localStorage);
  s.finishPractice({ correct: 2 }, NOW);
  const file = s.exportData(NOW);
  assert.ok(!JSON.stringify(file).includes("spelling") && !("spelling" in file.settings), "not in the export");
  s.reset();
  assert.equal(U.spelling(), "1995", "a reset of the progress keeps it");
  s.importData(file);
  assert.equal(U.spelling(), "1995", "an import doesn't change it");
  box.localStorage.setItem("uzb:v1:spelling", "cyrillic");
  assert.equal(U.spelling(), "2027", "an unknown stored value reads as 2027");
  const blocked = pageBox({ localStorage: fakeStorage({ failAll: true }) }), B = runUZB(blocked);
  assert.equal(B.setSpelling("1995"), "1995");
  assert.equal(B.spelling(), "1995", "storage blocked: the setting lasts as long as the page");
});

// ─────────────────────────── 5.1 the renderer, in both spellings ───────────────────────────
test("rich: Uzbek, bold, code, escaped characters; *Uzbek* follows the spelling, ~…~ and ^…^ never change", () => {
  const s = "*özbek* means **Uzbek**; `-da` is a suffix; 2 \\* 3 \\~ \\^";
  assert.equal(UZB.rich(s), '<i lang="uz">özbek</i> means <strong>Uzbek</strong>; <code class="uzb-nw">-da</code> is a suffix; 2 * 3 ~ ^');
  assert.equal(UZB.rich(s, { spelling: "1995" }), '<i lang="uz">oʻzbek</i> means <strong>Uzbek</strong>; <code class="uzb-nw">-da</code> is a suffix; 2 * 3 ~ ^');
  const c = "Until 2027 ~Ö~ was written ~Oʻ~: ~Oʻzbekiston~ for *Özbekiston*; Cyrillic ^Ўзбекистон^.";
  const want = sp => `Until 2027 <i lang="uz" data-fixed>Ö</i> was written <i lang="uz" data-fixed>Oʻ</i>: <i lang="uz" data-fixed>Oʻzbekiston</i> for <i lang="uz">${sp}</i>; Cyrillic <i lang="uz-Cyrl">Ўзбекистон</i>.`;
  assert.equal(UZB.rich(c), want("Özbekiston"));
  assert.equal(UZB.rich(c, { spelling: "1995" }), want("Oʻzbekiston"));
});
test("rich: hyphenated suffixes don't break (uzb-nw); a single tilde or caret is plain text", () => {
  assert.equal(UZB.rich("*-mi* after *talaba*"), '<i lang="uz" class="uzb-nw">-mi</i> after <i lang="uz">talaba</i>');
  assert.equal(UZB.rich("*-ga (-ka, -qa)*", { spelling: "1995" }), '<i lang="uz">-ga (-ka, -qa)</i>');
  assert.equal(UZB.rich("about ~200 words, 2^3"), "about ~200 words, 2^3");
  assert.equal(UZB.rich("`*x* ~y~ ^z^`"), "<code>*x* ~y~ ^z^</code>");
  assert.equal(UZB.rich('<script>alert("x")</script> & co'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co");
});
test("rich: links are relative to /uzbek/ (UZ-PROJECT.md 3); unwritten targets are plain text, coming soon", () => {
  const o = { index: FIX };
  assert.equal(UZB.rich("[Unit 1](a1-u01)", o), '<a href="index.html#a1-u01">Unit 1</a>');
  assert.equal(UZB.rich("[the alphabet](gp-alphabet)", o), '<a href="guide.html?id=a1-u01-grammar#gp-alphabet">the alphabet</a>');
  assert.equal(UZB.rich("[first lesson](a1-u01-l01)", o), '<a href="lesson.html?id=a1-u01-l01">first lesson</a>');
  assert.equal(UZB.rich("[guide](a1-u02-grammar)", o), '<a href="guide.html?id=a1-u02-grammar">guide</a>');
  assert.equal(UZB.rich("[names](a1-u03-culture)", o), '<a href="guide.html?id=a1-u03-culture">names</a>');
  assert.equal(UZB.rich("[UNESCO](https://ich.unesco.org/en/RL/shashmaqom-music-00089)", o), '<a href="https://ich.unesco.org/en/RL/shashmaqom-music-00089" target="_blank" rel="noopener">UNESCO</a>');
  assert.equal(UZB.rich("[*şahar*](a1-u01)", { index: FIX, spelling: "1995" }), '<a href="index.html#a1-u01"><i lang="uz">shahar</i></a>');
  const soonPoint = Object.keys(INDEX.points).find(k => !INDEX.points[k].ready);
  const soonUnit = INDEX.levels.flatMap(l => l.units).find(u => u.status === "planned");
  if (soonPoint) assert.match(UZB.rich(`[the point](${soonPoint})`, { index: INDEX }), /^<span class="uzb-soon">the point <small>\(coming soon\)<\/small><\/span>$/);
  if (soonUnit) assert.match(UZB.rich(`[next unit](${soonUnit.id})`, { index: INDEX }), /uzb-soon/);
  assert.match(UZB.rich("[flashcards](cards)", { index: INDEX }), INDEX.flashcards.count ? /href="cards.html"/ : /uzb-soon/);
  assert.equal(UZB.href("nowhere", INDEX), null);
  assert.ok(UZB.href("b2-u10", INDEX), "B2 is in this course");
  assert.equal(UZB.href("c1-u01", INDEX), null, "no C1 yet");
});
test("guideHref, guidePath and UZB_BASE: a page one folder down (the mirror's guides/<id>.html) links up to the course", () => {
  assert.equal(UZB.guideHref("a1-u02-grammar", "gp-plural"), "guide.html?id=a1-u02-grammar#gp-plural");
  globalThis.UZB_STATIC_GUIDES = true;
  try { assert.equal(UZB.guideHref("a1-u02-grammar"), "guides/a1-u02-grammar.html"); }
  finally { delete globalThis.UZB_STATIC_GUIDES; }
  assert.equal(UZB.guidePath("a1-u05-culture"), "guides/a1-u05-culture.html");
  const U = runUZB({ module: { exports: {} }, UZB_BASE: "../", UZB_STATIC_GUIDES: true });
  assert.equal(U.C.PAGES.hub, "../index.html");
  assert.equal(U.guideHref("a1-u02-grammar", "gp-plural"), "../guides/a1-u02-grammar.html#gp-plural");
  assert.equal(U.guidePath("a1-u02-grammar"), "guides/a1-u02-grammar.html", "the canonical address stays within the course's folder");
  assert.equal(U.href("a1-u01-l01").href, "../lesson.html?id=a1-u01-l01");
  assert.equal(UZB.C.PAGES.hub, "index.html", "pages without UZB_BASE are unchanged");
});
test("uzRich: paragraphs, bold and links only, all of it in the chosen spelling", () => {
  assert.equal(UZB.uzRich("Bu **şahar** katta.\n\nU *uy* emas."), '<p lang="uz">Bu <strong>şahar</strong> katta.</p><p lang="uz">U *uy* emas.</p>');
  assert.equal(UZB.uzRich("Bu **şahar** [Toşkent](https://kun.uz/news/shahar).", { spelling: "1995" }),
    '<p lang="uz">Bu <strong>shahar</strong> <a href="https://kun.uz/news/shahar" target="_blank" rel="noopener">Toshkent</a>.</p>', "the address is left alone");
});
test("seg: stem and suffix spans, no harmony colours; in 1995 a word is converted whole and cut where its bars were", () => {
  const wrap = h => `<span lang="uz" class="uzb-seg">${h}</span>`;
  assert.equal(UZB.seg("Bola|lar maktab|da."), wrap('<span class="stem">Bola</span><span class="suf">lar</span> <span class="stem">maktab</span><span class="suf">da</span>.'));
  assert.equal(UZB.seg("Toş|kent|da", { spelling: "1995" }), wrap('<span class="stem">Tosh</span><span class="suf">kent</span><span class="suf">da</span>'));
  assert.equal(UZB.seg("Is|hoq", { spelling: "1995" }), wrap('<span class="stem">Isʼ</span><span class="suf">hoq</span>'), "sʼh across a boundary");
  assert.equal(UZB.seg("ŞAHAR|DA", { spelling: "1995" }), wrap('<span class="stem">SHAHAR</span><span class="suf">DA</span>'));
  assert.equal(UZB.seg("öğl|im", { spelling: "1995" }), wrap('<span class="stem">oʻgʻl</span><span class="suf">im</span>'));
  assert.equal(UZB.seg("Kitob|lar qizil."), wrap('<span class="stem">Kitob</span><span class="suf">lar</span> qizil.'));
  assert.equal(UZB.seg("Çoy|ni içaman.", { spelling: "1995" }), wrap('<span class="stem">Choy</span><span class="suf">ni</span> ichaman.'));
  assert.equal(UZB.seg("talaba"), wrap('<span class="stem">talaba</span>'), "a one-word seg is a stem");
  assert.equal(UZB.seg("talaba emas", { lastStem: true }), wrap('talaba <span class="stem">emas</span>'));
  assert.equal(UZB.seg("maʼno|si"), wrap('<span class="stem">maʼno</span><span class="suf">si</span>'), "the tutuq belongs to the word");
  assert.doesNotMatch(UZB.seg("uy|imiz|da"), /front|back/);
});
test("plain and show: markup removed, *Uzbek* and plain Uzbek fields in the chosen spelling", () => {
  assert.equal(UZB.plain("*Uydaman* + **to be** `-da` [here](a1-u01) uy|da ~Oʻ~ \\*"), "Uydaman + to be -da here uyda Oʻ *");
  assert.equal(UZB.plain("*Öğlim* ~Ö~", { spelling: "1995" }), "Oʻgʻlim Ö");
  assert.equal(UZB.show("Çoy içamiz."), "Çoy içamiz.");
  assert.equal(UZB.show("Çoy içamiz.", { spelling: "1995" }), "Choy ichamiz.");
});
test("seg: every seg in the real content renders back to its own text, in both spellings", () => {
  const segs = [];
  const fromBlocks = (blocks, w) => blocks.forEach((b, i) => {
    if (b.type === "examples") b.items.forEach(x => x.seg && segs.push([`${w}[${i}]`, x.seg]));
    if (b.type === "paradigm") b.rows.forEach(r => segs.push([`${w}[${i}]`, r.uz]));
    if (b.type === "table") b.rows.forEach(r => r.forEach((c, k) => b.cols[k] === "seg" && c && segs.push([`${w}[${i}]`, c])));
  });
  GRAMMAR.forEach(g => g.sections.forEach(s => fromBlocks(s.blocks, `${g.id}/${s.point}`)));
  CULTURE.forEach(c => fromBlocks(c.blocks, c.id));
  if (GRAMMAR.length) assert.ok(segs.length > 50, `only ${segs.length} segs found`);
  const unesc = h => h.replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  for (const [w, s] of segs) {
    assert.equal(unesc(UZB.seg(s)), s.replace(/\|/g, ""), `${w}: “${s}”`);
    assert.equal(unesc(UZB.seg(s, { spelling: "1995" })), UZB.spell(s.replace(/\|/g, ""), "1995"), `${w}: “${s}” in 1995`);
    if (s.includes("|")) assert.match(UZB.seg(s), /class="suf"/, `${w}: “${s}” has no suffix span`);
  }
});
test("real content: every Rich text (flashcard notes included) renders without stray markup and every link resolves", () => {
  const all = richStrings();
  assert.ok(all.length > 100, `only ${all.length} Rich strings found`);
  for (const [w, s] of all) for (const spelling of ["2027", "1995"]) {
    const h = UZB.rich(s, { index: INDEX, spelling }).replace(/<code>[\s\S]*?<\/code>/g, "");
    assert.ok(!/[`]|\*\*|(^|[^\\])\*(?=\S)/.test(h.replace(/2 \* 3/g, "")), `${w}: stray markup in “${s}”`);
    if (spelling === "1995") assert.ok(!/<i lang="uz">[^<]*[öğşçÖĞŞÇ]/.test(h), `${w}: a 2027 letter left in 1995 mode: ${h}`);
    for (const m of s.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) assert.ok(UZB.href(m[1], INDEX), `${w}: link target ${m[1]} doesn't resolve`);
  }
});

// ─────────────────────────── data, typing, no speech, strings ───────────────────────────
test("data paths: the Uzbek data folder and uz-fc flashcard files", () => {
  assert.equal(UZB.data.url("a1-u05-l01", "abc"), "/assets/data/uzbek/lessons/a1-u05-l01.json?v=abc");
  assert.equal(UZB.data.url("b2-u05-culture"), "/assets/data/uzbek/culture/b2-u05.json");
  assert.equal(UZB.data.url("flashcards/uz-fc-0001-0200.json", "v1"), "/assets/data/uzbek/flashcards/uz-fc-0001-0200.json?v=v1");
  assert.throws(() => UZB.data.url("flashcards/tm-fc-0001-0200.json"), /Unknown content id/);
  assert.throws(() => UZB.data.url("c1-u01-l01"), /Unknown content id/);
  assert.deepEqual(INDEX.flashcards.files, ["flashcards/uz-fc-0001-0200.json", ...INDEX.flashcards.files.slice(1)]);
  assert.equal(UZB.data.ready(INDEX, "a1-u01"), true);
});
test("no speech, the Uzbek letter bar (ʼ is U+02BC), and the Uzbek persons, directions and levels", () => {
  assert.equal(UZB.tts, undefined);
  assert.ok(!("tts" in UZB.C.SETTINGS) && !("ttsRate" in UZB.C.SETTINGS));
  assert.deepEqual(UZB.C.LETTERS, ["ö", "ğ", "ş", "ç", "\u02bc"]);
  assert.deepEqual(UZB.C.LETTERS_UP, UZB.C.LETTERS.map(x => x.toUpperCase()));
  assert.deepEqual([UZB.C.PERSONS, UZB.C.DIRS, UZB.C.LEVELS], [["men", "sen", "u", "biz", "siz", "ular"], ["uz-en", "en-uz"], ["a1", "a2", "b1", "b2"]]);
  assert.equal(UZB.uzUpper("öğil şahar çoy"), "ÖĞIL ŞAHAR ÇOY");
  assert.equal(UZB.uzLower("ÖĞIL ŞAHAR ÇOY"), "öğil şahar çoy");
  assert.equal(UZB.statId("a1-u01-l01-e01"), "a1-u01-l01-e01");
});
test("strings: every key uzbek.js reads is in i18n/en.json, with its placeholders", () => {
  const src = fs.readFileSync(path.join(ROOT, "assets/js/uzbek.js"), "utf8").split("\n").filter(l => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join("\n");
  const keys = new Set([...src.matchAll(/\bt\("([a-z][\w.-]*[\w])"/g)].map(m => m[1]));
  for (const k of ["min", "h", "d", "days", "mo", "yr"]) keys.add(`core.ivl.${k}`);
  const ach = UZB.progress.achievements(INDEX, UZB.progress.defaults("course", NOW), UZB.progress.defaults("cards", NOW), SETTINGS(), NOW);
  for (const a of ach) keys.add(`ach.${a.id}.name`).add(`ach.${a.id}.text`);
  for (const k of keys) assert.ok(k in STRINGS, `${k} is missing from i18n/en.json`);
  for (const a of ach) { assert.notEqual(a.en, `ach.${a.id}.name`); assert.ok(!/\{n\}/.test(a.text), a.text); }
  assert.match(UZB.t("core.turkishFile"), /Daily Turkish/);
  assert.match(UZB.t("core.turkmenFile"), /Daily Turkmen/);
  assert.equal(UZB.t("core.ivl.days", { n: 1, num: "1" }), "1 day");
  assert.equal(UZB.t("no.such.key"), "no.such.key");
  const U = runUZB({ module: { exports: {} }, UZB_STRINGS: { "core.soon": "(bientôt)" } });
  assert.equal(U.t("core.soon"), "(bientôt)", "a page's inlined strings are used");
});

// ─────────────────────────── learning days ───────────────────────────
test("dayOf: the learning day starts at dayStartHour", () => {
  assert.equal(UZB.dayOf(at(2026, 10, 14, 2, 30), 4), "2026-10-13");
  assert.equal(UZB.dayOf(at(2026, 10, 14, 4, 0), 4), "2026-10-14");
  assert.equal(UZB.dayOf(at(2026, 10, 14, 0, 5), 0), "2026-10-14");
  assert.equal(UZB.dayOf(at(2026, 1, 1, 3, 59), 4), "2025-12-31");
}, { tz: true });
test("addDays, daysBetween and dayStart across months, years and DST changes", () => {
  assert.equal(UZB.addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(UZB.addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(UZB.daysBetween("2026-10-14", "2027-10-14"), 365);
  assert.equal(UZB.daysBetween("2026-10-14", "2026-10-13"), -1);
  for (let n = 0; n < 400; n += 7) {
    const day = UZB.addDays("2026-03-01", n), t = UZB.dayStart(day, 4);
    assert.equal(UZB.dayOf(t, 4), day, `dayStart(${day})`);
    assert.equal(new Date(t).getHours(), 4, `dayStart(${day}) hour`);
    assert.equal(UZB.dayOf(t - 1, 4), UZB.addDays(day, -1));
  }
}, { tz: true });

// ─────────────────────────── 6.6 the scheduler ───────────────────────────
const S0 = SETTINGS();
test("new card: Again → 1 min, Hard → 5.5 min, Good → 10 min (step 2), Easy → review in 4 days", () => {
  let s = UZB.srs.answer(null, "again", NOW, S0, rngMid);
  assert.deepEqual([s.s, s.step, s.due - NOW, s.reps, s.ease, s.ivl], ["learning", 0, 1 * MIN, 1, 2.5, 0]);
  s = UZB.srs.answer(null, "hard", NOW, S0, rngMid);
  assert.deepEqual([s.step, s.due - NOW], [0, 5.5 * MIN]);
  s = UZB.srs.answer(null, "good", NOW, S0, rngMid);
  assert.deepEqual([s.s, s.step, s.due - NOW], ["learning", 1, 10 * MIN]);
  s = UZB.srs.answer(null, "easy", NOW, S0, rngMid);
  assert.deepEqual([s.s, s.ivl, dueDay(s)], ["review", 4, "2026-10-18"]);
  assert.equal(new Date(s.due).getHours(), 4);
}, { tz: true });
test("learning card on its last step: Hard repeats 10 min, Good graduates to 1 day, Again restarts", () => {
  const l1 = UZB.srs.answer(null, "good", NOW, S0, rngMid);
  const t = NOW + 10 * MIN;
  let s = UZB.srs.answer(l1, "hard", t, S0, rngMid);
  assert.deepEqual([s.s, s.step, s.due - t], ["learning", 1, 10 * MIN]);
  s = UZB.srs.answer(l1, "good", t, S0, rngMid);
  assert.deepEqual([s.s, s.ivl, s.step, dueDay(s), s.reps], ["review", 1, 0, "2026-10-15", 2]);
  s = UZB.srs.answer(l1, "again", t, S0, rngMid);
  assert.deepEqual([s.s, s.step, s.due - t], ["learning", 0, 1 * MIN]);
  assert.equal(l1.step, 1, "the input state is not changed");
}, { tz: true });
test("graduating at 2 am belongs to the previous learning day: due at 4 am the same night", () => {
  const t = at(2026, 10, 15, 2, 0);
  const l1 = { s: "learning", due: t, ivl: 0, ease: 2.5, step: 1, reps: 1, lapses: 0, last: t - 10 * MIN };
  const s = UZB.srs.answer(l1, "good", t, S0, rngMid);
  assert.equal(dueDay(s), "2026-10-15");
  assert.equal(s.due, at(2026, 10, 15, 4, 0));
}, { tz: true });
test("review on time: Hard ×1.2, Good ×ease, Easy ×ease×1.3; ease −0.15 / +0.15", () => {
  const today4 = at(2026, 10, 14, 4);
  const r = reviewState(10, today4);
  let s = UZB.srs.answer(r, "hard", NOW, S0, rngMid);
  assert.deepEqual([s.ivl, s.ease, dueDay(s)], [12, 2.35, "2026-10-26"]);
  s = UZB.srs.answer(r, "good", NOW, S0, rngMid);
  assert.deepEqual([s.ivl, s.ease], [25, 2.5]);
  s = UZB.srs.answer(r, "easy", NOW, S0, rngMid);
  assert.deepEqual([s.ivl, s.ease], [33, 2.65]);
  assert.deepEqual(UZB.srs.preview(r, NOW, S0), [{ ms: 10 * MIN }, { days: 12 }, { days: 25 }, { days: 33 }]);
}, { tz: true });
test("review answered 4 days late: Good uses ivl + d/2, Easy ivl + d", () => {
  const r = reviewState(10, at(2026, 10, 10, 4));
  assert.deepEqual(UZB.srs.preview(r, NOW, S0).slice(1), [{ days: 12 }, { days: 30 }, { days: 46 }]);
}, { tz: true });
test("small intervals keep their order: Hard ≥ ivl+1, Good ≥ Hard+1, Easy ≥ Good+1", () => {
  const r = reviewState(1, at(2026, 10, 14, 4), { ease: 1.3 });
  assert.deepEqual(UZB.srs.preview(r, NOW, S0).slice(1), [{ days: 2 }, { days: 3 }, { days: 4 }]);
});
test("lapse: Again → relearning in 10 min, ease −0.20, interval 1 day; Good → review tomorrow, Easy → 2 days", () => {
  const r = reviewState(30, at(2026, 10, 14, 4));
  const s = UZB.srs.answer(r, "again", NOW, S0, rngMid);
  assert.deepEqual([s.s, s.step, s.due - NOW, s.ivl, s.ease, s.lapses, s.leech], ["relearning", 0, 10 * MIN, 1, 2.3, 1, undefined]);
  const t = NOW + 10 * MIN;
  let g = UZB.srs.answer(s, "good", t, S0, rngMid);
  assert.deepEqual([g.s, g.ivl, dueDay(g), g.ease], ["review", 1, "2026-10-15", 2.3]);
  g = UZB.srs.answer(s, "easy", t, S0, rngMid);
  assert.deepEqual([g.s, g.ivl, dueDay(g)], ["review", 2, "2026-10-16"]);
  g = UZB.srs.answer(s, "hard", t, S0, rngMid);
  assert.deepEqual([g.s, g.due - t], ["relearning", 10 * MIN]);
  g = UZB.srs.answer(s, "again", t, S0, rngMid);
  assert.deepEqual([g.s, g.lapses, g.ease], ["relearning", 1, 2.3], "Again while relearning is not another lapse");
}, { tz: true });
test("ease never drops below 1.30; leech at the 8th lapse", () => {
  const r = reviewState(5, at(2026, 10, 14, 4), { ease: 1.35, lapses: 7 });
  assert.equal(UZB.srs.answer(r, "hard", NOW, S0, rngMid).ease, 1.3);
  const s = UZB.srs.answer(r, "again", NOW, S0, rngMid);
  assert.deepEqual([s.ease, s.lapses, s.leech, s.s], [1.3, 8, true, "relearning"]);
});
test("intervals are capped at 3,650 days, fuzz included", () => {
  const r = reviewState(3000, at(2026, 10, 14, 4));
  for (const rng of [() => 0, () => 0.5, () => 0.999]) for (const g of ["hard", "good", "easy"]) assert.ok(UZB.srs.answer(r, g, NOW, S0, rng).ivl <= 3650);
  assert.equal(UZB.srs.preview(r, NOW, S0)[2].days, 3650);
});
test("fuzz: none below 3 days, ±1 day from 3, ±5% higher up", () => {
  const easy = UZB.srs.answer.bind(null, null, "easy", NOW, S0);
  assert.deepEqual([easy(() => 0).ivl, easy(() => 0.5).ivl, easy(() => 0.999).ivl], [3, 4, 5]);
  const r = reviewState(80, at(2026, 10, 14, 4));            // Good = 200 → ±10
  const seen = new Set();
  for (let i = 0; i <= 100; i++) seen.add(UZB.srs.answer(r, "good", NOW, S0, () => i / 100.0001).ivl);
  assert.equal(Math.min(...seen), 190); assert.equal(Math.max(...seen), 210);
  const r1 = reviewState(1, at(2026, 10, 14, 4));
  assert.equal(UZB.srs.answer(r1, "hard", NOW, S0, () => 0).ivl, 2);
});
test("preview labels", () => {
  assert.deepEqual(UZB.srs.preview(null, NOW, S0).map(UZB.srs.format), ["1 min", "5.5 min", "10 min", "4 days"]);
  assert.deepEqual([{ days: 1 }, { days: 45 }, { days: 800 }].map(UZB.srs.format), ["1 day", "1.5 mo", "2.2 yr"]);
});
test("isDue: learning cards at their minute, review cards from dayStartHour on their day", () => {
  const r = reviewState(3, at(2026, 10, 15, 4));
  assert.equal(UZB.srs.isDue(r, at(2026, 10, 15, 3, 59), S0), false);
  assert.equal(UZB.srs.isDue(r, at(2026, 10, 15, 4, 0), S0), true);
  assert.equal(UZB.srs.isDue({ ...r, s: "suspended" }, at(2026, 10, 20), S0), false);
  const l = { s: "learning", due: NOW + MIN, ivl: 0, ease: 2.5, step: 0, reps: 1, lapses: 0, last: NOW };
  assert.equal(UZB.srs.isDue(l, NOW, S0), false);
  assert.equal(UZB.srs.isDue(l, NOW + MIN, S0), true);
}, { tz: true });
test("a review answered on time lands on the right day at 4 am for 1–60 days ahead", () => {
  for (let ivl = 1; ivl <= 60; ivl++) {
    const r = reviewState(ivl, at(2026, 10, 20, 4), { ease: 1.3 });
    const t = at(2026, 10, 20, 9);
    const s = UZB.srs.answer(r, "hard", t, S0, rngMid);
    assert.equal(dueDay(s), UZB.addDays("2026-10-20", s.ivl));
    assert.equal(new Date(s.due).getHours(), 4);
  }
}, { tz: true });
test("answer: grades by name or number; suspended cards refuse", () => {
  assert.equal(UZB.srs.answer(null, 3, NOW, S0, rngMid).step, 1);
  assert.throws(() => UZB.srs.answer(null, "maybe", NOW, S0));
  assert.throws(() => UZB.srs.answer({ ...reviewState(3, NOW), s: "suspended" }, "good", NOW, S0));
});

// ─────────────────────────── 6.6 the daily session ───────────────────────────
test("queue: reviews oldest first, new cards in rank order, both within their daily limits", () => {
  const deck = deckOf(60), cards = emptyCards();
  for (let i = 30; i < 50; i++) cards.cards[`${deck[i].id}:uz-en`] = reviewState(5, at(2026, 10, 14 - (i % 5), 4));
  cards.days["2026-10-14"] = { new: 2, reviews: 4, again: 0 };
  const st = { ...SETTINGS(), newPerDay: 5, reviewsPerDay: 10 };
  const q = UZB.srs.queue({ deck, cards, settings: st }, NOW);
  assert.equal(q.reviews.length, 6);
  assert.deepEqual(q.news, ["fc-0001:uz-en", "fc-0002:uz-en", "fc-0003:uz-en"]);
  const dues = q.reviews.map(k => cards.cards[k].due);
  assert.deepEqual(dues, [...dues].sort((a, b) => a - b));
  assert.deepEqual(q.counts, { learning: 0, review: 6, new: 3, total: 9 });
});
test("queue: new cards are spread evenly among the reviews", () => {
  const deck = deckOf(40), cards = emptyCards();
  for (let i = 20; i < 30; i++) cards.cards[`${deck[i].id}:uz-en`] = reviewState(5, at(2026, 10, 13, 4));
  const q = UZB.srs.queue({ deck, cards, settings: { ...SETTINGS(), newPerDay: 5 } }, NOW);
  const pattern = q.main.map(k => (cards.cards[k] ? "R" : "N")).join("");
  assert.equal(pattern, "RRNRRNRRNRRNRRN");
});
test("directions: en-uz is introduced only after its uz-en card has graduated", () => {
  const deck = deckOf(3), cards = emptyCards();
  cards.cards["fc-0001:uz-en"] = reviewState(4, at(2026, 10, 20, 4), { last: at(2026, 10, 10) });   // graduated, not due
  cards.cards["fc-0002:uz-en"] = { s: "learning", due: at(2026, 10, 15, 9), ivl: 0, ease: 2.5, step: 1, reps: 1, lapses: 0, last: at(2026, 10, 13) };
  const q = UZB.srs.queue({ deck, cards, settings: SETTINGS() }, NOW);
  assert.deepEqual(q.news, ["fc-0001:en-uz", "fc-0003:uz-en"]);
  const only = UZB.srs.queue({ deck, cards: emptyCards(), settings: { ...SETTINGS(), directions: ["en-uz"] } }, NOW);
  assert.deepEqual(only.news, ["fc-0001:en-uz", "fc-0002:en-uz", "fc-0003:en-uz"]);
  const uzOnly = UZB.srs.queue({ deck, cards, settings: { ...SETTINGS(), directions: ["uz-en"] } }, NOW);
  assert.deepEqual(uzOnly.news, ["fc-0003:uz-en"]);
  assert.equal(UZB.srs.sibling("fc-0042:uz-en"), "fc-0042:en-uz");
  assert.equal(UZB.srs.sibling("fc-0042:en-uz"), "fc-0042:uz-en");
});
test("siblings: once one direction is answered today, the other waits until tomorrow", () => {
  const deck = deckOf(2), cards = emptyCards();
  cards.cards["fc-0001:uz-en"] = reviewState(4, at(2026, 10, 13, 4));
  cards.cards["fc-0001:en-uz"] = reviewState(4, at(2026, 10, 12, 4));
  let q = UZB.srs.queue({ deck, cards, settings: SETTINGS() }, NOW);
  assert.deepEqual(q.reviews, ["fc-0001:en-uz"]);
  cards.cards["fc-0001:uz-en"] = reviewState(9, at(2026, 10, 23, 4), { last: NOW - MIN });   // answered today, e.g. in another session
  q = UZB.srs.queue({ deck, cards, settings: SETTINGS() }, NOW);
  assert.deepEqual(q.reviews, []);
  assert.deepEqual(UZB.srs.queue({ deck, cards, settings: SETTINGS() }, at(2026, 10, 15, 9)).reviews.length, 1, "free again the next day");
});
test("onlyTaughtWords: new cards only from units whose lessons are all done", () => {
  const deck = [{ id: "fc-0001", rank: 1, unit: "a1-u01" }, { id: "fc-0002", rank: 2, unit: "a1-u02" }, { id: "fc-0003", rank: 3 }];
  const course = UZB.progress.defaults("course", NOW);
  const st = { ...SETTINGS(), onlyTaughtWords: true };
  const q0 = UZB.srs.queue({ deck, cards: emptyCards(), settings: st, course, index: FIX }, NOW);
  assert.deepEqual(q0.news, []);
  for (const l of ["a1-u01-l01", "a1-u01-l02", "a1-u01-l03", "a1-u01-l04"]) course.lessons[l] = { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 1, xp: 10 };
  const q1 = UZB.srs.queue({ deck, cards: emptyCards(), settings: st, course, index: FIX }, NOW);
  assert.deepEqual(q1.news, ["fc-0001:uz-en"]);
});
test("session: learning cards come back when due, ahead of the queue; learn-ahead at the end", () => {
  const deck = deckOf(3), cards = emptyCards();
  const sess = UZB.srs.session({ deck, cards, settings: { ...SETTINGS(), newPerDay: 2 }, now: NOW, rng: rngMid });
  let it = sess.next(NOW);
  assert.deepEqual([it.key, it.kind], ["fc-0001:uz-en", "new"]);
  sess.answer(it.key, "good", NOW);                                   // → 10 min
  it = sess.next(NOW + MIN);
  assert.equal(it.key, "fc-0002:uz-en");
  sess.answer(it.key, "again", NOW + MIN);                            // → 1 min
  it = sess.next(NOW + 3 * MIN);
  assert.deepEqual([it.key, it.kind], ["fc-0002:uz-en", "learning"]);
  sess.answer(it.key, "good", NOW + 3 * MIN);                         // → 10 min (step 2)
  it = sess.next(NOW + 4 * MIN);                                      // nothing due; fc-0001 due at +10 is within 20 min
  assert.deepEqual([it.key, it.kind], ["fc-0001:uz-en", "learning"]);
  sess.answer(it.key, "good", NOW + 4 * MIN);                         // graduates
  it = sess.next(NOW + 4 * MIN);
  assert.equal(it.key, "fc-0002:uz-en");
  sess.answer(it.key, "good", NOW + 4 * MIN);
  const end = sess.next(NOW + 5 * MIN);
  assert.deepEqual(end, { done: true, waitUntil: null });
  assert.deepEqual(cards.days["2026-10-14"], { new: 2, reviews: 0, again: 1, lapses: 0, mature: 0, matureLapses: 0, xp: 2 });
  assert.equal(sess.stats.answered, 5);
});
test("session: the 10th card studied in a day credits the streak once; save is called after every answer", () => {
  const deck = deckOf(30), cards = emptyCards();
  for (let i = 0; i < 12; i++) cards.cards[`${deck[i].id}:uz-en`] = reviewState(3, at(2026, 10, 13, 4));
  let credits = 0, saves = 0;
  const sess = UZB.srs.session({ deck, cards, settings: { ...SETTINGS(), newPerDay: 0 }, now: NOW, rng: rngMid, save: () => saves++, onCredit: () => credits++ });
  for (let i = 0; i < 12; i++) { const it = sess.next(NOW + i * 1000); sess.answer(it.key, "good", NOW + i * 1000); }
  assert.deepEqual([credits, saves, cards.days["2026-10-14"].reviews], [1, 12, 12]);
});
test("session: the first 15 cards of the day earn 1 XP each, a card answered again earns none, Undo takes it back", () => {
  const deck = deckOf(30), cards = emptyCards();
  for (let i = 0; i < 20; i++) cards.cards[`${deck[i].id}:uz-en`] = reviewState(3, at(2026, 10, 13, 4));
  const xp = [];
  const sess = UZB.srs.session({ deck, cards, settings: { ...SETTINGS(), newPerDay: 0 }, now: NOW, rng: rngMid, onXp: n => xp.push(n) });
  let it = sess.next(NOW); sess.answer(it.key, "again", NOW);
  assert.equal(sess.lastXp(), 1);
  sess.answer(it.key, "good", NOW + 2 * MIN);
  assert.equal(sess.lastXp(), 0, "the same card again today");
  for (let i = 0; i < 18; i++) { it = sess.next(NOW + (3 + i) * MIN); sess.answer(it.key, "easy", NOW + (3 + i) * MIN); }
  assert.deepEqual([xp.length, sess.xpToday(NOW + 60 * MIN), cards.days["2026-10-14"].xp], [15, { xp: 15, max: 15 }, 15]);
  assert.equal(sess.lastXp(), 0, "past the 15th card");
  assert.equal(sess.stats.xp, 15);
  const sess2 = UZB.srs.session({ deck, cards, settings: { ...SETTINGS(), newPerDay: 5 }, now: NOW, rng: rngMid, onXp: n => xp.push(n) });
  assert.equal(sess2.xpToday(NOW).xp, 15);
  const store = UZB.createStore(fakeStorage()), s3 = store.cardSession(deckOf(4), { now: NOW, rng: rngMid });
  it = s3.next(NOW); s3.answer(it.key, "good", NOW);
  assert.deepEqual([store.course().xp.total, store.course().xp.days["2026-10-14"]], [1, 1]);
  s3.undo(NOW);
  assert.deepEqual([store.course().xp.total, store.course().xp.days["2026-10-14"], s3.lastXp()], [0, 0, 0]);
});
test("session: answering one direction buries the other for the rest of the day", () => {
  const deck = deckOf(1), cards = emptyCards();
  cards.cards["fc-0001:uz-en"] = reviewState(4, at(2026, 10, 13, 4));
  cards.cards["fc-0001:en-uz"] = reviewState(4, at(2026, 10, 13, 4));
  const sess = UZB.srs.session({ deck, cards, settings: SETTINGS(), now: NOW, rng: rngMid });
  const it = sess.next(NOW);
  sess.answer(it.key, "good", NOW);
  assert.equal(sess.next(NOW).done, true);
  assert.equal(sess.counts(NOW).total, 0);
});
test("session: undo puts the last answer back (card, day counters, queue) and shows that card again", () => {
  const deck = deckOf(3), cards = emptyCards();
  cards.cards["fc-0003:uz-en"] = reviewState(30, at(2026, 10, 14, 4));
  const sess = UZB.srs.session({ deck, cards, settings: { ...SETTINGS(), newPerDay: 2 }, now: NOW, rng: rngMid });
  assert.equal(sess.undo(NOW), null, "nothing to undo yet");
  let it = sess.next(NOW);
  const first = it.key, before = JSON.stringify(cards);
  sess.answer(first, "again", NOW);
  assert.equal(sess.canUndo(), true);
  assert.equal(sess.undo(NOW + 1000), first);
  assert.equal(JSON.stringify({ ...cards, updated: null }), JSON.stringify({ ...JSON.parse(before), updated: null }), "cards and days exactly as before");
  assert.deepEqual([sess.canUndo(), sess.undo(NOW), sess.stats.answered], [false, null, 0]);
  it = sess.next(NOW + 2000);
  assert.equal(it.key, first, "the undone card comes back first");
  sess.answer(first, "good", NOW + 2000);
  const seen = [];
  for (let i = 0; i < 5; i++) { it = sess.next(NOW + 3000 + i); if (it.done || it.kind === "learning") break; seen.push(it.key); sess.answer(it.key, "good", NOW + 3000 + i); }
  assert.deepEqual(seen.sort(), ["fc-0001:uz-en", "fc-0002:uz-en", "fc-0003:uz-en"].filter(k => k !== first), "the rest of the queue is intact");
});
test("session: retention counters: answers and lapses of cards in review, mature ones apart", () => {
  const deck = deckOf(4), cards = emptyCards();
  cards.cards["fc-0001:uz-en"] = reviewState(5, at(2026, 10, 14, 4));
  cards.cards["fc-0002:uz-en"] = reviewState(5, at(2026, 10, 14, 4));
  cards.cards["fc-0003:uz-en"] = reviewState(21, at(2026, 10, 14, 4));
  cards.cards["fc-0004:uz-en"] = reviewState(40, at(2026, 10, 14, 4));
  const sess = UZB.srs.session({ deck, cards, settings: SETTINGS(), now: NOW, rng: rngMid });
  const grades = { "fc-0001:uz-en": "again", "fc-0002:uz-en": "good", "fc-0003:uz-en": "again", "fc-0004:uz-en": "hard" };
  for (let i = 0; i < 4; i++) { const it = sess.next(NOW); sess.answer(it.key, grades[it.key], NOW); }
  const relearn = sess.next(NOW + 11 * MIN);
  assert.equal(relearn.kind, "learning");
  sess.answer(relearn.key, "good", NOW + 11 * MIN);                    // relearning answers are not review answers
  assert.deepEqual(cards.days["2026-10-14"], { new: 0, reviews: 4, again: 2, lapses: 2, mature: 2, matureLapses: 1, xp: 4 });
  const r = UZB.srs.retention(cards, NOW, SETTINGS(), 1);
  assert.deepEqual([r.all, r.young, r.mature], [{ reviews: 4, lapses: 2, rate: 0.5 }, { reviews: 2, lapses: 1, rate: 0.5 }, { reviews: 2, lapses: 1, rate: 0.5 }]);
});
test("retention: over the last n learning days or all of them; old day records without counters are left out", () => {
  const cards = emptyCards();
  cards.days["2026-10-14"] = { new: 3, reviews: 10, again: 3, lapses: 1, mature: 4, matureLapses: 0 };
  cards.days["2026-10-10"] = { new: 0, reviews: 20, again: 2, lapses: 2, mature: 10, matureLapses: 1 };
  cards.days["2026-09-01"] = { new: 0, reviews: 10, again: 5, lapses: 5, mature: 0, matureLapses: 0 };
  cards.days["2026-10-12"] = { new: 5, reviews: 8, again: 4 };                                      // before the counters
  const st = SETTINGS();
  assert.deepEqual(UZB.srs.retention(cards, NOW, st, 1).all, { reviews: 10, lapses: 1, rate: 0.9 });
  assert.deepEqual(UZB.srs.retention(cards, NOW, st, 7).all, { reviews: 30, lapses: 3, rate: 0.9 });
  assert.deepEqual(UZB.srs.retention(cards, NOW, st, 7).young, { reviews: 16, lapses: 2, rate: 0.875 });
  assert.deepEqual(UZB.srs.retention(cards, NOW, st, null).all, { reviews: 40, lapses: 8, rate: 0.8 });
  assert.equal(UZB.srs.retention(emptyCards(), NOW, st, 30).mature.rate, null);
  assert.deepEqual(UZB.progress.validate({ app: UZB.C.APP, schema: 1, exported: UZB.iso(NOW), course: UZB.progress.defaults("course", NOW), cards, settings: st }), []);
});
test("suspend: the card keeps its schedule and returns to it; a card never studied goes back to new", () => {
  const rev = reviewState(12, at(2026, 10, 20, 4), { lapses: 8, leech: true });
  const s = UZB.srs.suspend(rev, NOW);
  assert.deepEqual([s.s, s.was, s.ivl, s.due, s.leech, rev.s], ["suspended", "review", 12, rev.due, true, "review"]);
  assert.deepEqual(UZB.srs.unsuspend(s), rev);
  const rl = { s: "relearning", due: NOW + 10 * MIN, ivl: 1, ease: 1.3, step: 0, reps: 20, lapses: 8, last: NOW, leech: true };
  assert.deepEqual(UZB.srs.unsuspend(UZB.srs.suspend(rl, NOW)), rl, "a leech in relearning goes back to relearning");
  const fresh = UZB.srs.suspend(null, NOW);
  assert.deepEqual([fresh.s, fresh.reps, fresh.last, "was" in fresh, UZB.srs.unsuspend(fresh)], ["suspended", 0, 0, false, null]);
  assert.deepEqual(UZB.srs.suspend(s, NOW), s, "suspending twice changes nothing");
  assert.equal(UZB.srs.unsuspend({ ...s, was: undefined }).s, "review", "no was: an interval means review");
  assert.equal(UZB.srs.unsuspend({ ...UZB.srs.suspend({ ...rl, s: "learning", ivl: 0 }, NOW), was: undefined }).s, "learning");
  assert.equal(UZB.srs.isDue(s, at(2026, 11, 30), SETTINGS()), false);
});
test("suspend: suspended cards leave the queue and the session; store.setSuspended saves and counts changes", () => {
  const store = UZB.createStore(fakeStorage()), deck = deckOf(4);
  store.update("cards", c => {
    c.cards["fc-0001:uz-en"] = reviewState(4, at(2026, 10, 13, 4));
    c.cards["fc-0002:uz-en"] = { s: "learning", due: NOW - MIN, ivl: 0, ease: 2.5, step: 1, reps: 1, lapses: 0, last: NOW - 11 * MIN };
  }, NOW);
  assert.equal(store.setSuspended(["fc-0001:uz-en", "fc-0002:uz-en", "fc-0003:uz-en", "fc-0004:tr-en"], true, NOW), 3, "a Turkish key is not a card key here");
  assert.equal(store.setSuspended(["fc-0001:uz-en"], true, NOW), 0, "already suspended");
  const q = UZB.srs.queue({ deck, cards: store.cards(), settings: { ...SETTINGS(), directions: ["uz-en"] } }, NOW);
  assert.deepEqual([q.reviews, q.learnNow, q.news], [[], [], ["fc-0004:uz-en"]]);
  const sess = store.cardSession(deck, { now: NOW, rng: rngMid });
  const keys = [];
  for (let it = sess.next(NOW); !it.done; it = sess.next(NOW)) { keys.push(it.key); sess.answer(it.key, "easy", NOW); }
  assert.ok(!keys.some(k => /fc-000[123]:uz-en/.test(k)), keys.join());
  assert.equal(store.setSuspended(["fc-0001:uz-en", "fc-0002:uz-en", "fc-0003:uz-en"], false, NOW), 3);
  const c = store.cards().cards;
  assert.deepEqual([c["fc-0001:uz-en"].s, c["fc-0002:uz-en"].s, "fc-0003:uz-en" in c], ["review", "learning", false]);
  store.setSuspended(["fc-0001:uz-en"], true, NOW);
  assert.deepEqual(UZB.progress.validate(store.exportData(NOW)), [], "a suspended card exports cleanly");
});
test("cardCounts and forecast: states by direction, young under 21 days, overdue cards due today", () => {
  const deck = deckOf(6), cards = emptyCards(), st = SETTINGS();
  cards.cards["fc-0001:uz-en"] = reviewState(5, at(2026, 10, 12, 4));            // young, overdue → today
  cards.cards["fc-0002:uz-en"] = reviewState(30, at(2026, 10, 16, 4));           // mature, in 2 days
  cards.cards["fc-0003:uz-en"] = reviewState(20, at(2026, 10, 15, 4));           // young, tomorrow
  cards.cards["fc-0004:uz-en"] = { s: "learning", due: NOW + 5 * MIN, ivl: 0, ease: 2.5, step: 1, reps: 1, lapses: 0, last: NOW };
  cards.cards["fc-0005:uz-en"] = UZB.srs.suspend(reviewState(40, at(2026, 10, 14, 4), { leech: true, lapses: 8 }), NOW);
  cards.cards["fc-0001:en-uz"] = { s: "relearning", due: NOW + 10 * MIN, ivl: 1, ease: 2.3, step: 0, reps: 5, lapses: 1, last: NOW };
  cards.cards["fc-0006:uz-en"] = reviewState(100, at(2027, 3, 1, 4));            // beyond the forecast
  assert.deepEqual(UZB.srs.cardCounts({ deck, cards, settings: st }),
    { new: 5, learning: 1, relearning: 1, young: 2, mature: 2, suspended: 1, leech: 1, total: 12 });
  assert.deepEqual(UZB.srs.cardCounts({ deck, cards, settings: { ...st, directions: ["uz-en"] } }),
    { new: 0, learning: 1, relearning: 0, young: 2, mature: 2, suspended: 1, leech: 1, total: 6 });
  const f = UZB.srs.forecast({ deck, cards, settings: st }, NOW, 30);
  assert.equal(f.length, 30);
  assert.deepEqual(f.slice(0, 3), [
    { day: "2026-10-14", young: 1, mature: 0, learning: 2 },
    { day: "2026-10-15", young: 1, mature: 0, learning: 0 },
    { day: "2026-10-16", young: 0, mature: 1, learning: 0 }]);
  assert.equal(f.reduce((n, d) => n + d.young + d.mature + d.learning, 0), 5, "suspended and far-off cards are left out");
  assert.equal(UZB.srs.forecast({ deck, cards, settings: { ...st, directions: ["en-uz"] } }, NOW, 7)[0].learning, 1);
}, { tz: true });

// ─────────────────────────── 6.1 the path ───────────────────────────
test("path: the real index has the 46 units of UZ-CURRICULUM.md, unwritten ones planned", () => {
  const f = UZB.path.flatten(INDEX);
  assert.equal(f.units.length, 46);
  assert.deepEqual(INDEX.levels.map(l => [l.id, l.units.length]), [["a1", 12], ["a2", 12], ["b1", 12], ["b2", 10]]);
  assert.equal(f.unit["b2-u01"].titleUz, "Ўзбекистон — Özbekiston");
  assert.equal(f.lessons.length, INDEX.counts.lessons);
  const planned = INDEX.levels.flatMap(l => l.units).find(u => u.status === "planned");
  if (planned) {
    assert.equal(UZB.path.unitState(INDEX, UZB.progress.defaults("course", NOW), SETTINGS(), planned.id).status, "planned");
    assert.equal(UZB.path.nextPlanned(INDEX).id, planned.id);
  }
  if (!f.lessons.length) assert.equal(UZB.path.nextLesson(INDEX, UZB.progress.defaults("course", NOW)), null);
});
test("path: lessons open one after another; the jump test covers what's not done before a unit", () => {
  const course = UZB.progress.defaults("course", NOW), st = SETTINGS();
  const f = UZB.path.flatten(FIX);
  assert.equal(f.lessons.length, FIX.counts.lessons);
  assert.equal(UZB.path.lessonUnlocked(FIX, course, st, "a1-u01-l01"), true);
  assert.equal(UZB.path.lessonUnlocked(FIX, course, st, "a1-u01-l02"), false);
  assert.equal(UZB.path.nextLesson(FIX, course).id, "a1-u01-l01");
  assert.equal(UZB.path.unitState(FIX, course, st, "a1-u01").status, "open");
  assert.equal(UZB.path.unitState(FIX, course, st, "a1-u02").status, "locked");
  assert.deepEqual(UZB.path.testLessons(FIX, course, "a1-u03").length, 8);
  for (const l of ["a1-u01-l01", "a1-u01-l02", "a1-u01-l03", "a1-u01-l04"]) UZB.progress.finishLesson(course, st, l, { correct: 10, counted: 12 }, NOW);
  assert.equal(UZB.path.lessonUnlocked(FIX, course, st, "a1-u02-l01"), true, "a unit's first lesson opens after the previous unit's last");
  assert.equal(UZB.path.unitState(FIX, course, st, "a1-u01").status, "done");
  assert.equal(UZB.path.unitDone(FIX, course, "a1-u01"), true);
  assert.equal(UZB.path.nextLesson(FIX, course).id, "a1-u02-l01");
  assert.deepEqual(UZB.path.testLessons(FIX, course, "a1-u03"), ["a1-u02-l01", "a1-u02-l02", "a1-u02-l03", "a1-u02-l04"]);
  assert.equal(UZB.path.lessonUnlocked(FIX, course, { ...st, unlockAll: true }, "a1-u03-l04"), true);
});

// ─────────────────────────── 6.3 XP, streak, mistakes ───────────────────────────
test("XP: +1 per first-try correct, +5 to finish, +5 if perfect; a repeat earns half", () => {
  const c = UZB.progress.defaults("course", NOW), st = SETTINGS();
  let r = UZB.progress.finishLesson(c, st, "a1-u01-l01", { correct: 10, counted: 12 }, NOW);
  assert.deepEqual([r.xp, r.score, r.perfect, r.repeat], [15, 0.833, false, false]);
  r = UZB.progress.finishLesson(c, st, "a1-u01-l02", { correct: 12, counted: 12 }, NOW);
  assert.deepEqual([r.xp, r.perfect], [22, true]);
  r = UZB.progress.finishLesson(c, st, "a1-u01-l01", { correct: 12, counted: 12 }, NOW + MIN);
  assert.deepEqual([r.xp, r.repeat], [11, true]);
  assert.deepEqual(c.lessons["a1-u01-l01"], { first: "2026-10-14", last: UZB.iso(NOW + MIN), runs: 2, best: 1, xp: 26 });
  assert.deepEqual([c.xp.total, c.xp.days["2026-10-14"]], [48, 48]);
  assert.deepEqual([r.goal.today, r.goal.met, r.goal.justMet], [48, true, false]);
  assert.deepEqual(UZB.progress.goal(c, st, NOW), { xp: 48, goal: 20, met: true, ratio: 1 });
});
test("goal: justMet is set by the lesson that crosses the daily goal", () => {
  const c = UZB.progress.defaults("course", NOW), st = SETTINGS();
  assert.equal(UZB.progress.finishLesson(c, st, "a1-u01-l01", { correct: 10, counted: 12 }, NOW).goal.justMet, false);
  assert.equal(UZB.progress.finishLesson(c, st, "a1-u01-l02", { correct: 1, counted: 12 }, NOW).goal.justMet, true);
});
test("streak: consecutive learning days count up, a missed day resets, best is kept", () => {
  const c = UZB.progress.defaults("course", NOW), st = SETTINGS();
  UZB.progress.finishLesson(c, st, "a1-u01-l01", { correct: 1, counted: 1 }, at(2026, 10, 10, 20));
  UZB.progress.finishLesson(c, st, "a1-u01-l02", { correct: 1, counted: 1 }, at(2026, 10, 11, 23));
  UZB.progress.finishLesson(c, st, "a1-u01-l03", { correct: 1, counted: 1 }, at(2026, 10, 12, 3));    // 3 am: still the 11th
  assert.deepEqual(c.streak, { current: 2, best: 2, last: "2026-10-11" });
  assert.deepEqual(UZB.progress.streak(c, st, at(2026, 10, 12, 9)), { current: 2, best: 2, done: false, last: "2026-10-11" });
  assert.equal(UZB.progress.streak(c, st, at(2026, 10, 13, 9)).current, 0);
  UZB.progress.finishPractice(c, st, { correct: 3 }, at(2026, 10, 14, 9));
  assert.deepEqual(c.streak, { current: 1, best: 2, last: "2026-10-14" });
  assert.equal(UZB.progress.streak(c, st, at(2026, 10, 14, 22)).done, true);
}, { tz: true });
test("unit review: +1 per correct and +10 for a pass; the best score is kept", () => {
  const c = UZB.progress.defaults("course", NOW), st = SETTINGS();
  let r = UZB.progress.finishReview(c, st, "a1-u01", { correct: 11, counted: 15 }, NOW);
  assert.deepEqual([r.passed, r.xp, c.units["a1-u01"].reviewed], [false, 11, undefined]);
  r = UZB.progress.finishReview(c, st, "a1-u01", { correct: 13, counted: 15 }, NOW);
  assert.deepEqual([r.passed, r.xp, c.units["a1-u01"].reviewBest], [true, 23, 0.867]);
  assert.equal(c.units["a1-u01"].reviewed, UZB.iso(NOW));
});
test("jump test: at 80% the skipped lessons are done via test with no XP; playing one later earns full XP", () => {
  const c = UZB.progress.defaults("course", NOW), st = SETTINGS();
  const ids = UZB.path.testLessons(FIX, c, "a1-u02");
  assert.equal(UZB.progress.finishTest(c, st, "a1-u02", ids, { correct: 15, counted: 20 }, NOW).passed, false);
  assert.equal(Object.keys(c.lessons).length, 0);
  const r = UZB.progress.finishTest(c, st, "a1-u02", ids, { correct: 16, counted: 20 }, NOW);
  assert.deepEqual([r.passed, r.marked.length, c.xp.total], [true, 4, 0]);
  assert.deepEqual(c.lessons["a1-u01-l03"], { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 0.8, xp: 0, via: "test" });
  assert.equal(UZB.path.lessonUnlocked(FIX, c, st, "a1-u02-l01"), true);
  const p = UZB.progress.finishLesson(c, st, "a1-u01-l03", { correct: 9, counted: 10 }, NOW);
  assert.deepEqual([p.repeat, p.xp, c.lessons["a1-u01-l03"].runs, c.lessons["a1-u01-l03"].via], [false, 14, 1, undefined]);
});
test("mistakes: remembered when wrong, cleared once right as often, oldest first, capped at 1,000", () => {
  const c = UZB.progress.defaults("course", NOW);
  UZB.progress.answered(c, "a1-u01-l01-e02", false, NOW);
  UZB.progress.answered(c, "a1-u01-l01-e05", false, NOW + 1000);
  UZB.progress.answered(c, "a1-u01-l01-e02", false, NOW + 2000);
  UZB.progress.answered(c, "a1-u01-l01-e02", true, NOW + 3000);
  UZB.progress.answered(c, "a1-u01-l01-e09", true, NOW + 4000);      // never wrong: nothing to remember
  assert.deepEqual(UZB.progress.mistakesDue(c), ["a1-u01-l01-e05", "a1-u01-l01-e02"]);
  UZB.progress.answered(c, "a1-u01-l01-e02", true, NOW + 5000);
  assert.deepEqual(UZB.progress.mistakesDue(c), ["a1-u01-l01-e05"]);
  for (let i = 0; i < 2100; i++) UZB.progress.answered(c, `b1-u${String(1 + (i % 12)).padStart(2, "0")}-l0${1 + (i % 4)}-e${String(i % 97).padStart(2, "0")}`, false, NOW + 20000 + i);
  assert.ok(Object.keys(c.mistakes).length <= 1000);
  assert.equal(c.mistakes["a1-u01-l01-e05"], undefined, "the oldest are dropped first");
});

// ─────────────────────────── 5.9 the store, export and import ───────────────────────────
test("store: saves the three uzb:v1 keys as JSON and reads them back; no speech settings", () => {
  const ls = fakeStorage();
  const s = UZB.createStore(ls);
  assert.deepEqual([s.persistent, s.problem], [true, null]);
  s.finishLesson("a1-u01-l01", { correct: 12, counted: 12 }, NOW);
  s.setSettings({ dailyGoal: 30, tts: false, ttsRate: 1.1 });
  assert.deepEqual([...ls.m.keys()].sort(), ["uzb:v1:course", "uzb:v1:settings"]);
  const s2 = UZB.createStore(ls);
  assert.equal(s2.course().xp.total, 22);
  assert.deepEqual([s2.settings().dailyGoal, s2.settings().newPerDay, "tts" in s2.settings(), "ttsRate" in s2.settings()], [30, 15, false, false]);
});
test("store: invalid settings are refused, partial ones filled with defaults", () => {
  const s = UZB.createStore(fakeStorage());
  s.setSettings({ dailyGoal: 15, newPerDay: 500, directions: [], dayStartHour: 6, bogus: 1 });
  const v = s.settings();
  assert.deepEqual([v.dailyGoal, v.newPerDay, v.directions, v.dayStartHour, v.bogus], [20, 15, ["uz-en", "en-uz"], 6, undefined]);
  s.setSettings({ directions: ["tr-en"] });
  assert.deepEqual(s.settings().directions, ["uz-en", "en-uz"], "a Turkish direction is refused");
  const ls = fakeStorage();
  ls.setItem("uzb:v1:settings", JSON.stringify({ schema: 1, dailyGoal: 50 }));
  assert.deepEqual(UZB.createStore(ls).settings(), { ...SETTINGS(), dailyGoal: 50 });
});
test("store: never reads the Turkish or Turkmen course's keys", () => {
  const ls = fakeStorage();
  ls.setItem("trk:v1:course", JSON.stringify({ ...UZB.progress.defaults("course", NOW), xp: { total: 99, days: {} } }));
  ls.setItem("tkm:v1:course", JSON.stringify({ ...UZB.progress.defaults("course", NOW), xp: { total: 77, days: {} } }));
  assert.equal(UZB.createStore(ls).course().xp.total, 0);
});
test("store: unreadable JSON → defaults and problem “corrupt”; bad entries are dropped, good ones kept", () => {
  const ls = fakeStorage();
  ls.setItem("uzb:v1:course", "{not json");
  let s = UZB.createStore(ls);
  assert.equal(s.course().xp.total, 0);
  assert.deepEqual([s.problem, s.corrupt.course], ["corrupt", "{not json"]);
  const c = UZB.progress.defaults("course", NOW);
  c.lessons["a1-u01-l01"] = { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 1, xp: 22 };
  c.lessons["a1-u01-l02"] = { first: "yesterday", runs: 1 };
  c.lessons["not-an-id"] = { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 1, xp: 22 };
  c.lessons["c1-u01-l01"] = { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 1, xp: 22 };   // no C1 in this course
  c.lessons["b2-u10-l04"] = { first: "2026-10-14", last: UZB.iso(NOW), runs: 1, best: 1, xp: 22 };   // B2 is
  c.xp.total = -3;
  ls.setItem("uzb:v1:course", JSON.stringify(c));
  s = UZB.createStore(ls);
  assert.deepEqual(Object.keys(s.course().lessons), ["a1-u01-l01", "b2-u10-l04"]);
  assert.equal(s.course().xp.total, 0);
  assert.equal(s.problem, null);
});
test("store: blocked storage keeps progress in memory; a failed write is reported as “quota”", () => {
  const blocked = UZB.createStore(fakeStorage({ failAll: true }));
  assert.deepEqual([blocked.persistent, blocked.problem], [false, "unavailable"]);
  blocked.finishPractice({ correct: 2 }, NOW);
  assert.equal(blocked.course().xp.total, 2);
  const none = UZB.createStore(null);
  assert.deepEqual([none.persistent, none.problem], [false, "unavailable"]);
  const full = UZB.createStore(fakeStorage({ failWrites: true }));
  full.finishPractice({ correct: 2 }, NOW);
  assert.deepEqual([full.problem, full.course().xp.total], ["quota", 2]);
});
test("store: onChange fires on saves; days older than 400 days are pruned", () => {
  const s = UZB.createStore(fakeStorage());
  const seen = [];
  s.onChange(n => seen.push(n));
  s.update("course", c => { c.xp.days["2025-01-01"] = 5; c.xp.days["2026-01-01"] = 5; }, NOW);
  assert.deepEqual(Object.keys(s.course().xp.days), ["2026-01-01"]);
  assert.deepEqual(seen, ["course"]);
});
test("progress files: the UZ-PROJECT.md example passes; mistakes in it are reported", () => {
  const md = fs.readFileSync(path.join(ROOT, "uzbek/UZ-PROJECT.md"), "utf8");
  const ex = JSON.parse(md.match(/^```json progress\n([\s\S]*?)^```$/m)[1]);
  assert.deepEqual(UZB.progress.validate(ex), []);
  const bad = JSON.parse(JSON.stringify(ex));
  bad.app = "elsewhere"; bad.course.lessons["a1-u01-l01"].best = 2; bad.cards.cards["fc-0001:tr-en"] = bad.cards.cards["fc-0001:uz-en"];
  bad.settings.tts = true; bad.cards.cards["fc-0002:uz-en"].ease = 1.0;
  bad.app = UZB.C.APP;   // the format checks below need the right app (a wrong one is reported on its own)
  const errs = UZB.progress.validate(bad, { strict: true }).join("\n");
  assert.ok(UZB.progress.validate({ ...bad, app: "elsewhere" }).join("\n").includes("app"));
  for (const w of ["best", "fc-0001:tr-en", "tts: unknown field", "ease"]) assert.ok(errs.includes(w), `no error mentions ${w}:\n${errs}`);
});
test("Daily Turkish and Daily Turkmen progress files are refused with one clear message each, by the store and by validate.mjs --progress", () => {
  const sister = (app, dirs) => ({ app, schema: 1, exported: UZB.iso(NOW), course: UZB.progress.defaults("course", NOW), cards: { schema: 1, updated: UZB.iso(NOW), cards: {}, days: {} },
    settings: { schema: 1, dailyGoal: 20, newPerDay: 15, reviewsPerDay: 200, directions: dirs, dayStartHour: 4, keyboardBar: true, unlockAll: false, onlyTaughtWords: false } });
  for (const [file, re, name] of [[{ ...sister("gregoiremaillard.com/turkish", ["tr-en", "en-tr"]), settings: { ...sister("x", ["tr-en"]).settings, tts: true, ttsRate: 0.9 } }, /Daily Turkish progress file/, "turkish"],
    [sister("daily-turkmen", ["tk-en", "en-tk"]), /Daily Turkmen progress file/, "turkmen"]]) {
    const errs = UZB.progress.validate(file);
    assert.equal(errs.length, 1, name);
    assert.match(errs[0], re);
    const s = UZB.createStore(fakeStorage());
    s.finishPractice({ correct: 3 }, NOW);
    const r = s.importData(file);
    assert.deepEqual([r.ok, r.errors, s.course().xp.total], [false, errs, 3], `${name}: nothing is replaced`);
    const tmp = path.join(os.tmpdir(), `uzb-${name}-${process.pid}.json`);
    fs.writeFileSync(tmp, JSON.stringify(file));
    const run = spawnSync(process.execPath, [path.join(ROOT, "scripts/uzbek/validate.mjs"), "--progress", tmp], { encoding: "utf8" });
    fs.unlinkSync(tmp);
    assert.equal(run.status, 1, name);
    assert.match(run.stdout, re);
  }
});
test("export → validate.mjs --progress passes; import replaces everything; a bad file is refused", () => {
  const a = UZB.createStore(fakeStorage());
  a.finishLesson("a1-u01-l01", { correct: 11, counted: 12 }, NOW);
  a.answered("a1-u01-l01-e04", false, NOW);
  a.setSettings({ directions: ["uz-en"] });
  const deck = deckOf(20), sess = a.cardSession(deck, { now: NOW, rng: rngMid });
  for (let i = 0; i < 12; i++) { const it = sess.next(NOW + i * 1000); if (it.done) break; sess.answer(it.key, "good", NOW + i * 1000); }
  const file = a.exportData(NOW + 60000);
  assert.equal(file.app, "daily-uzbek");
  assert.deepEqual(UZB.progress.validate(file), []);
  const tmp = path.join(os.tmpdir(), `uzb-progress-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify(file, null, 2));
  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts/uzbek/validate.mjs"), "--progress", tmp], { encoding: "utf8" });
  fs.unlinkSync(tmp);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const b = UZB.createStore(fakeStorage());
  assert.equal(b.importData({ ...file, schema: 2 }).ok, false);
  const r = b.importData(JSON.parse(JSON.stringify(file)));
  assert.deepEqual([r.ok, b.course().xp.total, Object.keys(b.cards().cards).length, b.settings().directions], [true, a.course().xp.total, 12, ["uz-en"]]);
  assert.equal(b.course().updated, file.course.updated, "the file's own times are kept");
  assert.equal(a.course().streak.current, 1, "ten cards and a lesson on the same day: one streak day");
});
// ─────────────────────────── COMPAT-1: old ↔ new ───────────────────────────
// Every progress file a released version writes is kept in scripts/uzbek/fixtures/ and must import here. No version is
// released yet: UZ-PUBLISH adds the first fixture (UZ-PROJECT.md 5.9). Until then the other tests use a file this
// version exports, made on other days than NOW, with four lessons of a1-u01 and some cards.
const PFIX = path.join(ROOT, "scripts/uzbek/fixtures");
const fixtures = () => (fs.existsSync(PFIX) ? fs.readdirSync(PFIX).filter(f => /^progress-.*\.json$/.test(f)).map(f => [f, JSON.parse(fs.readFileSync(path.join(PFIX, f), "utf8"))]) : []);
function sampleFile() {
  const s = UZB.createStore(fakeStorage()), day = k => at(2026, 10, 9 + k, 18);
  s.finishLesson("a1-u01-l01", { correct: 9, counted: 12 }, day(0));
  for (const [k, l] of [[1, "a1-u01-l02"], [2, "a1-u01-l03"], [3, "a1-u01-l04"]]) s.finishLesson(l, { correct: 12, counted: 12 }, day(k));
  s.answered("a1-u01-l02-e03", false, day(1));
  const sess = s.cardSession(deckOf(12), { now: day(3), rng: rngMid });
  for (let i = 0; i < 12; i++) { const it = sess.next(day(3) + i * 1000); if (it.done) break; sess.answer(it.key, "good", day(3) + i * 1000); }
  return JSON.parse(JSON.stringify(s.exportData(day(3) + MIN)));
}
test("COMPAT-1: the files of every released version import, and export cleanly again (none released yet)", () => {
  for (const [name, file] of [...fixtures(), ["this version's export", sampleFile()]]) {
    const chk = UZB.progress.check(file);
    assert.deepEqual([chk.fatal, chk.fixable], [[], []], name);
    const s = UZB.createStore(fakeStorage());
    const r = s.importData(file);
    assert.deepEqual([r.ok, r.skipped], [true, 0], name);
    assert.deepEqual([Object.keys(s.course().lessons).length, s.course().xp.total, Object.keys(s.cards().cards).length],
      [Object.keys(file.course.lessons).length, file.course.xp.total, Object.keys(file.cards.cards).length], name);
    assert.deepEqual(UZB.progress.validate(s.exportData(NOW), { strict: true }), [], name + ": export after import");
  }
});
test("COMPAT-1: fields from a newer version are kept, not refused (import, storage, export, merge)", () => {
  const a = UZB.createStore(fakeStorage());
  a.finishLesson("a1-u01-l01", { correct: 12, counted: 12 }, NOW);
  const file = JSON.parse(JSON.stringify(a.exportData(NOW)));
  file.future = 1; file.course.future = { x: 1 }; file.course.lessons["a1-u01-l01"].hearts = 3;
  file.cards.days["2026-11-14"] = { "new": 2, reviews: 3, again: 0, combo: 7 }; file.settings.theme = "dark";
  assert.deepEqual(UZB.progress.check(file), { fatal: [], fixable: [] });
  const st = fakeStorage(), b = UZB.createStore(st);
  assert.deepEqual(b.importData(file), { ok: true, errors: [], skipped: 0 });
  const c = UZB.createStore(st);                                     // read back from storage, as on the next visit
  assert.deepEqual([c.course().future, c.course().lessons["a1-u01-l01"].hearts, c.cards().days["2026-11-14"].combo, c.settings().theme], [{ x: 1 }, 3, 7, "dark"]);
  c.finishLesson("a1-u01-l02", { correct: 10, counted: 12 }, NOW + 1000);
  const out = c.exportData(NOW + 2000);
  assert.deepEqual([out.course.lessons["a1-u01-l01"].hearts, out.cards.days["2026-11-14"].combo], [3, 7], "kept through a save and an export");
  const m = UZB.progress.mergeCourse(UZB.progress.defaults("course", NOW), file.course, NOW);
  assert.deepEqual([m.future, m.lessons["a1-u01-l01"].hearts], [{ x: 1 }, 3]);
  const mm = UZB.progress.mergeCourse(file.course, a.course(), NOW);
  assert.equal(mm.lessons["a1-u01-l01"].hearts, 3, "an entry on both sides keeps the newer side's fields");
});
test("COMPAT-1: a newer format is refused with a clear message; bad entries are skipped, the rest imported", () => {
  const file = sampleFile();
  for (const f of [{ ...file, schema: 2 }, { ...file, cards: { ...file.cards, schema: 3 } }]) {
    assert.deepEqual(UZB.progress.check(f).fatal, [UZB.progress.NEWER]);
    assert.deepEqual(UZB.createStore(fakeStorage()).importData(f), { ok: false, errors: [UZB.progress.NEWER], skipped: 0 });
  }
  assert.match(UZB.progress.NEWER, /newer version of Daily Uzbek/);
  assert.deepEqual(UZB.progress.check({ app: UZB.C.APP_TURKISH, schema: 1 }).fatal, [UZB.t("core.turkishFile")]);
  assert.deepEqual(UZB.progress.check({ app: UZB.C.APP_TURKMEN, schema: 1 }).fatal, [UZB.t("core.turkmenFile")]);
  assert.deepEqual(UZB.progress.check([]).fatal, [UZB.t("core.notProgress")]);
  assert.ok(UZB.progress.check({ ...file, course: undefined }).fatal.includes("course: missing"));
  assert.match(UZB.progress.check({ ...file, app: "elsewhere" }).fatal[0], /isn't a Daily Uzbek progress file/);
  const bad = JSON.parse(JSON.stringify(file)), keys = Object.keys(bad.cards.cards);
  bad.cards.cards[keys[0]].ease = 0.2; bad.course.lessons["a1-u01-l01"].best = 7; bad.settings.dailyGoal = 33; bad.exported = "yesterday";
  const chk = UZB.progress.check(bad);
  assert.deepEqual([chk.fatal.length, chk.fixable.length], [0, 4]);
  const s = UZB.createStore(fakeStorage()), r = s.importData(bad);
  assert.deepEqual([r.ok, r.skipped], [true, 4]);
  assert.equal(Object.keys(s.cards().cards).length, keys.length - 1, "only the bad card is left out");
  assert.equal(Object.keys(s.course().lessons).length, Object.keys(file.course.lessons).length - 1);
  assert.equal(s.settings().dailyGoal, UZB.C.SETTINGS.dailyGoal, "a bad setting falls back");
  assert.deepEqual(UZB.progress.validate(s.exportData(NOW), { strict: true }), []);
});
test("COMPAT-1: Combine keeps both devices' progress and this device's settings", () => {
  const file = sampleFile();
  const s = UZB.createStore(fakeStorage());
  s.setSettings({ dailyGoal: 50 });
  s.finishLesson("a1-u02-l01", { correct: 12, counted: 12 }, NOW);
  s.finishLesson("a1-u01-l01", { correct: 12, counted: 12 }, NOW);        // also in the file, with a lower score
  const mine = s.course().xp.total;
  const r = s.importData(file, { combine: true });
  assert.deepEqual([r.ok, r.skipped], [true, 0]);
  const c = s.course();
  assert.ok(c.lessons["a1-u02-l01"] && c.lessons["a1-u01-l04"], "lessons from both sides");
  assert.equal(c.lessons["a1-u01-l01"].best, 1, "the better score");
  assert.equal(c.xp.total, mine + file.course.xp.total, "XP earned on different days adds up");
  assert.equal(Object.keys(s.cards().cards).length, Object.keys(file.cards.cards).length);
  assert.equal(s.settings().dailyGoal, 50);
  assert.deepEqual(UZB.progress.validate(s.exportData(NOW), { strict: true }), []);
  const t = UZB.createStore(fakeStorage());
  t.finishLesson("a1-u02-l01", { correct: 12, counted: 12 }, NOW);
  t.importData(file);
  assert.equal(t.course().lessons["a1-u02-l01"], undefined, "Replace keeps only the file");
});

test("store.reset: back to defaults", () => {
  const s = UZB.createStore(fakeStorage());
  s.finishPractice({ correct: 4 }, NOW);
  s.setSettings({ dailyGoal: 50 });
  s.reset();
  assert.deepEqual([s.course().xp.total, s.settings().dailyGoal], [0, 20]);
});

// ─────────────────────────── achievements ───────────────────────────
test("achievements: none at the start; earned from lessons, a review, reading, the streak and cards; Uzbek names in 2027 letters", () => {
  const now = Date.UTC(2026, 9, 14, 12), P = UZB.progress, set = SETTINGS();
  const course = P.defaults("course", now), cards = P.defaults("cards", now);
  const ids = a => a.filter(x => x.done).map(x => x.id).sort();
  const first = P.achievements(FIX, course, cards, set, now);
  assert.equal(first.length, 33);
  assert.deepEqual(ids(first), []);
  assert.ok(first.every(a => a.have === 0 && a.need > 0 && a.uz && a.en && a.text && a.glyph && ["a1", "a2", "b1", "b2", "gold"].includes(a.hue)));
  assert.ok(first.every(a => /^[a-zöğşçA-ZÖĞŞÇ0-9 ]+$/.test(a.uz) && !/[cw]/i.test(a.uz)), "2027 letters only");
  assert.ok(first.every(a => UZB.spell(UZB.spell(a.uz, "1995"), "2027") === a.uz), "each survives the 1995 round trip");
  assert.deepEqual([first.find(a => a.id === "b2").need, first.find(a => a.id === "words-1600").need], [10, 1600]);
  const u = UZB.path.flatten(FIX).units.find(x => x.status === "ready");
  u.lessons.forEach((l, i) => P.finishLesson(course, set, l.id, { correct: i ? 9 : 10, counted: 10 }, now));
  P.finishReview(course, set, u.id, { correct: 15, counted: 15 }, now);
  P.markRead(course, u.id, "guide", now);
  course.streak = { current: 7, best: 7, last: UZB.today(set, now) };
  cards.cards["fc-0001:uz-en"] = { s: "review", due: now, ivl: 1, ease: 2.5, step: 0, reps: 2, lapses: 0, last: now };
  cards.cards["fc-0001:en-uz"] = { s: "review", due: now, ivl: 3, ease: 2.5, step: 0, reps: 2, lapses: 0, last: now };
  const a = P.achievements(FIX, course, cards, set, now), by = Object.fromEntries(a.map(x => [x.id, x]));
  assert.deepEqual(ids(a), ["first-lesson", "first-unit", "golden-tile", "perfect", "streak-3", "streak-7"]);
  assert.equal(by["streak-30"].have, 7);
  assert.equal(by["words-100"].have, 1);          // one word, counted once for its two directions
  assert.equal(by["guides-12"].have, 1);
  assert.equal(by.a1.need, FIX.levels[0].units.length);
  assert.ok(by["xp-1000"].have > 0 && !by["xp-1000"].done);
  // a "jump here" test isn't a perfect lesson
  const c2 = P.defaults("course", now);
  P.finishTest(c2, set, u.id, [u.lessons[0].id], { correct: 20, counted: 20 }, now);
  assert.equal(P.achievements(FIX, c2, cards, set, now).find(x => x.id === "perfect").done, false);
});

// ─────────────────────────── analytics ───────────────────────────
test("track: only the two allowed events, only their allowed fields", () => {
  const sent = [];
  globalThis.gtag = (...a) => sent.push(a);
  try {
    assert.equal(UZB.track("uzb_lesson_complete", { lesson: "a1-u01-l01", score: 0.9, answer: "secret" }), true);
    assert.equal(UZB.track("uzb_cards_session", { reviewed: 12, typed: "x" }), true);
    assert.equal(UZB.track("trk_lesson_complete", { lesson: "a1-u01-l01" }), false, "not the Turkish course's events");
    assert.equal(UZB.track("tkm_lesson_complete", { lesson: "a1-u01-l01" }), false, "nor the Turkmen course's");
    assert.equal(UZB.track("page_view", {}), false);
    assert.deepEqual(sent, [["event", "uzb_lesson_complete", { lesson: "a1-u01-l01", score: 0.9 }], ["event", "uzb_cards_session", { reviewed: 12 }]]);
  } finally { delete globalThis.gtag; }
});

// ─────────────────────────── run ───────────────────────────
const run = tests.filter(t => !CHILD || t.tz);
let failed = 0;
for (const t of run) {
  try { await t.fn(); if (VERBOSE) console.log(`ok     ${t.name}`); }
  catch (e) { failed++; console.log(`FAIL   ${t.name}\n       ${String(e.message).split("\n").join("\n       ")}`); }
}
if (CHILD) {
  console.log(`  ${process.env.TZ}: ${run.length - failed}/${run.length} date tests passed`);
  process.exit(failed ? 1 : 0);
}
let childFail = 0;
for (const tz of ["America/Toronto", "Australia/Lord_Howe"]) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--tz-child"], { encoding: "utf8", env: { ...process.env, TZ: tz } });
  process.stdout.write(r.stdout + r.stderr);
  if (r.status !== 0) childFail++;
}
console.log(`\nUzbek course · uzbek.js: ${run.length - failed}/${run.length} tests passed${childFail ? `, date tests failed in ${childFail} time zone(s)` : ", date tests also pass in 2 other time zones"}.`);
process.exit(failed || childFail ? 1 : 0);
