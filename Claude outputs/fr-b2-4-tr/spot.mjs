// spot checks of French answers through turkish.js in the French edition (as test.mjs loads it)
import fs from "fs"; import path from "path"; import vm from "vm";
const ROOT = process.env.REPO || "/home/claude/repo", D = path.join(ROOT, "assets/data/turkish");
const rj = p => JSON.parse(fs.readFileSync(p, "utf8"));
const strings = { ...rj(path.join(D, "i18n/en.json")) };
for (const [k, v] of Object.entries(rj(path.join(D, "i18n/fr.json")))) if (!k.startsWith("_")) strings[k] = v;
const box = { module: { exports: {} }, document: { documentElement: { getAttribute: k => (k === "lang" ? "fr" : null) } }, TRK_STRINGS: strings };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/course-i18n.js"), "utf8"), box);
box.CourseI18n = box.module.exports;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/turkish.js"), "utf8"), box);
const TRK = box.module.exports;
const cases = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
let bad = 0;
for (const [ex, answer, want] of cases) {
  const lid = ex.split("-").slice(0, 3).join("-"), L = rj(path.join(D, "fr/lessons", lid + ".json")), e = L.exercises.find(x => x.id === ex);
  const lang = e.type === "translate" && e.from === "tr" ? "fr" : e.type === "wordbank" && e.from === "tr" ? "fr" : "tr";
  const r = TRK.check(answer, e.accept || [e.text, ...(e.accept || [])], e.reject || [], lang, e.diacritics || "lenient");
  const got = r.verdict + (r.note ? ":" + r.note : "");
  const ok = want === r.verdict;
  if (!ok) bad++;
  console.log(ok ? "ok  " : "BAD ", ex, JSON.stringify(answer), "→", got, r.why ? "| " + String(r.why).slice(0, 80) : "", ok ? "" : "(wanted " + want + ")");
}
console.log(bad ? `${bad} unexpected` : "all as expected");
