# Builds assets/data/turkish/fr/flashcards/fc-*.json from the English files and the overlays ov1..ov5.
# Every Turkish field, ID and order comes from the English card; the French comes from the overlay.
import json, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
C = {}
for m in ["ov1", "ov2", "ov3", "ov4", "ov5"]:
    C.update(__import__(m).C)
SOURCE = ("Ordre tiré de la liste turque 2018 de FrequencyWords par Hermit Dave (CC BY-SA 4.0), construite à partir du corpus "
  "OpenSubtitles2018 (opensubtitles.org, via OPUS ; Lison, Tiedemann et Kouylekov 2018) : elle reflète donc les dialogues de films "
  "et de séries. Les formes ont été mises en minuscules et ramenées à leur lemme avec l’analyseur zeyrek (portage Python de "
  "Zemberek-NLP) ; une forme qui pouvait relever de deux lemmes a été partagée selon la fréquence de chacun, puis le résultat a été "
  "revu à la main : noms propres, fragments et grossièretés retirés, certains mots transformés en cartes d’expressions ou de verbes "
  "composés. Les rangs sont des estimations, pas des décomptes exacts. La liste classée est scripts/turkish/wordlist.tsv "
  "(CC BY-SA 4.0) ; méthode dans turkish/PROJECT.md 7.8. Les traductions, les exemples et les notes sont originaux.")
def dump(o, ind=0):
    p = "  " * ind
    if isinstance(o, dict):
        if not o: return "{}"
        return "{\n" + ",\n".join(f'{p}  {json.dumps(k, ensure_ascii=False)}: {dump(v, ind+1)}' for k, v in o.items()) + f"\n{p}}}"
    if isinstance(o, list):
        if all(not isinstance(x, (dict, list)) for x in o): return "[" + ", ".join(json.dumps(x, ensure_ascii=False) for x in o) + "]"
        return "[\n" + ",\n".join(f"{p}  {dump(x, ind+1)}" for x in o) + f"\n{p}]"
    return json.dumps(o, ensure_ascii=False)
out = "assets/data/turkish/fr/flashcards"; os.makedirs(out, exist_ok=True)
for name in ["fc-0001-0200", "fc-0201-0400", "fc-0401-0600"]:
    en = json.load(open(f"assets/data/turkish/flashcards/{name}.json"))
    cards = []
    for c in en["cards"]:
        n = int(c["id"][3:])
        if n not in C: sys.exit(f"missing French for {c['id']}")
        fr, ex, note = C[n]
        assert isinstance(fr, list) and 1 <= len(fr) <= 4 and all(isinstance(x, str) and x for x in fr), c["id"]
        assert ex and isinstance(ex, str), c["id"]
        g = {}
        for k, v in c.items():
            if k == "en": g["fr"] = fr
            elif k == "ex": g["ex"] = {"tr": v["tr"], "fr": ex}
            elif k == "note":
                if note: g["note"] = note
            elif k in ("tags", "level", "unit") and note and "note" not in c and "note" not in g:
                g["note"] = note; g[k] = v
            else: g[k] = v
        if note and "note" not in g: g["note"] = note
        cards.append(g)
    fr = {"deck": en["deck"], "range": en["range"], "source": SOURCE, "cards": cards}
    open(f"{out}/{name}.json", "w").write(dump(fr) + "\n")
    print(name, len(cards), sum("note" in g for g in cards), "notes")
