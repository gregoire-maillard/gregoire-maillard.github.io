# Uzbek A1 → B2 · Curriculum

What the Uzbek course (working name **Daily Uzbek**, to be served at `dailyuzbek.app` and `gregoiremaillard.com/uzbek/`) teaches, in which order, and in which conversation each part gets written. [UZ-PROJECT.md](UZ-PROJECT.md) says *how* content is written (schemas, style rules, workflow); this file says *what* goes where. [UZ-PROMPTS.md](UZ-PROMPTS.md) holds the prompt to paste into each conversation.

This file is also the **registry** of unit IDs, grammar-point IDs and batches. `scripts/uzbek/validate.mjs` (forked from the Turkmen validator in UZ-BUILD-1) parses it, and unit files must match it: same unit titles, the same grammar points in the same order. To change the plan, edit this file first, then the JSON, then run the validator.

The course is modelled on Daily Turkmen (`turkmen/TM-CURRICULUM.md`) and, for B2, on Daily Turkish (`turkish/CURRICULUM.md`): same path of units and lessons, same exercise types, same batch rhythm. It is **not a translation of either**, and it is never taught by comparison with Turkish or Turkmen: learners are English speakers who start from zero. The order and content of units follow Uzbek grammar (see "Notes for writers" below), and every interlude and cultural reference is about Uzbekistan and the Uzbeks.

All Uzbek in this file is in the **2027 alphabet** (UZ-PROJECT.md 7.1): ö, ğ, ş, ç for the 1995 oʻ, gʻ, sh, ch.

Scope: **A1, A2, B1 and B2** (46 units). C1 may follow once B2 is written and reviewed; its unit IDs (`c1-u01`…) stay free.

Line formats the validator reads (keep them exact, as in the Turkish and Turkmen files):

| What | Format |
|---|---|
| Level | `## A1 · First steps` |
| Unit | `#### a1-u01 · English title · Uzbek tagline` |
| Grammar point | two-space indent under `- Grammar:`, then ``- `gp-id` — description`` |
| Interlude | `- Interlude: **Title** — one-line description` |
| Batch | `- Batch: A1-1` |
| Batch table row | `\| A1-1 \| a1-u01, a1-u02, a1-u03 \| focus \|` |

**Suffix notation.** Standard Uzbek has no vowel harmony, so a suffix has one shape, and the notation only needs brackets: a letter in brackets appears after a consonant only, or after a vowel only, as the guide for each suffix says. -(i)m gives *kitobim* after a consonant and *onam* after a vowel; -(s)i gives *uyi* and *onasi*; -(i)b gives *kelib* and *öqib*; -(a)yotgan gives *kelayotgan* and *öqiyotgan*; -a/-y is the present-future, *kelaman* and *öqiyman*. One alternation is written out: the suffixes that start with g (-ga, -gan, -gaç, -gunça, -gani, -gina) start with k after a stem in k and with q after a stem in q (*yurakka*, *ekkan*, *qişloqqa*, *çiqqan*); guides write it as "-ga (-ka, -qa)", and the morphology engine writes G (UZ-PROJECT.md 3). After a stem in ğ the form is open question 2.

## Notes for writers: where the Turkmen and Turkish templates go wrong for Uzbek

**Who the course is for:** English speakers learning Uzbek from scratch. They know no Turkish or Turkmen, and the course never compares Uzbek with either (UZ-PROJECT.md section 1). This section is only for the people and conversations writing the course, who start from Daily Turkmen's code, schemas and files and from Daily Turkish's B2: it lists what those carry over that is wrong for Uzbek. None of it is shown to learners, and none of it should be phrased as a comparison in the content.

Read this before writing any batch. Every point below changes what a unit teaches or how an exercise is checked.

- **Alphabet.** 28 letters and the tutuq belgisi, in the official order of the 2027 law: a b d e f g ğ h i j k l m n o ö p q r s ş ç t u v x y z, then ʼ. No c, w, ä, ü, ý, ň, ž, ı. **q** and **k** are different letters (*qol-* stay, *kel-* come), and so are **x** and **h** (*xat* letter, *hat* doesn't exist; *xona* room, *hona* doesn't). **ö** is the vowel of *söz*; plain **o** sounds close to the vowel of English *law* or British *hot*. **ng** is two letters, n and g, as in English *sing* (*yangi*, *ming*, *köngil*). **y** is only ever a consonant. The tutuq belgisi ʼ (U+02BC) is a sign, not a letter: it marks a catch or a long vowel in Arabic loans (*maʼno*, *sanʼat*, *taʼlim*, *şeʼr*, *eʼlon*). UZ-PROJECT.md 7.1 has the spelling rules; the 1995 spelling appears only as a citation (`~Oʻ~`).
- **No vowel harmony in standard Uzbek: one form per suffix.** The plural is always -lar (*kitoblar*, *köllar*, *uylar*), the locative always -da, the ablative -dan, the accusative -ni, the genitive -ning, the question particle -mi, the possessives -(i)m, -(i)ng, -(s)i, -(i)miz, -(i)ngiz. Drop every harmony rule, harmony colour, harmony note and "-lar/-ler" of the templates; the Turkmen engine's A, Y and Ä and its rounding rule don't apply. Never write that a suffix "takes e after front vowels".
- **-ga, -gan, -gaç, -gunça and -gani after k and q.** These suffixes begin with k after a final k and with q after a final q: *yurakka*, *ekkan*, *ekkaç*, *ekkunça*; *qişloqqa*, *çiqqan*, *çiqqaç*, *çiqqunça*, *çiqqani*. -gina and -gi have their own small sets of forms (*birgina*; *bugungi*, *qişki*): open question 2. After ğ: open question 2. Exercises that test these forms need `reject` entries with a why for the predictable *qişloqga*, *çiqgan*.
- **k → g and q → ğ before a vowel**, in nouns of two or more syllables, before the possessive -(i)m, -(i)ng, -(s)i and other vowel-initial suffixes: *yurak → yuragim, yuragi*; *qişloq → qişloğim, qişloği*; *eşik → eşigi*; *qoşiq → qoşiği*. Not before a consonant: *yurakni*, *qişloqda*, *qişloqning*. One-syllable words and many Arabic and Russian loans keep their consonant (*huquqi*, *parki*): the list is open question 3. There is **no** p → b, t → d or ç → j voicing in the spelling: *kitob*, *maktab*, *daraxt* are written as they are and keep their letters (*kitobi*, *daraxti*).
- **Vowel loss** before a vowel, in a short list: *burun → burni*, *öğil → öğli*, *oğiz → oğzi*, *singil → singlim*, *qorin → qorni*, *bağir → bağri*, *şahar → şahri*; *ism*, *fikr*, *umr*, *şeʼr* already end in two consonants and add -i, -im (*fikrim*). The engine keeps the list (UZ-PROJECT.md 3).
- **"To be" takes its ending in the first and second persons.** *Men talabaman, sen talabasan, biz talabamiz, siz talabasiz*; the third person has nothing (*U talaba*), or -dir in careful and written style (*U öqituvçidir*), and the plural may add -lar (*Ular talaba(lar)*). There is no zero form after *men* or *sen*: *Men talaba* is a mistake to reject with a why. "Not" is *emas* with the same endings (*talaba emasman*). Open questions 1 and 4.
- **The question particle -mi is written attached** and has one form. With "to be", with -gan and with -moqçi it comes **before** the second-person endings (*talabamisiz?*, *talabamisan?*, *kelganmisiz?*, *bormoqçimisiz?*); with the other verb forms it comes **after** the ending (*kelasizmi?*, *kelyapsizmi?*, *keldingizmi?*, *kelsangizmi?*). Open question 5 lists the forms to confirm. -mi typed apart is "almost" (UZ-PROJECT.md 6.4).
- **Two presents.** The present-future -a/-y (*kelaman*, *öqiyman*, *işlayman*) is used for habits **and** for the future; the present continuous -yap (*kelyapman*, *öqiyapman*, *işlayapman*) for what is going on now. The third person is -di after -a (*keladi*) and -ti after -yap (*kelyapti*). Formal writing has -moqda (*davom etmoqda*) and literature -(a)yotir (b2-u05). The Turkmen pair -ýAr / -Ar does not map onto these: don't port its uses, examples or accept rules.
- **Personal endings come in three sets.** The "to be" set -man, -san, ∅, -miz, -siz, -lar (copula, -gan, -moqçi, -(a)yotgan edi…); the present set -man, -san, **-di**, -miz, -siz, -di(lar) (-a, and -yap with -ti); the past set -m, -ng, ∅, -k, -ngiz, -lar (-di, edi, -sa). The possessive set -(i)m, -(i)ng, -(s)i… carries the person in *borişim kerak*, *kelganimda*. `gp-person-endings-types` (a2-u01) puts them side by side.
- **Three pasts and two particles.** -di for a past the speaker saw or is sure of (*keldi*); -gan with the "to be" endings for experience and what is the case now (*Samarqandda bölganman*); -(i)b(di) for what the speaker found out or heard (*U kelibdi*; in speech *kelipti*: open question 6). *Ekan* marks something just found out or realized (*U öqituvçi ekan*), *emiş* hearsay (*U kelgan emiş*). The Turkmen -(Y)pdYr and *eken* rules don't carry over.
- **No future suffix with its own endings.** The future is the present-future -a (*Ertaga boraman*); intention is -moqçi with the "to be" endings (*bormoqçiman*); the participle -adigan (*keladigan*) refers to what will or usually happens; -ajak is literary (b2-u05). There is nothing like the Turkmen -jAk that needs a subject.
- **Ability is -a olmoq**, not a converb + "know": *kela olaman*, *öqiy olaman*, negative *kela olmayman* (in speech also *kelolmayman*). Knowing how is *bilmoq* with a verbal noun or a language (*suzişni bilaman*, *özbekça bilaman*). **Necessity** is -(i)şi kerak with the possessive (*borişim kerak*, *borişingiz kerak*), or the needer in the dative with a noun (*Menga suv kerak*).
- **Helper verbs after -(i)b** carry much of the meaning: *turmoq, ötirmoq, yotmoq, yurmoq* for something going on or lasting (*öqib ötiribdi*), *bermoq* for someone else, *olmoq* for oneself, *körmoq* for trying, *çiqmoq* for right through, *qöymoq* and *yubormoq* for suddenly or for good, *qolmoq* for without meaning to, *ketmoq, taşlamoq, bitirmoq* in B2, and -a with *bermoq* and *qolmoq*. They are taught as meanings, with fair accept lists where English can't show the nuance (b1-u08, b2-u06). Ability is *-a olmoq* (above), not one of these.
- **sen, siz and the polite plural.** *Siz* is the polite singular as well as the plural (several people: *sizlar*). A respected third person is often spoken of in the plural: *Dadam keldilar*, *Ustoz aytdilar*. Dialogues use it for parents, teachers and elders; answers accept the singular too.
- **-(i)ş- has three jobs.** It makes verbs of doing something together (*körişmoq*, *gaplaşmoq*, *tanişmoq*), marks a plural subject in everyday speech (*Ular kelişdi*, *borişadi*: open question 4), and makes the verbal noun (*keliş*, *öqiş*, b1-u04). Keep the three apart in guides.
- **Pronouns.** *u* is he, she, it and that; its cases are *unga, uni, uning, undan, unda*; *bu* and *şu* add an n (*bunga, buni, şunda*). *mening, sening* are the genitives (my, your). There is no *maňa*-type change: *menga, senga*.
- **Numbers.** A noun after a number or *köp* stays singular (*ikki kitob*, *köp odam*). The counter -ta follows a number when counting things (*ikkita olma*, *Neçta?*), never with time or people's ages. Ordinals are -(i)nçi (*birinçi, ikkinçi, uçinçi*), written with digits and a hyphen: *5-sinf*, *2027-yil 22-aprel*. Month names follow the official spelling (*sentabr, oktabr*, no y) and are written in lowercase, like the days.
- **No apostrophe before suffixes**, on any word: *Toşkentda*, *Azizaning*, *Özbekistonga*. A hyphen only after digits (*2027-yilda*, *5-sinfda*). The only apostrophe-like sign in Uzbek text is the tutuq belgisi ʼ inside words.
- **Loans.** Persian: -xona (*çoyxona*), -dor (*qarzdor*), -kor (*ijodkor*), *be-* and *no-* (*bepul*, *notöğri*), and much everyday vocabulary (*şahar*, *non*, *döst*, *dökon*). Arabic: the tutuq belgisi (*maʼno*), final clusters (*fikr, umr, ism*), and many abstract nouns (*vaqt, hayot, savol, javob*). Russian (and through it international) words keep a Latin transliteration of their Russian spelling (*kompyuter, metro, avtobus, poyezd, sentabr, litsey, sirk*), are stressed where Russian stresses them, and take Uzbek suffixes normally (*metroda*, *avtobusga*). In speech many Russian words appear that the standard replaces (b2-u08); lessons use the standard word.
- **Word order** is subject, object, verb; a bare object sits right before the verb (*Men kitob öqiyman*), a definite object in -ni can move. Everything that describes a noun comes before it (b1-u05).
- **Stress** falls on the last syllable as a rule; the "to be" endings, -mi, -dir, -ku, -çi and -da don't take it (*talabaman* is ta-la-BA-man). Guides give the usual pattern, not every case. Russian loans keep their own stress.
- **No speech.** As in Daily Turkmen: guides describe sounds in plain English (UZ-PROJECT.md 7.2), and a1-u01 trains reading and spelling instead of listening.

