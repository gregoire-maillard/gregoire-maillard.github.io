# Turkish course in French · Prompts

The plan for a French edition of Daily Turkish (*Daily Turkish en français*), so French speakers can learn Turkish from French at dailyturkish.app. One prompt per conversation, in the order below. It works like [turkmen/TM-FR-PROMPTS.md](../turkmen/TM-FR-PROMPTS.md), which did the same for Daily Turkmen: paste the whole block into a new conversation in the My website project, with the repo folder on the Mac linked (`/Users/gregoire/Documents/GitHub/gregoire-maillard.github.io`, Mac awake, Claude desktop app open).

**How to run them**

1. Start a new conversation for each prompt, in order. Don't run two content batches at the same time: each one builds on the French terms and glossary the earlier ones fixed.
2. Each conversation works directly in the repo on `main` and never creates a branch, commits or pushes. Review its changes in GitHub Desktop or VS Code, then commit and push to `main` yourself before starting the next one.
3. Nothing French is visible to learners until FR-PUBLISH (prompt 5). After that, each push puts the newly translated units live, and untranslated units show « Bientôt disponible ».
4. Grégoire is the native French reviewer: skim each content batch before pushing (the log row lists what to check). There are QA passes after A2, after B2 and at the end.

**Start from the Turkmen edition, don't redo it.** The French Turkmen course already settled most questions: addresses, page generation from `i18n/en.json` and `fr.json`, the `fr` field names, « Bientôt disponible » instead of English, the lenient French checker, separate `xx-fr`/`fr-xx` card scheduling, validator parity, the style guide and a grammar glossary of Turkic terms (`turkmen/TM-FR.md`). FR-SPEC copies those decisions unless the Turkish code gives a reason not to, and the build prompts reuse or share the Turkmen code rather than writing it again.

**The rules every prompt relies on** (FR-SPEC writes them into `turkish/FR.md`; later prompts point there):

- **Adapt, don't translate word for word.** Explanations written for English speakers get rewritten for French speakers. Sound comparisons use French words (*ü/ö* = the French *u/eu*, *ş* = *ch*, *c* = *dj*, *ç* = *tch*, *j* = *j* of *jour*; the French learner's real traps are *ı*, *ğ*, *h*, the written *e* that is never silent, and stress). Notes that lean on English grammar are redone from French grammar, with standard French terms (*harmonie vocalique*, *accusatif*, *suffixe possessif*, *aoriste*, *médiatif*).
- **The English edition's French callouts become the main text.** PROJECT.md 7.4 allowed an occasional French comparison in a `compare` callout; in the French edition those comparisons move into the explanation itself, and English comparisons are dropped unless English is genuinely the clearer bridge (loanwords).
- **sen/siz = tu/vous.** French has the same distinction, so register notes get shorter and sharper; the dialogues' *sen*/*siz* judging maps straight onto *tu*/*vous* in the French translations.
- **The Turkish never changes.** Every Turkish string, ID, exercise structure and answer key on the Turkish side stays identical to the English edition, which remains the source of truth. A parity check in the validator enforces this.
- **French style:** tutoiement for the learner, short sentences, French typography (narrow non-breaking spaces before `: ; ? !`, guillemets « », proper accents and capitals, *œ*), and both genders shown where needed, applied as in the Turkmen edition.
- **French answers are checked leniently, like the English ones** (same checker as the Turkmen edition): a missing or extra article is accepted, a missing accent counts as "almost". Genders and alternative phrasings go in the accept lists.
- **Progress is shared:** same unit, lesson and card IDs, so switching language keeps a learner's progress; accounts follow the multi-language model of `scripts/turkish/supabase-v2-multilang.sql` (`ui_locale`).
- **The app's 4+ filter still applies.** Whatever `app/scripts/content-filter.mjs` and `content-4plus.mjs` remove from the English content for the iPhone app must be removable from the French content the same way.

**Count:** 41 conversations plus 2 spare. That's 1 spec, 2 build, 1 publish, 26 unit batches (the first is the pilot), 2 flashcard batches, 2 dialogue batches, 1 for the TYS practice test, 1 for the culture timeline and regions, 3 QA passes, 1 SEO pass and 1 for the app. French A1 is live after prompt 8. At two prompts a day, it takes about three weeks.

