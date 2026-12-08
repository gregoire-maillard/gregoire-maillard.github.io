# Daily Turkmen · App Store listing (version 1.1: English and French)

Ready to paste into App Store Connect (see `app-turkmen/RELEASE.md`, section D). A fork of `app/store/listing.md` (Daily Turkish).
Every limit below was checked by counting characters (`len()` in Python, which counts the way App Store Connect does for these
texts: ä, ç, ň, ö, ş, ü, ý, ž and • are one character each). Figures come from the app's own
`app-turkmen/www/assets/data/turkmen/index.json`, after the 4+ content filter: 36 units (A1, A2 and B1, all written), 144 lessons,
1,873 exercises, 1,000 cards (999 from the site's deck and *fotosurat* added for the app), 32 achievements; the same in the French
course. Version 1.1 adds the course in French: its What's New and the French (France) listing are below.

| Field | Characters | Limit |
|---|---|---|
| App name | 13 | 30 |
| Subtitle | 30 | 30 |
| Promotional text | 154 | 170 |
| Keywords | 97 | 100 |
| Description | 2,696 | 4,000 |
| What's New (1.1, English / French) | 244 / 264 | 4,000 |
| App Review notes | 1,442 | 4,000 |

## App Information (General › App Information)

**Name** (13/30). If App Store Connect says it is taken, "Daily Turkmen: A1 to B1" (23/30) is a fallback.

```text
Daily Turkmen
```

**Subtitle** (30/30). Indexed for search, like the name: "learn turkmen", "turkmen lessons", "turkmen words".

```text
Learn Turkmen: lessons & words
```

**Category:** Education (primary). Secondary: none, or Reference.

### Content Rights

"Does your app contain, show, or access third-party content?" **Yes.**
"Do you have all necessary rights to that content or are you otherwise permitted to use it?" **Yes.**

Why: the order of the deck is adapted from the Daily Turkish deck, whose order comes from FrequencyWords by Hermit Dave
(CC BY-SA 4.0), credited in About › Sources; the Lora font is under the SIL Open Font License. Meanings, examples, notes,
lessons and guides are your own.

### Age Rating (Edit, then answer)

Answer **No** or **None** to every question: the result is **4+**.

This is accurate because the app's copy of the course is filtered at build time (`app-turkmen/scripts/content-4plus.mjs`). It
rewords every smoking example (*çilim çekmek*, to smoke, becomes *surat çekmek*, to take photos: "No photos here" instead of
"No smoking here"), leaves out the *çilim* card and the wine in the Nisa interlude, and, in the history interludes, the death toll of
Merv in 1221, the deaths in the resistance to collectivization and the man-eating giant of the Dede Korkut tale. Since version 1.1
the French course is filtered the same way (`content-4plus-fr.mjs`: « prendre des photos » for « fumer », the same cuts). The website keeps
all of it. The build fails if any such word comes back into the app's data, so these answers stay true until the rules change.

| Question | Answer |
|---|---|
| Parental controls · Age assurance | No |
| Unrestricted web access · User-generated content · Messaging and chat · Social media · Advertising | No |
| Profanity or crude humor · Horror or fear themes · Alcohol, tobacco, or drug use or references | None |
| Medical or treatment information · Health or wellness topics | None / No |
| Mature or suggestive themes · Sexual content or nudity · Graphic sexual content and nudity | None |
| Cartoon or fantasy violence · Realistic violence · Prolonged graphic or sadistic realistic violence · Guns or other weapons | None |
| Simulated gambling · Contests · Loot boxes · Gambling | None / No |

What stays, and why it is still "None": plain historical facts (the Seljuks' victory at Dandanaqan in 1040, the Mongols taking
Merv, a sultan taken prisoner), the 1948 Ashgabat earthquake, natural deaths (an old dog, a poet), words like *gan* (blood, a
nosebleed), *uruş* (war) and *derman* (medicine) on cards, the failed coup in Moscow in 1991 as the backdrop to independence, and a
doctor's visit in a lesson (language practice, no medical advice). None of these is a depiction of violence, a mature theme or
medical information.

## Pricing and Availability

Price: Free (USD 0). Availability: all countries and regions.

## Version 1.0 page (App Store tab › iOS App 1.0)

**Promotional text** (154/170). Can be changed at any time without a new version.

```text
A Turkmen course in short daily lessons, from A1 to B1, with a grammar guide for every unit and 1,000 useful words to review. Works offline. Free, no ads.
```

**Description** (2,696/4,000)

```text
Daily Turkmen is a Turkmen course for English speakers, built for a few minutes a day. It teaches standard Turkmen in the Latin alphabet used in Turkmenistan today, starting from zero. Everything is inside the app: it works offline, needs no account and has no ads.

THE COURSE
• 144 short lessons in 36 units, from your first "salam" (A1) up to B1.
• Nearly 1,900 exercises: multiple choice, fill in the blanks, translation both ways, word tiles, building a word from its suffixes, conjugation tables, matching pairs and reading.
• Feedback right after each answer, with explanations for the usual mistakes.
• A letter bar under the text field for ä, ç, ň, ö, ş, ü, ý and ž.
• The exercises you miss are kept, and a Practice session brings them back until you get them right.
• A review at the end of each unit, and a test to skip ahead if you already know the basics.

GRAMMAR, EXPLAINED
• A grammar guide for every unit, in plain English with tables and examples: vowel harmony, the cases, the possessive endings, the present, past and future, the converbs, participles, the passive and more. Suffixes are coloured so you see how each word is built.
• A culture or history interlude in every unit: the Akhal-Teke horses, the Karakum desert, the yurt, carpets and their göls, Merv, Magtymguly and more.

1,000 WORDS ON FLASHCARDS
• 1,000 useful Turkmen words, the most common first.
• Every card has an example sentence with its translation; verbs show their main forms.
• Spaced repetition with the SM-2 algorithm, as in Anki: grade each card Again, Hard, Good or Easy, and the schedule decides when it comes back.
• Study Turkmen to English, English to Turkmen, or both, and choose how many new words a day.

KEEP GOING
• A daily XP goal, a streak, a study calendar, 32 achievements and animal characters from Turkmenistan to collect.
• An optional daily reminder at the time you choose, alternating a word of the day and a nudge to study. It skips the days you've already met your goal.
• Haptic feedback on right and wrong answers, which you can turn off.
• A home-screen widget with your streak and the word of the day.
• Practice: a 60-second speed round and the exercises you missed.

YOUR PROGRESS STAYS YOURS
• Your progress is saved on your iPhone. Back it up to Files or through the share sheet, and import it again.
• An optional free profile keeps it online too, so it follows you to dailyturkmen.app and other devices. It is the same profile as Daily Turkish's, and you can delete it at any time.
• No ads, no tracking.

There is no audio: the guides describe each sound with comparisons from English. The whole course is also in French, for French speakers (Settings › Language).
```

**Keywords** (97/100). Comma-separated, no spaces after commas. Apple combines them with the words of the name and
subtitle ("daily", "turkmen", "learn", "lessons", "words"), so those aren't repeated.

```text
turkmenistan,language,grammar,vocabulary,flashcards,verbs,phrases,beginner,speak,ashgabat,türkmen
```

**Support URL:** `https://dailyturkmen.app/` · **Marketing URL:** leave empty · **Copyright:** `2026 Grégoire Maillard`

**Privacy Policy URL** (App Privacy page): `https://dailyturkmen.app/privacy.html` (it covers the app since this release) · data
collection: **Yes** (the optional profile). Answers:
- Contact Info › **Email Address**: used for App Functionality · linked to the user: Yes · tracking: No.
- User Content › **Other User Content** (the progress: lessons, XP, flashcard schedules) and Identifiers › **User ID** (the profile's id): App Functionality · linked: Yes · tracking: No.
- Nothing else (no analytics, no usage data, no diagnostics).

**What's New in This Version, 1.1** (244/4,000). In French (France), under the French localization: (264/4,000)

```text
Daily Turkmen now speaks French: the whole course (144 lessons, the grammar guides, the culture interludes and the 1,000 flashcards) is there for French speakers too. Pick your language in Settings › Language; your progress is the same in both.
```

```text
Daily Turkmen parle maintenant français : tout le cours (144 leçons, les guides de grammaire, les intermèdes culturels et les 1 000 flashcards) existe aussi pour les francophones. Choisis ta langue dans Réglages › Langue ; ta progression est la même dans les deux.
```

**What's New, 1.0** (223/4,000). Not asked on a first version; kept for the record.

```text
The first version of Daily Turkmen: 144 lessons from A1 to B1, a grammar guide and a culture interlude for every unit, 1,000 flashcards with spaced repetition, a speed round, a daily reminder and an optional synced profile.
```

**Screenshots, 6.9-inch display** (1320 × 2868 px, portrait, 3 to 10). Not made yet: take them from the first TestFlight build
(side button + volume up on an iPhone 16 Pro Max or 17 Pro Max gives exactly 1320 × 2868), or ask Claude to make captioned ones like
Daily Turkish's (`app/store/screenshots/captioned/`). Suggested order: the Course tab, an exercise answered right, the end of a
lesson, a flashcard, a grammar guide with coloured suffixes, My Profile with the characters.

## Other languages (App Information › the language menu › add)

### French (France), new in 1.1: the listing the App Store of France shows

App Store Connect › App Information › the language menu (top right) › **French (France)** › add. The name and subtitle are set
there; the promotional text, description, keywords and What's New on the 1.1 version page, with French (France) chosen in the
same menu. Screenshots: the English ones are used until French ones are added (take them from the app with Settings › Language
on Français). French typography is already in the texts below (narrow no-break spaces before ; ! ? and inside « », a no-break
space before :), so paste them as they are.

**Name** (13/30)

```text
Daily Turkmen
```

**Subtitle** (28/30)

```text
Apprendre le turkmène, A1–B1
```

**Promotional text** (162/170)

```text
Le turkmène en petites leçons quotidiennes, du niveau A1 au B1, expliqué pour les francophones : un guide de grammaire par unité et 1 000 mots à réviser. Gratuit.
```

**Description** (3,176/4,000)

```text
Daily Turkmen est un cours de turkmène pour les francophones, pensé pour quelques minutes par jour. Il enseigne le turkmène standard, dans l’alphabet latin en usage au Turkménistan aujourd’hui, en partant de zéro. Tout est dans l’app : elle marche hors ligne, sans compte et sans publicité.

LE COURS
• 144 leçons courtes en 36 unités, de ton premier « salam » (A1) jusqu’au niveau B1.
• Près de 1 900 exercices : choix multiples, textes à trous, traduction dans les deux sens, étiquettes à remettre en ordre, mots à construire à partir de leurs suffixes, tableaux de conjugaison, paires à associer et lecture.
• Une correction juste après chaque réponse, avec des explications pour les erreurs courantes.
• Une barre de lettres sous le champ de texte pour ä, ç, ň, ö, ş, ü, ý et ž.
• Les exercices ratés sont gardés, et une séance d’entraînement les ramène jusqu’à ce que tu les réussisses.
• Une révision à la fin de chaque unité, et un test pour avancer plus vite si tu connais déjà les bases.

LA GRAMMAIRE, EXPLIQUÉE
• Un guide de grammaire pour chaque unité, écrit pour les francophones, avec des tableaux et des exemples : l’harmonie vocalique, les cas, les possessifs, le présent, le passé et le futur, les converbes, les participes, le passif et bien plus. Les suffixes sont en couleur pour voir comment chaque mot se construit.
• Un intermède culturel ou historique dans chaque unité : les chevaux akhal-téké, le désert du Karakoum, la yourte, les tapis et leurs göl, Merv, Magtymguly et bien d’autres.

1 000 MOTS EN FLASHCARDS
• 1 000 mots turkmènes utiles, les plus courants d’abord.
• Chaque flashcard a une phrase d’exemple avec sa traduction ; les verbes montrent leurs formes principales.
• La répétition espacée avec l’algorithme SM-2, comme dans Anki : note chaque flashcard À revoir, Difficile, Correct ou Facile, et le calendrier décide quand elle revient.
• Révise du turkmène vers le français, du français vers le turkmène, ou les deux, et choisis combien de nouveaux mots par jour.

POUR CONTINUER CHAQUE JOUR
• Un objectif d’XP par jour, une série, un calendrier d’étude, 32 succès et des personnages animaux du Turkménistan à collectionner.
• Un rappel quotidien, si tu veux, à l’heure de ton choix : un mot du jour un jour sur deux, un petit rappel sinon. Rien les jours où ton objectif est déjà atteint.
• Des vibrations pour les bonnes et les mauvaises réponses, que tu peux couper.
• Un widget pour l’écran d’accueil, avec ta série et le mot du jour.
• L’entraînement : une partie éclair de 60 secondes et les exercices ratés.

TA PROGRESSION T’APPARTIENT
• Ta progression est enregistrée sur ton iPhone. Sauvegarde-la dans Fichiers ou avec le menu de partage, et importe-la à nouveau.
• Un profil gratuit, si tu veux, la garde aussi en ligne, pour la retrouver sur dailyturkmen.app et sur tes autres appareils. C’est le même profil que sur Daily Turkish, et tu peux le supprimer à tout moment.
• Pas de publicité, pas de pistage.

Le cours n’a pas d’enregistrements audio : les guides décrivent chaque son en le comparant à des sons du français. L’app existe en français et en anglais (Réglages › Langue), avec la même progression dans les deux.
```

**Keywords** (98/100). The words of the name and subtitle (« daily », « turkmen », « apprendre », « turkmène ») aren't repeated.

```text
turkménistan,langue,grammaire,vocabulaire,flashcards,verbes,débutant,achgabat,türkmen,cours,leçons
```

**What's New**: the French one above. Support URL `https://dailyturkmen.app/fr/`, Privacy Policy URL `https://dailyturkmen.app/fr/privacy.html`.

### Other languages for search (optional)

Each extra language adds keywords for search. Copy the promotional text and the description from English (US).

- **English (U.K.)**: same name and subtitle. Keywords (99/100): `turkmenistan,language,grammar,vocabulary,flashcards,verbs,phrases,beginner,holiday,ashgabat,türkmen`
- **Spanish (Mexico)**, searched by the US store too, written in English: name `Daily Turkmen`, subtitle (28/30) `Turkmen course for beginners`, keywords (96/100): `travel,conjugation,alphabet,practice,study,quiz,offline,culture,central asia,silk road,türkmençe`

## App Review Information

Sign-in required: **unticked**. Contact: your first and last name, phone and email (seen by Apple only).

**Notes** (1,442/4,000)

```text
Daily Turkmen is a complete offline Turkmen course (levels A1 to B1): 144 lessons with instant feedback, a grammar guide and a culture interlude per unit, and 1,000 spaced-repetition flashcards, all built into the app. No account or network needed; an optional profile (Profile tab) saves the progress online, with email and password, and can be deleted in the app (Profile tab > Account & character > Delete profile).

The whole course exists in English and in French: Settings tab > Language switches between them (the progress is shared). On the App Store of France the app opens in French the first time; elsewhere in English.

Native features:
- Daily study reminder as a local notification, alternating a word of the day and a nudge to study (Settings tab > Daily reminder; offered once on the Course tab, then iOS asks for permission).
- Haptic feedback on right and wrong answers, finished lessons and the daily goal (Settings > Haptics; on by default).
- A home-screen widget (WidgetKit) with the streak and the word of the day.
- Progress backup through the iOS share sheet and the Files app, and import from Files (Settings > Backup).
- An optional profile (Profile tab, email and password) that syncs the progress with the website; Delete profile is on the same tab.

To try it: on the welcome screen, tap Start lesson 1 and answer a few exercises. Then open the Flashcards tab, and the Practice tab for the 60-second speed round.
```

Version release: Manually or Automatically, your choice.