## Overview

| Level | Title | Units | Lessons per unit | Content batches | Interlude format |
|---|---|---|---|---|---|
| A1 | First steps | 12 | 4 | 4 | English, with a 2–4 sentence Uzbek mini-read |
| A2 | Everyday life | 12 | 4 | 4 | English, with a 4–6 sentence Uzbek mini-read |
| B1 | Stories and clauses | 12 | 4 | 5 | Parallel Uzbek and English paragraphs |
| B2 | Nuance and register | 10 | 4 | 5 | Uzbek, with a glossary and a short English summary |
| **Total** | | **46** | **184 lessons** | **18** | **46 interludes** |

Expect about 2,000 exercises written (10–14 per lesson, of which the player plays 10), 46 grammar guides, 46 culture interludes and 1,600 flashcards. A grammar point is *introduced* in the unit listed below; any later unit may practise it again.

No `listen` exercises in this version: browsers have no Uzbek text-to-speech voice (UZ-PROJECT.md, section 2). Every other exercise type of the Turkish course is used, `open` from B2.

## Conjugation and grammar coverage

Every finite verb form taught from A1 to B2, shown on *kelmoq* (to come) and, for "to be", on *talaba* (student), with the unit that introduces it. Negative and question forms are taught with each form; the question particle -mi is written attached.

| Form | Example | Introduced in |
|---|---|---|
| Present "to be" | Men talabaman; U talaba; U talabadir | `gp-copula-endings`, `gp-copula-dir` (a1-u03) |
| "Not" with nouns | Men talaba emasman; Talaba emasmi? | `gp-emas` (a1-u03) |
| Questions with "to be" | Siz talabamisiz? Sen talabamisan? | `gp-question-mi` (a1-u04) |
| Present-future -a/-y | kelaman, kelmayman, kelasizmi? | `gp-present-future`, `gp-present-future-negative` (a1-u07) |
| Present continuous -yap | kelyapman, kelmayapman, kelyapsizmi? | `gp-present-continuous`, `gp-present-continuous-negative` (a1-u10) |
| Imperative, 2nd person | kel, keling, kelingiz, kelinglar; kelma, kelmang | `gp-imperative` (a1-u12) |
| Past -di | keldim, kelmadim, keldingmi? | `gp-past-di`, `gp-past-di-negative-question` (a2-u01) |
| Past "to be" edi | talaba edim, talaba emas edim, bor edi, yöq edi | `gp-edi`, `gp-edi-negative-question` (a2-u02) |
| Found-out "to be": ekan (first look) | talaba ekan, bor ekan | `gp-ekan-intro` (a2-u02) |
| Intention -moqçi | kelmoqçiman, kelmoqçi emasman, kelmoqçimisiz? | `gp-moqchi`, `gp-moqchi-negative-question` (a2-u03) |
| Perfect -gan with endings | kelganman, kelmaganman, kelganmisiz? | `gp-gan-perfect`, `gp-gan-negative-question` (a2-u04) |
| Ability -a olmoq | kela olaman, kela olmayman, kela oldim | `gp-a-olmoq`, `gp-a-olmoq-negative` (a2-u05) |
| Necessity -(i)şi kerak | kelişim kerak, kelişim kerak emas | `gp-ishi-kerak` (a2-u06) |
| Optative -ay, -aylik | kelay, kelaylik; kelmay, kelmaylik | `gp-optative-ay` (a2-u07) |
| Imperative, 3rd person -sin | kelsin, kelsinlar, kelmasin | `gp-imperative-3rd` (a2-u07) |
| Past continuous -(a)yotgan edi | kelayotgan edim, kelmayotgan edim | `gp-past-continuous` (b1-u01) |
| Pluperfect -gan edi | kelgan edim, kelmagan edim | `gp-pluperfect` (b1-u01) |
| Past habit -ar edi | kelar edim, kelmas edim | `gp-ar-edi` (b1-u02) |
| Was going to -moqçi edi | kelmoqçi edim | `gp-moqchi-edi` (b1-u02) |
| Had to -(i)şi kerak edi | kelişim kerak edi | `gp-ishi-kerak-edi` (b1-u02) |
| Could -a olar edi | kela olar edim | `gp-a-olar-edi` (b1-u02) |
| Found out or heard -(i)b(di) | kelibman, kelibsan, kelibdi, kelmabdi | `gp-ibdi`, `gp-ibdi-vs-di` (b1-u03) |
| ekan after verbs | kelgan ekan, keladigan ekan, kelayotgan ekan | `gp-ekan-verbs` (b1-u03) |
| Hearsay emiş | kelgan emiş, kelar emiş | `gp-emish` (b1-u03) |
| Conditional -sa | kelsam, kelsang, kelsa, kelsak, kelsangiz, kelsalar; kelmasam | `gp-conditional-sa` (b1-u09) |
| Real conditions with bölsa | kelgan bölsam, kelayotgan bölsam, talaba bölsam | `gp-conditional-real` (b1-u09) |
| Unreal present | kelsam, … kelar edim | `gp-unreal-present` (b2-u02) |
| Unreal past | kelgan bölsam, … kelar edim; kelgan bölar edim | `gp-unreal-past` (b2-u02) |
| Wishes | kaşki kelsam; kaşki kelsam edi | `gp-kashki`, `gp-sa-edi` (b2-u02) |
| Formal present -moqda | kelmoqda, kelmoqdalar | `gp-moqda` (b2-u05) |
| Literary present -(a)yotir | kelayotir | `gp-yotir` (b2-u05) |
| Literary future and aorist -ajak, -ur | kelajak (as a word), kelur | `gp-ajak-ur` (b2-u05, recognition) |

