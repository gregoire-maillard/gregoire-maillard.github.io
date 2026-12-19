#!/usr/bin/env node
// Uzbek course (Daily Uzbek, /uzbek/): validates every content file against the schemas of turkish/PROJECT.md 5 with
// the renames of turkmen/TM-PROJECT.md 5.0 and uzbek/UZ-PROJECT.md 5.0, and the registry of units, grammar points and
// batches in uzbek/UZ-CURRICULUM.md. Forked from scripts/turkmen/validate.mjs in UZ-BUILD-1; it loads nothing from the
// Turkish or Turkmen course. No dependencies.
//
//   node scripts/uzbek/validate.mjs                    validate everything; exit 1 on errors
//   node scripts/uzbek/validate.mjs --batch A1-1       also report what a batch still lacks
//   node scripts/uzbek/validate.mjs --index            validate, then rewrite assets/data/uzbek/index.json
//   node scripts/uzbek/validate.mjs --examples         validate the JSON examples in uzbek/UZ-PROJECT.md
//   node scripts/uzbek/validate.mjs --vocab            list the words taught so far, unit by unit
//   node scripts/uzbek/validate.mjs --progress f.json  validate an exported progress file
//   options: --strict (warnings count as errors), --quiet (hide warnings)
//
// The schema definitions below mirror UZ-PROJECT.md 5; change both together and run --examples. Uzbek text is checked
// against the 2027 spelling of UZ-PROJECT.md 7.1 and 8. Conjugate cells, morph tiles and the forms on the flashcards
// will be compared with the morphology engine, assets/js/uzbek-morph.js, once UZ-MORPH has written it (UZ-PROJECT.md 3
// and 8); until then those checks are off ("engine not loaded").
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "assets/data/uzbek");
const CURRICULUM = path.join(ROOT, "uzbek/UZ-CURRICULUM.md");
const PROJECT = path.join(ROOT, "uzbek/UZ-PROJECT.md");
const WORDLIST = path.join(ROOT, "scripts/uzbek/uz-wordlist.tsv");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

// ─────────────────────────── command line ───────────────────────────
const opt = { batch: null, index: false, examples: false, vocab: false, progress: null, strict: false, quiet: false };
{
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === "--batch") opt.batch = a[++i];
    else if (k === "--progress") opt.progress = a[++i];
    else if (k === "--index") opt.index = true;
    else if (k === "--examples") opt.examples = true;
    else if (k === "--vocab") opt.vocab = true;
    else if (k === "--strict") opt.strict = true;
    else if (k === "--quiet") opt.quiet = true;
    else if (k === "-h" || k === "--help") { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 13).map(l => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(0); }
    else { console.error(`Unknown option ${k} (try --help)`); process.exit(2); }
  }
  if ((opt.batch === undefined) || (opt.progress === undefined)) { console.error("--batch and --progress need a value"); process.exit(2); }
}

// ─────────────────────────── reporting ───────────────────────────
const issues = [];
const seenIssue = new Set();
function report(level, where, msg) {
  const key = level + where + msg;
  if (seenIssue.has(key)) return;
  seenIssue.add(key);
  issues.push({ level, where, msg });
}
const err = (where, msg) => report("error", where, msg);
const warn = (where, msg) => report("warn", where, msg);

// ─────────────────────────── constants ───────────────────────────
// A1 to B2 (UZ-CURRICULUM.md); C1 and up would be added to LEVELS, CEFR and LV together.
const LEVELS = ["a1", "a2", "b1", "b2"];
const CEFR = { a1: "A1", a2: "A2", b1: "B1", b2: "B2" };
const PERSONS = ["men", "sen", "u", "biz", "siz", "ular"];
const POS = ["noun", "verb", "adj", "adv", "pron", "num", "postp", "conj", "interj", "det", "particle", "phrase"];
// no listen: no audio (UZ-PROJECT.md 2); open from B2 only (UZ-PROJECT.md 5.0, checkExercise)
const TYPES = ["mcq", "cloze", "translate", "wordbank", "match", "conjugate", "morph", "reading", "open"];
const LV = "(?:a1|a2|b1|b2)";
const RE = {
  level: new RegExp(`^${LV}$`),
  unit: new RegExp(`^${LV}-u\\d{2}$`),
  lesson: new RegExp(`^${LV}-u\\d{2}-l\\d{2}$`),
  exercise: new RegExp(`^${LV}-u\\d{2}-l\\d{2}-e\\d{2}$`),
  grammar: new RegExp(`^${LV}-u\\d{2}-grammar$`),
  culture: new RegExp(`^${LV}-u\\d{2}-culture$`),
  gp: /^gp-[a-z0-9]+(?:-[a-z0-9]+)*$/,
  card: /^fc-\d{4}$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  day: /^\d{4}-\d{2}-\d{2}$/,
  iso: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/,
};
const levelOf = id => id.slice(0, 2);
const unitOf = id => id.slice(0, 6);
const pad2 = n => String(n).padStart(2, "0");
// The 28 letters of the 2027 Uzbek alphabet, in the law's order (UZ-PROJECT.md 7.1); the tutuq belgisi ʼ (U+02BC) is a
// sign, not a letter. Plain toUpperCase() gives their capitals.
const UZ_ABC = "abdefgğhijklmnoöpqrsşçtuvxyz";
const UZ_LETTERS = new Set([...UZ_ABC, ...UZ_ABC.toUpperCase()]);
// The letters of either alphabet: 2027, and 1995 with the c of its ch. A wrong option or a distractor may show a 1995
// spelling or a misspelling on purpose, so it is only checked for letters outside both (UZ-PROJECT.md 8).
const EITHER_LETTERS = new Set([...UZ_LETTERS, "c", "C"]);
// What a writer probably meant, for a letter outside the 2027 alphabet
const LETTER_HINT = { c: "ç for the 1995 ch, or k or s in a loan", C: "Ç for the 1995 Ch", w: "v", W: "V", "ä": "a", "ü": "u", "ı": "i", "ý": "y",
  "ň": "n", "ž": "j", "ŏ": "ö (U+00F6)", "Ŏ": "Ö (U+00D6)", "ǧ": "ğ (U+011F)", "Ǧ": "Ğ (U+011E)", "ș": "ş (U+015F)", "Ș": "Ş (U+015E)",
  "č": "ç (U+00E7)", "š": "ş (U+015F)", "ğ": "ğ" };
// Words in which the 2027 sh really is s + h (UZ-PROJECT.md 8): the 1995 sʼh, now written sh (Isʼhoq → Ishoq)
const SH_WORDS = new Set(["ishoq", "ashob", "ishol", "mushaf"]);
// The Uzbek Cyrillic alphabet (b2-u01, the converter): ^…^, cyr columns, Cyrillic words in a titleUz
const CYR_LETTERS = new Set([..."абвгдеёжзийклмнопрстуфхцчшъьэюяўқғҳ", ..."абвгдеёжзийклмнопрстуфхцчшъьэюяўқғҳ".toUpperCase()]);

// ─────────────────────────── text checks ───────────────────────────

function hygiene(s, where, { multiline = false, spaces = false } = {}) {
  if (s !== s.normalize("NFC")) err(where, "text is not NFC-normalized");
  const mark = s.normalize("NFC").match(/\p{M}/u);
  if (mark) err(where, `contains a combining mark (U+${mark[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}); type the letter itself (ö U+00F6, ğ U+011F, ş U+015F, ç U+00E7)`);
  if (/<\/?[a-zA-Z][^>]*>/.test(s)) err(where, "contains an HTML tag; use the inline markup of PROJECT.md 5.1");
  if (/[\u0000-\u0009\u000b-\u001f]/.test(s)) err(where, "contains a control character");
  if (!multiline && /\n/.test(s)) err(where, "contains a line break");
  if (multiline && /\n/.test(s.replace(/\n\n/g, ""))) err(where, "paragraphs must be separated by exactly one blank line (\\n\\n)");
  if (s !== s.trim()) err(where, "leading or trailing whitespace");
  if (!spaces && /[^\n] {2,}|\t/.test(s)) err(where, "double space or tab");
}

// Uzbek has no dotted and dotless i pair, so plain toUpperCase() is right for it as for English.
function sentenceCase(s, where) {
  if (!/[.!?…]["”»)]?$/.test(s)) return;
  const first = [...s].find(ch => /[\p{L}\d]/u.test(ch));
  if (!first || /\d/.test(first)) return;
  if (first !== first.toUpperCase()) warn(where, `sentence starts with a lowercase letter: “${s.slice(0, 40)}”`);
}

// UZ-PROJECT.md 7.1 and 8: the 2027 letters only; no apostrophe but the tutuq belgisi ʼ (U+02BC), and that one between
// two letters; no 1995 spelling (oʻ, gʻ with any apostrophe; ch, which has a c; sh, a warning, since s + h exists);
// the question particle written attached. No harmony checks: standard Uzbek has none.
// wrong: a wrong option of an mcq or a cloze blank, or a wordbank distractor, which a spelling drill may show in the
// 1995 spelling or misspelled on purpose: only letters outside both alphabets are reported there (UZ-PROJECT.md 8).
// cyr: a titleUz may hold a Cyrillic word (b2-u01's tagline, Ўзбекистон — Özbekiston), checked as Cyrillic Uzbek.
const PARTICLE_APART = /(?:^|[^\p{L}\u02bc-])(\p{L}+)\s+(mi(?:san|siz(?:lar)?|di\p{L}*)?)(?![\p{L}\u02bc-])/u;
const isApos = ch => APOS1.test(ch);
function checkUz(s, where, { sentence = true, wrong = false, cyr = false } = {}) {
  if (wrong) {
    for (const ch of new Set(s)) if (/\p{L}/u.test(ch) && !isApos(ch) && !EITHER_LETTERS.has(ch))
      err(where, `“${ch}” is outside both Uzbek alphabets, 2027 and 1995${LETTER_HINT[ch] ? ` (did you mean ${LETTER_HINT[ch]}?)` : ""}`);
    return;
  }
  let t = s;
  if (cyr) t = t.replace(/[\u0400-\u04ff]+/g, w => { checkCyr(w, where); return " "; });
  for (const ch of new Set(t)) {
    if (isApos(ch)) { if (ch !== TUTUQ) err(where, `apostrophe “${ch}” (U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}): Uzbek text uses only the tutuq belgisi ʼ (U+02BC), and no apostrophe before a suffix (Toşkentda)`); continue; }
    if (!/\p{L}/u.test(ch) || UZ_LETTERS.has(ch)) continue;
    err(where, `“${ch}” isn't a letter of the 2027 Uzbek alphabet${LETTER_HINT[ch] ? ` (did you mean ${LETTER_HINT[ch]}?)` : ""}`);
  }
  let m;
  if ((m = t.match(/[oOgG][\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/)))
    err(where, `“${m[0]}” is the 1995 spelling of ${O_G[m[0][0]]}: write ${O_G[m[0][0]]} (the 2027 alphabet, UZ-PROJECT.md 7.1)`);
  for (const w of t.match(/[\p{L}\u02bc]*[sS][hH][\p{L}\u02bc]*/gu) || [])
    if (!SH_WORDS.has(w.toLowerCase())) warn(where, `“${w}”: sh is s + h in the 2027 spelling (as in Ishoq); the letter is written ş (UZ-PROJECT.md 7.1)`);
  for (let i = 0; i < t.length; i++) if (t[i] === TUTUQ && !(isLetter(t[i - 1] || "") && isLetter(t[i + 1] || "")))
    { warn(where, `“${t.slice(Math.max(0, i - 8), i + 8).trim()}”: the tutuq belgisi ʼ belongs between two letters (maʼno, sanʼat)`); break; }
  if ((m = t.toLowerCase().match(PARTICLE_APART))) warn(where, `“${m[1]} ${m[2]}”: Uzbek writes the question particle attached (${m[1]}${m[2]})`);
  if (sentence) sentenceCase(s, where);
}

// UZ-PROJECT.md 7.1: a citation ~…~ (or an uzfix cell) shows Uzbek exactly as written, so it may be in either
// spelling, but in one: the 2027 letters and ʼ; or the 1995 letters, with ʻ (U+02BB) right after o and g, ʼ (U+02BC)
// elsewhere, and c only in ch.
function citationSpelling(x) {
  const chars = [...x];
  const is2027 = chars.every(ch => !(/\p{L}/u.test(ch) || isApos(ch)) || UZ_LETTERS.has(ch) || ch === TUTUQ);
  const is1995 = chars.every((ch, i) => {
    if (isApos(ch)) return ch === OKINA ? /[oOgG]/.test(chars[i - 1] || "") : ch === TUTUQ && !/[oOgG]/.test(chars[i - 1] || "");
    if (!/\p{L}/u.test(ch)) return true;
    if (/[cC]/.test(ch)) return /[hH]/.test(chars[i + 1] || "");
    return /[a-zA-Z]/.test(ch);
  });
  return is2027 ? "2027" : is1995 ? "1995" : null;
}
function checkCitation(x, where) {
  if (!citationSpelling(x)) err(where, `the citation “${x}” fits neither spelling: write it in the 2027 letters with ʼ, or in the 1995 ones with ʻ after o and g and ʼ elsewhere (UZ-PROJECT.md 7.1)`);
  if (/\d/.test(x)) warn(where, `the citation “${x}” has a digit: is a ~ pair marking something that isn't Uzbek? (write a literal tilde as \\~)`);
}
// Cyrillic Uzbek (^…^, cyr columns): Cyrillic letters of the Uzbek alphabet only (b2-u01, UZ-PROJECT.md 5.0)
function checkCyr(x, where) {
  for (const ch of new Set(x)) {
    if (!/\p{L}/u.test(ch) || CYR_LETTERS.has(ch)) continue;
    if (/[\u0400-\u04ff]/.test(ch)) warn(where, `“${ch}” isn't a letter of the Uzbek Cyrillic alphabet`);
    else err(where, `“${ch}” in Cyrillic Uzbek: write the whole word in Cyrillic, or mark the Latin as *Uzbek*`);
  }
}

function checkEnText(s, where) { sentenceCase(s, where); bareId(s, where); noSister(s, where); }

// UZ-PROJECT.md 1 and 8: lessons, hints, feedback, guides, interludes and cards explain Uzbek on its own terms, never
// through Turkish or Turkmen. A warning, since a brief factual remark in a guide or interlude is allowed; the writer checks.
function noSister(t, where) {
  const m = t.match(/\bTurk(?:ish|men)\b/i);
  if (m) warn(where, `mentions “${m[0]}”: the course never teaches Uzbek through Turkish or Turkmen (UZ-PROJECT.md 1); check that it is a brief factual remark in a guide or interlude`);
}

// learners never see internal IDs: refer to a unit, lesson or grammar point with a [label](ref) link
function bareId(t, where) {
  const m = t.match(/(?:^|[^\w-])((?:[abc][12]-u\d\d(?:-l\d\d(?:-e\d\d)?)?|gp-[a-z0-9]+(?:-[a-z0-9]+)*))(?![\w-])/);
  if (m) warn(where, `internal ID “${m[1]}” in learner-facing text; use a [label](ref) link`);
}

function checkText(s, lang, where, o = {}) { if (lang === "uz") checkUz(s, where, o); else checkEnText(s, where); }

// Daily Turkmen's QA-TK-2: markup in a plain-text field would show as typed (asterisks, backticks, tildes). A plain field
// can't cite the 1995 spelling, so a comparison of spellings goes in a Rich field or a table with uzfix columns (5.0).
function rawMarkup(s, where) {
  const m = s.match(/\*+[^*]*\*+|\*|`[^`]*`?|\[[^\]\n]+\]\([^)\s]+\)|~[^~\n]+~|\^[^^\n]+\^/);
  if (m) warn(where, `“${m[0].slice(0, 40)}”: markup isn't rendered in a plain-text field; write it without * \` ~ ^ or [ ]( )`);
}
// Options follow optionsLang (UZ-PROJECT.md 5.0): Uzbek options are plain Uz; English options are Rich without links
// (*Uzbek*, `code` and **bold** render; a link would sit inside a button, so it goes in explain).
// wrong: a wrong option of an mcq, which a spelling drill may misspell on purpose (UZ-PROJECT.md 8).
function checkOption(o, lang, where, cx, { wrong = false } = {}) {
  if (lang === "uz") { checkUz(o, where, { sentence: false, wrong }); rawMarkup(o, where); return; }
  checkRich(o, where, cx); checkEnText(o, where);
  if (/\]\(/.test(o)) warn(where, "a link in an option: the option is a button, so leave the link to explain");
}

// inline markup (PROJECT.md 5.1, UZ-PROJECT.md 5.0): *Uzbek*, ~cited as written~, ^Cyrillic^, **bold**, `code`,
// [label](ref); \* \~ \^ for the characters themselves
function checkRich(s, where, cx) {
  let t = s.replace(/\\[*~^]/g, "\u0001");
  t = t.replace(/`([^`\n]*)`/g, (m, inner) => { if (!inner.trim()) err(where, "empty `code` span"); return "\u0002"; });
  if (t.includes("`")) err(where, "unbalanced backtick");
  t = t.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, ref) => { checkRef(ref, where, cx); return label; });
  if (/\]\(/.test(t)) err(where, "malformed [label](ref) link");
  bareId(t, where);
  noSister(t, where);
  t = t.replace(/\*\*([^*\n]+)\*\*/g, (m, inner) => inner);
  t = t.replace(/\*([^*\n]+)\*/g, (m, inner) => { checkUz(inner.trim(), where + " (Uzbek in *…*)", { sentence: false }); return "\u0003"; });
  t = t.replace(/~([^~\n]+)~/g, (m, inner) => { checkCitation(inner, where + " (citation in ~…~)"); return "\u0003"; });
  t = t.replace(/\^([^^\n]+)\^/g, (m, inner) => { checkCyr(inner, where + " (Cyrillic in ^…^)"); return "\u0003"; });
  if (t.includes("*")) err(where, "unbalanced * or ** markup (write a literal asterisk as \\*)");
  if (t.includes("~")) err(where, "unbalanced ~ (a citation is ~…~; write a literal tilde as \\~)");
  if (t.includes("^")) err(where, "unbalanced ^ (Cyrillic is ^…^; write a literal caret as \\^)");
}

