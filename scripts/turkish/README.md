# Turkish course — validator and tests

`validate.mjs` checks the content behind `/turkish.html` (all of `assets/data/turkish/`) against the schemas in `turkish/PROJECT.md` and the registry of units, grammar points and batches in `turkish/CURRICULUM.md`. It also generates `assets/data/turkish/index.json`, the manifest the hub reads. With `--lang fr` it checks the French edition instead (below). Node 18 or later, no dependencies. Run it from the repo root:

```
node scripts/turkish/validate.mjs                    # validate everything; exit 1 on errors
node scripts/turkish/validate.mjs --batch A1-1       # also report what batch A1-1 still lacks
node scripts/turkish/validate.mjs --index            # validate, then rewrite assets/data/turkish/index.json
node scripts/turkish/validate.mjs --examples         # validate the JSON examples in turkish/PROJECT.md
node scripts/turkish/validate.mjs --vocab            # list the words taught so far, unit by unit
node scripts/turkish/validate.mjs --progress f.json  # validate a progress file exported from the site
node scripts/turkish/validate.mjs --lang fr          # the French edition (see "The French edition" below)
   add --strict to turn warnings into errors, --quiet to hide warnings
```

What it checks:

- **Structure**: every file against its schema (unknown fields are errors), IDs and file names, unique IDs, references between files (unit ↔ lessons, guide, interlude; lesson vocab ↔ flashcards; links inside text).
- **Registry**: units, titles, taglines and grammar-point lists equal to CURRICULUM.md; grammar points never used before the unit that introduces them; one guide section per grammar point, in order; the batch table and the units' `Batch:` lines agree.
- **Answers**: the `[a|b]`, `(a)` syntax of accepted answers, the plain canonical `accept[0]`, duplicates, rejected answers that are also accepted, `cloze` blanks, `wordbank` tiles, `morph` parts, `match` pairs, `listen` options; a warning for an English accepted answer with *'d*, which can mean **had** or **would** (write it out).
- **Turkish text**: NFC, no U+0307 (from lowercasing İ without the Turkish locale), the `'` apostrophe, inline markup, `seg` segmentation; warnings for a likely mistyped dotless *I* (*Istanbul*), a question particle glued to its verb, non-Turkish letters, sentences that start in lowercase, and a quotation closed with a comma before the verb of saying (`,” dedi`; TDK style is `“Geliyorum.” dedi`).
- **Plain fields** (warnings, added in QA-2): asterisks, backticks or link syntax where the pages show the text as typed (`Tr` and `En` fields, accept lists, `tr` and `en` table cells, Turkish options), and a link inside an English option (options follow `optionsLang`: English ones are Rich, Turkish ones plain).
- **Targets** (warnings): lesson sizes and exercise mixes, guide and interlude lengths, interlude sources, flashcard examples that don't contain their word, a flashcard `level` that differs from its unit's level, internal IDs (*a1-u07-l02*) in learner-facing text, `wordbank` alternatives without final punctuation.
- **index.json**: up to date with the content (rewrite it with `--index`, which refuses while there are errors).
- **Morphology** (warnings for now): every `conjugate` cell and every `morph` exercise against the morphology engine, `assets/js/turkish-morph.js`: the cell must accept the engine's form and accept nothing it doesn't build; the tiles must be the base and its suffixes, cut at morpheme boundaries. Slugs and words the engine doesn't model are listed as not checked.
- **Word list**: `wordlist.tsv` well formed (header `rank`, `lemma`, `pos`, ranks 1–1000 in order, no duplicates), and every flashcard's `tr` and `pos` equal to its rank's row.
- **Culture page** (`timeline.json`, `regions.json`, PROJECT.md 5.11 and 5.12): one event per interlude, in course order; eras that follow on from each other; a `date` that agrees with `year` and `end`, and (a warning) whose years, decades or centuries appear in the interlude itself; provinces that exist; pins within 10 km of their provinces, one position per place name; the seven regions in order and the 81 provinces, each in its region's list, with closed rings inside `bbox`.
- **Dialogues** (`dialogues/dlg-*.json`, PROJECT.md 5.14 and 7.10): each conversation as a graph: every `who`, `to`, `start` and `next` points to a node or a cast member, every node can be reached from `start` and can reach an end, lines linked by `next` don't loop; each turn has an `ok` reply in its person's register (or with none), and no typed answer is accepted by two of its replies; wrong replies have a `why`; `after` is a unit of the dialogue's level; each level's dialogues are numbered 1, 2, 3… by `order`. Warnings when a conversation doesn't branch, offers no reply in the wrong register, has no wrong reply with consequences, has a path shorter than 4 turns or longer than 12 (8 at A1–A2), when a reply's words say *siz* or *sen* (a pronoun, *misiniz*, *-sInIz*) but its `register` doesn't, and for lines, replies and notes over their length. `--index` lists the dialogues in `index.json`.
- **TYS practice test** (`exams/tys-1.json`, PROJECT.md 5.13 and 7.9): the four sections in order and the shape each skill needs (texts with items for reading and listening, tasks and a rubric for writing and speaking); minutes, points and task points that add up; gaps that match their gap items, with the filled-in text checked as Turkish; answers that point at an option (true or false for tf); `review` links to units and grammar points that exist. Warnings when a section's minutes, points, item count or task points drift from the official test's proportions, when a writing model is outside its `words`, or when every right answer sits in the same position.

