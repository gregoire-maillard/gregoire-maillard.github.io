#!/usr/bin/env node
// Turkish course (/turkish.html): validates every content file against the schemas in turkish/PROJECT.md
// and the registry of units, grammar points and batches in turkish/CURRICULUM.md. No dependencies.
//
//   node scripts/turkish/validate.mjs                    validate everything; exit 1 on errors
//   node scripts/turkish/validate.mjs --batch A1-1       also report what a batch still lacks
//   node scripts/turkish/validate.mjs --index            validate, then rewrite assets/data/turkish/index.json
//   node scripts/turkish/validate.mjs --examples         validate the JSON examples in turkish/PROJECT.md
//   node scripts/turkish/validate.mjs --vocab            list the words taught so far, unit by unit
//   node scripts/turkish/validate.mjs --progress f.json  validate an exported progress file
//   node scripts/turkish/validate.mjs --lang fr          the French edition (turkish/FR.md 14): assets/data/turkish/fr/
//                                                        and i18n/fr.json, their parity with the English files, French typography
//   node scripts/turkish/validate.mjs --lang fr --sync   copy the Turkish of the English files into the French ones
//   node scripts/turkish/validate.mjs --lang fr --fix    French typography: ’, spaces before ; : ! ? and inside « », œ
//   --lang all: both editions; --batch (the French batch names, FR-A1-1…), --index, --vocab and --progress also take --lang fr
//   options: --strict (warnings count as errors), --quiet (hide warnings)
//
// The schema definitions below mirror PROJECT.md section 5; change both together and run --examples.
// Conjugate cells and morph tiles are also compared with the morphology engine, assets/js/turkish-morph.js
// (PROJECT.md 3 and 8); for now its disagreements are warnings. The TYS practice test (exams/, 5.13) is checked
// against the official test's proportions (7.9). The dialogue simulator's conversations (dialogues/, 5.14) are
// checked as graphs: every node reached, every path ending, one reply per typed answer, sen and siz (7.10).
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { makeFrText } from "../courses/fr-text.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "assets/data/turkish");
const CURRICULUM = path.join(ROOT, "turkish/CURRICULUM.md");
const PROJECT = path.join(ROOT, "turkish/PROJECT.md");
const WORDLIST = path.join(ROOT, "scripts/turkish/wordlist.tsv");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

// ─────────────────────────── command line ───────────────────────────
const opt = { batch: null, index: false, examples: false, vocab: false, progress: null, strict: false, quiet: false, lang: "en", sync: false, fix: false };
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
    else if (k === "--lang") opt.lang = a[++i];
    else if (k === "--sync") opt.sync = true;
    else if (k === "--fix") opt.fix = true;
    else if (k === "-h" || k === "--help") { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 17).map(l => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(0); }
    else { console.error(`Unknown option ${k} (try --help)`); process.exit(2); }
  }
  if ((opt.batch === undefined) || (opt.progress === undefined)) { console.error("--batch and --progress need a value"); process.exit(2); }
  if (!["en", "fr", "all"].includes(opt.lang)) { console.error("--lang takes en, fr or all"); process.exit(2); }
  if ((opt.sync || opt.fix) && opt.lang === "en") { console.error("--sync and --fix work on the French edition: add --lang fr"); process.exit(2); }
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
const LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"];
const CEFR = { a1: "A1", a2: "A2", b1: "B1", b2: "B2", c1: "C1", c2: "C2" };
const PERSONS = ["ben", "sen", "o", "biz", "siz", "onlar"];
const POS = ["noun", "verb", "adj", "adv", "pron", "num", "postp", "conj", "interj", "det", "particle", "phrase"];
const TYPES = ["mcq", "cloze", "translate", "wordbank", "match", "listen", "conjugate", "morph", "reading", "open"];
const LV = "(?:a1|a2|b1|b2|c1|c2)";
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
  url: /^https:\/\/\S+$/,
  dialogue: /^dlg-[a-z0-9]+(?:-[a-z0-9]+)*$/,
  day: /^\d{4}-\d{2}-\d{2}$/,
  iso: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/,
};
const levelOf = id => id.slice(0, 2);
const unitOf = id => id.slice(0, 6);
const pad2 = n => String(n).padStart(2, "0");
const TR_LETTERS = new Set([..."abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZâîûÂÎÛqwxQWX"]);
// Turkish words that really start with a dotless capital I (lowercased). Anything else starting "I" + lowercase
// is probably a mistyped İ (Iyi, Istanbul, Iki).
const DOTLESS_OK = ["ırak", "ırk", "ırmak", "ırgat", "ısı", "ısır", "ıslak", "ıslık", "ıspanak", "ısparta", "ıssız", "ıstakoz", "ısla", "ıska",
  "ışı", "ışık", "ığdır", "ılı", "ılık", "ılgaz", "ılıca", "ızgara", "ızdırap", "ıhlamur", "ıtır", "ıvır"];

// ─────────────────────────── text checks ───────────────────────────
const trLower = s => s.replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase();
const fold = s => s.replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u");
// French answers (FR.md 7.2): the checker the pages use, shared with the Turkmen course (course-i18n.js, loaded with
// createRequire as the pages load it), with the Turkish letters French doesn't write folded (ç stays)
const CI = createRequire(import.meta.url)(path.join(ROOT, "assets/js/course-i18n.js"));
const TYPO_MIN = 5;   // turkish.js C.TYPO_MIN
const FRC = CI.frChecker({ typoMin: TYPO_MIN, fold: s => s.replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u") });
const { question: frQuestion, words: frWords, accents: frAccents, noNe: frNoNe, same: frSame } = FRC;

function hygiene(s, where, { multiline = false, spaces = false } = {}) {
  if (s !== s.normalize("NFC")) err(where, "text is not NFC-normalized");
  if (/̇/.test(s)) err(where, "contains U+0307 (combining dot): an İ was lowercased without the Turkish locale");
  if (/<\/?[a-zA-Z][^>]*>/.test(s)) err(where, "contains an HTML tag; use the inline markup of PROJECT.md 5.1");
  if (/[\u0000-\u0009\u000b-\u001f]/.test(s)) err(where, "contains a control character");
  if (!multiline && /\n/.test(s)) err(where, "contains a line break");
  if (multiline && /\n/.test(s.replace(/\n\n/g, ""))) err(where, "paragraphs must be separated by exactly one blank line (\\n\\n)");
  if (s !== s.trim()) err(where, "leading or trailing whitespace");
  if (!spaces && /[^\n] {2,}|\t/.test(s)) err(where, "double space or tab");
}

function sentenceCase(s, where, lower) {
  if (!/[.!?…]["”»)]?$/.test(s)) return;
  const first = [...s].find(ch => /[\p{L}\d]/u.test(ch));
  if (!first || /\d/.test(first)) return;
  const upper = lower === "tr" ? first.toLocaleUpperCase("tr-TR") : first.toUpperCase();
  if (first !== upper) warn(where, `sentence starts with a lowercase letter: “${s.slice(0, 40)}”`);
}

function checkTr(s, where, { sentence = true, quotes = true } = {}) {
  if (/[’‘ʼ]/.test(s)) err(where, "Turkish apostrophe must be ' (U+0027), not a typographic one");
  // direct speech as TDK writes it (PROJECT.md 7.1): the quote keeps its own full stop, “Yarın geliyorum.” dedi
  const q = quotes && s.match(/[^“”]{0,20},”\s*\p{Ll}+/u);
  if (q) warn(where, `“…${q[0].trim()}”: TDK style keeps the quote's own punctuation, with no comma before the verb: “Geliyorum.” dedi`);
  for (const ch of new Set(s)) if (/\p{L}/u.test(ch) && !TR_LETTERS.has(ch)) warn(where, `non-Turkish letter “${ch}” in Turkish text`);
  for (const tok of s.split(/[^\p{L}']+/u)) {
    if (/^I[a-zçğıöşü]/.test(tok)) {
      const low = "ı" + trLower(tok.slice(1));
      if (!DOTLESS_OK.some(p => low.startsWith(p))) warn(where, `“${tok}” starts with a dotless I; did you mean “İ${tok.slice(1)}”?`);
    }
  }
  const low = trLower(s);
  const glued = low.match(/[a-zçğıöşü]{3,}m[ıiuü](?:yım|yim|yum|yüm|sın|sin|sun|sün|yız|yiz|yuz|yüz|sınız|siniz|sunuz|sünüz)(?![a-zçğıöşü])/);
  if (glued) warn(where, `“${glued[0]}”: the question particle mI is written as a separate word`);
  const gluedQ = low.match(/[a-zçğıöşü]{3,}m[ıiuü]\?/);
  if (gluedQ) warn(where, `“${gluedQ[0]}”: the question particle mI is written as a separate word`);
  if (sentence) sentenceCase(s, where, "tr");
}

function checkEnText(s, where) { sentenceCase(s, where, "en"); bareId(s, where); }
function checkFrText(s, where) { sentenceCase(s, where, "fr"); bareId(s, where); }

// Markup (PROJECT.md 5.1) is rendered only in Rich and TrRich fields; in plain fields (Tr, En, prompts, options,
// accept lists, table cells of type tr and en) an asterisk, a backtick or a link shows as raw characters (QA-2).
function rawMarkup(s, where) {
  const m = s.match(/\*+[^*]*\*+|\*|`[^`]*`?|\[[^\]]*\]\([^)]*\)?/);
  if (m) warn(where, `“${m[0].slice(0, 40)}”: markup isn't rendered in a plain-text field; write it without * \` or [ ]( )`);
}

// learners never see internal IDs: refer to a unit, lesson or grammar point with a [label](ref) link
function bareId(t, where) {
  const m = t.match(/(?:^|[^\w-])((?:[abc][12]-u\d\d(?:-l\d\d(?:-e\d\d)?)?|gp-[a-z0-9]+(?:-[a-z0-9]+)*))(?![\w-])/);
  if (m) warn(where, `internal ID “${m[1]}” in learner-facing text; use a [label](ref) link`);
}

function checkText(s, lang, where, o) { if (lang === "tr") checkTr(s, where, o); else checkEnText(s, where); }

// Options (mcq, reading, interlude questions): English ones are Rich, rendered with their markup but never with a
// link (the option is a button or a label); Turkish ones are plain Tr (QA-2, PROJECT.md 5.5).
function checkOption(o, lang, where, cx) {
  if (lang === "tr") { checkTr(o, where, { sentence: false }); rawMarkup(o, where); return; }
  checkRich(o, where, cx); checkEnText(o, where);
  if (/\]\(/.test(o)) warn(where, "a link in an option: the option is a button, so leave the link to explain");
}

// inline markup (PROJECT.md 5.1)
function checkRich(s, where, cx) {
  let t = s.replace(/\\\*/g, "\u0001");
  t = t.replace(/`([^`\n]*)`/g, (m, inner) => { if (!inner.trim()) err(where, "empty `code` span"); return "\u0002"; });
  if (t.includes("`")) err(where, "unbalanced backtick");
  t = t.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, ref) => { checkRef(ref, where, cx); return label; });
  if (/\]\(/.test(t)) err(where, "malformed [label](ref) link");
  bareId(t, where);
  t = t.replace(/\*\*([^*\n]+)\*\*/g, (m, inner) => inner);
  t = t.replace(/\*([^*\n]+)\*/g, (m, inner) => { checkTr(inner.trim(), where + " (Turkish in *…*)", { sentence: false, quotes: false }); return "\u0003"; });
  if (t.includes("*")) err(where, "unbalanced * or ** markup (write a literal asterisk as \\*)");
}

function checkTrRich(s, where, cx) {
  let t = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, ref) => { checkRef(ref, where, cx); return label; });
  t = t.replace(/\*\*([^*\n]+)\*\*/g, (m, inner) => inner);
  if (t.includes("*")) err(where, "Turkish text allows only **bold** and [links](ref)");
  if (t.includes("`")) err(where, "Turkish text allows only **bold** and [links](ref)");
  for (const para of t.split("\n\n")) checkTr(para, where);
}

function checkSeg(seg, where, plain) {
  const flat = seg.replace(/\|/g, "");
  if (plain !== undefined && flat !== plain) err(where, `seg “${seg}” does not match its text “${plain}” once the bars are removed`);
  if (/\|\||(^|[\s“"(])\||\|($|[\s.,!?;:…”")])/.test(seg)) err(where, `seg “${seg}” has an empty morpheme`);
  checkTr(flat, where, { sentence: plain === undefined });
}

// links: unit, lesson, grammar point, guide, interlude, "cards" or https URL
function checkRef(ref, where, cx) {
  if (/^https:\/\/\S+$/.test(ref) || ref === "cards") return;
  if (RE.gp.test(ref)) { if (!REG.points.has(ref)) err(where, `link to unknown grammar point ${ref}`); return; }
  if (RE.unit.test(ref)) { if (!REG.units.has(ref)) err(where, `link to unknown unit ${ref}`); return; }
  if (RE.grammar.test(ref) || RE.culture.test(ref)) { if (!REG.units.has(unitOf(ref))) err(where, `link to ${ref}, whose unit is not in CURRICULUM.md`); return; }
  if (RE.lesson.test(ref)) {
    if (!REG.units.has(unitOf(ref))) { err(where, `link to lesson ${ref}, whose unit is not in CURRICULUM.md`); return; }
    if (!cx.examples) deferred.push(() => { if (!C.lessons.has(ref)) err(where, `link to missing lesson ${ref}`); });
    return;
  }
  err(where, `unknown link target “${ref}”`);
}

// ─────────────────────────── accepted answers (PROJECT.md 6.4, 7.3) ───────────────────────────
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
  return { list: out.map(s => s.replace(/\s+/g, m => (m.includes("\u202f") ? "\u202f" : m.includes("\u00a0") ? "\u00a0" : " ")).replace(/ +([.,!?;:…])/g, "$1").trim()) };   // French spaces kept, as in turkish.js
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
// a learner's 'd is tried as "would" and as "had" (6.4): the same list with "had" for the 'd forms
const compileContractions = had => CONTRACTION_LIST.map(([a, b]) =>
  [new RegExp(`(^|\\s)${a}(?=\\s|$)`, "g"), `$1${had && /d$/.test(a) && /would$/.test(b) ? b.replace(/would$/, "had") : b}`]);
const CONTRACTIONS = compileContractions(false), CONTRACTIONS_HAD = compileContractions(true);
// 's before "been" is "has" (it's been, it has been), also typed without the apostrophe
const HAS_BEEN = /(^|\s)(it|that|there|here|what|who|where|how|he|she)'?s been(?=\s|$)/g;