**Batch size.** The Turkmen pilot found three A1 units "at the limit of one conversation", and Turkish lessons and guides are longer, growing with the level (about 8 KB a lesson at A1, 11 at B1, 13 at B2). So: three units per batch at A1 and A2, two from B1 on. The pilot (prompt 3) checks this again.


## Progress

Tick a box once that conversation's changes are reviewed and pushed. The effort level is the suggested Opus setting.

- [ ] 1 · FR-SPEC · Extra
- [ ] 2 · FR-BUILD-1 · Extra
- [ ] 3 · FR-A1-1 (pilot) · Extra
- [ ] 4 · FR-BUILD-2 · Extra
- [ ] 5 · FR-PUBLISH · Medium
- [ ] 6 · FR-A1-2 · Medium
- [ ] 7 · FR-A1-3 · Medium
- [ ] 8 · FR-A1-4 · Medium
- [ ] 9 · FR-FC-1 · Medium
- [ ] 10 · FR-FC-2 · Medium
- [ ] 11 · FR-A2-1 · Medium
- [ ] 12 · FR-A2-2 · Medium
- [ ] 13 · FR-A2-3 · Medium
- [ ] 14 · FR-A2-4 · Medium
- [ ] 15 · FR-DLG-1 · Extra
- [ ] 16 · FR-QA-1 · Extra
- [ ] 17 · FR-B1-1 · Extra
- [ ] 18 · FR-B1-2 · Extra
- [ ] 19 · FR-B1-3 · Extra
- [ ] 20 · FR-B1-4 · Extra
- [ ] 21 · FR-B1-5 · Extra
- [ ] 22 · FR-B1-6 · Extra
- [ ] 23 · FR-TYS · Extra
- [ ] 24 · FR-CULTURE · Medium
- [ ] 25 · FR-B2-1 · Extra
- [ ] 26 · FR-B2-2 · Extra
- [ ] 27 · FR-B2-3 · Extra
- [ ] 28 · FR-B2-4 · Extra
- [ ] 29 · FR-B2-5 · Extra
- [ ] 30 · FR-DLG-2 · Extra
- [ ] 31 · FR-QA-2 · Extra
- [ ] 32 · FR-C1-1 · Extra
- [ ] 33 · FR-C1-2 · Extra
- [ ] 34 · FR-C1-3 · Extra
- [ ] 35 · FR-C1-4 · Extra
- [ ] 36 · FR-C2-1 · Extra
- [ ] 37 · FR-C2-2 · Extra
- [ ] 38 · FR-C2-3 · Extra
- [ ] 39 · FR-QA-3 · Extra
- [ ] 40 · FR-SEO · Medium
- [ ] 41 · FR-APP · Extra
- [ ] 42 · Spare · —
- [ ] 43 · Spare · —

After prompt 6, read its log row and a lesson or two. If it reads like a word-for-word translation, switch the remaining medium content batches to extra.

---

## 1 · FR-SPEC · Decisions and spec

