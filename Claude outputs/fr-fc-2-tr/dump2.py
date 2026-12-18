import json,sys,glob,os
R="../../"
lv={}
for f in glob.glob(R+"assets/data/turkish/fr/lessons/*.json"):
    d=json.load(open(f))
    for v in d.get("vocab",[]):
        if v.get("card"): lv.setdefault(v["card"],[]).append(f"{d['id']}:{v['fr']}")
f,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
d=json.load(open(R+f) if f.startswith("app") else open(R+f'assets/data/turkish/flashcards/{f}.json'))
for c in d['cards'][a:b]:
    print(f"{c['id'][3:]} {c['tr']} [{c['pos']}{'/'+str(c['sense']) if 'sense' in c else ''}] {' | '.join(c['en'])} ## {c['ex']['tr']} = {c['ex']['en']}" + (f" ## N: {c['note']}" if 'note' in c else '') + (f" ## L: {lv[c['id']]}" if c['id'] in lv else ''))
