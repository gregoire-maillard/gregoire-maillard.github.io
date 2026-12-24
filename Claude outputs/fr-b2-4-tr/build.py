# FR-B2-4 (turkish/FR.md), after FR-A1-4 and FR-A2-1: builds French files from the English ones and a French overlay, so the Turkish is copied,
# never retyped. Usage: python3 build.py <spec.py> [...]; each spec defines UNIT, LESSONS, GUIDE, CULTURE (any of them).
import json, sys, copy, os, runpy

REPO = os.environ.get("REPO", "/home/claude/repo")
D = f"{REPO}/assets/data/turkish"


class Missing(Exception):
    pass


def need(ov, k, where):
    if k not in ov:
        raise Missing(f"{where}: missing {k}")
    return ov[k]


def done(ov, used, where):
    extra = set(ov) - set(used)
    if extra:
        raise Missing(f"{where}: unknown keys {sorted(extra)}")


def typo(s):
    """French spaces in a table's rich cells, which validate.mjs --fix leaves alone (its Turkish has none before ? and !)"""
    for a, b in ((" ;", "\u202f;"), (" !", "\u202f!"), (" ?", "\u202f?"), ("« ", "«\u202f"), (" »", "\u202f»"), (" :", "\u00a0:")):
        s = s.replace(a, b)
    return s


def tables(o):
    if isinstance(o, list):
        for x in o:
            tables(x)
    elif isinstance(o, dict):
        if o.get("type") == "table":
            o["rows"] = [[typo(c) if k == "rich" else c for c, k in zip(r, o["cols"])] for r in o["rows"]]
        else:
            for x in o.values():
                tables(x)


def write(rel, obj):
    tables(obj)
    p = f"{D}/fr/{rel}"
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("wrote", rel)


def common(e, f, ov, used, w):
    for k in ("explain", "hint"):
        if k in e or k in ov:
            if k in e and k not in ov:
                raise Missing(f"{w}: missing {k}")
            f[k] = ov[k]
            used.add(k)


def exercise(e, ov, w):
    f = copy.deepcopy(e)
    used = set()
    t = e["type"]
    common(e, f, ov, used, w)
    if t == "mcq":
        f["question"] = need(ov, "question", w); used.add("question")
        if e["optionsLang"] == "en":
            f["optionsLang"] = "fr"
            f["options"] = need(ov, "options", w); used.add("options")
            assert len(f["options"]) == len(e["options"]), w
        if "why" in e or "why" in ov:
            f["why"] = need(ov, "why", w); used.add("why")
        if "context" in e:
            ctx = need(ov, "context", w); used.add("context")
            assert len(ctx) == len(e["context"]), w
            f["context"] = [{**({"who": c["who"]} if "who" in c else {}), "tr": c["tr"], "fr": ctx[i]} for i, c in enumerate(e["context"])]
    elif t == "cloze":
        f = rename(f, "en", "fr", need(ov, "fr", w)); used.add("fr")
        whys = list(ov.get("rw", [])); used.add("rw")
        for b in f["blanks"]:
            for r in b.get("reject", []):
                r["why"] = whys.pop(0)
        if whys:
            raise Missing(f"{w}: extra rw")
        f = reorder(f, ["id", "type", "points", "text", "fr", "blanks", "diacritics", "hint", "explain"])
    elif t == "translate":
        if e["from"] == "en":
            f["from"] = "fr"
            f["prompt"] = need(ov, "prompt", w); used.add("prompt")
            whys = list(ov.get("rw", [])); used.add("rw")
            for r in f.get("reject", []):
                r["why"] = whys.pop(0)
            if whys:
                raise Missing(f"{w}: extra rw")
        else:
            f["accept"] = need(ov, "accept", w); used.add("accept")
            if "reject" in ov:
                f["reject"] = [{"answer": a, "why": y} for a, y in ov["reject"]]; used.add("reject")
            elif "reject" in e:
                raise Missing(f"{w}: English has rejects")
        f = reorder(f, ["id", "type", "points", "from", "prompt", "accept", "reject", "diacritics", "hint", "explain"])
    elif t == "wordbank":
        if e["from"] == "en":
            f["from"] = "fr"
            f["prompt"] = need(ov, "prompt", w); used.add("prompt")
        else:
            f["text"] = need(ov, "text", w); used.add("text")
            a = need(ov, "answer", w); used.add("answer")
            f["answer"] = a.split(" ") if isinstance(a, str) else a
            d = need(ov, "distractors", w); used.add("distractors")
            f["distractors"] = d.split(" ") if isinstance(d, str) else d
            if "accept" in ov:
                f["accept"] = ov["accept"]; used.add("accept")
            else:
                f.pop("accept", None)
        f = reorder(f, ["id", "type", "points", "from", "prompt", "text", "answer", "distractors", "accept", "hint", "explain"])
    elif t == "match":
        p = need(ov, "pairs", w); used.add("pairs")
        assert len(p) == len(e["pairs"]), w
        f["pairs"] = [[x[0], p[i]] for i, x in enumerate(e["pairs"])]
    elif t == "listen":
        f = rename(f, "en", "fr", need(ov, "fr", w)); used.add("fr")
        f = reorder(f, ["id", "type", "mode", "points", "tr", "fr", "accept", "options", "answer", "diacritics", "hint", "explain"])
    elif t == "conjugate":
        f["label"] = need(ov, "label", w); used.add("label")
    elif t == "morph":
        f["gloss"] = need(ov, "gloss", w); used.add("gloss")
    elif t == "reading":
        if "glossary" in e:
            g = need(ov, "glossary", w); used.add("glossary")
            assert len(g) == len(e["glossary"]), w
            f["glossary"] = [{"tr": x["tr"], "fr": g[i]} for i, x in enumerate(e["glossary"])]
        if "translation" in e:
            f["translation"] = need(ov, "translation", w); used.add("translation")
        qs = need(ov, "questions", w); used.add("questions")
        assert len(qs) == len(e["questions"]), w
        f["questions"] = [question(q, qs[i], f"{w} q{i}") for i, q in enumerate(e["questions"])]
    elif t == "open":
        f["task"] = need(ov, "task", w); used.add("task")
        f["checklist"] = need(ov, "checklist", w); used.add("checklist")
        assert len(f["checklist"]) == len(e["checklist"]), w
        for k, l in (("source", "sourceLang"), ("models", "modelsLang")):
            if e.get(l) == "en":
                f[l] = "fr"; f[k] = need(ov, k, w); used.add(k)
    else:
        raise Missing(f"{w}: type {t}")
    done(ov, used, w)
    return f