## The French edition

The course has a second learner language, French (`turkish/FR.md`). The pages are the same: `<html lang="fr">` makes `turkish.js` read the French tree, the French strings and the French pair of card directions (FR.md 4.3). Since FR-BUILD-2 `pages.mjs` writes the French pages into `fr/` at the site root (`fr/turkish.html`, `fr/turkishlesson.html`, `fr/turkishguide.html`, `fr/turkishcards.html`, `fr/turkishculture.html`): never edit them, edit the root pages or the strings and run `pages.mjs`.

**Data.** `assets/data/turkish/fr/` holds the French files under the English files' names and IDs, with the learner's language in `fr` keys and values where the English has `en` (FR.md 5.1, 5.2). A file not yet in French is refused by the loader (`untranslated`), and the page says « Bientôt disponible » (5.3).

**Interface strings.** Every English string of the pages and of `turkish.js`, `turkish-account.js` and `turkish-cast.js` is in `assets/data/turkish/i18n/en.json`, its French in `fr.json` (FR.md 4.4): plain text, markup in keys ending in `.html`, `{name}` placeholders, counts as `{ "one", "other" }`. Pages mark their text with `data-i18n`, `data-i18n-html` and `data-i18n-attr`, and scripts read strings with `TRK.t(key, vars)`. Strings are edited in the two JSON files, then:

```
node scripts/turkish/pages.mjs                        # fill the strings into turkish*.html and write fr/turkish*.html
node scripts/turkish/pages.mjs --check                # exit 1 if a page (English or French) is out of date, a key is missing, or a
                                                      # French page keeps a link to an English course page (test.mjs runs it)
node scripts/turkish/pages.mjs --preview dir [--live] # both editions into dir, as the site will hold them, for a look
```

**Published (FR-PUBLISH).** `fr.json` has `"_live": true` and `"_beta": true`: the French pages are indexed, the French hub says « Version bêta », and the English pages stay exactly as they are (FR.md 3.5). `fr/turkishprivacy.html` and `fr/turkishget.html` are written by hand. `sync-dailyturkish.yml` copies `fr/turkish*.html` to the mirror (and `fr/turkish.html` as `fr/index.html`, `fr/turkishget.html` as `fr/get/index.html`), and `static.mjs` pre-renders the French hub, guide index and every guide and interlude under `fr/guides/` (« Bientôt disponible » and `noindex` for a unit not in French yet), draws their share images, and adds the French pages to `sitemap.xml` with hreflang alternates. Setting `"_beta"` to false and running `pages.mjs` gives the English pages the switch, hreflang, the French-browser notice and the hub's redirect; `static.mjs` then links each English static guide to its French twin.