The personal endings are taught explicitly: the "to be" set (-man, -san, ∅, -miz, -siz, -lar) in `gp-copula-endings`, the present set (-man, -san, -di, -miz, -siz, -di or -dilar) in `gp-present-future`, the past set (-m, -ng, ∅, -k, -ngiz, -lar) in `gp-past-di`, the three compared in `gp-person-endings-types`, and the persons of the imperative and optative in `gp-imperative`, `gp-optative-ay` and `gp-imperative-3rd`. UZ-MORPH checks the exact endings of each form against the sources it can reach before A1-2 is written.

| Area | Forms | Introduced in |
|---|---|---|
| Voice | passive, impersonal passive, reflexive, causative, reciprocal and plural -(i)ş | b1-u10, b1-u11 |
| Participles | -(a)yotgan, -gan, -adigan, -(u)vçi; -ar, -mas | b1-u05, b1-u02 |
| Verbal nouns | -(i)ş with cases and possessives, -moq, -uv, -gan- and -(i)ş- fact clauses (-ganini, -ganligini, -işini), -maslik | b1-u04, b1-u06, b2-u04 |
| Converbs | -(i)b, -ganda, -gaç, -gunça, -gandan keyin, -işdan oldin and -masdan oldin, -masdan and -may, -ganidan beri, -a -a, -gani, -gan sari, -ar ekan, -gani sababli, -gan taqdirda, -magunça | a2-u11, b1-u07, b2-u04, b2-u09 |
| Helper verbs after -(i)b and -a | turmoq, ötirmoq, yotmoq, yurmoq; bermoq, olmoq, körmoq; çiqmoq, qöymoq, yubormoq, qolmoq; ketmoq, taşlamoq, bitirmoq; -a olmoq (ability), -a bermoq, -a qolmoq | a2-u05, b1-u08, b2-u06 |
| Nouns | plural, six cases, possessives, genitive, compounds, -dagi, -gi, -niki, k → g and q → ğ, vowel loss | a1-u02 to a1-u12, a2-u10 |
| Word building | -çi, -li, -siz, -lik, -xona, -dor, -doş, -ça, -jon, -roq; causative and passive stems | a2-u08, a2-u12, b1-u10, b1-u11 |

## A1 · First steps

Letters and sounds, the noun system and its cases, "to be" with its endings, and the two presents. Four lessons per unit, 10–14 short exercises per lesson (10 played), 5–10 new words per lesson. Interludes are in English with a few Uzbek sentences that use only what has been taught.

#### a1-u01 · Letters and greetings · Salom! Qalaysiz?
- Grammar:
  - `gp-alphabet` — the 28 letters of the 2027 alphabet and the tutuq belgisi ʼ, in their official order; the four new letters beside their 1995 spellings (ö and oʻ, ğ and gʻ, ş and sh, ç and ch), capitals; no c or w; the Cyrillic still seen on signs, named only
  - `gp-pronunciation` — one letter, one sound: o against ö, q against k, x against h, ğ, j, ng, the tutuq belgisi; the six vowels
  - `gp-stress` — stress usually on the last syllable; endings that never take it
  - `gp-sen-siz` — *sen* and *siz*: who you call which, and the polite *siz* of greetings (*Qalaysiz?*, *Yaxşimisiz?*)
  - `gp-sentence-basics` — the big picture: suffixes stack on a root, the verb comes last, no gender, no articles; *Mening ismim Aziza.*
- Vocabulary: greetings and goodbyes (*Assalomu alaykum*, *Salom*, *Qalaysiz?*, *Yaxşimisiz?*, *Yaxşi*, *Rahmat*, *Xayr*), courtesy words (*iltimos*, *keçirasiz*, *marhamat*), *ha* and *yöq*, introducing yourself (*Mening ismim …*, *Tanişganimdan xursandman*)
- Interlude: **A century of alphabets** — Uzbek in the Arabic script, the Latin alphabet of 1928, Cyrillic from 1940, the Latin alphabets of 1993 and 1995, and the revision that takes effect on 22 April 2027
- Batch: A1-1

#### a1-u02 · This and that · Bu nima?
- Grammar:
  - `gp-demonstratives` — *bu*, *u* and *şu* as adjectives and pronouns (*bu kitob*, *u uy*); *bular*, *ular*, *şular*; *Bu nima? Bu kim?*
  - `gp-plural` — the plural -lar (*kitoblar*, *uylar*, *öqituvçilar*), and where Uzbek uses it less than English
  - `gp-one-form-suffixes` — a suffix has one shape whatever the vowels of the word: *kitoblar*, *köllar*
  - `gp-bir-indefinite` — *bir* as "a" and "one"; no word for "the"
  - `gp-nima-kim` — *nima* and *kim*; the noun sentence with nothing for "is" in the third person (*Bu kitob*)
- Vocabulary: classroom and everyday objects, colours (*oq, qora, qizil, kök, yaşil, sariq*)
- Interlude: **The Registan of Samarkand** — three madrasas around one square, built from the 15th to the 17th century, and their tilework
- Batch: A1-1

#### a1-u03 · Who I am · Men talabaman
- Grammar:
  - `gp-personal-pronouns` — *men, sen, u, biz, siz, ular*; *siz* for one person; when the pronoun stays
  - `gp-copula-endings` — "to be" as endings: -man, -san, -miz, -siz (*talabaman, talabasan, talabamiz, talabasiz*); nothing in the third person (*U talaba*); -lar or not for *ular*
  - `gp-copula-dir` — -dir in the third person in careful and written style (*U öqituvçidir*), and when it is left out (open question 1)
  - `gp-emas` — *emas* "not" with nouns and adjectives, with the same endings (*talaba emasman*, *U talaba emas*)
  - `gp-nationality-words` — nationalities and where people are from: *özbek, ingliz, rus, amerikalik*; -lik on places as a fixed phrase (*toşkentlik*), taught in full in a2-u12
- Vocabulary: countries and nationalities, jobs (*talaba, öqituvçi, şifokor, haydovçi, öquvçi*), states (*band, kasal, xursand, çarçagan*)
- Interlude: **Uzbek names** — names that carry a meaning or a wish, surnames in -ov and -ova, and the patronymics with *öğli* and *qizi*
- Batch: A1-1

#### a1-u04 · Questions · Siz öqituvçimisiz?
- Grammar:
  - `gp-question-mi` — the particle -mi, written attached: before the second-person endings of "to be" (*öqituvçimisiz?*, *talabamisan?*), after a noun in the third person (*U talabami?*), after *emas* (*emasmi?*)
  - `gp-chi` — -çi "and you?, what about …?" (*Siz-çi?*, *Akangiz-çi?*), a word learners hear constantly
  - `gp-question-words` — *kim, nima, qayer, qaçon, qanday, nega, neça, qaysi*; no -mi with a question word
  - `gp-answers` — *ha, yöq, albatta*; *Yöq, … emas*; answering with the word asked about
  - `gp-ham` — *ham* "also, too" and *ham … ham* "both … and"
- Vocabulary: common adjectives and their opposites, how-are-you exchanges
- Interlude: **Tashkent** — the capital: its old town and Çorsu, its avenues rebuilt after 1966, and today's growth
- Batch: A1-2

#### a1-u05 · Where is it? · Kitob qayerda?
- Grammar:
  - `gp-locative` — the locative -da "in, at, on", one form for every word (*uyda, maktabda, Toşkentda*); with "to be": *Qayerdasiz? Uydaman.*
  - `gp-bor-yoq` — *bor* and *yöq*: "there is" and "there isn't"; *bormi?*, *yöqmi?*; *Menda qalam bor*
  - `gp-place-words` — *içida, ustida, tagida, yonida, oldida, orqasida* after a noun (*stol ustida*, *uy oldida*), as fixed phrases; the full construction comes in a2-u09
  - `gp-here-there` — *bu yerda, şu yerda, u yerda, qayerda*; *menda, senda, unda*
  - `gp-proper-nouns` — names and numbers take suffixes directly, without an apostrophe (*Toşkentda, Azizada, 2027-yilda*)
- Vocabulary: rooms and furniture, places in the city, here and there
- Interlude: **The mahalla** — the neighbourhood community: houses around courtyards, its elders and committee, weddings and *haşar*
- Batch: A1-2

#### a1-u06 · My things · Mening kitobim
- Grammar:
  - `gp-possessive-suffixes` — -(i)m, -(i)ng, -(s)i, -(i)miz, -(i)ngiz, -lari after a consonant and after a vowel (*kitobim, kitobing, kitobi*; *onam, onang, onasi*)
  - `gp-possessive-kq` — k → g and q → ğ before a vowel (*yurak → yuragim*, *qişloq → qişloğim*), and the words that keep their consonant (open question 3)
  - `gp-possessive-pronouns` — *mening, sening, uning, bizning, sizning, ularning* before a possessed noun; dropping them
  - `gp-have` — "I have" two ways: *Mening kitobim bor* (I own a book) and *Menda kitob bor* (I have a book on me, with me); *yöq* for "don't have"
- Vocabulary: belongings, clothes, things in a bag
- Interlude: **Green tea and the çoyxona** — *kök çoy* in a *piyola*, the host's half-filled bowl, and the teahouse
- Batch: A1-2

#### a1-u07 · Every day and tomorrow · Har kuni işlayman
- Grammar:
  - `gp-infinitive-stem` — the infinitive -moq and the stem (*kelmoq → kel-*, *öqimoq → öqi-*, *işlamoq → işla-*)
  - `gp-present-future` — -a after a consonant and -y after a vowel, with -man, -san, -di, -miz, -siz, -di (*boraman, öqiyman, işlayman; u boradi*); the third person plural (open question 4)
  - `gp-present-future-negative` — -may (*bormayman, öqimayman*) and questions (*Borasizmi?*, *Bormaysizmi?*)
  - `gp-present-future-uses` — habits and the future in one form, told apart by time words (*har kuni, doim, baʼzan, ertaga*)
  - `gp-third-plural` — *ular boradi*, *boradilar* and *borişadi*: what each sounds like, and what answers accept