```text
This conversation is FR-SPEC of the French edition of Daily Turkish: a version of the Turkish course (dailyturkish.app) for French speakers.

Read turkish/FR-PROMPTS.md (this plan and its rules), turkmen/TM-FR.md in full (the French edition of the Turkmen course, already built: reuse its decisions), turkish/PROJECT.md in full, turkish/CURRICULUM.md and scripts/turkish/README.md. Then skim assets/js/turkish.js, turkish-morph.js, turkish-account.js, turkish-cast.js, the turkish*.html pages, scripts/turkish/static*.mjs, scripts/turkish/supabase-v2-multilang.sql, .github/workflows/sync-dailyturkish.yml and app/scripts/*.mjs to see where English is assumed. Compare with what the Turkmen edition changed in assets/js/turkmen.js and scripts/turkmen/pages.mjs.

Goal: turkish/FR.md, the spec for the French edition, with each decision made and its reason in one line. Take each Turkmen decision as the default and say only where Turkish differs. Decide, looking at the code:
1. URLs: dailyturkish.app/fr/ (recommended) and the matching path on gregoiremaillard.com (the Turkish pages are turkish*.html at the root, not in a folder: choose the French equivalent), hreflang between the editions, a language switch in the header.
2. Pages: generated from one source per page and i18n/en.json + fr.json as in the Turkmen edition, or another way if the Turkish pages make that impractical. Say which code can be shared with the Turkmen edition (string helper, French checker, page generator) and where it lives, so it isn't written twice.
3. Data: assets/data/turkish/fr/ with the same IDs and `fr` field names as the Turkmen edition, covering lessons, grammar, culture, units, levels, flashcards, dialogues, exams, timeline.json and regions.json (generated: say how), index.json; untranslated files behave as in the Turkmen edition.
4. Which strings are learner-facing per schema of PROJECT.md section 5, including the ones Turkmen didn't have: dialogues (5.14), the TYS test (5.13), timeline (5.11), regions (5.12), the cast and companion lines of turkish-cast.js, the `open` exercises.
5. The checker, flashcard directions (tr-fr, fr-tr) and scheduling: as in the Turkmen edition unless Turkish needs more (dotted and dotless i in the French-side prompts, the dialogue simulator's reply judging).
6. Whether turkish-morph.js shows English to learners, and what that needs.
7. What becomes of the English edition's `compare` callouts that mention French (list them with a grep), and the rule for comparisons in the French edition.
8. Accounts: ui_locale and enrollments with the French edition; the welcome and launch emails in scripts/turkish/emails (French versions now, or later).
9. The iPhone app: stays English until FR-APP (prompt 41), and its build and 4+ filter keep working and leave the French files out until then.
10. The style guide and glossary: start from TM-FR.md 11 and 12, add the Turkish-only terms (aorist, evidential -mIş, converbs, Ottoman layer, register…), and the parity check the validator will run.
11. A French progress log at the end of FR.md, with this conversation's row.

Change no code and no data in this conversation. Ask Grégoire, in the final reply, only about decisions where the code leaves a real choice. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 2 · FR-BUILD-1 · Strings, checker, validator, tests

```text
This conversation is FR-BUILD-1 of the French edition of Daily Turkish.

