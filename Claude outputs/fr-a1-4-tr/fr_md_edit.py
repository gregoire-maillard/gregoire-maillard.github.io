# FR-A1-4: edits turkish/FR.md (glossary rows of 16.1 and 16.3, the loans row, the log row of 20). Run from the repo root.
import sys
P = "turkish/FR.md"
s = open(P, encoding="utf-8").read()
orig = s

def rep(old, new):
    global s
    if s.count(old) != 1: sys.exit(f"not found once: {old[:80]}")
    s = s.replace(old, new)

G161 = """| genitive, in prose | génitif; « fait le travail du « de » de « la maison d’Ayşe » »; the construction génitive « dans l’ordre inverse du français » | FR-A1-4 (a1-u10): the owner first and a suffix on each word; a tip « Pour traduire, pars de la fin » (*Ayşe'nin annesinin evi*, la maison de la mère d’Ayşe); pitfalls « De : génitif ou ablatif ? » and « Avoir, être à : trois tournures » (*Ayşe'nin kitabı var*, *Kitap Ayşe'de*, *Kitap Ayşe'nin*) |
| the genitive as predicate | « être à » (*Bu kitap benim*, ce livre est à moi); *benim* « mon, ma, mes » before a noun, « à moi » alone | FR-A1-4 (a1-u10) |
| pronominal n after a possessive | le *n* pronominal (*zamir n'si*); *evinde* « dans sa maison, chez lui, chez elle » | FR-A1-4 (a1-u10) |
| numbers | « Ici, le français t’aide » : no *bir* before *yüz*, *bin*, but *bir milyon*, as « cent, mille, un million »; 70, 80, 90 « un peu comme le septante et le nonante de la Belgique et de la Suisse » | FR-A1-4 (a1-u11) |
| ordinals | ordinal, `-(I)ncI` « comme « -ième » »; *Kaçıncı?* « le combientième ? » (familier); Turkish *3. kat* against « 3e étage » | FR-A1-4 (a1-u11): « Tu es au combientième étage ? » accepted in a1-u11-l04-e07 |
| telling the time | « et demie » (*buçuk*), « et quart » (*çeyrek geçiyor*, *geçe*), « moins le quart » (*çeyrek var*, *kala*), « midi et demi » (*yarım*); *Saat kaçta?* « à quelle heure ? », « le *-ta* fait le travail du « à » » | FR-A1-4 (a1-u11): an « Ici, le français t’aide » (both name the coming hour after the half); times in writing on the 24-hour clock, « 14 h 30 » against Turkish *14.30*, and « 20 h 15 » where the evening is said |
| dates | « le 29 octobre » ↔ *29 Ekim'de* (locative); « en octobre » ↔ *ekimde*; *Bugün ayın kaçı?* « On est le combien aujourd’hui ? » | FR-A1-4 (a1-u11): the pitfall turned round, « La majuscule des dates » (French never capitalizes a month, so the capital of a Turkish date is what gets forgotten); « le 1er mai » against *bir mayıs* |
| age | « avoir … ans » ↔ *… yaşında* + être, « mot à mot « dans son âge » » | FR-A1-4 (a1-u11): a pitfall « J’ai vingt ans : ni avoir, ni var », like *Açım* |
| imperative, in prose | impératif « en tutoyant » (the bare stem), « en vouvoyant, ou à plusieurs » (`-(y)In`); `-(y)InIz` « la forme longue des panneaux », likened to « Veuillez patienter » | FR-A1-4 (a1-u12): the negation `-mA` « dans le verbe lui-même, là où le français l’entoure de « ne… pas » »; a tip « Assieds-toi, lève-toi » (no Turkish pronoun); paradigm rows « viens ! (en tutoyant) », « venez ! (en vouvoyant, ou à plusieurs) » |
| `-(y)lA` and *için* | « avec, en, et »; « pour »; « le français hésite entre « en » et « à » (en bus, en voiture, mais à vélo) »; the genitive of the pronouns where French takes its pronoms toniques (« avec moi », « pour moi ») | FR-A1-4 (a1-u12) |
"""
LAST161 = "| body parts with a possessive | « j’ai mal à la tête » (article) ↔ *Başım ağrıyor* (possessive) | FR-A1-3 (a1-u09): also « j’ai les cheveux longs », *Saçım uzun* |\n"
rep(LAST161, LAST161 + G161)