- Vocabulary: about 15 everyday verbs (*kelmoq, ketmoq, bormoq, qilmoq, öqimoq, yozmoq, içmoq, yemoq, işlamoq, gapirmoq, tuşunmoq, bilmoq, xohlamoq, yaşamoq, kutmoq*), time words
- Interlude: **Non and the tandir** — the round flat bread stamped with a pattern, baked on the wall of a clay oven, and the respect it is shown
- Batch: A1-3

#### a1-u08 · To and from · Bozorga boraman
- Grammar:
  - `gp-dative` — the dative -ga "to, toward" (*bozorga, uyga, Toşkentga*); verbs that take it (*qaramoq, kirmoq, yordam bermoq, telefon qilmoq*)
  - `gp-dative-kq` — -ka after k and -qa after q (*yurakka, qişloqqa*), and after ğ as UZ-MORPH settles (open question 2)
  - `gp-ablative` — the ablative -dan "from, out of" (*uydan, Toşkentdan*); verbs that take it (*qörqmoq, söramoq*); *-dan … -ga* "from … to"
  - `gp-pronoun-cases` — *menga, senga, unga, bizga, sizga, ularga*; *mendan, sendan, undan*; *qayerga, qayerdan*, *bu yerga, bu yerdan*
  - `gp-motion-verbs` — *bormoq* (to go there), *kelmoq* (to come), *ketmoq* (to leave), *qaytmoq* (to return)
- Vocabulary: transport (*avtobus, metro, poyezd, samolyot, taksi*), directions (*öng, çap, töğri*)
- Interlude: **Bukhara** — the old city of madrasas, domed bazaars and the Kalon minaret, and its UNESCO listing
- Batch: A1-3

#### a1-u09 · Objects and family · Akamning kitobini öqiyman
- Grammar:
  - `gp-accusative` — -ni only on definite objects (*Kitob öqiyman* against *Kitobni öqiyman*); names and pronouns always take it (*meni, seni, uni, bizni, sizni, ularni; buni, şuni*)
  - `gp-genitive` — -ning (*akamning, Azizaning, uyning*); *mening, sening, uning*
  - `gp-genitive-possessive` — the possessor in -ning and the possessive on the second noun (*akamning kitobi*, *uyning eşigi*); dropping the genitive pronoun
  - `gp-vowel-loss` — vowel loss before a vowel (*öğil → öğlim*, *singil → singlim*, *burun → burni*, *oğiz → oğzi*)
  - `gp-family-words` — *ota, ona, aka, uka, opa, singil, buva, buvi, öğil, qiz*: who is older and who is younger; *dada* and *oyi*
- Vocabulary: family, people, the body
- Interlude: **Aka, opa, -jon: how Uzbeks address each other** — kinship words for strangers, -jon for affection, and the respectful *siz* and plural
- Batch: A1-3

#### a1-u10 · Right now · Hozir nima qilyapsan?
- Grammar:
  - `gp-present-continuous` — -yap with -man, -san, -ti, -miz, -siz (*kelyapman, kelyapti*), after a vowel (*öqiyapman, işlayapman*)
  - `gp-present-continuous-negative` — -mayap (*kelmayapman*) and questions (*Kelyapsizmi?*)
  - `gp-yap-vs-a` — -yap for what is going on now, -a for habits and the future (*Hozir işlayapman* / *Har kuni işlayman*)
  - `gp-time-now` — *hozir, bugun, şu kunlarda, hali*
- Vocabulary: daily routine, a phone call (*Allo? Nima qilyapsan?*), the weather (*Yomğir yoğyapti*)
- Interlude: **Navruz** — the spring new year of 21 March: *sumalak*, visits and games, and the multinational UNESCO listing that includes Uzbekistan
- Batch: A1-4

#### a1-u11 · Numbers, time and prices · Soat neça?
- Grammar:
  - `gp-numbers` — numbers up to the millions; how compounds are built (*yigirma beş*, *ikki ming yigirma yetti*)
  - `gp-counting-ta` — the singular after a number (*ikki kitob*), and -ta with numbers and *neça* (*ikkita kitob*, *Neçta?*); *bir* and *bitta*
  - `gp-ordinals` — -(i)nçi (*birinçi, ikkinçi, uçinçi*), written with digits and a hyphen (*5-sinf*, *2027-yil*)
  - `gp-telling-time` — *Soat neça?* and *Soat neçada?*; *yarim*; minutes past and to (open question 8)
  - `gp-dates` — days, months and dates (*2027-yil 22-aprel*), month names as the official spelling writes them (*sentabr, oktabr*), in lowercase
  - `gp-age-price` — asking and giving age (open question 8); prices in *söm* (*Neça pul?*, *Bu qança turadi?*)
- Vocabulary: numbers, the clock, days, months, seasons, prices
- Interlude: **The Çorsu bazaar** — Tashkent's great market under its blue dome: spices, dried fruit, bread and bargaining
- Batch: A1-4

#### a1-u12 · Requests · Kiring, ötiring!
- Grammar:
  - `gp-imperative` — the bare stem for *sen* (*Kel!*), -(i)ng for *siz* (*Keling, Ötiring, Öqing*), -(i)ngiz as more polite, -(i)nglar for several friends; negatives -ma and -mang; *iltimos*
  - `gp-bilan` — *bilan* "with, by, and" (*onam bilan, avtobus bilan, men bilan*), written as a separate word
  - `gp-uchun` — *uçun* "for" (*sen uçun, şuning uçun, Özbekiston uçun*)
  - `gp-conjunctions-basic` — *va, lekin, ammo, yoki*
- Vocabulary: at table and in a café (*Marhamat, Oling, Yoqimli iştaha, Hisob, iltimos*), household instructions
- Interlude: **Palov** — the rice dish of the Uzbek table: the *qozon*, the cook, carrots and meat, and the UNESCO listing of palov culture (2016)
- Batch: A1-4

## A2 · Everyday life

The past, the perfect, intention, ability and need, comparison, postpositions, the first converbs and word building. Four lessons per unit, 10–14 exercises per lesson (10 played), 5–8 new words per lesson. Interlude mini-reads grow to 4–6 Uzbek sentences.

#### a2-u01 · The past · Keça nima qildingiz?
- Grammar:
  - `gp-past-di` — -di with its own endings -m, -ng, ∅, -k, -ngiz, -lar (*keldim, kelding, keldi, keldik, keldingiz, keldilar*)
  - `gp-past-di-negative-question` — *kelmadim*, *keldingmi?*, *kelmadingizmi?*
  - `gp-person-endings-types` — the three sets of personal endings side by side, and which forms take which
  - `gp-time-past` — *keça, ötgan hafta, … oldin* (*ikki kun oldin*), *hali* (not yet), *allaqaçon* (already)
- Vocabulary: the weekend, time expressions
- Interlude: **Amir Temur** — the 14th-century conqueror from Kesh, his capital Samarkand, and how he is remembered, with views attributed where accounts differ
- Batch: A2-1

#### a2-u02 · Was, were, it turns out · Men talaba edim
- Grammar:
  - `gp-edi` — *edi* after nouns and adjectives, with the past endings (*talaba edim, uyda edi, çarçagan edik*)
  - `gp-edi-negative-question` — *bor edi, yöq edi, emas edi*; questions (open question 5)
  - `gp-ekan-intro` — *ekan* on nouns for something found out (*U öqituvçi ekan*), positive only, and the tale opening *Bor ekan, yöq ekan*; its full use comes in b1-u03
- Vocabulary: childhood, weather, feelings in the past
- Interlude: **Nasriddin Afandi** — the trickster-sage of Uzbek anecdotes and a few of his best-known stories
- Batch: A2-1

#### a2-u03 · Plans · Ertaga kinoga bormoqçiman
- Grammar:
  - `gp-moqchi` — -moqçi with the "to be" endings (*bormoqçiman, bormoqçisan, bormoqçi*)
  - `gp-moqchi-negative-question` — *bormoqçi emasman*, *bormoqçimisiz?*
  - `gp-future-a` — the present-future for what will happen (*Ertaga yomğir yoğadi*), -moqçi for what someone means to do
  - `gp-future-time-words` — *ertaga, indinga, keyingi hafta, kelasi yil, … dan keyin*
- Vocabulary: holidays and travel planning
- Interlude: **1991: independence** — the declaration of 31 August 1991, Independence Day on 1 September, and the referendum of December 1991, strictly factual and naming no leaders
- Batch: A2-1

#### a2-u04 · Have you ever? · Samarqandda bölganman
- Grammar:
  - `gp-gan-perfect` — -gan with the "to be" endings (*kelganman, kelgansan, kelgan, kelganmiz, kelgansiz, kelganlar*), and its forms after k and q (*ekkan, çiqqan*)
  - `gp-gan-negative-question` — *kelmaganman*; *Kelganmisiz?* with the particle before the ending
  - `gp-gan-vs-di` — -gan for experience and what is so now, -di for an event at a time (*Samarqandda bölganman* / *Keça Samarqandga bordim*)
  - `gp-experience-words` — *heç qaçon, bir marta, köp marta, hali*
- Vocabulary: travel, sights, experiences
- Interlude: **Samarkand** — the crossroads city: Afrasiyab, Temur's capital, Shah-i-Zinda and the UNESCO site
- Batch: A2-2