Read turkish/FR.md in full (decisions and log), turkish/PROJECT.md sections 3, 5, 6 and 8, scripts/turkish/README.md, and how the Turkmen edition did the same step (the FR-BUILD-1 row of turkmen/TM-FR.md's log, assets/js/turkmen.js, scripts/turkmen/test.mjs and validate.mjs).

Goal: the machinery for a second learner language in the Turkish course, with the English edition unchanged. Reuse or share the Turkmen code as FR.md decides.
1. Extract every interface string from the turkish*.html pages, assets/js/turkish.js, turkish-account.js and turkish-cast.js into assets/data/turkish/i18n/en.json, and write fr.json (tutoiement, French typography, FR.md style guide). The pages and scripts read strings through one helper; the English pages must render exactly as before.
2. The data loader: learner language from the path as FR.md decides, the French tree with the fallback of FR.md.
3. The answer checker in French (shared with the Turkmen edition if FR.md says so), with new cases in scripts/turkish/test.mjs, including the dialogue simulator's reply judging.
4. Flashcard directions tr-fr and fr-tr; export and import keep working across editions; signed-in progress syncs with the multi-language accounts.
5. scripts/turkish/validate.mjs gets --lang fr: the same schema rules on assets/data/turkish/fr/, plus the parity check (same IDs, exercise types and counts, every Turkish string identical to the English source, no English left in a learner-facing field, French typography warnings). --batch and --progress work with --lang fr.
6. Check that the app build (app/scripts/build-www.mjs) still produces the same English app.
7. Update scripts/turkish/README.md.

Run validate.mjs (English passes as before), validate.mjs --lang fr (empty tree: zero errors, "0 of 60 units translated"), test.mjs and morph-test.mjs, and the Turkmen tests if shared code changed. Check in Chromium with Playwright that the English hub, a lesson, a dialogue, the guide, the culture page and the cards page look and behave as before. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 3 · FR-A1-1 · Pilot batch

```text
This conversation is content batch FR-A1-1 of the French edition of Daily Turkish: units a1-u01, a1-u02 and a1-u03, plus levels/a1.json.

Read turkish/FR.md in full (style guide, glossary, log), turkish/PROJECT.md sections 5 and 7, the A1 part and the notes for writers of turkish/CURRICULUM.md, then the English files of these units in assets/data/turkish/ (unit, lessons, grammar, culture). Glance at assets/data/turkmen/fr/ for a1-u01 to a1-u03: same kind of content, already in French, a good model for tone.

For each unit, write the French files in assets/data/turkish/fr/: grammar guide, lessons, interlude, unit file. Adapt, don't translate word for word (FR.md). Specific to this batch:
- a1-u01 letters and sounds: redo every sound comparison from French and check each is right for a French ear (*ü* = *u*, *ö* = *eu*, *u* = *ou*, *ş* = *ch*, *c* = *dj*, *ç* = *tch*, *j* as in *jour*); say plainly what French has no match for: *ı*, *ğ*, the aspirated *h*, a final *e* that is always pronounced, and stress.
- a1-u02 vowel harmony: front and rounded vowels with French examples; plural -lAr.
- a1-u03 "to be": personal endings, and how French *être* differs.
- Interludes: keep the facts and sources, add French-language sources where good ones exist, check every URL and remove dead links.
- Accept lists: the French variants a learner will type (with or without article, both genders, tu/vous where the Turkish allows both).
- Extend the glossary in FR.md with every term you fix.

This is the pilot: at the end, write in the log how long the batch took and whether three units per batch is the right size at A1–A2 and two from B1; propose a change to the plan if not. Run validate.mjs --lang fr --batch A1-1 until clean, then test.mjs. Play one lesson of each unit in French in Chromium with Playwright (if FR-BUILD-2 hasn't run yet, through the loader in Node instead). Re-read every file from disk. In the log row, list the places Grégoire should read first. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 4 · FR-BUILD-2 · French pages and language switch

```text
This conversation is FR-BUILD-2 of the French edition of Daily Turkish.

Read turkish/FR.md in full and turkish/PROJECT.md sections 3 and 6, then the turkish*.html pages as FR-BUILD-1 left them, and the FR-BUILD-2 row of turkmen/TM-FR.md's log.

Goal: the hub, lesson player (with reviews, tests, mistakes practice, the dialogue simulator and the TYS test mode), guide reader, culture page and cards page work in French at the URLs FR.md decides.
- The French pages as decided; <html lang="fr">, French title, meta, canonical, og and hreflang tags; Turkish text keeps lang="tr" (so the Turkish voice reads it and İ/ı are handled).
- A language switch in the header (English / Français) that keeps the learner on the same page and lesson; the choice is remembered, and saved as ui_locale for signed-in learners.
- Units, dialogues and culture entries with no French files yet show « Bientôt disponible » in French, not the English content.
- The companion's and the characters' Turkish lines stay as they are; their French translations come from fr.json.
- French numbers, dates and plurals in the interface (1 leçon, 2 leçons ; « 3 jours de suite »).
- Flashcards in tr-fr and fr-tr; the browser's search folds French accents as well as Turkish letters.

Test in Chromium with Playwright at 360 px and on desktop, both themes: a full French lesson of a1-u01 with right, almost and wrong answers (article missing, accent missing, wrong word), a unit review, the French guide and interlude of a1-u01 read to the end, a French card session, switching language mid-course (progress kept), export and import, sign-in state, reduced motion, no console errors, no horizontal scroll, long French strings not overflowing the chunky buttons. The English pages must be unchanged. Run validate.mjs, validate.mjs --lang fr and test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 5 · FR-PUBLISH · Live at dailyturkish.app/fr/

```text
This conversation is FR-PUBLISH of the French edition of Daily Turkish.

Read turkish/FR.md in full, .github/workflows/sync-dailyturkish.yml, scripts/turkish/static*.mjs (and what they import), and the FR-PUBLISH row of turkmen/TM-FR.md's log.

Goal: the French edition goes live as a beta at dailyturkish.app/fr/ and its gregoiremaillard.com equivalent.
1. The sync workflow: trigger on and copy the French paths (French pages, assets/data/turkish/fr/**, assets/data/turkish/i18n/**). The English mirror must come out byte-identical for every English file.
2. static.mjs and static-pages.mjs pre-render the French guides and interludes that exist and the French hub, with French titles and descriptions written for French searches ("apprendre le turc", "cours de turc gratuit", "grammaire turque"); French URLs in the sitemap with hreflang alternates.
3. A one-line French beta notice on the French hub, and a French lede (« Pour les francophones qui partent de zéro… »).
4. The privacy page and the get-the-app page in French, saying the same thing as the English ones.
5. The links between dailyturkish.app and dailyturkmen.app point each French page to the other course's French edition.
6. Run the workflow's build steps locally into a temporary folder and check: every French page renders, untranslated units say « Bientôt disponible », no broken links, the English files unchanged, the sitemap valid.

Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes, which publishes. In the final reply, say exactly what goes live on push. Finish with a row in the FR.md log.
```

## 6–8 · FR-A1-2, FR-A1-3, FR-A1-4

Send one per conversation, changing the batch name and units:

| Prompt | Batch | Units |
|---|---|---|
| 6 | FR-A1-2 | a1-u04, a1-u05, a1-u06 |
| 7 | FR-A1-3 | a1-u07, a1-u08, a1-u09 |
| 8 | FR-A1-4 | a1-u10, a1-u11, a1-u12 |

```text
This conversation is content batch FR-A1-2 of the French edition of Daily Turkish: units a1-u04, a1-u05 and a1-u06.

Read turkish/FR.md in full (style guide, glossary, and the log: what earlier batches decided and left open), turkish/PROJECT.md sections 5 and 7, the part of turkish/CURRICULUM.md for these units, then their English files in assets/data/turkish/. Look at the French files of the previous batch so terms and tone stay consistent.

For each unit, write the French grammar guide, lessons, interlude and unit file in assets/data/turkish/fr/, adapting rather than translating word for word (FR.md). Rewrite any explanation that leans on English grammar or English sounds from French; fold the French `compare` callouts into the explanation as FR.md says; use the glossary terms and add new ones; add the French variants learners will type to the accept lists; keep or add sources to the interludes, check every URL and remove dead links.

Run validate.mjs --lang fr --batch <this batch> until clean (parity included), then test.mjs. Play one lesson per unit in French in Chromium with Playwright, answering once right, once with a French variant, once wrong. Re-read every file from disk. In the FR.md log row, list the places Grégoire should read first (choices of term, rewritten explanations, uncertain glosses). Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 9–10 · FR-FC-1, FR-FC-2 · Flashcards

| Prompt | Batch | Cards |
|---|---|---|
| 9 | FR-FC-1 | fc-0001-0200, fc-0201-0400, fc-0401-0600 |
| 10 | FR-FC-2 | fc-0601-0800, fc-0801-1000 (and app/content/fc-1001-1015.json if FR.md keeps it) |

```text
This conversation is FR-FC-1 of the French edition of Daily Turkish: the French deck for flashcard files fc-0001-0200, fc-0201-0400 and fc-0401-0600.

Read turkish/FR.md in full, turkish/PROJECT.md 5.8 and 7.8, and the English card files. Write the French files in assets/data/turkish/fr/flashcards/: glosses (most usual French sense first, gender of nouns where useful, the same sense distinctions as the English), example translations, notes. Where a French learner needs a note the English doesn't have, add it: false friends (Turkish has many French loanwords: *kuaför*, *pantolon*, *şoför*, *asansör*, *otobüs*…, some with a shifted meaning), or a French word with a different range.

The gloss of a card must match how the French lessons gloss the same word: run validate.mjs --lang fr --vocab (or its equivalent) and fix either side. For the fr-tr direction, check that no two cards have the same French prompt; where they do, add a hint in brackets.

Run validate.mjs --lang fr until clean, then test.mjs. Run a French card session of 20 new cards in Chromium with Playwright. In the FR.md log row, list the glosses you weren't sure of. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 11–14 · FR-A2-1 to FR-A2-4

Same prompt as 6–8, with the batch name and units changed:

| Prompt | Batch | Units |
|---|---|---|
| 11 | FR-A2-1 | a2-u01, a2-u02, a2-u03 (and levels/a2.json) |
| 12 | FR-A2-2 | a2-u04, a2-u05, a2-u06 |
| 13 | FR-A2-3 | a2-u07, a2-u08, a2-u09 |
| 14 | FR-A2-4 | a2-u10, a2-u11, a2-u12 |

For FR-A2-2, add: « The aorist has no single French equivalent: explain it from the French présent de vérité générale and habitude, and say where French uses the futur or the conditionnel instead. »

## 15 · FR-DLG-1 · Dialogues A1 and A2

```text
This conversation is FR-DLG-1 of the French edition of Daily Turkish: the six A1 and A2 conversations of the dialogue simulator (the files in assets/data/turkish/dialogues/ whose level is a1 or a2).

Read turkish/FR.md in full, turkish/PROJECT.md 5.14, 6.9 and 7.10, and the English dialogue files.

Write their French versions in assets/data/turkish/fr/dialogues/: the French translations of every line and reply, the scene and the feedback, with the Turkish and the graph unchanged. Where the English feedback explains *sen* and *siz*, rewrite it from French *tu* and *vous*: same idea, and usually shorter. Keep the Turkish everyday details (çay, the simit seller, the dolmuş) and explain them in French where the English did. Check the French accept lists of typed replies like a lesson's.

Run validate.mjs --lang fr until clean and test.mjs. Play each French dialogue in Chromium with Playwright along two paths, once with the wrong register. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 16 · FR-QA-1 · After A2

```text
This conversation is FR-QA-1 of the French edition of Daily Turkish, after A1, A2, the deck and the A1–A2 dialogues are in French.

Read turkish/FR.md in full and the whole FR.md log, and the FR-QA-1 row of turkmen/TM-FR.md's log (what the same pass found in the Turkmen edition).

1. Play through every French A1 and A2 lesson in Chromium with Playwright, answering each exercise with its canonical answer, with a common French variant (article, gender, word order, tu/vous) and with a predictable mistake; list every wrong verdict and fix the accept and reject lists.
2. Consistency: one term per grammar point across lessons, guides, cards, dialogues and the interface (compare with the glossary); the same word glossed the same way in lessons and cards; French typography everywhere (validate.mjs --lang fr --strict).
3. Read every guide's opening and every sound comparison as a French learner would; rewrite what still reads like a translation from English.
4. Apply the corrections Grégoire left in the log rows of earlier batches.
5. Read the batch-size notes of the log and adjust the remaining batches of FR-PROMPTS.md if needed.
6. Update FR.md with what this pass taught (style guide, glossary, checker rules).

Run validate.mjs --lang fr --strict, test.mjs and morph-test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 17–22 · FR-B1-1 to FR-B1-6

Same prompt as 6–8, with the batch name and units changed. Two units per batch from here:

| Prompt | Batch | Units |
|---|---|---|
| 17 | FR-B1-1 | b1-u01, b1-u02 (and levels/b1.json) |
| 18 | FR-B1-2 | b1-u03, b1-u04 |
| 19 | FR-B1-3 | b1-u05, b1-u06 |
| 20 | FR-B1-4 | b1-u07, b1-u08 |
| 21 | FR-B1-5 | b1-u09, b1-u10 |
| 22 | FR-B1-6 | b1-u11, b1-u12 |

Add this line to each of these prompts: « For the interludes, prefer French-language sources where reliable ones exist, and keep the English ones otherwise. » For FR-B1-2 (b1-u03, hearsay and inference), add: « Explain the evidential -mIş from the French conditionnel journalistique and *il paraît que*, and say where the comparison stops. »

## 23 · FR-TYS · The TYS practice test

```text
This conversation is FR-TYS of the French edition of Daily Turkish: the TYS practice test (assets/data/turkish/exams/tys-1.json).

Read turkish/FR.md in full, turkish/PROJECT.md 5.13, 6.8 and 7.9, and the English file.

Write assets/data/turkish/fr/exams/tys-1.json: the instructions, the explanations of each answer and the score report in French, with the Turkish texts, questions and answer keys unchanged (the real TYS is all in Turkish: keep whatever the English edition keeps in Turkish). Explain in the French introduction what the TYS (Türkçe Yeterlik Sınavı) is and the CEFR levels, with sources, checking every URL.

Run validate.mjs --lang fr until clean and test.mjs. Take the French test in Chromium with Playwright to the score report. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 24 · FR-CULTURE · Timeline and regions

```text
This conversation is FR-CULTURE of the French edition of Daily Turkish: the culture page (turkishculture.html) with the timeline (assets/data/turkish/timeline.json) and the regions of Turkey (regions.json, generated by scripts/turkish/regions.mjs).

Read turkish/FR.md in full, turkish/PROJECT.md 5.11 and 5.12, and the English files.

Write the French timeline and make the regions file come out in French as FR.md decides (the generator, or a French source file it reads). Use the usual French names of places, dynasties and people (Constantinople, Soliman le Magnifique, la Cappadoce, la mer Noire) and say so in the style guide; keep Turkish names where French uses them. Add French-language sources where good ones exist, check every URL and remove dead links. Check that the app's 4+ filter can remove from the French timeline what it removes from the English one.

Run validate.mjs --lang fr until clean and test.mjs. Open the French culture page in Chromium with Playwright at 360 px and on desktop, both themes. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 25–29 · FR-B2-1 to FR-B2-5

Same prompt as 6–8, with the batch name and units changed, and the line about French-language sources:

| Prompt | Batch | Units |
|---|---|---|
| 25 | FR-B2-1 | b2-u01, b2-u02 (and levels/b2.json) |
| 26 | FR-B2-2 | b2-u03, b2-u04 |
| 27 | FR-B2-3 | b2-u05, b2-u06 |
| 28 | FR-B2-4 | b2-u07, b2-u08 |
| 29 | FR-B2-5 | b2-u09, b2-u10 |

For FR-B2-1, add: « Unreal conditions and wishes: build the explanation on the French conditionnel and *si* + imparfait / plus-que-parfait, which match the Turkish forms better than English does. » For FR-B2-3 (formal Turkish) and FR-B2-5 (colloquial Turkish), add: « Map Turkish registers onto French ones (langue administrative, soutenue, familière) with French examples. »

## 30 · FR-DLG-2 · Dialogues B1 and B2

Same prompt as 15, for the six B1 and B2 conversations (the files whose level is b1 or b2), changing the name to FR-DLG-2. Add: « At B1 and B2 the register questions are subtler (a landlord, a doctor, a job interview): check that the French translation uses vous or tu the way a French speaker would in that situation, and say so in the feedback when Turkish and French differ. »

## 31 · FR-QA-2 · After B2

```text
This conversation is FR-QA-2 of the French edition of Daily Turkish, after A1 to B2, the deck, the dialogues, the TYS test and the culture page are in French.

Do what FR-QA-1 did (turkish/FR-PROMPTS.md prompt 16) for the B1 and B2 lessons, the B1–B2 dialogues, the TYS test and the culture page. Then check the whole French course so far at 360 px and on desktop, both themes, and run validate.mjs --lang fr --strict and --progress (50 of 60 units). Apply Grégoire's corrections from the log. Update FR.md. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 32–38 · FR-C1-1 to FR-C2-3

Same prompt as 6–8, with the batch name and units changed, and the line about French-language sources:

| Prompt | Batch | Units |
|---|---|---|
| 32 | FR-C1-1 | c1-u01, c1-u02 (and levels/c1.json) |
| 33 | FR-C1-2 | c1-u03, c1-u04 |
| 34 | FR-C1-3 | c1-u05, c1-u06 |
| 35 | FR-C1-4 | c1-u07, c1-u08 |
| 36 | FR-C2-1 | c2-u01, c2-u02 (and levels/c2.json) |
| 37 | FR-C2-2 | c2-u03, c2-u04 |
| 38 | FR-C2-3 | c2-u05, c2-u06 |

Extra lines for these batches:

- FR-C1-3 (idioms and proverbs): « Give a French equivalent proverb or idiom where one really exists (*Damlaya damlaya göl olur* ≈ *Petit à petit, l'oiseau fait son nid*), mark it as an equivalent, not a translation, and keep the literal translation too. »
- FR-C1-2 and FR-C2-2 (the Ottoman layer): « Where Turkish borrowed from French (the Tanzimat era onward), say so: a French learner will recognize these words. »
- FR-C2-1 (press and literature): « Translate literary excerpts yourself only where the English edition did; quote published French translations only within the copyright rules of PROJECT.md 7.7. »
- FR-C2-3 (translation and style): « c2-u06 is about translating between Turkish and English: rebuild its exercises and guide around Turkish ↔ French translation (the Turkish side unchanged, the French model translations, notes and accept lists new), and list in the log every exercise whose English-specific point couldn't carry over. »

## 39 · FR-QA-3 · Final pass

```text
This conversation is FR-QA-3 of the French edition of Daily Turkish, after every unit is in French.

Do what FR-QA-1 did (turkish/FR-PROMPTS.md prompt 16) for the C1 and C2 lessons, then for the whole course: run validate.mjs --lang fr --strict and --progress (60 of 60 units, 1,000 of 1,000 cards, 12 of 12 dialogues, the TYS test, the timeline), remove the « Bientôt disponible » notices and the beta notice that no longer apply, check every French page in Chromium at 360 px and on desktop, both themes, check accessibility (lang attributes, focus, contrast), and check that the French index.json marks every unit ready. Update FR.md. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 40 · FR-SEO · Conjugation pages and cheat sheet in French

```text
This conversation is FR-SEO of the French edition of Daily Turkish.

Read turkish/FR.md in full, the SEO rows of turkish/PROJECT.md's log, the FR-SEO row of turkmen/TM-FR.md's log, and scripts/turkish/static-verbs.mjs, static-cheatsheet.mjs and static-pages.mjs.

Goal: the same pages in French, built at mirror time from the French data and the engine: French verb pages (titles like « Conjugaison de gelmek en turc (venir) »), the French grammar cheat sheet (« Aide-mémoire de grammaire turque »), and any other static pages static-pages.mjs makes, each linked to the French guide sections, with hreflang to the English pages, breadcrumbs, share images and sitemap entries. No broken links, no horizontal scroll at 390 px. Check a sample of verb pages against the French cards. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 41 · FR-APP · The iPhone app in French

```text
This conversation is FR-APP of the French edition of Daily Turkish: the Daily Turkish iPhone app in French.

Read turkish/FR.md in full, app/README.md, app/RELEASE.md, app/scripts/build-www.mjs, content-filter.mjs and content-4plus.mjs, app/store/ and .github/workflows/ios-testflight.yml. The app is built without Xcode on the Mac (GitHub Actions); keep it that way.

Goal:
1. The app follows the iPhone's language: French interface and French content when the phone is in French, English otherwise, with a switch in Réglages. The build packs the French tree and applies the 4+ filter to it exactly as to the English one: run the filter on both and compare what it removed.
2. The French App Store localization in app/store/: name, subtitle (30 characters), keywords (100 characters, French searches: apprendre, turc, langue, grammaire…), description and promotional text, the French privacy URL, and a list of the French screenshots to take.
3. The release notes and the version bump in RELEASE.md.

Build the web bundle locally and check it in Chromium at iPhone size in both languages. Don't trigger a TestFlight build and don't touch App Store Connect: list in the final reply what Grégoire has to do there. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the FR.md log.
```

## 42–43 · Spare

Two spare slots: one batch will probably run long and need a second conversation (likely a1-u01, or a long B2 or C2 unit), and Grégoire's review of the A1 pilot may call for a correction pass before FR-A1-2. If neither happens, the plan ends at 41.

---

Later, if the French edition finds learners: a French version of the launch and welcome emails in scripts/turkish/emails for French-speaking users, and the iOS Daily Turkmen app in French on the same model as FR-APP.
