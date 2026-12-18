# FR-A1-3: edits turkish/FR.md (17.1 title, glossary rows of 16.1 and 16.3, the log row of 20). Run from the repo root.
import sys
P = "turkish/FR.md"
s = open(P, encoding="utf-8").read()
orig = s

def rep(old, new):
    global s
    if s.count(old) != 1: sys.exit(f"not found once: {old[:80]}")
    s = s.replace(old, new)

rep("| a1-u08 | Le complément d’objet défini | Le kahvaltı, le petit-déjeuner turc |",
    "| a1-u08 | Le complément d’objet défini | Le petit-déjeuner turc |")

G161 = """| dative, in prose | datif; « fait le travail de « à », « au », « en » vers un lieu » | FR-A1-3 (a1-u07): a pitfall « Être à, aller à » sets `-DA` (où l’on est) against `-(y)A` (où l’on va); « à, au, aux, en » with no gender to choose |
| ablative, in prose | ablatif; « le « de » de « je viens de Paris » »; « de … à » = ablatif, puis datif (« du matin au soir ») | FR-A1-3 (a1-u07): a pitfall « De, du : pas toujours l’ablatif » (origin; génitif of a1-u10; the article « du » of « du café ») |
| the accusative, the definite object | COD défini (once per guide); « COD nu » or « COD sans terminaison » for the bare object | FR-A1-3 (a1-u08): explained from the article, « le, la, les, ce » → `-(y)I`, « un, du, des » → nothing; *bir* + accusatif « un certain »; the subject never takes it |
| consonant softening, in prose | sonorisation, « une consonne sourde devient sonore » | FR-A1-3 (a1-u08): the sourde/sonore pairs of a1-u05 the other way round; « neuf, neuve » as a French aside |
| pronouns as objects | pronoms COD | FR-A1-3 (a1-u08): set against « me, te, le, la… » placed before the French verb |
| possessive suffixes, in prose | « là où le français met « mon », « ton », « son » devant, le turc met un suffixe à la fin » | FR-A1-3 (a1-u09): `-(I)n` tutoie, `-(I)nIz` vouvoie; `-(s)I`, like « son, sa », doesn’t say the owner’s gender; « adjectif possessif » only for the French words |
| vowel loss | chute de voyelle | FR-A1-3 (a1-u09) |
| body parts with a possessive | « j’ai mal à la tête » (article) ↔ *Başım ağrıyor* (possessive) | FR-A1-3 (a1-u09): also « j’ai les cheveux longs », *Saçım uzun* |
"""
LAST161 = "| infinitive, stem | infinitif (*mastar*), radical (*fiil kökü*) | FR-A1-2 (a1-u06): likened to « parl- » de « parler »; paradigm titles « à la forme interrogative », « à la forme interro-négative » |\n"
rep(LAST161, LAST161 + G161)

G163 = """| *nereye*, *nereden* | où (pour y aller); d’où | FR-A1-3 (a1-u07): « Tu viens d’où ? », « Tu es d’où ? » accepted for *Nereden geliyorsun?* |
| *binmek*, *inmek*, *girmek*, *çıkmak* | monter dans, prendre (un bus); descendre de; entrer dans; sortir de | FR-A1-3 (a1-u07): « le français t’aide avec « dans » et « de » » |
| *bakmak*, *yardım etmek*, *inanmak*, *başlamak* | regarder, aider, croire, commencer | FR-A1-3 (a1-u07): a COD in French, the dative in Turkish; pitfall « Aider quelqu’un, regarder quelque chose » |
| *hoşlanmak*, *nefret etmek*, *korkmak* | aimer bien, détester, avoir peur | FR-A1-3 (a1-u07): all three with the ablative; only « avoir peur de » matches the French |
| *yakın*, *uzak* | près, proche (+ datif); loin (+ ablatif) | FR-A1-3 (a1-u07): « près de » takes the dative, « loin de » the ablative |
| *tatil*, *istasyon*, *vapur*, *harita* | vacances; gare, station; ferry; carte, plan | FR-A1-3 (a1-u07): *tatile* « en vacances » (on y part), *tatilde* « en vacances » (on y est) |
| *özlemek* | regretter, s’ennuyer de; *Seni özlüyorum* « Tu me manques » | FR-A1-3 (a1-u08): French turns the sentence round |
| *tanımak*, *hatırlamak*, *bilmek* (a place) | connaître (une personne), reconnaître; se souvenir de (+ accusatif); connaître (*Bu sokağı biliyor musun?*) | FR-A1-3 (a1-u08) |
| *manav*, *Kaç para?*, *Başka bir şey?*, *Buyurun* (shop) | primeur; C’est combien ?; Et avec ça ?; Vous désirez ? | FR-A1-3 (a1-u08) |
| the place where you buy | « au supermarché », « chez le primeur » → *marketten*, *manavdan* | FR-A1-3 (a1-u08): « ce « au » n’est pas un datif »; « au marché » a reject (*pazar*) |
| *beyaz peynir*, *kaymak*, *simit* | fromage en saumure proche de la feta (not « fromage blanc »); crème très épaisse; couronne de pain au sésame | FR-A1-3 (a1-u08 interlude) |
| *kardeş*, *abla*, *ağabey*, *eş* | frère ou sœur (« Tu as des frères et sœurs ? »); grande sœur; grand frère; époux, épouse (« ta femme », « ton mari », « ton conjoint ») | FR-A1-3 (a1-u09) |
| *teyze*, *hala*, *amca*, *dayı*, *anneanne*, *babaanne* | tante (sœur de la mère, du père); oncle (frère du père, de la mère); grand-mère (mère de la mère, du père) | FR-A1-3 (a1-u09): « mamie » in the interlude’s dialogue |
| *kızım*, *oğlum* (to a young person) | ma chérie; mon grand | FR-A1-3 (a1-u09 interlude): « un peu comme « ma petite » ou « mon grand » » |
| *Ramazan Bayramı*, *Şeker Bayramı*, *Kurban Bayramı*, *İyi bayramlar!* | la fête de la fin du ramadan; la fête du sucre; la fête du sacrifice; Bonnes fêtes ! | FR-A1-3 (a1-u09): « bayram, bayrams » plain in French prose, the names in `*…*` |
"""
last163 = "| *çaydanlık*, *demlik*, *ince belli*, *açık* and *koyu* (tea) | double théière; théière où le thé infuse; « à la taille fine »; léger, fort | FR-A1-2 (a1-u06): « un peu comme un café allongé ou serré » |\n"
rep(last163, last163 + G163)

ROW = open("Claude outputs/fr-a1-3-tr/log-row.md", encoding="utf-8").read().strip("\n")
if not s.endswith("\n"): s += "\n"
s += ROW + "\n"
open(P, "w", encoding="utf-8").write(s)
print("FR.md edited:", len(orig), "→", len(s))