`pages.mjs` also inlines, before `turkish.js`, the keys each page's scripts read (`<script id="trk-strings">window.TRK_STRINGS = {…}</script>`). Every line it adds for the French edition (the switch and the header's rules for it, hreflang, the notice, the hub's redirect) carries `data-trk-ed`: the app's build takes them out, and `static.mjs` drops the `data-i18n` markers from the mirror, since nothing reads them in a browser.

**Validation.** `--lang fr` applies the English schema rules to `assets/data/turkish/fr/` (with `fr` for `en`), then the parity checks of FR.md 14: the same files, IDs, exercise types and counts, dialogue graphs, test items and timeline as the English; every Turkish field identical to the English source; no English left in a learner-facing field; the registry titles of FR.md 17.1; `fr.json` against `en.json` (every key, the same placeholders, counts and tags); and warnings for French typography (`’`, the spaces before `: ; ! ?` and inside `« »`, `1 000`, a number and its unit kept together), Turkish letters outside Turkish text, tu and vous against a reply's register, and French date shapes. Its last line counts the edition: *French: 0 of 60 units translated, 0 of 1,000 cards, 0 of 12 dialogues, TYS test no, timeline no, regions no; interface strings: 1,433 of 1,433*.

```
node scripts/turkish/validate.mjs --lang fr                  # the French edition; English issues are only counted
node scripts/turkish/validate.mjs --lang fr --batch FR-A1-1  # also what a French batch still lacks (FR.md 17.2's names)
node scripts/turkish/validate.mjs --lang fr --index          # validate, then rewrite assets/data/turkish/fr/index.json
node scripts/turkish/validate.mjs --lang fr --vocab          # French glosses of the lesson words against their cards
node scripts/turkish/validate.mjs --lang fr --sync           # copy the Turkish fields of the English files into the French ones
node scripts/turkish/validate.mjs --lang fr --fix            # fix French typography in fr/ and fr.json
node scripts/turkish/validate.mjs --lang all                 # both editions
```

Without `--lang` the validator checks the English edition only, with the same output as before the French edition. `--sync` is for every conversation that changes Turkish in the English content: run it, then `--lang fr` (PROJECT.md 9). `--progress` takes the four card directions (`tr-en`, `en-tr`, `tr-fr`, `fr-tr`) and `settings.directionsFr`.

**Progress.** One progress for both editions (FR.md 5.4): lessons and units count in both, each pair of card directions has its own schedules, and the French edition's `item_stats` IDs end in `-fr`. Online, the French schedules live in their own column, `enrollments.cards_fr` (8.2), so app 1.2 and older, which drop card keys they don't know, can't erase them. `supabase-fr.sql` adds the column: until it has been run in Supabase, the French schedules stay in the browser and in export files.

**Code shared with Daily Turkmen** (FR.md 4.5). A fix in one of these files reaches both courses, so run both courses' tests after changing one (`scripts/turkmen/test.mjs`, `scripts/turkmen/validate.mjs --lang all --strict`, `scripts/turkmen/pages.mjs --check`):

- `assets/js/course-i18n.js`: the strings helper (`t` with plurals, `num`, `date`, `time`), the edition from `<html lang>`, the switch's links and stored choice, and the French answer checker (`frChecker`, TM-FR.md 7.2), with each course's letter fold as a parameter;
- `scripts/courses/pages.mjs`: the page generator; `scripts/turkish/pages.mjs` and `scripts/turkmen/pages.mjs` are its configurations;
- `scripts/courses/fr-text.mjs`: the validators' French text checks (typography and `--fix`, untranslated English, `fr.json` against `en.json`, the registry table, French accept lists);
- `scripts/courses/fr-cases.mjs`: the French checker's test cases, run by both `test.mjs`.

## The word list

