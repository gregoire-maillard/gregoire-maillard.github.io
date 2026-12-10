// French text checks shared by both courses' validators (turkish/FR.md 4.5): French typography (warnings, and --fix),
// English left untranslated, the interface strings (i18n/fr.json against en.json: keys, placeholders, counts, tags),
// the French registry's title tables, and the checks on French accept lists. Moved out of scripts/turkmen/validate.mjs
// in FR-BUILD-1, unchanged in behaviour; each validator passes what differs between the courses (its language's lang
// attribute, the units of its prices, its spec and its registry) and its own reporting. No dependencies.
import fs from "fs";
import path from "path";

export const NNBSP = " ", NBSP = " ";
const isPlural = v => !!v && typeof v === "object" && !Array.isArray(v);

// o: err, warn, hygiene, same, words, expand, norm, frSame, frAccents, frNoNe (the shared checker's), FSTAT (keys, strings,
// fixed), rel; lang: the course language's code ("tk", "tr"), whose lang="…" spans are masked like *…*; units: the
// alternation of the nouns a number keeps on its line (8 h 30, 20 manats, 25 km) and unitsExample, said in the warning;
// spec: the edition's spec ("TM-FR.md", "FR.md") and its sections: live (the two flags), article (the article rule)
export function makeFrText(o) {
  const { err, warn, hygiene, same, words, expand, norm, frSame, frAccents, frNoNe, FSTAT, rel } = o;
  const SPEC = o.spec;

  // French typography (TM-FR.md 11.3), on the text outside markup, placeholders, the course's language (*…*, lang="…")
  // and code
  const FR_MASK = new RegExp(`<(i|span|b)\\b[^>]*\\blang="${o.lang}"[^>]*>[\\s\\S]*?<\\/\\1>|<[^>]+>|\\{\\w+\\}|&[#\\w]+;|\`[^\`\\n]*\`|\\*\\*(?=[^*\\n]+\\*\\*)|(?<!\\*)\\*[^*\\n]+\\*(?!\\*)|\\]\\([^)\\s]+\\)`, "g");
  function frMasked(s, f) {
    const saved = [];
    const t = f(String(s).replace(FR_MASK, m => { saved.push(m); return String.fromCharCode(0xe000 + saved.length - 1); }));
    return t.replace(/[-]/g, ch => saved[ch.charCodeAt(0) - 0xe000]);
  }
  const OE_END = "(?:ur|il|uvre|ud|uf|ux|u)s?(?![\\p{L}])";
  const OE_WORDS = new RegExp(`(?<![\\p{L}])((?:c|s|n|b|v|m|ch|man)?oe${OE_END})`, "iu");
  const OE_FIX = new RegExp(`(?<![\\p{L}])((?:[CcSsNnBbVvMm]|[Cc]h|[Mm]an)?)[Oo]e(?=${OE_END})`, "gu");
  // a number and its unit, or the noun of a count French keeps on one line (8 h 30, 20 manats, 84 jours, 25 km), FR-QA-1
  const FR_UNIT_SP = new RegExp(`(?<=\\d) (?=(?:h|km²?|m²|kg|°C|${o.units}|ans|jours|heures|minutes|mois|semaines|mètres|kilomètres|siècles)(?![\\p{L}\\d]))`, "gu");
  function frFix(s) {
    return frMasked(s, t => t.replace(/'/g, "’").replace(/\.\.\./g, "…")
      .replace(/(?<=\S)[   ]?([;!?])/g, NNBSP + "$1")
      .replace(/(?<=\S)[   ]?:(?=\s|$)/g, NBSP + ":")
      .replace(/[   ]:(?=[-])/g, NBSP + ":")
      .replace(/«[   ]*/g, "«" + NNBSP).replace(/[   ]*»/g, NNBSP + "»")
      .replace(/[  ]%/g, NNBSP + "%")
      .replace(/(?<=\d)[  ](?=\d{3}(?!\d))/g, NNBSP)
      .replace(FR_UNIT_SP, NBSP).replace(/(?<=\d h) (?=\d\d(?!\d))/g, NBSP)
      .replace(OE_FIX, (m, a) => (a || "") + (m.endsWith("Oe") ? "Œ" : "œ")));
  }
  function frTypo(s, where) {
    if (typeof s !== "string" || !s) return;
    const plain = String(s).replace(FR_MASK, " ");
    if (/'/.test(plain)) warn(where, "straight apostrophe: French writes ’ (U+2019); --fix replaces it");
    if (/"/.test(plain)) warn(where, "straight quotes: French writes « … » (U+202F inside), and “ ” only inside them");
    if (/\.\.\./.test(plain)) warn(where, "... for …: write the one character (U+2026)");
    if (/[^\s ;!?(«]([;!?])/u.test(plain)) warn(where, "no space before ; ! or ?: French puts a narrow no-break space (U+202F) there");
    else if (/[  ][;!?]/.test(plain)) warn(where, "an ordinary space before ; ! or ?: use a narrow no-break space (U+202F)");
    if (/[^\s \d]:(?=\s|$)/u.test(plain)) warn(where, "no space before a colon: French puts a no-break space (U+00A0) there");
    else if (/[  ]:(?=\s|$)/.test(plain)) warn(where, "an ordinary space before a colon: use a no-break space (U+00A0)");
    if (/«(?! )|(?<! )»/.test(plain)) warn(where, "« » take a narrow no-break space (U+202F) inside");
    if (/\d[ , ]\d{3}(?!\d)/.test(plain)) warn(where, "thousands: French writes 1 000 with a narrow no-break space (U+202F)");
    if (new RegExp(FR_UNIT_SP.source, "u").test(plain)) warn(where, `a number and its unit: French keeps them together with a no-break space (${o.unitsExample}); --fix puts it`);
    const m = plain.match(OE_WORDS);
    if (m) warn(where, `“${m[1]}”: French writes œ (cœur, sœur, œil, œuvre, nœud, bœuf)`);
  }
  // 10.3: a French field equal to its English counterpart, or with English words outside *…* and code
  const EN_WORDS = /(?<![\p{L}’'])(the|and|of|with|you|is|are|this|that|your|what|which)(?![\p{L}’'])/iu;
  function untranslated(s, en, where) {
    const plain = String(s).replace(FR_MASK, " ");
    const name = plain.split(/\s+/).filter(Boolean).every(x => /^[\p{Lu}\d]/u.test(x));
    if (typeof en === "string" && s === en && words(s) > 3 && !name) warn(where, "the same as the English: translate it");
    const m = plain.match(EN_WORDS);
    if (m) warn(where, `English word “${m[1]}”: is this translated?`);
  }

  // The French registry's tables (TM-FR.md 13, FR.md 17.1): | level | title | and | unit | title | interlude |.
  // r: file, from and to (the section's first line and the next section's, as regexes), heading (said when it's missing),
  // section (its number, in messages), levels (the IDs of the course's levels), reg (the curriculum's registry),
  // curriculum (its file name), freg (filled: levels, units)
  function parseRegistry(r) {
    const label = rel(r.file);
    if (!fs.existsSync(r.file)) { err(label, `missing: the French registry is its section ${r.section}`); return; }
    const text = fs.readFileSync(r.file, "utf8"), a = text.search(r.from), b = text.search(r.to);
    if (a < 0) { err(label, `no section “${r.heading}”`); return; }
    const lines = text.slice(a, b > a ? b : undefined).split("\n"), base = text.slice(0, a).split("\n").length;
    const LV = `(?:${r.levels.join("|")})`, levelRow = new RegExp(`^\\| (${LV}) \\| ([^|]+?) \\|\\s*$`), unitRow = new RegExp(`^\\| (${LV}-u\\d\\d) \\| ([^|]+?) \\| ([^|]+?) \\|\\s*$`);
    lines.forEach((line, i) => {
      const w = `${label}:${base + i}`;
      let m;
      if ((m = line.match(levelRow))) {
        if (r.freg.levels.has(m[1])) err(w, `level ${m[1]} is listed twice`);
        r.freg.levels.set(m[1], m[2].trim());
      } else if ((m = line.match(unitRow))) {
        if (r.freg.units.has(m[1])) err(w, `unit ${m[1]} is listed twice`);
        if (!r.reg.units.has(m[1])) err(w, `unit ${m[1]} is not in ${r.curriculum}`);
        r.freg.units.set(m[1], { title: m[2].trim(), interlude: m[3].trim() });
      }
    });
    for (const id of r.reg.levels.keys()) if (!r.freg.levels.has(id)) err(label, `section ${r.section} has no French title for level ${id}`);
    for (const id of r.reg.order) if (!r.freg.units.has(id)) err(label, `section ${r.section} has no French titles for unit ${id}`);
    for (const [id, t] of [...r.freg.levels].concat([...r.freg.units].flatMap(([u, x]) => [[u, x.title], [u + " interlude", x.interlude]]))) {
      hygiene(t, `${label} (${id})`); frTypo(t, `${label} (${id})`);
    }
  }

  // French accepted answers (TM-FR.md 7.2, 7.3): expansions, duplicates the article rule already covers, rejects accepted
  function checkAcceptFr(list, where, rejects) {
    const all = [];
    (list || []).forEach((entry, k) => {
      const w = `${where}.accept[${k}]`;
      if (k === 0 && /[[\]()|]/.test(entry)) err(w, "accept[0] is the canonical answer shown to learners: plain text, no [ ] ( ) |");
      const ex = expand(entry);
      if (ex.error) { err(w, `“${entry}”: ${ex.error}`); return; }
      for (const s of ex.list) {
        if (!s) { err(w, "an expansion is empty"); continue; }
        const n = norm(s, "fr"), j = all.findIndex(x => frSame(x.n, n));
        if (j < 0) { all.push({ n, k }); continue; }
        warn(w, all[j].k === k && all[j].n === n ? `“${s}” appears twice in its own expansions`
          : `“${s}” is already accepted by accept[${all[j].k}]${all[j].n !== n ? `: the checker takes an article left out or added (${SPEC} ${o.article})` : ""}`);
      }
    });
    (rejects || []).forEach((r, k) => {
      const w = `${where}.reject[${k}]`, n = norm(r.answer, "fr"), hit = all.find(x => frSame(x.n, n));
      // a reject read before the article rule (step 3) may catch what that rule would forgive, a pronoun left out (« Aýna invite. »
      // for « Aýna les invite. », FR-QA-1); only one equal to an accepted answer as it is would never fire
      if (hit && hit.n === n) err(w, `rejected answer “${r.answer}” is also accepted (accept[${hit.k}])`);
      else if (!hit && all.some(x => frSame(frAccents(x.n), frAccents(n)) || frSame(frNoNe(x.n), frNoNe(n))))
        warn(w, `rejected answer “${r.answer}” differs from an accepted one only by accents or a missing ne, which the checker calls almost before it reads the rejects`);
    });
  }

  // ── interface strings (TM-FR.md 4.4, 10.2) ──
  // Placeholders the code passes that the English string doesn't show: French writes the hours on the 24-hour clock.
  const EXTRA_VARS = { "common.hour.am": ["H"], "common.hour.pm": ["H"] };
  const varsOf = v => new Set([...(isPlural(v) ? Object.values(v).join(" ") : String(v)).matchAll(/\{(\w+)\}/g)].map(m => m[1]));
  const tagsOf = v => [...(isPlural(v) ? Object.values(v).join(" ") : String(v)).matchAll(/<[^>]+>/g)].map(m => m[0].replace(/\blang="(?:en|fr)"/, 'lang=""')).sort();
  function readJson(fp) {
    if (!fs.existsSync(fp)) { err(rel(fp), "missing"); return null; }
    try { return JSON.parse(fs.readFileSync(fp, "utf8")); } catch (e) { err(rel(fp), `invalid JSON: ${e.message}`); return null; }
  }
  function checkStrings(i18n, mode) {
    const enPath = path.join(i18n, "en.json"), frPath = path.join(i18n, "fr.json");
    const en = readJson(enPath), fr = readJson(frPath);
    if (!en || !fr) return;
    const label = rel(frPath);
    if (mode && mode.fix) {
      let n = 0;
      for (const k of Object.keys(fr)) {
        if (k.startsWith("_")) continue;
        const fix = s => { const f = frFix(s); if (f !== s) n++; return f; };
        fr[k] = isPlural(fr[k]) ? Object.fromEntries(Object.entries(fr[k]).map(([f, s]) => [f, fix(s)])) : typeof fr[k] === "string" ? fix(fr[k]) : fr[k];
      }
      if (n) { fs.writeFileSync(frPath, JSON.stringify(fr, null, 2) + "\n"); FSTAT.fixed.push(`${label} (${n} string(s))`); }
      return;
    }
    if (typeof fr._live !== "boolean") err(label, `“_live” must be true or false (${SPEC} ${o.live})`);
    if ("_beta" in fr && typeof fr._beta !== "boolean") err(label, `“_beta” must be true or false (${SPEC} ${o.live})`);
    for (const k of Object.keys(en)) {
      if (k.startsWith("_")) continue;
      FSTAT.keys++;
      const e = en[k], f = fr[k], w = `${label} › ${k}`;
      if (f === undefined) { err(w, "missing: the French pages show the English string"); continue; }
      let ok = true;
      if (isPlural(e) || isPlural(f)) {
        if (!isPlural(f) || typeof f.one !== "string" || typeof f.other !== "string") { err(w, "a count needs “one” and “other” (French reads 0 and 1 as one)"); ok = false; }
      } else if (typeof f !== "string") { err(w, "should be a string"); ok = false; }
      if (!ok) continue;
      const ve = varsOf(e), vf = varsOf(f), extra = new Set(EXTRA_VARS[k] || []);
      for (const x of vf) if (!ve.has(x) && !extra.has(x)) { err(w, `placeholder {${x}} that the English string doesn't have`); ok = false; }
      if (!extra.size) for (const x of ve) if (!vf.has(x)) { err(w, `placeholder {${x}} is missing`); ok = false; }
      if (k.endsWith(".html")) { if (!same(tagsOf(e), tagsOf(f))) { err(w, "its markup differs from the English string's (the same tags and attributes; lang=\"fr\" for lang=\"en\")"); ok = false; } }
      else if (/<\/?[a-z][^>]*>/i.test(isPlural(f) ? Object.values(f).join(" ") : f)) { err(w, "markup in a plain string: only keys ending in .html hold markup"); ok = false; }
      for (const s of isPlural(f) ? Object.values(f) : [f]) {
        if (s !== s.normalize("NFC")) err(w, "text is not NFC-normalized");
        if (/[\u0000-\u0009\u000b-\u001f]/.test(s)) err(w, "contains a control character");
        // common.edition.*: the link to the other edition, written in that edition's language in both files (FR-BUILD-2)
        frTypo(s, w); if (!k.startsWith("common.edition.")) untranslated(s, isPlural(e) ? undefined : e, w);
      }
      if (ok) FSTAT.strings++;
    }
    for (const k of Object.keys(fr)) if (!k.startsWith("_") && !(k in en)) warn(`${label} › ${k}`, "not in en.json: no page reads it");
  }

  return { FR_MASK, frMasked, frFix, frTypo, EN_WORDS, untranslated, parseRegistry, checkAcceptFr, checkStrings, readJson, isPlural, varsOf, tagsOf };
}
