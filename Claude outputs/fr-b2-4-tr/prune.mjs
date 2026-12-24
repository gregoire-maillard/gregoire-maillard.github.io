// French accept lists: an entry that overlaps an earlier one is split at its first bracket until only new answers are left,
// so no answer is listed twice (the article rule of FR.md 7.2 included). Usage: REPO=… node prune.mjs <lesson-id>…
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const ROOT = process.env.REPO, CI = createRequire(import.meta.url)(path.join(ROOT, "assets/js/course-i18n.js"));
const F = CI.frChecker({ typoMin: 5, fold: s => s.replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u") });
const norm = s => { s = s.normalize("NFC").replace(/[’‘ʼ´`]/g, "'").replace(/[“”„"«»]/g, " ").toLowerCase(); s = F.question(s);
  return F.words(s.replace(/\u0307/g, "").replace(/[.,!?;:()…¿¡]/g, " ").replace(/[-–—/]/g, " ").replace(/\s+/g, " ").trim()); };
const G = /\[([^\]]*)\]|\(([^)]*)\)/;
const tidy = s => s.replace(/ {2,}/g, " ").replace(/ +([.,])/g, "$1").trim();
const split = e => { const m = e.match(G); if (!m) return [e]; const alts = m[1] !== undefined ? m[1].split("|") : ["", ...m[2].split("|")];
  return alts.map(a => tidy(e.slice(0, m.index) + a + e.slice(m.index + m[0].length))); };
const expand = e => G.test(e) ? split(e).flatMap(expand) : [e];
for (const id of process.argv.slice(2)) {
  const p = path.join(ROOT, "assets/data/turkish/fr/lessons", id + ".json"), L = JSON.parse(fs.readFileSync(p, "utf8"));
  for (const x of L.exercises) if (x.type === "translate" && x.from === "tr") {
    const seen = [], out = [], has = n => seen.some(s => F.same(s, n));
    const add = e => { const ns = expand(e).map(norm); const inner = ns.some((n, i) => ns.slice(0, i).some(m => F.same(m, n)));
      if (!inner && !ns.some(has)) { seen.push(...ns); out.push(e); return; }
      if (ns.every(has)) return;
      const parts = split(e); if (parts.length === 1) { seen.push(ns[0]); out.push(e); return; }
      parts.forEach(add); };
    const before = x.accept.length; x.accept.forEach(add);
    console.log(x.id, before, "→", out.length, "entries,", seen.length, "answers"); x.accept = out;
  }
  fs.writeFileSync(p, JSON.stringify(L, null, 2) + "\n");
}
