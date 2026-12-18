import json,glob
R="../../"
by={}
for f in sorted(glob.glob(R+"assets/data/turkish/fr/lessons/*.json")):
    d=json.load(open(f))
    for v in d.get("vocab",[]): by.setdefault(v["tr"].lower(),[]).append(f"{d['id']}:{v['fr']}{' ['+v['card']+']' if v.get('card') else ''}")
cards=[]
for n in ["fc-0601-0800","fc-0801-1000"]:
    cards+=json.load(open(R+f"assets/data/turkish/flashcards/{n}.json"))["cards"]
cards+=json.load(open(R+"app/content/fc-1001-1015.json"))["cards"]
for c in cards:
    t=c["tr"].lower()
    hits=[h for k,h in by.items() if k==t or k.startswith(t[:-3]) and c['pos']=='verb' and len(t)>5 and False]
    if t in by:
        unl=[x for x in by[t] if '['+c['id']+']' not in x]
        if unl: print(c["id"],c["tr"],unl)
