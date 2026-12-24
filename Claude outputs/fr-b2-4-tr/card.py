# FR-B2-4: fc-0418 yarı gets « mi-temps (d’un match) » as a second gloss. Does nothing twice. Usage: python3 card.py <repo>
import sys
p = sys.argv[1] + "/assets/data/turkish/fr/flashcards/fc-0401-0600.json"
s = open(p, encoding="utf-8").read(); g = '"mi-temps (d’un match)"'
i = s.index('"id": "fc-0418"'); j = s.index('"ex":', i); card = s[i:j]
if g not in card:
    assert card.count('["moitié", ') == 1
    s = s[:i] + card.replace('["moitié", ', '["moitié", ' + g + ", ") + s[j:]
    open(p, "w", encoding="utf-8").write(s)
print("fc-0418: gloss in place")