`wordlist.tsv` is the ranked list of the 1,000 lemmas of the flashcard deck, in the order the five flashcard batches follow. It is adapted from the 2018 Turkish list of [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, built from the OpenSubtitles2018 corpus (OPUS, subtitles from [opensubtitles.org](https://www.opensubtitles.org)), and is licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) like its source. How it was made is in `turkish/PROJECT.md`, section 7.8.

## Tests for turkish.js

`test.mjs` tests `assets/js/turkish.js`, the script every page of the section shares: the answer checker (PROJECT.md 6.4), the flashcard scheduler with its undo, suspending and statistics (6.6), and the progress logic around them (5.9, 6.1, 6.3). Node 18 or later, no dependencies:

```
node scripts/turkish/test.mjs            # exit 1 on a failure
node scripts/turkish/test.mjs --verbose  # also list the tests that pass
```

Besides hand-written cases it marks every accepted answer in the content correct and every rejected one wrong with its feedback, renders every Rich text and every `seg` (which must read back as its own text) and resolves every link, compares the checker's normalization with this validator's (taken from its source), runs `validate.mjs --progress` on an exported file, and repeats the date tests under America/Toronto and Australia/Lord_Howe.

For the French edition (FR.md 14.4) it runs the shared French checker cases (`scripts/courses/fr-cases.mjs`) and those of FR.md 7.2, and checks: the edition `turkish.js` reads from `<html lang>` (strings, data folder, prefix, pages, directions, `item_stats` IDs); the loader's « Bientôt disponible » for files not in French; the French pair of card directions, their siblings and the export and import of `fixtures/progress-web-fr.json`; the account's split and join of `cards_fr` against a stand-in Supabase, with and without the column; the dialogue simulator's reply judging in both editions; `pages.mjs --check` and a French render of every page; and, once French files exist, every French accepted answer correct and every French reject wrong. Since FR-BUILD-2 also: the pages in `fr/` (head, `noindex` until live, the switch, `/fr/` links, no `dt-move`), the English pages once live (switch, hreflang, notice, redirect, all taken out again by `strip()`), the switch's address, query and hash and its stored choice, `profiles.ui_locale` written from that choice against a stand-in Supabase, the French index's `exams`, `timeline` and `regions`, and French spaces kept by `expand()`.

## Tests for turkish-morph.js

`morph-test.mjs` tests `assets/js/turkish-morph.js`, the rule-based morphology engine described in `turkish/PROJECT.md`, section 3: over 1,100 forms typed by hand from the written standard, never generated by the engine (every row of the conjugation table in CURRICULUM.md for all six persons, positive, negative and question; the 13 aorists in -Ir; nouns with softening, vowel loss, doubled consonants, loanword harmony and proper names; pronouns, *-ki*, numbers, word building, voices, compound verbs, participles, verbal nouns and converbs), plus checks of the tile analysis behind the validator's `morph` warnings. Node 18 or later, no dependencies:

```
node scripts/turkish/morph-test.mjs            # exit 1 on a failure
node scripts/turkish/morph-test.mjs --verbose  # also list the forms that pass
```

A content conversation is done when `--batch <id>` reports its units complete with no errors and `--index` has been run. See `turkish/PROJECT.md`, section 9.

## The regions map

`regions.mjs` writes `assets/data/turkish/regions.json`, the provinces and regions the Culture page (`turkishculture.html`) draws and the validator checks pins against. Its input is Natural Earth's *Admin 1 – States, Provinces* at 1:10m, version 5.1.2, which is in the public domain: download `geojson/ne_10m_admin_1_states_provinces.geojson` from tag v5.1.2 of [natural-earth-vector](https://github.com/nvkelso/natural-earth-vector) (about 40 MB, not kept in the repo), then `node scripts/turkish/regions.mjs <that file>`. It keeps the 81 Turkish provinces by their ISO 3166-2 code, puts each in one of the seven regions of 1941 (the list is in the script), simplifies the shapes with mapshaper 0.7.101 through `npx` (shared borders stay shared) and dissolves the regions. Rerun `validate.mjs --index` afterwards, since the file is part of the content's version.

## Static pages for dailyturkish.app

`static.mjs` makes the course readable without JavaScript, for search engines. The workflow `.github/workflows/sync-dailyturkish.yml` runs it on the mirror folder before publishing dailyturkish.app; it needs Playwright with Chromium (the workflow installs them). It opens every page in headless Chromium and saves what it renders:

- `guides/<unit>-grammar.html` and `guides/<unit>-culture.html`: one page per grammar guide and interlude, with its own title, description and canonical URL. Units not written yet get a "coming soon" page marked `noindex`.
- `turkishguide.html` (the index) and the hub (`turkish.html`, `index.html`) with the path filled in.
- `words/index.html` and `words/1-100.html` … `words/901-1000.html`: the 1,000 flashcard words as a list, 100 per page, built from `assets/data/turkish/flashcards/` (rank, word, part of speech, meanings, example, forms, note, level, the unit that first teaches it), in the frame of `turkishcards.html`, with the CC BY-SA credit for the order of the list. The footers of the hub, the guides and the flashcards page, and Browse's note on ranks, link to it (in the mirror only).
- `sitemap.xml`: the hub, the index, the flashcards, the Culture page, the privacy page, the three pages below, every written guide, the word list, the verbs and the cheat sheet. Daily Turkmen's pages have their own `turkmen/sitemap.xml` (`scripts/turkmen/static.mjs`).
- `tys-practice-test.html`, `conversations.html`, `about.html` and `llms.txt` (`static-pages.mjs`, SEO-9): the TYS practice test (format, marking, the TYS, the disclaimer) and the twelve conversations as pages built from their data, each linking into the player; About with the hub's About text, what's different, the iPhone app and a FAQ (with `FAQPage` markup); `llms.txt`, an index of the site for AI assistants (llmstxt.org) with every guide. The word list, the verb pages and the cheat sheet end with a "learn it in the course" box (`courseCta`).
- `verbs/index.html` and `verbs/<verb>.html` (`static-verbs.mjs`): the 100 most common verbs of the deck, each with key forms, notes worked out from the engine's lexicon (aorist type, t → d, de-/ye-) unless the card's note already says it, the card's example and note, and 13 tables (6 persons × positive, negative, question) built by `turkish-morph.js`, each linked to its guide section.
- `grammar-cheat-sheet.html` (`static-cheatsheet.mjs`): harmony, consonant changes, cases, possessives, pronouns, personal endings, tenses, converbs, participles, voices and word order on one page, every example built by the engine.
- `404.html`, the page GitHub Pages shows for addresses that don't exist (noindex), with links into the course.
- Share images: `assets/img/og/<page>.jpg`, a 1200×630 card drawn in the headless browser for every written guide and word-list page (level colour, logo, title, Turkish subtitle), `daily-turkish.jpg` for the other pages; every page but the 404 gets `og:image` and `twitter:card` (summary_large_image).
- Structured data (schema.org JSON-LD): `WebSite`, `Organization` (sameAs the App Store and Buy Me a Coffee), `Course` and `MobileApplication` on the hub, `BreadcrumbList` on the guides, the guide index, the word list and every generated page, `LearningResource` on the guides and the generated pages, `AboutPage` and `FAQPage` on About.
- The hub of the mirror (SEO-9): no gregoiremaillard.com notice; a line of what's in the course under the title, linking to the pages above; Today's first cards (the first lesson, Conversations, TYS practice) in the HTML; the path's repeated icons written once as `<symbol>`s (about 130 kB less) and its levels folded in the HTML. Every page of the mirror loses its CSS comments, the gregoiremaillard.com redirect script (`dt-move`) and the string markers (`data-i18n`, `data-i18n-html`, `data-i18n-attr`), which only `pages.mjs` reads.
- Every `href="/turkish.html…"` in the mirror becomes `"/…"`, since `index.html` is the hub (turkish.js does the same for the links it writes, on dailyturkish.app).

The pages keep their scripts, so in a browser they render again with the learner's progress. Links go to `guides/…` on dailyturkish.app only (`TRK.guideHref`); gregoiremaillard.com and the iPhone app keep `turkishguide.html?id=`, and every guide's canonical URL is its dailyturkish.app page. If a page fails to render, the script exits 1 and the workflow publishes nothing. To try it locally, build the mirror folder as the workflow does, then `npm install --no-save playwright && npx playwright install chromium && node scripts/turkish/static.mjs out`.

