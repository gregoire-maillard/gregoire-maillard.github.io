import json,sys
f,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
d=json.load(open(f'assets/data/turkish/flashcards/{f}.json'))
for c in d['cards'][a:b]:
    print(f"{c['id'][3:]} {c['tr']} [{c['pos']}{'/'+str(c['sense']) if 'sense' in c else ''}] {' | '.join(c['en'])} ## {c['ex']['tr']} = {c['ex']['en']}" + (f" ## N: {c['note']}" if 'note' in c else ''))
