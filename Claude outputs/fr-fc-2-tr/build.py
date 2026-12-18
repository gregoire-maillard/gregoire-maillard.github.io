# Builds assets/data/turkish/fr/flashcards/fc-*.json from the English files and the overlays ov1..ov5.
# Every Turkish field, ID and order comes from the English card; the French comes from the overlay.
import json, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
C = {}
for m in ["ov6", "ov7", "ov8", "ov9", "ov10"]:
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
APP_SOURCE = ("Pour l’app seulement (APP-9) : quinze mots courants des leçons A1 et A2 que la liste des 1 000 mots n’a pas, "
  "ajoutés pour que le paquet de l’app garde 1 000 mots après le filtre 4+, qui en retire 15 (app/scripts/content-4plus.mjs). "
  "Les rangs 1001 à 1015 ne font que les ranger après la liste : ce ne sont pas des rangs de corpus. Les traductions, les exemples et les notes sont originaux.")
JOBS = [("assets/data/turkish/flashcards/fc-0601-0800.json", out + "/fc-0601-0800.json", SOURCE),
        ("assets/data/turkish/flashcards/fc-0801-1000.json", out + "/fc-0801-1000.json", SOURCE),
        ("app/content/fc-1001-1015.json", "app/content/fr/fc-1001-1015.json", APP_SOURCE)]
os.makedirs("app/content/fr", exist_ok=True)
for src, dst, source in JOBS:
    en = json.load(open(src)); name = dst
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
    fr = {"deck": en["deck"], "range": en["range"], "source": source, "cards": cards}
    open(dst, "w").write(dump(fr) + "\n")
    print(name, len(cards), sum("note" in g for g in cards), "notes")