#### a2-u05 · Can and know how · Özbekça gapira olaman
- Grammar:
  - `gp-a-olmoq` — -a/-y olmoq for "can" (*kela olaman, öqiy olaman*), in the present and the past (*kela oldim*)
  - `gp-a-olmoq-negative` — "cannot" (*kela olmayman, kela olmadim*), and the contracted spoken *kelolmayman* for recognition
  - `gp-bilmoq-skill` — knowing how and knowing a language with *bilmoq* (*Suzişni bilaman*, *Özbekça bilasizmi?*)
  - `gp-mumkin` — *mumkin* and *mumkin emas*: possibility and permission; asking permission (open question 9)
  - `gp-negative-polarity` — *heç, heç kim, heç nima, heç qayerda* with a negative verb; *kimdir, nimadir, hamma*
- Vocabulary: sports and hobbies, skills, permission
- Interlude: **Atlas and adras: Margilan silk** — ikat silk woven in Margilan: tying and dyeing the threads, the patterns, and the Yodgorlik workshop
- Batch: A2-2

#### a2-u06 · Must and need · Menga yordam kerak
- Grammar:
  - `gp-ishi-kerak` — -(i)şi kerak with the possessive for each person (*borişim kerak, borişingiz kerak*), *kerak emas*
  - `gp-kerak-noun` — *Menga … kerak* for needing a thing (*Menga suv kerak*), *kerak emas*
  - `gp-shart-lozim` — *şart* (it's essential), *majbur* (obliged), *lozim* (formal, recognized)
- Vocabulary: health and the doctor (*Boşim oğriyapti*), rules and signs
- Interlude: **Khiva's Itchan Kala** — the walled inner town: its minarets, madrasas and the Kalta Minor, and the UNESCO listing (1990)
- Batch: A2-2

#### a2-u07 · Let's · Keling, boraylik!
- Grammar:
  - `gp-optative-ay` — -ay for me (*boray*), -aylik for us (*boraylik*), after a vowel -y and -ylik (*öqiy, öqiylik*); offers (*Yordam beraymi?*) and *Keling, …* for "let's"
  - `gp-imperative-3rd` — -sin and -sinlar (*kelsin, ötirsinlar*), with the question and the negative (*kelmasin*)
  - `gp-set-wishes` — wishes built on these forms, each with its occasion, only those found in Uzbek text (open question 10)
  - `gp-mayli` — *mayli*, *bölmaydi*, *xöp*: agreeing, refusing and giving in
- Vocabulary: invitations, making plans, set phrases
- Interlude: **Guests at the dastarxon** — the spread cloth, bread broken first, tea poured by the host, and the place of honour
- Batch: A2-3

#### a2-u08 · Comparing · Bu kattaroq
- Grammar:
  - `gp-comparative` — -roq (*kattaroq, yaxşiroq*), the thing compared in -dan (*Toşkent Samarqanddan kattaroq*), *-dan köra*
  - `gp-superlative` — *eng* (*eng katta, eng yaxşi*)
  - `gp-equative` — -dek and *kabi* (*sendek, men kabi*); *juda, ança, biroz*
  - `gp-intensive-reduplication` — *qip-qizil, oppoq, qop-qora, yam-yaşil, kap-katta*
  - `gp-adjectives-as-adverbs` — adjectives as adverbs (*yaxşi gapiradi*) and doubled words (*sekin-sekin*)
- Vocabulary: describing people and places, climate and landscape
- Interlude: **The Fergana Valley** — the fertile valley shared by three countries: its towns, crafts and orchards
- Batch: A2-3

#### a2-u09 · Around the house · Uyning oldida
- Grammar:
  - `gp-place-nouns` — *old, orqa, ust, tag, yon, iç, taşqari, ora* with the genitive, the possessive and a case (*uyning oldida, stolning ustiga, qutining içidan*)
  - `gp-postp-nominative` — *bilan, uçun, haqida, kabi* with nouns and pronouns (*men bilan*, *siz uçun*, *men haqimda*)
  - `gp-postp-dative` — *tomon, qarşi, qadar* after the dative (*uyga tomon*, *menga qarşi*)
  - `gp-postp-ablative` — *-dan keyin, -dan oldin, -dan beri, -dan boşqa*
  - `gp-gacha` — -gaça "until, as far as" (*ertagaça, uygaça*), and its forms after k and q
- Vocabulary: positions and furniture, time spans, the house
- Interlude: **Shakhrisabz** — Temur's birthplace: the ruins of the Aq Saroy palace and the UNESCO site
- Batch: A2-3

#### a2-u10 · Compounds and -dagi · Toşkent metrosi
- Grammar:
  - `gp-compound-nouns` — noun + noun-(s)i (*Toşkent metrosi, özbek tili, avtobus bekati*), and a case ending after it with no extra n (*metrosida, metrosiga*)
  - `gp-compound-possessive` — compounds with possessives (*maktab sumkam*), with the genitive or without it
  - `gp-dagi` — -dagi after the locative (*uydagi kitob, Toşkentdagi*)
  - `gp-gi` — -gi on time words, in its forms (*bugungi, ertangi, keçagi, qişki, yozgi*) as the engine builds them
  - `gp-niki` — -niki "the one of" (*meniki, akamniki, Kimniki?*)
- Vocabulary: public places and institutions, dishes and food names
- Interlude: **The Tashkent metro** — opened in 1977, the first in Central Asia: its decorated stations and its lines
- Batch: A2-4

#### a2-u11 · When and then · Uyga kelganda
- Grammar:
  - `gp-ganda` — -ganda "when" (*kelganda, öqiganda*), with possessive endings (*kelganimda*), after k and q (*çiqqanda*)
  - `gp-ib-sequence` — -(i)b for one action after another in the same tense and person (*Bozorga borib, non oldim*; *kelib ketdi*)
  - `gp-gach` — -gaç "once, after" (*kelgaç*), after k and q (*çiqqaç*)
  - `gp-guncha` — -gunça "until, before" (*kelgunça*), after k and q (*çiqqunça*)
  - `gp-sequence-connectors` — *avval, keyin, şundan keyin, oxirida, çunki, şuning uçun*
- Vocabulary: errands, daily sequences, telling a short story
- Interlude: **Shashmaqom** — the classical music of Bukhara: six maqoms, voices and instruments, and the UNESCO listing shared by Uzbekistan and Tajikistan
- Batch: A2-4

#### a2-u12 · Word building · Çoyxona, işçi, işsiz
- Grammar:
  - `gp-chi-suffix` — -çi for jobs and doers (*işçi, baliqçi, temirçi*), and which nouns take it
  - `gp-li-siz` — -li "with, having, from" and -siz "without" (*şakarli, şakarsiz; bulutli; işsiz*)
  - `gp-lik` — -lik for abstract nouns, things for a purpose and where someone is from (*döstlik, yaxşilik, toşkentlik*)
  - `gp-xona-dor-dosh` — -xona (*çoyxona, oşxona, kutubxona*), -dor (*qarzdor*), -doş (*sinfdoş, vatandoş*), and the words that take each
  - `gp-cha` — -ça for languages and manner (*özbekça, inglizça, menimça*)
  - `gp-jon` — -jon for affection (*Azizajon, onajon, dadajon*)
- Vocabulary: jobs and shops, languages, where people are from
- Interlude: **Rishton ceramics** — the blue-glazed pottery of Rishton in the Fergana Valley: local clay, the *işqor* glaze and family workshops
- Batch: A2-4

## B1 · Stories and clauses

Compound tenses, what was found out or heard, and the non-finite forms (verbal nouns, participles, converbs) that make Uzbek subordinate clauses; conditions, voices and reported speech. Four lessons per unit, 10–14 exercises per lesson (10 played), including at least one `reading` exercise per unit. Guides run 1,200–2,500 words. Interludes alternate Uzbek and English paragraphs.

#### b1-u01 · Was doing, had done · Yomğir yoğayotgan edi
- Grammar:
  - `gp-past-continuous` — -(a)yotgan edi in every person for background and interrupted actions (*kelayotgan edim, öqiyotgan edik*), negative and question
  - `gp-pluperfect` — -gan edi for an earlier past (*Film allaqaçon boşlangan edi*), negative and question
  - `gp-compound-tenses` — how compound forms are built with *edi*, and where -mi goes
  - `gp-narrative-adverbs` — *birdan, şu payt, keyin, allaqaçon, hali*
- Vocabulary: incidents and storytelling
- Interlude: **Ulugh Beg's observatory** — the astronomer-ruler of Samarkand, his observatory of the 1420s and his star catalogue
- Batch: B1-1

#### b1-u02 · Used to, was going to · Bolaligimda bu yerda yaşar edik
- Grammar:
  - `gp-ar-edi` — -ar edi for past habits (*yaşar edik, öqir edim*), negative -mas edi
  - `gp-moqchi-edi` — -moqçi edi "was going to" (*Senga qönğiroq qilmoqçi edim, lekin…*)
  - `gp-ishi-kerak-edi` — -(i)şim kerak edi "I had to, I should have"
  - `gp-a-olar-edi` — -a olar edi "could, would have been able to"
- Vocabulary: change over time (*ilgari, endi, hali, özgarmoq, köçmoq*)
- Interlude: **Al-Khwarizmi** — the 9th-century scholar from Khwarazm who worked in Baghdad, and the words algebra and algorithm
- Batch: B1-1

#### b1-u03 · Heard and found out · U kelibdi
- Grammar:
  - `gp-ibdi` — -(i)b(di) in every person (*kelibman, kelibsan, kelibdi, kelibmiz, kelibsiz, kelibdilar*), negative and question (open question 6)
  - `gp-ibdi-vs-di` — choosing -di or -(i)bdi: what you saw against what you found out or heard
  - `gp-ekan-verbs` — *ekan* after participles for something found out (*kelgan ekan, keladigan ekan, kelayotgan ekan*)
  - `gp-emish` — *emiş* for hearsay (*kelgan emiş, kelar emiş*; open question 7)
- Vocabulary: news, rumours and reports
- Interlude: **Ibn Sina** — the physician and philosopher born near Bukhara, his Canon of Medicine, and where he lived and wrote
- Batch: B1-1

#### b1-u04 · Verbal nouns · Suzişni yaxşi köraman
- Grammar:
  - `gp-ish-cases` — -(i)ş with case endings (*suzişni, öqişga, kelişdan*), the verb deciding the case
  - `gp-ish-possessive` — -(i)ş with possessive endings (*kelişim, borişingizni*)
  - `gp-moq-noun` — -moq where it acts as a noun, in writing and set phrases (*bilmoq uçun*)
  - `gp-uv-nouns` — the few nouns in -uv, taught as words (*öquv, yozuv*)
- Vocabulary: hobbies, preferences, intentions
- Interlude: **Alisher Navoi** — the 15th-century poet of Herat who wrote in Chaghatay Turkic, and his Khamsa
- Batch: B1-2

#### b1-u05 · Participles · Kitob öqiyotgan bola
- Grammar:
  - `gp-participle-yotgan` — -(a)yotgan for what is going on (*kitob öqiyotgan bola*), negative -mayotgan
  - `gp-participle-gan` — -gan for what has happened, whether the noun is the subject or the object (*kelgan odam*; *men öqigan kitob* or *mening öqigan kitobim*: open question 11)
  - `gp-participle-adigan` — -adigan for what usually happens or will (*keladigan avtobus, işlaydigan joyim*)
  - `gp-participle-uvchi` — -(u)vçi as a participle and a noun (*öquvçi, yaşovçi, keluvçi*)
  - `gp-relative-order` — everything that describes a noun comes before it; participles used as nouns (*kelganlar*)
- Vocabulary: people and descriptions
- Interlude: **Babur and the Baburnama** — the prince from Andijan who founded the Mughal dynasty, and his memoir
- Batch: B1-2

#### b1-u06 · Fact clauses · Uning kelganini bilaman
- Grammar:
  - `gp-ganini` — -gani with the possessive and a case as a fact clause (*uning kelganini, kelmaganini*), -(a)yotganini, -adiganini
  - `gp-ganligini` — -ganligi, the fuller written form (*kelganligini*)
  - `gp-ishini` — -(i)şi for what is to be done (*kelişini aytdi*)
  - `gp-deb-thought` — *deb* after a thought, a hope or a fear (*Keladi deb öyladim*)
  - `gp-ki` — *ki* in written Uzbek (*Bilaman ki, …*; *şunday … ki*)
- Vocabulary: knowing, believing, finding out
- Interlude: **The Jadids** — the reformers of the early 20th century: new-method schools, theatre and newspapers, and their repression, with sources
- Batch: B1-2

#### b1-u07 · After, before, without · Kelgandan keyin qönğiroq qilaman
- Grammar:
  - `gp-gandan-keyin` — -gandan keyin "after" (*kelgandan keyin*)
  - `gp-before` — -işdan oldin and -masdan oldin "before" (*kelişdan oldin*, *kelmasdan oldin*; open question 12)
  - `gp-without` — -masdan and -may "without" (*Heç nima demasdan ketdi*)
  - `gp-converb-subjects` — -gunça, -gaç and -ganda with a subject of their own (*Men kelgunça, sen kut*)
  - `gp-repeated-converbs` — repeated converbs (*kula-kula*, *yura-yura*) and *-ganidan beri* "since"
- Vocabulary: routines and sequences, travel stories
- Interlude: **Lazgi** — the dance of Khorezm: its music and movements, and its UNESCO listing (2019)
- Batch: B1-3

#### b1-u08 · Helper verbs · Öqib çiqdim
- Grammar:
  - `gp-ib-lasting` — -(i)b with *turmoq, ötirmoq, yotmoq, yurmoq* for something going on or lasting (*öqib ötiribdi*, *işlab yuribdi*)
  - `gp-ib-for` — -(i)b with *bermoq* (for someone), *olmoq* (for oneself), *körmoq* (to try)
  - `gp-ib-completion` — -(i)b with *çiqmoq* (right through), *qöymoq* (and leave it; without meaning to), *yubormoq* (suddenly, all at once)
  - `gp-helper-negation` — where the negative and the tense go (*öqib çiqmadim*), and when the helper is a plain verb again
- Vocabulary: favours, chores, feelings
- Interlude: **Karakalpakstan and the Savitsky Museum** — the autonomous republic, its own Karakalpak language, and the Nukus museum of avant-garde art
- Batch: B1-3

#### b1-u09 · If · Vaqtingiz bölsa, keling
- Grammar:
  - `gp-conditional-sa` — -sa with the endings -m, -ng, ∅, -k, -ngiz, -lar (*kelsam … kelsalar*), negative *kelmasam*
  - `gp-agar` — *agar* in front; -sa for "when" (*Uyga kelsam, qönğiroq qilaman*)
  - `gp-sa-suggestion` — -sa for a suggestion (*Birga borsak-çi?*)
  - `gp-conditional-real` — *bölsa* after a participle or a noun for what is already so (*kelgan bölsa, kelayotgan bölsa, uyda bölsangiz, vaqtingiz bölsa*); unreal conditions named only
- Vocabulary: plans and possibilities, luck, weather forecasts
- Interlude: **The Aral Sea** — how the sea shrank after the 1960s, the Aralkum desert, and what it has meant for Karakalpakstan
- Batch: B1-4

#### b1-u10 · Passive and reflexive · Bu masjid XV asrda qurilgan
- Grammar:
  - `gp-passive` — -(i)l, -(i)n after l, -n after a vowel (*yozilmoq, olinmoq, işlanmoq*); the doer with *tomonidan*
  - `gp-impersonal-passive` — the passive of verbs with no object, for rules and general statements (*Bu yerda çekilmaydi*)
  - `gp-reflexive` — -(i)n reflexive verbs (*yuvinmoq, kiyinmoq, taranmoq*)
  - `gp-oz` — *öz, özim, özingni, özimga*; *öz uyim*
- Vocabulary: buildings and their construction, personal care
- Interlude: **The 1966 Tashkent earthquake** — the earthquake of 26 April 1966 and the rebuilding of the city
- Batch: B1-4

#### b1-u11 · Causative and together · Soçimni oldirdim
- Grammar:
  - `gp-causative` — -dir, -tir, -t, -ir, -iz, -giz, -ar, -sat (*yozdirmoq, öqitmoq, keltirmoq, kiygizmoq, çiqarmoq, körsatmoq*): partly lexical, each checked
  - `gp-causative-objects` — who does what: *Soçimni oldirdim*, *Bolani kuldirdi*, *Akamga xat yozdirdim*
  - `gp-reciprocal` — -(i)ş for doing something together (*körişmoq, gaplaşmoq, tanişmoq*) and *bir-biri*
  - `gp-ish-plural` — -(i)ş for a plural subject (*Ular kelişdi*, *Bolalar öynaşyapti*), and how usual it is (open question 13)
- Vocabulary: services and errands, relationships
- Interlude: **Askiya, the art of wit** — the duel of quick puns between two performers, and its UNESCO listing (2014)
- Batch: B1-5

#### b1-u12 · Reported speech · U ertaga kelaman dedi
- Grammar:
  - `gp-direct-speech` — *demoq* and *aytmoq* with quotes, and how quotes are punctuated
  - `gp-deb-quotative` — *deb* after a quote; *degan* "called, saying" (*Aziza degan qiz*)
  - `gp-indirect-speech` — reporting with -gan, -adigan and -(i)şi with the possessive (*U ertaga kelişini aytdi*)
  - `gp-reported-questions` — questions with *-mi deb söradi*, requests with *-sin deb*
  - `gp-deyishadi` — *deyişadi* "they say", *aytişlariça* "as they say"
- Vocabulary: verbs of speaking (*aytmoq, demoq, söramoq, javob bermoq, gapirmoq, qiçqirmoq*)
- Interlude: **Boysun** — the mountain district of Surxondaryo, its spring festival, and the UNESCO listing of its cultural space
- Batch: B1-5

## B2 · Nuance and register

Reading Cyrillic, unreal conditions and wishes, concession, purpose and noun clauses, formal and spoken Uzbek, the particles and the second set of helper verbs, idioms and proverbs. Four lessons per unit, 10–14 exercises per lesson (10 played), with a `reading` exercise in every lesson and at least one `open` exercise per unit. Guides run 1,500–3,000 words. Interludes are in Uzbek with a glossary and a short English summary.

#### b2-u01 · Reading Cyrillic · Ўзбекистон — Özbekiston
- Grammar:
  - `gp-cyrillic-letters` — the Cyrillic alphabet: the letters shared with Latin, and ў, ғ, қ, ҳ, ш, ч, ё, ю, я
  - `gp-cyrillic-spelling` — е as e or ye, э, ц as ts or s, ъ as ʼ, ь in Russian loans
  - `gp-cyrillic-reading` — reading signs, menus and headlines; capitals and abbreviations
  - `gp-cyrillic-to-latin` — picking the Latin spelling of a Cyrillic word, never typing Cyrillic
- Vocabulary: signs, menus, the press
- Interlude: **Abdulla Qodiriy and Ötkan kunlar** — the first Uzbek novel (1925–26), its author, and his death in 1938
- Batch: B2-1

#### b2-u02 · If only · Kaşki bilsam edi
- Grammar:
  - `gp-unreal-present` — -sa … -ar edi (*Vaqtim bölsa, kelar edim*)
  - `gp-unreal-past` — -gan bölsa … -ar edi and -gan bölar edi (*Bilgan bölsam, aytar edim*; open question 14)
  - `gp-kashki` — *kaşki* with -sa and -sa edi
  - `gp-sa-edi` — -sa edi for a polite or wistful wish (*Bilsam edi*)
  - `gp-wh-ever` — question word + -sa (*Kim kelsa, kelsin*; *Nima bölsa ham*)
- Vocabulary: regrets, chances, dreams
- Interlude: **Cholpon** — the poet Abdulhamid Sulaymon öğli Cholpon, his poems of the 1920s, and his death in 1938
- Batch: B2-1

#### b2-u03 · Although and as if · Çarçagan bölsa ham
- Grammar:
  - `gp-sa-ham` — -sa ham and -sa-da "even if, although" (*Çarçagan bölsa ham, işladi*)
  - `gp-ganiga-qaramay` — -ganiga qaramay "despite" and -gan holda
  - `gp-as-if` — *xuddi … -gandek*, -gan kabi, *göyo* (*Xuddi heç narsa bölmagandek*)
  - `gp-contrast-connectors` — *ammo, biroq, aksinça, şunga qaramay, holbuki*
- Vocabulary: argument and contrast, epics and heroes
- Interlude: **Alpomish** — the hero's epic sung by the *baxşi*, and the art of the bakhshi singers
- Batch: B2-2

#### b2-u04 · Purpose and noun clauses · Öqigani keldim
- Grammar:
  - `gp-gani-purpose` — -gani after verbs of motion (*Öqigani keldim*, *Non olgani çiqdi*)
  - `gp-uchun-purpose` — -iş uçun and -moq uçun (*Örganiş uçun keldim*)
  - `gp-sin-deb` — -sin deb and -maslik uçun (*Uyğonmasin deb sekin gapirdik*)
  - `gp-ganligi-clauses` — -ganligi and -işi as subject or object (*Uning kelganligi meni xursand qildi*)
- Vocabulary: aims and reasons, music and performance
- Interlude: **Katta ashula** — the "great song" of the Fergana Valley, sung with a tray, and its UNESCO listing (2009)
- Batch: B2-2

#### b2-u05 · Formal Uzbek · Majlis davom etmoqda
- Grammar:
  - `gp-moqda` — -moqda, the formal present of news and notices (*davom etmoqda*), and -moqdadir
  - `gp-yotir` — -(a)yotir, the literary present (*kelayotir*), for recognition
  - `gp-ajak-ur` — -ajak and -ur, the future and aorist of poetry and proverbs, for recognition
  - `gp-official-style` — the passive-heavy official style: letters, announcements and news written for the course
- Vocabulary: administration, work and official documents
- Interlude: **The languages of Uzbekistan** — Uzbek, Karakalpak, Russian, Tajik and others: who speaks what, by sources, ranking none
- Batch: B2-3

#### b2-u06 · Helper verbs II · Yozib taşladim
- Grammar:
  - `gp-ib-ketmoq` — -(i)b ketmoq for a change that runs on or away (*çarçab ketdim*, *yiğlab ketdi*)
  - `gp-ib-tashlamoq` — -(i)b taşlamoq for doing something decisively or all at once (*yozib taşladim*)
  - `gp-ib-bitirmoq` — -(i)b bitirmoq for finishing (*öqib bitirdim*)
  - `gp-a-bermoq` — -a bermoq "keep on, go ahead" (*gapira bering*)
  - `gp-a-qolmoq` — -a qolmoq and the polite nudge -(a)qol (*kelaqoling*)
  - `gp-helper-combinations` — how two helpers combine, and the helpers that have become verbs (*olib kelmoq, olib ketmoq*)
- Vocabulary: work and effort, sport
- Interlude: **Kurash** — the wrestling of weddings and festivals that became an international sport
- Batch: B2-3

#### b2-u07 · Small words · Bilasiz-ku!
- Grammar:
  - `gp-ku` — -ku "after all, you know" (*Bilasiz-ku!*)
  - `gp-da-particle` — -da for urging and linking (*Ayting-da!*), and -a for surprise or emphasis (*Keldingiz-a!*)
  - `gp-u-yu` — -u and -yu "and, but" (*keça-yu kunduz*, *Aytdi-yu ketdi*)
  - `gp-chi-particle` — -çi in requests and challenges (*Ayting-çi*, *Toping-çi!*)
  - `gp-gina` — -gina "only, just; nice little", with its forms after k and q
  - `gp-modal-words` — *axir, hatto, faqat, na … na, xolos*
- Vocabulary: feelings and reactions, conversation
- Interlude: **Muqimiy and Furqat** — two Kokand poets of the late 19th century: satire, lyric verse and travel
- Batch: B2-4

#### b2-u08 · Spoken Uzbek · Nima gap?
- Grammar:
  - `gp-spoken-vot` — spoken -vot- for -yap (*nima qilvossan*), for recognition only
  - `gp-spoken-reductions` — other reductions: -ipti for -ibdi, contracted ability (*kelolmayman*), dropped sounds
  - `gp-address-forms` — forms of address: *aka, opa, uka, singlim, ukajon, xola, amaki, domla, ustoz*, -jon
  - `gp-russian-loans` — Russian words in speech and their standard counterparts
  - `gp-register-shift` — the same request in formal, neutral and colloquial Uzbek
- Vocabulary: everyday talk, the city
- Interlude: **The dialects of Uzbek** — the Qarluq, Qipchaq and Oghuz groups, Tashkent and Fergana speech, and Khorezm's Oghuz dialect
- Batch: B2-4

#### b2-u09 · As long as, the more, in case · Öqigan sari
- Grammar:
  - `gp-gan-sari` — -gan sari "the more …" (*Öqigan sari qiziqroq bölyapti*)
  - `gp-ar-ekan` — -ar ekan "as long as, while" (*Yaşar ekanman, …*)
  - `gp-gani-sababli` — -gani sababli and -ganligi uçun "because" (formal)
  - `gp-gan-taqdirda` — -gan taqdirda "in case, if" (formal), and -gan holda
  - `gp-maguncha` — -magunça "unless, until … not"
- Vocabulary: art and craft, conditions and plans
- Interlude: **Kamoliddin Behzod** — the miniature painter of Herat and the Persian miniature tradition
- Batch: B2-5

#### b2-u10 · Idioms and proverbs · Maqollar va iboralar
- Grammar:
  - `gp-idioms-kongil` — idioms with *köngil* (heart, mood), each found in a dictionary or real text
  - `gp-idioms-bosh` — idioms with *boş* (head)
  - `gp-idioms-koz` — idioms with *köz* (eye)
  - `gp-idioms-til` — idioms with *til* (tongue, language)
  - `gp-proverbs` — traditional proverbs (*maqollar*): how they are used, and when each is said
- Vocabulary: idioms of the body, wisdom and advice
- Interlude: **Uzbek proverbs** — *maqollar*: how they are used in conversation, and a dozen well-known ones with their meaning
- Batch: B2-5

## Batches

One batch = one conversation that writes finished, validated content. Progress is tracked in the log at the bottom of [UZ-PROJECT.md](UZ-PROJECT.md); `node scripts/uzbek/validate.mjs --batch <id>` reports what a batch still lacks. The prompt for each conversation is in [UZ-PROMPTS.md](UZ-PROMPTS.md).

### Content batches

| Batch | Units | Focus |
|---|---|---|
| A1-1 | a1-u01, a1-u02, a1-u03 | Letters, plural and demonstratives, "to be" (also tests the schemas on real Uzbek content) |
| A1-2 | a1-u04, a1-u05, a1-u06 | Questions, locative and bor/yöq, possessives |
| A1-3 | a1-u07, a1-u08, a1-u09 | Present-future, dative and ablative, accusative, genitive, family |
| A1-4 | a1-u10, a1-u11, a1-u12 | Present continuous, numbers and time, imperative |
| A2-1 | a2-u01, a2-u02, a2-u03 | Past -di, edi and ekan, -moqçi |
| A2-2 | a2-u04, a2-u05, a2-u06 | Perfect -gan, ability, necessity |
| A2-3 | a2-u07, a2-u08, a2-u09 | Optative, comparison, postpositions |
| A2-4 | a2-u10, a2-u11, a2-u12 | Compounds and -dagi, converbs, word building |
| B1-1 | b1-u01, b1-u02, b1-u03 | Compound pasts, -(i)bdi, ekan and emiş |
| B1-2 | b1-u04, b1-u05, b1-u06 | Verbal nouns, participles, fact clauses |
| B1-3 | b1-u07, b1-u08 | Converbs and helper verbs |
| B1-4 | b1-u09, b1-u10 | Conditionals, passive and reflexive |
| B1-5 | b1-u11, b1-u12 | Causative and together, reported speech |
| B2-1 | b2-u01, b2-u02 | Reading Cyrillic, unreal conditions |
| B2-2 | b2-u03, b2-u04 | Concession and as if, purpose and noun clauses |
| B2-3 | b2-u05, b2-u06 | Formal Uzbek, helper verbs II |
| B2-4 | b2-u07, b2-u08 | Particles, spoken Uzbek |
| B2-5 | b2-u09, b2-u10 | Linking clauses, idioms and proverbs |

### Flashcard batches

| Batch | Ranks | File |
|---|---|---|
| FC-1 | 1–200 | `assets/data/uzbek/flashcards/uz-fc-0001-0200.json` (written in UZ-PLAN) |
| FC-2 | 201–400 | `assets/data/uzbek/flashcards/uz-fc-0201-0400.json` |
| FC-3 | 401–600 | `assets/data/uzbek/flashcards/uz-fc-0401-0600.json` |
| FC-4 | 601–800 | `assets/data/uzbek/flashcards/uz-fc-0601-0800.json` |
| FC-5 | 801–1000 | `assets/data/uzbek/flashcards/uz-fc-0801-1000.json` |
| FC-6 | 1001–1200 | `assets/data/uzbek/flashcards/uz-fc-1001-1200.json` |
| FC-7 | 1201–1400 | `assets/data/uzbek/flashcards/uz-fc-1201-1400.json` |
| FC-8 | 1401–1600 | `assets/data/uzbek/flashcards/uz-fc-1401-1600.json` |

The ranked list for all eight batches is `scripts/uzbek/uz-wordlist.tsv`, written in UZ-PLAN (see UZ-PROJECT.md 7.8).

### Build, review and QA conversations

| ID | What gets built |
|---|---|
| UZ-PLAN | This file, UZ-PROJECT.md, UZ-PROMPTS.md, the word list and FC-1 (done, see the log) |
| UZ-BUILD-1 | Fork the Turkmen validator, tests and core script into their Uzbek versions, with the spelling layer of UZ-PROJECT.md 7.1; data skeleton (`levels/`, `index.json`); FC-1 passes |
| UZ-MORPH | `assets/js/uzbek-morph.js`: cases, possessives, k → g and q → ğ, vowel loss and every A1–A2 verb form, with `scripts/uzbek/morph-test.mjs`; the open questions it can settle |
| UZ-BUILD-2 | The hub `uzbek/index.html` and the lesson player `uzbek/lesson.html`, forked from Daily Turkmen and rebranded; the spelling setting |
| UZ-BUILD-3 | The reader `uzbek/guide.html` and the flashcards page `uzbek/cards.html`, forked |
| UZ-PUBLISH | Mirror to `dailyuzbek.app`, pre-rendered guides, sitemap, the switcher between the three courses, privacy page |
| UZ-ACCT | Accounts on the shared Supabase project (`lang = 'uz'`), feedback, staying signed in between the three sites |
| UZ-CONVERT | `uzbek/alphabet.html`: the converter between Cyrillic, the 1995 Latin and the 2027 Latin (`UZB.cyr`), before 22 April 2027 |
| UZ-REVIEW | Repeatable: export a level for a native speaker (A1; A2 and B1; B2) and apply the corrections that come back |
| QA-UZ-1 | After A2: play through A1–A2, fix accept lists, the spelling round trip, extend the engine to B1 forms, fill `unit` on cards |
| QA-UZ-2 | After B1: play through B1, full validation, cross-links, mobile and accessibility, the engine's B2 forms; go or wait for B2 |
| QA-UZ-3 | After B2: play through B2, `open` exercises, final checks |
| SEO-UZ | Conjugation pages for the 100 most frequent verbs, the word list pages and a grammar cheat sheet, in both spellings |

### Recommended order

1. UZ-PLAN (this conversation)
2. UZ-BUILD-1
3. UZ-MORPH
4. A1-1
5. UZ-BUILD-2
6. UZ-BUILD-3
7. UZ-PUBLISH (A1-1 and FC-1 live; later units show "coming soon")
8. UZ-ACCT
9. UZ-CONVERT (any time before 22 April 2027)
10. A1-2
11. A1-3
12. A1-4
13. FC-2
14. UZ-REVIEW (export, A1); the sheet goes to the reviewer and A2 starts meanwhile
15. A2-1
16. A2-2
17. A2-3
18. A2-4
19. FC-3
20. UZ-REVIEW (apply, A1), whenever the sheet comes back
21. QA-UZ-1
22. B1-1
23. B1-2
24. B1-3
25. B1-4
26. B1-5
27. FC-4
28. FC-5
29. QA-UZ-2: go or wait for B2
30. UZ-REVIEW (export, A2 and B1), then (apply) when the sheet comes back
31. B2-1, only if QA-UZ-2 says the B1 Uzbek holds up
32. B2-2
33. B2-3
34. B2-4
35. B2-5
36. FC-6
37. FC-7
38. FC-8
39. QA-UZ-3
40. UZ-REVIEW (export, B2), then (apply)
41. SEO-UZ (any time after QA-UZ-2)

The plan numbers 33 prompts; with the flashcard prompt pasted seven times and the review prompts pasted again for each level, it comes to about 45 conversations.

## Open questions for native review

Points this plan states with less certainty than the rest. UZ-MORPH and the batches named settle each one from the official spelling rules, a reference grammar, dictionaries and real Uzbek text (Uzbek Wikipedia, news sites in Latin script), update this file and log the answer; whatever stays open, the engine accepts both ways and the native review looks at first.

**What UZ-PLAN could reach (2026-12-18).** Web search and fetching worked for lex.uz (the law), gov.uz, Uzbek and international news sites (gazeta.uz, kun.uz, daryo.uz, uzdaily.uz, spot.uz, timesca.com), and GitHub through git. The shell could not reach Hugging Face, Wikimedia dumps or the Leipzig corpora (outside the network allowlist). No grammar point below was checked against a reference grammar in this conversation: the answers are planned, not settled.

1. **"To be" in the third person** (`gp-copula-dir`, a1-u03): when -dir is usual, when nothing is, and whether *Ular talaba* or *Ular talabalar* is more natural. A1-1 settles it before writing a1-u03.
2. **-ga, -gan, -gaç, -gunça, -gani, -gina and -gi after a stem in ğ** (*boğ*, *toğ*, *soğ-*): the 1995 spelling rules write the dative after k and q as -ka, -qa; whether a word in ğ takes *-ğa*, *-qa* or *-ga* in writing (*toğqa*? *toğga*?), and the same for -gan after a verb in ğ (*yoğgan*? *yoqqan*?). Also -gina after k and q (*birgina*, *yurakkina*?) and -gi/-ki/-qi (*qişki*, *taşqi*). UZ-MORPH.
3. **Which nouns keep k and q before a vowel**: one-syllable words (*ok, tok, yoq*?), Arabic loans (*huquq → huquqi*, *axloq → axloqi*), Russian loans (*park → parki*, *blok*), and polysyllables that resist (*kubok*?). UZ-MORPH keeps a list.
4. **The third person plural**: *ular keladi*, *ular keladilar* and *ular kelişadi*, for the present-future, the past (*keldi, keldilar, kelişdi*) and -yap (*kelyapti, kelyaptilar, kelişyapti*): which to teach first and which answers accept (the plan: teach *-dilar* as written, accept all three). A1-3 (`gp-third-plural`).
5. **Where -mi goes**: *talabamisiz* against *talabasizmi*; *kelganmisiz* against *kelgansizmi*; *bormoqçimisiz*; the past of "to be" (*uyda edingizmi?* or *uydamidingiz?*); the compound pasts of B1. UZ-MORPH and A1-2.
6. **-(i)b(di)**: written *kelibdi* or *kelipti*; the second persons (*kelibsan*, *kelibsiz*); the negative (*kelmabdi*) and question. UZ-MORPH (B1 forms in QA-UZ-1) and B1-1.
7. **ekan and emiş written apart or attached** (*kelgan ekan* or *kelganakan*; *kelgan emiş* or *kelganmiş*; *kelar ekan* or *kelarkan*). UZ-MORPH.
8. **Telling the time and age** (`gp-telling-time`, `gp-age-price`): minutes past and to the hour (*beşdan ön daqiqa ötdi*? *beşga ön daqiqa bor*?), the half hour (*beş yarim*), and "I am 20" (*Men yigirma yoşdaman*, *Yoşim yigirmada*). A1-4.
9. **Asking permission** (`gp-mumkin`): *Mumkinmi?*, *Kirsam mayli-mi?*, *Kirsam böladimi?*. A2-2.
10. **Set wishes** (`gp-set-wishes`): which formulas are current and when each is said (*Oq yöl!*, *Yoqimli iştaha!*, *Tabriklayman!*, *Baxtli bölinglar!*). A2-3.
11. **The subject of an object relative**: *men öqigan kitob* or *mening öqigan kitobim*. B1-2.
12. **"Before"**: *kelişdan oldin* or *kelmasdan oldin*. B1-3.
13. **-(i)ş for a plural subject**: how usual *Ular kelişdi* is in writing against speech. B1-5.
14. **Unreal conditions**: the usual forms for the present and the past (*-sa … -ar edi*, *-gan bölsa … -ar edi*, *-gan bölar edi*). B2-1.
15. **Imperative and optative forms**: -(i)ng against -(i)ngiz for politeness; -(i)nglar; the optative after a vowel (*öqiy, öqiylik*; *işlay, işlaylik*). UZ-MORPH.
16. **Particle spelling**: -çi, -ku, -da and -u/-yu with a hyphen (*Siz-çi?*, *Bilasiz-ku*) or attached, as the 1995 rules write them, and whether the 2027 rules change it. UZ-MORPH.
17. **The 2027 spelling beyond the four letters** (UZ-PROJECT.md 7.1): *Ishoq* (sʼh dropped, per gov.uz); the `~moʻjiza~` group (*möjiza*? *möʼjiza*?); anything the new *Özbek tilining imlo qoidalari* change once published (public discussion planned for December 2026, Cabinet approval for January 2027). UZ-CONVERT, and any conversation after the rules come out.
18. **The deck**: the ranks come from a CC0 sentence corpus heavy in news and literature (UZ-PROJECT.md 7.8); the reviewer checks the glosses of the word list and the FC cards' examples, and flags any word that is rare in everyday speech.
19. **Counting**: *neça* against *neçta*; -ta with measures and money (*ikki ming söm*, not *-ta*); *bitta* against *bir*. A1-4.
