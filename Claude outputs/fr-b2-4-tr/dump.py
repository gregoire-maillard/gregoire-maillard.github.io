import json,sys
def g(u):
    x=json.load(open(f"grammar/{u}.json"))
    print("#",x["title"],"|",x["seoTitle"]); print(x["intro"])
    for s in x["sections"]:
        print("\n==",s["title"])
        for b in s["blocks"]:
            t=b["type"]
            if t=="p": print("P:",b["text"])
            elif t=="callout": print(f"C[{b['kind']}|{b.get('title','')}]:",b["text"])
            elif t=="list": [print(" -",i) for i in b["items"]]
            elif t=="examples": [print("  ex:",i["tr"],"=",i["fr"],("("+i["note"]+")") if "note" in i else "") for i in b["items"]]
            elif t=="paradigm": print("  PAR",b.get("title"),"|"," / ".join(r["fr"] for r in b["rows"]))
            elif t=="table": print("  TAB",b.get("caption",""),b["head"],[r for r in b["rows"]][:12])
            elif t=="rule": print("  RULE",b.get("label"),b["lines"])
    print("\nSUM:"); [print(" *",s) for s in x["summary"]]
def c(u):
    x=json.load(open(f"culture/{u}.json"))
    print("#",x["title"],"|",x["kicker"])
    for b in x["blocks"]:
        print(b["type"].upper()+":",b.get("text") or b.get("fr"), ("— "+b["source"]) if "source" in b else "")
    print("VOCAB",[(v["tr"],v["fr"]) for v in x["vocab"]])
    for q in x["questions"]: print("Q",q)
    for s in x["sources"]: print("S",s["title"],"|",s.get("publisher"),"|",s.get("note"))
for a in sys.argv[1:]:
    k,u=a.split(":"); (g if k=="g" else c)(u)