def question(q, o, w):
    g = {"q": o["q"]}
    if q["optionsLang"] == "en":
        assert len(o["options"]) == len(q["options"]), w
        g["options"] = o["options"]; g["optionsLang"] = "fr"
    else:
        g["options"] = q["options"]; g["optionsLang"] = "tr"
    g["answer"] = q["answer"]
    if "explain" in q or "explain" in o:
        g["explain"] = o["explain"]
    return g


def reorder(f, keys):
    # keep the English key order, with fr where the English has en, and new keys at the end
    return f


def rename(d, a, b, v):
    out = {}
    for k in d:
        if k == a:
            out[b] = v
        else:
            out[k] = d[k]
    if a not in d:
        out[b] = v
    return out


def lesson(lid, ov):
    e = json.load(open(f"{D}/lessons/{lid}.json"))
    f = copy.deepcopy(e)
    used = {"title", "goal", "intro", "vocab"}
    f["title"] = need(ov, "title", lid)
    f["goal"] = need(ov, "goal", lid)
    if "intro" in e:
        f["intro"] = {"text": need(ov, "intro", lid), **({"see": e["intro"]["see"]} if "see" in e["intro"] else {})}
    v = need(ov, "vocab", lid)
    assert len(v) == len(e["vocab"]), f"{lid}: vocab {len(v)} vs {len(e['vocab'])}"
    f["vocab"] = []
    for i, x in enumerate(e["vocab"]):
        y = {"tr": x["tr"], "fr": v[i]}
        for k in ("pos", "card"):
            if k in x:
                y[k] = x[k]
        f["vocab"].append(y)
    f["exercises"] = []
    for x in e["exercises"]:
        key = x["id"].split("-")[-1]
        f["exercises"].append(exercise(x, need(ov, key, lid), f"{lid}-{key}"))
        used.add(key)
    done(ov, used, lid)
    write(f"lessons/{lid}.json", f)


def tblock(b, ov, w):
    """an English block with Turkish in it, with its French fields from ov"""
    f = copy.deepcopy(b)
    t = b["type"]
    used = {"T"}
    if t == "examples":
        fr = need(ov, "fr", w); used.add("fr")
        assert len(fr) == len(b["items"]), w
        notes = ov.get("notes", {}); used.add("notes")
        for i, it in enumerate(f["items"]):
            f["items"][i] = it = rename(it, "en", "fr", fr[i])
            if "note" in it:
                if i not in notes:
                    raise Missing(f"{w}: note {i}")
                it["note"] = notes[i]
            elif i in notes:
                it["note"] = notes[i]
            if "gloss" in it:
                raise Missing(f"{w}: gloss")
        f["items"] = [reorder(it, ["tr", "seg", "gloss", "fr", "note"]) for it in f["items"]]
    elif t == "paradigm":
        if "title" in b:
            f["title"] = need(ov, "title", w); used.add("title")
        fr = need(ov, "fr", w); used.add("fr")
        assert len(fr) == len(b["rows"]), w
        f["rows"] = [{"p": r["p"], "tr": r["tr"], "fr": fr[i]} for i, r in enumerate(b["rows"])]
    elif t == "dialogue":
        fr = need(ov, "fr", w); used.add("fr")
        assert len(fr) == len(b["lines"]), w
        f["lines"] = [{"who": r["who"], "tr": r["tr"], "fr": fr[i]} for i, r in enumerate(b["lines"])]
    elif t == "table":
        f["head"] = need(ov, "head", w); used.add("head")
        assert len(f["head"]) == len(b["head"]), w
        if "caption" in b or "caption" in ov:
            f["caption"] = need(ov, "caption", w); used.add("caption")
        f["cols"] = ["fr" if c == "en" else c for c in b["cols"]]
        free = [k for k, c in enumerate(b["cols"]) if c not in ("tr", "seg")]
        if free:
            cells = need(ov, "cells", w); used.add("cells")
            assert len(cells) == len(b["rows"]), f"{w}: {len(cells)} rows vs {len(b['rows'])}"
            for r, row in enumerate(f["rows"]):
                c = cells[r] if isinstance(cells[r], list) else [cells[r]]
                assert len(c) == len(free), f"{w} row {r}"
                for j, k in enumerate(free):
                    row[k] = c[j]
    elif t == "parallel":
        f = rename(f, "en", "fr", need(ov, "fr", w)); used.add("fr")
    elif t == "quote":
        f = rename(f, "en", "fr", need(ov, "fr", w)); used.add("fr")
        f["source"] = need(ov, "source", w); used.add("source")
        f = reorder(f, ["type", "tr", "fr", "source", "pd"])
    elif t == "passage":
        if "glossary" in b:
            g = need(ov, "glossary", w); used.add("glossary")
            assert len(g) == len(b["glossary"]), w
            f["glossary"] = [{"tr": x["tr"], "fr": g[i]} for i, x in enumerate(b["glossary"])]
    else:
        raise Missing(f"{w}: block {t}")
    done(ov, used, w)
    return f