function checkUzRich(s, where, cx) {
  let t = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, ref) => { checkRef(ref, where, cx); return label; });
  t = t.replace(/\*\*([^*\n]+)\*\*/g, (m, inner) => inner);
  if (/[*`~^]/.test(t)) err(where, "Uzbek text allows only **bold** and [links](ref)");
  for (const para of t.split("\n\n")) checkUz(para, where);
}

function checkSeg(seg, where, plain) {
  const flat = seg.replace(/\|/g, "");
  if (plain !== undefined && flat !== plain) err(where, `seg “${seg}” does not match its text “${plain}” once the bars are removed`);
  if (/\|\||(^|[\s“"(])\||\|($|[\s.,!?;:…”")])/.test(seg)) err(where, `seg “${seg}” has an empty morpheme`);
  checkUz(flat, where, { sentence: plain === undefined });
}

// links: unit, lesson, grammar point, guide, interlude, "cards" or https URL
function checkRef(ref, where, cx) {
  if (/^https:\/\/\S+$/.test(ref) || ref === "cards") return;
  if (RE.gp.test(ref)) { if (!REG.points.has(ref)) err(where, `link to unknown grammar point ${ref}`); return; }
  if (RE.unit.test(ref)) { if (!REG.units.has(ref)) err(where, `link to unknown unit ${ref}`); return; }
  if (RE.grammar.test(ref) || RE.culture.test(ref)) { if (!REG.units.has(unitOf(ref))) err(where, `link to ${ref}, whose unit is not in UZ-CURRICULUM.md`); return; }
  if (RE.lesson.test(ref)) {
    if (!REG.units.has(unitOf(ref))) { err(where, `link to lesson ${ref}, whose unit is not in UZ-CURRICULUM.md`); return; }
    if (!cx.examples) deferred.push(() => { if (!C.lessons.has(ref)) err(where, `link to missing lesson ${ref}`); });
    return;
  }
  err(where, `unknown link target “${ref}”`);
}

// ─────────────────────────── accepted answers (PROJECT.md 6.4, 7.3; UZ-PROJECT.md 6.4, 7.3) ───────────────────────────
// From here to "(end of the normalization", the spelling fold and the checker's normalization that assets/js/uzbek.js
// repeats; scripts/uzbek/test.mjs runs this region and compares the two.
const TUTUQ = "\u02bc", OKINA = "\u02bb";
// every apostrophe a learner, a keyboard or a 1995 text may use: ʻ ʼ ' ` ‘ ’ ´ ′ ʹ ʽ ‛ ＇
const APOS = /[\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/g, APOS1 = /[\u02bb\u02bc'`\u2018\u2019\u00b4\u2032\u02b9\u02bd\u201b\uff07]/;
const O_G = { o: "ö", O: "Ö", g: "ğ", G: "Ğ" };
const isLetter = c => !!c && c.toLowerCase() !== c.toUpperCase();
// the checker's spelling fold (UZ-PROJECT.md 6.4), on lowercase text: look-alikes to the 2027 letters, every apostrophe
// to ʼ, ʼ after o or g to ö or ğ, sh and the 1995 sʼh to ş, ch to ç, an apostrophe not between two letters dropped
function spellFold(s) {
  s = s.replace(/\u0219/g, "ş").replace(/\u01e7/g, "ğ").replace(/\u014f/g, "ö").replace(APOS, TUTUQ);
  s = s.replace(/([og])\u02bc/g, (m, c) => (c === "o" ? "ö" : "ğ"));
  s = s.replace(/s\u02bch|sh/g, "ş").replace(/ch/g, "ç");
  if (s.indexOf(TUTUQ) < 0) return s;
  let out = "";
  for (let i = 0; i < s.length; i++) { const c = s.charAt(i); if (c !== TUTUQ || (isLetter(s.charAt(i - 1)) && isLetter(s.charAt(i + 1)))) out += c; }
  return out;
}
// the fold as a key for any text: NFC, lowercase, a stray U+0307 removed, then the spelling fold
const fold = s => spellFold(String(s == null ? "" : s).normalize("NFC").toLowerCase().replace(/\u0307/g, ""));
// the four marked letters without their marks, for the checker's "almost" in a lenient exercise
const bare = s => s.replace(/ö/g, "o").replace(/ğ/g, "g").replace(/ş/g, "s").replace(/ç/g, "c");
function expand(entry) {
  // returns { list } or { error }
  const parts = [];
  let i = 0, lit = "";
  while (i < entry.length) {
    const ch = entry[i];
    if (ch === "[" || ch === "(") {
      const close = ch === "[" ? "]" : ")";
      const j = entry.indexOf(close, i + 1);
      if (j < 0) return { error: `unclosed “${ch}”` };
      const inner = entry.slice(i + 1, j);
      if (/[[\]()]/.test(inner)) return { error: "nested brackets are not allowed" };
      const alts = inner.split("|");
      if (alts.some(a => !a.trim()) && ch === "[") return { error: "empty alternative in [ ]" };
      if (alts.some(a => !a.trim()) && ch === "(") return { error: "empty alternative in ( )" };
      if (ch === "[" && alts.length < 2) return { error: "[ ] needs at least two alternatives; use plain text" };
      parts.push([lit]); lit = "";
      parts.push(ch === "[" ? alts : ["", ...alts]);
      i = j + 1;
    } else if (ch === "]" || ch === ")" || ch === "|") {
      return { error: `stray “${ch}”` };
    } else { lit += ch; i++; }
  }
  parts.push([lit]);
  let out = [""];
  for (const p of parts) {
    const next = [];
    for (const o of out) for (const a of p) next.push(o + a);
    out = next;
    if (out.length > 200) return { error: "more than 200 expansions" };
  }
  // a run of spaces keeps French typography's narrow no-break or no-break space (FR-QA-1)
  return { list: out.map(s => s.replace(/\s+/g, m => m.indexOf("\u202f") >= 0 ? "\u202f" : m.indexOf("\u00a0") >= 0 ? "\u00a0" : " ").replace(/ +([.,!?;:…])/g, "$1").trim()) };
}

const CONTRACTION_LIST = [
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
  ["mightve", "might have"], ["mustve", "must have"],
];
// a learner's 'd is tried as "would" and as "had" (6.4, ported from the Turkish course's QA-2 in QA-TK-2):
// the same list with "had" for the 'd forms
const compileContractions = had => CONTRACTION_LIST.map(([a, b]) =>
  [new RegExp(`(^|\\s)${a}(?=\\s|$)`, "g"), `$1${had && /d$/.test(a) && /would$/.test(b) ? b.replace(/would$/, "had") : b}`]);
const CONTRACTIONS = compileContractions(false), CONTRACTIONS_HAD = compileContractions(true);
// 's before "been" is "has" (it's been, it has been), also typed without the apostrophe
const HAS_BEEN = /(^|\s)(it|that|there|here|what|who|where|how|he|she)'?s been(?=\s|$)/g;

// the normalization of UZ-PROJECT.md 6.4: NFC, every apostrophe to one form (ʼ in Uzbek, ' in English), plain lowercasing,
// a stray U+0307 removed, punctuation and hyphens to spaces; Uzbek then gets the spelling fold, English its contractions
// and the Uzbek letters of names spelled as English does (enNames).
// had: read every 'd as "had" instead of "would" (the second reading the checker tries for an English answer).
function norm(s, lang, had) {
  s = String(s == null ? "" : s).normalize("NFC").replace(APOS, lang === "en" ? "'" : TUTUQ).replace(/[“”„"«»]/g, " ");
  s = s.toLowerCase();
  s = s.replace(/\u0307/g, "").replace(/[.,!?;:()…¿¡]/g, " ").replace(/[-–—/]/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  if (lang === "en") {
    s = s.replace(HAS_BEEN, "$1$2 has been");
    for (const [re, r] of had ? CONTRACTIONS_HAD : CONTRACTIONS) s = s.replace(re, r);
    s = enNames(s).replace(/\s+/g, " ").trim();
  } else s = spellFold(s);
  return s;
}
// the Uzbek letters of a name in an English answer, as English writes them (Şahlo = Shahlo, Uluğbek = Ulug'bek)
const enNames = s => s.replace(/\u0219/g, "ş").replace(/\u01e7/g, "ğ").replace(/\u014f/g, "ö").replace(/([og])'/g, "$1")
  .replace(/ş/g, "sh").replace(/ç/g, "ch").replace(/ö/g, "o").replace(/ğ/g, "g");
// a normalized answer with the question particle typed apart joined to its word (talaba misiz → talabamisiz)
const joinParticle = s => s.replace(/(\S) (mi(?:san|siz(?:lar)?|di\S*)?)(?= |$)/g, "$1$2");
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const TYPO_MIN = 5;   // C.TYPO_MIN of uzbek.js: a typo is forgiven in a word of five letters or more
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
// (end of the normalization that assets/js/uzbek.js repeats; scripts/uzbek/test.mjs compares the two)

// mode: the exercise's diacritics mode (PROJECT.md 6.4). The fold of the marked letters only happens in lenient mode, so
// in strict mode a reject that differs from an accepted answer only by o/ö, s/ş… is meaningful.
function checkAccept(list, lang, where, rejects, mode = "lenient") {
  const all = new Map(); // normalized → entry index
  list.forEach((entry, k) => {
    const w = `${where}.accept[${k}]`;
    if (k === 0 && /[[\]()|]/.test(entry)) err(w, "accept[0] is the canonical answer shown to learners: plain text, no [ ] ( ) |");
    const ex = expand(entry);
    if (ex.error) { err(w, `“${entry}”: ${ex.error}`); return; }
    if (lang === "en" && /(?:^|[\s\[(|])(?:i|you|he|she|it|we|they|that|there|who)['’]d(?=[\s\])|.,!?]|$)/i.test(entry))
      warn(w, `“${entry}”: write 'd out as “had” or “would” (UZ-PROJECT.md 7.3); the checker tries both for a learner's 'd`);
    for (const s of ex.list) {
      if (!s) { err(w, "an expansion is empty"); continue; }
      checkText(s, lang, w, { sentence: k === 0 });
      rawMarkup(s, w);
      const n = norm(s, lang);
      if (all.has(n) && all.get(n) !== k) warn(w, `“${s}” is already accepted by accept[${all.get(n)}]`);
      else if (all.has(n)) warn(w, `“${s}” appears twice in its own expansions`);
      else all.set(n, k);
    }
  });
  const folds = lang === "uz" && mode === "lenient";
  const noApos = n => n.replace(lang === "en" ? /'/g : /\u02bc/g, "");
  const relax = n => (folds ? bare(noApos(n)) : noApos(n));
  const looseSet = new Set([...all.keys()].map(relax));
  (rejects || []).forEach((r, k) => {
    const w = `${where}.reject[${k}]`;
    const n = norm(r.answer, lang);
    if (all.has(n)) err(w, `rejected answer “${r.answer}” is also accepted (accept[${all.get(n)}])`);
    else if (looseSet.has(relax(n))) warn(w, `rejected answer “${r.answer}” differs from an accepted one only by ${lang === "en" ? "apostrophes" : "the tutuq belgisi"}${folds ? " or the marks of ö, ğ, ş, ç" : ""}, which the checker calls almost`);
  });
  return all;
}

// UZ-PROJECT.md 7.3 and 8: "to be" takes its ending in the first and second persons (Men talabaman; Men talaba is a
// mistake to reject). A rough check of a canonical Uzbek answer: a clause that starts with men, sen, biz or siz ends in a
// word with that person's ending (to be, a verb, -mi before or after it, an imperative or optative), or in a word that
// ends a clause without one (ham, bilan…); a pronoun followed by a postposition (Men uçun…) is left alone.
const PERSON_END = {
  men: /(?:man|m|ay|iy)(?:mi)?$/,                     // talabaman, keldim, edim, boray, öqiy
  sen: /(?:san|ng)(?:mi)?$|misan$/,                    // talabasan, kelding, talabamisan
  biz: /(?:miz|k|aylik|ylik)(?:mi)?$/,                 // talabamiz, keldik, boraylik
  siz: /(?:siz|ngiz|ng|ingizlar|inglar)(?:mi)?$|misiz$/, // talabasiz, keldingiz, keling, talabamisiz
};
const PERSON_EX = { men: "talabaman, uydaman", sen: "talabasan, uydasan", biz: "talabamiz, uydamiz", siz: "talabasiz, uydasiz" };
const CLAUSE_END_FREE = new Set(["ham", "bilan", "uçun", "kabi", "haqida", "emas", "bor", "yöq", "kerak", "mumkin", "xolos"]);
const POSTP = new Set(["uçun", "bilan", "kabi", "haqida"]);
function personEnding(s, where) {
  for (const clause of s.split(/[,;:.!?…“”"—–]+/)) {
    const ws = clause.split(/[^\p{L}\u02bc-]+/u).filter(Boolean);
    const p = (ws[0] || "").toLowerCase();
    if (ws.length < 2 || !PERSON_END[p] || POSTP.has(ws[1].toLowerCase())) continue;
    const last = ws[ws.length - 1].toLowerCase().replace(/-.*$/, "");
    if (CLAUSE_END_FREE.has(last) || PERSON_END[p].test(last)) continue;
    warn(where, `“${clause.trim()}”: after ${p}, “to be” takes its ending (${PERSON_EX[p]}); without it the sentence is a mistake to reject (UZ-PROJECT.md 7.3)`);
  }
}

// ─────────────────────────── morphology engine (UZ-PROJECT.md 3, 8) ───────────────────────────
// conjugate: every cell's paradigm form must be accepted, and everything accepted must be a form the engine builds (its
// variants; for ular also the u form, since a plural subject can take a singular verb; words in front of the form are
// allowed, as in "Men uydaman"). morph: the tiles must be the base plus suffixes cut at morpheme boundaries.
// Flashcards: forms.prs, prog, past, cvb and poss3 must be what the engine builds. Slugs and tiles the engine doesn't
// know are listed as not checked. A base with two readings (ot "horse" and "name") is checked with the reading that fits.
// Until UZ-MORPH writes assets/js/uzbek-morph.js, the engine isn't loaded and these checks are only counted.
const MORPH_FILE = path.join(ROOT, "assets/js/uzbek-morph.js");
const MORPH = fs.existsSync(MORPH_FILE) ? createRequire(import.meta.url)(MORPH_FILE) : null;
const MSTAT = { conj: 0, conjChecked: 0, cells: 0, morph: 0, morphChecked: 0, cards: 0, cardForms: 0, formsOnCards: 0, notModelled: [] };
// the slugs of UZ-PROJECT.md 3 for the third-person forms of a card (UZ-MORPH may rename them)
const CARD_SLUGS = { prs: "present-future", prog: "present-continuous", past: "past", poss3: "possessive" };
function engineConjugate(e, w) {
  MSTAT.conj++;
  if (!MORPH) return;
  const info = MORPH.formInfo(e.form);
  if (!info) { MSTAT.notModelled.push(`${e.id} (form “${e.form}”)`); return; }
  // try each reading of the base; keep the one with the fewest disagreements
  let best = null;
  for (const r of MORPH.readings(e.base)) {
    const out = [], cells = [];
    let checked = 0;
    e.cells.forEach((c, i) => {
      const cw = `${w}.cells[${i}]`;
      if (!info.persons.includes(c.p)) { out.push([cw, `“${e.form}” has no ${c.p} form in the morphology engine`]); return; }
      const f = MORPH.form(e.form, e.base, c.p, { sense: r.sense });
      if (!f) { cells.push(`${e.id} (${c.p} of “${e.base}”)`); return; }
      checked++;
      const ok = new Set(f.variants.map(v => norm(v, "uz")));
      if (c.p === "ular") { const o = MORPH.form(e.form, e.base, "u", { sense: r.sense }); if (o) for (const v of o.variants) ok.add(norm(v, "uz")); }
      const fits = x => ok.has(x) || [...ok].some(v => x.endsWith(" " + v));
      const accepted = new Set();
      for (const a of c.accept) for (const x of expand(a).list || []) accepted.add(norm(x, "uz"));
      if (!accepted.has(norm(f.text, "uz"))) out.push([cw, `the morphology engine gives “${f.text}”, which this cell doesn't accept`]);
      for (const x of accepted) if (!fits(x)) out.push([cw, `“${x}” is accepted, but the morphology engine gives ${f.variants.map(v => `“${v}”`).join(" or ")}`]);
    });
    if (!best || out.length < best.out.length) best = { out, cells, checked };
  }
  for (const [cw, msg] of best.out) warn(cw, msg);
  MSTAT.notModelled.push(...best.cells);
  if (best.checked) MSTAT.conjChecked++;
  MSTAT.cells += best.checked;
}
function engineMorph(e, w) {
  MSTAT.morph++;
  if (!MORPH) return;
  const r = MORPH.analyze(e.base, e.parts);
  if (r.reason === "unknown") { MSTAT.notModelled.push(`${e.id} (morph ${e.parts.join("+")})`); return; }
  MSTAT.morphChecked++;
  if (r.reason === "boundaries") warn(`${w}.parts`, `the tiles cut a morpheme: the morphology engine splits “${e.result}” as ${r.seg}`);
  else if (!r.ok) warn(`${w}.parts`, `the morphology engine builds “${r.text}” (${r.seg}) from “${e.base}” with these suffixes, not “${e.result}”`);
}
// the third-person forms a card gives (UZ-PROJECT.md 5.8), as the engine builds them
function engineCard(c, w) {
  if (!c.forms) return;
  MSTAT.cards++;
  MSTAT.formsOnCards += Object.keys(c.forms).length;
  if (!MORPH) return;
  const o = { sense: c.sense || null };
  const third = slug => { const r = MORPH.form(slug, c.uz, "u", o); return r && r.variants; };
  const want = c.pos === "verb"
    ? { prs: () => third(CARD_SLUGS.prs), prog: () => third(CARD_SLUGS.prog), past: () => third(CARD_SLUGS.past), cvb: () => [MORPH.converb(c.uz).text] }
    : { poss3: () => third(CARD_SLUGS.poss3) };
  for (const [k, v] of Object.entries(c.forms)) {
    if (!want[k]) continue;
    let got;
    try { got = want[k](); } catch { got = null; }
    if (!got) { MSTAT.notModelled.push(`${c.id} (forms.${k})`); continue; }
    MSTAT.cardForms++;
    if (!got.map(x => norm(x, "uz")).includes(norm(v, "uz"))) warn(`${w}.forms.${k}`, `“${v}”, but the morphology engine gives ${got.map(x => `“${x}”`).join(" or ")}`);
  }
}

// ─────────────────────────── schema combinators ───────────────────────────
// A spec is a function (value, path, cx) that reports errors through cx.err. cx.file is the file label.
const at = (cx, p) => (p ? `${cx.file} › ${p}` : cx.file);
const kindOf = v => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
const S = {
  str: (o = {}) => (v, p, cx) => {
    if (typeof v !== "string") return cx.err(p, `expected a string, got ${kindOf(v)}`);
    if (!o.empty && !v.length) return cx.err(p, "empty string");
    if (o.enum && !o.enum.includes(v)) return cx.err(p, `“${v}” is not one of: ${o.enum.join(", ")}`);
    if (o.re && !o.re.test(v)) return cx.err(p, `“${v}” does not match ${o.re}`);
    if (o.text && v.length) cx.text.push([o.text, v, p]);
  },
  int: (o = {}) => (v, p, cx) => {
    if (!Number.isInteger(v)) return cx.err(p, `expected an integer, got ${JSON.stringify(v)}`);
    if (o.min !== undefined && v < o.min) cx.err(p, `${v} is below ${o.min}`);
    if (o.max !== undefined && v > o.max) cx.err(p, `${v} is above ${o.max}`);
  },
  num: (o = {}) => (v, p, cx) => {
    if (typeof v !== "number" || !Number.isFinite(v)) return cx.err(p, `expected a number, got ${JSON.stringify(v)}`);
    if (o.min !== undefined && v < o.min) cx.err(p, `${v} is below ${o.min}`);
    if (o.max !== undefined && v > o.max) cx.err(p, `${v} is above ${o.max}`);
  },
  bool: () => (v, p, cx) => { if (typeof v !== "boolean") cx.err(p, `expected true or false, got ${JSON.stringify(v)}`); },
  lit: val => (v, p, cx) => { if (v !== val) cx.err(p, `must be ${JSON.stringify(val)}`); },
  oneOfLit: vals => (v, p, cx) => { if (!vals.includes(v)) cx.err(p, `must be one of ${vals.map(x => JSON.stringify(x)).join(", ")}`); },
  arr: (item, o = {}) => (v, p, cx) => {
    if (!Array.isArray(v)) return cx.err(p, `expected an array, got ${kindOf(v)}`);
    if (o.min !== undefined && v.length < o.min) cx.err(p, `needs at least ${o.min} item(s), has ${v.length}`);
    if (o.max !== undefined && v.length > o.max) cx.err(p, `allows at most ${o.max} item(s), has ${v.length}`);
    v.forEach((x, i) => item(x, `${p}[${i}]`, cx));
    if (o.unique) { const s = new Set(); v.forEach((x, i) => { const k = JSON.stringify(x); if (s.has(k)) cx.err(`${p}[${i}]`, "duplicate item"); s.add(k); }); }
  },
  tuple: items => (v, p, cx) => {
    if (!Array.isArray(v) || v.length !== items.length) return cx.err(p, `expected an array of ${items.length} items`);
    items.forEach((spec, i) => spec(v[i], `${p}[${i}]`, cx));
  },
  obj: shape => (v, p, cx) => {
    if (kindOf(v) !== "object") return cx.err(p, `expected an object, got ${kindOf(v)}`);
    const keys = new Map(Object.entries(shape).map(([k, spec]) => [k.replace(/\?$/, ""), { spec, optional: k.endsWith("?") }]));
    for (const k of Object.keys(v)) if (!keys.has(k)) cx.err(p ? `${p}.${k}` : k, "unknown field");
    for (const [k, { spec, optional }] of keys) {
      if (!(k in v)) { if (!optional) cx.err(p, `missing field “${k}”`); continue; }
      spec(v[k], p ? `${p}.${k}` : k, cx);
    }
  },
  map: (keyRe, val) => (v, p, cx) => {
    if (kindOf(v) !== "object") return cx.err(p, `expected an object, got ${kindOf(v)}`);
    for (const [k, x] of Object.entries(v)) {
      if (!keyRe.test(k)) cx.err(`${p}.${k}`, `key does not match ${keyRe}`);
      val(x, `${p}.${k}`, cx);
    }
  },
  union: (field, shapes) => (v, p, cx) => {
    if (kindOf(v) !== "object") return cx.err(p, `expected an object, got ${kindOf(v)}`);
    const t = v[field];
    if (!(t in shapes)) return cx.err(p, `${field} “${t}” is not one of: ${Object.keys(shapes).join(", ")}`);
    shapes[t](v, p, cx);
  },
  when: (test, a, b) => (v, p, cx) => (test(v) ? a : b)(v, p, cx),
};
const T = {
  uz: S.str({ text: "uz" }), en: S.str({ text: "en" }), rich: S.str({ text: "rich" }), uzRich: S.str({ text: "uzRich" }),
  seg: S.str({ text: "seg" }), plain: S.str({ text: "plain" }), cell: S.str({ empty: true, text: "cell" }),
  // Cyrillic Uzbek (b2-u01 and the converter, UZ-PROJECT.md 5.0): the field type Cyr, never converted
  cyr: S.str({ text: "cyr" }),
  // a unit's Uzbek tagline: Uz, which may hold a Cyrillic word (b2-u01: Ўзбекистон — Özbekiston)
  uzTitle: S.str({ text: "uzTitle" }),
  // an option follows its exercise's optionsLang (checkOption); an accept entry is checked on its expansions (checkAccept)
  option: S.str({ text: "option" }), accept: S.str({ text: "accept" }),
  mono: S.str({ text: "mono" }), // rule lines: aligned with spaces
  // a flashcard file's credit line: how the deck's order was made (UZ-PROJECT.md 7.8)
  credit: S.str({ text: "credit" }),
};
const dia = S.oneOfLit(["strict", "lenient"]);
const person = S.oneOfLit(PERSONS);
const gpId = S.str({ re: RE.gp });
const reject = S.obj({ answer: T.plain, why: T.rich });
const isoTime = S.str({ re: RE.iso });

// The content schemas, with the learner-language key L ("en"; kept as a parameter, as in the sisters, so a French
// edition can follow with "fr").
function schemaSet(L) {
  const TL = T[L];
  const lang = S.oneOfLit(["uz", L]);
  const gloss = S.obj({ uz: T.uz, [L]: TL });

  const BLOCK = S.union("type", {
    p: S.obj({ type: S.lit("p"), text: T.rich }),
    list: S.obj({ type: S.lit("list"), items: S.arr(T.rich, { min: 1 }), "ordered?": S.bool() }),
    rule: S.obj({ type: S.lit("rule"), "label?": TL, lines: S.arr(T.mono, { min: 1 }) }),
    // uz: Uzbek, shown in the chosen spelling; uzfix: Uzbek exactly as written (a 1995 spelling beside a 2027 one); cyr: Cyrillic
    table: S.obj({ type: S.lit("table"), "caption?": T.rich, head: S.arr(T.rich, { min: 1 }), cols: S.arr(S.oneOfLit(["uz", "uzfix", "cyr", "seg", L, "rich"]), { min: 1 }), rows: S.arr(S.arr(T.cell, { min: 1 }), { min: 1 }) }),
    examples: S.obj({ type: S.lit("examples"), items: S.arr(S.obj({ uz: T.uz, "seg?": S.str(), "gloss?": T.plain, [L]: TL, "note?": T.rich }), { min: 1 }) }),
    paradigm: S.obj({ type: S.lit("paradigm"), "title?": T.rich, rows: S.arr(S.obj({ p: person, uz: T.seg, [L + "?"]: TL }), { min: 2, max: 6 }) }),
    dialogue: S.obj({ type: S.lit("dialogue"), lines: S.arr(S.obj({ who: T.uz, uz: T.uz, [L]: TL }), { min: 2 }) }),
    callout: S.obj({ type: S.lit("callout"), kind: S.oneOfLit(["tip", "pitfall", "compare", "culture", "history"]), "title?": TL, text: T.rich }),
    parallel: S.obj({ type: S.lit("parallel"), uz: T.uzRich, [L]: TL }),
    passage: S.obj({ type: S.lit("passage"), uz: T.uzRich, "glossary?": S.arr(gloss, { min: 1 }) }),
    quote: S.obj({ type: S.lit("quote"), uz: T.uz, [L]: TL, source: TL, pd: S.lit(true) }),
    image: S.obj({ type: S.lit("image"), src: S.str({ re: /^\/assets\/img\/\S+\.(?:webp|png|jpe?g|svg)$/ }), alt: TL, "caption?": T.rich, "credit?": TL }),
    see: S.obj({ type: S.lit("see"), refs: S.arr(S.str(), { min: 1 }), "text?": T.rich }),
  });

  const EX_BASE = { id: S.str({ re: RE.exercise }), type: S.oneOfLit(TYPES), "points?": S.arr(gpId, { min: 1, unique: true }), "hint?": T.rich, "explain?": T.rich };
  const mcqQ = S.obj({ q: T.rich, options: S.arr(T.option, { min: 2, max: 6 }), optionsLang: lang, answer: S.int({ min: 0 }), "explain?": T.rich });
  const EXERCISE = S.union("type", {
    mcq: S.obj({ ...EX_BASE, question: T.rich, "context?": S.arr(S.obj({ "who?": T.uz, uz: T.uz, [L + "?"]: TL }), { min: 1 }), options: S.arr(T.option, { min: 2, max: 6 }), optionsLang: lang, answer: S.int({ min: 0 }), "why?": S.map(/^\d+$/, T.rich) }),
    cloze: S.obj({ ...EX_BASE, text: T.plain, [L]: TL, blanks: S.arr(S.when(b => b && typeof b === "object" && "options" in b, S.obj({ options: S.arr(T.plain, { min: 2, max: 6 }), answer: S.int({ min: 0 }) }), S.obj({ accept: S.arr(T.accept, { min: 1 }), "reject?": S.arr(reject, { min: 1 }) })), { min: 1, max: 4 }), "diacritics?": dia }),
    translate: S.obj({ ...EX_BASE, from: lang, prompt: T.plain, accept: S.arr(T.accept, { min: 1 }), "reject?": S.arr(reject, { min: 1 }), "diacritics?": dia }),
    wordbank: S.obj({ ...EX_BASE, from: lang, prompt: T.plain, text: T.plain, answer: S.arr(T.plain, { min: 1 }), distractors: S.arr(T.plain, { max: 6 }), "accept?": S.arr(T.accept, { min: 1 }) }),
    match: S.obj({ ...EX_BASE, pairs: S.arr(S.tuple([T.uz, TL]), { min: 4, max: 6 }) }),
    listen: (v, p, cx) => cx.err(p, "listen exercises are not allowed: the Uzbek course has no audio (UZ-PROJECT.md 2, 5.0)"),
    conjugate: S.obj({ ...EX_BASE, base: T.uz, form: S.str({ re: RE.slug }), label: T.rich, cells: S.arr(S.obj({ p: person, accept: S.arr(T.accept, { min: 1 }) }), { min: 2, max: 6 }), "diacritics?": dia }),
    morph: S.obj({ ...EX_BASE, base: T.uz, gloss: TL, parts: S.arr(T.plain, { min: 2 }), distractors: S.arr(T.plain, { min: 2, max: 6 }), result: T.uz }),
    reading: S.obj({ ...EX_BASE, "title?": T.uz, passage: T.uzRich, "glossary?": S.arr(gloss, { min: 1 }), "translation?": TL, questions: S.arr(mcqQ, { min: 1, max: 5 }) }),
    open: S.obj({ ...EX_BASE, task: T.rich, "source?": T.plain, "sourceLang?": lang, models: S.arr(T.plain, { min: 1, max: 3 }), modelsLang: lang, checklist: S.arr(T.rich, { min: 2, max: 6 }) }),
  });

  return {
    level: S.obj({ id: S.str({ re: RE.level }), cefr: S.oneOfLit(Object.values(CEFR)), title: TL, summary: T.rich, canDo: S.arr(TL, { min: 3, max: 6 }), units: S.arr(S.str({ re: RE.unit }), { min: 1, unique: true }) }),
    unit: S.obj({ id: S.str({ re: RE.unit }), level: S.oneOfLit(LEVELS), order: S.int({ min: 1 }), title: TL, titleUz: T.uzTitle, summary: T.rich, canDo: S.arr(TL, { min: 2, max: 5 }), grammarPoints: S.arr(gpId, { min: 1, unique: true }), vocabThemes: S.arr(TL, { min: 1, max: 6 }), lessons: S.arr(S.str({ re: RE.lesson }), { min: 3, max: 6, unique: true }), grammar: S.str({ re: RE.grammar }), culture: S.str({ re: RE.culture }) }),
    lesson: S.obj({ id: S.str({ re: RE.lesson }), unit: S.str({ re: RE.unit }), order: S.int({ min: 1 }), title: TL, goal: TL, points: S.arr(gpId, { min: 1, unique: true }), "intro?": S.obj({ text: T.rich, "see?": gpId }), vocab: S.arr(S.obj({ uz: T.uz, [L]: TL, "pos?": S.oneOfLit(POS), "card?": S.str({ re: RE.card }) }), { max: 12 }), exercises: S.arr(EXERCISE, { min: 1 }) }),
    exercise: EXERCISE,
    block: BLOCK,
    grammar: S.obj({ id: S.str({ re: RE.grammar }), unit: S.str({ re: RE.unit }), title: TL, "seoTitle?": S.str({ text: L, re: /^(?=.*\bUzbek\b).{10,48}$/u }), intro: T.rich, sections: S.arr(S.obj({ point: gpId, title: TL, blocks: S.arr(BLOCK, { min: 1 }) }), { min: 1 }), summary: S.arr(T.rich, { min: 3, max: 8 }) }),
    culture: S.obj({ id: S.str({ re: RE.culture }), unit: S.str({ re: RE.unit }), title: TL, kicker: TL, format: S.oneOfLit([L, "parallel", "uz"]), minutes: S.int({ min: 2, max: 10 }), blocks: S.arr(BLOCK, { min: 1 }), vocab: S.arr(gloss, { min: 4, max: 15 }), "questions?": S.arr(mcqQ, { max: 3 }), sources: S.arr(S.obj({ title: TL, "publisher?": TL, "url?": S.str({ re: /^https?:\/\/\S+$/ }), "note?": TL }), { min: 1 }) }),
    flashcards: S.obj({
      deck: S.lit("core-1600"), range: S.tuple([S.int({ min: 1, max: 1600 }), S.int({ min: 1, max: 1600 })]), source: T.credit,
      cards: S.arr(S.obj({
        id: S.str({ re: RE.card }), rank: S.int({ min: 1, max: 1600 }), uz: T.uz, pos: S.oneOfLit(POS), "sense?": S.int({ min: 1, max: 9 }),
        [L]: S.arr(TL, { min: 1, max: 4 }), ex: S.obj({ uz: T.uz, [L]: TL }),
        "forms?": S.obj({ "prs?": T.uz, "prog?": T.uz, "past?": T.uz, "cvb?": T.uz, "poss3?": T.uz }),
        "note?": T.rich, "tags?": S.arr(S.str({ re: RE.slug }), { min: 1, unique: true }), "level?": S.oneOfLit(LEVELS), "unit?": S.str({ re: RE.unit }),
      }), { min: 1 }),
    }),
  };
}
const SCHEMA = schemaSet("en");
const COURSE_PROGRESS = S.obj({
  schema: S.lit(1), updated: isoTime,
  lessons: S.map(RE.lesson, S.obj({ first: S.str({ re: RE.day }), last: isoTime, runs: S.int({ min: 1 }), best: S.num({ min: 0, max: 1 }), xp: S.int({ min: 0 }), "via?": S.lit("test") })),
  units: S.map(RE.unit, S.obj({ "reviewed?": isoTime, "reviewBest?": S.num({ min: 0, max: 1 }), "tested?": isoTime, "guide?": isoTime, "culture?": isoTime })),
  mistakes: S.map(RE.exercise, S.obj({ n: S.int({ min: 0 }), ok: S.int({ min: 0 }), last: isoTime })),
  xp: S.obj({ total: S.int({ min: 0 }), days: S.map(RE.day, S.int({ min: 0 })) }),
  streak: S.obj({ current: S.int({ min: 0 }), best: S.int({ min: 0 }), last: (v, p, cx) => (v === null ? undefined : S.str({ re: RE.day })(v, p, cx)) }),
});
const CARD_STATE = S.obj({ s: S.oneOfLit(["learning", "review", "relearning", "suspended"]), due: S.int({ min: 0 }), ivl: S.num({ min: 0, max: 36500 }), ease: S.num({ min: 1.3, max: 10 }), step: S.int({ min: 0 }), reps: S.int({ min: 0 }), lapses: S.int({ min: 0 }), last: S.int({ min: 0 }), "leech?": S.lit(true), "was?": S.oneOfLit(["learning", "review", "relearning"]) });
const CARDS_PROGRESS = S.obj({ schema: S.lit(1), updated: isoTime, cards: S.map(/^fc-\d{4}:(?:uz-en|en-uz)$/, CARD_STATE), days: S.map(RE.day, S.obj({ new: S.int({ min: 0 }), reviews: S.int({ min: 0 }), again: S.int({ min: 0 }), "lapses?": S.int({ min: 0 }), "mature?": S.int({ min: 0 }), "matureLapses?": S.int({ min: 0 }), "xp?": S.int({ min: 0 }) })) });
// UZ-PROJECT.md 5.9: the Turkish settings without speech. The spelling setting isn't part of the progress (uzb:v1:spelling).
const SETTINGS = S.obj({ schema: S.lit(1), dailyGoal: S.oneOfLit([10, 20, 30, 50]), newPerDay: S.int({ min: 0, max: 100 }), reviewsPerDay: S.int({ min: 10, max: 9999 }), directions: S.arr(S.oneOfLit(["uz-en", "en-uz"]), { min: 1, max: 2, unique: true }), dayStartHour: S.int({ min: 0, max: 23 }), keyboardBar: S.bool(), unlockAll: S.bool(), onlyTaughtWords: S.bool() });
SCHEMA.progress = S.obj({ app: S.lit("daily-uzbek"), schema: S.lit(1), exported: isoTime, course: COURSE_PROGRESS, cards: CARDS_PROGRESS, settings: SETTINGS });

// Runs a schema, then the text checks it collected. Returns true when the structure is valid.
function validate(kind, value, file, cx0 = {}) {
  let ok = true;
  const cx = { file, examples: !!cx0.examples, lang: cx0.lang || "en", text: [], err: (p, m) => { ok = false; err(at(cx, p), m); } };
  (cx0.schema || SCHEMA)[kind](value, "", cx);
  for (const [k, s, p] of cx.text) {
    const w = at(cx, p);
    if (k === "plain") { hygiene(s, w); rawMarkup(s, w); }
    else if (k === "cell" || k === "option" || k === "accept") hygiene(s, w);
    else if (k === "mono") hygiene(s, w, { spaces: true });
    else if (k === "uz") { hygiene(s, w); checkUz(s, w); rawMarkup(s, w); }
    else if (k === "uzTitle") { hygiene(s, w); checkUz(s, w, { cyr: true }); rawMarkup(s, w); }
    else if (k === "cyr") { hygiene(s, w); checkCyr(s, w); rawMarkup(s, w); }
    else if (k === "en") { hygiene(s, w); checkEnText(s, w); rawMarkup(s, w); }
    else if (k === "credit") { hygiene(s, w); sentenceCase(s, w); bareId(s, w); }
    else if (k === "rich") { hygiene(s, w); checkRich(s, w, cx); }
    else if (k === "uzRich") { hygiene(s, w, { multiline: true }); checkUzRich(s, w, cx); }
    else if (k === "seg") { hygiene(s, w); checkSeg(s, w); }
  }
  return ok;
}

// ─────────────────────────── registry: uzbek/UZ-CURRICULUM.md ───────────────────────────
const REG = { levels: new Map(), units: new Map(), points: new Map(), order: [], batches: new Map() };
function parseCurriculum() {
  const label = rel(CURRICULUM);
  if (!fs.existsSync(CURRICULUM)) { err(label, "missing"); return; }
  const lines = fs.readFileSync(CURRICULUM, "utf8").split("\n");
  let level = null, unit = null, inGrammar = false;
  const finishUnit = () => {
    if (!unit) return;
    const w = `${label}:${unit.line}`;
    if (!unit.points.length) err(w, `${unit.id} has no grammar points`);
    if (!unit.interlude) err(w, `${unit.id} has no “- Interlude: **Title** — …” line`);
    if (!unit.batch) err(w, `${unit.id} has no “- Batch: …” line`);
  };
  lines.forEach((line, i) => {
    const ln = i + 1, w = `${label}:${ln}`;
    let m;
    if (/^## /.test(line)) {
      finishUnit(); unit = null; inGrammar = false;
      m = line.match(/^## (A1|A2|B1|B2|C1|C2) · (.+)$/);
      if (m) {
        const id = m[1].toLowerCase();
        if (!LEVELS.includes(id)) { err(w, `level ${m[1]}: this validator knows ${LEVELS.map(x => CEFR[x]).join(", ")}; add it to LEVELS, CEFR and LV`); level = null; return; }
        if (REG.levels.has(id)) err(w, `level ${m[1]} is defined twice`);
        level = { id, cefr: m[1], title: m[2].trim(), units: [], line: ln };
        REG.levels.set(id, level);
      } else level = null;
      return;
    }
    if (/^#### /.test(line)) {
      finishUnit(); inGrammar = false;
      m = line.match(/^#### ((?:a1|a2|b1|b2|c1|c2)-u(\d{2})) · (.+?)(?: · (.+))?$/);
      if (!m) { err(w, "unit heading must read “#### a1-u01 · English title · Uzbek tagline”"); unit = null; return; }
      if (!level) { err(w, `${m[1]} is not under a level heading`); unit = null; return; }
      if (levelOf(m[1]) !== level.id) err(w, `${m[1]} sits under level ${level.cefr}`);
      if (REG.units.has(m[1])) err(w, `unit ${m[1]} is defined twice`);
      const order = Number(m[2]);
      if (order !== level.units.length + 1) err(w, `${m[1]} should be number ${pad2(level.units.length + 1)} in ${level.cefr}`);
      unit = { id: m[1], level: level.id, order, title: m[3].trim(), titleUz: (m[4] || "").trim(), points: [], labels: [], interlude: null, interludeLine: "", batch: null, line: ln };
      if (!unit.titleUz) err(w, `${m[1]} has no Uzbek tagline`);
      else checkUz(unit.titleUz, w, { cyr: true });
      REG.units.set(unit.id, unit); REG.order.push(unit.id); level.units.push(unit.id);
      return;
    }
    if (!unit) return;
    if (/^- Grammar:\s*$/.test(line)) { inGrammar = true; return; }
    if (/^ {2}- /.test(line) && inGrammar) {
      m = line.match(/^ {2}- `(gp-[a-z0-9]+(?:-[a-z0-9]+)*)` — (.+)$/);
      if (!m) { err(w, "grammar point line must read “  - `gp-id` — description”"); return; }
      if (REG.points.has(m[1])) err(w, `grammar point ${m[1]} is already defined in ${REG.points.get(m[1]).unit}`);
      else REG.points.set(m[1], { id: m[1], unit: unit.id, description: m[2].trim(), index: REG.points.size });
      unit.points.push(m[1]);
      return;
    }
    if (/^- /.test(line)) inGrammar = false;
    if ((m = line.match(/^- Interlude: \*\*(.+?)\*\*(?: — (.+))?$/))) { unit.interlude = m[1].trim(); unit.interludeLine = (m[2] || "").trim(); return; }
    if ((m = line.match(/^- Batch: (\S+)$/))) { unit.batch = m[1]; return; }
    if (/^- Interlude:|^- Batch:/.test(line)) err(w, "malformed Interlude or Batch line");
  });
  finishUnit();
  // batch table rows
  lines.forEach((line, i) => {
    const w = `${label}:${i + 1}`;
    let m = line.match(/^\| ([ABC][12]-\d) \| ([^|]+) \|/);
    if (m) {
      const units = m[2].split(",").map(s => s.trim()).filter(Boolean);
      if (REG.batches.has(m[1])) err(w, `batch ${m[1]} is listed twice`);
      REG.batches.set(m[1], { id: m[1], units, line: i + 1 });
      for (const u of units) if (!REG.units.has(u)) err(w, `batch ${m[1]} lists unknown unit ${u}`);
      return;
    }
    m = line.match(/^\| (FC-\d) \| (\d+)[–-](\d+) \|/);
    if (m) REG.batches.set(m[1], { id: m[1], range: [Number(m[2]), Number(m[3])], line: i + 1 });
  });
  for (const u of REG.units.values()) {
    if (!u.batch) continue;
    const b = REG.batches.get(u.batch);
    if (!b) err(`${label}:${u.line}`, `${u.id} is in batch ${u.batch}, which is not in the batch table`);
    else if (!b.units || !b.units.includes(u.id)) err(`${label}:${b.line}`, `batch ${u.batch} does not list ${u.id}`);
  }
  for (const b of REG.batches.values()) if (b.units) for (const id of b.units) {
    const u = REG.units.get(id);
    if (u && u.batch !== b.id) err(`${label}:${b.line}`, `batch ${b.id} lists ${id}, whose Batch line says ${u.batch}`);
  }
  for (const id of LEVELS) if (!REG.levels.has(id)) err(label, `level ${CEFR[id]} is missing`);
}
const unitIndex = id => REG.order.indexOf(id);

// ─────────────────────────── content ───────────────────────────
const C = { levels: new Map(), units: new Map(), lessons: new Map(), grammar: new Map(), culture: new Map(), cardFiles: new Map(), cards: new Map(), files: [] };
const deferred = [];
const DIRS = { levels: "level", units: "unit", lessons: "lesson", grammar: "grammar", culture: "culture", flashcards: "flashcards" };

function loadContent() {
  if (!fs.existsSync(DATA)) return;
  for (const name of fs.readdirSync(DATA).sort()) {
    if (name.startsWith(".")) continue;
    const full = path.join(DATA, name);
    if (fs.statSync(full).isDirectory()) {
      if (name === "i18n") continue;   // the pages' interface strings (UZ-PROJECT.md 2), read by uzbek.js; tested by test.mjs
      if (!(name in DIRS)) { err(rel(full), "unexpected folder"); continue; }
      for (const f of fs.readdirSync(full).sort()) {
        if (f.startsWith(".")) continue;
        const fp = path.join(full, f);
        if (!f.endsWith(".json") || fs.statSync(fp).isDirectory()) { err(rel(fp), "unexpected file"); continue; }
        loadFile(DIRS[name], fp);
      }
    } else if (name !== "index.json") err(rel(full), "unexpected file");
  }
}

function loadFile(kind, fp) {
  const label = rel(fp);
  const raw = fs.readFileSync(fp, "utf8");
  C.files.push([label, raw]);
  if (raw.charCodeAt(0) === 0xfeff) err(label, "starts with a byte-order mark");
  let v;
  try { v = JSON.parse(raw); } catch (e) { err(label, `invalid JSON: ${e.message}`); return; }
  const base = path.basename(fp, ".json");
  const ok = validate(kind, v, label);
  const id = v && v.id;
  const expect = { level: base, unit: base, lesson: base, grammar: `${base}-grammar`, culture: `${base}-culture` }[kind];
  if (kind !== "flashcards" && id !== expect) { err(label, `id “${id}” should be “${expect}” to match the file name`); return; }
  const rec = { v, file: label, ok };
  if (kind === "level") C.levels.set(id, rec);
  else if (kind === "unit") C.units.set(id, rec);
  else if (kind === "lesson") C.lessons.set(id, rec);
  else if (kind === "grammar") C.grammar.set(unitOf(id), rec);
  else if (kind === "culture") C.culture.set(unitOf(id), rec);
  else if (kind === "flashcards") {
    const m = base.match(/^uz-fc-(\d{4})-(\d{4})$/);
    if (!m) { err(label, "flashcard files are named uz-fc-NNNN-NNNN.json after their rank range"); return; }
    rec.range = [Number(m[1]), Number(m[2])];
    C.cardFiles.set(label, rec);
  }
}

// ─────────────────────────── semantic checks ───────────────────────────
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// lesson and unit sizes (PROJECT.md 7.5): A1 to B2 all have four lessons per unit and 10–14 exercises per lesson
const sizeTargets = () => ({ lessons: 4, exMin: 8, exMax: 16, types: 4 });

function checkLevel(rec) {
  const { v, file } = rec, r = REG.levels.get(v.id);
  if (!r) return;
  if (v.cefr !== r.cefr) err(file, `cefr should be ${r.cefr}`);
  if (v.title !== r.title) err(file, `title “${v.title}” differs from UZ-CURRICULUM.md “${r.title}”`);
  if (!same(v.units, r.units)) err(file, `units differ from UZ-CURRICULUM.md (${r.units.join(", ")})`);
}

function checkUnit(rec, cx) {
  const { v, file } = rec, r = REG.units.get(v.id);
  if (!r) { err(file, `${v.id} is not in UZ-CURRICULUM.md`); return; }
  if (v.level !== r.level) err(file, `level should be ${r.level}`);
  if (v.order !== r.order) err(file, `order should be ${r.order}`);
  if (v.title !== r.title) err(file, `title “${v.title}” differs from UZ-CURRICULUM.md “${r.title}”`);
  if (v.titleUz !== r.titleUz) err(file, `titleUz “${v.titleUz}” differs from UZ-CURRICULUM.md “${r.titleUz}”`);
  if (!same(v.grammarPoints, r.points)) err(file, `grammarPoints differ from UZ-CURRICULUM.md: ${r.points.join(", ")}`);
  if (v.grammar !== `${v.id}-grammar`) err(file, `grammar should be ${v.id}-grammar`);
  if (v.culture !== `${v.id}-culture`) err(file, `culture should be ${v.id}-culture`);
  v.lessons.forEach((l, i) => { if (l !== `${v.id}-l${pad2(i + 1)}`) err(`${file} › lessons[${i}]`, `should be ${v.id}-l${pad2(i + 1)}`); });
  const tg = sizeTargets(v.level);
  if (v.lessons.length !== tg.lessons) warn(file, `${v.lessons.length} lessons; units at ${CEFR[v.level]} have ${tg.lessons}`);
  if (cx.examples) return;
  for (const l of v.lessons) if (!C.lessons.has(l)) err(file, `lesson ${l} is missing (lessons/${l}.json)`);
  if (!C.grammar.has(v.id)) err(file, `grammar guide is missing (grammar/${v.id}.json)`);
  if (!C.culture.has(v.id)) err(file, `interlude is missing (culture/${v.id}.json)`);
  // unit-level exercise mix
  const lessons = v.lessons.map(l => C.lessons.get(l)).filter(x => x && x.ok).map(x => x.v);
  if (lessons.length === v.lessons.length) {
    const all = lessons.flatMap(l => l.exercises);
    const lvi = LEVELS.indexOf(v.level);
    if (lvi <= 1 && lessons[0] && !lessons[0].exercises.some(e => e.type === "match")) warn(file, "the first lesson of an A1–A2 unit should have a match exercise for its new words");
    if (lvi >= 2 && !all.some(e => e.type === "reading")) warn(file, "units from B1 on need at least one reading exercise");
    if (lvi >= 3 && !all.some(e => e.type === "open")) warn(file, "B2 units need at least one open exercise (UZ-PROJECT.md 7.5)");
  }
}

function checkPointsUsable(points, unitId, where) {
  const ui = unitIndex(unitId);
  for (const gp of points || []) {
    const r = REG.points.get(gp);
    if (!r) { err(where, `unknown grammar point ${gp}`); continue; }
    if (ui >= 0 && unitIndex(r.unit) > ui) err(where, `${gp} is introduced later, in ${r.unit}`);
  }
}

function checkLesson(rec, cx) {
  const { v, file } = rec;
  const unitId = v.unit;
  if (!REG.units.has(unitId)) { err(file, `unit ${unitId} is not in UZ-CURRICULUM.md`); return; }
  if (unitOf(v.id) !== unitId) err(file, `id ${v.id} does not belong to unit ${unitId}`);
  if (v.order !== Number(v.id.slice(-2))) err(file, `order should be ${Number(v.id.slice(-2))}, the number in its id`);
  checkPointsUsable(v.points, unitId, `${file} › points`);
  if (v.intro && v.intro.see) checkPointsUsable([v.intro.see], unitId, `${file} › intro.see`);
  if (!cx.examples) {
    const u = C.units.get(unitId);
    if (!u) err(file, `unit file units/${unitId}.json is missing or does not list this lesson`);
    else if (u.ok && !u.v.lessons.includes(v.id)) err(file, `units/${unitId}.json does not list this lesson`);
    // a vocab link points at a card the lessons have taught by this unit (UZ-PROJECT.md 7.8; Daily Turkmen's QA-TK-1)
    v.vocab.forEach((w, i) => { if (w.card) deferred.push(() => {
      const k = C.cards.get(w.card), at = `${file} › vocab[${i}].card`;
      if (!k) { err(at, `unknown flashcard ${w.card}`); return; }
      if (!k.c.unit) warn(at, `${w.card} (${k.c.uz}) has no unit; a card linked from a lesson gets the first unit that teaches it (7.8)`);
      else if (unitIndex(k.c.unit) > unitIndex(unitId)) warn(at, `${w.card} (${k.c.uz}) has unit ${k.c.unit}, later than this lesson's ${unitId}; its unit is the first that teaches it (7.8)`);
    }); });
  }
  let last = 0;
  const ids = new Set();
  v.exercises.forEach((e, i) => {
    const w = `${file} › exercises[${i}]`;
    if (!e.id.startsWith(v.id + "-e")) err(w, `id ${e.id} should start with ${v.id}-e`);
    const n = Number(e.id.slice(-2));
    if (ids.has(e.id)) err(w, `duplicate exercise id ${e.id}`);
    else if (n <= last) err(w, `exercise numbers must increase (${e.id} after e${pad2(last)})`);
    ids.add(e.id); last = Math.max(last, n);
    checkExercise(e, w, unitId, cx);
  });
  // lesson mix (warnings); the lesson in UZ-PROJECT.md 5.1 is an excerpt, so not for examples
  if (cx.examples) return;
  const tg = sizeTargets(levelOf(unitId)), ex = v.exercises, lvi = LEVELS.indexOf(levelOf(unitId));
  if (ex.length < tg.exMin || ex.length > tg.exMax) warn(file, `${ex.length} exercises; aim for 10–14`);
  const types = new Set(ex.map(e => e.type));
  if (types.size < tg.types) warn(file, `${types.size} exercise types; use at least ${tg.types}`);
  const dirs = new Set(ex.filter(e => e.type === "translate" || e.type === "wordbank").map(e => e.from));
  if (lvi <= 2 && dirs.size < 2) warn(file, "A1–B1 lessons need translation in both directions (translate or wordbank, from uz and from en)");
  if (lvi >= 3 && !types.has("reading")) warn(file, "B2 lessons need a reading exercise (UZ-PROJECT.md 7.5)");
}

function checkExercise(e, w, unitId, cx) {
  checkPointsUsable(e.points, unitId, `${w}.points`);
  if (["mcq", "cloze", "conjugate", "morph"].includes(e.type) && !e.explain) err(w, `${e.type} exercises need an explain`);
  if (e.type === "open" && LEVELS.indexOf(levelOf(unitId)) < 3) err(w, "open exercises start at B2 (UZ-PROJECT.md 5.0)");
  switch (e.type) {
    case "mcq": {
      if (e.answer >= e.options.length) err(`${w}.answer`, "points past the last option");
      e.options.forEach((o, i) => checkOption(o, e.optionsLang, `${w}.options[${i}]`, cx, { wrong: i !== e.answer }));
      dupes(e.options.map(o => norm(o, e.optionsLang)), `${w}.options`);
      for (const k of Object.keys(e.why || {})) {
        if (Number(k) >= e.options.length) err(`${w}.why.${k}`, "no such option");
        if (Number(k) === e.answer) err(`${w}.why.${k}`, "why is for wrong options; use explain for the right one");
      }
      break;
    }
    case "cloze": {
      if (/_{4,}/.test(e.text)) err(`${w}.text`, "blanks are exactly three underscores ___");
      const n = e.text.split("___").length - 1;
      if (n !== e.blanks.length) err(`${w}.text`, `${n} blank(s) in the text but ${e.blanks.length} in blanks`);
      let filled = e.text;
      e.blanks.forEach((b, i) => {
        const bw = `${w}.blanks[${i}]`;
        if ("options" in b) {
          if (b.answer >= b.options.length) err(`${bw}.answer`, "points past the last option");
          b.options.forEach((o, j) => checkUz(o, `${bw}.options[${j}]`, { sentence: false, wrong: j !== b.answer }));
          dupes(b.options.map(o => norm(o, "uz")), `${bw}.options`);
          filled = filled.replace("___", b.options[b.answer] ?? "");
        } else {
          checkAccept(b.accept, "uz", bw, b.reject, e.diacritics || "strict");
          filled = filled.replace("___", b.accept[0] ?? "");
        }
      });
      if (n === e.blanks.length) checkUz(filled, `${w}.text (with answers filled in)`);
      break;
    }
    case "translate": {
      const to = e.from === "uz" ? "en" : "uz";
      checkText(e.prompt, e.from, `${w}.prompt`);
      checkAccept(e.accept, to, w, e.reject, e.diacritics || "lenient");
      if (to === "uz") personEnding(e.accept[0], `${w}.accept[0]`);
      if (norm(e.prompt, e.from) === norm(e.accept[0], to)) warn(`${w}.prompt`, "prompt and answer are identical");
      break;
    }
    case "wordbank": {
      const to = e.from === "uz" ? "en" : "uz";
      checkText(e.prompt, e.from, `${w}.prompt`);
      checkText(e.text, to, `${w}.text`);
      [...e.answer, ...e.distractors].forEach((t, i) => {
        if (/\s/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains a space; tiles are single words`);
        if (/[.,!?;:…"“”]/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains punctuation`);
        checkText(t, to, `${w}.tiles`, { sentence: false, wrong: i >= e.answer.length });
      });
      if (norm(e.text, to) !== norm(e.answer.join(" "), to)) err(`${w}.answer`, `tiles “${e.answer.join(" ")}” do not spell the text “${e.text}”`);
      const answerTiles = new Set(e.answer.map(t => norm(t, to)));
      for (const d of e.distractors) if (answerTiles.has(norm(d, to))) err(`${w}.distractors`, `distractor “${d}” is also an answer tile`);
      const pool = [...e.answer, ...e.distractors].map(t => norm(t, to));
      (e.accept || []).forEach((a, i) => {
        const left = [...pool];
        for (const tok of norm(a, to).split(" ")) {
          const j = left.indexOf(tok);
          if (j < 0) { err(`${w}.accept[${i}]`, `“${a}” uses “${tok}”, which is not a tile`); break; }
          left.splice(j, 1);
        }
        if (norm(a, to) === norm(e.text, to)) warn(`${w}.accept[${i}]`, "same as text");
        if (/[.!?…]$/.test(e.text) && !/[.!?…]["”»)]?$/.test(a)) warn(`${w}.accept[${i}]`, `“${a}” should end with punctuation, like text`);
      });
      break;
    }
    case "match": {
      dupes(e.pairs.map(p => norm(p[0], "uz")), `${w}.pairs (Uzbek side)`);
      dupes(e.pairs.map(p => norm(p[1], "en")), `${w}.pairs (English side)`);
      break;
    }
    case "conjugate": {
      let prev = -1;
      e.cells.forEach((c, i) => {
        const k = PERSONS.indexOf(c.p);
        if (k <= prev) err(`${w}.cells[${i}]`, "persons must be unique and in the order men, sen, u, biz, siz, ular");
        prev = Math.max(prev, k);
        checkAccept(c.accept, "uz", `${w}.cells[${i}]`);
      });
      engineConjugate(e, w);
      break;
    }
    case "morph": {
      if (e.parts.join("") !== e.result) err(`${w}.parts`, `parts join to “${e.parts.join("")}”, not “${e.result}”`);
      e.parts.forEach((t, i) => checkUz(t, `${w}.parts[${i}]`, { sentence: false }));
      e.distractors.forEach((t, i) => {
        checkUz(t, `${w}.distractors[${i}]`, { sentence: false });
        if (e.parts.includes(t)) err(`${w}.distractors[${i}]`, `“${t}” is also a correct part`);
      });
      dupes(e.distractors, `${w}.distractors`);
      if (e.parts.join("") === e.result) engineMorph(e, w);
      break;
    }
    case "reading": {
      e.questions.forEach((q, i) => {
        if (q.answer >= q.options.length) err(`${w}.questions[${i}].answer`, "points past the last option");
        q.options.forEach((o, j) => checkOption(o, q.optionsLang, `${w}.questions[${i}].options[${j}]`, cx));
        dupes(q.options.map(o => norm(o, q.optionsLang)), `${w}.questions[${i}].options`);
      });
      break;
    }
    case "open": {
      if (("source" in e) !== ("sourceLang" in e)) err(w, "source and sourceLang go together");
      if (e.source) checkText(e.source, e.sourceLang, `${w}.source`);
      e.models.forEach((m, i) => checkText(m, e.modelsLang, `${w}.models[${i}]`));
      break;
    }
  }
}

function dupes(list, where) {
  const s = new Set();
  for (const x of list) { if (s.has(x)) err(where, `“${x}” appears twice`); s.add(x); }
}

// text of blocks, for word counts and per-block checks
const stripMarkup = s => s.replace(/`[^`]*`/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*+/g, "").replace(/\|/g, "");
const words = s => (stripMarkup(s).match(/[\p{L}\d][\p{L}\d'’\u02bc-]*/gu) || []).length;
function blockWords(b) {
  switch (b.type) {
    case "p": case "callout": return { en: words(b.text) };
    case "list": return { en: b.items.reduce((n, x) => n + words(x), 0) };
    case "parallel": return { uz: words(b.uz), en: words(b.en) };
    case "passage": return { uz: words(b.uz) };
    case "quote": return { uz: words(b.uz), en: words(b.en) };
    case "examples": return { uz: b.items.reduce((n, x) => n + words(x.uz), 0), en: b.items.reduce((n, x) => n + words(x.en) + words(x.note || ""), 0) };
    case "dialogue": return { uz: b.lines.reduce((n, x) => n + words(x.uz), 0), en: b.lines.reduce((n, x) => n + words(x.en), 0) };
    case "table": return { en: b.rows.flat().reduce((n, x) => n + words(x), 0) };
    case "paradigm": return { uz: b.rows.length * 2 };
    default: return {};
  }
}

function checkBlocks(blocks, where, cx) {
  blocks.forEach((b, i) => {
    const w = `${where}[${i}]`;
    if (b.type === "table") {
      if (b.cols.length !== b.head.length) err(`${w}.cols`, `${b.cols.length} column types for ${b.head.length} headings`);
      b.rows.forEach((row, r) => {
        if (row.length !== b.head.length) { err(`${w}.rows[${r}]`, `${row.length} cells for ${b.head.length} headings`); return; }
        row.forEach((cell, c) => {
          if (!cell) return;
          const cw = `${w}.rows[${r}][${c}]`;
          const t = b.cols[c];
          if (t === "uz") { checkUz(cell, cw, { sentence: false }); rawMarkup(cell, cw); }
          else if (t === "uzfix") { checkCitation(cell, cw); rawMarkup(cell, cw); }
          else if (t === "cyr") { checkCyr(cell, cw); rawMarkup(cell, cw); }
          else if (t === "en") rawMarkup(cell, cw);
          else if (t === "seg") checkSeg(cell, cw);
          else if (t === "rich") checkRich(cell, cw, cx);
        });
      });
    }
    if (b.type === "examples") b.items.forEach((x, k) => { if (x.seg !== undefined) { hygiene(x.seg, `${w}.items[${k}].seg`); checkSeg(x.seg, `${w}.items[${k}].seg`, x.uz); } });
    if (b.type === "see") b.refs.forEach((r, k) => checkRef(r, `${w}.refs[${k}]`, cx));
    if (b.type === "image" && !fs.existsSync(path.join(ROOT, b.src))) err(`${w}.src`, `${b.src} does not exist`);
    if (b.type === "quote" && !b.source.trim()) err(`${w}.source`, "quotes need a source");
  });
}

function checkGrammar(rec, cx) {
  const { v, file } = rec, unitId = v.unit, r = REG.units.get(unitId);
  if (!r) { err(file, `unit ${unitId} is not in UZ-CURRICULUM.md`); return; }
  if (v.id !== `${unitId}-grammar`) err(file, `id should be ${unitId}-grammar`);
  if (v.title !== r.title) err(file, `title “${v.title}” should be the unit title “${r.title}”`);
  let prev = -1;
  const seen = new Set();
  v.sections.forEach((s, i) => {
    const w = `${file} › sections[${i}]`;
    const k = r.points.indexOf(s.point);
    if (k < 0) { err(`${w}.point`, `${s.point} is not a grammar point of ${unitId} (${r.points.join(", ")})`); return; }
    if (seen.has(s.point)) err(`${w}.point`, `${s.point} has two sections`);
    else if (k < prev) err(`${w}.point`, "sections must follow the UZ-CURRICULUM.md order of grammar points");
    seen.add(s.point); prev = Math.max(prev, k);
    checkBlocks(s.blocks, `${w}.blocks`, cx);
    if (!s.blocks.some(b => ["examples", "paradigm", "table", "dialogue"].includes(b.type))) warn(w, "section has no examples, paradigm or table");
  });
  if (!cx.examples) {
    const missing = r.points.filter(p => !seen.has(p));
    if (missing.length) err(file, `no section for ${missing.join(", ")}`);
    if (!C.units.has(unitId)) err(file, `unit file units/${unitId}.json is missing`);
    const n = [v.intro, ...v.summary].reduce((a, x) => a + words(x), 0) + v.sections.flatMap(s => s.blocks).reduce((a, b) => { const c = blockWords(b); return a + (c.en || 0) + (c.uz || 0); }, 0);
    // UZ-PROJECT.md 7.6: 900–2,000 words at A1–A2, 1,200–2,500 at B1, 1,500–3,000 at B2 (warned outside a margin)
    const lvi = LEVELS.indexOf(r.level);
    const [lo, hi, aim] = lvi <= 1 ? [700, 3000, "900–2,000"] : lvi === 2 ? [900, 3500, "1,200–2,500"] : [1200, 4000, "1,500–3,000"];
    if (n < lo || n > hi) warn(file, `about ${n} words; aim for ${aim}`);
  }
}

function checkCulture(rec, cx) {
  const { v, file } = rec, unitId = v.unit, r = REG.units.get(unitId);
  if (!r) { err(file, `unit ${unitId} is not in UZ-CURRICULUM.md`); return; }
  if (v.id !== `${unitId}-culture`) err(file, `id should be ${unitId}-culture`);
  if (v.title !== r.interlude) err(file, `title “${v.title}” differs from UZ-CURRICULUM.md “${r.interlude}”`);
  const lvi = LEVELS.indexOf(r.level), fmt = lvi <= 1 ? "en" : lvi === 2 ? "parallel" : "uz";
  if (v.format !== fmt) warn(file, `format “${v.format}”; interludes at ${CEFR[r.level]} are “${fmt}”`);
  checkBlocks(v.blocks, `${file} › blocks`, cx);
  (v.questions || []).forEach((q, i) => {
    if (q.answer >= q.options.length) err(`${file} › questions[${i}].answer`, "points past the last option");
    q.options.forEach((o, j) => checkOption(o, q.optionsLang, `${file} › questions[${i}].options[${j}]`, { file }));
  });
  if (v.sources.length < 2) warn(file, "history and archaeology interludes need at least two sources");
  v.sources.forEach((s, i) => { if (!s.url) warn(`${file} › sources[${i}]`, "add a URL so the fact can be checked"); });
  if (!cx.examples) {
    if (!C.units.has(unitId)) err(file, `unit file units/${unitId}.json is missing`);
    let uz = 0, en = 0;
    for (const b of v.blocks) { const c = blockWords(b); uz += c.uz || 0; en += c.en || 0; }
    const n = v.format === "en" ? en : v.format === "uz" ? uz : Math.min(uz, en);
    const [lo, hi] = v.format === "en" ? [250, 900] : v.format === "parallel" ? [200, 700] : [250, 1000];
    if (n < lo || n > hi) warn(file, `about ${n} ${v.format === "parallel" ? "words per language" : "words"}; see PROJECT.md 7.7 for the target`);
  }
}

// Does a card's example contain its word? Prefix match on the lemma's stem (a verb without -moq; a final k or q left out:
// yurak → yuragi, qişloq → qişloği; the stem without its last vowel too: singil → singlim, öğil → öğli), with the marks
// of ö, ğ, ş, ç ignored, or on one of the card's own forms.
const exKey = s => bare(fold(s));
function exampleHasWord(c) {
  const toks = exKey(c.ex.uz).split(/[^\p{L}\u02bc-]+/u).filter(Boolean);
  const lemma = exKey(c.uz.split(" ")[0]);
  if (lemma.startsWith("-")) return toks.some(t => t.endsWith(lemma.slice(1)) || t.includes(lemma.slice(1)));
  let stem = c.pos === "verb" ? lemma.replace(/moq$/, "") : lemma;
  if (/[kq]$/.test(stem)) stem = stem.slice(0, -1);
  if (stem.length < 3) return true;
  const lost = lemma.replace(/[aeiouö](?=[^aeiouö\u02bc]$)/, "");   // vowel loss before a vowel (UZ-CURRICULUM.md)
  const starts = [stem, ...(lost !== lemma && lost.length >= 3 ? [lost] : []), ...Object.values(c.forms || {}).map(f => exKey(f).split(" ")[0])];
  return toks.some(t => starts.some(s => t.startsWith(s)));
}

function checkFlashFile(rec, cx) {
  const { v, file } = rec;
  if (rec.range && !same(v.range, rec.range)) err(file, `range ${JSON.stringify(v.range)} should be ${JSON.stringify(rec.range)} to match the file name`);
  if (v.range[0] > v.range[1]) err(file, "range is reversed");
  let prev = 0;
  v.cards.forEach((c, i) => {
    const w = `${file} › cards[${i}]`;
    if (c.rank < v.range[0] || c.rank > v.range[1]) err(w, `rank ${c.rank} is outside the file's range ${v.range.join("–")}`);
    if (c.rank <= prev) err(w, "cards must be sorted by rank, without duplicates");
    prev = c.rank;
    if (!cx.examples) {
      if (C.cards.has(c.id)) err(w, `duplicate card id ${c.id} (also in ${C.cards.get(c.id).file})`);
      C.cards.set(c.id, { c, file });
    }
    if (c.pos === "verb") {
      if (!/moq$/.test(c.uz)) err(`${w}.uz`, "verbs are given as infinitives in -moq");
      const miss = ["prs", "prog", "past", "cvb"].filter(k => !c.forms || !c.forms[k]);
      if (miss.length) err(`${w}.forms`, `verbs need forms.${miss.join(", forms.")} (UZ-PROJECT.md 5.8)`);
    } else if (c.forms) {
      const extra = Object.keys(c.forms).filter(k => k !== "poss3");
      if (extra.length) err(`${w}.forms`, `forms.${extra.join(", forms.")} are for verbs; a noun gives forms.poss3 when its stem changes (UZ-PROJECT.md 5.8)`);
    }
    if (c.unit && !REG.units.has(c.unit)) err(`${w}.unit`, `${c.unit} is not in UZ-CURRICULUM.md`);
    if (c.unit && c.level && !c.unit.startsWith(c.level + "-")) warn(`${w}.level`, `${c.level}, but its unit ${c.unit} is in ${c.unit.slice(0, 2).toUpperCase()}; a card's level follows its unit (PROJECT.md 7.8)`);
    if (!exampleHasWord(c)) warn(`${w}.ex.uz`, `example does not seem to contain “${c.uz}”`);
    if (!cx.examples) engineCard(c, w);
  });
  if (!cx.examples) {
    const want = v.range[1] - v.range[0] + 1;
    if (v.cards.length !== want) warn(file, `${v.cards.length} of ${want} cards so far`);
  }
}

// scripts/uzbek/uz-wordlist.tsv (UZ-PROJECT.md 7.8): the ranked 1,600 lemmas that every flashcard batch follows
const WL_HEADER = ["rank", "lemma", "pos", "sense", "gloss", "src"];
function loadWordlist() {
  const label = rel(WORDLIST);
  if (!fs.existsSync(WORDLIST)) { err(label, "missing: the flashcards follow it (UZ-PROJECT.md 7.8)"); return null; }
  const raw = fs.readFileSync(WORDLIST, "utf8");
  if (raw.charCodeAt(0) === 0xfeff) err(label, "starts with a byte-order mark");
  if (raw !== raw.normalize("NFC")) err(label, "text is not NFC-normalized");
  if (/\r/.test(raw)) err(label, "use LF line endings");
  const lines = raw.split("\n");
  if (lines[lines.length - 1] === "") lines.pop(); else err(label, "must end with a newline");
  if (lines[0] !== WL_HEADER.join("\t")) err(label, `the first line must be the header: ${WL_HEADER.join(", ")} (tab-separated)`);
  const list = new Map(), seen = new Map();
  lines.slice(1).forEach((line, i) => {
    const where = `${label}:${i + 2}`, rank = i + 1;
    const f = line.split("\t");
    if (f.length !== WL_HEADER.length) { err(where, `needs exactly six tab-separated fields: ${WL_HEADER.join(", ")}`); return; }
    const [r, lemma, pos, sense, gl, src] = f;
    if (r !== String(rank)) err(where, `rank should be ${rank}`);
    if (!POS.includes(pos)) err(where, `“${pos}” is not a part of speech of PROJECT.md 5.1`);
    if (!lemma || lemma !== lemma.trim() || / {2,}/.test(lemma)) err(where, "empty lemma or stray spaces");
    else { hygiene(lemma, where); checkUz(lemma, where, { sentence: false }); }
    if (pos === "verb" && !/moq$/.test(lemma)) err(where, "verbs are given as infinitives in -moq");
    if (pos === "particle" && /^(?:mi|çi|ku|da|gina|u|yu|a|ya)$/.test(lemma)) warn(where, `particle “${lemma}”: a suffix particle is written with its hyphen (-${lemma}; UZ-PROJECT.md 7.8)`);
    if (lemma !== lemma.toLowerCase()) err(where, "lemmas are lowercase (no proper nouns in the deck)");
    if (sense !== "" && !/^[1-9]$/.test(sense)) err(where, `sense “${sense}” should be empty, or 1, 2… for a second meaning`);
    if (!gl || gl !== gl.trim()) err(where, "empty gloss or stray spaces"); else hygiene(gl, where);
    if (!/^(?:[1-9]\d*|\+)$/.test(src)) err(where, `src “${src}” is the lemma's rank in the corpus count, or + for a word placed by hand (UZ-PROJECT.md 7.8)`);
    const key = `${lemma}|${pos}`;
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key).push({ rank, sense, where });
    list.set(rank, { lemma, pos, sense: sense ? Number(sense) : undefined, gloss: gl, src });
  });
  for (const [key, rows] of seen) {
    const [lemma, pos] = key.split("|");
    if (rows.length === 1) { if (rows[0].sense) warn(rows[0].where, `sense ${rows[0].sense}, but “${lemma}” (${pos}) has no other row`); continue; }
    if (rows.some(x => !x.sense)) err(rows[rows.length - 1].where, `“${lemma}” (${pos}) is also rank ${rows[0].rank}: give each row a sense (1, 2…)`);
    else if (new Set(rows.map(x => x.sense)).size !== rows.length) err(rows[rows.length - 1].where, `“${lemma}” (${pos}) has the same sense twice`);
  }
  if (list.size !== 1600) warn(label, `${list.size} lemmas; the deck has 1,600`);
  return list;
}

function checkCardsGlobal() {
  const wl = loadWordlist();
  const desc = (tk, pos, sense) => `“${tk}” (${pos}${sense ? `, sense ${sense}` : ""})`;
  if (wl) for (const { c, file } of C.cards.values()) {
    const w = wl.get(c.rank);
    if (!w) err(file, `${c.id}: rank ${c.rank} is not in ${rel(WORDLIST)}`);
    else if (w.lemma !== c.uz || w.pos !== c.pos || w.sense !== c.sense) err(file, `${c.id}: rank ${c.rank} is ${desc(w.lemma, w.pos, w.sense)} in ${rel(WORDLIST)}, not ${desc(c.uz, c.pos, c.sense)}`);
  }
  const seen = new Map();
  for (const { c, file } of C.cards.values()) {
    const key = `${c.uz.toLowerCase()}|${c.pos}|${c.sense || 1}`;
    if (seen.has(key)) err(file, `“${c.uz}” (${c.pos}) appears twice (${c.id} and ${seen.get(key)}); give one of them a sense`);
    seen.set(key, c.id);
  }
  const ranks = new Map();
  for (const { c, file } of C.cards.values()) {
    if (ranks.has(c.rank)) err(file, `rank ${c.rank} is used by ${c.id} and ${ranks.get(c.rank)}`);
    ranks.set(c.rank, c.id);
  }
}

// ─────────────────────────── index.json ───────────────────────────
function buildIndex() {
  const files = [...C.files].sort((a, b) => a[0].localeCompare(b[0]));
  const h = crypto.createHash("sha1");
  for (const [f, raw] of files) h.update(f + "\0" + raw + "\0");
  const label = gp => {
    const r = REG.points.get(gp);
    const g = C.grammar.get(r.unit);
    const sec = g && g.ok && g.v.sections.find(s => s.point === gp);
    if (sec) return sec.title;
    const d = r.description.split(/;| — /)[0].replace(/\*/g, "").trim();
    return d.length > 90 ? d.slice(0, 87).trimEnd() + "…" : d;
  };
  let nLessons = 0, nEx = 0;
  const levels = LEVELS.filter(id => REG.levels.has(id)).map(id => {
    const r = REG.levels.get(id), lf = C.levels.get(id);
    return {
      id, cefr: r.cefr, title: r.title, ready: !!(lf && lf.ok),
      units: r.units.map(uid => {
        const u = REG.units.get(uid), uf = C.units.get(uid);
        const o = { id: uid, title: u.title, titleUz: u.titleUz, batch: u.batch, status: uf && uf.ok ? "ready" : "planned", interlude: u.interlude, points: u.points };
        if (uf && uf.ok) o.lessons = uf.v.lessons.map(lid => {
          const l = C.lessons.get(lid);
          const n = l && l.ok ? l.v.exercises.length : 0;
          nLessons++; nEx += n;
          return { id: lid, title: l && l.ok ? l.v.title : "", exercises: n };
        });
        return o;
      }),
    };
  });
  const points = {};
  for (const gp of REG.points.keys()) { const r = REG.points.get(gp); points[gp] = { unit: r.unit, label: label(gp), ready: !!C.units.get(r.unit) }; }
  const cardFiles = [...C.cardFiles.keys()].sort().map(f => f.replace(/^assets\/data\/uzbek\//, ""));
  return {
    version: h.digest("hex").slice(0, 10),
    levels,
    points,
    flashcards: { files: cardFiles, count: C.cards.size },
    counts: { units: [...C.units.values()].filter(u => u.ok).length, lessons: nLessons, exercises: nEx, cards: C.cards.size },
  };
}

// JSON with 2-space indent, short arrays of strings or numbers kept on one line (smaller, readable diffs)
function pretty(v) {
  return JSON.stringify(v, null, 2).replace(/\[\n\s+((?:(?:"[^"\n]*"|-?[\d.]+),\n\s+)*(?:"[^"\n]*"|-?[\d.]+))\n\s+\]/g, (m, inner) => {
    const one = "[" + inner.split(/,\n\s+/).join(", ") + "]";
    return one.length <= 160 ? one : m;
  });
}

// ─────────────────────────── modes ───────────────────────────
function runExamples() {
  const label = rel(PROJECT);
  if (!fs.existsSync(PROJECT)) { err(label, "missing"); return 0; }
  const text = fs.readFileSync(PROJECT, "utf8");
  if (/\{\{|\{%/.test(text)) err(label, "contains a Liquid tag opener (two opening braces, or brace + percent), which breaks the Jekyll build");
  const re = /^```json (\w+)\n([\s\S]*?)^```$/gm;
  let m, n = 0;
  while ((m = re.exec(text))) {
    const kind = m[1], line = text.slice(0, m.index).split("\n").length;
    const where = `${label}:${line} (${kind} example)`;
    n++;
    if (!SCHEMA[kind]) { err(where, `unknown example kind “${kind}”`); continue; }
    let v;
    try { v = JSON.parse(m[2]); } catch (e) { err(where, `invalid JSON: ${e.message}`); continue; }
    const ok = validate(kind, v, where, { examples: true });
    if (!ok) continue;
    const cx = { examples: true };
    if (kind === "level") checkLevel({ v, file: where });
    if (kind === "unit") checkUnit({ v, file: where }, cx);
    if (kind === "lesson") checkLesson({ v, file: where }, cx);
    if (kind === "exercise") checkExercise(v, where, unitOf(v.id), cx);
    if (kind === "block") checkBlocks([v], where, cx);
    if (kind === "grammar") checkGrammar({ v, file: where }, cx);
    if (kind === "culture") checkCulture({ v, file: where }, cx);
    if (kind === "flashcards") checkFlashFile({ v, file: where }, cx);
  }
  if (!n) err(label, "no ```json <kind> examples found");
  return n;
}

function runProgress(file) {
  const fp = path.resolve(file);
  if (!fs.existsSync(fp)) { err(file, "file not found"); return; }
  let v;
  try { v = JSON.parse(fs.readFileSync(fp, "utf8")); } catch (e) { err(file, `invalid JSON: ${e.message}`); return; }
  if (v && v.app === "gregoiremaillard.com/turkish") { err(file, "this is a Daily Turkish progress file, not a Daily Uzbek one"); return; }
  if (v && v.app === "daily-turkmen") { err(file, "this is a Daily Turkmen progress file, not a Daily Uzbek one"); return; }
  validate("progress", v, file);
}

function runBatch(id) {
  const b = REG.batches.get(id);
  const lines = [];
  if (!b) { err("--batch", `unknown batch ${id} (content batches A1-1…B2-5, flashcard batches FC-1…FC-8)`); return lines; }
  if (b.units) {
    for (const uid of b.units) {
      const missing = [];
      const u = C.units.get(uid);
      if (!u) missing.push(`units/${uid}.json`);
      else if (u.ok) for (const l of u.v.lessons) if (!C.lessons.has(l)) missing.push(`lessons/${l}.json`);
      if (!C.grammar.has(uid)) missing.push(`grammar/${uid}.json`);
      if (!C.culture.has(uid)) missing.push(`culture/${uid}.json`);
      const bad = issues.some(x => x.level === "error" && x.where.includes(uid));
      if (missing.length) err(`batch ${id}`, `${uid} is incomplete: missing ${missing.join(", ")}`);
      lines.push(`  ${uid}  ${missing.length ? "incomplete" : bad ? "complete, with errors" : "complete"}${u && u.ok ? `  (${u.v.lessons.length} lessons, ${u.v.lessons.reduce((n, l) => n + (C.lessons.get(l)?.v?.exercises?.length || 0), 0)} exercises)` : ""}`);
    }
  } else {
    const [a, z] = b.range;
    const f = `assets/data/uzbek/flashcards/uz-fc-${String(a).padStart(4, "0")}-${String(z).padStart(4, "0")}.json`;
    const rec = C.cardFiles.get(f);
    if (!rec || !rec.ok) err(`batch ${id}`, `${f} is missing or invalid`);
    else {
      const have = new Set(rec.v.cards.map(c => c.rank));
      const miss = [];
      for (let r = a; r <= z; r++) if (!have.has(r)) miss.push(r);
      if (miss.length) err(`batch ${id}`, `${miss.length} ranks missing (first: ${miss.slice(0, 8).join(", ")})`);
      lines.push(`  ${f}  ${rec.v.cards.length}/${z - a + 1} cards`);
    }
  }
  return lines;
}

function runVocab() {
  const firstSeen = new Map();
  for (const uid of REG.order) {
    const u = C.units.get(uid);
    if (!u || !u.ok) continue;
    console.log(`\n${uid} · ${u.v.title}`);
    for (const lid of u.v.lessons) {
      const l = C.lessons.get(lid);
      if (!l || !l.ok) continue;
      const ws = l.v.vocab.map(x => {
        const k = x.uz.toLowerCase();
        const again = firstSeen.has(k) ? ` (again; first in ${firstSeen.get(k)})` : "";
        if (!firstSeen.has(k)) firstSeen.set(k, lid);
        return `${x.uz} = ${x.en}${again}`;
      });
      console.log(`  ${lid}: ${ws.join(" · ") || "(no new words)"}`);
    }
  }
  console.log(`\n${firstSeen.size} words taught so far.`);
}

// ─────────────────────────── main ───────────────────────────
parseCurriculum();
let summary = "";
if (opt.examples) {
  const n = runExamples();
  summary = `${n} examples in ${rel(PROJECT)}`;
} else if (opt.progress) {
  runProgress(opt.progress);
  summary = `progress file ${opt.progress}`;
} else {
  loadContent();
  const cx = { examples: false };
  for (const rec of C.cardFiles.values()) if (rec.ok) checkFlashFile(rec, cx);
  checkCardsGlobal();
  for (const rec of C.levels.values()) if (rec.ok) checkLevel(rec);
  for (const rec of C.units.values()) if (rec.ok) checkUnit(rec, cx);
  for (const rec of C.lessons.values()) if (rec.ok) checkLesson(rec, cx);
  for (const rec of C.grammar.values()) if (rec.ok) checkGrammar(rec, cx);
  for (const rec of C.culture.values()) if (rec.ok) checkCulture(rec, cx);
  for (const f of deferred) f();
  const nEx = [...C.lessons.values()].reduce((n, l) => n + (l.ok ? l.v.exercises.length : 0), 0);
  const engine = MORPH
    ? `morphology engine: ${MSTAT.cells} cells of ${MSTAT.conjChecked}/${MSTAT.conj} conjugate exercises, ${MSTAT.morphChecked}/${MSTAT.morph} morph exercises, ${MSTAT.cardForms} forms on ${MSTAT.cards} cards`
    : `morphology engine not loaded (assets/js/uzbek-morph.js comes with UZ-MORPH): ${MSTAT.conj} conjugate and ${MSTAT.morph} morph exercises, ${MSTAT.formsOnCards} forms on ${MSTAT.cards} cards not checked`;
  summary = `registry ${REG.levels.size} levels, ${REG.units.size} units, ${REG.points.size} grammar points · content ${C.levels.size} levels, ${C.units.size} units, ${C.lessons.size} lessons (${nEx} exercises), ${C.grammar.size} guides, ${C.culture.size} interludes, ${C.cards.size} cards · ${engine}`;
  let batchLines = [];
  if (opt.vocab) runVocab();
  if (opt.batch) batchLines = runBatch(opt.batch);
  // index.json
  const idxPath = path.join(DATA, "index.json");
  const idx = pretty(buildIndex()) + "\n";
  const onDisk = fs.existsSync(idxPath) ? fs.readFileSync(idxPath, "utf8") : null;
  if (opt.index) {
    if (issues.some(x => x.level === "error")) console.log("index.json not written: fix the errors first.");
    else if (onDisk === idx) console.log("index.json already up to date.");
    else { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(idxPath, idx); console.log(`index.json written (version ${JSON.parse(idx).version}).`); }
  } else if (onDisk !== idx && (C.files.length || onDisk !== null) && !issues.some(x => x.level === "error")) {
    // only once everything else is clean, since --index refuses to write while there are errors
    err(rel(idxPath), onDisk === null ? "missing: run with --index" : "out of date: run with --index");
  }
  if (batchLines.length) console.log(`Batch ${opt.batch}:\n${batchLines.join("\n")}`);
}

const errors = issues.filter(x => x.level === "error"), warnings = issues.filter(x => x.level === "warn");
for (const x of errors) console.log(`ERROR  ${x.where}: ${x.msg}`);
if (!opt.quiet) for (const x of warnings) console.log(`warn   ${x.where}: ${x.msg}`);
if (MSTAT.notModelled.length && !opt.quiet) console.log(`Not modelled by the morphology engine, so not checked: ${MSTAT.notModelled.join(", ")}`);
console.log(`\nUzbek course · ${summary}`);
const fail = errors.length || (opt.strict && warnings.length);
console.log(fail ? `${errors.length} error(s), ${warnings.length} warning(s).` : `All checks passed${warnings.length ? ` (${warnings.length} warning(s)${opt.quiet ? ", hidden" : ""})` : ""}.`)
process.exit(fail ? 1 : 0);