G163 = """| *apartman*, *daire*, *bina*, *kat*, *asansör*, *balkon* | immeuble (d’habitation); appartement; bâtiment, immeuble; étage; ascenseur; balcon | FR-A1-4 (a1-u10): *apartman* comes from « appartement » but is the building, a false friend said in an explain (a1-u10-l01-e01) |
| *komşu*, *mahalle*, *kapıcı*, *bakkal*, *fırın*, *cadde*, *meydan*, *sahip* | voisin, voisine; quartier; concierge, gardien d’immeuble; épicerie (du coin); boulangerie, four; avenue, grande rue; place; propriétaire | FR-A1-4 (a1-u10): « supérette », « boutique », « petit commerce » accepted for *bakkal* (a1-u10-l04-e13) |
| *cüzdan*, *şemsiye*, *ceket*, *palto*, *şapka*, *bavul*, *eşya*, *oyuncak* | portefeuille, parapluie, veste, manteau, chapeau, valise, affaires, jouet | FR-A1-4 (a1-u10): *palto* from « paletot »; « pardessus » accepted |
| *hamam* and its words | hammam (*hamam* once, in `*…*`); *camekân* salle d’entrée et vestiaire; *göbek taşı* « la pierre du nombril »; *kese* gant rêche; *tellak*, *natır* employé, employée du bain; *Sıhhatler olsun!* « que ce soit la santé » | FR-A1-4 (a1-u10 interlude): « Le français n’a pas de formule toute faite pour cela » |
| *buçuk*, *çeyrek*, *geçe*, *kala*, *yarım* | et demie; quart; « et … » (à telle heure passée); « moins … »; midi et demi | FR-A1-4 (a1-u11) |
| *Kaç lira?*, *Ne kadar?*, *Elmanın kilosu kaç lira?* | C’est combien ? Ça coûte combien ?; Combien coûte le kilo de pommes ? | FR-A1-4 (a1-u11): « Les tomates sont à combien le kilo ? » accepted; « 150 TL » where « livres » would clash with a book |
| the four national days | *23 Nisan* Journée de la souveraineté nationale et des enfants; *19 Mayıs* Commémoration d’Atatürk, journée de la jeunesse et des sports; *30 Ağustos* le Jour de la Victoire; *29 Ekim* la fête de la République | FR-A1-4 (a1-u11 interlude): Lepetitjournal Istanbul’s names; written « **Le 30 août** (*30 Ağustos*) », since *Ağustos* can’t stand plain; *vali* « préfet » |
| *Hesap, lütfen*; *Afiyet olsun* | L’addition, s’il vous plaît; bon appétit, « Bonne dégustation ! » over a coffee | FR-A1-4 (a1-u12) |
| *sade*, *az şekerli*, *orta*, *şekerli*; *cezve*, *fincan*, *kahve falı*, *kız isteme* | nature (sans sucre), peu sucré, moyennement sucré, sucré; petite casserole à long manche; petite tasse; lecture du marc de café; demande en mariage | FR-A1-4 (a1-u12 interlude) |
| *ışık* (traffic) | le feu | FR-A1-4 (a1-u12-l01-e13): « La lumière est rouge » accepted too |
"""
LAST163 = "| *Ramazan Bayramı*, *Şeker Bayramı*, *Kurban Bayramı*, *İyi bayramlar!* | la fête de la fin du ramadan; la fête du sucre; la fête du sacrifice; Bonnes fêtes ! | FR-A1-3 (a1-u09): « bayram, bayrams » plain in French prose, the names in `*…*` |\n"
rep(LAST163, LAST163 + G163)

rep("FR-A1-2: *kanepe* canapé, *dans* danse, *alo* allô | FR-A1-1 (a1-u01, a1-u02): said once in the guides; *gol* is from English, not French. FR-A1-2: the three checked on sozluk.gov.tr; said in a hint, an explain and a lesson intro |",
    "FR-A1-2: *kanepe* canapé, *dans* danse, *alo* allô; FR-A1-4: *apartman* (« appartement », but the building), *asansör* ascenseur, *balkon* balcon, *palto* (« paletot ») manteau, *bisiklet* (« bicyclette ») vélo | FR-A1-1 (a1-u01, a1-u02): said once in the guides; *gol* is from English, not French. FR-A1-2: the three checked on sozluk.gov.tr; said in a hint, an explain and a lesson intro. FR-A1-4: the five checked on sozluk.gov.tr; said in three explains (a1-u10-l01-e01, a1-u10-l02-e08, a1-u12-l03-e13) |")

ROW = open(sys.argv[1] if len(sys.argv) > 1 else "Claude outputs/fr-a1-4-tr/log-row.md", encoding="utf-8").read().strip("\n")
if not s.endswith("\n"): s += "\n"
s += ROW + "\n"
open(P, "w", encoding="utf-8").write(s)
print("FR.md edited:", len(orig), "→", len(s))