// stage-1 normalization of PROJECT.md 6.4 (apostrophes kept)
function norm(s, lang, had) {
  s = s.normalize("NFC").replace(/[’‘ʼ´`]/g, "'").replace(/[“”„"«»]/g, " ");
  s = lang === "tr" ? trLower(s) : s.toLowerCase();
  if (lang === "fr") s = frQuestion(s);
  s = s.replace(/̇/g, "").replace(/[.,!?;:()…¿¡]/g, " ").replace(/[-–—/]/g, " ");
  if (lang === "fr") return frWords(s.replace(/\s+/g, " ").trim());   // the shared French checker's (FR.md 7.2)
  s = s.replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u").replace(/\s+/g, " ").trim();
  if (lang === "en") {
    s = s.replace(HAS_BEEN, "$1$2 has been");
    for (const [re, r] of had ? CONTRACTIONS_HAD : CONTRACTIONS) s = s.replace(re, r);
    s = fold(s).replace(/\s+/g, " ").trim();
  }
  return s;
}
const loose = (s, lang) => fold(norm(s, lang).replace(/'/g, ""));

// mode: the exercise's diacritics mode (PROJECT.md 6.4). Folding Turkish letters (step 6) only happens in
// lenient mode, so in strict mode a reject that differs from an accepted answer only by ı/i, u/ü… is meaningful.
function checkAccept(list, lang, where, rejects, mode = "lenient") {
  const all = new Map(); // normalized → entry index
  list.forEach((entry, k) => {
    const w = `${where}.accept[${k}]`;
    if (k === 0 && /[[\]()|]/.test(entry)) err(w, "accept[0] is the canonical answer shown to learners: plain text, no [ ] ( ) |");
    const ex = expand(entry);
    if (ex.error) { err(w, `“${entry}”: ${ex.error}`); return; }
    if (lang === "en" && /(?:^|[\s\[(|])(?:i|you|he|she|it|we|they|that|there|who)['’]d(?=[\s\])|.,!?]|$)/i.test(entry))
      warn(w, `“${entry}”: write 'd out as “had” or “would” (PROJECT.md 7.3); the checker tries both for a learner's 'd`);
    for (const s of ex.list) {
      if (!s) { err(w, "an expansion is empty"); continue; }
      checkText(s, lang, w, { sentence: k === 0 });
      const n = norm(s, lang);
      if (all.has(n) && all.get(n) !== k) warn(w, `“${s}” is already accepted by accept[${all.get(n)}]`);
      else if (all.has(n)) warn(w, `“${s}” appears twice in its own expansions`);
      else all.set(n, k);
    }
  });
  const folds = lang === "tr" && mode === "lenient";
  const relax = n => (folds ? fold(n.replace(/'/g, "")) : n.replace(/'/g, ""));
  const looseSet = new Set([...all.keys()].map(relax));
  (rejects || []).forEach((r, k) => {
    const w = `${where}.reject[${k}]`;
    const n = norm(r.answer, lang);
    if (all.has(n)) err(w, `rejected answer “${r.answer}” is also accepted (accept[${all.get(n)}])`);
    else if (looseSet.has(relax(n))) warn(w, `rejected answer “${r.answer}” differs from an accepted one only by apostrophes${folds ? " or Turkish letters" : ""}`);
  });
  return all;
}

// ─────────────────────────── morphology engine (PROJECT.md 3, 8) ───────────────────────────
// conjugate: every cell's paradigm form must be accepted, and everything accepted must be a form the engine
// builds (its variants; for onlar also the o form, since a plural subject can take a singular verb; words in
// front of the form are allowed, as in "yorgun olduğum için"). morph: the tiles must be the base plus suffixes
// cut at morpheme boundaries. Slugs and tiles the engine doesn't know are listed as not checked, not warned about.
const MORPH = createRequire(import.meta.url)(path.join(ROOT, "assets/js/turkish-morph.js"));
const MSTAT = { conj: 0, conjChecked: 0, cells: 0, morph: 0, morphChecked: 0, notModelled: [] };
function engineConjugate(e, w) {
  MSTAT.conj++;
  const info = MORPH.formInfo(e.form);
  if (!info) { MSTAT.notModelled.push(`${e.id} (form “${e.form}”)`); return; }
  let checked = 0;
  e.cells.forEach((c, i) => {
    const cw = `${w}.cells[${i}]`;
    if (!info.persons.includes(c.p)) { warn(cw, `“${e.form}” has no ${c.p} form in the morphology engine`); return; }
    const r = MORPH.form(e.form, e.base, c.p);
    if (!r) { MSTAT.notModelled.push(`${e.id} (${c.p} of “${e.base}”)`); return; }
    checked++;
    const ok = new Set(r.variants.map(v => norm(v, "tr")));
    if (c.p === "onlar") { const o = MORPH.form(e.form, e.base, "o"); if (o) for (const v of o.variants) ok.add(norm(v, "tr")); }
    const fits = x => ok.has(x) || [...ok].some(v => x.endsWith(" " + v));
    const accepted = new Set();
    for (const a of c.accept) for (const x of expand(a).list || []) accepted.add(norm(x, "tr"));
    if (!accepted.has(norm(r.text, "tr"))) warn(cw, `the morphology engine gives “${r.text}”, which this cell doesn't accept`);
    for (const x of accepted) if (!fits(x)) warn(cw, `“${x}” is accepted, but the morphology engine gives ${r.variants.map(v => `“${v}”`).join(" or ")}`);
  });
  if (checked) MSTAT.conjChecked++;
  MSTAT.cells += checked;
}
function engineMorph(e, w) {
  MSTAT.morph++;
  const r = MORPH.analyze(e.base, e.parts);
  if (r.reason === "unknown") { MSTAT.notModelled.push(`${e.id} (morph ${e.parts.join("+")})`); return; }
  MSTAT.morphChecked++;
  if (r.reason === "boundaries") warn(`${w}.parts`, `the tiles cut a morpheme: the morphology engine splits “${e.result}” as ${r.seg}`);
  else if (!r.ok) warn(`${w}.parts`, `the morphology engine builds “${r.text}” (${r.seg}) from “${e.base}” with these suffixes, not “${e.result}”`);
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
  tr: S.str({ text: "tr" }), en: S.str({ text: "en" }), fr: S.str({ text: "fr" }), rich: S.str({ text: "rich" }), trRich: S.str({ text: "trRich" }),
  seg: S.str({ text: "seg" }), plain: S.str({ text: "plain" }), cell: S.str({ empty: true, text: "cell" }),
  mono: S.str({ text: "mono" }), // rule lines: aligned with spaces
  opt: S.str({ text: "cell" }),   // mcq, reading and interlude options: checked with their optionsLang (checkOption)
};
const REGION_IDS = ["marmara", "aegean", "mediterranean", "central-anatolia", "black-sea", "eastern-anatolia", "southeastern-anatolia"];
const PROVINCE = /^TR-\d{2}$/;
const nullable = spec => (v, p, cx) => (v === null ? undefined : spec(v, p, cx));
const lonLat = S.tuple([S.num({ min: -180, max: 180 }), S.num({ min: -90, max: 90 })]);
const SHAPE = S.arr(S.arr(S.arr(lonLat, { min: 4 }), { min: 1 }), { min: 1 });
const SKILLS = ["reading", "listening", "writing", "speaking"];
const TYS = { minutes: { reading: 60, listening: 45, writing: 60, speaking: 15 }, total: 180, points: 25, items: { reading: 40, listening: 30 }, tasks: { writing: [10, 15], speaking: [15, 10] } };
const DLG_LEVELS = ["a1", "a2", "b1", "b2"];

// The schemas, for the English files (L "en") and for the French tree (L "fr", FR.md 5.2: the learner's language is in
// the "fr" key, and a language value "en" is "fr"). Progress files are the same in both editions.
const SEO_TITLE = { en: /^(?=.*\bTurkish\b).{10,48}$/u, fr: /^(?=.*(?<![\p{L}])turc(?![\p{L}])).{10,48}$/iu };
function schemaSet(L, maxRank = 1000) {
  const TL = T[L];
  const lang = S.oneOfLit(["tr", L]);
  const dia = S.oneOfLit(["strict", "lenient"]);
  const person = S.oneOfLit(PERSONS);
  const gpId = S.str({ re: RE.gp });
  const gloss = S.obj({ tr: T.tr, [L]: TL });
  const reject = S.obj({ answer: T.plain, why: T.rich });
  const isoTime = S.str({ re: RE.iso });

  const BLOCK = S.union("type", {
    p: S.obj({ type: S.lit("p"), text: T.rich }),
    list: S.obj({ type: S.lit("list"), items: S.arr(T.rich, { min: 1 }), "ordered?": S.bool() }),
    rule: S.obj({ type: S.lit("rule"), "label?": TL, lines: S.arr(T.mono, { min: 1 }) }),
    table: S.obj({ type: S.lit("table"), "caption?": T.rich, head: S.arr(T.rich, { min: 1 }), cols: S.arr(S.oneOfLit(["tr", "seg", L, "rich"]), { min: 1 }), rows: S.arr(S.arr(T.cell, { min: 1 }), { min: 1 }) }),
    examples: S.obj({ type: S.lit("examples"), items: S.arr(S.obj({ tr: T.tr, "seg?": S.str(), "gloss?": T.plain, [L]: TL, "note?": T.rich }), { min: 1 }) }),
    paradigm: S.obj({ type: S.lit("paradigm"), "title?": T.rich, rows: S.arr(S.obj({ p: person, tr: T.seg, [L + "?"]: TL }), { min: 2, max: 6 }) }),
    dialogue: S.obj({ type: S.lit("dialogue"), lines: S.arr(S.obj({ who: T.tr, tr: T.tr, [L]: TL }), { min: 2 }) }),
    callout: S.obj({ type: S.lit("callout"), kind: S.oneOfLit(["tip", "pitfall", "compare", "culture", "history"]), "title?": TL, text: T.rich }),
    parallel: S.obj({ type: S.lit("parallel"), tr: T.trRich, [L]: TL }),
    passage: S.obj({ type: S.lit("passage"), tr: T.trRich, "glossary?": S.arr(gloss, { min: 1 }) }),
    quote: S.obj({ type: S.lit("quote"), tr: T.tr, [L]: TL, source: TL, pd: S.lit(true) }),
    image: S.obj({ type: S.lit("image"), src: S.str({ re: /^\/assets\/img\/\S+\.(?:webp|png|jpe?g|svg)$/ }), alt: TL, "caption?": T.rich, "credit?": TL }),
    see: S.obj({ type: S.lit("see"), refs: S.arr(S.str(), { min: 1 }), "text?": T.rich }),
  });

  const EX_BASE = { id: S.str({ re: RE.exercise }), type: S.oneOfLit(TYPES), "points?": S.arr(gpId, { min: 1, unique: true }), "hint?": T.rich, "explain?": T.rich };
  const mcqQ = S.obj({ q: T.rich, options: S.arr(T.opt, { min: 2, max: 6 }), optionsLang: lang, answer: S.int({ min: 0 }), "explain?": T.rich });
  const EXERCISE = S.union("type", {
    mcq: S.obj({ ...EX_BASE, question: T.rich, "context?": S.arr(S.obj({ "who?": T.tr, tr: T.tr, [L + "?"]: TL }), { min: 1 }), options: S.arr(T.opt, { min: 2, max: 6 }), optionsLang: lang, answer: S.int({ min: 0 }), "why?": S.map(/^\d+$/, T.rich) }),
    cloze: S.obj({ ...EX_BASE, text: T.plain, [L]: TL, blanks: S.arr(S.when(b => b && typeof b === "object" && "options" in b, S.obj({ options: S.arr(T.tr, { min: 2, max: 6 }), answer: S.int({ min: 0 }) }), S.obj({ accept: S.arr(T.plain, { min: 1 }), "reject?": S.arr(reject, { min: 1 }) })), { min: 1, max: 4 }), "diacritics?": dia }),
    translate: S.obj({ ...EX_BASE, from: lang, prompt: T.plain, accept: S.arr(T.plain, { min: 1 }), "reject?": S.arr(reject, { min: 1 }), "diacritics?": dia }),
    wordbank: S.obj({ ...EX_BASE, from: lang, prompt: T.plain, text: T.plain, answer: S.arr(T.plain, { min: 1 }), distractors: S.arr(T.plain, { max: 6 }), "accept?": S.arr(T.plain, { min: 1 }) }),
    match: S.obj({ ...EX_BASE, pairs: S.arr(S.tuple([T.tr, TL]), { min: 4, max: 6 }) }),
    listen: S.obj({ ...EX_BASE, mode: S.oneOfLit(["type", "choose"]), tr: T.tr, [L]: TL, "accept?": S.arr(T.plain, { min: 1 }), "options?": S.arr(T.tr, { min: 2, max: 4 }), "answer?": S.int({ min: 0 }), "diacritics?": dia }),
    conjugate: S.obj({ ...EX_BASE, base: T.tr, form: S.str({ re: RE.slug }), label: T.rich, cells: S.arr(S.obj({ p: person, accept: S.arr(T.plain, { min: 1 }) }), { min: 2, max: 6 }), "diacritics?": dia }),
    morph: S.obj({ ...EX_BASE, base: T.tr, gloss: TL, parts: S.arr(T.plain, { min: 2 }), distractors: S.arr(T.plain, { min: 2, max: 6 }), result: T.tr }),
    reading: S.obj({ ...EX_BASE, "title?": T.tr, passage: T.trRich, "glossary?": S.arr(gloss, { min: 1 }), "translation?": TL, questions: S.arr(mcqQ, { min: 1, max: 5 }) }),
    open: S.obj({ ...EX_BASE, task: T.rich, "source?": T.plain, "sourceLang?": lang, models: S.arr(T.plain, { min: 1, max: 3 }), modelsLang: lang, checklist: S.arr(T.rich, { min: 2, max: 6 }) }),
  });

  const SCHEMA = {
    level: S.obj({ id: S.str({ re: RE.level }), cefr: S.oneOfLit(Object.values(CEFR)), title: TL, summary: T.rich, canDo: S.arr(TL, { min: 3, max: 6 }), units: S.arr(S.str({ re: RE.unit }), { min: 1, unique: true }) }),
    unit: S.obj({ id: S.str({ re: RE.unit }), level: S.oneOfLit(LEVELS), order: S.int({ min: 1 }), title: TL, titleTr: T.tr, summary: T.rich, canDo: S.arr(TL, { min: 2, max: 5 }), grammarPoints: S.arr(gpId, { min: 1, unique: true }), vocabThemes: S.arr(TL, { min: 1, max: 6 }), lessons: S.arr(S.str({ re: RE.lesson }), { min: 3, max: 6, unique: true }), grammar: S.str({ re: RE.grammar }), culture: S.str({ re: RE.culture }) }),
    lesson: S.obj({ id: S.str({ re: RE.lesson }), unit: S.str({ re: RE.unit }), order: S.int({ min: 1 }), title: TL, goal: TL, points: S.arr(gpId, { min: 1, unique: true }), "intro?": S.obj({ text: T.rich, "see?": gpId }), vocab: S.arr(S.obj({ tr: T.tr, [L]: TL, "pos?": S.oneOfLit(POS), "card?": S.str({ re: RE.card }) }), { max: 12 }), exercises: S.arr(EXERCISE, { min: 1 }) }),
    exercise: EXERCISE,
    grammar: S.obj({ id: S.str({ re: RE.grammar }), unit: S.str({ re: RE.unit }), title: TL, "seoTitle?": S.str({ text: L, re: SEO_TITLE[L] }), intro: T.rich, sections: S.arr(S.obj({ point: gpId, title: TL, blocks: S.arr(BLOCK, { min: 1 }) }), { min: 1 }), summary: S.arr(T.rich, { min: 3, max: 8 }) }),
    culture: S.obj({ id: S.str({ re: RE.culture }), unit: S.str({ re: RE.unit }), title: TL, kicker: TL, format: S.oneOfLit([L, "parallel", "tr"]), minutes: S.int({ min: 2, max: 10 }), blocks: S.arr(BLOCK, { min: 1 }), vocab: S.arr(gloss, { min: 4, max: 15 }), "questions?": S.arr(mcqQ, { max: 3 }), sources: S.arr(S.obj({ title: TL, "publisher?": TL, "url?": S.str({ re: /^https?:\/\/\S+$/ }), "note?": TL }), { min: 1 }) }),
    flashcards: S.obj({
      deck: S.lit("core-1000"), range: S.tuple([S.int({ min: 1, max: maxRank }), S.int({ min: 1, max: maxRank })]), source: TL,
      cards: S.arr(S.obj({
        id: S.str({ re: RE.card }), rank: S.int({ min: 1, max: maxRank }), tr: T.tr, pos: S.oneOfLit(POS), "sense?": S.int({ min: 1, max: 9 }),
        [L]: S.arr(TL, { min: 1, max: 4 }), ex: S.obj({ tr: T.tr, [L]: TL }),
        "forms?": S.obj({ "acc?": T.tr, "poss3?": T.tr, "pl?": T.tr, "aor?": T.tr, "prog?": T.tr, "past?": T.tr, "fut?": T.tr }),
        "note?": T.rich, "tags?": S.arr(S.str({ re: RE.slug }), { min: 1, unique: true }), "level?": S.oneOfLit(LEVELS), "unit?": S.str({ re: RE.unit }),
      }), { min: 1 }),
    }),
  };
  const COURSE_PROGRESS = S.obj({
    schema: S.lit(1), updated: isoTime,
    lessons: S.map(RE.lesson, S.obj({ first: S.str({ re: RE.day }), last: isoTime, runs: S.int({ min: 1 }), best: S.num({ min: 0, max: 1 }), xp: S.int({ min: 0 }), "via?": S.lit("test") })),
    units: S.map(RE.unit, S.obj({ "reviewed?": isoTime, "reviewBest?": S.num({ min: 0, max: 1 }), "tested?": isoTime, "guide?": isoTime, "culture?": isoTime })),
    mistakes: S.map(RE.exercise, S.obj({ n: S.int({ min: 0 }), ok: S.int({ min: 0 }), last: isoTime })),
    xp: S.obj({ total: S.int({ min: 0 }), days: S.map(RE.day, S.int({ min: 0 })) }),
    streak: S.obj({ current: S.int({ min: 0 }), best: S.int({ min: 0 }), last: (v, p, cx) => (v === null ? undefined : S.str({ re: RE.day })(v, p, cx)) }),
  });
  const CARD_STATE = S.obj({ s: S.oneOfLit(["learning", "review", "relearning", "suspended"]), due: S.int({ min: 0 }), ivl: S.num({ min: 0, max: 36500 }), ease: S.num({ min: 1.3, max: 10 }), step: S.int({ min: 0 }), reps: S.int({ min: 0 }), lapses: S.int({ min: 0 }), last: S.int({ min: 0 }), "leech?": S.lit(true), "was?": S.oneOfLit(["learning", "review", "relearning"]) });
  const CARDS_PROGRESS = S.obj({ schema: S.lit(1), updated: isoTime, cards: S.map(/^fc-\d{4}:(?:tr-en|en-tr|tr-fr|fr-tr)$/, CARD_STATE), days: S.map(RE.day, S.obj({ new: S.int({ min: 0 }), reviews: S.int({ min: 0 }), again: S.int({ min: 0 }), "lapses?": S.int({ min: 0 }), "mature?": S.int({ min: 0 }), "matureLapses?": S.int({ min: 0 }), "xp?": S.int({ min: 0 }) })) });
  const SETTINGS = S.obj({ schema: S.lit(1), dailyGoal: S.oneOfLit([10, 20, 30, 50]), newPerDay: S.int({ min: 0, max: 100 }), reviewsPerDay: S.int({ min: 10, max: 9999 }), directions: S.arr(S.oneOfLit(["tr-en", "en-tr"]), { min: 1, max: 2, unique: true }), "directionsFr?": S.arr(S.oneOfLit(["tr-fr", "fr-tr"]), { min: 1, max: 2, unique: true }), dayStartHour: S.int({ min: 0, max: 23 }), tts: S.bool(), ttsRate: S.num({ min: 0.5, max: 1.2 }), keyboardBar: S.bool(), unlockAll: S.bool(), onlyTaughtWords: S.bool() });
  SCHEMA.progress = S.obj({ app: S.lit("gregoiremaillard.com/turkish"), schema: S.lit(1), exported: isoTime, course: COURSE_PROGRESS, cards: CARDS_PROGRESS, settings: SETTINGS });

  // The Culture page (PROJECT.md 5.11 timeline.json, 5.12 regions.json)
  SCHEMA.timeline = S.obj({
    eras: S.arr(S.obj({ id: S.str({ re: RE.slug }), title: TL, dates: TL, from: nullable(S.int()), to: nullable(S.int()), intro: T.rich }), { min: 1 }),
    events: S.arr(S.obj({
      id: S.str({ re: RE.culture }), year: nullable(S.int()), "end?": S.int(), date: TL, text: T.rich, "legend?": S.lit(true),
      provinces: S.arr(S.str({ re: PROVINCE }), { unique: true }), "abroad?": TL,
      "place?": S.obj({ name: TL, lat: S.num({ min: -90, max: 90 }), lon: S.num({ min: -180, max: 180 }) }),
    }), { min: 1 }),
  });
  SCHEMA.regions = S.obj({
    source: S.obj({ title: TL, publisher: TL, version: T.plain, url: S.str({ re: RE.url }), file: S.str({ re: RE.url }), licence: TL, credit: TL }),
    grouping: S.obj({ title: TL, publisher: TL, url: S.str({ re: RE.url }), note: TL }),
    method: TL,
    bbox: S.tuple([S.num({ min: -180, max: 180 }), S.num({ min: -90, max: 90 }), S.num({ min: -180, max: 180 }), S.num({ min: -90, max: 90 })]),
    regions: S.arr(S.obj({ id: S.oneOfLit(REGION_IDS), [L]: TL, tr: T.tr, provinces: S.arr(S.str({ re: PROVINCE }), { min: 1, unique: true }), shape: SHAPE }), { min: 1, max: 7 }),
    provinces: S.arr(S.obj({ id: S.str({ re: PROVINCE }), name: T.tr, region: S.oneOfLit(REGION_IDS), shape: SHAPE }), { min: 1, max: 81 }),
  });

  // The TYS practice test (PROJECT.md 5.13, 6.8, 7.9). TYS: the official test's minutes per section, points and task
  // points, which the practice keeps in proportion.
  const studyRef = S.str({ re: /^(?:(?:a1|a2|b1|b2|c1|c2)-u\d{2}|gp-[a-z0-9]+(?:-[a-z0-9]+)*)$/ });
  const trCell = S.str({ empty: true, text: "trCell" });
  const EXAM_ITEM = S.obj({
    type: S.oneOfLit(["tf", "mcq", "gap", "match"]), "q?": T.tr, "options?": S.arr(T.tr, { min: 3, max: 5 }),
    answer: (v, p, cx) => { if (typeof v !== "boolean" && !(Number.isInteger(v) && v >= 0)) cx.err(p, "expected true, false or an option index"); },
    explain: T.rich, "review?": S.arr(studyRef, { min: 1, max: 3, unique: true }),
  });
  const EXAM_TEXT = S.obj({
    kind: TL, task: T.rich, "title?": T.tr, "text?": T.trRich, "lines?": S.arr(S.obj({ who: T.tr, tr: T.tr }), { min: 2 }),
    "prep?": S.int({ min: 10, max: 60 }), "choices?": S.arr(T.tr, { min: 3, max: 6 }), items: S.arr(EXAM_ITEM, { min: 1, max: 6 }),
  });
  const EXAM_TASK = S.obj({
    kind: TL, points: S.int({ min: 1, max: 25 }), task: T.rich, "prompt?": T.trRich,
    "table?": S.obj({ caption: T.tr, head: S.arr(trCell, { min: 2 }), rows: S.arr(S.arr(trCell, { min: 2 }), { min: 1 }) }),
    "questions?": S.arr(T.tr, { min: 1, max: 4 }), "words?": S.tuple([S.int({ min: 10, max: 500 }), S.int({ min: 10, max: 500 })]),
    "prep?": S.int({ min: 5, max: 120 }), "speak?": S.int({ min: 10, max: 300 }), models: S.arr(T.trRich, { min: 1, max: 4 }),
  });
  SCHEMA.exam = S.obj({
    id: S.str({ re: /^tys-\d+$/ }), exam: S.lit("tys"), title: TL, intro: T.rich, minutes: S.num({ min: 5, max: 180 }),
    format: S.obj({ source: TL, url: S.str({ re: RE.url }), checked: S.str({ re: RE.day }) }),
    scale: S.obj({ source: TL, url: S.str({ re: RE.url }), skillMin: S.num({ min: 0, max: 25 }), bands: S.arr(S.obj({ level: S.oneOfLit(["B2", "C1", "C2"]), min: S.num({ min: 0, max: 100 }) }), { min: 1, max: 3 }) }),
    sections: S.arr(S.obj({
      skill: S.oneOfLit(SKILLS), minutes: S.num({ min: 1, max: 60 }), points: S.int({ min: 1, max: 100 }), intro: T.rich,
      review: S.arr(studyRef, { min: 1, max: 6, unique: true }),
      parts: S.arr(S.when(x => x && typeof x === "object" && "items" in x, EXAM_TEXT, EXAM_TASK), { min: 1, max: 4 }),
      "rubric?": S.arr(S.obj({ name: TL, bands: S.arr(T.rich, { min: 4, max: 4 }) }), { min: 3, max: 5 }),
    }), { min: 4, max: 4 }),
  });

  // The dialogue simulator (PROJECT.md 5.14, 6.9, 7.10)
  const register = S.oneOfLit(["sen", "siz"]);
  const dlgId = S.str({ re: RE.slug });
  const DLG_REPLY = S.obj({
    tr: T.tr, [L]: TL, "accept?": S.arr(T.plain, { min: 1 }), "register?": register, ok: S.bool(), "why?": T.rich,
    "next?": dlgId, "react?": S.obj({ tr: T.tr, [L]: TL }),
  });
  SCHEMA.dialogue = S.obj({
    id: S.str({ re: RE.dialogue }), level: S.oneOfLit(DLG_LEVELS), order: S.int({ min: 1, max: 20 }), after: S.str({ re: RE.unit }),
    title: TL, titleTr: T.tr, setting: T.rich, goal: TL, minutes: S.int({ min: 2, max: 8 }),
    cast: S.arr(S.obj({ id: dlgId, name: T.tr, role: TL, register, why: T.rich, "pitch?": S.num({ min: 0.6, max: 1.4 }) }), { min: 1, max: 4 }),
    start: dlgId,
    nodes: S.arr(S.obj({
      id: dlgId, who: dlgId, tr: T.tr, [L]: TL, "note?": T.rich,
      "turn?": S.obj({ prompt: TL, "to?": dlgId, replies: S.arr(DLG_REPLY, { min: 2, max: 4 }) }), "next?": dlgId, "end?": TL,
    }), { min: 2 }),
    phrases: S.arr(S.obj({ tr: T.tr, [L]: TL, "note?": T.rich }), { min: 4, max: 8 }),
    review: S.arr(studyRef, { min: 1, max: 4, unique: true }),
  });

  return SCHEMA;
}
const SCHEMA = schemaSet("en"), SCHEMA_FR = schemaSet("fr");
const SCHEMA_FR_APP = schemaSet("fr", 1015);   // the app's 15 extra cards, ranks 1001–1015 (FR.md 14.2; FR-FC-2)

// Runs a schema, then the text checks it collected. Returns true when the structure is valid.
function validate(kind, value, file, cx0 = {}) {
  let ok = true;
  const cx = { file, examples: !!cx0.examples, lang: cx0.lang || "en", text: [], err: (p, m) => { ok = false; err(at(cx, p), m); } };
  (cx0.schema || SCHEMA)[kind](value, "", cx);
  for (const [k, s, p] of cx.text) {
    const w = at(cx, p);
    if (k === "plain") { hygiene(s, w); rawMarkup(s, w); }
    else if (k === "cell") hygiene(s, w);
    else if (k === "mono") hygiene(s, w, { spaces: true });
    else if (k === "tr") { hygiene(s, w); checkTr(s, w); rawMarkup(s, w); }
    else if (k === "en") { hygiene(s, w); checkEnText(s, w); rawMarkup(s, w); }
    else if (k === "fr") { hygiene(s, w); checkFrText(s, w); rawMarkup(s, w); }
    else if (k === "rich") { hygiene(s, w); checkRich(s, w, cx); }
    else if (k === "trRich") { hygiene(s, w, { multiline: true }); checkTrRich(s, w, cx); }
    else if (k === "seg") { hygiene(s, w); checkSeg(s, w); }
    else if (k === "trCell") { hygiene(s, w); checkTr(s, w, { sentence: false }); }
  }
  return ok;
}

// ─────────────────────────── registry: turkish/CURRICULUM.md ───────────────────────────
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
        if (REG.levels.has(id)) err(w, `level ${m[1]} is defined twice`);
        level = { id, cefr: m[1], title: m[2].trim(), units: [], line: ln };
        REG.levels.set(id, level);
      } else level = null;
      return;
    }
    if (/^#### /.test(line)) {
      finishUnit(); inGrammar = false;
      m = line.match(/^#### ((?:a1|a2|b1|b2|c1|c2)-u(\d{2})) · (.+?)(?: · (.+))?$/);
      if (!m) { err(w, "unit heading must read “#### a1-u01 · English title · Turkish tagline”"); unit = null; return; }
      if (!level) { err(w, `${m[1]} is not under a level heading`); unit = null; return; }
      if (levelOf(m[1]) !== level.id) err(w, `${m[1]} sits under level ${level.cefr}`);
      if (REG.units.has(m[1])) err(w, `unit ${m[1]} is defined twice`);
      const order = Number(m[2]);
      if (order !== level.units.length + 1) err(w, `${m[1]} should be number ${pad2(level.units.length + 1)} in ${level.cefr}`);
      unit = { id: m[1], level: level.id, order, title: m[3].trim(), titleTr: (m[4] || "").trim(), points: [], labels: [], interlude: null, interludeLine: "", batch: null, line: ln };
      if (!unit.titleTr) err(w, `${m[1]} has no Turkish tagline`);
      else checkTr(unit.titleTr, w);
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
const C = { levels: new Map(), units: new Map(), lessons: new Map(), grammar: new Map(), culture: new Map(), cardFiles: new Map(), cards: new Map(), exams: new Map(), dialogues: new Map(), files: [], timeline: null, regions: null };
const ROOT_FILES = { "timeline.json": "timeline", "regions.json": "regions" };   // beside index.json (PROJECT.md 5.11, 5.12)
const deferred = [];
const DIRS = { levels: "level", units: "unit", lessons: "lesson", grammar: "grammar", culture: "culture", flashcards: "flashcards", exams: "exam", dialogues: "dialogue" };

function loadContent() {
  if (!fs.existsSync(DATA)) return;
  for (const name of fs.readdirSync(DATA).sort()) {
    if (name.startsWith(".")) continue;
    const full = path.join(DATA, name);
    if (fs.statSync(full).isDirectory()) {
      if (name === "fr" || name === "i18n") continue;   // the French tree and the interface strings: --lang fr (FR.md 4.4, 5.1)
      if (!(name in DIRS)) { err(rel(full), "unexpected folder"); continue; }
      for (const f of fs.readdirSync(full).sort()) {
        if (f.startsWith(".")) continue;
        const fp = path.join(full, f);
        if (!f.endsWith(".json") || fs.statSync(fp).isDirectory()) { err(rel(fp), "unexpected file"); continue; }
        loadFile(DIRS[name], fp);
      }
    } else if (name in ROOT_FILES) loadFile(ROOT_FILES[name], full);
    else if (name !== "index.json") err(rel(full), "unexpected file");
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
  if (kind === "timeline" || kind === "regions") { C[kind] = { v, file: label, ok }; return; }
  const expect = { level: base, unit: base, lesson: base, grammar: `${base}-grammar`, culture: `${base}-culture`, exam: base, dialogue: base }[kind];
  if (kind !== "flashcards" && id !== expect) { err(label, `id “${id}” should be “${expect}” to match the file name`); return; }
  const rec = { v, file: label, ok };
  if (kind === "level") C.levels.set(id, rec);
  else if (kind === "unit") C.units.set(id, rec);
  else if (kind === "lesson") C.lessons.set(id, rec);
  else if (kind === "grammar") C.grammar.set(unitOf(id), rec);
  else if (kind === "culture") C.culture.set(unitOf(id), rec);
  else if (kind === "exam") C.exams.set(id, rec);
  else if (kind === "dialogue") C.dialogues.set(id, rec);
  else if (kind === "flashcards") {
    const m = base.match(/^fc-(\d{4})-(\d{4})$/);
    if (!m) { err(label, "flashcard files are named fc-NNNN-NNNN.json after their rank range"); return; }
    rec.range = [Number(m[1]), Number(m[2])];
    C.cardFiles.set(label, rec);
  }
}

// ─────────────────────────── semantic checks ───────────────────────────
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sizeTargets = lv => (lv === "c1" || lv === "c2"
  ? { lessons: 3, exMin: 5, exMax: 14, types: 3 }
  : { lessons: 4, exMin: 8, exMax: 16, types: 4 });

function checkLevel(rec) {
  const { v, file } = rec, r = REG.levels.get(v.id);
  if (!r) return;
  if (v.cefr !== r.cefr) err(file, `cefr should be ${r.cefr}`);
  if (v.title !== r.title) err(file, `title “${v.title}” differs from CURRICULUM.md “${r.title}”`);
  if (!same(v.units, r.units)) err(file, `units differ from CURRICULUM.md (${r.units.join(", ")})`);
}

function checkUnit(rec, cx) {
  const { v, file } = rec, r = REG.units.get(v.id);
  if (!r) { err(file, `${v.id} is not in CURRICULUM.md`); return; }
  if (v.level !== r.level) err(file, `level should be ${r.level}`);
  if (v.order !== r.order) err(file, `order should be ${r.order}`);
  if (v.title !== r.title) err(file, `title “${v.title}” differs from CURRICULUM.md “${r.title}”`);
  if (v.titleTr !== r.titleTr) err(file, `titleTr “${v.titleTr}” differs from CURRICULUM.md “${r.titleTr}”`);
  if (!same(v.grammarPoints, r.points)) err(file, `grammarPoints differ from CURRICULUM.md: ${r.points.join(", ")}`);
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
    if (lvi >= 3 && !all.some(e => e.type === "open")) warn(file, "units from B2 on need at least one open exercise");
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
  if (!REG.units.has(unitId)) { err(file, `unit ${unitId} is not in CURRICULUM.md`); return; }
  if (unitOf(v.id) !== unitId) err(file, `id ${v.id} does not belong to unit ${unitId}`);
  if (v.order !== Number(v.id.slice(-2))) err(file, `order should be ${Number(v.id.slice(-2))}, the number in its id`);
  checkPointsUsable(v.points, unitId, `${file} › points`);
  if (v.intro && v.intro.see) checkPointsUsable([v.intro.see], unitId, `${file} › intro.see`);
  if (!cx.examples) {
    const u = C.units.get(unitId);
    if (!u) err(file, `unit file units/${unitId}.json is missing or does not list this lesson`);
    else if (u.ok && !u.v.lessons.includes(v.id)) err(file, `units/${unitId}.json does not list this lesson`);
    v.vocab.forEach((w, i) => { if (w.card) deferred.push(() => { if (!C.cards.has(w.card)) err(`${file} › vocab[${i}].card`, `unknown flashcard ${w.card}`); }); });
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
  // lesson mix (warnings)
  const lv = levelOf(unitId), tg = sizeTargets(lv), lvi = LEVELS.indexOf(lv);
  const ex = v.exercises;
  if (ex.length < tg.exMin || ex.length > tg.exMax) warn(file, `${ex.length} exercises; aim for ${lv === "c1" || lv === "c2" ? "6–12" : "10–14"}`);
  const types = new Set(ex.map(e => e.type));
  if (types.size < tg.types) warn(file, `${types.size} exercise types; use at least ${tg.types}`);
  if (lvi <= 2) {
    if (!types.has("listen")) warn(file, "A1–B1 lessons need at least one listen exercise");
    const dirs = new Set(ex.filter(e => e.type === "translate" || e.type === "wordbank").map(e => e.from));
    if (dirs.size < 2) warn(file, "A1–B1 lessons need translation in both directions (translate or wordbank, from tr and from en)");
  }
}

function checkExercise(e, w, unitId, cx) {
  checkPointsUsable(e.points, unitId, `${w}.points`);
  if (["mcq", "cloze", "conjugate", "morph"].includes(e.type) && !e.explain) err(w, `${e.type} exercises need an explain`);
  switch (e.type) {
    case "mcq": {
      if (e.answer >= e.options.length) err(`${w}.answer`, "points past the last option");
      e.options.forEach((o, i) => checkOption(o, e.optionsLang, `${w}.options[${i}]`, cx));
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
          dupes(b.options.map(o => norm(o, "tr")), `${bw}.options`);
          filled = filled.replace("___", b.options[b.answer] ?? "");
        } else {
          checkAccept(b.accept, "tr", bw, b.reject, e.diacritics || "strict");
          filled = filled.replace("___", b.accept[0] ?? "");
        }
      });
      if (n === e.blanks.length) checkTr(filled, `${w}.text (with answers filled in)`);
      break;
    }
    case "translate": {
      const to = e.from === "tr" ? "en" : "tr";
      checkText(e.prompt, e.from, `${w}.prompt`);
      checkAccept(e.accept, to, w, e.reject, e.diacritics || "lenient");
      if (norm(e.prompt, e.from) === norm(e.accept[0], to)) warn(`${w}.prompt`, "prompt and answer are identical");
      break;
    }
    case "wordbank": {
      const to = e.from === "tr" ? "en" : "tr";
      checkText(e.prompt, e.from, `${w}.prompt`);
      checkText(e.text, to, `${w}.text`);
      [...e.answer, ...e.distractors].forEach((t, i) => {
        if (/\s/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains a space; tiles are single words`);
        if (/[.,!?;:…"“”]/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains punctuation`);
        checkText(t, to, `${w}.tiles`, { sentence: false });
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
      dupes(e.pairs.map(p => norm(p[0], "tr")), `${w}.pairs (Turkish side)`);
      dupes(e.pairs.map(p => norm(p[1], "en")), `${w}.pairs (English side)`);
      break;
    }
    case "listen": {
      if (e.mode === "type") {
        if ("options" in e || "answer" in e) err(w, "mode type takes no options or answer");
        checkAccept([e.tr, ...(e.accept || [])], "tr", w);
      } else {
        if (!e.options || e.answer === undefined) err(w, "mode choose needs options and answer");
        else {
          if ("accept" in e) err(w, "mode choose takes no accept");
          if (e.answer >= e.options.length) err(`${w}.answer`, "points past the last option");
          else if (e.options[e.answer] !== e.tr) err(`${w}.options`, "options[answer] must be exactly tr");
          dupes(e.options.map(o => norm(o, "tr")), `${w}.options`);
        }
      }
      break;
    }
    case "conjugate": {
      let prev = -1;
      e.cells.forEach((c, i) => {
        const k = PERSONS.indexOf(c.p);
        if (k <= prev) err(`${w}.cells[${i}]`, "persons must be unique and in the order ben, sen, o, biz, siz, onlar");
        prev = Math.max(prev, k);
        checkAccept(c.accept, "tr", `${w}.cells[${i}]`);
      });
      engineConjugate(e, w);
      break;
    }
    case "morph": {
      if (e.parts.join("") !== e.result) err(`${w}.parts`, `parts join to “${e.parts.join("")}”, not “${e.result}”`);
      e.parts.forEach((t, i) => checkTr(t, `${w}.parts[${i}]`, { sentence: false }));
      e.distractors.forEach((t, i) => {
        checkTr(t, `${w}.distractors[${i}]`, { sentence: false });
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
const words = s => (stripMarkup(s).match(/[\p{L}\d][\p{L}\d'’-]*/gu) || []).length;
function blockWords(b) {
  switch (b.type) {
    case "p": case "callout": return { en: words(b.text) };
    case "list": return { en: b.items.reduce((n, x) => n + words(x), 0) };
    case "parallel": return { tr: words(b.tr), en: words(b.en) };
    case "passage": return { tr: words(b.tr) };
    case "quote": return { tr: words(b.tr), en: words(b.en) };
    case "examples": return { tr: b.items.reduce((n, x) => n + words(x.tr), 0), en: b.items.reduce((n, x) => n + words(x.en) + words(x.note || ""), 0) };
    case "dialogue": return { tr: b.lines.reduce((n, x) => n + words(x.tr), 0), en: b.lines.reduce((n, x) => n + words(x.en), 0) };
    case "table": return { en: b.rows.flat().reduce((n, x) => n + words(x), 0) };
    case "paradigm": return { tr: b.rows.length * 2 };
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
          if (t === "tr") { checkTr(cell, cw, { sentence: false }); rawMarkup(cell, cw); }
          else if (t === "en") rawMarkup(cell, cw);
          else if (t === "seg") checkSeg(cell, cw);
          else if (t === "rich") checkRich(cell, cw, cx);
        });
      });
    }
    if (b.type === "examples") b.items.forEach((x, k) => { if (x.seg !== undefined) { hygiene(x.seg, `${w}.items[${k}].seg`); checkSeg(x.seg, `${w}.items[${k}].seg`, x.tr); } });
    if (b.type === "see") b.refs.forEach((r, k) => checkRef(r, `${w}.refs[${k}]`, cx));
    if (b.type === "image" && !fs.existsSync(path.join(ROOT, b.src))) err(`${w}.src`, `${b.src} does not exist`);
    if (b.type === "quote" && !b.source.trim()) err(`${w}.source`, "quotes need a source");
  });
}

function checkGrammar(rec, cx) {
  const { v, file } = rec, unitId = v.unit, r = REG.units.get(unitId);
  if (!r) { err(file, `unit ${unitId} is not in CURRICULUM.md`); return; }
  if (v.id !== `${unitId}-grammar`) err(file, `id should be ${unitId}-grammar`);
  if (v.title !== r.title) err(file, `title “${v.title}” should be the unit title “${r.title}”`);
  let prev = -1;
  const seen = new Set();
  v.sections.forEach((s, i) => {
    const w = `${file} › sections[${i}]`;
    const k = r.points.indexOf(s.point);
    if (k < 0) { err(`${w}.point`, `${s.point} is not a grammar point of ${unitId} (${r.points.join(", ")})`); return; }
    if (seen.has(s.point)) err(`${w}.point`, `${s.point} has two sections`);
    else if (k < prev) err(`${w}.point`, "sections must follow the CURRICULUM.md order of grammar points");
    seen.add(s.point); prev = Math.max(prev, k);
    checkBlocks(s.blocks, `${w}.blocks`, cx);
    if (!s.blocks.some(b => ["examples", "paradigm", "table", "dialogue"].includes(b.type))) warn(w, "section has no examples, paradigm or table");
  });
  if (!cx.examples) {
    const missing = r.points.filter(p => !seen.has(p));
    if (missing.length) err(file, `no section for ${missing.join(", ")}`);
    if (!C.units.has(unitId)) err(file, `unit file units/${unitId}.json is missing`);
    const n = [v.intro, ...v.summary].reduce((a, x) => a + words(x), 0) + v.sections.flatMap(s => s.blocks).reduce((a, b) => { const c = blockWords(b); return a + (c.en || 0) + (c.tr || 0); }, 0);
    const [lo, hi] = LEVELS.indexOf(r.level) <= 1 ? [700, 3000] : [900, 3500];
    if (n < lo || n > hi) warn(file, `about ${n} words; aim for ${LEVELS.indexOf(r.level) <= 1 ? "900–2,000" : "1,200–2,500"}`);
  }
}

function checkCulture(rec, cx) {
  const { v, file } = rec, unitId = v.unit, r = REG.units.get(unitId);
  if (!r) { err(file, `unit ${unitId} is not in CURRICULUM.md`); return; }
  if (v.id !== `${unitId}-culture`) err(file, `id should be ${unitId}-culture`);
  if (v.title !== r.interlude) err(file, `title “${v.title}” differs from CURRICULUM.md “${r.interlude}”`);
  const lvi = LEVELS.indexOf(r.level);
  const fmt = lvi <= 1 ? "en" : lvi === 2 ? "parallel" : "tr";
  if (v.format !== fmt) warn(file, `format “${v.format}”; interludes at ${CEFR[r.level]} are “${fmt}”`);
  checkBlocks(v.blocks, `${file} › blocks`, cx);
  (v.questions || []).forEach((q, i) => {
    if (q.answer >= q.options.length) err(`${file} › questions[${i}].answer`, "points past the last option");
    q.options.forEach((o, j) => checkOption(o, q.optionsLang, `${file} › questions[${i}].options[${j}]`, cx));
  });
  if (v.sources.length < 2) warn(file, "history and archaeology interludes need at least two sources");
  v.sources.forEach((s, i) => { if (!s.url) warn(`${file} › sources[${i}]`, "add a URL so the fact can be checked"); });
  if (!cx.examples) {
    if (!C.units.has(unitId)) err(file, `unit file units/${unitId}.json is missing`);
    let tr = 0, en = 0;
    for (const b of v.blocks) { const c = blockWords(b); tr += c.tr || 0; en += c.en || 0; }
    const n = v.format === "en" ? en : v.format === "tr" ? tr : Math.min(tr, en);
    const [lo, hi] = v.format === "en" ? [250, 900] : v.format === "parallel" ? [200, 700] : [250, 1200];
    if (n < lo || n > hi) warn(file, `about ${n} ${v.format === "parallel" ? "words per language" : "words"}; see PROJECT.md 7.7 for the target`);
  }
}

// ── the Culture page: regions.json (5.12) and timeline.json (5.11) ──
// A province's or region's shape: [lon, lat] rings. Ray casting for "inside", and the distance in km to the
// nearest edge (equirectangular around the point, fine at this scale) for the tolerance of simplified borders.
function inShape(shape, lon, lat) {
  let inside = false;
  for (const poly of shape) for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
function kmToShape(shape, lon, lat) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
  let best = Infinity;
  for (const poly of shape) for (const ring of poly) for (let i = 1; i < ring.length; i++) {
    const ax = (ring[i - 1][0] - lon) * kx, ay = (ring[i - 1][1] - lat) * ky, bx = (ring[i][0] - lon) * kx, by = (ring[i][1] - lat) * ky;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
function checkRegions(rec, cx) {
  const { v, file } = rec;
  const [w, south, e, north] = v.bbox;
  if (!(w < e && south < north)) err(`${file} › bbox`, "should be west, south, east, north");
  const shapeOk = (shape, where) => shape.forEach((poly, i) => poly.forEach((ring, j) => {
    const a = ring[0], z = ring[ring.length - 1];
    if (a[0] !== z[0] || a[1] !== z[1]) err(`${where}[${i}][${j}]`, "ring is not closed (its last point should repeat the first)");
    if (ring.some(([x, y]) => x < w || x > e || y < south || y > north)) err(`${where}[${i}][${j}]`, "has a point outside bbox");
  }));
  v.regions.forEach((r, i) => shapeOk(r.shape, `${file} › regions[${i}].shape`));
  const byId = new Map();
  v.provinces.forEach((p, i) => {
    if (byId.has(p.id)) err(`${file} › provinces[${i}]`, `duplicate province ${p.id}`);
    byId.set(p.id, p);
    shapeOk(p.shape, `${file} › provinces[${i}].shape`);
    const r = v.regions.find(x => x.id === p.region);
    if (r && !r.provinces.includes(p.id)) err(`${file} › provinces[${i}]`, `${p.id} says ${p.region}, but that region doesn't list it`);
  });
  v.regions.forEach((r, i) => r.provinces.forEach(id => {
    const p = byId.get(id);
    if (!p) err(`${file} › regions[${i}]`, `lists ${id}, which has no province entry`);
    else if (p.region !== r.id) err(`${file} › regions[${i}]`, `lists ${id}, whose region is ${p.region}`);
  }));
  if (cx.examples) return;
  if (!same(v.regions.map(r => r.id), REGION_IDS)) err(`${file} › regions`, `should be the seven regions in this order: ${REGION_IDS.join(", ")}`);
  for (let n = 1; n <= 81; n++) if (!byId.has(`TR-${pad2(n)}`)) err(`${file} › provinces`, `province TR-${pad2(n)} is missing`);
  const ids = v.provinces.map(p => p.id);
  if (!same(ids, [...ids].sort())) err(`${file} › provinces`, "should be in the order of their codes");
}

// The parts of a timeline date (5.11): "1928", "about 660 BCE", "1550s", "16th century", "early 2nd century",
// "15th–16th century", "1919–1923", "about 7400–5200 BCE", "1950s–1970s". Each part → [first year, last year].
const ORD = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
function dateParts(date) {
  const bce = /\bBCE$/.test(date);
  const parts = date.replace(/\s*\bBCE$/, "").split("–");
  if (parts.length > 2) return null;
  const centuryWord = /\bcentury$/.test(parts[parts.length - 1]);
  const out = [];
  for (const raw of parts) {
    const t = raw.replace(/^(?:about|early|late|from the|mid-)\s+/, "").replace(/\s*century$/, "").trim();
    let m, lo, hi, tokens;
    if ((m = t.match(/^(\d{1,2})(st|nd|rd|th)$/)) && centuryWord) {
      const c = Number(m[1]);
      if (m[2] !== ORD(c).slice(-2)) return null;
      [lo, hi] = [(c - 1) * 100 + 1, c * 100]; tokens = [ORD(c)];
    } else if ((m = t.match(/^(\d{3,4})s$/))) { [lo, hi] = [Number(m[1]), Number(m[1]) + 9]; tokens = [m[1] + "s"]; }
    else if ((m = t.match(/^(\d{1,5})$/))) { [lo, hi] = [Number(m[1]), Number(m[1])]; tokens = [m[1]]; }
    else return null;
    if (bce) [lo, hi] = [-hi, -lo];
    out.push({ lo, hi, tokens });
  }
  return out;
}
// Everything an interlude says, for the check that a timeline date comes from it.
function interludeText(v) {
  const out = [v.kicker];
  const walk = x => { if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") Object.values(x).forEach(walk); };
  walk(v.blocks);
  return out.join(" \n ");
}
function checkTimeline(rec, cx) {
  const { v, file } = rec;
  // eras: in order, each starting the year after the previous one ends; open at both ends
  v.eras.forEach((e, i) => {
    const w = `${file} › eras[${i}]`;
    if (i === 0 && e.from !== null) err(w, "the first era starts with from: null");
    if (i > 0 && e.from === null) err(w, "only the first era has from: null");
    if (i === v.eras.length - 1 && e.to !== null) err(w, "the last era runs to today: to: null");
    if (i < v.eras.length - 1 && e.to === null) err(w, "only the last era has to: null");
    if (e.from !== null && e.to !== null && e.from > e.to) err(w, "from is after to");
    if (i > 0 && v.eras[i - 1].to !== null && e.from !== null && e.from !== v.eras[i - 1].to + 1) err(w, `should start in ${v.eras[i - 1].to + 1}, the year after the previous era ends`);
  });
  dupes(v.eras.map(e => e.id), `${file} › eras`);
  const eraOf = y => v.eras.find(e => (e.from === null || y >= e.from) && (e.to === null || y <= e.to));
  const pins = new Map();
  const regions = !cx.examples && C.regions && C.regions.ok ? new Map(C.regions.v.provinces.map(p => [p.id, p])) : null;
  v.events.forEach((ev, i) => {
    const w = `${file} › events[${i}] (${ev.id})`;
    // year, end and date agree
    if (ev.date === "Today") {
      if (ev.year !== null || ev.end !== undefined) err(w, "date “Today” goes with year: null and no end");
    } else {
      if (ev.year === null) err(w, "year: null only with date “Today”");
      else if (!eraOf(ev.year)) err(w, `year ${ev.year} is in no era`);
      if (ev.end !== undefined && ev.year !== null && ev.end <= ev.year) err(w, "end should be after year");
      const parts = dateParts(ev.date);
      if (!parts) err(w, `date “${ev.date}” is not in a shape of PROJECT.md 5.11`);
      else {
        if (parts.length === 2 && ev.end === undefined) err(w, `date “${ev.date}” is a span: give its last year in end`);
        if (parts.length === 1 && ev.end !== undefined) err(w, `end ${ev.end}, but date “${ev.date}” is not a span`);
        const inPart = (y, p) => y >= p.lo && y <= p.hi;
        if (ev.year !== null && !inPart(ev.year, parts[0])) err(w, `year ${ev.year} is not in “${ev.date}”`);
        if (ev.end !== undefined && parts[1] && !inPart(ev.end, parts[1])) err(w, `end ${ev.end} is not in “${ev.date}”`);
        // the date comes from the interlude: each year, decade or century of it appears there (or in its kicker)
        const c = !cx.examples && C.culture.get(unitOf(ev.id));
        if (c && c.ok) {
          const t = interludeText(c.v);
          for (const p of parts) for (const tok of p.tokens) {
            const n = tok.replace(/\D/g, "");
            const found = /(st|nd|rd|th)$/.test(tok)
              ? new RegExp(`(?<!\\d)${tok}\\b|(?<!\\d)${n}\\.\\s*yüzyıl`, "i").test(t)
              : new RegExp(`(?<![\\d.])${n}(?!\\d)`).test(t.replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2"));
            if (!found) warn(w, `“${tok}” of the date isn't found in the interlude: take dates from its text (PROJECT.md 5.11)`);
          }
        }
      }
    }
    const nw = words(ev.text);
    if (nw < 10 || nw > 45) warn(w, `text has ${nw} words; aim for 10–45`);
    if (ev.place && !ev.provinces.length) err(w, "a place needs the province it is in");
    if (ev.place) {
      const k = ev.place.name, at = `${ev.place.lat},${ev.place.lon}`;
      if (pins.has(k) && pins.get(k) !== at) err(w, `place “${k}” is at ${at} here and at ${pins.get(k)} elsewhere`);
      pins.set(k, at);
    }
    if (regions) {
      for (const id of ev.provinces) if (!regions.has(id)) err(w, `province ${id} is not in regions.json`);
      if (ev.place && ev.provinces.every(id => regions.has(id))) {
        const { lat, lon, name } = ev.place;
        const km = Math.min(...ev.provinces.map(id => { const s = regions.get(id).shape; return inShape(s, lon, lat) ? 0 : kmToShape(s, lon, lat); }));
        if (km > 10) err(w, `place “${name}” is ${Math.round(km)} km outside ${ev.provinces.join(", ")}`);
      }
    }
  });
  if (cx.examples) return;
  // one event per interlude of CURRICULUM.md, in course order
  const ids = v.events.map(e => e.id), want = REG.order.map(u => `${u}-culture`);
  dupes(ids, `${file} › events`);
  for (const id of want) if (!ids.includes(id)) err(`${file} › events`, `no event for ${id}`);
  for (const id of ids) if (!want.includes(id)) err(`${file} › events`, `${id} is not an interlude of CURRICULUM.md`);
  const order = ids.filter(id => want.includes(id));
  if (!same(order, want.filter(id => ids.includes(id)))) err(`${file} › events`, "should follow the course order of CURRICULUM.md");
  if (!C.regions) err(file, "needs regions.json beside it (PROJECT.md 5.12)");
}

// ── the TYS practice test (5.13): structure by skill, the official proportions (7.9), gaps, answers, links ──
function checkExam(rec, cx) {
  const { v, file } = rec;
  const close = (a, b, d) => Math.abs(a - b) <= d;
  if (!same(v.sections.map(s => s.skill), SKILLS)) { err(`${file} › sections`, `should be ${SKILLS.join(", ")}, in this order`); return; }
  const total = v.sections.reduce((n, s) => n + s.minutes, 0);
  if (!close(total, v.minutes, 1e-9)) err(`${file} › minutes`, `${v.minutes}, but the sections add up to ${total}`);
  const refOk = (r, w) => {
    if (RE.gp.test(r)) { if (!REG.points.has(r)) err(w, `unknown grammar point ${r}`); else if (!cx.examples && !C.units.has(REG.points.get(r).unit)) warn(w, `${r} is in ${REG.points.get(r).unit}, which isn't written yet: its link reads “coming soon”`); return; }
    if (!REG.units.has(r)) err(w, `unknown unit ${r}`);
    else if (!cx.examples && !C.units.has(r)) warn(w, `${r} isn't written yet: its link reads “coming soon”`);
  };
  const indexAnswers = [];
  v.sections.forEach((s, si) => {
    const w = `${file} › sections[${si}]`;
    s.review.forEach((r, k) => refOk(r, `${w}.review[${k}]`));
    if (!cx.examples) {
      if (s.points !== TYS.points) warn(`${w}.points`, `${s.points}; every skill is worth ${TYS.points} in the TYS`);
      const want = v.minutes * TYS.minutes[s.skill] / TYS.total;
      if (!close(s.minutes, want, 0.5)) warn(`${w}.minutes`, `${s.minutes}; ${s.skill} has ${TYS.minutes[s.skill]} of the TYS's ${TYS.total} minutes, so about ${Math.round(want * 2) / 2} here`);
    }
    const textual = s.skill === "reading" || s.skill === "listening";
    if (textual) {
      if (s.rubric) err(`${w}.rubric`, `${s.skill} is marked automatically: no rubric`);
      let n = 0;
      s.parts.forEach((p, pi) => {
        const pw = `${w}.parts[${pi}]`;
        if (!("items" in p)) { err(pw, `${s.skill} parts are texts with items`); return; }
        if (s.skill === "reading") {
          if (!p.text) err(pw, "a reading part needs text");
          if (p.lines || p.prep !== undefined) err(pw, "lines and prep are for listening parts");
        } else {
          if (!!p.text === !!p.lines) err(pw, "a listening part has either text (one voice) or lines (a dialogue)");
          if (p.prep === undefined) err(pw, "a listening part needs prep: the seconds to read its questions first");
          if (p.lines && new Set(p.lines.map(l => l.who)).size > 2) warn(`${pw}.lines`, "more than two speakers; the page has two pitches");
        }
        const gapItems = p.items.filter(it => it.type === "gap");
        const holes = p.text ? p.text.split("___").length - 1 : 0;
        if (p.text && /_{4,}/.test(p.text)) err(`${pw}.text`, "a gap is exactly three underscores ___");
        if (holes !== gapItems.length) err(`${pw}.text`, `${holes} gap(s) in the text but ${gapItems.length} gap item(s)`);
        if (gapItems.length && s.skill === "listening") err(pw, "gap items are for reading texts");
        if (p.choices && !p.items.some(it => it.type === "match")) err(`${pw}.choices`, "choices are for match items");
        if (p.choices) dupes(p.choices.map(o => norm(o, "tr")), `${pw}.choices`);
        p.items.forEach((it, ii) => {
          const iw = `${pw}.items[${ii}]`;
          n++;
          (it.review || []).forEach((r, k) => refOk(r, `${iw}.review[${k}]`));
          if (it.type === "tf") {
            if (typeof it.answer !== "boolean") err(`${iw}.answer`, "a tf item's answer is true (Doğru) or false (Yanlış)");
            if (!it.q) err(iw, "a tf item needs q, the statement");
            if (it.options) err(`${iw}.options`, "a tf item has no options: the page shows Doğru and Yanlış");
            return;
          }
          if (typeof it.answer !== "number") { err(`${iw}.answer`, "should be an option index"); return; }
          const opts = it.type === "match" ? p.choices : it.options;
          if (it.type === "match") { if (!p.choices) err(pw, "match items need the part's choices"); if (it.options) err(`${iw}.options`, "match items use the part's choices"); if (!it.q) err(iw, "a match item needs q"); }
          else { if (!it.options) { err(iw, `${it.type} items need options`); return; } dupes(it.options.map(o => norm(o, "tr")), `${iw}.options`); indexAnswers.push(it.answer); }
          if (it.type === "mcq" && !it.q) err(iw, "an mcq item needs q");
          if (it.type === "gap" && it.q) err(`${iw}.q`, "a gap item has no q: the page numbers the gap");
          if (opts && it.answer >= opts.length) err(`${iw}.answer`, "points past the last option");
        });
        if (p.text && holes === gapItems.length && holes) {
          let k = 0;
          const filled = p.text.replace(/___/g, () => { const it = gapItems[k++]; return (it.options && it.options[it.answer]) || ""; });
          for (const para of filled.replace(/\*\*/g, "").split("\n\n")) checkTr(para, `${pw}.text (with the gaps filled in)`);
        }
      });
      if (!cx.examples) {
        const want = TYS.items[s.skill] * s.minutes / TYS.minutes[s.skill];
        if (Math.abs(n - want) > 1.5) warn(w, `${n} items; ${TYS.items[s.skill]} items in ${TYS.minutes[s.skill]} minutes in the TYS makes about ${Math.round(want)} in ${s.minutes}`);
      }
    } else {
      if (!s.rubric) err(w, `${s.skill} needs a rubric for self-assessment`);
      if (s.parts.some(p => "items" in p)) { err(`${w}.parts`, `${s.skill} parts are tasks`); return; }
      const sum = s.parts.reduce((x, p) => x + p.points, 0);
      if (sum !== s.points) err(`${w}.parts`, `the parts' points add up to ${sum}, not ${s.points}`);
      if (!cx.examples && !same(s.parts.map(p => p.points), TYS.tasks[s.skill])) warn(`${w}.parts`, `points ${s.parts.map(p => p.points).join(" + ")}; the TYS gives ${TYS.tasks[s.skill].join(" + ")}`);
      let secs = 0;
      s.parts.forEach((p, pi) => {
        const pw = `${w}.parts[${pi}]`;
        if (p.table) p.table.rows.forEach((r, k) => { if (r.length !== p.table.head.length) err(`${pw}.table.rows[${k}]`, `${r.length} cells for ${p.table.head.length} headings`); });
        if (s.skill === "writing") {
          if (!p.words) err(pw, "a writing task needs words, the length to aim for");
          else if (p.words[0] >= p.words[1]) err(`${pw}.words`, "the range must go up");
          if (p.questions || p.prep !== undefined || p.speak !== undefined) err(pw, "questions, prep and speak are for speaking parts");
          if (!p.prompt) err(pw, "a writing task needs its prompt in Turkish");
          if (p.words && !cx.examples) p.models.forEach((m, k) => { const n = words(m); if (n < p.words[0] || n > p.words[1] * 1.15) warn(`${pw}.models[${k}]`, `${n} words; the task asks for ${p.words[0]}–${p.words[1]}`); });
        } else {
          if (p.words || p.table) err(pw, "words and table are for writing tasks");
          if (p.speak === undefined) err(pw, "a speaking part needs speak, the seconds to answer");
          if (!p.questions && !p.prompt) err(pw, "a speaking part needs questions (interactive) or a prompt (topic card)");
          if (p.questions && p.models.length !== p.questions.length) err(`${pw}.models`, "one model answer per question");
          if (p.questions && p.prep !== undefined) err(`${pw}.prep`, "questions are answered at once; prep is for a topic card");
          secs += (p.questions ? p.questions.length : 1) * (p.speak || 0) + (p.prep || 0);
        }
      });
      if (s.skill === "speaking" && !close(secs, s.minutes * 60, 30)) warn(`${w}.minutes`, `${s.minutes} minutes, but the parts' prep and speak times add up to ${secs} seconds`);
    }
  });
  const levels = v.scale.bands.map(b => b.level);
  if (!same(levels, ["B2", "C1", "C2"].filter(l => levels.includes(l)))) err(`${file} › scale.bands`, "bands go B2, C1, C2, in order");
  v.scale.bands.forEach((b, i) => { if (i && b.min <= v.scale.bands[i - 1].min) err(`${file} › scale.bands[${i}].min`, "each band starts higher than the one before"); });
  if (v.scale.skillMin > Math.min(...v.sections.map(s => s.points))) err(`${file} › scale.skillMin`, "above a section's points");
  if (indexAnswers.length >= 3 && new Set(indexAnswers).size === 1) warn(file, `every mcq and gap answer is option ${indexAnswers[0] + 1}: options aren't shuffled in a practice test, so spread the right answers`);
}

// ── the dialogue simulator (5.14, 7.10): the graph, the replies, sen and siz ──
const DLG = { minTurns: 4, maxTurns: { a1: 8, a2: 8, b1: 12, b2: 12 }, line: 25, reply: 15, note: 40 };
// Words that address someone as siz or sen (checked on trLower text): the pronoun in any case, the question
// particle with its ending, a verb in -sInIz; for sen also -(I)yorsun, -(y)AcAksIn and nasılsın, değilsin.
const SIZ_WORDS = /(?<!\p{L})(?:siz|sizin|size|sizi|sizde|sizden|sizce|sizinle|sizle)(?!\p{L})|s[ıiuü]n[ıiuü]z(?!\p{L})/u;
const SEN_WORDS = /(?<!\p{L})(?:sen|senin|sana|seni|sende|senden|sence|seninle|senle)(?!\p{L})|(?:m[ıiuü]s[ıiuü]n|yorsun|[ck][ae]ks[ıi]n|nasılsın|değilsin)(?!\p{L})/u;
function studyRefOk(r, w, cx) {
  if (RE.gp.test(r)) {
    if (!REG.points.has(r)) err(w, `unknown grammar point ${r}`);
    else if (!cx.examples && !C.units.has(REG.points.get(r).unit)) warn(w, `${r} is in ${REG.points.get(r).unit}, which isn't written yet: its link reads “coming soon”`);
    return;
  }
  if (!REG.units.has(r)) err(w, `unknown unit ${r}`);
  else if (!cx.examples && !C.units.has(r)) warn(w, `${r} isn't written yet: its link reads “coming soon”`);
}
// where a node leads: the next lines of its replies, or its own next
const outs = n => [...new Set(n.turn ? n.turn.replies.map(r => r.next).filter(Boolean) : n.next !== undefined ? [n.next] : [])];
function checkDialogue(rec, cx) {
  const { v, file } = rec;
  const u = REG.units.get(v.after);
  if (!u) err(`${file} › after`, `unknown unit ${v.after}`);
  else if (u.level !== v.level) err(`${file} › after`, `${v.after} isn't a unit of ${CEFR[v.level]}`);
  else if (!cx.examples && !C.units.has(v.after)) warn(`${file} › after`, `${v.after} isn't written yet`);
  v.review.forEach((r, k) => studyRefOk(r, `${file} › review[${k}]`, cx));
  const cast = new Map(), nodes = new Map();
  v.cast.forEach((p, i) => { if (cast.has(p.id)) err(`${file} › cast[${i}].id`, `cast id “${p.id}” is used twice`); cast.set(p.id, p); });
  v.nodes.forEach((n, i) => { if (nodes.has(n.id)) err(`${file} › nodes[${i}].id`, `node id “${n.id}” is used twice`); else nodes.set(n.id, { n, i }); });
  if (!nodes.has(v.start)) err(`${file} › start`, `no node “${v.start}”`);
  const stat = { branch: false, slip: false, consequence: false, people: new Set() };
  v.nodes.forEach((n, i) => {
    const w = `${file} › nodes[${i}]`;
    if (!cast.has(n.who)) err(`${w}.who`, `“${n.who}” isn't in the cast`);
    if ([!!n.turn, n.next !== undefined, n.end !== undefined].filter(Boolean).length !== 1) err(w, "a node has exactly one of turn, next and end");
    if (words(n.tr) > DLG.line) warn(`${w}.tr`, `${words(n.tr)} words; a line has at most ${DLG.line} (PROJECT.md 7.10)`);
    if (n.note && words(n.note) > DLG.note) warn(`${w}.note`, `${words(n.note)} words; a note has at most ${DLG.note}`);
    if (n.next !== undefined) {
      const x = nodes.get(n.next);
      if (!x) err(`${w}.next`, `no node “${n.next}”`);
      else if (x.n.who === n.who) warn(`${w}.next`, `“${n.next}” is said by the same person: make the two one line`);
      // lines linked by next must reach a turn or an end, not loop
      const chain = new Set([n.id]);
      for (let y = x; y && y.n.next !== undefined; y = nodes.get(y.n.next)) {
        if (chain.has(y.n.id)) { err(`${w}.next`, `lines linked by next loop back to “${y.n.id}”`); break; }
        chain.add(y.n.id);
      }
    }
    if (!n.turn) return;
    const t = n.turn, to = t.to || n.who, p = cast.get(to);
    if (t.to && !cast.has(t.to)) err(`${w}.turn.to`, `“${t.to}” isn't in the cast`);
    if (p) stat.people.add(p.id);
    const nexts = new Set(), seen = new Map();
    let fits = false;
    t.replies.forEach((r, k) => {
      const rw = `${w}.turn.replies[${k}]`;
      if (!r.ok && !r.why) err(rw, "a reply with ok false needs a why");
      if (r.ok && !r.next) err(rw, "a reply with ok true needs a next");
      if (r.react && r.next) err(`${rw}.react`, "react is for a reply that comes back to the same turn, without next");
      if (r.next && !nodes.has(r.next)) err(`${rw}.next`, `no node “${r.next}”`);
      if (r.ok) { if (r.next) nexts.add(r.next); if (!p || !r.register || r.register === p.register) fits = true; }
      if (p && r.register && r.register !== p.register) stat.slip = true;
      if (!r.ok && r.next) stat.consequence = true;
      if (words(r.tr) > DLG.reply) warn(`${rw}.tr`, `${words(r.tr)} words; a reply has at most ${DLG.reply}`);
      if (r.why && words(r.why) > DLG.note) warn(`${rw}.why`, `${words(r.why)} words; a why has at most ${DLG.note}`);
      // the words against the register: a pronoun, misiniz or misin, -sInIz
      const said = [r.tr, ...(r.accept || []).flatMap(a => expand(a).list || [])];
      for (const s of said) {
        const l = trLower(s), siz = SIZ_WORDS.test(l), sen = SEN_WORDS.test(l);
        if (siz === sen) continue;
        const want = siz ? "siz" : "sen";
        if (r.register !== want) { warn(rw, `“${s}” addresses someone with ${want}, but its register is ${r.register || "missing"}`); break; }
      }
      // a typed answer must point to one reply only
      for (const key of checkAccept([r.tr, ...(r.accept || [])], "tr", rw, [], "lenient").keys()) {
        if (seen.has(key)) err(rw, `“${key}” is also accepted for replies[${seen.get(key)}]: a typed answer must point to one reply`);
        else seen.set(key, k);
      }
    });
    if (!fits) err(`${w}.turn`, p ? `no ok reply addresses ${p.role} with ${p.register} (or with no form of address)` : "no ok reply");
    if (nexts.size >= 2) stat.branch = true;
  });
  // every node reached from start; from every node an end can be reached
  if (nodes.has(v.start)) {
    const reached = new Set([v.start]), stack = [v.start];
    while (stack.length) {
      const x = nodes.get(stack.pop());
      for (const nx of x ? outs(x.n) : []) if (nodes.has(nx) && !reached.has(nx)) { reached.add(nx); stack.push(nx); }
    }
    for (const [id, x] of nodes) if (!reached.has(id)) err(`${file} › nodes[${x.i}]`, `“${id}” can't be reached from start`);
  }
  const ends = new Set([...nodes.values()].filter(x => x.n.end !== undefined).map(x => x.n.id));
  for (let grew = true; grew;) {
    grew = false;
    for (const [id, x] of nodes) if (!ends.has(id) && outs(x.n).some(nx => ends.has(nx))) { ends.add(id); grew = true; }
  }
  for (const [id, x] of nodes) if (!ends.has(id)) err(`${file} › nodes[${x.i}]`, `no end can be reached from “${id}”`);
  if (cx.examples) return;
  // the mix (7.10): branching, sen and siz, consequences, and the turns on a path
  if (!stat.branch) warn(file, "no turn has two ok replies that lead to different lines: the conversation doesn't branch");
  if (!stat.slip) warn(file, "no reply uses the wrong register, so the conversation gives no feedback on sen and siz");
  if (!stat.consequence) warn(file, "no wrong reply has consequences (a next): every mistake just comes back");
  let lo = Infinity, hi = 0, steps = 0;
  const walk = (id, turns, path) => {
    if (++steps > 200000) return;
    const x = nodes.get(id);
    if (!x) return;
    if (x.n.end !== undefined) { lo = Math.min(lo, turns); hi = Math.max(hi, turns); return; }
    const t = x.n.turn ? 1 : 0;
    for (const nx of outs(x.n)) if (!path.has(nx)) { path.add(nx); walk(nx, turns + t, path); path.delete(nx); }
  };
  if (nodes.has(v.start)) walk(v.start, 0, new Set([v.start]));
  const most = DLG.maxTurns[v.level];
  if (lo < DLG.minTurns) warn(file, `a path to an end has ${lo} turn(s); aim for ${DLG.minTurns} to ${most}`);
  if (hi > most) warn(file, `a path to an end has ${hi} turns; aim for ${DLG.minTurns} to ${most} at ${CEFR[v.level]}`);
}
// every level's dialogues numbered 1, 2, 3… by order
function checkDialogueOrder() {
  const by = new Map();
  for (const rec of C.dialogues.values()) if (rec.ok) by.set(rec.v.level, [...(by.get(rec.v.level) || []), rec]);
  for (const [lv, list] of by) {
    const orders = list.map(r => r.v.order).sort((a, b) => a - b);
    orders.forEach((o, i) => {
      if (o !== i + 1) err(list.find(r => r.v.order === o).file, `order ${o}: the ${CEFR[lv]} dialogues are numbered ${list.map((_, k) => k + 1).join(", ")}, each once`);
    });
  }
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
      if (!/m[ae]k$/.test(c.tr)) err(`${w}.tr`, "verbs are given as infinitives in -mak or -mek");
      if (!c.forms || !c.forms.aor) err(`${w}.forms`, "verbs need forms.aor (third person singular aorist)");
    }
    if (c.unit && !REG.units.has(c.unit)) err(`${w}.unit`, `${c.unit} is not in CURRICULUM.md`);
    if (c.unit && c.level && !c.unit.startsWith(c.level + "-")) warn(`${w}.level`, `${c.level}, but its unit ${c.unit} is in ${c.unit.slice(0, 2).toUpperCase()}; a card's level follows its unit (PROJECT.md 7.8)`);
    // does the example contain the word?
    const lemma = trLower(c.tr.split(" ")[0]);
    let stem = c.pos === "verb" ? lemma.replace(/m[ae]k$/, "") : lemma;
    if (/[pçtk]$/.test(stem)) stem = stem.slice(0, -1);
    if (stem.length >= 3) {
      const toks = trLower(c.ex.tr).split(/[^a-zçğıöşüâîû']+/);
      if (!toks.some(t => t.replace(/'/g, "").startsWith(stem.replace(/'/g, "")) || t.startsWith(fold(stem)))) warn(`${w}.ex.tr`, `example does not seem to contain “${c.tr}”`);
    }
  });
  if (!cx.examples) {
    const want = v.range[1] - v.range[0] + 1;
    if (v.cards.length !== want) warn(file, `${v.cards.length} of ${want} cards so far`);
  }
}

// scripts/turkish/wordlist.tsv (PROJECT.md 7.8): the ranked 1,000 lemmas that every flashcard batch follows
function loadWordlist() {
  if (!fs.existsSync(WORDLIST)) return null;
  const label = rel(WORDLIST);
  const raw = fs.readFileSync(WORDLIST, "utf8");
  if (raw.charCodeAt(0) === 0xfeff) err(label, "starts with a byte-order mark");
  if (raw !== raw.normalize("NFC")) err(label, "text is not NFC-normalized");
  if (/\r/.test(raw)) err(label, "use LF line endings");
  const lines = raw.split("\n");
  if (lines[lines.length - 1] === "") lines.pop(); else err(label, "must end with a newline");
  if (lines[0] !== "rank\tlemma\tpos") err(label, "the first line must be the header: rank, lemma, pos (tab-separated)");
  const list = new Map(), seen = new Map();
  lines.slice(1).forEach((line, i) => {
    const where = `${label}:${i + 2}`, rank = i + 1;
    const f = line.split("\t");
    if (f.length !== 3) { err(where, "needs exactly three tab-separated fields: rank, lemma, pos"); return; }
    const [r, lemma, pos] = f;
    if (r !== String(rank)) err(where, `rank should be ${rank}`);
    if (!POS.includes(pos)) err(where, `“${pos}” is not a part of speech of PROJECT.md 5.1`);
    if (!lemma || lemma !== lemma.trim() || / {2,}/.test(lemma)) err(where, "empty lemma or stray spaces");
    if (pos === "verb" && !/m[ae]k$/.test(lemma)) err(where, "verbs are given as infinitives in -mak or -mek");
    if (/[A-ZÇĞİÖŞÜ]/.test(lemma)) err(where, "lemmas are lowercase (no proper nouns in the deck)");
    const key = `${trLower(lemma)}|${pos}`;
    if (seen.has(key)) err(where, `“${lemma}” (${pos}) is also rank ${seen.get(key)}`);
    seen.set(key, rank);
    list.set(rank, { lemma, pos });
  });
  if (list.size !== 1000) warn(label, `${list.size} lemmas; the deck has 1,000`);
  return list;
}

function checkCardsGlobal() {
  const wl = loadWordlist();
  if (wl) for (const { c, file } of C.cards.values()) {
    const w = wl.get(c.rank);
    if (!w) err(file, `${c.id}: rank ${c.rank} is not in ${rel(WORDLIST)}`);
    else if (w.lemma !== c.tr || w.pos !== c.pos) err(file, `${c.id}: rank ${c.rank} is “${w.lemma}” (${w.pos}) in ${rel(WORDLIST)}, not “${c.tr}” (${c.pos})`);
  }
  const seen = new Map();
  for (const { c, file } of C.cards.values()) {
    const key = `${trLower(c.tr)}|${c.pos}|${c.sense || 1}`;
    if (seen.has(key)) err(file, `“${c.tr}” (${c.pos}) appears twice (${c.id} and ${seen.get(key)}); give one of them a sense`);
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
        const o = { id: uid, title: u.title, titleTr: u.titleTr, batch: u.batch, status: uf && uf.ok ? "ready" : "planned", interlude: u.interlude, points: u.points };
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
  const cardFiles = [...C.cardFiles.keys()].sort().map(f => f.replace(/^assets\/data\/turkish\//, ""));
  return {
    version: h.digest("hex").slice(0, 10),
    levels,
    points,
    flashcards: { files: cardFiles, count: C.cards.size },
    counts: { units: [...C.units.values()].filter(u => u.ok).length, lessons: nLessons, exercises: nEx, cards: C.cards.size },
    dialogues: [...C.dialogues.values()].filter(r => r.ok)
      .sort((a, b) => LEVELS.indexOf(a.v.level) - LEVELS.indexOf(b.v.level) || a.v.order - b.v.order)
      .map(({ v }) => ({ id: v.id, level: v.level, order: v.order, title: v.title, titleTr: v.titleTr, minutes: v.minutes, after: v.after,
                         cast: v.cast.map(p => ({ role: p.role, register: p.register })) })),
  };
}

// JSON with 2-space indent, short arrays of strings or numbers kept on one line (smaller, readable diffs)
function pretty(v) {
  return JSON.stringify(v, null, 2).replace(/\[\n\s+((?:(?:"[^"\n]*"|-?[\d.]+),\n\s+)*(?:"[^"\n]*"|-?[\d.]+))\n\s+\]/g, (m, inner) => {
    const one = "[" + inner.split(/,\n\s+/).join(", ") + "]";
    return one.length <= 160 ? one : m;
  });
}

// ─────────────────────────── the French edition (turkish/FR.md 14) ───────────────────────────
// --lang fr: the French tree assets/data/turkish/fr/ with the schema rules above (its learner-language key is fr, FR.md
// 5.2), then its parity with the English files (14.2: the same IDs, types and counts, identical Turkish, the French
// registry's titles), the interface strings (i18n/fr.json against en.json) and French typography (14.3, warnings).
// --sync copies the Turkish of the English files into the French ones; --fix applies the typography of the style guide
// (FR.md 15) to the French text. The checks common to both courses are in scripts/courses/fr-text.mjs (FR.md 4.5).
const FR_DATA = path.join(DATA, "fr"), I18N = path.join(DATA, "i18n"), FR_SPEC = path.join(ROOT, "turkish/FR.md");
const APP_CARDS = path.join(ROOT, "app/content/fc-1001-1015.json"), APP_CARDS_FR = path.join(ROOT, "app/content/fr/fc-1001-1015.json");
const CF = { levels: new Map(), units: new Map(), lessons: new Map(), grammar: new Map(), culture: new Map(), cardFiles: new Map(), cards: new Map(), exams: new Map(), dialogues: new Map(), files: [], timeline: null, regions: null, app: null };
const FREG = { levels: new Map(), units: new Map(), batches: new Map() };   // FR.md 17.1 titles, 17.2 batches
const FSTAT = { keys: 0, strings: 0, synced: [], unplaced: [], fixed: [] };
const isFr = where => /^(?:assets\/data\/turkish\/(?:fr|i18n)\/|app\/content\/fr\/|turkish\/FR\.md|French batch|--batch)/.test(where);
const LANG_FR = x => (x === "en" ? "fr" : x);   // a language value of an English file, as its French file has it
const short = v => { const s = JSON.stringify(v); return s === undefined ? "nothing" : s.length > 70 ? s.slice(0, 67) + "…" : s; };
const nfc = v => JSON.stringify(v === undefined ? null : v).normalize("NFC");
const FT = makeFrText({ err, warn, hygiene, same, words, expand, norm, frSame, frAccents, frNoNe, FSTAT, rel,
  lang: "tr", units: "livres?|TL|kuruş", unitsExample: "8 h 30, 50 TL, 25 km", spec: "FR.md", live: "3.5", article: "7.3" });
const { FR_MASK, frFix, frTypo, untranslated, checkAcceptFr } = FT;

function parseFrRegistry() {
  FT.parseRegistry({ file: FR_SPEC, from: /^### 17\.1 /m, to: /^### 17\.2 /m, heading: "### 17.1 Titles", section: "17.1", levels: LEVELS, reg: REG, curriculum: "CURRICULUM.md", freg: FREG });
  // 17.2: | FR-A1-1 | a1-u01, a1-u02, a1-u03, levels/a1 |
  if (!fs.existsSync(FR_SPEC)) return;
  const text = fs.readFileSync(FR_SPEC, "utf8"), a = text.search(/^### 17\.2 /m), b = text.search(/^## 18\. /m);
  if (a < 0) { err(rel(FR_SPEC), "no section “### 17.2 French batches”"); return; }
  for (const line of text.slice(a, b > a ? b : undefined).split("\n")) {
    const m = line.match(/^\| (FR-[A-Z0-9-]+) \| ([^|]+?) \|\s*$/);
    if (m) FREG.batches.set(m[1], m[2].trim());
  }
}

// 14.3: Turkish letters in French text outside *…*, lang="tr" and the people's names of the English edition (Ayşe,
// Işıl…): French writes Istanbul, Izmir, and a Turkish keyboard's ı in a French word is a typo the learner would copy
let TR_NAMES = null;
function trNames() {
  if (TR_NAMES) return TR_NAMES;
  TR_NAMES = new Set();
  const take = s => { for (const w of String(s).match(/[\p{L}]+/gu) || []) if (/^\p{Lu}/u.test(w) && /[ğışİçöüĞŞÇÖÜ]/.test(w)) TR_NAMES.add(w); };
  for (const r of C.dialogues.values()) if (r.ok) for (const p of r.v.cast) take(p.name);
  for (const r of C.lessons.values()) if (r.ok) for (const e of r.v.exercises) {
    if ((e.type === "translate" || e.type === "wordbank") && e.from === "tr") (e.accept || []).forEach(take);
    if (e.type === "listen") take(e.en);
  }
  return TR_NAMES;
}
function trLetters(s, where) {
  const plain = String(s).replace(FR_MASK, " ");
  for (const w of plain.match(/[\p{L}’'-]*[ığşİ][\p{L}’'-]*/gu) || []) {
    const bare = w.replace(/^[’'-]+|[’'-]+$/g, "").split(/[’']/).find(x => /[ığşİ]/.test(x)) || w;
    if (trNames().has(bare)) continue;
    warn(where, `“${w}”: Turkish letters in French text (FR.md 14.3); French writes Istanbul, Izmir, and an ı for i is a typo; Turkish goes in *…*`);
    return;
  }
}
// 14.3: no new Turkish in French explanations: a *…* span is Turkish of the English edition, or a form the engine builds
let TR_WORDS = null;
function englishWords() {
  if (TR_WORDS) return TR_WORDS;
  TR_WORDS = new Set();
  const walk = v => { if (typeof v === "string") for (const x of trLower(v).match(/[\p{L}-]+/gu) || []) TR_WORDS.add(x); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  for (const m of [C.levels, C.units, C.lessons, C.grammar, C.culture, C.cardFiles, C.exams, C.dialogues]) for (const r of m.values()) walk(r.v);
  for (const r of [C.timeline, C.regions]) if (r) walk(r.v);
  try { walk(JSON.parse(fs.readFileSync(APP_CARDS, "utf8"))); } catch (e) { /* the app's cards: optional here */ }
  return TR_WORDS;
}
// a word the engine builds from one of the deck's words (FR.md 14.3: form() for every slug and person, decline()); only
// the cards whose stem starts the word are tried
const ENGINE_FORMS = new Map();
const CASES = [null, "acc", "dat", "loc", "abl", "gen", "ins"];
function engineBuilds(word) {
  const w = trLower(word);
  for (const { c } of C.cards.values()) {
    const lemma = trLower(c.tr).split(" ")[0], stem = c.pos === "verb" ? lemma.replace(/m[ae]k$/, "") : lemma;
    if (!w.startsWith(stem.slice(0, Math.max(2, Math.min(3, stem.length - 1))))) continue;
    if (!ENGINE_FORMS.has(c.id)) {
      const set = new Set(), add = t => { for (const x of trLower(t).match(/[\p{L}-]+/gu) || []) set.add(x); };
      if (c.pos === "verb") for (const f of MORPH.forms()) for (const p of PERSONS) {
        let r = null;
        try { r = MORPH.form(f.slug, c.tr, p); } catch (e) { r = null; }
        if (r && r.variants) r.variants.forEach(add);
      } else for (const pl of [false, true]) for (const poss of [null, ...PERSONS]) for (const cs of CASES) {
        try { add(MORPH.decline(lemma, { pl, poss, case: cs }).text); } catch (e) { /* not modelled */ }
      }
      ENGINE_FORMS.set(c.id, set);
    }
    if (ENGINE_FORMS.get(c.id).has(w)) return true;
  }
  return false;
}
function newTurkish(s, where) {
  for (const m of String(s).matchAll(/(?<!\*)\*([^*\n]+)\*(?!\*)/g)) {
    const ws = (trLower(m[1]).match(/[\p{L}-]+/gu) || []).filter(x => !/^-/.test(x));
    const odd = ws.filter(x => !englishWords().has(x));
    if (odd.length && odd.some(x => !engineBuilds(x))) warn(where, `*${m[1]}*: Turkish that the English edition doesn't have; quote its Turkish rather than adding to it (FR.md 14.3)`);
  }
}

// ── the French tree ──
function loadFrench() {
  if (fs.existsSync(FR_DATA)) for (const name of fs.readdirSync(FR_DATA).sort()) {
    if (name.startsWith(".")) continue;
    const full = path.join(FR_DATA, name);
    if (fs.statSync(full).isDirectory()) {
      if (!(name in DIRS)) { err(rel(full), "unexpected folder"); continue; }
      for (const f of fs.readdirSync(full).sort()) {
        if (f.startsWith(".")) continue;
        const fp = path.join(full, f);
        if (!f.endsWith(".json") || fs.statSync(fp).isDirectory()) { err(rel(fp), "unexpected file"); continue; }
        if (!fs.existsSync(path.join(DATA, name, f))) { err(rel(fp), `has no English file (${rel(path.join(DATA, name, f))}): the French tree has the English file names (FR.md 5.1)`); continue; }
        loadFrFile(DIRS[name], fp);
      }
    } else if (name in ROOT_FILES) loadFrFile(ROOT_FILES[name], full);
    else if (name !== "index.json") err(rel(full), "unexpected file");
  }
  // the app's 15 extra cards in French (FR.md 13.2, 14.2): a card file of its own
  if (fs.existsSync(APP_CARDS_FR)) loadFrFile("flashcards", APP_CARDS_FR, APP_CARDS);
}
function loadFrFile(kind, fp, enPath) {
  const label = rel(fp), raw = fs.readFileSync(fp, "utf8");
  if (!enPath) CF.files.push([label, raw]);
  if (raw.charCodeAt(0) === 0xfeff) err(label, "starts with a byte-order mark");
  let v;
  try { v = JSON.parse(raw); } catch (e) { err(label, `invalid JSON: ${e.message}`); return; }
  const base = path.basename(fp, ".json"), ok = validate(kind, v, label, { schema: enPath ? SCHEMA_FR_APP : SCHEMA_FR, lang: "fr" });
  const expect = { level: base, unit: base, lesson: base, grammar: `${base}-grammar`, culture: `${base}-culture`, exam: base, dialogue: base }[kind];
  if (expect && v && v.id !== expect) { err(label, `id “${v.id}” should be “${expect}” to match the file name`); return; }
  const rec = { v, file: label, ok, fp, en: enPath || path.join(DATA, path.relative(FR_DATA, fp)) };
  if (enPath) { CF.app = rec; if (ok) for (const c of v.cards) CF.cards.set(c.id, { c, file: label, app: true }); return; }
  if (kind === "timeline" || kind === "regions") { CF[kind] = rec; return; }
  const id = v && v.id, map = { level: CF.levels, unit: CF.units, lesson: CF.lessons, grammar: CF.grammar, culture: CF.culture, exam: CF.exams, dialogue: CF.dialogues }[kind];
  if (kind === "flashcards") { CF.cardFiles.set(label, rec); if (ok) for (const c of v.cards) CF.cards.set(c.id, { c, file: label }); }
  else if (map) map.set(kind === "grammar" || kind === "culture" ? base : id || base, rec);
}

// A walker over a French file and its English file: eq (the same value), tr (Turkish, identical after NFC; --sync
// copies it), fr (French text: typography, untranslated, Turkish letters, new Turkish; --fix rewrites it), len (the
// same number of items).
function frWalker(file, mode) {
  const W = { dirty: false };
  const at2 = p => (p ? `${file} › ${p}` : file);
  W.eq = (a, b, p, what) => {
    if (same(a, b)) return true;
    if (mode.sync) FSTAT.unplaced.push(`${at2(p)}: ${what || "value"} ${short(b)}, English ${short(a)}`);
    else err(at2(p), `${what || "value"} ${short(b)} differs from the English file's ${short(a)}`);
    return false;
  };
  W.len = (a, b, p) => W.eq((a || []).length, (b || []).length, p, "number of items") && !!a;
  W.tr = (eo, fo, k, p) => {
    const a = eo ? eo[k] : undefined, b = fo ? fo[k] : undefined;
    if (nfc(a) === nfc(b)) return;
    if (mode.sync && fo && a !== undefined) { fo[k] = JSON.parse(JSON.stringify(a)); W.dirty = true; FSTAT.synced.push(at2(p)); return; }
    if (mode.sync) { FSTAT.unplaced.push(`${at2(p)}: ${a === undefined ? "Turkish the English file doesn't have" : "no place for the English Turkish"}`); return; }
    err(at2(p), a === undefined ? `Turkish ${short(b)} that the English file doesn't have` : b === undefined ? `missing: the English file has ${short(a)} (run --sync)` : `Turkish differs from the English file: ${short(b)}, English ${short(a)} (run --sync)`);
  };
  // o.rich: Rich text (new Turkish checked); o.need: the English counterpart is required here too
  W.fr = (fo, k, ea, p, o = {}) => {
    const b = fo ? fo[k] : undefined;
    if (b === undefined) { if (o.need && ea !== undefined && !mode.sync && !mode.fix) err(at2(p), "missing: the English file has it"); return; }
    const list = Array.isArray(b) ? b : [b];
    list.forEach((s, i) => {
      if (typeof s !== "string") return;
      const pi = Array.isArray(b) ? `${p}[${i}]` : p, e = Array.isArray(ea) ? ea[i] : Array.isArray(b) ? undefined : ea;
      if (mode.fix) {
        const f = frFix(s);
        if (f !== s) { if (Array.isArray(b)) b[i] = f; else fo[k] = f; W.dirty = true; FSTAT.fixed.push(at2(pi)); }
        return;
      }
      if (mode.sync) return;
      frTypo(s, at2(pi)); untranslated(s, e, at2(pi)); trLetters(s, at2(pi));
      if (o.rich) newTurkish(s, at2(pi));
    });
  };
  return W;
}

// options and answers on the side of their language: Turkish identical, French translated and all different
function frOptions(e, f, k, lang, p, W) {
  if (lang === "tr") { W.tr(e, f, k, p); return; }
  if (W.len(e[k], f[k], p)) W.fr(f, k, e[k], p, { rich: true });
  if (!W.mode) dupes((f[k] || []).map(o => norm(o, "fr")), `${W.file} › ${p}`);
}
function frRejects(e, f, side, p, W) {
  if (side === "tr") {
    if ((e.reject || f.reject) && W.len(e.reject, f.reject, `${p}.reject`)) e.reject.forEach((r, i) => { W.tr(r, f.reject[i], "answer", `${p}.reject[${i}].answer`); W.fr(f.reject[i], "why", r.why, `${p}.reject[${i}].why`, { rich: true }); });
  } else (f.reject || []).forEach((r, i) => { W.fr(r, "answer", undefined, `${p}.reject[${i}].answer`); W.fr(r, "why", undefined, `${p}.reject[${i}].why`, { rich: true }); });
}

function parityExercise(e, f, p, W) {
  if (!W.eq(e.type, f.type, `${p}.type`, "type")) return;
  W.eq(e.points, f.points, `${p}.points`, "points"); W.eq(e.diacritics, f.diacritics, `${p}.diacritics`, "diacritics");
  W.fr(f, "hint", e.hint, `${p}.hint`, { rich: true });
  W.fr(f, "explain", e.explain, `${p}.explain`, { rich: true, need: true });
  const w = `${W.file} › ${p}`;
  switch (e.type) {
    case "mcq": {
      W.fr(f, "question", e.question, `${p}.question`, { rich: true });
      W.eq(LANG_FR(e.optionsLang), f.optionsLang, `${p}.optionsLang`, "optionsLang");
      frOptions(e, f, "options", e.optionsLang, `${p}.options`, W);
      W.eq(e.answer, f.answer, `${p}.answer`, "answer");
      if (W.eq(!!e.context, !!f.context, `${p}.context`, "context") && e.context && W.len(e.context, f.context, `${p}.context`))
        e.context.forEach((c, i) => { const q = `${p}.context[${i}]`, g = f.context[i]; W.tr(c, g, "who", `${q}.who`); W.tr(c, g, "tr", `${q}.tr`); W.fr(g, "fr", c.en, `${q}.fr`, { need: true }); });
      for (const k of Object.keys(f.why || {})) {
        if (Number(k) >= (f.options || []).length) err(`${w}.why.${k}`, "no such option");
        if (Number(k) === f.answer) err(`${w}.why.${k}`, "why is for wrong options; use explain for the right one");
        W.fr(f.why, k, (e.why || {})[k], `${p}.why.${k}`, { rich: true });
      }
      break;
    }
    case "cloze": {
      W.tr(e, f, "text", `${p}.text`); W.fr(f, "fr", e.en, `${p}.fr`);
      if (W.len(e.blanks, f.blanks, `${p}.blanks`)) e.blanks.forEach((b, i) => {
        const q = `${p}.blanks[${i}]`, g = f.blanks[i];
        if (!W.eq("options" in b, "options" in g, q, "kind of blank (options or typed)")) return;
        if ("options" in b) { W.tr(b, g, "options", `${q}.options`); W.eq(b.answer, g.answer, `${q}.answer`, "answer"); }
        else { W.tr(b, g, "accept", `${q}.accept`); frRejects(b, g, "tr", q, W); }
      });
      break;
    }
    case "translate": {
      W.eq(LANG_FR(e.from), f.from, `${p}.from`, "from");
      if (e.from === "tr") { W.tr(e, f, "prompt", `${p}.prompt`); W.fr(f, "accept", e.accept, `${p}.accept`); frRejects(e, f, "fr", p, W); if (!W.mode) checkAcceptFr(f.accept, w, f.reject); }
      else { W.fr(f, "prompt", e.prompt, `${p}.prompt`); W.tr(e, f, "accept", `${p}.accept`); frRejects(e, f, "tr", p, W); }
      break;
    }
    case "wordbank": {
      W.eq(LANG_FR(e.from), f.from, `${p}.from`, "from");
      if (e.from !== "tr") { W.fr(f, "prompt", e.prompt, `${p}.prompt`); for (const k of ["text", "answer", "distractors", "accept"]) W.tr(e, f, k, `${p}.${k}`); break; }
      W.tr(e, f, "prompt", `${p}.prompt`);
      for (const k of ["text", "answer", "distractors", "accept"]) W.fr(f, k, e[k] === undefined ? undefined : null, `${p}.${k}`);
      if (W.mode || !Array.isArray(f.answer) || !Array.isArray(f.distractors) || typeof f.text !== "string") break;
      [...f.answer, ...f.distractors].forEach(t => {
        if (/\s/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains a space; tiles are single words`);
        if (/[.,!?;:…"“”«»]/.test(t)) warn(`${w}.tiles`, `tile “${t}” contains punctuation`);
      });
      if (norm(f.text, "fr") !== norm(f.answer.join(" "), "fr")) err(`${w}.answer`, `tiles “${f.answer.join(" ")}” do not spell the text “${f.text}”`);
      const answerTiles = new Set(f.answer.map(t => norm(t, "fr")));
      for (const d of f.distractors) if (answerTiles.has(norm(d, "fr"))) err(`${w}.distractors`, `distractor “${d}” is also an answer tile`);
      const pool = [...f.answer, ...f.distractors].flatMap(t => norm(t, "fr").split(" "));   // « au » is à + le
      (f.accept || []).forEach((a, i) => {
        const left = [...pool];
        for (const tok of norm(a, "fr").split(" ")) { const j = left.indexOf(tok); if (j < 0) { err(`${w}.accept[${i}]`, `“${a}” uses “${tok}”, which is not a tile`); break; } left.splice(j, 1); }
      });
      break;
    }
    case "match": {
      if (W.len(e.pairs, f.pairs, `${p}.pairs`)) e.pairs.forEach((x, i) => { W.tr(x, f.pairs[i], 0, `${p}.pairs[${i}][0]`); W.fr(f.pairs[i], 1, x[1], `${p}.pairs[${i}][1]`); });
      if (!W.mode) dupes((f.pairs || []).map(x => norm(String(x[1]), "fr")), `${w}.pairs (French side)`);
      break;
    }
    case "listen": {   // 14.2: every field but fr identical
      for (const k of ["mode", "tr", "accept", "options", "answer"]) (k === "mode" || k === "answer" ? W.eq(e[k], f[k], `${p}.${k}`, k) : W.tr(e, f, k, `${p}.${k}`));
      W.fr(f, "fr", e.en, `${p}.fr`, { need: true });
      break;
    }
    case "conjugate": {
      W.tr(e, f, "base", `${p}.base`); W.eq(e.form, f.form, `${p}.form`, "form"); W.fr(f, "label", e.label, `${p}.label`, { rich: true });
      if (W.len(e.cells, f.cells, `${p}.cells`)) e.cells.forEach((c, i) => { W.eq(c.p, f.cells[i].p, `${p}.cells[${i}].p`, "person"); W.tr(c, f.cells[i], "accept", `${p}.cells[${i}].accept`); });
      break;
    }
    case "morph": {
      for (const k of ["base", "parts", "distractors", "result"]) W.tr(e, f, k, `${p}.${k}`);
      W.fr(f, "gloss", e.gloss, `${p}.gloss`);
      break;
    }
    case "reading": {
      W.tr(e, f, "title", `${p}.title`); W.tr(e, f, "passage", `${p}.passage`);
      frGlossary(e.glossary, f.glossary, `${p}.glossary`, W);
      W.fr(f, "translation", e.translation, `${p}.translation`, { need: true });
      if (W.len(e.questions, f.questions, `${p}.questions`)) e.questions.forEach((q, i) => parityQuestion(q, f.questions[i], `${p}.questions[${i}]`, W));
      break;
    }
    case "open": {   // 14.2: sourceLang and modelsLang follow the English ("tr" stays, "en" becomes "fr")
      W.fr(f, "task", e.task, `${p}.task`, { rich: true }); W.fr(f, "checklist", e.checklist, `${p}.checklist`, { rich: true });
      for (const [k, l] of [["source", "sourceLang"], ["models", "modelsLang"]]) {
        W.eq(LANG_FR(e[l]), f[l], `${p}.${l}`, l);
        if (e[l] === "tr") W.tr(e, f, k, `${p}.${k}`); else W.fr(f, k, e[k], `${p}.${k}`);
      }
      break;
    }
  }
}
function parityQuestion(q, g, p, W) {
  W.fr(g, "q", q.q, `${p}.q`, { rich: true }); W.fr(g, "explain", q.explain, `${p}.explain`, { rich: true, need: true });
  W.eq(LANG_FR(q.optionsLang), g.optionsLang, `${p}.optionsLang`, "optionsLang");
  frOptions(q, g, "options", q.optionsLang, `${p}.options`, W);
  W.eq(q.answer, g.answer, `${p}.answer`, "answer");
}
function frGlossary(a, b, p, W) {
  if (!W.eq(!!a, !!b, p, "glossary") || !a || !W.len(a, b, p)) return;
  a.forEach((x, i) => { W.tr(x, b[i], "tr", `${p}[${i}].tr`); W.fr(b[i], "fr", x.en, `${p}[${i}].fr`); });
  if (!W.mode) dupes(b.map(x => norm(String(x.fr), "fr")), `${W.file} › ${p} (French side)`);
}

// Guides and interludes (FR.md 6): the blocks with Turkish in them are kept, in their section and in the English order,
// with identical Turkish; the other blocks are written in French, and may be added, dropped or reordered.
const TR_BLOCKS = new Set(["examples", "paradigm", "dialogue", "parallel", "passage", "quote"]);
const trBlock = b => !!b && (TR_BLOCKS.has(b.type) || (b.type === "table" && Array.isArray(b.cols) && b.cols.some(c => c === "tr" || c === "seg")));
function parityBlocks(eb, fb, p, W) {
  const E = (eb || []).map((b, i) => [b, i]).filter(([b]) => trBlock(b)), F = (fb || []).map((b, i) => [b, i]).filter(([b]) => trBlock(b));
  W.eq(E.map(([b]) => b.type), F.map(([b]) => b.type), p, "the blocks with Turkish (examples, paradigm, dialogue, parallel, passage, quote, tables with Turkish), in order:");
  E.forEach(([b], j) => {
    if (!F[j] || F[j][0].type !== b.type) return;
    const [f, fi] = F[j], q = `${p}[${fi}]`;
    switch (b.type) {
      case "examples":
        if (W.len(b.items, f.items, `${q}.items`)) b.items.forEach((x, k) => {
          const r = `${q}.items[${k}]`, y = f.items[k];
          W.tr(x, y, "tr", `${r}.tr`); W.tr(x, y, "seg", `${r}.seg`); W.fr(y, "fr", x.en, `${r}.fr`);
          W.fr(y, "gloss", x.gloss, `${r}.gloss`); W.fr(y, "note", x.note, `${r}.note`, { rich: true });
        });
        break;
      case "paradigm":
        W.fr(f, "title", b.title, `${q}.title`, { rich: true });
        if (W.len(b.rows, f.rows, `${q}.rows`)) b.rows.forEach((x, k) => { W.eq(x.p, f.rows[k].p, `${q}.rows[${k}].p`, "person"); W.tr(x, f.rows[k], "tr", `${q}.rows[${k}].tr`); W.fr(f.rows[k], "fr", x.en, `${q}.rows[${k}].fr`, { need: true }); });
        break;
      case "dialogue":
        if (W.len(b.lines, f.lines, `${q}.lines`)) b.lines.forEach((x, k) => { W.tr(x, f.lines[k], "who", `${q}.lines[${k}].who`); W.tr(x, f.lines[k], "tr", `${q}.lines[${k}].tr`); W.fr(f.lines[k], "fr", x.en, `${q}.lines[${k}].fr`); });
        break;
      case "parallel": W.tr(b, f, "tr", `${q}.tr`); W.fr(f, "fr", b.en, `${q}.fr`); break;
      case "passage": W.tr(b, f, "tr", `${q}.tr`); frGlossary(b.glossary, f.glossary, `${q}.glossary`, W); break;
      case "quote": W.tr(b, f, "tr", `${q}.tr`); W.fr(f, "fr", b.en, `${q}.fr`); W.fr(f, "source", b.source, `${q}.source`); W.eq(b.pd, f.pd, `${q}.pd`, "pd"); break;
      case "table": {
        if (!W.eq(b.cols.map(LANG_FR), f.cols, `${q}.cols`, "cols")) break;
        W.fr(f, "caption", b.caption, `${q}.caption`, { rich: true }); W.fr(f, "head", b.head, `${q}.head`, { rich: true });
        if (W.len(b.rows, f.rows, `${q}.rows`)) b.rows.forEach((row, r) => b.cols.forEach((c, k) => {
          const cp = `${q}.rows[${r}][${k}]`;
          if (c === "tr" || c === "seg") W.tr(row, f.rows[r], k, cp); else W.fr(f.rows[r], k, row[k], cp, { rich: c === "rich" });
        }));
        break;
      }
    }
  });
  (fb || []).forEach((f, i) => { if (!trBlock(f)) proseBlock(f, `${p}[${i}]`, W); });
}
function proseBlock(b, q, W) {
  if (!b || typeof b !== "object") return;
  if (b.type === "p" || b.type === "callout" || b.type === "see") W.fr(b, "text", undefined, `${q}.text`, { rich: true });
  if (b.type === "callout" || b.type === "rule") W.fr(b, b.type === "rule" ? "label" : "title", undefined, `${q}.${b.type === "rule" ? "label" : "title"}`);
  if (b.type === "list") W.fr(b, "items", undefined, `${q}.items`, { rich: true });
  if (b.type === "image") { W.fr(b, "alt", undefined, `${q}.alt`); W.fr(b, "caption", undefined, `${q}.caption`, { rich: true }); W.fr(b, "credit", undefined, `${q}.credit`); }
  if (b.type === "table") { W.fr(b, "caption", undefined, `${q}.caption`, { rich: true }); W.fr(b, "head", undefined, `${q}.head`, { rich: true }); }
}

// 14.3: a reply's French addresses with tu while its register is siz, or with vous while it is sen
const FR_TU = /(?<![\p{L}])(?:tu|te|t’|t'|toi|ton|ta|tes)(?![\p{L}])/iu, FR_VOUS = /(?<![\p{L}])(?:vous|votre|vos)(?![\p{L}])/iu;
function frRegister(s, register, where) {
  if (!register || typeof s !== "string") return;
  const plain = s.replace(FR_MASK, " ");
  if (register === "siz" && FR_TU.test(plain) && !FR_VOUS.test(plain)) warn(where, `its French says tu, but its register is siz: say vous (FR.md 14.3)`);
  if (register === "sen" && FR_VOUS.test(plain) && !FR_TU.test(plain)) warn(where, `its French says vous, but its register is sen: say tu (FR.md 14.3)`);
}
// 14.3: the French shapes of a timeline date (1928, vers 660 av. J.-C., années 1550, XVIe siècle, début du IIe siècle,
// XVe–XVIe siècle, 1919–1923, Aujourd’hui): its years, as dateParts gives them for the English
const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const roman = r => { let n = 0; for (let i = 0; i < r.length; i++) { const a = ROMAN[r[i]], b = ROMAN[r[i + 1]] || 0; n += a < b ? -a : a; } return n; };
function frDateParts(date) {
  const bce = /\s*av\. J\.-C\.$/.test(date);
  const parts = date.replace(/\s*av\. J\.-C\.$/, "").split("–");
  if (parts.length > 2) return null;
  const centuryWord = /\bsiècle$/.test(parts[parts.length - 1]);
  const out = [];
  for (const raw of parts) {
    const t = raw.replace(/^(?:vers|début du|fin du|milieu du|à partir du|à partir de)\s+/, "").replace(/\s*siècle$/, "").trim();
    let m, lo, hi, tokens;
    if ((m = t.match(/^([IVXLC]+)(?:e|er)$/)) && centuryWord) {
      const c = roman(m[1]);
      if (!c || (m[0].endsWith("er") !== (c === 1))) return null;
      [lo, hi] = [(c - 1) * 100 + 1, c * 100]; tokens = [m[0]];
    } else if ((m = t.match(/^années (\d{3,4})$/))) { [lo, hi] = [Number(m[1]), Number(m[1]) + 9]; tokens = [m[1]]; }
    else if ((m = t.match(/^(\d{1,5})$/))) { [lo, hi] = [Number(m[1]), Number(m[1])]; tokens = [m[1]]; }
    else return null;
    if (bce) [lo, hi] = [-hi, -lo];
    out.push({ lo, hi, tokens });
  }
  return out;
}

function parityFile(kind, en, fr, file, mode) {
  const W = frWalker(file, mode);
  W.file = file; W.mode = mode.sync || mode.fix;
  switch (kind) {
    case "level":
      for (const k of ["id", "cefr", "units"]) W.eq(en[k], fr[k], k, k);
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "summary", en.summary, "summary", { rich: true }); W.fr(fr, "canDo", en.canDo, "canDo");
      break;
    case "unit":
      for (const k of ["id", "level", "order", "grammarPoints", "lessons", "grammar", "culture"]) W.eq(en[k], fr[k], k, k);
      W.tr(en, fr, "titleTr", "titleTr");
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "summary", en.summary, "summary", { rich: true });
      W.fr(fr, "canDo", en.canDo, "canDo"); W.fr(fr, "vocabThemes", en.vocabThemes, "vocabThemes");
      break;
    case "lesson":
      for (const k of ["id", "unit", "order", "points"]) W.eq(en[k], fr[k], k, k);
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "goal", en.goal, "goal");
      if (W.eq(!!en.intro, !!fr.intro, "intro", "intro") && en.intro) { W.eq(en.intro.see, fr.intro.see, "intro.see", "intro.see"); W.fr(fr.intro, "text", en.intro.text, "intro.text", { rich: true }); }
      if (W.len(en.vocab, fr.vocab, "vocab")) en.vocab.forEach((v, i) => {
        const g = fr.vocab[i]; W.tr(v, g, "tr", `vocab[${i}].tr`); W.eq(v.pos, g.pos, `vocab[${i}].pos`, "pos"); W.eq(v.card, g.card, `vocab[${i}].card`, "card"); W.fr(g, "fr", v.en, `vocab[${i}].fr`);
      });
      if (W.len(en.exercises, fr.exercises, "exercises")) en.exercises.forEach((e, i) => { if (W.eq(e.id, fr.exercises[i].id, `exercises[${i}].id`, "id")) parityExercise(e, fr.exercises[i], `exercises[${i}]`, W); });
      break;
    case "grammar":
      W.eq(en.id, fr.id, "id", "id"); W.eq(en.unit, fr.unit, "unit", "unit");
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "seoTitle", en.seoTitle, "seoTitle");
      if (en.seoTitle && !fr.seoTitle && !W.mode) warn(file, "the English guide has a seoTitle: give the French one its own (with « turc », 10–48 characters)");
      W.fr(fr, "intro", en.intro, "intro", { rich: true }); W.fr(fr, "summary", undefined, "summary", { rich: true });
      if (W.len(en.sections, fr.sections, "sections")) en.sections.forEach((s, i) => {
        const g = fr.sections[i];
        W.eq(s.point, g.point, `sections[${i}].point`, "point"); W.fr(g, "title", s.title, `sections[${i}].title`);
        parityBlocks(s.blocks, g.blocks, `sections[${i}].blocks`, W);
      });
      break;
    case "culture":
      W.eq(en.id, fr.id, "id", "id"); W.eq(en.unit, fr.unit, "unit", "unit"); W.eq(LANG_FR(en.format), fr.format, "format", "format");
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "kicker", en.kicker, "kicker");
      parityBlocks(en.blocks, fr.blocks, "blocks", W);
      frGlossary(en.vocab, fr.vocab, "vocab", W);
      if (W.len(en.questions || [], fr.questions || [], "questions")) (en.questions || []).forEach((q, i) => parityQuestion(q, fr.questions[i], `questions[${i}]`, W));
      (fr.sources || []).forEach((s, i) => { W.fr(s, "note", undefined, `sources[${i}].note`); });
      if (!W.mode) for (const s of en.sources || []) if (s.url && !(fr.sources || []).some(x => x.url === s.url)) err(file, `sources: the English source ${s.url} is missing (keep every English source, FR.md 6)`);
      break;
    case "flashcards": {
      W.eq(en.deck, fr.deck, "deck", "deck"); W.eq(en.range, fr.range, "range", "range"); W.fr(fr, "source", en.source, "source");
      if (!W.eq((en.cards || []).map(c => c.id), (fr.cards || []).map(c => c.id), "cards", "the cards, in order:")) break;
      en.cards.forEach((c, i) => {
        const g = fr.cards[i], q = `cards[${i}]`;
        for (const k of ["rank", "pos", "sense", "tags", "level", "unit"]) W.eq(c[k], g[k], `${q}.${k}`, k);
        W.tr(c, g, "tr", `${q}.tr`); W.tr(c, g, "forms", `${q}.forms`); W.fr(g, "fr", c.en, `${q}.fr`);
        if (c.ex && g.ex) { W.tr(c.ex, g.ex, "tr", `${q}.ex.tr`); W.fr(g.ex, "fr", c.ex.en, `${q}.ex.fr`); }
        W.fr(g, "note", undefined, `${q}.note`, { rich: true });
        if (!W.mode && Array.isArray(g.fr)) dupes(g.fr.map(x => norm(x, "fr")), `${file} › ${q}.fr`);
      });
      break;
    }
    case "exam": {   // 14.2: sections, parts, items, answers, numbers and every Turkish field identical
      for (const k of ["id", "exam", "minutes"]) W.eq(en[k], fr[k], k, k);
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "intro", en.intro, "intro", { rich: true });
      for (const k of ["format", "scale"]) if (en[k] && fr[k]) {
        for (const x of Object.keys(en[k])) if (x !== "source") W.eq(en[k][x], fr[k][x], `${k}.${x}`, `${k}.${x}`);
        W.fr(fr[k], "source", en[k].source, `${k}.source`);
      }
      if (W.len(en.sections, fr.sections, "sections")) en.sections.forEach((s, i) => {
        const g = fr.sections[i], q = `sections[${i}]`;
        for (const k of ["skill", "minutes", "points", "review"]) W.eq(s[k], g[k], `${q}.${k}`, k);
        W.fr(g, "intro", s.intro, `${q}.intro`, { rich: true });
        if (W.len(s.parts, g.parts, `${q}.parts`)) s.parts.forEach((x, j) => {
          const y = g.parts[j], r = `${q}.parts[${j}]`;
          W.fr(y, "kind", x.kind, `${r}.kind`); W.fr(y, "task", x.task, `${r}.task`, { rich: true });
          for (const k of ["title", "text", "lines", "choices", "prompt", "table", "questions", "models"]) W.tr(x, y, k, `${r}.${k}`);
          for (const k of ["prep", "points", "words", "speak"]) W.eq(x[k], y[k], `${r}.${k}`, k);
          if (W.len(x.items, y.items, `${r}.items`)) (x.items || []).forEach((it, k) => {
            const z = y.items[k], s2 = `${r}.items[${k}]`;
            for (const f of ["type", "answer", "review"]) W.eq(it[f], z[f], `${s2}.${f}`, f);
            W.tr(it, z, "q", `${s2}.q`); W.tr(it, z, "options", `${s2}.options`); W.fr(z, "explain", it.explain, `${s2}.explain`, { rich: true, need: true });
          });
        });
        if (W.eq(!!s.rubric, !!g.rubric, `${q}.rubric`, "rubric") && s.rubric && W.len(s.rubric, g.rubric, `${q}.rubric`))
          s.rubric.forEach((c, k) => { W.fr(g.rubric[k], "name", c.name, `${q}.rubric[${k}].name`); if (W.len(c.bands, g.rubric[k].bands, `${q}.rubric[${k}].bands`)) W.fr(g.rubric[k], "bands", c.bands, `${q}.rubric[${k}].bands`, { rich: true }); });
      });
      break;
    }
    case "dialogue": {   // 14.2: the graph identical, cast IDs and pitch, Turkish fields identical
      for (const k of ["id", "level", "order", "after", "start", "minutes", "review"]) W.eq(en[k], fr[k], k, k);
      W.tr(en, fr, "titleTr", "titleTr");
      W.fr(fr, "title", en.title, "title"); W.fr(fr, "setting", en.setting, "setting", { rich: true }); W.fr(fr, "goal", en.goal, "goal");
      const reg = new Map();
      if (W.len(en.cast, fr.cast, "cast")) en.cast.forEach((c, i) => {
        const g = fr.cast[i], q = `cast[${i}]`;
        for (const k of ["id", "register", "pitch"]) W.eq(c[k], g[k], `${q}.${k}`, k);
        W.tr(c, g, "name", `${q}.name`); W.fr(g, "role", c.role, `${q}.role`); W.fr(g, "why", c.why, `${q}.why`, { rich: true });
        reg.set(c.id, c.register);
      });
      if (W.len(en.nodes, fr.nodes, "nodes")) en.nodes.forEach((n, i) => {
        const g = fr.nodes[i], q = `nodes[${i}]`;
        for (const k of ["id", "who", "next"]) W.eq(n[k], g[k], `${q}.${k}`, k);
        W.eq(n.turn !== undefined, g.turn !== undefined, `${q}.turn`, "turn"); W.eq(n.end !== undefined, g.end !== undefined, `${q}.end`, "end");
        W.tr(n, g, "tr", `${q}.tr`); W.fr(g, "fr", n.en, `${q}.fr`, { need: true }); W.fr(g, "note", n.note, `${q}.note`, { rich: true }); W.fr(g, "end", n.end, `${q}.end`);
        if (!n.turn || !g.turn) return;
        W.eq(n.turn.to, g.turn.to, `${q}.turn.to`, "to"); W.fr(g.turn, "prompt", n.turn.prompt, `${q}.turn.prompt`);
        if (W.len(n.turn.replies, g.turn.replies, `${q}.turn.replies`)) n.turn.replies.forEach((r, k) => {
          const y = g.turn.replies[k], s = `${q}.turn.replies[${k}]`;
          for (const f of ["register", "ok", "next"]) W.eq(r[f], y[f], `${s}.${f}`, f);
          W.eq(r.react !== undefined, y.react !== undefined, `${s}.react`, "react");
          W.tr(r, y, "tr", `${s}.tr`); W.tr(r, y, "accept", `${s}.accept`);
          W.fr(y, "fr", r.en, `${s}.fr`, { need: true }); W.fr(y, "why", r.why, `${s}.why`, { rich: true });
          if (r.react && y.react) { W.tr(r.react, y.react, "tr", `${s}.react.tr`); W.fr(y.react, "fr", r.react.en, `${s}.react.fr`, { need: true }); }
          if (!W.mode) frRegister(y.fr, r.register, `${file} › ${s}.fr`);
        });
      });
      if (W.len(en.phrases, fr.phrases, "phrases")) en.phrases.forEach((x, i) => { W.tr(x, fr.phrases[i], "tr", `phrases[${i}].tr`); W.fr(fr.phrases[i], "fr", x.en, `phrases[${i}].fr`); W.fr(fr.phrases[i], "note", x.note, `phrases[${i}].note`, { rich: true }); });
      break;
    }
    case "timeline": {   // 14.2: eras' IDs and years, events' IDs, order, year, end, legend, provinces and pins identical
      if (W.len(en.eras, fr.eras, "eras")) en.eras.forEach((e, i) => {
        const g = fr.eras[i], q = `eras[${i}]`;
        for (const k of ["id", "from", "to"]) W.eq(e[k], g[k], `${q}.${k}`, k);
        W.fr(g, "title", e.title, `${q}.title`); W.fr(g, "dates", e.dates, `${q}.dates`); W.fr(g, "intro", e.intro, `${q}.intro`, { rich: true });
      });
      if (W.len(en.events, fr.events, "events")) en.events.forEach((e, i) => {
        const g = fr.events[i], q = `events[${i}]`;
        for (const k of ["id", "year", "end", "legend", "provinces"]) W.eq(e[k], g[k], `${q}.${k}`, k);
        W.eq(!!e.place, !!g.place, `${q}.place`, "place");
        if (e.place && g.place) { W.eq(e.place.lat, g.place.lat, `${q}.place.lat`, "lat"); W.eq(e.place.lon, g.place.lon, `${q}.place.lon`, "lon"); W.fr(g.place, "name", e.place.name, `${q}.place.name`); }
        W.fr(g, "date", e.date, `${q}.date`); W.fr(g, "text", e.text, `${q}.text`, { rich: true }); W.fr(g, "abroad", e.abroad, `${q}.abroad`);
        if (W.mode || typeof g.date !== "string") return;
        const w = `${file} › ${q}.date`;
        if (g.date === "Aujourd’hui") { if (g.year !== null) err(w, "« Aujourd’hui » goes with year: null"); return; }
        const parts = frDateParts(g.date);
        if (!parts) { warn(w, `“${g.date}” is not one of the French shapes of FR.md 14.3 (1928, vers 660 av. J.-C., années 1550, XVIe siècle, 1919–1923, Aujourd’hui)`); return; }
        const inPart = (y, part) => y >= part.lo && y <= part.hi;
        if (g.year !== null && !inPart(g.year, parts[0])) err(w, `year ${g.year} is not in “${g.date}”`);
        if (g.end !== undefined && parts[1] && !inPart(g.end, parts[1])) err(w, `end ${g.end} is not in “${g.date}”`);
        const cu = CF.culture.get(unitOf(g.id));
        if (cu && cu.ok) {
          const said = interludeText(cu.v);
          for (const t of parts.flatMap(x => x.tokens)) if (!said.includes(t)) warn(w, `“${t}” isn't in the French interlude ${g.id} or its kicker`);
        }
      });
      break;
    }
    case "regions": {   // 14.2: everything but the French texts identical, shapes included
      for (const k of ["bbox", "provinces"]) W.eq(en[k], fr[k], k, k);
      for (const k of ["source", "grouping"]) if (en[k] && fr[k]) for (const x of Object.keys(en[k])) {
        if (["title", "publisher", "licence", "credit", "note"].includes(x)) W.fr(fr[k], x, en[k][x], `${k}.${x}`); else W.eq(en[k][x], fr[k][x], `${k}.${x}`, `${k}.${x}`);
      }
      W.fr(fr, "method", en.method, "method");
      if (W.len(en.regions, fr.regions, "regions")) en.regions.forEach((r, i) => {
        const g = fr.regions[i], q = `regions[${i}]`;
        for (const k of ["id", "provinces", "shape"]) W.eq(r[k], g[k], `${q}.${k}`, k);
        W.tr(r, g, "tr", `${q}.tr`); W.fr(g, "fr", r.en, `${q}.fr`);
      });
      break;
    }
  }
  return W;
}

function checkFrench(mode) {
  parseFrRegistry();
  loadFrench();
  const recs = [["level", CF.levels], ["unit", CF.units], ["lesson", CF.lessons], ["grammar", CF.grammar], ["culture", CF.culture], ["flashcards", CF.cardFiles], ["exam", CF.exams], ["dialogue", CF.dialogues],
    ["timeline", new Map(CF.timeline ? [["timeline", CF.timeline]] : [])], ["regions", new Map(CF.regions ? [["regions", CF.regions]] : [])], ["flashcards", new Map(CF.app ? [["app", CF.app]] : [])]];
  for (const [kind, map] of recs) for (const rec of map.values()) {
    if (!rec.ok && !mode.sync && !mode.fix) continue;
    let en;
    try { en = JSON.parse(fs.readFileSync(rec.en, "utf8")); } catch (e) { err(rec.file, `the English file ${rel(rec.en)} can't be read`); continue; }
    let W;
    try { W = parityFile(kind, en, rec.v, rec.file, mode); } catch (e) { (mode.sync || mode.fix ? FSTAT.unplaced : []).push(`${rec.file}: not walked (${e.message})`); if (!mode.sync && !mode.fix) err(rec.file, `parity not checked: ${e.message}`); continue; }
    if (W.dirty) fs.writeFileSync(rec.fp, pretty(rec.v) + "\n");
  }
  if (mode.sync || mode.fix) return;
  // titles of the French registry (FR.md 17.1)
  for (const rec of CF.levels.values()) if (rec.ok && FREG.levels.has(rec.v.id) && rec.v.title !== FREG.levels.get(rec.v.id)) err(rec.file, `title “${rec.v.title}” differs from FR.md 17.1 “${FREG.levels.get(rec.v.id)}”`);
  for (const rec of CF.units.values()) { const r = rec.ok && FREG.units.get(rec.v.id); if (r && rec.v.title !== r.title) err(rec.file, `title “${rec.v.title}” differs from FR.md 17.1 “${r.title}”`); }
  for (const rec of CF.grammar.values()) { const r = rec.ok && FREG.units.get(rec.v.unit); if (r && rec.v.title !== r.title) err(rec.file, `title “${rec.v.title}” should be the unit's French title “${r.title}” (FR.md 17.1)`); }
  for (const rec of CF.culture.values()) { const r = rec.ok && FREG.units.get(rec.v.unit); if (r && rec.v.title !== r.interlude) err(rec.file, `title “${rec.v.title}” differs from FR.md 17.1 “${r.interlude}”`); }
  // a French unit, once its unit file exists, has its lessons, guide and interlude in French (14.2)
  for (const rec of CF.units.values()) {
    if (!rec.ok) continue;
    const id = rec.v.id;
    for (const l of rec.v.lessons) if (!CF.lessons.has(l)) err(rec.file, `lesson ${l} is missing in French (fr/lessons/${l}.json)`);
    if (!CF.grammar.has(id)) err(rec.file, `grammar guide is missing in French (fr/grammar/${id}.json)`);
    if (!CF.culture.has(id)) err(rec.file, `interlude is missing in French (fr/culture/${id}.json)`);
  }
  for (const [, map] of [["lesson", CF.lessons], ["grammar", CF.grammar], ["culture", CF.culture]]) for (const [id, rec] of map) {
    const u = unitOf(id);
    if (!CF.units.has(u)) err(rec.file, `the French unit file fr/units/${u}.json is missing`);
  }
  for (const rec of CF.levels.values()) if (rec.ok) for (const u of rec.v.units) if (!C.units.has(u)) warn(rec.file, `${u} has no English unit file yet`);
  // fr-tr prompts: no two cards with the same first French gloss (FR.md 8.4)
  const first = new Map();
  for (const { c, file } of CF.cards.values()) {
    if (!Array.isArray(c.fr) || !c.fr.length) continue;
    const k = norm(c.fr[0], "fr");
    if (first.has(k)) warn(`${file} › ${c.id}`, `first gloss “${c.fr[0]}” is also ${first.get(k)}'s: add a hint in brackets for the French → Turkish prompt (FR.md 8.4)`);
    else first.set(k, c.id);
  }
  checkStrings(mode);
}

// ── interface strings (FR.md 4.4, 14.2): scripts/courses/fr-text.mjs ──
function checkStrings(mode) { FT.checkStrings(I18N, mode); }

// ── fr/index.json: the English shape, with the French titles, the French dialogues only (FR.md 5.1, 5.3) ──
function buildIndexFr() {
  const files = [...CF.files].sort((a, b) => a[0].localeCompare(b[0])), h = crypto.createHash("sha1");
  for (const [f, raw] of files) h.update(f + "\0" + raw + "\0");
  let nLessons = 0, nEx = 0;
  const ok = (m, id) => { const r = m.get(id); return r && r.ok ? r : null; };
  const levels = LEVELS.filter(id => REG.levels.has(id)).map(id => {
    const r = REG.levels.get(id);
    return {
      id, cefr: r.cefr, title: FREG.levels.get(id) || r.title, ready: !!ok(CF.levels, id),
      units: r.units.map(uid => {
        const u = REG.units.get(uid), f = FREG.units.get(uid) || {}, uf = ok(CF.units, uid);
        const o = { id: uid, title: f.title || u.title, titleTr: u.titleTr, batch: u.batch, status: uf ? "ready" : "planned", interlude: f.interlude || u.interlude, points: u.points };
        if (uf) o.lessons = uf.v.lessons.map(lid => {
          const l = ok(CF.lessons, lid), n = l ? l.v.exercises.length : 0;
          nLessons++; nEx += n;
          return { id: lid, title: l ? l.v.title : "", exercises: n };
        });
        return o;
      }),
    };
  });
  const points = {};
  for (const [gp, r] of REG.points) {
    const g = ok(CF.grammar, r.unit), sec = g && g.v.sections.find(s => s.point === gp);
    points[gp] = { unit: r.unit, label: sec ? sec.title : "Bientôt disponible", ready: !!(ok(CF.units, r.unit) && sec) };
  }
  const cardFiles = [...CF.cardFiles.keys()].filter(f => CF.cardFiles.get(f).ok).sort().map(f => f.replace(/^assets\/data\/turkish\/fr\//, ""));
  const nCards = [...CF.cards.values()].filter(x => !x.app).length;
  return {
    version: h.digest("hex").slice(0, 10), levels, points,
    flashcards: { files: cardFiles, count: nCards },
    counts: { units: [...CF.units.values()].filter(u => u.ok).length, lessons: nLessons, exercises: nEx, cards: nCards },
    dialogues: [...CF.dialogues.values()].filter(r => r.ok)
      .sort((a, b) => LEVELS.indexOf(a.v.level) - LEVELS.indexOf(b.v.level) || a.v.order - b.v.order)
      .map(({ v }) => ({ id: v.id, level: v.level, order: v.order, title: v.title, titleTr: v.titleTr, minutes: v.minutes, after: v.after,
                         cast: v.cast.map(p => ({ role: p.role, register: p.register })) })),
    // what the English index needn't say (FR-BUILD-2): the practice tests in French, and whether the Culture page's
    // timeline and regions are, so the French pages say « Bientôt disponible » without asking for a file that isn't there
    exams: [...CF.exams.entries()].filter(([, r]) => r.ok).map(([id]) => id).sort(),
    timeline: !!(CF.timeline && CF.timeline.ok), regions: !!(CF.regions && CF.regions.ok),
  };
}

// --batch with --lang fr: the French batch names of FR.md 17.2 (FR-A1-1 … FR-CULTURE)
function runBatchFr(name) {
  const lines = [], what = FREG.batches.get(name);
  if (!what) { err("--batch", `unknown French batch ${name} (FR.md 17.2: FR-A1-1…FR-C2-3, FR-FC-1, FR-FC-2, FR-DLG-1, FR-DLG-2, FR-TYS, FR-CULTURE)`); return lines; }
  const miss = (label, have) => { if (!have) err(`French batch ${name}`, `${label} is not in French yet`); lines.push(`  ${label}  ${have ? "in French" : "missing"}`); };
  for (const part of what.split(/,\s*/)) {
    let m;
    if ((m = part.match(/^(?:levels\/)?((?:a1|a2|b1|b2|c1|c2))$/))) miss(`fr/levels/${m[1]}.json`, CF.levels.has(m[1]));
    else if (RE.unit.test(part)) {
      const uid = part, missing = [], u = CF.units.get(uid), eu = C.units.get(uid);
      if (!u) missing.push(`fr/units/${uid}.json`);
      for (const l of u && u.ok ? u.v.lessons : eu && eu.ok ? eu.v.lessons : []) if (!CF.lessons.has(l)) missing.push(`fr/lessons/${l}.json`);
      if (!CF.grammar.has(uid)) missing.push(`fr/grammar/${uid}.json`);
      if (!CF.culture.has(uid)) missing.push(`fr/culture/${uid}.json`);
      const bad = issues.some(x => x.level === "error" && x.where.includes("/fr/") && x.where.includes(uid));
      if (missing.length) err(`French batch ${name}`, `${uid} is not all in French yet: missing ${missing.join(", ")}`);
      lines.push(`  ${uid}  ${missing.length ? `${missing.length} file(s) to write` : bad ? "complete, with errors" : "complete"}`);
    } else if ((m = part.match(/^(?:flashcards\/)?(fc-\d{4}-\d{4})$/))) {
      const f = `assets/data/turkish/fr/flashcards/${m[1]}.json`, rec = CF.cardFiles.get(f), [a, z] = m[1].slice(3).split("-").map(Number);
      if (!rec || !rec.ok) err(`French batch ${name}`, `${f} is missing or invalid`);
      lines.push(`  ${f}  ${rec && rec.ok ? `${rec.v.cards.length}/${z - a + 1} cards` : "missing"}`);
    } else if (/^app\/content\/fr\/fc-1001-1015$/.test(part)) miss(rel(APP_CARDS_FR), !!(CF.app && CF.app.ok));
    else if ((m = part.match(/^the dialogues of levels (\w\d) and (\w\d)$/))) {
      for (const r of C.dialogues.values()) if (r.ok && [m[1], m[2]].includes(r.v.level)) miss(`fr/dialogues/${r.v.id}.json`, CF.dialogues.has(r.v.id));
    } else if ((m = part.match(/^exams\/(tys-\d+)$/))) miss(`fr/exams/${m[1]}.json`, CF.exams.has(m[1]));
    else if (part === "timeline" || part === "regions") miss(`fr/${part}.json`, !!(CF[part] && CF[part].ok));
    else err(rel(FR_SPEC), `17.2: “${part}” in ${name} is not a unit, level, card file, dialogue level, exam, timeline or regions`);
  }
  return lines;
}
// --vocab with --lang fr: the French glosses of each lesson's words, and a lesson's gloss among its card's, or each of
// its glosses separated by « ; » (FR.md 8.4)
function runVocabFr() {
  for (const uid of REG.order) {
    const u = CF.units.get(uid);
    if (!u || !u.ok) continue;
    console.log(`\n${uid} · ${u.v.title}`);
    for (const lid of u.v.lessons) {
      const l = CF.lessons.get(lid);
      if (!l || !l.ok) continue;
      console.log(`  ${lid}: ${l.v.vocab.map(x => `${x.tr} = ${x.fr}`).join(" · ") || "(no new words)"}`);
      l.v.vocab.forEach((x, i) => {
        const k = x.card && CF.cards.get(x.card);
        const cg = k && Array.isArray(k.c.fr) ? k.c.fr.map(g => norm(g, "fr")) : null;
        if (cg && !cg.includes(norm(x.fr, "fr")) && !x.fr.split(/\s*;\s*/).every(p => cg.includes(norm(p, "fr")))) warn(`${l.file} › vocab[${i}].fr`, `“${x.fr}” is not among the French glosses of ${x.card} (${k.c.fr.join("; ")})`);
      });
    }
  }
}
// the counts of the summary line without validating the French tree (for --progress)
function frCount() {
  const dir = k => (fs.existsSync(path.join(FR_DATA, k)) ? fs.readdirSync(path.join(FR_DATA, k)).filter(f => f.endsWith(".json")) : []);
  for (const f of dir("units")) CF.units.set(f.replace(/\.json$/, ""), { ok: true });
  for (const f of dir("dialogues")) CF.dialogues.set(f.replace(/\.json$/, ""), { ok: true });
  for (const f of dir("exams")) CF.exams.set(f.replace(/\.json$/, ""), { ok: true });
  for (const k of ["timeline", "regions"]) if (fs.existsSync(path.join(FR_DATA, k + ".json"))) CF[k] = { ok: true };
  for (const f of dir("flashcards")) { try { for (const c of JSON.parse(fs.readFileSync(path.join(FR_DATA, "flashcards", f), "utf8")).cards || []) CF.cards.set(c.id, { c }); } catch (e) { /* counted as none */ } }
  let en = {}, fr = {};
  try { en = JSON.parse(fs.readFileSync(path.join(I18N, "en.json"), "utf8")); fr = JSON.parse(fs.readFileSync(path.join(I18N, "fr.json"), "utf8")); } catch (e) { /* none */ }
  for (const k of Object.keys(en)) if (!k.startsWith("_")) { FSTAT.keys++; if (k in fr) FSTAT.strings++; }
}
// FR.md 14.1: French: 3 of 60 units, 0 of 1,000 cards, 0 of 12 dialogues, TYS test no, timeline no, regions no; interface strings: n of n
function frSummary() {
  const n = x => x.toLocaleString("en-CA");
  const units = [...CF.units.values()].filter(u => u.ok).length, cards = [...CF.cards.values()].filter(x => !x.app).length;
  const dlg = [...CF.dialogues.values()].filter(d => d.ok).length, yes = r => (r && r.ok ? "yes" : "no");
  const dlgDir = path.join(DATA, "dialogues"), enDlg = C.dialogues.size || (fs.existsSync(dlgDir) ? fs.readdirSync(dlgDir).filter(f => f.endsWith(".json")).length : 0);
  const tys = [...CF.exams.values()].some(r => r.ok);
  return `French: ${units} of ${REG.units.size} units translated, ${n(cards)} of 1,000 cards, ${dlg} of ${enDlg} dialogues, TYS test ${tys ? "yes" : "no"}, timeline ${yes(CF.timeline)}, regions ${yes(CF.regions)}; interface strings: ${n(FSTAT.strings)} of ${n(FSTAT.keys)}`;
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
    if (kind === "grammar") checkGrammar({ v, file: where }, cx);
    if (kind === "culture") checkCulture({ v, file: where }, cx);
    if (kind === "flashcards") checkFlashFile({ v, file: where }, cx);
    if (kind === "regions") checkRegions({ v, file: where }, cx);
    if (kind === "timeline") checkTimeline({ v, file: where }, cx);
    if (kind === "exam") checkExam({ v, file: where }, cx);
    if (kind === "dialogue") checkDialogue({ v, file: where }, cx);
  }
  if (!n) err(label, "no ```json <kind> examples found");
  return n;
}

function runProgress(file) {
  const fp = path.resolve(file);
  if (!fs.existsSync(fp)) { err(file, "file not found"); return; }
  let v;
  try { v = JSON.parse(fs.readFileSync(fp, "utf8")); } catch (e) { err(file, `invalid JSON: ${e.message}`); return; }
  validate("progress", v, file);
}

function runBatch(id) {
  const b = REG.batches.get(id);
  const lines = [];
  if (!b) { err("--batch", `unknown batch ${id} (content batches A1-1…C2-3, flashcard batches FC-1…FC-5)`); return lines; }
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
    const f = `assets/data/turkish/flashcards/fc-${String(a).padStart(4, "0")}-${String(z).padStart(4, "0")}.json`;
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
        const k = trLower(x.tr);
        const again = firstSeen.has(k) ? ` (again; first in ${firstSeen.get(k)})` : "";
        if (!firstSeen.has(k)) firstSeen.set(k, lid);
        return `${x.tr} = ${x.en}${again}`;
      });
      console.log(`  ${lid}: ${ws.join(" · ") || "(no new words)"}`);
    }
  }
  console.log(`\n${firstSeen.size} words taught so far.`);
}

// ─────────────────────────── main ───────────────────────────
parseCurriculum();
let summary = "", enHidden = null;
const french = opt.lang !== "en", english = opt.lang !== "fr";
if (opt.examples) {
  const n = runExamples();
  summary = `${n} examples in ${rel(PROJECT)}`;
} else if (opt.progress) {
  runProgress(opt.progress);
  summary = `progress file ${opt.progress}`;
  if (french) { frCount(); summary += ` · ${frSummary()}`; }
} else {
  loadContent();   // the English edition, which the French one is checked against
  const cx = { examples: false };
  for (const rec of C.cardFiles.values()) if (rec.ok) checkFlashFile(rec, cx);
  checkCardsGlobal();
  for (const rec of C.levels.values()) if (rec.ok) checkLevel(rec);
  for (const rec of C.units.values()) if (rec.ok) checkUnit(rec, cx);
  for (const rec of C.lessons.values()) if (rec.ok) checkLesson(rec, cx);
  for (const rec of C.grammar.values()) if (rec.ok) checkGrammar(rec, cx);
  for (const rec of C.culture.values()) if (rec.ok) checkCulture(rec, cx);
  if (C.regions && C.regions.ok) checkRegions(C.regions, cx);
  if (C.timeline && C.timeline.ok) checkTimeline(C.timeline, cx);
  for (const rec of C.exams.values()) if (rec.ok) checkExam(rec, cx);
  for (const rec of C.dialogues.values()) if (rec.ok) checkDialogue(rec, cx);
  checkDialogueOrder();
  for (const f of deferred) f();
  const nEx = [...C.lessons.values()].reduce((n, l) => n + (l.ok ? l.v.exercises.length : 0), 0);
  summary = `registry ${REG.levels.size} levels, ${REG.units.size} units, ${REG.points.size} grammar points · content ${C.levels.size} levels, ${C.units.size} units, ${C.lessons.size} lessons (${nEx} exercises), ${C.grammar.size} guides, ${C.culture.size} interludes, ${C.cards.size} cards, ${C.timeline && C.timeline.ok ? C.timeline.v.events.length : 0} timeline events, ${C.regions && C.regions.ok ? C.regions.v.provinces.length : 0} provinces, ${C.exams.size} practice test${C.exams.size === 1 ? "" : "s"}, ${C.dialogues.size} dialogue${C.dialogues.size === 1 ? "" : "s"} · morphology engine: ${MSTAT.cells} cells of ${MSTAT.conjChecked}/${MSTAT.conj} conjugate exercises, ${MSTAT.morphChecked}/${MSTAT.morph} morph exercises`;
  let batchLines = [];
  if (english) {
    if (opt.vocab) runVocab();
    if (opt.batch && !/^FR-/.test(opt.batch)) batchLines = runBatch(opt.batch);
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
  } else {
    // --lang fr reports the French edition only; the English issues are counted on one line (run without --lang)
    enHidden = issues.splice(0).filter(x => !isFr(x.where));
    MSTAT.notModelled = [];
  }
  if (french) {
    if (opt.sync || opt.fix) {
      checkFrench({ sync: opt.sync, fix: opt.fix });
      if (opt.fix) checkStrings({ fix: true });
      if (opt.sync) {
        console.log(FSTAT.synced.length ? `--sync copied the English Turkish into ${FSTAT.synced.length} French field(s):\n${FSTAT.synced.map(x => "  " + x).join("\n")}` : "--sync: every Turkish field of the French files is already the English one.");
        if (FSTAT.unplaced.length) console.log(`Not placed (the structure differs from the English file; fix by hand):\n${FSTAT.unplaced.map(x => "  " + x).join("\n")}`);
      }
      if (opt.fix) console.log(FSTAT.fixed.length ? `--fix rewrote the typography of ${FSTAT.fixed.length} French field(s):\n${FSTAT.fixed.map(x => "  " + x).join("\n")}` : "--fix: nothing to change.");
      console.log("Now run validate.mjs --lang fr.");
      summary = "French edition";
    } else {
      checkFrench({});
      if (opt.vocab) runVocabFr();
      if (opt.batch && (/^FR-/.test(opt.batch) || opt.lang === "fr")) batchLines = batchLines.concat(runBatchFr(opt.batch));
      const frIdx = path.join(FR_DATA, "index.json"), idx = pretty(buildIndexFr()) + "\n";
      const onDisk = fs.existsSync(frIdx) ? fs.readFileSync(frIdx, "utf8") : null;
      const frErrors = () => issues.some(x => x.level === "error" && isFr(x.where));
      if (opt.index) {
        if (frErrors()) console.log("fr/index.json not written: fix the errors first.");
        else if (onDisk === idx) console.log("fr/index.json already up to date.");
        else { fs.mkdirSync(FR_DATA, { recursive: true }); fs.writeFileSync(frIdx, idx); console.log(`fr/index.json written (version ${JSON.parse(idx).version}).`); }
      } else if (onDisk !== idx && (CF.files.length || onDisk !== null) && !frErrors()) err(rel(frIdx), onDisk === null ? "missing: run with --lang fr --index" : "out of date: run with --lang fr --index");
      summary = (opt.lang === "fr" ? "" : summary + " · ") + frSummary();
    }
  }
  if (batchLines.length) console.log(`Batch ${opt.batch}:\n${batchLines.join("\n")}`);
}

if (MSTAT.notModelled.length && !opt.quiet) console.log(`Not modelled by the morphology engine, so not checked: ${MSTAT.notModelled.join(", ")}`);
const errors = issues.filter(x => x.level === "error"), warnings = issues.filter(x => x.level === "warn");
for (const x of errors) console.log(`ERROR  ${x.where}: ${x.msg}`);
if (!opt.quiet) for (const x of warnings) console.log(`warn   ${x.where}: ${x.msg}`);
if (enHidden && enHidden.length) {
  const e = enHidden.filter(x => x.level === "error").length;
  console.log(`English edition: ${e} error(s), ${enHidden.length - e} warning(s); run without --lang to see them.`);
}
console.log(`\nTurkish course · ${summary}`);
const fail = errors.length || (opt.strict && warnings.length);
console.log(fail ? `${errors.length} error(s), ${warnings.length} warning(s).` : `All checks passed${warnings.length ? ` (${warnings.length} warning(s)${opt.quiet ? ", hidden" : ""})` : ""}.`);
process.exit(fail ? 1 : 0);