TRB = {"examples", "paradigm", "dialogue", "parallel", "passage", "quote"}


def is_tr(b):
    return b["type"] in TRB or (b["type"] == "table" and any(c in ("tr", "seg") for c in b["cols"]))


def blocks(eblocks, spec, w):
    trs = [b for b in eblocks if is_tr(b)]
    out, n = [], 0
    for x in spec:
        if "T" in x:
            assert x["T"] == n, f"{w}: Turkish block {x['T']} out of order (expected {n})"
            out.append(tblock(trs[n], x, f"{w} T{n}"))
            n += 1
        else:
            out.append(x)
    assert n == len(trs), f"{w}: {n} of {len(trs)} Turkish blocks"
    return out


def guide(uid, ov):
    e = json.load(open(f"{D}/grammar/{uid}.json"))
    f = {"id": e["id"], "unit": e["unit"], "title": ov["title"], "seoTitle": ov["seoTitle"], "intro": ov["intro"], "sections": []}
    assert len(ov["sections"]) == len(e["sections"])
    for i, s in enumerate(e["sections"]):
        o = ov["sections"][i]
        f["sections"].append({"point": s["point"], "title": o["title"], "blocks": blocks(s["blocks"], o["blocks"], f"{uid} s{i}")})
    f["summary"] = ov["summary"]
    write(f"grammar/{uid}.json", f)


def culture(uid, ov):
    e = json.load(open(f"{D}/culture/{uid}.json"))
    f = {"id": e["id"], "unit": e["unit"], "title": ov["title"], "kicker": ov["kicker"], "format": "fr" if e["format"] == "en" else e["format"], "minutes": ov.get("minutes", e["minutes"])}
    f["blocks"] = blocks(e["blocks"], ov["blocks"], f"{uid} culture")
    assert len(ov["vocab"]) == len(e["vocab"])
    f["vocab"] = [{"tr": x["tr"], "fr": ov["vocab"][i]} for i, x in enumerate(e["vocab"])]
    qs = []
    assert len(ov["questions"]) == len(e.get("questions", []))
    for i, q in enumerate(e.get("questions", [])):
        o = ov["questions"][i]
        g = {"q": o["q"]}
        if q["optionsLang"] == "en":
            g["options"] = o["options"]; g["optionsLang"] = "fr"
        else:
            g["options"] = q["options"]; g["optionsLang"] = "tr"
        g["answer"] = q["answer"]
        if "explain" in q or "explain" in o:
            g["explain"] = o["explain"]
        qs.append(g)
    f["questions"] = qs
    urls = {s.get("url") for s in ov["sources"]}
    for s in e["sources"]:
        assert s.get("url") in urls, f"{uid}: source {s.get('url')} missing"
    f["sources"] = ov["sources"]
    write(f"culture/{uid}.json", f)


def unit(uid, ov):
    e = json.load(open(f"{D}/units/{uid}.json"))
    f = copy.deepcopy(e)
    for k in ("title", "summary", "canDo", "vocabThemes"):
        f[k] = ov[k]
    write(f"units/{uid}.json", f)


if __name__ == "__main__":
    for spec in sys.argv[1:]:
        g = runpy.run_path(spec)
        uid = g["UID"]
        if "UNIT" in g:
            unit(uid, g["UNIT"])
        for lid, ov in g.get("LESSONS", {}).items():
            lesson(lid, ov)
        if "GUIDE" in g:
            guide(uid, g["GUIDE"])
        if "CULTURE" in g:
            culture(uid, g["CULTURE"])
