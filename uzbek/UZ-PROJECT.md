# Uzbek A1 → B2 · Project spec

The rules for the Uzbek course (working name **Daily Uzbek**), the third sister of Daily Turkish and Daily Turkmen, built from Daily Turkmen's code. Every conversation that works on it reads this file in full first, then the parts of [UZ-CURRICULUM.md](UZ-CURRICULUM.md) it needs, then the sections of [turkmen/TM-PROJECT.md](../turkmen/TM-PROJECT.md) and [turkish/PROJECT.md](../turkish/PROJECT.md) this file points to, and finishes by adding a row to the progress log at the bottom. [UZ-PROMPTS.md](UZ-PROMPTS.md) has the opening prompt of each conversation.

**How this file relates to the Turkmen and Turkish specs.** The Uzbek course reuses Daily Turkmen's design: the same pages, data schemas, exercise types, answer checker, SRS scheduler, progress store, accounts and validator, forked into Uzbek files. Where this file says nothing, TM-PROJECT.md applies **with the renames of section 5.0**, and where that says nothing, turkish/PROJECT.md does (B2, which Daily Turkmen doesn't have, follows Daily Turkish's B2). Where they differ, this file wins. When either sister's spec changes later, the Uzbek course does not follow automatically: a conversation that wants an improvement ports it and logs it here (QA-UZ-1 ports what Daily Turkmen fixed since UZ-PLAN).

**Contents:** 1 Goals · 2 Fixed decisions · 3 Files and pages · 4 IDs · 5 Data schemas · 6 Runtime behaviour · 7 Content style rules (7.1 the spelling) · 8 Validation · 9 Workflow for a conversation · 10 Progress log

## 1. Goals

- An Uzbek course from A1 to B2 for English speakers, in the spirit of Daily Turkish and Daily Turkmen: a path of units and short lessons, many small exercises, immediate feedback, XP and a streak.
- **For English speakers starting from zero.** No knowledge of Turkish, Turkmen or any other Turkic language is assumed. **Lessons are never built as a bridge from Turkish or Turkmen**: lessons, hints, feedback, guides, interludes and flashcards explain Uzbek on its own terms, in English, and every explanation must work for someone who has never heard either. A short factual remark that Uzbek belongs to the Turkic family is allowed where it is interesting, at most once in a guide or interlude (the languages interlude, b2-u05, is the natural place), never in lessons, hints or feedback, and never as the way a point is taught.
- **Structure and format follow the two sisters, and may say so.** The course mirrors Daily Turkmen in structure (levels, units, lessons, exercise types, guides, interludes, flashcards), layout and formatting, and the pages may present the three as sister courses (the shared look, the switcher between the three sites). Writers and build conversations compare with both freely: their code, schemas, files and formats are the template, and the notes for writers in UZ-CURRICULUM.md say what the templates get wrong for Uzbek.
- Every point of Uzbek grammar up to B2 (scope in UZ-CURRICULUM.md), explained in a grammar guide per unit and practised in that unit's lessons.
- One culture or history interlude per unit, about Uzbekistan and the Uzbeks, factual and neutral.
- A deck of 1,600 useful Uzbek words, reviewed with Anki-style spaced repetition.
- Correct content in the **2027 spelling** (section 7.1): standard written Uzbek as in the explanatory and spelling dictionaries, accepted-answer lists that are fair to the learner whichever spelling they type, and a native speaker's review after A1, after B1 and after B2 (section 9).

**Not in scope for now:** C1 and C2, audio of any kind, the iPhone app, the French edition, a Cyrillic display, any content copied from other courses or textbooks. Each has its own planning conversation later (UZ-PROMPTS.md, "Later").

## 2. Fixed decisions

| Topic | Decision |
|---|---|
| Name and address | Working name **Daily Uzbek**. Served from its own domain, `dailyuzbek.app` (Grégoire buys it before UZ-PUBLISH), and from `gregoiremaillard.com/uzbek/` |
| Hosting | Static files on GitHub Pages in the `gregoire-maillard.github.io` repo, mirrored to the `gregoire-maillard/dailyuzbek` repo by `.github/workflows/sync-dailyuzbek.yml` (uzbek/ moved to the root of the mirror), with the same token secret as the other two mirrors; no backend |
| Code | **Forked from Daily Turkmen**, the newer of the two sisters (accounts, the shorter lessons, interface strings ready for a French edition), not shared: Uzbek files never `import` or load Turkish or Turkmen ones, so the other two courses can change without breaking this one |
| Spelling | Content is written in the **2027 alphabet** (law ZRU-1184 of 21 October 2026, in force on 22 April 2027): ö, ğ, ş, ç for the 1995 oʻ, gʻ, sh, ch. A setting shows every page in the 1995 spelling, converted both ways; the checker accepts either spelling and any apostrophe a learner types (section 7.1) |
| Cyrillic | Named in a1-u01, read in b2-u01, converted on the alphabet converter page `uzbek/alphabet.html` (UZ-CONVERT). Learners never type it. A Cyrillic display setting is for later |
| Progress | `localStorage` under `uzb:v1:…`, with export to and import from a JSON file (`app: "daily-uzbek"`); card directions `uz-en` and `en-uz`. Optional accounts from UZ-ACCT: the **same Supabase account as Daily Turkish and Daily Turkmen** (one email and password, shared `profiles` row), with this course's progress in its own `enrollments` row, `lang = 'uz'` |
| Interface language | English only for now, built on interface strings (`assets/data/uzbek/i18n/en.json`) the way Daily Turkmen's pages are, so a French edition can follow as it did for the other two. No Turkish or Turkmen anywhere in learner-facing content (section 1) |
| Audio | **None at launch.** Most browsers and the iPhone have no Uzbek voice. No speaker buttons, no `listen` exercises, no speech settings. The data leaves room for recordings later (section 5.0) |
| Flashcard algorithm | Identical to the Turkish course (turkish/PROJECT.md 6.6) |
| Validation | `node scripts/uzbek/validate.mjs`, no dependencies (section 8) |
| Beta | **No beta notice**, from the start (as Daily Turkmen since BETA-OFF): the pages don't say the course is in beta or mention AI. The native review (section 9) still decides when a level counts as checked; it just isn't announced on the site |
| Native review | After A1, after B1 (A2 and B1 together) and after B2. B2 starts only once QA-UZ-2 says the B1 Uzbek holds up, and counts as checked only after its own review |
| Git | As in the other two courses: work in the repo on Grégoire's Mac, on `main`; never create a branch, commit or push. Grégoire reviews the changes, commits and pushes to `main` himself, which publishes them once UZ-PUBLISH has run (section 9) |

### Standing rules carried over from Daily Turkmen

These apply to every Uzbek conversation, as they do to the sisters:

- **Dead links come out whenever seen** (asked by Grégoire, 2026-11-27; TM-PROJECT.md 7.7): a source whose page is gone is replaced by its new address if it moved, otherwise removed, and a claim that rested only on it is re-sourced or cut. A page that only refuses automated fetchers isn't dead: open it in a browser before removing it. Log what changed.
- **English**: Canadian spelling with *-ize* and with *practice* as noun and verb (TK-AUDIT, Grégoire's spelling for all the courses); friendly, precise, short (7.4).
- **IDs are frozen** once a batch is logged as done (section 4).
- **Every Uzbek line in the pages** (characters' names and lines, achievement names, greetings) is listed in the progress log for the native review, as the sisters' are.
- **No politics**: no current or former heads of state or government, no state ideology, no praise or criticism of the government (7.5, 7.7).
- **Analytics never send typed answers.**
- **A batch that changes what learners see** is checked in Chromium at 360 px before the conversation ends, once the pages exist.
- **Markdown files are published by GitHub Pages**: never write two opening curly braces in a row, or an opening curly brace followed by a percent sign, in them (Jekyll would read a Liquid tag).
- **Nothing is committed or pushed by Claude.**

## 3. Files and pages

```
uzbek/index.html                   hub (fork of turkmen/index.html)                                 UZ-BUILD-2
uzbek/lesson.html                  lesson player: ?id=a1-u01-l01 | ?review=a1-u01 | ?test=a1-u05 | ?practice=mistakes   UZ-BUILD-2
uzbek/guide.html                   reader: ?id=a1-u01-grammar | ?id=a1-u01-culture | no id: index   UZ-BUILD-3
uzbek/cards.html                   flashcards: review | ?view=browse (&q=) | ?view=stats | ?view=settings   UZ-BUILD-3
uzbek/alphabet.html                the converter between Cyrillic, the 1995 Latin and the 2027 Latin    UZ-CONVERT
uzbek/privacy.html                 privacy policy                                                   UZ-PUBLISH, UZ-ACCT
uzbek/feedback.html                the feedback form (FormSubmit)                                    UZ-ACCT
uzbek/404.html                     the mirror's page for addresses that don't exist (noindex)       UZ-PUBLISH
uzbek/UZ-PROJECT.md                this file
uzbek/UZ-CURRICULUM.md             scope, registry of IDs, batches
uzbek/UZ-PROMPTS.md                the opening prompt of each conversation
uzbek/review/                      review sheets for the native speaker: <level>-review.xlsx and its note (UZ-REVIEW, 9)
assets/js/uzbek.js                 shared: data loading, progress store, answer checker, SRS scheduler, text markup renderer, the spelling layer UZB.spell (window.UZB)   UZ-BUILD-1
assets/js/uzbek-morph.js           morphology engine (window.UZBMorph), used by the validator and the SEO pages   UZ-MORPH
assets/js/uzbek-account.js         online profiles (window.UZB.account): the same Supabase account as the sisters   UZ-BUILD-2 (off), UZ-ACCT (on)
assets/data/uzbek/
  index.json                       GENERATED by the validator (--index)
  levels/a1.json … b2.json
  units/a1-u01.json …
  lessons/a1-u01-l01.json …
  grammar/a1-u01.json …
  culture/a1-u01.json …
  flashcards/uz-fc-0001-0200.json …   eight files of 200 cards
  i18n/en.json                     the pages' interface strings: core.* and ach.* (UZ-BUILD-1), the pages' (UZ-BUILD-2)
assets/img/daily-uzbek-*           logo, favicon, share image (UZ-BUILD-2)
scripts/uzbek/
  validate.mjs                     the validator (fork of scripts/turkmen/validate.mjs)            UZ-BUILD-1
  test.mjs                         tests for uzbek.js                                              UZ-BUILD-1
  morph-test.mjs                   tests for uzbek-morph.js                                        UZ-MORPH
  uz-wordlist.tsv                  the ranked 1,600 lemmas of the deck (7.8)                       UZ-PLAN
  static.mjs                       pre-renders guides and the hub for the mirror                   UZ-PUBLISH
  static-verbs.mjs, static-words.mjs, static-cheatsheet.mjs   the SEO pages                       SEO-UZ
  review-export.mjs                exports a level's Uzbek into the review sheet                   UZ-REVIEW
  supabase-uzbek.sql               'uz' in public.languages, and the redirect URLs to add          UZ-ACCT
  README.md                        how to run them                                                 UZ-BUILD-1
```

The pages live in the `uzbek/` folder so that the same relative paths work on `gregoiremaillard.com/uzbek/` and at the root of `dailyuzbek.app`, where the mirror moves them. Links between Uzbek pages are relative (`lesson.html?id=…`); links to shared assets are root-absolute (`/assets/…`). A pre-rendered guide lands at `guides/<id>.html` in the mirror, one folder down, so it sets `window.UZB_BASE = "../"` (6.7), as Daily Turkmen's do.

**The mirror (UZ-PUBLISH).** `sync-dailyuzbek.yml` is a fork of `sync-dailyturkmen.yml` (TM-PROJECT.md 3, "The mirror"): it triggers on the Uzbek paths, copies `uzbek/*.html`, `assets/js/uzbek*.js`, `assets/data/uzbek/`, `assets/img/daily-uzbek-*`, the fonts, `stylesheets/styles.css` and `LICENSE.txt` into a fresh folder, runs `scripts/uzbek/static.mjs`, moves `uzbek/` to the root, writes `CNAME` (`dailyuzbek.app`), `.nojekyll`, `robots.txt` and a 404 page, and force-pushes to the `dailyuzbek` repo with the token secret the other mirrors use. The Turkish and Turkmen workflows stay as they are. The three sites link to each other through a small switcher in the header (UZ-PUBLISH; on dailyturkish.app on a computer only, as its sister link is now); the iPhone apps keep their links as they are.

### Page conventions

As in TM-PROJECT.md section 3, "Page conventions" (and so turkish/PROJECT.md 3), with these differences:

- `<html lang="en">`, every element holding Uzbek text gets `lang="uz"`, and Cyrillic Uzbek (b2-u01, the converter) gets `lang="uz-Cyrl"`.
- **Header**: tabs **Course**, **Grammar**, **Flashcards**; the Daily Uzbek mark and name; About, My Profile and Settings on the right; then, after a hairline, the switcher to the sister courses (UZ-PUBLISH). Copy the header markup and its first `<style>` block from `turkmen/index.html` and rebrand them; once the Uzbek hub exists, copy them from `uzbek/index.html`.
- **Look** (decided in UZ-BUILD-2): four level colours, a pattern and a 46-tile wall drawn from Uzbek design (Samarkand tilework, ikat *atlas*), distinct from Daily Turkish's İznik set and Daily Turkmen's carpet colours, each passing AA with white text. The pages are light only, as the sisters' are.
- **Characters** (decided in UZ-BUILD-2): animals of Uzbekistan drawn in the sisters' 64 × 64 style (a stork, a Bukhara deer, a markhor, a snow leopard, a golden eagle, a hoopoe, a saiga, a silkworm are candidates), one to start with, one per level, one per achievement, none shared with Daily Turkmen's nine. Their Uzbek names and lines are listed in the log for the native review.
- **No speech**: no speaker buttons, no slow button, no autoplay, no speech settings, no `listen` exercises (the player skips, without counting, an exercise of a type it has no renderer for).
- **Typing**: the letter bar holds `ö ğ ş ç ʼ`, with a shift key for `Ö Ğ Ş Ç`; the bar types the tutuq belgisi as U+02BC. Inputs use `lang="uz"`, `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`.
- **The spelling setting** (7.1), in Settings: *2027 spelling* (the default) or *1995 spelling*. Every Uzbek text on every page appears in the chosen spelling, including segmented examples, tables, flashcards and the answer shown after a mistake; typed answers are accepted in either. It is stored in `uzb:v1:spelling` (`"2027"` or `"1995"`), outside the progress and its export, like Daily Turkmen's avatar, and isn't synced.
- **The reader** (UZ-BUILD-3): Standard Uzbek has no vowel harmony, so segmented examples colour stem and suffix only: no front and back colours, no harmony legend; the rail says what the two colours mean.
- **The flashcards page** (UZ-BUILD-3): directions `uz-en` and `en-uz` (*Uzbek → English*, *UZ → EN*), no speech. The back shows the forms of 5.8 as present, now, past and converb (verbs) or with the possessive (nouns). The browser's search folds ö, ğ, ş, ç, the 1995 spellings and every apostrophe on both sides (*choy* and *çoy* find each other, *ozbek* finds *özbek*); "A to Z" follows the official order of the 2027 alphabet (7.1) with the page's own key.
- **Get the app**: none. There is no Daily Uzbek app yet, so no banner, card, QR code or `get.html`.
- **Beta notice**: none (section 2).
- **Accounts** (UZ-ACCT): `assets/js/uzbek-account.js`, a fork of `turkmen-account.js` that loads nothing from it, as TM-PROJECT.md 3 describes for Daily Turkmen (same Supabase project, sync, `rev` guard, `activity_days`, `item_stats`, `feedback` with `lang = 'uz'`; keys `uzb:v1:sync`, `uzb:account:seen:<id>`, `uzb:nudge:hide`; no Google or Apple; the course-handoff between the three sites, COMPAT-1's tolerant import and sync). **Delete profile** deletes the account and the online progress of every course, and says so.
- Analytics: the site's gtag snippet, plus at most `uzb_lesson_complete` {lesson, score} and `uzb_cards_session` {reviewed}. Never send typed answers.
- **Accessibility**: as QA-TK-2 left Daily Turkmen (TM-PROJECT.md 3, "Accessibility"), checked again in QA-UZ-2 and QA-UZ-3.

### Morphology engine (`assets/js/uzbek-morph.js`)

To be built in UZ-MORPH: a rule-based model of written standard Uzbek **in the 2027 spelling only** (the 1995 spelling comes from `UZB.spell`), built like the Turkmen engine (TM-PROJECT.md 3) but not loading it. In a page it exposes `window.UZBMorph` (and `UZB.morph` after `uzbek.js`); in Node, `require()` returns the same object. The validator checks every `conjugate` and `morph` exercise and the forms on the flashcards against it (section 8), and `scripts/uzbek/morph-test.mjs` tests it on forms typed by hand.

**What it must know** (scope of UZ-MORPH, A1 and A2; QA-UZ-1 adds B1, QA-UZ-2 adds B2): no harmony; the g/k/q alternation of -ga, -gan, -gaç, -gunça, -gani, -gina (G in its notation), and its forms after ğ (open question 2); k → g and q → ğ before a vowel, with the words that keep their consonant (open question 3, `UZBMorph.LEX`); vowel loss from a list; the six cases, the possessives, the plural, the pronouns written out (*menga, senga, unga, buni, uning*); -dagi, -gi, -niki; -roq; -çi, -li, -siz, -lik; "to be" with its endings, -dir, *emas*, *edi*, *ekan*, the particle -mi written attached and placed as UZ-CURRICULUM.md says; the present-future -a/-y with the endings and -may, including the vowel stems (*öqiyman, işlayman, deyman, yeydi*); -yap (*kelyapman, öqiyapman, işlayapman*); -di; -gan with the endings; -moqçi; -a olmoq; -(i)şi kerak; the imperatives -(i)ng, -(i)ngiz, -ma, -mang; -ay, -aylik, -sin; -sa; -ganda, -(i)b, -gaç, -gunça; and the forms after k and q (*çiqqan, ekkan*).

**Forms by name.** As `TKMMorph.form()`: `UZBMorph.form(slug, base, person)` returns `{ text, seg, variants, segs }`, the usual form first, every form the engine counts as right in `variants`, `null` where the form doesn't exist. Persons *men, sen, u, biz, siz, ular*. Planned slugs, each with `-negative`, `-question` and `-negative-question` where the form has them: `copula-present`, `copula-dir`, `past-copula`, `ekan`, `present-future`, `present-continuous`, `past`, `perfect`, `intention`, `ability`, `ability-past`, `necessity`, `imperative`, `optative`, `imperative-3rd`, `conditional`, `possessive`, `possessive-locative`, `possessive-dative`, `possessive-accusative`, `pronoun-dative` and the other pronoun cases; B1 and B2 slugs come with QA-UZ-1 and QA-UZ-2. UZ-MORPH may rename them before any content uses them, and lists them in `UZBMorph.forms()`.

## 4. IDs

Exactly as turkish/PROJECT.md section 4 and TM-PROJECT.md 4: levels `a1`, `a2`, `b1`, `b2`; units `a1-u05`; lessons `a1-u05-l01`; exercises `a1-u05-l01-e07`; guides `a1-u05-grammar`; interludes `a1-u05-culture`; grammar points `gp-<slug>`, lowercase ASCII, defined only in UZ-CURRICULUM.md; flashcards `fc-0001` … `fc-1600`; batches `A1-1` … `B2-5` and `FC-1` … `FC-8`. **IDs are frozen once a batch is logged as done.** The three courses keep their progress under different storage keys (`trk:`, `tkm:`, `uzb:`), so the same ID in two courses never collides.

## 5. Data schemas

### 5.0 Renames and differences from the Turkmen schemas

Every schema of turkish/PROJECT.md section 5, as TM-PROJECT.md 5.0 renamed it for Turkmen, applies, with these changes. The validator fork (UZ-BUILD-1) makes them; its `--examples` runs on the JSON examples below.

| Turkmen course | Uzbek course |
|---|---|
| field `tk` (in `Gloss`, `examples`, `paradigm` rows, `dialogue` lines, `parallel`, `passage`, `quote`, lesson `vocab`, `context`, flashcards, `ex`) | field `uz` |
| `titleTk` (unit) | `titleUz` |
| types `Tk`, `TkRich` | `Uz`, `UzRich` (checked against section 7.1) |
| `Lang = "tk" \| "en"` | `Lang = "uz" \| "en"`; `optionsLang` and `from` take `"uz"` |
| `Person = "men" \| "sen" \| "ol" \| "biz" \| "siz" \| "olar"` | `Person = "men" \| "sen" \| "u" \| "biz" \| "siz" \| "ular"` |
| table column type `"tk"` | `"uz"`, converted by the spelling setting; plus `"uzfix"`, Uzbek shown exactly as written and never converted (alphabet tables that set the two spellings side by side), and `"cyr"`, Cyrillic Uzbek (b2-u01) |
| culture `format: "en" \| "parallel"` | `"en" \| "parallel" \| "uz"` (B2: Uzbek with a glossary and an English summary, as Daily Turkish's `"tr"`) |
| `LevelId = "a1" \| "a2" \| "b1"` | `"a1" \| "a2" \| "b1" \| "b2"` (keep the type open for later levels) |
| exercise type `listen` | **not allowed**: the validator rejects it. `open` is allowed from B2, as in Daily Turkish |
| flashcard `forms` (`acc, poss3, pl, prs, past, fut, aor, cvb`) | `forms?: { prs?, prog?, past?, cvb?, poss3? }` (5.8) |
| deck `core-1000`, five files `tm-fc-…` | deck `core-1600`, eight files `uz-fc-…` |
| `*…*` marks Turkmen inside English | `*…*` marks **Uzbek** inside English (`<i lang="uz">`), converted by the spelling setting |
| — | `~…~` marks Uzbek **cited as written** (a 1995 spelling, or a 2027 letter shown as a letter): `<i lang="uz" data-fixed>`, never converted, checked against 7.1's citation rule |
| — | `^…^` marks Cyrillic Uzbek inside English (`<i lang="uz-Cyrl">`), never converted; field type `Cyr` (b2-u01 and the converter) |

**Options and plain fields**: as TM-PROJECT.md 5.0 (QA-TK-2). Uzbek options are plain `Uz`; English options are `Rich` without links. A plain field carries no markup, so a 1995 spelling can't be cited there: put the comparison in a `Rich` field or a table with `uzfix` columns.

Room for audio later: no `audio` field exists yet. When recordings are made (UZ-PROMPTS.md, "Later"), a conversation adds an optional `audio` field to the schemas, the `listen` type and the player's speaker buttons together.

### 5.1 Examples

A lesson, to show the renames (the rest of the lesson schema is unchanged; a real lesson has 10–14 exercises):

```json lesson
{
  "id": "a1-u05-l01",
  "unit": "a1-u05",
  "order": 1,
  "title": "At home, at school",
  "goal": "Say where someone is with -da.",
  "points": ["gp-locative"],
  "intro": {
    "text": "Add `-da` to a noun to say where: *uyda* (at home), *maktabda* (at school). It has one form, whatever the word.",
    "see": "gp-locative"
  },
  "vocab": [
    { "uz": "uy", "en": "house, home", "pos": "noun", "card": "fc-0060" },
    { "uz": "maktab", "en": "school", "pos": "noun", "card": "fc-0111" },
    { "uz": "xona", "en": "room", "pos": "noun", "card": "fc-0184" },
    { "uz": "qayerda", "en": "where", "pos": "pron", "card": "fc-0164" }
  ],
  "exercises": [
    {
      "id": "a1-u05-l01-e01",
      "type": "mcq",
      "points": ["gp-locative"],
      "question": "How do you say **at school**?",
      "options": ["maktabda", "maktabga", "maktabdan", "maktabde"],
      "optionsLang": "uz",
      "answer": 0,
      "why": {
        "1": "*Maktabga* means **to school**; you will meet it in unit 8.",
        "2": "*Maktabdan* means **from school**; it comes in unit 8 too.",
        "3": "The locative has one form: always *-da*."
      },
      "explain": "*maktab* + *-da* = *maktabda*."
    },
    {
      "id": "a1-u05-l01-e02",
      "type": "cloze",
      "points": ["gp-locative"],
      "text": "Aziza xona___, Jasur uy___.",
      "en": "Aziza is in the room, Jasur is at home.",
      "blanks": [
        { "accept": ["da"], "reject": [{ "answer": "ga", "why": "*Xonaga* means **to the room**. **In** the room is *xonada*." }] },
        { "options": ["da", "ga", "dan"], "answer": 0 }
      ],
      "explain": "*xona* + *-da*, *uy* + *-da*: the locative never changes."
    },
    {
      "id": "a1-u05-l01-e03",
      "type": "translate",
      "points": ["gp-locative", "gp-copula-endings"],
      "from": "en",
      "prompt": "I am at home.",
      "accept": ["Men uydaman.", "Uydaman."],
      "reject": [{ "answer": "Men uyda.", "why": "With **I**, *uyda* takes the ending of **to be**: *uydaman*." }],
      "explain": "*uy* + *-da* (at home) + *-man* (I am)."
    },
    {
      "id": "a1-u05-l01-e04",
      "type": "translate",
      "points": ["gp-locative"],
      "from": "uz",
      "prompt": "Öqituvçi maktabda.",
      "accept": ["The teacher is at school.", "The teacher is [at|in] the school", "The teacher's at (the) school"]
    },
    {
      "id": "a1-u05-l01-e05",
      "type": "wordbank",
      "from": "en",
      "prompt": "Where is the school?",
      "text": "Maktab qayerda?",
      "answer": ["maktab", "qayerda"],
      "distractors": ["uy", "bor", "xonada"]
    },
    {
      "id": "a1-u05-l01-e06",
      "type": "match",
      "pairs": [["uy", "house, home"], ["maktab", "school"], ["xona", "room"], ["qayerda", "where"]]
    },
    {
      "id": "a1-u05-l01-e07",
      "type": "conjugate",
      "points": ["gp-locative", "gp-copula-endings"],
      "base": "uyda",
      "form": "copula-present",
      "label": "*uyda* + **to be**: I am at home, you are at home…",
      "cells": [
        { "p": "men", "accept": ["uydaman"] },
        { "p": "sen", "accept": ["uydasan"] },
        { "p": "u", "accept": ["uyda", "uydadir"] },
        { "p": "biz", "accept": ["uydamiz"] },
        { "p": "siz", "accept": ["uydasiz"] },
        { "p": "ular", "accept": ["uyda", "uydalar"] }
      ],
      "explain": "The endings of **to be** go straight after *-da*: *-man, -san, -miz, -siz*."
    }
  ]
}
```

A `tip` callout in a grammar guide:

```json block
{ "type": "callout", "kind": "tip", "title": "One word, not two", "text": "The question particle is written onto the word it asks about: *Siz talabamisiz?* (Are you a student?), *Kelasizmi?* (Are you coming?)" }
```

A paragraph citing the 1995 spelling as such (7.1), which the setting leaves alone:

```json block
{ "type": "p", "text": "Until 2027 the letter ~Ö~ was written ~Oʻ~, so many signs still say ~Oʻzbekiston~ for *Özbekiston*." }
```

A table that sets the two spellings side by side, in `uzfix` columns:

```json block
{ "type": "table", "caption": "The four new letters", "head": ["2027", "1995", "Example"], "cols": ["uzfix", "uzfix", "uz"], "rows": [["Ö ö", "Oʻ oʻ", "söz"], ["Ğ ğ", "Gʻ gʻ", "ğişt"], ["Ş ş", "Sh sh", "şahar"], ["Ç ç", "Ch ch", "çoy"]] }
```

### 5.8 Flashcards

```ts
interface FlashcardFile {
  deck: "core-1600";
  range: [number, number];   // [1, 200] for uz-fc-0001-0200.json
  source: En;                // how the list and its ranks were made (7.8)
  cards: Card[];             // one card per rank in the range, sorted by rank
}
interface Card {
  id: string;                // "fc-0042"
  rank: number;
  uz: Uz;                    // lemma: verbs as infinitive (kelmoq), nouns in the nominative singular, particles with a hyphen (-mi)
  pos: Pos;
  sense?: number;            // 1, 2… when the same uz and pos have two meanings (ot: horse, name)
  en: En[];                  // [1–4] glosses, most common first; verbs as "to come"
  ex: { uz: Uz; en: En };    // a natural example sentence, A1–A2 grammar where possible, at most 10 words
  forms?: { prs?: Uz; prog?: Uz; past?: Uz; cvb?: Uz; poss3?: Uz };  // third person singular forms
  note?: Rich;               // irregularities, register, words easily confused
  tags?: string[];
  level?: LevelId;
  unit?: string;             // first unit that teaches it (filled in by content batches)
}
```

Verbs give all four of `forms.prs` (the present-future, *keladi*), `forms.prog` (the present continuous, *kelyapti*), `forms.past` (*keldi*) and `forms.cvb` (-(i)b, *kelib*). Nouns whose stem changes before a vowel give `forms.poss3`, the third-person possessive (*yurak → yuragi*, *qişloq → qişloği*, *öğil → öğli*, *singil → singlisi*, *şahar → şahri*). The validator checks every form against the morphology engine once it exists, with the card's `sense` for a homograph (section 8).

```json flashcards
{
  "deck": "core-1600",
  "range": [1, 200],
  "source": "Example only.",
  "cards": [
    {
      "id": "fc-0015",
      "rank": 15,
      "uz": "kelmoq",
      "pos": "verb",
      "en": ["to come"],
      "ex": { "uz": "Qaçon kelasiz?", "en": "When are you coming?" },
      "forms": { "prs": "keladi", "prog": "kelyapti", "past": "keldi", "cvb": "kelib" },
      "note": "*Keling!* means **come in** or, with another verb, **let's**: *Keling, boraylik* (Come on, let's go).",
      "level": "a1"
    }
  ]
}
```

Card notes never mention Turkish or Turkmen (section 1). They may point out two Uzbek words easily confused: *qöl* (hand) and *köl* (lake), *boş* (head) and *böş* (empty).

### 5.9 User progress

As turkish/PROJECT.md 5.9 and TM-PROJECT.md 5.9, under the keys `uzb:v1:course`, `uzb:v1:cards` and `uzb:v1:settings`, with the card directions `uz-en` and `en-uz`. Settings drop everything about speech (`tts`, `ttsRate`). The export file's `app` field is `"daily-uzbek"`; import refuses a Daily Turkish or a Daily Turkmen file with a clear message, and both sisters refuse a Daily Uzbek file (a one-line change in each, UZ-BUILD-1). The spelling setting lives in `uzb:v1:spelling`, outside the progress, and is not exported.

```json progress
{
  "app": "daily-uzbek",
  "schema": 1,
  "exported": "2027-01-13T21:40:00.000Z",
  "course": {
    "schema": 1,
    "updated": "2027-01-13T21:35:12.000Z",
    "lessons": { "a1-u01-l01": { "first": "2027-01-12", "last": "2027-01-13T21:30:00.000Z", "runs": 2, "best": 0.9, "xp": 23 } },
    "units": { "a1-u01": { "guide": "2027-01-12T20:00:00.000Z" } },
    "mistakes": { "a1-u01-l01-e04": { "n": 1, "ok": 1, "last": "2027-01-13T21:28:00.000Z" } },
    "xp": { "total": 23, "days": { "2027-01-12": 13, "2027-01-13": 10 } },
    "streak": { "current": 2, "best": 2, "last": "2027-01-13" }
  },
  "cards": {
    "schema": 1,
    "updated": "2027-01-13T21:35:12.000Z",
    "cards": {
      "fc-0001:uz-en": { "s": "review", "due": 1799971200000, "ivl": 1, "ease": 2.5, "step": 0, "reps": 3, "lapses": 0, "last": 1799876000000 },
      "fc-0002:uz-en": { "s": "learning", "due": 1799876600000, "ivl": 0, "ease": 2.5, "step": 1, "reps": 1, "lapses": 0, "last": 1799876000000 }
    },
    "days": { "2027-01-13": { "new": 2, "reviews": 4, "again": 1, "lapses": 1, "mature": 0, "matureLapses": 0 } }
  },
  "settings": {
    "schema": 1,
    "dailyGoal": 20,
    "newPerDay": 15,
    "reviewsPerDay": 200,
    "directions": ["uz-en", "en-uz"],
    "dayStartHour": 4,
    "keyboardBar": true,
    "unlockAll": false,
    "onlyTaughtWords": false
  }
}
```

**Compatibility (COMPAT-1)**: the rules of turkish/PROJECT.md 5.9 apply as they are, from the first version: tolerant readers, additive changes only, Combine or Replace on import, a fixture in `scripts/uzbek/fixtures/` for every released format.

## 6. Runtime behaviour

As turkish/PROJECT.md section 6 and TM-PROJECT.md 6 (path and unlocking, Daily Turkmen's shorter lessons of 10 exercises with one retry, XP and streak, answer checking, flashcard scheduling), with these differences:

- **6.4 Answer checking.** Normalization applies NFC, plain `toLowerCase()` (Uzbek has no dotted and dotless i pair; a stray U+0307 is removed), and then the **spelling fold** of 7.1 on both sides, in every mode, before anything is compared: every apostrophe a learner may type (`ʻ ʼ ' ` ‘ ’ ´ ′ ʹ ʽ ‛ ＇`) becomes one form; an apostrophe right after o or g makes the 1995 letter, which becomes ö or ğ (*oʻ, o', o`* → ö); *sh* → ş and *ch* → ç; *sʼh* (the 1995 Isʼhoq) and *sh* fold together in the key (no two real words are known to differ only there); look-alike letters fold to the 2027 ones (Romanian ș U+0219 → ş, ǧ → ğ, ŏ → ö, a decomposed ö → ö). So an answer typed in the 1995 spelling, or in the 2027 spelling with any apostrophe, is **correct**, not "almost". Then, as Daily Turkmen's checker: an answer right but for a missing or extra tutuq belgisi (*mano* for *maʼno*) is "almost" with the note `tutuq belgisi`, in both modes; in lenient mode only (`translate` by default), an answer right except for missing marks (o for ö, g for ğ, s for ş, c for ç) is "almost" with the note `Uzbek letters`; the particle -mi typed apart (*talaba misiz*) is "almost" with the note `particle`, in both modes. **No other letters fold**: k is never q and h is never x (other letters, other words), and letters outside both alphabets (ı, ä, ü, w…) make an answer wrong. In a `conjugate` cell the cell's own pronoun typed in front is checked as the form alone (QA-TK-1). English answers as TM-PROJECT.md 6.4 (contractions, each *'d* read as **had** and **would**), with the Uzbek letters of a name spelled as English spells them, on both sides (*Şahlo* and Shahlo, *Uluğbek*, Ulug'bek and Ulugbek are one answer; UZ-BUILD-1). `scripts/uzbek/test.mjs` tests every case above (UZ-BUILD-1).
- **6.5 Speech and typing.** No speech (section 2). Typing as in section 3.
- **6.6 Flashcards.** Identical, with directions `uz-en` and `en-uz`; nothing is read aloud.
- **6.7 `uzbek.js`** exposes `window.UZB` with the members of Daily Turkmen's `TKM`, renamed for Uzbek (`uzRich` for `tkRich`; Uzbek needs no special lower- and uppercasing, so `uzLower` and `uzUpper` are plain; the CSS classes `uzb-nw`, `uzb-seg`, `uzb-soon`; an achievement's Uzbek name in `uz`), plus: `UZB.spell(text, "2027" | "1995")`, the mechanical conversion of 7.1 both ways (2027 text to 1995 for display, 1995 text to 2027 for content and corrections); `UZB.spelling()` and `UZB.setSpelling(v)` for the setting; `UZB.show(text)`, an Uzbek plain field (an option, a card's word, the answer shown after a mistake) as the setting shows it; `UZB.fold(text)`, the checker's spelling fold, also the key of the flashcards' search; `UZB.bare(text)`, ö, ğ, ş and ç without their marks (the checker's "almost", and *ozbek* finding *özbek* in the search); `UZB.joinParticle`; and from UZ-CONVERT `UZB.cyr`, the Cyrillic converter. `rich`, `uzRich`, `seg` and `plain` show Uzbek in the chosen spelling, or in `opts.spelling`. It loads nothing before it: the strings helper of the sisters' `course-i18n.js` is forked into it, English only (UZ-BUILD-1). Page links are relative; `window.UZB_STATIC_GUIDES = true` and `window.UZB_BASE = "../"` work as Daily Turkmen's `TKM_` ones do.

## 7. Content style rules

### 7.1 The spelling: the 2027 alphabet

**The law, as checked by UZ-PLAN on 18 December 2026.** Law No. ZRU-1184 (`OʻRQ-1184` in Uzbek), "On amendments to the Law on the introduction of the Uzbek alphabet based on the Latin script", adopted by the Legislative Chamber on 7 July 2026, approved by the Senate on 10 September 2026, signed by the President on 21 October 2026, enters into force six months after publication, on **22 April 2027** (its official text on lex.uz, document 8549958). Its alphabet has **28 letters and one apostrophe (tutuq belgisi)**, in this order: A B D E F G Ğ H I J K L M N O Ö P Q R S Ş Ç T U V X Y Z, then ʼ. Against the 1995 alphabet (26 letters, the three combinations sh, ch, ng and the apostrophe) it replaces Oʻ by Ö, Gʻ by Ğ, Sh by Ş and Ch by Ç, and drops ng as a letter of its own (it is written n + g as before: *tong, keng, ming*). Documents, money and securities in the old letters stay valid, and existing signs may stay until they wear out. No delay or change was found: the Cabinet of Ministers' implementing programme was published as a draft for public discussion (21 November to 6 December 2026) with the same date, and news through mid-December 2026 reports none. Sources: the law on lex.uz; the official summary on gov.uz (the Nurota district's page *Yangilangan alifbo*), which gives the four letters, ng and the sʼh rule below; Gazeta.uz, Kun.uz, Daryo.uz, UzDaily and The Times of Central Asia for the dates and the draft programme. **Still to come**: the new *Özbek tilining imlo qoidalari* (spelling rules), planned for public discussion in December 2026 and for the Cabinet in January 2027; punctuation rules by February 2027; a two-volume new spelling dictionary in 2027–2028. Until they are published, the **1995 spelling rules** (Cabinet resolution 339 of 24 August 1995) govern everything but the letters, and UZ-CONVERT (or the first conversation after they appear) checks this section against the new rules and logs any change.

**Content is written in the 2027 alphabet.** Every Uzbek string in the data (lessons, guides, interludes, cards, accept lists, the word list, the pages' Uzbek lines) uses:

- the 28 letters, as precomposed NFC characters: **Ö ö** U+00D6/U+00F6, **Ğ ğ** U+011E/U+011F, **Ş ş** U+015E/U+015F, **Ç ç** U+00C7/U+00E7 (never the Romanian ș U+0219, ǧ, ŏ, or a letter followed by a combining mark);
- the **tutuq belgisi ʼ, U+02BC** (modifier letter apostrophe), and no other apostrophe: not ', ’, ‘, `, nor ʻ (U+02BB), which belonged to oʻ and gʻ. It stays where the 1995 spelling had it, in Arabic loans: *maʼno, sanʼat, taʼlim, eʼlon, şeʼr, maʼlum, jurʼat, Qurʼon*;
- no c, w or ng-as-a-letter (c and w only in foreign names written in their own spelling, and only in English text);
- **sh means s + h**: the 1995 *sʼh* (s and h said apart) is written *sh*, because ş is now its own letter: *Isʼhoq* → *Ishoq*, *asʼhob* → *ashob* (gov.uz: the tutuq "is no longer necessary"). A third-party converter (uztext) keeps *Isʼhoq* until the new rules confirm it; this course follows the official page and lists the point for review (UZ-CURRICULUM.md, open question 17);
- otherwise the 1995 rules: *ye* at the start of a word and after a vowel (*yer, poyezd*), *ts* after a vowel and *s* elsewhere for Cyrillic ц (*litsey, sirk*), ь dropped (*medal*), *sentabr, oktabr* without y, Russian loans as the explanatory dictionary writes them; capitals as in 7.1's last list.

**Showing the 1995 spelling.** Pages offer a setting (section 3) that converts every Uzbek text they show, mechanically, with `UZB.spell(text, "1995")`:

| 2027 | 1995 |
|---|---|
| ö, Ö | oʻ, Oʻ (with ʻ U+02BB) |
| ğ, Ğ | gʻ, Gʻ |
| ş, Ş | sh, and Sh, or SH when the next letter is a capital (at the end of a word, the previous one): *Şahar → Shahar*, *ŞAHAR → SHAHAR* |
| ç, Ç | ch, Ch, CH by the same rule |
| s + h | sʼh (*Ishoq → Isʼhoq*) |
| ʼ | ʼ (unchanged) |

The reverse, `UZB.spell(text, "2027")`, turns 1995 text into the course spelling (a reviewer's correction, pasted text): any apostrophe-like character right after o, O, g or G becomes the letter (ö, Ö, ğ, Ğ), any other between two letters becomes ʼ, then sh → ş and ch → ç with their capitals, then sʼh → sh. Converted: lessons, exercises and their options, accept lists shown as answers, guides (`*…*` spans, `uz` fields, `uz` columns, segmented examples, paradigms), interludes, flashcards, the pages' Uzbek lines. **Not converted**: `~…~` citations, `uzfix` columns, Cyrillic (`lang="uz-Cyrl"`, `^…^`, `cyr` columns), English text, and code or URLs. A round trip 2027 → 1995 → 2027 must give back every Uzbek string of the content unchanged; QA-UZ-1 checks it.

**The checker accepts either spelling and every apostrophe** a learner may type (ʻ ʼ ' ` ‘ ’ and the other look-alikes), folding them to one form as 6.4 says: `Oʻzbekiston`, `O'zbekiston`, ``O`zbekiston`` and *Özbekiston* are all correct.

**Citing a spelling as such.** Guides need to show a 1995 spelling, or a 2027 letter as a letter, without the setting converting it (*Ö* is written *Oʻ* would read "Oʻ is written Oʻ" in 1995 mode). Rich text marks such a citation with tildes: `~Oʻ~`, `~Oʻzbekiston~`, `~Ö~`. A citation renders as `<i lang="uz" data-fixed>`, the setting leaves it alone, and the validator checks only that it is consistent with one of the two spellings (a 1995 citation uses ʻ U+02BB after o and g and ʼ U+02BC elsewhere; a 2027 citation, the 28 letters and ʼ); wrong letters or apostrophes elsewhere in Uzbek text are errors. Tables use `uzfix` columns for the same purpose (5.1). Use citations sparingly: a1-u01, the alphabets interlude, b2-u01 and the converter page; everywhere else write the 2027 spelling and let the setting do the rest.

**What the conversion can't do.**

- **Capital Ş and Ç in all-capital text** need the neighbouring letters to choose Sh or SH; a single capital letter on its own (*Ş*) becomes *Sh*.
- **The tutuq after o or g.** Converting 1995 text, an apostrophe right after o or g is taken as part of oʻ or gʻ; no standard word has a tutuq there (Cyrillic *ўъ* is written *oʻ*: *мўъжиза → moʻjiza*), but a typo can't be told apart.
- **sʼh written without its tutuq.** 1995 text that wrote *Ishoq* or *ashob* without the tutuq converts to *Işoq*; the checker's fold hides this, but converted content must be checked by eye.
- **Quotes and feet.** An apostrophe used as a quote mark (*'Salom'*) or after a digit stays as it is in conversion; the checker removes quote marks before comparing.
- **Cyrillic** is not mechanical to Latin and back: е is e or ye, ц is ts or s, ь and ъ depend on the word, and Latin to Cyrillic needs a word list (UZ-CONVERT).
- **Rules beyond the letters.** The conversion changes letters only. Where the new spelling rules change a word's spelling, it can't know: the *moʻjiza* group (Cyrillic *мўъжиза, мўътабар, мўътадил, мўъжаз*, written `moʻjiza` in 1995 without the tutuq) converts mechanically to *möjiza*, which the new rules may write otherwise; *ng* stays n + g, but alphabetical order changes (ng was a letter after ch; now *yangi* sorts under n). Each such point waits for the new rules (open question 17).
- **Foreign names and words** written in their own spelling (*Facebook*, *Chrome*) must not be converted; content keeps them out of Uzbek text or writes the Uzbek form.

**Official rules that change spellings beyond the four letters**, as far as UZ-PLAN could find: **sʼh → sh** (gov.uz); **ng** is no longer a letter, with no change in spelling. Nothing else was found; the new spelling rules may add more, and the first conversation after they are published applies and logs them.

**Other orthography.**

- **No apostrophe before suffixes**, on any word: *Toşkentda*, *Azizaning*, *Özbekistonga*, *Navruzda*. A hyphen after digits: *2027-yil* (the year 2027, ordinal), *22-aprel*, *5-sinf*, *2027-yilda*.
- **Written attached**: the question particle -mi (*talabamisiz?*, *kelasizmi?*), -dir, -gina, -dagi, -niki, -çi as a suffix (*işçi*). **With a hyphen** (as the 1995 rules write them, open question 16): the particles -çi (*Siz-çi?*), -ku (*Bilasiz-ku*), -da (*Ayting-da*), -u/-yu (*keça-yu kunduz*). **Written apart**: *ham*, *bilan*, *uçun*, *kabi*, *haqida*, *emas*, *bor*, *yöq*, *edi*, *ekan*, *emiş* (open question 7), *kerak*, the helper verbs (*öqib çiqdi*, *kela olaman*). **Hyphenated**: reduplications (*sekin-sekin*, *kula-kula*, *qip-qizil*), pairs (*ota-ona*, *oziq-ovqat*).
- **Capitals**: day and month names in lowercase (*duşanba*, *oktabr*), also in full dates (*2027-yil 22-aprel*); *özbek*, *özbek tili* and the other nationality words in lowercase; country and place names capitalized (*Özbekiston*, *Toşkent*).
- Sentences start with a capital letter and end with punctuation. Dialogue quotes in Uzbek text use “ ”, as in the sister courses.
- Text is NFC.

### 7.2 Sounds the writing doesn't show

Guides and hints help the learner with what spelling hides, since there is no audio:

- **o** is a rounded vowel close to English *law* or British *hot*, **a** is between *cat* and *father*; **ö** like the vowel of *go* without the glide; **i** is often short and light.
- **q** is a k said far back in the throat; **x** like the *ch* of Scottish *loch*; **h** as in *hat*; **ğ** a soft gargled sound, like a French or German r; **j** as in *jam*, and as in *measure* in some loans (*jurnal*); **ng** as in *sing*; **v** between English v and w, and like w after a vowel.
- **The tutuq belgisi**: a short catch in the voice, or a longer vowel before it (*maʼno*, *sanʼat*).
- **Stress** on the last syllable as a rule, with the endings that don't take it (UZ-CURRICULUM.md, "Notes for writers").

When a guide gives a pronunciation, it uses plain English comparisons, never IPA alone.

### 7.3 Accepted answers

As turkish/PROJECT.md 7.3 and TM-PROJECT.md 7.3, with these Uzbek rules:

- **Pronouns.** Almost every Uzbek form carries a personal ending, so accept the sentence with and without the pronoun. Where the third person has no ending (*U talaba*, *U kelgan*, *U kelmoqçi*), keep the subject in `accept[0]` unless it is clear.
- **"To be" in the first and second persons needs its ending**: *Men talaba* is wrong for **I am a student**; reject it with a why (5.1, e03).
- **you**: *sen* and *siz* forms (and *sizlar* for several people) unless the prompt says "(singular)", "(plural)" or "(polite)".
- **The third person plural**: accept *-di*, *-dilar* and *-işadi* forms for **they** wherever they fit (open question 4), and the singular verb after *ular*. The polite plural for a respected person (*Dadam keldilar*) is accepted beside the singular.
- **-a and -yap.** For an English present continuous that means **now**, accept -yap; for a habit or the future, -a; where English could mean either (*I'm going tomorrow*), accept both. From b1-u08, the helper verbs of the progressive (*öqib ötiribdi*) are accepted beside -yap where they fit.
- **-gan and -di.** From a2-u04, accept both where English doesn't decide (**I have been to Samarkand** is -gan; **I went to Samarkand yesterday** is -di).
- **-di and -(i)bdi.** From b1-u03, a prompt that says the speaker didn't see the event rejects plain -di with a why.
- **Spellings**: the checker accepts the 1995 spelling and every apostrophe (6.4), so accept lists are written in the 2027 spelling only and never list 1995 variants.
- **The question particle** written apart is never accepted; the checker makes it "almost" (6.4).
- **Check every list against its variants** (QA-TK-1): the subject pronoun dropped or added; the genitive pronoun dropped or added before a possessed noun (*Mening ismim* / *Ismim*); *sen* and *siz* with their possessives; the time word before or after the subject. **Wordbanks** list in `accept` the sentence without a pronoun the verb or the possessive already carries.
- **English answers**: a bare Uzbek noun can take **a** or **the** (*Men kitob öqiyapman*: a book, the book; a definite object in -ni takes **the**); -a takes the simple present and **will**; -yap the continuous unless a word decides. Write *'d* out (TM-PROJECT.md 7.3).
- **Place names in English answers**: where the English spelling differs from the Uzbek one, accept both (*Tashkent* and *Toşkent*, *Samarkand* and *Samarqand*, *Bukhara* and *Buxoro*, *Khiva* and *Xiva*, *Fergana* and *Farğona*).
- Everything else as in the sisters.

### 7.4 Tone and English

As turkish/PROJECT.md 7.4: friendly, precise, short, Canadian spelling (with *-ize* and *practice*), the same length limits. Name grammar in plain English first and give the Uzbek term once in brackets where it is well established (case (*kelişik*), possessive (*egalik*); leave it out rather than guess). Never compare with Turkish or Turkmen (section 1). A `compare` callout may compare with English, and only when it really helps.

### 7.5 Lessons and exercises

As TM-PROJECT.md 7.5 (no `listen`; every lesson has at least four exercise types and translation in both directions; 10–14 exercises written, 10 played), with B2 as Daily Turkish's (a `reading` in every lesson, at least one `open` per unit), and:

- **People in sentences**: a varied cast of Uzbek first names (Aziza, Dilnoza, Gulnora, Madina, Nilufar, Şahlo, Malika, Zarina, Feruza, Kamola; Jasur, Bobur, Sardor, Otabek, Rustam, Akmal, Sanjar, Javohir, Doniyor, Uluğbek), sometimes foreign visitors. No heads of state or government, past or present, and no real living people.
- **Places**: Uzbek towns and places (Toşkent, Samarqand, Buxoro, Xiva, Farğona, Namangan, Andijon, Qarşi, Nukus, Termiz, Urganç, Şahrisabz, Marğilon, Qöqon; the Çirçiq and the Zarafşon, the Amudaryo and the Sirdaryo, the Qizilqum, the Çimyon mountains). Prices in *söm*.
- **Politics**: none. No current or former leaders, no state ideology, no praise or criticism of the government, no national-security topics. Historical figures before the 20th century (Amir Temur, Ulugh Beg, Babur) appear in interludes with attributed views. State holidays and symbols appear only as cultural facts. Religion only as neutral cultural fact.
- **Communities**: Karakalpaks, Tajiks, Russians, Koreans and the other peoples of Uzbekistan are described factually; Karakalpak is a language of its own (b1-u08). No stereotypes about regions, ethnic groups or genders.
- Learners never see internal IDs, as in the sisters.

### 7.6 Grammar guides

As TM-PROJECT.md 7.6 (one section per grammar point in UZ-CURRICULUM.md order, at least four examples with `seg`, pitfalls, a full `paradigm` for each new verb form, a summary), with the lengths of turkish/PROJECT.md 7.6: about 900–2,000 words at A1–A2, 1,200–2,500 at B1, 1,500–3,000 at B2. Paradigms use the persons *men, sen, u, biz, siz, ular*. Guides explain Uzbek on its own terms, for a learner who knows no other Turkic language, from the sound and the meaning to the rule, with pitfalls English speakers actually meet. A 1995 spelling appears only as a citation (7.1).

### 7.7 Interludes, history and copyright

As TM-PROJECT.md 7.7 and turkish/PROJECT.md 7.7 (lengths per level: 350–600 English words at A1–A2 plus the Uzbek mini-read; at B1, 300–500 words in each language; at B2, 300–800 Uzbek words with a glossary and a two- or three-sentence English summary; factual and neutral; at least two reliable sources with URLs for history; legends labelled as legends), with these rules:

- **Copyright.** Quote only traditional texts (folk tales, proverbs, epics such as *Alpomish*) and works first published before 1931 by authors who died before 1956: Alisher Navoiy, Bobur, Maşrab, Nodira, Uvaysiy, Ogahiy, Muqimiy, Furqat, Avaz Ötar, Abdulla Avloniy, Hamza, Behbudiy, Fitrat's and Cholpon's works of the 1920s, Abdulla Qodiriy's *Ötkan kunlar* (1925–26) and *Mehrobdan çayon* (1929). Later works of these authors (Cholpon's *Keça va kunduz*, 1936) and every Soviet and modern author (Oybek, Ğafur Ğulom, Abdulla Qahhor, Erkin Vohidov, Abdulla Oripov) are described and summarized, never quoted. Translations are our own. Every `quote` block carries `source` and `pd: true`.
- **Sources**: UNESCO, encyclopedias (Britannica, Encyclopaedia Iranica), museums and academic works; official Uzbek sources for dates and names only, never for claims of record or praise. Where accounts differ (Amir Temur, the 1991 referendum's figures, the Aral Sea's causes), say so and attribute. The repression of the Jadids and the deaths of Qodiriy and Cholpon in 1938 are stated as facts with sources.
- **Dead links** come out whenever seen (section 2, "Standing rules").
- No images except Grégoire's own photos in `/assets/img/`.

### 7.8 Flashcards

As TM-PROJECT.md 7.8 and turkish/PROJECT.md 7.8 (one card per lemma, examples of at most 10 words in A1–A2 grammar where possible, up to four glosses, notes for irregularities and words easily confused), except for the source of the order and the size of the deck.

**The word list.** `scripts/uzbek/uz-wordlist.tsv` holds the 1,600 lemmas in deck order: UTF-8, LF line endings, a header row and one tab-separated row per rank, in the six columns of `tm-wordlist.tsv`, the last renamed: `rank`, `lemma`, `pos`, `sense` (empty or 1, 2), `gloss` (short, for reviewers), and `src`, the lemma's rank in the corpus count described below once names and dropped words were removed, or `+` for a word placed by hand (above the corpus's 2,600th lemma, or not counted at all, like the particle -mi, written attached). The card of rank 42 is `fc-0042` and takes its `uz`, `pos` and `sense` from row 42; the validator checks every card against its row. FC-2 to FC-8 write ranks 201–1600 in this order. A wrong row (lemma, spelling, part of speech, a word that shouldn't be in the deck) is fixed with its card and logged; IDs never change.

**Source and method (UZ-PLAN).** No Uzbek word-frequency list with a usable licence was reachable as a file from the session (Hugging Face, the Wikimedia dumps and the Leipzig corpora were outside its network allowlist; the one GitHub list of Uzbek word forms found, kaharjan/uzb-frequent-words, is GPL-3.0, Cyrillic, unlemmatized and skewed to classical and religious books, so it wasn't used). The order is computed from the **Uzbek sentence collection of Mozilla Common Voice** (`server/data/uz/sentence-collector.txt` in github.com/common-voice/common-voice, fetched 18 December 2026: 148,390 sentences, 976,740 words; **CC0 1.0, public domain**, as that repository's README states): news headlines, literature, proverbs and everyday sentences in the 1995 Latin spelling. Steps, in a throwaway script: every apostrophe variant and the 1995 letters converted to the 2027 spelling (7.1), words counted (121,438 forms), then each form lemmatized against the **Uzbek lemma and part-of-speech lexicon** of M. Sharipov, O. Sobirov and A. Matsalayev (github.com/ddasturbek/uzbek-lemma-pos-lexicon, 62,381 lemmas, **CC BY 4.0**) plus a short list of common verbs it lacks, by stripping the noun and verb endings of UZ-CURRICULUM.md (with k → g, q → ğ and vowel loss undone) and splitting a form with several possible lemmas between them in proportion to their frequency, iterated; passive forms were counted with their active verb, and pronoun case forms with their pronoun. About 6.5% of words stayed unanalysed, mostly names. Then, by hand: names, corpus artefacts (one long collection of quotations about genius, news of 2021–22) and religious and political vocabulary were dropped or moved down; everyday words the corpus under-represents (food, family, colours, days, months, seasons, transport, the home, the body, greetings) were moved up or added; essential A1 words were placed in the first 200. **Ranks are an editorial estimate, not an exact corpus count**, and every `source` says so. LICENSE.txt credits the corpus and the lexicon (UZ-PLAN). Glosses, examples and notes are our own. If a larger corpus becomes reachable, a conversation may re-rank the list; card IDs stay.

**Part of speech decisions**: *bor* and *yöq* are adj (as in the sister decks), *yöq* also carrying "no"; *emas*, *edi*, *ekan*, *emiş*, *deb*, *deya*, *ana*, *mana* and the particles (*-mi, -çi, -ku, -da, -gina, -u*, with a hyphen) are particles; *kerak*, *mumkin*, *şart*, *lozim* are adj; *har, baʼzi, ayrim, biror, birorta* are det; *qayer* is pron and glossed "where (with a case ending)"; *rahmat, salom, xayr, iltimos, mayli, xöp, marhamat* are interj; phrase cards for fixed formulas (*assalomu alaykum, keçirasiz, xuş kelibsiz, şuning uçun, bölmaydi*) and for compound verbs that are one meaning (*sotib olmoq, turmuşga çiqmoq*; *tuğilgan kun*); noun + *qilmoq* or *etmoq* goes to the noun card when the noun stands alone (*yordam, davom, qabul, taklif*). Homographs: *ot* (1 horse, 2 name), *yoqmoq* (1 to please, 2 to light), *tuş* (1 noon, 2 dream); *yuz* is two cards by part of speech (num, noun); *yoş* likewise (adj young, noun age).

**Forms**: verbs give `prs`, `prog`, `past` and `cvb`; nouns whose stem changes before a vowel give `poss3` (5.8). **`unit` and `level`**, and the vocab links (`card`), follow turkish/PROJECT.md 7.8 unchanged: content batches set `unit` on the cards their lessons teach first and `card` on their vocab entries. FC-1 has a rough `level` on every card and no `unit` yet.

## 8. Validation

```
node scripts/uzbek/validate.mjs                    # validate everything; exit 1 on errors
node scripts/uzbek/validate.mjs --batch A1-1       # also report what batch A1-1 still lacks
node scripts/uzbek/validate.mjs --index            # validate, then rewrite assets/data/uzbek/index.json
node scripts/uzbek/validate.mjs --examples         # validate the JSON examples in this file
node scripts/uzbek/validate.mjs --vocab            # list the words taught so far, unit by unit
node scripts/uzbek/validate.mjs --progress f.json  # validate an exported progress file
   add --strict to turn warnings into errors, --quiet to hide warnings
node scripts/uzbek/test.mjs                        # test uzbek.js
node scripts/uzbek/morph-test.mjs                  # test uzbek-morph.js on known-correct forms
```

To be built in UZ-BUILD-1, forked from the Turkmen validator. Same errors and warnings as TM-PROJECT.md 8, with the Uzbek rules of 7.1 in place of the Turkmen ones:

- **Errors**: in Uzbek text, a letter outside the 2027 alphabet (c, w, ä, ü, ı, ý, ň, ž, ŏ, ǧ, ș…) or a decomposed letter; a 1995 spelling (oʻ, gʻ written with any apostrophe, ch) or any apostrophe other than ʼ (U+02BC), outside the citation markup `~…~` and `uzfix` columns; a citation that fits neither spelling; `listen` exercises, and `open` exercises before B2; a malformed `scripts/uzbek/uz-wordlist.tsv` or a card that differs from its row; anything the sisters' validators call an error.
- **Warnings**: *sh* in Uzbek text (s + h is rare: *Ishoq*), unless the word is on the validator's short list; a tutuq belgisi not between two letters; the particle -mi written apart (*talaba misiz*); the word "Turkish" or "Turkmen" in lesson, guide, interlude or card text (a brief factual remark in a guide or interlude is allowed, section 1); a first- or second-person "to be" sentence with no ending in an `accept[0]` (*Men talaba*); a vocab `card` link to a card with no `unit` or a later one; markup in a plain-text field, *'d* in an English accept entry, a link in an English option; the sizes and mixes of 7.5. **No harmony checks.** A unit's `titleUz` may hold a Cyrillic word (b2-u01's tagline), checked as Cyrillic Uzbek (UZ-BUILD-1).
- **Wrong options are exempt** (as in Daily Turkmen's A1-1): spelling drills show misspellings and 1995 spellings on purpose, so the wrong options of an `mcq` or a cloze blank and the distractors of a `wordbank` are checked only for letters outside both alphabets; the right option, the tiles of the answer and everything else get every check.
- **The morphology engine** (UZ-MORPH; "engine not loaded" until then): as TM-PROJECT.md 8, for `conjugate` cells, `morph` tiles and the flashcards' `forms`, as warnings while the engine meets new content; QA-UZ-2 turns them into errors if no batch since QA-UZ-1 produced one.

`--examples` validates the `json lesson`, `json block`, `json flashcards` and `json progress` examples of this file.

## 9. Workflow for a conversation

1. Read this file in full, the UZ-CURRICULUM.md sections for your batch, the sections of TM-PROJECT.md and turkish/PROJECT.md this file points to, and the progress log below. Once the validator exists, run `node scripts/uzbek/validate.mjs --vocab` to see which words have been taught.
2. Check that the repo is reachable: it lives on Grégoire's Mac at `/Users/gregoire/Documents/GitHub/gregoire-maillard.github.io`, checked out on `main`. If the Mac can't be reached, tell him before writing anything. If the checkout is on another branch or has changes you didn't make, tell him before writing anything. Work in the repo directly when a shell on the Mac is available; otherwise write the files elsewhere, copy them in, and compare checksums after copying. Don't create a branch, commit or push.
3. For each unit, write the grammar guide first, then the lessons, then the interlude, then the unit file. Content batches never edit pages or code; build conversations never rewrite content except to fix bugs they find (logged).
4. Run `node scripts/uzbek/validate.mjs --batch <id>` until there are no errors, and fix the warnings or note why they stay. Build conversations also run `test.mjs`, and `morph-test.mjs` after any change to the engine. Give each `conjugate` exercise a `form` slug the engine knows (`UZBMorph.forms()`); if no slug fits, add the paradigm to the engine with tests, or name the gap in the log. When the engine disagrees with an exercise or a card, find out which is right: fix the content, or the engine's rules or word lists (`UZBMorph.LEX`) with a test, and log it.
5. Run `node scripts/uzbek/validate.mjs --index`.
6. Re-read every file you wrote from disk.
7. List, in the log row, every Uzbek form or word you were not sure of and how you decided, so the native review knows where to look first.
8. Add one row to the progress log: date, conversation, what was written, checks, and open issues for later conversations.
9. If the spec had to change, update the relevant section of this file and the validator together, run `--examples`, and say so in the log.

**Native review.** Uzbek is written here with AI assistance and checked against dictionaries, grammars and real text where they can be reached; that is not enough to call it finished. After A1, after B1 (A2 and B1 together) and after B2, a UZ-REVIEW conversation exports the level's Uzbek (lesson sentences and their accept lists, reject entries, guide examples and paradigms, interlude texts, taglines, the characters' names and lines, the cards of that level) into a sheet for a native speaker, `uzbek/review/<level>-review.xlsx` from `node scripts/uzbek/review-export.mjs <level>` (a fork of Daily Turkmen's): one row per distinct string, with the 1995 spelling beside the 2027 one, the English, the reviewer's columns **OK?**, **Correction** and **Comment**, and its locations; the uncertain forms of the progress log and the open questions of UZ-CURRICULUM.md come first. A second UZ-REVIEW conversation applies the corrections (a correction written in the 1995 spelling goes in through `UZB.spell(…, "2027")`). The log records who reviewed what (initials only).

Definition of done for a content batch: as in Turkish and Turkmen (every unit complete, `--batch` reports it complete, zero errors, `index.json` regenerated, files re-read, log updated), plus the list of uncertain forms in the log row and, once the pages exist, the hub and one lesson per unit checked in Chromium at 360 px in both spellings. Nothing is committed or pushed: Grégoire reviews the changes and pushes them to `main`, and from UZ-PUBLISH on pushing publishes them at dailyuzbek.app (and gregoiremaillard.com/uzbek/).

## 10. Progress log

One row per conversation, newest at the bottom.

| Date | Conversation | What was written | Checks | Open issues |
|---|---|---|---|---|
| 2026-12-18 | UZ-PLAN | **The plan, asked by Grégoire** (prompt 1 of the Daily Uzbek prompt plan): a third sister of Daily Turkish and Daily Turkmen, A1 to B2, forked from Daily Turkmen, in the 2027 alphabet. **The law checked first** (the plan's stop condition): ZRU-1184 of 21 October 2026, in force 22 April 2027, 28 letters and ʼ in the order of 7.1, Oʻ Gʻ Sh Ch → Ö Ğ Ş Ç, ng no longer a letter, sʼh written sh (gov.uz); the implementing programme's draft (21 Nov – 6 Dec 2026) keeps the date; no delay or change found. The new spelling rules aren't published yet (planned for discussion in December 2026, the Cabinet in January 2027). New `uzbek/UZ-PROJECT.md` (this file: goals, fixed decisions, standing rules, files, the schema renames of 5.0 with the `~…~` citation markup, `uzfix` and `cyr` columns and `^…^` for Cyrillic, the checker's spelling fold, the 2027 spelling and its conversion in 7.1, accept rules, copyright, the word list's method, validation and workflow), `uzbek/UZ-CURRICULUM.md` (46 units, 211 grammar points, 18 content batches, the coverage table on *kelmoq* and *talaba*, notes for writers, the batches, the recommended order and 19 open questions), `uzbek/UZ-PROMPTS.md` (the plan's prompts), `scripts/uzbek/uz-wordlist.tsv` (1,600 ranked lemmas, 7.8) and FC-1, `assets/data/uzbek/flashcards/uz-fc-0001-0200.json` (200 cards: glosses, examples, `forms` on the 45 verbs and the 6 nouns whose stem changes, 150 notes, rough levels: 164 a1, 34 a2, 2 b1). LICENSE.txt: a line crediting the corpus and the lexicon behind the word order. No code, no pages. | No validator yet: a throwaway script (kept out of the repo) checked the word list (1,600 rows, six columns, ranks in order, no duplicate lemma without a sense, parts of speech) and the cards' shape, that every card matches its row, the 2027 letters only in Uzbek text (no c, w, ʻ, ' or ’; no *sh*), the tutuq only between letters, examples of at most 10 words, verb glosses in "to …", four forms on every verb, no "Turk…" in notes or English, and that each example contains its word or a form of it: all pass (one card, *xayr*, had a 1995 *ch* in its example; fixed). Every file re-read from disk after copying, checksums compared. | **Every Uzbek form in the cards and the curriculum is AI-written and needs native review**, first of all the 19 open questions at the end of UZ-CURRICULUM.md. Forms on the cards to check first: *qöyyapti* (double y), *ötiryapti* and *ötiribdi*, *taniyapti*, *deyapti*, *yeyapti*; the poss3 forms *öğli, singlisi, şahri, qişloği, eşigi, yuragi*. Examples to check first: *Işlaringiz qanday?*, *Bu qança turadi?*, *Oilamiz beş kişi.*, *Siz özbek ekansiz!*, *Ha, mumkin.*, *Bozor tomonga boraman.*, *U doim keç qoladi.*, *Bunday ovqatni birinçi marta yeyapman.*, *Darsda ön talaba bor.* Glosses of the word list for the reviewer, above all the senses picked for *ot*, *yoqmoq*, *tuş*, *haq*, *böy*, *dil*, *es*, *tan*, and *öt* (rank 1476, glossed grass and fire in one row: split it into two senses if both stay). **The plan changed in spelling only** (UZ-PROMPTS.md, top): its 1995 leftovers `-guncha` and `-maguncha` are written *-gunça* and *-magunça*; UZ-PUBLISH's LICENSE line is already written. The plan's UZ-PLAN prompt asked for the word list "in the columns of tm-wordlist.tsv": the sixth column is `src` here (the corpus rank or `+`), since there is no Turkish lemma to match. Nothing committed or pushed. |
| 2026-12-19 | UZ-BUILD-1 | **Validator, tests and core script.** New `scripts/uzbek/validate.mjs`, a fork of the Turkmen validator without its French edition: the paths, the renames of 5.0, levels A1 to B2, `listen` rejected and `open` before B2 an error, the letter rules of 7.1 and 8 (errors, with a hint, for a letter outside the 2027 alphabet, any apostrophe but ʼ, a 1995 oʻ or gʻ with any apostrophe, ch; warnings for sh outside a short list, `SH_WORDS`: *ishoq, ashob, ishol, mushaf*, a tutuq not between letters, -mi written apart, "Turkish" or "Turkmen" in learner text, a clause starting with *men, sen, biz* or *siz* without its ending in an `accept[0]`), the citation markup `~…~` and `uzfix` columns (either spelling, but one), `^…^` and `cyr` columns (Cyrillic only), wrong options checked only for letters outside both alphabets, the six-column word list with `src`, verbs with `prs`, `prog`, `past` and `cvb` and other cards with `poss3` only; morphology checks off ("engine not loaded", with counts), the engine code and the slugs of `CARD_SLUGS` ready for UZ-MORPH. New `assets/js/uzbek.js` (`window.UZB`) from `turkmen.js`: keys `uzb:v1:…`, directions `uz-en` and `en-uz`, levels to B2, export `app: "daily-uzbek"`, import refusing Daily Turkish and Daily Turkmen files with a message each; the spelling layer of 7.1 (`spell` both ways, `spelling` and `setSpelling` in `uzb:v1:spelling` with the event `uzb:spelling`, `show`, `fold`, `bare`); the renderer in either spelling (`*…*` converted, `~…~` and `^…^` never; a seg word converted whole, then cut where its bars were, so *Ishoq* cut after *Is* gives *Isʼ* and *hoq*); the checker of 6.4 (notes `tutuq belgisi`, `Uzbek letters`, `particle`); the letter bar ö ğ ş ç ʼ; no French edition, and `course-i18n.js` not loaded: its strings helper forked in, English only. New `assets/data/uzbek/i18n/en.json` (the `core.*` and `ach.*` keys uzbek.js reads), `scripts/uzbek/test.mjs` (98 tests), `scripts/uzbek/README.md`, `assets/data/uzbek/levels/a1.json` to `b2.json` (titles, summaries, can-do lists) and the generated `index.json` (46 planned units, 200 cards). 33 achievements: Daily Turkmen's 32 with B2 added, and "The whole deck" at 1,600 words (`words-1600`). Sister courses: one line each in `assets/js/turkish.js` and `assets/js/turkmen.js`, so their import refuses a Daily Uzbek file. Bug fixed in the word list: rank 1134's gloss had the 1995 *kecha-yu*, now *keça-yu*. Spec: 3 (the i18n file), 6.4 (names in English answers), 6.7 (`show`, `bare`, the forked strings helper), 8 (`open` before B2, a Cyrillic word in `titleUz`). | `validate.mjs`: 0 errors, 0 warnings (the word list and FC-1 pass; registry 4 levels, 46 units, 211 grammar points). `--examples`: 6 examples pass. `--index`: written. `test.mjs`: 98/98, and the date tests pass in 2 other time zones; every Uzbek string of the word list and FC-1 (words, examples, forms, the `*…*` spans of the notes) survives 2027 → 1995 → 2027 and is accepted typed in the 1995 spelling. Mutations caught: a changed fold in the validator or in uzbek.js fails the parity and checker tests. The new checks were tried on broken copies of the data (1995 oʻ with ' and ʻ, ch, sh, an apostrophe before a suffix, ı and ä, a citation that fits neither spelling, an unpaired ~, Latin inside `^…^`, a verb without `prog`, "Turkish" in a note, -mi apart, a tutuq at the start, `listen`, `open` in A1, *Men uyda*): each is reported. Turkish and Turkmen `validate.mjs` (also `--lang all`): all checks pass (the Turkish French edition's 3 warnings are older); both `pages.mjs --check`: up to date; Turkish `test.mjs` 101/101 and Turkmen `test.mjs` 113/113, as before. A Daily Uzbek export imported in each sister is refused with its message and replaces nothing; Daily Uzbek refuses theirs. Every file re-read from disk. | **Uzbek written here, for the native review**: the 33 achievement names in `uzbek.js` (*Birinçi qadam, Ön dars, Ellik dars, Xatosiz, Mukammal, Qaytadan, Birinçi bölim, Beş bölim, Oltin bölim, Oltin devor, Tuzatiş, A1 tamom* to *B2 tamom, Maqsad, Iroda, Sodiq, Mehnatkaş, Yuz söz, Beş yuz söz, Ming olti yuz söz, Kuçli xotira, Uzoq yöl, Kitobsevar, Sayyoh, Ming XP, Beş ming XP, Ön ming XP*); the streak ranks *Şogird, Usta, Ustoz, Uluğ ustoz* follow the craft pair *usta–şogird* (*usta* for Journeyman is loose); all chosen as plain words, not checked in a dictionary. Checker choices to confirm: an apostrophe right after o or g always makes ö or ğ, as 6.4 says, so a quote mark after a word ending in o (*'kino'*) folds to *kinö* (rare); *sh* and the 1995 *sʼh* fold together (*Ishoq* and *Işoq*); *Sahlo* for *Şahlo* in an English answer is only a typo, "almost", and only in a name of five letters or more; a hyphenated particle or reduplication typed as one word (*Sizçi*) is wrong, typed with a space right, as in the sisters. The person-ending warning is a heuristic (*Sen kel!* is flagged; a noun subject isn't seen). The engine code of the validator is untested until UZ-MORPH: check `CARD_SLUGS` and `formInfo` against the engine it writes. The sisters' refusal of a Daily Uzbek file is an English sentence in their code, as their message for an unknown app is, not an interface string: a new string would re-render every page of both sites and their French editions; a conversation that changes their strings can move it. When pushed, the changes to `assets/js/turkish.js` and `assets/js/turkmen.js` trigger the dailyturkish.app and dailyturkmen.app syncs, and go into the iPhone apps' next builds. UZ-PUBLISH adds the first COMPAT-1 fixture to `scripts/uzbek/fixtures/`. Nothing committed or pushed. |
