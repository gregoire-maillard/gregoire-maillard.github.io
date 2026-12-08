// The French edition's course in the Daily Turkmen app (APP-FR), filtered for the App Store's 4+ age rating like the
// English one: the same choices as content-4plus.mjs (read its header first), applied to the French tree
// (assets/data/turkmen/fr/, turkmen/TM-FR.md 5). The website and dailyturkmen.app/fr/ keep everything.
//
// The Turkmen of the French tree is the English edition's, byte for byte (TM-FR.md 1), so its edits are the same as in
// content-4plus.mjs: *çilim çekmek* (to smoke) becomes *surat çekmek* (to take photos), no *şerap* in the Nisa
// interlude, no *öldi* in the collectivization, Basat no longer fights a man-eater. The French around it is reworded
// here: « fumer » becomes « prendre des photos » (« ne… pas de photos » after a negative), « Défense de fumer » becomes
// « Défense de prendre des photos ». The French of these rewrites is AI-written, as the Turkmen is: the review sees it.
//
// Same rule shapes, same order, same checks as content-4plus.mjs; content-filter.mjs applies both, each to its tree.

// The app's own card, in French (the English card is in content-4plus.mjs).
export const DROP_CARDS = [
  "fc-0899", // çilim, cigarette
];

export const ADD_CARDS = {
  file: "flashcards/tm-fc-1001-1001.json",
  doc: {
    deck: "core-1000", range: [1001, 1001],
    source: "Propre à l’app (app-turkmen/scripts/content-4plus-fr.mjs)\u00a0: un mot du quotidien ajouté pour que le paquet de l’app compte toujours 1\u202f000 mots une fois le filtre 4+ appliqué. Le rang 1001 ne sert qu’à le placer après la liste\u202f; ce n’est pas un rang de fréquence. Traduction, exemple et note sont originaux.",
    cards: [
      { id: "fc-1001", rank: 1001, tk: "fotosurat", pos: "noun", fr: ["photo, photographie"],
        ex: { tk: "Bu ýerde surat çekmek gadagan.", fr: "Ici, il est interdit de prendre des photos." },
        forms: { acc: "fotosuraty" },
        note: "À l’oral, on dit souvent simplement *surat* (image, photo). *Surat çekmek*, c’est prendre une photo.",
        level: "a2", unit: "a2-u06" },
    ],
  },
};

export const EDITS = [
  // çekmek's note lists the uses of the verb
  { file: "flashcards/tm-fc-0001-0200.json", path: "cards/id=fc-0164/note", find: ", *çilim çekmek* (fumer)", replace: "" },
  // the verb in a1-u12-l02's word list and its matching pairs (a whole string: the REPLACE rules below change phrases)
  { file: "lessons/a1-u12-l02.json", path: "vocab/tk=çilim çekmek/fr", set: "prendre des photos" },
  { file: "lessons/a1-u12-l02.json", path: "exercises/id=a1-u12-l02-e01/pairs/4/1", set: "prendre des photos" },
  // a word bank: the French answer is built from tiles
  { file: "lessons/a2-u04-l02.json", path: "exercises/id=a2-u04-l02-e10/text", set: "Mon père prend parfois des photos." },
  { file: "lessons/a2-u04-l02.json", path: "exercises/id=a2-u04-l02-e10/answer", set: ["Mon", "père", "prend", "parfois", "des", "photos"] },
  { file: "lessons/a2-u04-l02.json", path: "exercises/id=a2-u04-l02-e10/distractors", set: ["jamais", "ne", "prenait"] },
  { file: "lessons/a2-u04-l02.json", path: "exercises/id=a2-u04-l02-e10/accept", set: ["Parfois, mon père prend des photos."] },
  // Nisa's rhytons: the kings drank from them, no wine (the French block already names none)
  { file: "culture/b1-u03.json", path: "blocks/4/tk", find: " olardan şerap içendirler.", replace: " olardan içendirler." },
  { file: "culture/b1-u03.json", path: "vocab/tk=şerap", drop: true },
  // Collectivization: the resistance stays, the deaths go
  { file: "culture/b1-u02.json", path: "blocks/4/tk", find: " we bu göreşde köp adam öldi.", replace: "." },
  { file: "culture/b1-u02.json", path: "blocks/4/fr", find: ", et la résistance armée au pouvoir soviétique, qui a duré jusqu’au début des années 1930, a coûté de nombreuses vies.", replace: "." },
  // Merv and the Mongols: the siege stays, the death toll goes
  { file: "culture/a2-u03.json", path: "blocks/4/text", find: "Les chroniqueurs du Moyen Âge parlent de centaines de milliers de morts\u202f; leurs chiffres sont invérifiables, mais la ville ne s’en est jamais remise.", replace: "La ville ne s’en est jamais remise." },
  // Dede Korkut: Basat defeats the giant
  { file: "culture/b1-u08.json", path: "blocks/1/fr", find: "le jeune Basat tue Tepegöz, un géant à un œil qui mange les hommes,", replace: "le jeune Basat vainc Tepegöz, un géant à un œil," },
  { file: "culture/b1-u08.json", path: "blocks/1/tk", find: "Basat ýigit adam iýýän Ýekegözi ýeňýär", replace: "Basat ýigit Ýekegözi ýeňýär" },
];

// Smoking → taking photos, everywhere in the French course. Applied in this order to each string: the Turkmen first,
// then whole sentences, then the phrases they contain (a negative takes « de photos »).
export const REPLACE = [
  ["çilim", "surat", 45],
  ["Çilim", "Surat", 12],
  ["Il ne fume pas. Il ne fumerait jamais.", "Il ne prend pas de photos. Il n’en prendrait jamais.", 1],
  ["la cigarette n’est pas fumée", "les photos ne sont pas prises", 1],
  ["On ne vend pas de cigarettes ici.", "On ne vend pas de photos ici.", 1],
  ["çekmek*\u00a0: fumer", "çekmek*\u00a0: prendre des photos", 1],
  ["Ne fumez pas", "Ne prenez pas de photos", 2],
  ["ne pas fumer", "ne pas prendre de photos", 1],
  ["peut pas fumer", "peut pas prendre de photos", 5],
  ["dois pas fumer", "dois pas prendre de photos", 2],
  ["fumer est interdit", "prendre des photos est interdit", 1],
  ["ne fument pas", "ne prennent pas de photos", 2],
  ["ne fume pas", "ne prend pas de photos", 9],
  ["de fumer", "de prendre des photos", 22],
];

// content-4plus.mjs's GUARD (Turkmen and English: the French tree cites English sources) and the same kinds in French.
// « fumée » (the smoke of a yurt's hearth) and « pot-de-vin » (a bribe) aren't matched; the English "coup" is left out
// (« d’un coup », « du premier coup », « tout à coup »), and « coup d’État » is matched instead.
import { GUARD as GUARD_EN, GUARD_OK as GUARD_OK_EN } from "./content-4plus.mjs";
const FR_WORDS = "fum(?:er|e|es|ent|ez|ons|ais|ait|aient|eur|eurs|euse|euses|erait|eraient)|cigar[\\p{L}\\p{N}]*|tabac[\\p{L}\\p{N}]*|" +
  "(?<!pots?-de-)vins?|alcool[\\p{L}\\p{N}]*|bières?|ivres?|ivresse|ivrogne[\\p{L}\\p{N}]*|drogu[\\p{L}\\p{N}]*|cocaïne|héroïne|cannabis|" +
  "tu(?:er|é|ée|és|ées|e|es|ent|ait|aient|a|èrent)|meurtr[\\p{L}\\p{N}]*|assassin[\\p{L}\\p{N}]*|armes?|fusils?|pistolets?|bombes?|" +
  "sexe[\\p{L}\\p{N}]*|massacr[\\p{L}\\p{N}]*|génocide|tortur[\\p{L}\\p{N}]*|cadavres?|exécut[\\p{L}\\p{N}]*|décapit[\\p{L}\\p{N}]*|" +
  "violen[\\p{L}\\p{N}]*|déport[\\p{L}\\p{N}]*|mange les hommes|mangeurs? d’hommes|coup d’[ée]tat";
if (!GUARD_EN.source.includes("|coup|")) throw new Error("content-4plus-fr.mjs: GUARD_EN has no |coup| to leave out");
export const GUARD = new RegExp(GUARD_EN.source.replace("|coup|", "|").replace(/\)\(\?!\[\\p\{L\}\\p\{N\}\]\)$/, "|" + FR_WORDS + ")(?![\\p{L}\\p{N}])"), "iu");

// Harmless matches: [file, word] (the word as it matched, lowercased).
export const GUARD_OK = [
  ...GUARD_OK_EN.filter(([, w]) => w !== "coup"),
  ["culture/a2-u01.json", "coup d’état"],              // the failed coup in Moscow, August 1991, as in English
  ["culture/a1-u04.json", "sexes"],                    // the bearers of a tradition, « des deux sexes »
  ["flashcards/tm-fc-0401-0600.json", "violent"],      // « un vent violent » (weather)
  ["culture/a1-u09.json", "smoking"],                  // « le smoking du soir », a dinner jacket at a wedding
];
