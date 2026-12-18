# Uzbek course · Prompts

One prompt per conversation, in the recommended order of [UZ-CURRICULUM.md](UZ-CURRICULUM.md) ("Recommended order"). Paste the whole block into a new conversation in the My website project, with the repo folder on the Mac linked (`/Users/gregoire/Documents/GitHub/gregoire-maillard.github.io`, Mac awake, Claude desktop app open). The conversation works in that folder exactly as Daily Turkish's and Daily Turkmen's conversations do. These are the prompts of the Daily Uzbek prompt plan (a Claude doc of 2026-12-14), copied in by UZ-PLAN with the changes listed below; the plan has 33 prompts, and with the flashcard prompt pasted seven times and the reviews pasted again for each level, the course takes about 45 conversations.

**How to run them**

1. One prompt = one new conversation. Never two prompts in one conversation, and never two content batches at once: each builds on the words the previous ones taught.
2. Each conversation works in the repo on `main` and never creates a branch, commits or pushes, as for Daily Turkish and Daily Turkmen. Review its changes (GitHub Desktop or VS Code), commit and push them to `main` yourself before starting the next conversation, so the next one starts with everything before it.
3. Pushing publishes from prompt 7 on: after UZ-PUBLISH, a push to `main` runs `sync-dailyuzbek.yml` and puts the change live at dailyuzbek.app (and gregoiremaillard.com/uzbek/). Units not written yet show "coming soon", so each batch goes live as you push it.
4. Effort: high for UZ-PLAN, the builds, UZ-MORPH, the QA passes and every B1 and B2 batch; medium is enough for the flashcards, the review exports and SEO-UZ.
5. Native review after A1, after B1 and after B2: prompt 14 exports a sheet, a native Uzbek speaker fills it in, prompt 15 applies it.

Every prompt points the conversation to `uzbek/UZ-PROJECT.md`, which holds the rules (and the progress log); the prompts only add what is specific to each conversation. The most important rule: Daily Uzbek is for English speakers learning Uzbek from scratch. It follows Daily Turkish and Daily Turkmen in structure, look and format, and can say they are its sisters, but its lessons are never built as a bridge from Turkish or Turkmen: everything is explained for someone who has never heard either.

If a conversation stops before it's done, paste this into a new one:

```text
Continue the Uzbek course (Daily Uzbek): read uzbek/UZ-PROJECT.md in full, including the progress log, find what the last conversation left unfinished in [batch ID] in the repo on main, and finish it. Don't create a branch, commit or push.
```

**Only Grégoire can do these**

- Before prompt 7: buy **dailyuzbek.app**, create the empty repo `gregoire-maillard/dailyuzbek` (GitHub Pages on, custom domain dailyuzbek.app) and give the token behind the `DAILYTURKISH_TOKEN` secret access to it, as for dailyturkmen.
- Before pushing prompt 8: run `scripts/uzbek/supabase-uzbek.sql` in Supabase and add the redirect URLs it lists.
- Before the first prompt 15: find a native Uzbek speaker to fill in the A1 review sheet.

**Changes from the plan, made in UZ-PLAN (2026-12-18)**

- Spelling only: the plan wrote two Uzbek suffixes in the 1995 spelling, `-guncha` and `-maguncha`; they are *-gunça* and *-magunça* here (prompts 1, 3, 19, 23 and 31), in UZ-CURRICULUM.md and in the outline (a2-u11, b1-u07, b2-u09).
- Prompt 7 (UZ-PUBLISH), step 4: the LICENSE.txt line for the word list was written in UZ-PLAN, so UZ-PUBLISH only checks it.
- No unit moved and no batch split.

---

_Phase 0 — Plan, build and publish (prompts 1–9)._ Nine conversations set the course up and put its first three units live at dailyuzbek.app: the spec and curriculum, the code forked from Daily Turkmen, the morphology engine, the first content batch, the pages, the mirror, accounts and the alphabet converter.

## 1 · UZ-PLAN · Spec, curriculum, word list, FC-1

```text
This conversation is UZ-PLAN, the first conversation of the Uzbek course (working name Daily Uzbek): a sister of Daily Turkish and Daily Turkmen in this repo, for English speakers learning Uzbek from scratch, from A1 to B2.

Read the prompt plan first: https://claude.ai/artifact/2wVdBtxRRbXV7M5ernomgp (its fixed decisions, the course outline and every later prompt). Then read turkmen/TM-PROJECT.md and turkmen/TM-CURRICULUM.md in full, the parts of turkish/PROJECT.md and turkish/CURRICULUM.md they point to (and the B2 part of turkish/CURRICULUM.md), and the progress log of TM-PROJECT.md. Daily Turkmen is the template: Daily Uzbek is forked from its code and follows its structure, look, rules and workflow, except where Uzbek needs otherwise.

Write, as TK-PLAN did for Turkmen:

1. uzbek/UZ-PROJECT.md, the spec, laid out like TM-PROJECT.md: goals, fixed decisions, files and pages, IDs, schemas (with the renames from the Turkmen ones in 5.0), runtime, content style rules, validation, workflow, and a progress log with this conversation's row. Record the plan's fixed decisions: dailyuzbek.app (also gregoiremaillard.com/uzbek/) mirrored by sync-dailyuzbek.yml to the dailyuzbek repo; code forked from Daily Turkmen, never loading Turkish or Turkmen files; storage uzb:v1:…, window.UZB, card directions uz-en and en-uz; English interface, built on the Turkmen pages' interface strings so a French edition can follow; no audio, with room for recordings; the same flashcard algorithm; the shared Supabase account with lang = 'uz'; no beta notice; the Turkmen git workflow; the standing rules of TM-PROJECT.md (dead links removed whenever seen, and the rest); for English speakers from zero, never taught by comparison with Turkish or Turkmen.

2. The spelling, section 7.1, the course's biggest decision. A law signed on 21 October 2026 revises the Latin alphabet from 22 April 2027: Oʻ → Ö, Gʻ → Ğ, Sh → Ş, Ch → Ç; ng no longer a letter of its own; sʼh written sh (Isʼhoq → Ishoq). Check the law and the official rules you can reach. Then record: content is written in the 2027 alphabet; pages can show it in the 1995 spelling (a setting, converted mechanically both ways); the checker accepts either spelling and every apostrophe a learner may type (ʻ ʼ ' ` ‘ ’) and folds them to one form; the tutuq belgisi is written ʼ (U+02BC). Give guides a markup for citing a 1995 spelling as such (Ö = Oʻ), which the setting and the validator leave alone. Say what the conversion can't do, and any official rule that changes spellings beyond the four letters. If the reform has been delayed or changed, stop and tell Grégoire before writing anything else.

3. uzbek/UZ-CURRICULUM.md, laid out like TM-CURRICULUM.md (the registry the validator parses), from the plan's outline: the unit IDs, titles, taglines, batches and interludes as they are there; the grammar points (gp-…) of each unit; a coverage table of every verb form A1–B2 on kelmoq and of "to be" on talaba; "Notes for writers" on what the Turkmen and Turkish templates get wrong for Uzbek (among them: no vowel harmony in standard Uzbek, so one form per suffix; -ga, -gan, -gaç, -gunça and -gani after k and q, qişloqqa, çiqqan; k → g and q → ğ before a vowel, yuragi, qişloği; vowel loss, burni, öğli, oğzi; the two presents -a/-y and -yap; -di, -gan and -(i)b(di); ekan and emiş; the helper verbs after -(i)b; sen, siz and the polite plural -lar; -(i)ş- for a plural subject, ular kelişdi; the Persian, Arabic and Russian loans); the batches; the recommended order; and "Open questions for native review".

4. scripts/uzbek/uz-wordlist.tsv: 1,600 ranked lemmas for A1–B2, in the columns of tm-wordlist.tsv, from a frequency source you can reach (say which, and its licence), adjusted for learners; a LICENSE.txt line if it is adapted from a source.

5. FC-1: assets/data/uzbek/flashcards/uz-fc-0001-0200.json, ranks 1–200, in the format and style of the Turkmen cards.

6. uzbek/UZ-PROMPTS.md: the plan's prompts copied in, as turkmen/TM-PROMPTS.md holds Turkmen's.

No code, no pages. Check the cards with a throwaway script: shape, each card matching its word-list row, the 2027 letters only, no stray apostrophes, each example containing its word or a form of it. If the plan needs to change (a unit moved, a batch split), change UZ-PROMPTS.md and list the changes in your final reply, so Grégoire updates the plan. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 2 · UZ-BUILD-1 · Validator, tests, core script, spelling layer

```text
This conversation is UZ-BUILD-1 of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full, then uzbek/UZ-CURRICULUM.md, then turkmen/TM-PROJECT.md sections 3 to 8 and scripts/turkmen/README.md. The Uzbek spec says how the course differs from Daily Turkmen; where it says nothing, the Turkmen spec applies with the renames of UZ-PROJECT.md 5.0.

Goal: the Uzbek course gets its own validator, tests and core script, forked from the Turkmen ones, and the existing data (the word list and FC-1) passes.

1. scripts/uzbek/validate.mjs, forked from scripts/turkmen/validate.mjs: paths to assets/data/uzbek/ and the Uzbek .md files; the renames of 5.0; levels a1 to b2; `listen` rejected; the Uzbek letter rules and warnings of UZ-PROJECT.md 7.1 and 8 instead of the Turkmen ones (only the 2027 letters in content; a 1995 spelling or any apostrophe other than ʼ is an error outside the citation markup of 7.1; no harmony checks); the word list's columns. Keep --batch, --index, --examples, --vocab, --progress, --strict, --quiet. Morphology checks off until UZ-MORPH ("engine not loaded").
2. assets/js/uzbek.js, forked from assets/js/turkmen.js: window.UZB, keys uzb:v1:…, directions uz-en and en-uz, export app: "daily-uzbek" refusing a Daily Turkish or Daily Turkmen file (and make those two refuse a Daily Uzbek file; run their tests). The spelling layer of 7.1: UZB.spell(text, "2027" | "1995"), both ways, and the display setting, stored outside the progress like the avatar. The checker's Uzbek normalization: every apostrophe variant, the 1995 spellings and the 2027 letters fold to one form; a missing mark (o for ö, g for ğ, s for ş, c for ç) is "almost" with a note; never k for q or h for x, which are other letters.
3. scripts/uzbek/test.mjs: the checker cases (each apostrophe typed, oʻ against ö, sh against ş, Isʼhoq, the particle -mi, a missing mark, q typed as k), the spelling converter on a list of real words both ways, the scheduler unchanged.
4. assets/data/uzbek/levels/a1.json to b2.json and the generated index.json (--index).
5. scripts/uzbek/README.md.
6. Run the Uzbek validator (also --examples and --index) and tests, then the Turkish and Turkmen validators and tests: both courses must be unchanged apart from the one-line import refusal.

Don't create pages, don't touch Turkish or Turkmen content. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log of uzbek/UZ-PROJECT.md.
```

## 3 · UZ-MORPH · Uzbek morphology engine

```text
This conversation is UZ-MORPH of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full, uzbek/UZ-CURRICULUM.md (especially "Notes for writers", the coverage table and "Open questions for native review"), the "Morphology engine" part of turkmen/TM-PROJECT.md section 3, then assets/js/turkmen-morph.js and scripts/turkmen/morph-test.mjs to see how the Turkmen engine is built.

Goal: assets/js/uzbek-morph.js (window.UZBMorph, also usable with require() in Node), a rule-based model of written standard Uzbek in the 2027 spelling, and scripts/uzbek/morph-test.mjs with forms typed by hand.

Scope for now: everything A1 and A2 need. Nouns: plural; the six cases, with -ga/-ka/-qa and the stems in ğ (check how the spelling rules write them); the possessives -(i)m, -(i)ng, -(s)i, -(i)miz, -(i)ngiz, with k → g and q → ğ before a vowel and the words that keep their consonant, from a list; vowel loss, from a list; the pronouns written out (menga, senga, unga, buni, uning); -dagi, -gi, -niki; -roq; -çi, -li, -siz, -lik. "To be": the endings, -dir, emas, edi, ekan, the particle -mi written attached. Verbs: the present-future -a/-y with the endings and -may, including the stems that change before it (deyman, yeydi); -yap (kelyapman, öqiyapman, işlayapman); -di; -gan with the endings; -moqçi; -a olmoq; -(i)şi kerak with the possessive; the imperatives -(i)ng, -(i)ngiz, -ma, -mang; -ay, -aylik, -sin; -sa; -ganda, -(i)b, -gaç, -gunça; and the forms after k and q (çiqqan, ekkan). Give every form a slug, as TKMMorph.form() does, so conjugate exercises can name it. The engine works in the 2027 spelling only; the 1995 spelling comes from UZB.spell.

Settle the open questions of UZ-CURRICULUM.md as far as you can: check the official spelling rules, the dictionaries and grammars you can reach, and real Uzbek text (Uzbek Wikipedia, news sites in Latin script), and say plainly when you couldn't reach a source. Record each answer in UZ-CURRICULUM.md and the spec, with what it rests on. Where you can't settle a point, make the engine accept both forms and list it for the native review.

Then hook the engine into scripts/uzbek/validate.mjs (conjugate and morph checks, as warnings, as in Turkmen) and check the forms on the FC-1 cards against it: fix the cards or the engine, and log every disagreement. Run morph-test.mjs, validate.mjs and test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

## 4 · A1-1 · a1-u01, a1-u02, a1-u03

```text
This conversation is content batch A1-1 of the Uzbek course (Daily Uzbek): units a1-u01, a1-u02 and a1-u03.

Read uzbek/UZ-PROJECT.md in full, the A1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to (schemas, style rules), and the progress log. Look at one finished Turkmen unit for the shape and level of detail (assets/data/turkmen/units/a1-u02.json, its four lessons, grammar/a1-u02.json and culture/a1-u02.json), but write Uzbek content from scratch: don't translate Turkmen or Turkish lessons, and never teach a point by bridging from either (UZ-PROJECT.md section 1).

Write, for each unit: the grammar guide, then the four lessons, then the interlude, then the unit file, following UZ-PROJECT.md section 9. This is the first real Uzbek content, so it also tests the schemas: if a schema or validator rule turns out wrong for Uzbek, fix the spec and the validator together and log it.

Specific to this batch:
- a1-u01 teaches the alphabet with no audio: explain sounds with plain English comparisons (o against ö, q against k, x against h, ğ, ng, the tutuq belgisi), and train reading and spelling instead of listening. Show the 1995 spelling beside every new letter (Ö = Oʻ, Ş = Sh…), since learners will see it on signs and news sites for years, and say once that the setting can show the whole course in it. Teach sen and siz and the everyday greetings (Assalomu alaykum, Salom, Qalaysiz?, Yaxşimisiz?, Rahmat, Xayr).
- Before writing a1-u03, settle the open question on -dir and the zero form in the third person with the sources you can reach; teach what is usual first, accept the other forms, and record the decision in UZ-CURRICULUM.md.
- Interludes: A century of alphabets (the Arabic script, the Latin of 1928, the Cyrillic of 1940, the Latin of 1993 and 1995, the 2027 revision); The Registan of Samarkand; Uzbek names. At least two reliable sources each, URLs checked.
- Set `unit` and `level` on the FC-1 cards these lessons teach first, and `card` on the matching vocab entries.

Run node scripts/uzbek/validate.mjs --batch A1-1 until there are no errors, then --index, test.mjs and morph-test.mjs. Re-read every file from disk. In the log row, list every Uzbek form or word you weren't sure of, for the native review. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 5 · UZ-BUILD-2 · Hub and lesson player

```text
This conversation is UZ-BUILD-2 of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full (sections 2, 3 and 6 above all), turkmen/TM-PROJECT.md section 3 and the progress log. Then read turkmen/index.html, turkmen/lesson.html, assets/js/turkmen-account.js and assets/data/turkmen/i18n/en.json.

Goal: uzbek/index.html (the hub) and uzbek/lesson.html (the lesson player), forked from the Turkmen pages, working with the Uzbek data already in assets/data/uzbek/.

- Fork, don't share: the pages load /assets/js/uzbek.js, never turkmen.js or turkish.js. Relative links between Uzbek pages, root-absolute links to assets. Interface strings in assets/data/uzbek/i18n/en.json, kept the Turkmen way so a French edition can follow.
- Rebrand to Daily Uzbek: logo, favicon and share image (assets/img/daily-uzbek-*), title, meta, canonical and og tags pointing to dailyuzbek.app.
- Four level colours, a pattern and a 46-tile wall drawn from Uzbek design (Samarkand tilework, ikat atlas), distinct from Daily Turkish's İznik and Daily Turkmen's carpet colours; check contrast. Characters in the same drawing style: animals of Uzbekistan (for example a stork, a Bukhara deer, a markhor, a snow leopard, a golden eagle, a hoopoe, a saiga, a silkworm), one to start with, one per level, one per achievement, none shared with Daily Turkmen's nine. Their Uzbek names and lines go in the log for the native review.
- No speech. The letter bar holds ö ğ ş ç and the tutuq belgisi ʼ, with a shift key for capitals.
- The spelling setting of UZ-PROJECT.md 7.1, in Settings: every Uzbek text on the page, including the answer shown after a mistake, appears in the chosen spelling; typed answers are accepted in either.
- Accounts: fork turkmen-account.js into assets/js/uzbek-account.js (lang 'uz', keys uzb:…), loaded but switched off until UZ-ACCT; no account card yet. No get-the-app invitations: there is no app.
- Keep Daily Turkmen's shorter lessons (10 exercises, a mistake comes back once).

Test in Chromium with Playwright at 360 px and on desktop: a full lesson of a1-u01 with right, almost and wrong answers, in both spellings and with each kind of apostrophe, the letter bar, a unit review, export and import, reduced motion, no console errors, no horizontal scroll, and the Turkish and Turkmen pages unchanged. Run validate.mjs and test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

## 6 · UZ-BUILD-3 · Guide reader and flashcards page

```text
This conversation is UZ-BUILD-3 of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full, turkmen/TM-PROJECT.md section 3 and the progress log. Then read turkmen/guide.html and turkmen/cards.html, and the Uzbek hub and player that UZ-BUILD-2 made.

Goal: uzbek/guide.html (grammar guides, interludes, index of grammar points) and uzbek/cards.html (flashcard review, browse, stats, settings), forked from the Turkmen pages, in the look UZ-BUILD-2 set.

- Uzbek text gets lang="uz". Standard Uzbek has no vowel harmony, so segmented examples colour stem and suffix only: drop the harmony colours and their legend, and say in the rail what the colours mean.
- The spelling setting works on both pages, segmented examples and tables included.
- The flashcards page: directions uz-en and en-uz, no speech; the deck browser's search folds ö, ğ, ş, ç and the 1995 spellings (choy finds çoy, ozbek finds özbek); "A to Z" in the official order of the 2027 alphabet.
- Same tests as UZ-BUILD-2 (360 px and desktop, reduced motion, no console errors, no horizontal scroll), plus a full review session of new FC-1 cards with Undo and Suspend, the stats view, and a guide and an interlude of A1-1 read to the end in both spellings (marked read on the hub).

Run validate.mjs and test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

## 7 · UZ-PUBLISH · Live at dailyuzbek.app

```text
This conversation is UZ-PUBLISH of the Uzbek course (Daily Uzbek). Grégoire has bought dailyuzbek.app and created the gregoire-maillard/dailyuzbek repo, and the sync token can push to it.

Read uzbek/UZ-PROJECT.md in full, the progress log, .github/workflows/sync-dailyturkmen.yml, scripts/turkmen/static.mjs (and the modules it imports), and the TK-PUBLISH row of turkmen/TM-PROJECT.md's log.

Goal: Daily Uzbek goes live at dailyuzbek.app (and gregoiremaillard.com/uzbek/).

1. .github/workflows/sync-dailyuzbek.yml, forked from sync-dailyturkmen.yml: trigger on the Uzbek paths, copy them into a fresh folder, pre-render, move uzbek/ to the root, write CNAME dailyuzbek.app, .nojekyll, robots.txt and a 404 page, and force-push to the dailyuzbek repo with the same token secret. The Turkish and Turkmen workflows stay as they are.
2. scripts/uzbek/static.mjs, forked from the Turkmen one without the SEO pages (they come in SEO-UZ): each guide and interlude rendered to guides/<id>.html (units not written yet noindex), the hub's path filled in, the sitemap.
3. Links between the three courses, website only: the sister-course mark in the header becomes a small switcher for Daily Turkish, Daily Turkmen and Daily Uzbek on all three sites (on a computer only for dailyturkish.app, as now). The iPhone apps stay as they are; check that their builds still pass their link checks. Describe the design in your final reply.
4. LICENSE.txt: check the line UZ-PLAN wrote for scripts/uzbek/uz-wordlist.tsv and add the Uzbek pages if the file lists pages. uzbek/privacy.html, forked from the Turkmen one, saying what this course stores (accounts come in UZ-ACCT).
5. Run the workflow's build steps locally into a temporary folder and check: every Uzbek page renders in both spellings, no broken links, the Turkish and Turkmen files unchanged, the sitemap valid.

Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log, including what Grégoire must do after the first push (Search Console for dailyuzbek.app, the DNS and HTTPS check).
```

## 8 · UZ-ACCT · Accounts, feedback, sign-in between the three sites

```text
This conversation is UZ-ACCT of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full, the progress log, and the rows ACCT-TK, HANDOFF-1, COMPAT-1 and FEEDBACK-1 of turkmen/TM-PROJECT.md's log, with the files they name.

Goal: optional accounts on Daily Uzbek, the same as Daily Turkmen's: the same Supabase account as the other two courses, this course's progress in its own enrollments row (lang = 'uz').

1. scripts/uzbek/supabase-uzbek.sql ('uz' in public.languages) and the redirect URLs to add; Grégoire runs it before he pushes.
2. Switch on assets/js/uzbek-account.js on the four pages: the account card in My Profile, sign in, create, the emailed link, forgot password, sync, delete (saying that it removes the online progress of every course), the end-screen nudge, first tries to item_stats. The spelling setting stays outside the progress, like the avatar.
3. Staying signed in between the three sites (HANDOFF-1's course-handoff function and the header links), and COMPAT-1's tolerant import, export and sync.
4. uzbek/feedback.html and the footer box, as FEEDBACK-1. The privacy policy updated for accounts and feedback; Daily Turkish's and Daily Turkmen's policies say the account also serves Daily Uzbek.

Test with the Supabase calls stubbed; ask Grégoire before creating any real account. Run validate.mjs and test.mjs, and the Turkish and Turkmen tests. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

## 9 · UZ-CONVERT · Alphabet converter (any time before 22 April 2027)

```text
This conversation is UZ-CONVERT of the Uzbek course (Daily Uzbek): an alphabet converter page, live before the new alphabet takes effect on 22 April 2027.

Read uzbek/UZ-PROJECT.md in full (7.1 above all), the progress log, assets/js/uzbek.js (UZB.spell) and scripts/uzbek/static.mjs.

Goal: uzbek/alphabet.html (dailyuzbek.app/alphabet.html), a free converter between the three ways Uzbek is written, Cyrillic, the 1995 Latin and the 2027 Latin, in every direction, with a short sourced guide under it to what changes in 2027.

- Cyrillic to Latin follows the official rules (е as ye at the start of a word and after a vowel, ц as ts after a vowel and s elsewhere, ъ as ʼ, ь dropped, and ё, ю, я, ў, ғ, қ, ҳ). Latin to Cyrillic can't be fully mechanical (e or э, ts or ц, Russian loans with ь): use the rules plus a word list, and say on the page where the result may need a check.
- The converter lives in UZB (UZB.cyr), with tests in test.mjs for every rule and a list of real words both ways; b2-u01 will use it.
- Pasted text up to a few pages, copy buttons, the 1995 text's apostrophes in their official forms (ʻ and ʼ), and a note that any apostrophe typed is understood.
- Pre-rendered with its own title and description (searches like "Uzbek alphabet converter" and "new Uzbek alphabet 2027"), in the sitemap, linked from the hub's footer and from the a1-u01 guide.

Test it in Chromium at 360 px and on desktop. Run test.mjs and validate.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

_Phase 1 — A1 (prompts 10–15)._ Three batches finish A1, FC-2 adds ranks 201–400, and the first native review checks A1. Prompts 13, 14 and 15 are templates you paste again in later phases.

## 10 · A1-2 · a1-u04, a1-u05, a1-u06

```text
This conversation is content batch A1-2 of the Uzbek course (Daily Uzbek): units a1-u04, a1-u05 and a1-u06.

Read uzbek/UZ-PROJECT.md in full, the A1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log (especially what earlier batches decided and left open). Run node scripts/uzbek/validate.mjs --vocab to see which words are taught. Write from scratch in Uzbek, in the 2027 spelling; don't translate Turkish or Turkmen lessons.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9). Give every conjugate exercise a form slug the engine knows.

Specific to this batch: the particle -mi is written attached, and at least one exercise tests the checker's "almost" for it typed apart; -çi ("and you?", "what about…?") is taught as a word learners hear constantly. a1-u05: bor and yöq with the locative (Menda qalam bor). a1-u06: the possessives with k → g and q → ğ need a clear table and `reject` entries with a why for the predictable mistakes (yuraki, qişloqi); "I have" both ways (Mening kitobim bor, Menda kitob bor), with what each one says. Interludes: Tashkent; The mahalla; Green tea and the çoyxona.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A1-2 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. In the log row, list every Uzbek form you weren't sure of. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 11 · A1-3 · a1-u07, a1-u08, a1-u09

```text
This conversation is content batch A1-3 of the Uzbek course (Daily Uzbek): units a1-u07, a1-u08 and a1-u09.

Read uzbek/UZ-PROJECT.md in full, the A1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a1-u07's present-future is -a after a consonant and -y after a vowel (boraman, öqiyman, işlayman), negative -may; show its two uses, habit and future, through time words (har kuni, doim, ertaga). a1-u08: the dative after k and q (qişloqqa) and after ğ, as UZ-MORPH settled, with a table and `reject` entries with a why (qişloqga). a1-u09: the accusative -ni only on definite objects, through contrasting pairs (Kitob öqiyman / Kitobni öqiyman); the genitive -ning with the possessive on the second noun; the family words (ota, ona, aka, uka, opa, singil, buva, buvi, öğil, qiz) in a clear table that shows who is older. Interludes: Non and the tandir; Bukhara; Aka, opa, -jon: how Uzbeks address each other.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A1-3 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 12 · A1-4 · a1-u10, a1-u11, a1-u12, the end of A1

```text
This conversation is content batch A1-4 of the Uzbek course (Daily Uzbek): units a1-u10, a1-u11 and a1-u12, the end of A1.

Read uzbek/UZ-PROJECT.md in full, the A1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a1-u10 makes the choice between -yap and -a clear with many contrasting pairs (Hozir işlayapman / Har kuni işlayman), and the stems before -yap (öqiyapman, işlayapman) are checked with the engine. Settle the open question on telling the time and age before writing a1-u11, with the sources you can reach, and record it in UZ-CURRICULUM.md; numbers with and without -ta, the singular after a number, ordinals in -(i)nçi, dates and month names as the official spelling writes them, prices in söm. a1-u12: the imperative (bare stem for sen, -(i)ng and -(i)ngiz for siz), negatives -ma and -mang, iltimos; bilan, uçun; va, lekin, yoki. Interludes: Navruz; The Çorsu bazaar; Palov.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A1-4 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 13 · FC-2 · Flashcards, ranks 201–400 (template for FC-3 to FC-8)

```text
This conversation is flashcard batch FC-2 of the Uzbek course (Daily Uzbek): ranks 201–400 of the deck.

Read uzbek/UZ-PROJECT.md in full (5.8 and 7.8 above all), the progress log, and assets/data/uzbek/flashcards/uz-fc-0001-0200.json to match its style. The order is fixed by scripts/uzbek/uz-wordlist.tsv: write one card per row 201–400 into assets/data/uzbek/flashcards/uz-fc-0201-0400.json, with the same `source` text as FC-1.

Each card: up to four glosses, most common first; an original, natural example of at most 10 words, in grammar the course has taught by that word's level, using the word in its most common sense; the forms UZ-PROJECT.md 5.8 lists, built by the morphology engine; a note only for irregularities, register or two Uzbek words easily confused (no comparison with Turkish or Turkmen). Set `unit` and `level` for the words the units already written teach (validate.mjs --vocab), and `card` on their vocab entries. If a row of the word list is wrong (spelling, part of speech, a word that shouldn't be in the deck), fix the row and the card together and log it; never renumber.

Run validate.mjs and --index until clean. Re-read the file. List uncertain forms and examples in the log row. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 14 · UZ-REVIEW (export) · Review pack for A1 (template)

```text
This conversation is UZ-REVIEW (export) of the Uzbek course (Daily Uzbek), for level <A1 | A2 and B1 | B2>.

Read uzbek/UZ-PROJECT.md in full (section 9, "Native review") and the progress log, especially the uncertain forms each batch listed; then scripts/turkmen/review-export.mjs and the TK-REVIEW (export, A1) row of turkmen/TM-PROJECT.md's log.

Goal: a review pack a native Uzbek speaker can work through without knowing the site. The first time, fork scripts/turkmen/review-export.mjs into scripts/uzbek/review-export.mjs; after that, run it. It collects every Uzbek string of the level: lesson sentences and their accept lists (expanded), reject entries, guide examples and paradigms, interlude texts, unit taglines, the characters' names and lines, and the flashcards whose `level` is this level. One row per distinct string, with its location (in a column the reviewer can ignore), the English beside it, and empty columns "OK?", "Correction" and "Comment". The uncertain forms from the log come first, flagged. Uzbek appears in the 2027 spelling with the 1995 spelling beside it, which the reviewer may know better. Output uzbek/review/<level>-review.xlsx and a one-page note in English and Uzbek for the reviewer: what to check (spelling, naturalness, whether an accepted answer is really right, register) and what not to bother with.

Don't change content. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

## 15 · UZ-REVIEW (apply) · Corrections for A1 (template)

```text
This conversation is UZ-REVIEW (apply) of the Uzbek course (Daily Uzbek), for level <A1 | A2 and B1 | B2>.

Read uzbek/UZ-PROJECT.md in full and the progress log. The reviewer's filled-in sheet is attached to this message (or at uzbek/review/<file>).

Apply every correction to the content at the location in the sheet, and list every "not OK" without a correction as a question for Grégoire at the end. A correction written in the 1995 spelling goes in as the 2027 spelling. When a correction reveals a rule (not a one-off), fix it everywhere it occurs, update the spec, the curriculum's open questions and the morphology engine with a test, and log it. When a correction would change an ID, don't: fix the content in place. Then run validate.mjs --index, test.mjs and morph-test.mjs.

Record the review (date, level, reviewer's initials) in the log. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

_Phase 2 — A2 (prompts 16–20)._ Four batches write A2, FC-3 adds ranks 401–600, and QA-UZ-1 plays through A1 and A2 and readies the engine for B1. A2 lessons have 5–8 new words each, and interlude mini-reads of 4–6 Uzbek sentences.

## 16 · A2-1 · a2-u01, a2-u02, a2-u03

```text
This conversation is content batch A2-1 of the Uzbek course (Daily Uzbek): units a2-u01, a2-u02 and a2-u03.

Read uzbek/UZ-PROJECT.md in full, the A2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling. A2 lessons have 5–8 new words each, and interlude mini-reads of 4–6 Uzbek sentences.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a2-u01 teaches -di with its own endings (keldim, kelding, keldi, keldik, keldingiz, keldilar), the negative -madi and the question keldingmi?, and sets the two sets of personal endings side by side. a2-u02: edi after nouns and adjectives (talaba edim, uyda edi, bor edi, yöq edi, emas edi) and ekan shown on nouns, positive only; its full use comes in b1-u03. a2-u03: -moqçi with its endings and negative (bormoqçi emasman), the present-future for what will happen and -moqçi for what someone means to do, with time words (ertaga, indinga, keyingi hafta). The 1991 interlude is strictly factual and names no leaders; the Amir Temur interlude attributes views where accounts differ, with two reliable sources. Interludes: Amir Temur; Nasriddin Afandi; 1991: independence.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A2-1 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 17 · A2-2 · a2-u04, a2-u05, a2-u06

```text
This conversation is content batch A2-2 of the Uzbek course (Daily Uzbek): units a2-u04, a2-u05 and a2-u06.

Read uzbek/UZ-PROJECT.md in full, the A2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a2-u04 makes the choice between -gan and -di clear with many contrasting pairs (Samarqandda bölganman / Keça Samarqandga bordim), with -maganman and the question. a2-u05: ability with -a olmoq (kela olaman, öqiy olaman; kela olmayman), knowing how with bilmoq, and mumkin; settle the usual way of asking permission with the sources you can reach before writing it. a2-u06: -(i)şi kerak with the possessive for each person (borişim kerak, borişingiz kerak), kerak emas, şart, lozim (recognized as formal), and Menga … kerak for needing a thing. Interludes: Samarkand; Atlas and adras: Margilan silk; Khiva's Itchan Kala.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A2-2 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 18 · A2-3 · a2-u07, a2-u08, a2-u09

```text
This conversation is content batch A2-3 of the Uzbek course (Daily Uzbek): units a2-u07, a2-u08 and a2-u09.

Read uzbek/UZ-PROJECT.md in full, the A2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a2-u07 teaches -ay for me (boray), -aylik for us (Keling, boraylik!), -sin and -sinlar for him, her and them, with the question and the negative. Settle the open question on set wishes before writing it, and teach only formulas you find in Uzbek text, each with its occasion. a2-u08: -roq, eng, the thing compared in -dan, -dan köra, -dek. a2-u09: place words that take the genitive, the possessive and a case (uyning oldida, stolning ustiga): check each form with the engine; haqida, tomon, -gaça, -dan beri. Interludes: Guests at the dastarxon; The Fergana Valley; Shakhrisabz.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A2-3 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 19 · A2-4 · a2-u10, a2-u11, a2-u12, the end of A2

```text
This conversation is content batch A2-4 of the Uzbek course (Daily Uzbek): units a2-u10, a2-u11 and a2-u12, the end of A2.

Read uzbek/UZ-PROJECT.md in full, the A2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: a2-u10's compounds take the third-person possessive on the second noun (Toşkent metrosi, özbek tili), and a case ending follows it with no extra n (metrosida, metrosiga), where the Turkmen template adds one. -dagi, -gi in its forms after k and q (bugungi, ertangi, qişki, as the engine builds them), -niki (meniki, akamniki). a2-u11: -ganda, -(i)b for one action after another (kelib ketdi), -gaç, -gunça, with their forms after k and q. a2-u12: -çi, -li, -siz, -lik, -xona, -dor, -doş, -ça, and -jon for affection; say which words take each, since not every noun does. Interludes: The Tashkent metro; Shashmaqom; Rishton ceramics.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch A2-4 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 20 · QA-UZ-1 · Play-through of A1 and A2, the engine's B1 forms

```text
This conversation is QA-UZ-1 of the Uzbek course (Daily Uzbek), after A1 and A2 are written.

Read uzbek/UZ-PROJECT.md in full, uzbek/UZ-CURRICULUM.md, and the whole progress log; read the QA-TK-1 row of turkmen/TM-PROJECT.md's log for the method.

1. Play through every A1 and A2 lesson in Chromium with Playwright, answering each exercise with its canonical answer, with the common variants that apply (pronoun added or dropped, sen and siz, -a and -yap where both fit, -gan and -di, word order, the 1995 spelling, each apostrophe) and with the predictable mistakes (every reject, a missing mark, k for q, the particle typed apart, a wrong ending); list every wrong verdict and fix the accept and reject lists.
2. The spelling setting: every page in both spellings, and a round trip of every Uzbek string in the content (2027 → 1995 → 2027) that must come back unchanged.
3. Extend assets/js/uzbek-morph.js to the B1 forms of the coverage table (compound pasts, -(i)b(di) in every person, ekan and emiş after verbs, participles, verbal nouns, converbs, conditionals, voices), with tests; settle the open questions they touch.
4. Fill `unit` and `level` on every card the A1–A2 lessons teach, and `card` on their vocab entries.
5. Port any fix made to Daily Turkmen since UZ-PLAN (its log after that date) that Daily Uzbek needs, and log what you ported or skipped.
6. Update UZ-PROJECT.md with what this pass taught.

Run validate.mjs --strict, test.mjs and morph-test.mjs. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

_Phase 3 — B1 (prompts 21–26)._ Five batches write B1, FC-4 and FC-5 bring the deck to 1,000 words, QA-UZ-2 checks A1–B1 before B2 starts, and the second native review covers A2 and B1. From B1, each unit has at least one reading exercise, guides run 1,200–2,500 words, and interludes are parallel Uzbek and English paragraphs.

## 21 · B1-1 · b1-u01, b1-u02, b1-u03

```text
This conversation is content batch B1-1 of the Uzbek course (Daily Uzbek): units b1-u01, b1-u02 and b1-u03.

Read uzbek/UZ-PROJECT.md in full, the B1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling. From B1, each unit has at least one `reading` exercise, guides run 1,200–2,500 words, and interludes are parallel Uzbek and English paragraphs (300–500 words in each language).

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b1-u01 teaches -(a)yotgan edi in every person with its negative and question, -gan edi for an earlier past, and the words that move a story on (birdan, şu payt, keyin). b1-u02: -ar edi for past habits (Bolaligimda bu yerda yaşar edik), -moqçi edi, -(i)şim kerak edi, -a olar edi. b1-u03 gives -(i)b(di) in every person (kelibman, kelibsan, kelibdi), ekan for something found out and emiş for hearsay, and sets -di against -(i)bdi through short scenes in which the speaker saw or didn't see the event; plain -di is rejected, with a why, where the speaker didn't see it. Interludes: Ulugh Beg's observatory; Al-Khwarizmi; Ibn Sina. Say where each one lived and in which languages they wrote, without calling them Uzbek; history needs two reliable sources and attributed views where accounts differ.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B1-1 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 22 · B1-2 · b1-u04, b1-u05, b1-u06

```text
This conversation is content batch B1-2 of the Uzbek course (Daily Uzbek): units b1-u04, b1-u05 and b1-u06.

Read uzbek/UZ-PROJECT.md in full, the B1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b1-u04 teaches -(i)ş with the cases and the possessive (Suzişni yaxşi köraman, kelişim), the verb deciding the case, -moq where it acts as a noun, and the few nouns in -uv, taught as words. b1-u05 builds the participles up step by step (-(a)yotgan, -gan, -adigan, -(u)vçi), with many examples; before writing it, settle how an object relative names its subject (men öqigan kitob or mening öqigan kitobim), teach the usual form, accept the other, and reject the predictable mistakes with a why. b1-u06: -ganini, -ganligini, -(a)yotganini, -adiganini, -işini with bilmoq, eşitmoq, aytmoq, plus deb and the ki of written Uzbek. Quote only public-domain poetry, with our own translations. The Jadids interlude states their repression with sources. Interludes: Alisher Navoi; Babur and the Baburnama; The Jadids.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B1-2 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 23 · B1-3 · b1-u07, b1-u08

```text
This conversation is content batch B1-3 of the Uzbek course (Daily Uzbek): units b1-u07 and b1-u08.

Read uzbek/UZ-PROJECT.md in full, the B1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: converbs are best taught through short connected stories, so each lesson of b1-u07 ends with a `reading` passage that strings several together; settle which "before" is usual (kelişdan oldin or kelmasdan oldin) and accept the other; -masdan and -may for "without", -gunça, -gaç, and repeated converbs (kula-kula). b1-u08: the helper verbs after -(i)b change meaning subtly; give each a table of examples with English that shows the nuance, start with the progressive and lasting ones (turmoq, ötirmoq, yurmoq, yotmoq), and accept answers fairly where English can't show the difference. Interludes: Lazgi; Karakalpakstan and the Savitsky Museum (Karakalpak is a language of its own: say so).

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B1-3 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 24 · B1-4 · b1-u09, b1-u10

```text
This conversation is content batch B1-4 of the Uzbek course (Daily Uzbek): units b1-u09 and b1-u10.

Read uzbek/UZ-PROJECT.md in full, the B1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b1-u09 teaches -sa with its endings and agar, -sa for "when" and for a suggestion (Birga borsak-çi?), and real conditions with bölsa after a participle (-gan bölsa, -(a)yotgan bölsa); unreal conditions wait for b2-u02, so only name them. b1-u10: the passive -(i)l, -(i)n after l, -n after a vowel (yozilmoq, olinmoq, işlanmoq), the impersonal passive (Bu yerda çekilmaydi), the doer with tomonidan, and the reflexive -(i)n (yuvinmoq, kiyinmoq). The Aral Sea interlude states its causes and effects, on Karakalpakstan too, factually, with sources. Interludes: The Aral Sea; The 1966 Tashkent earthquake.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B1-4 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 25 · B1-5 · b1-u11, b1-u12, the end of B1

```text
This conversation is content batch B1-5 of the Uzbek course (Daily Uzbek): units b1-u11 and b1-u12, the end of B1.

Read uzbek/UZ-PROJECT.md in full, the B1 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: the causative suffix is partly lexical; check every causative you use with the engine and a dictionary, add the ones it lacks with tests, and teach having something done (Soçimni oldirdim). -(i)ş for doing something together (körişmoq, gaplaşmoq) and for a plural subject (Ular kelişdi): say how usual the second is. b1-u12: reported speech with deb and demoq, direct and indirect (U ertaga kelaman dedi / U ertaga kelişini aytdi), questions with -mi deb söradi, requests with -sin deb, and deyişadi. Interludes: Askiya, the art of wit; Boysun.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B1-5 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 26 · QA-UZ-2 · Play-through of B1, full checks, the engine's B2 forms, go or wait for B2

```text
This conversation is QA-UZ-2 of the Uzbek course (Daily Uzbek), after B1 is written and before B2 starts.

Read uzbek/UZ-PROJECT.md in full, uzbek/UZ-CURRICULUM.md and the whole progress log; read the QA-TK-2 row of turkmen/TM-PROJECT.md's log for the method.

1. Repeat QA-UZ-1's play-through for every B1 lesson (canonical answer, common variants, predictable mistakes per exercise) and fix the accept and reject lists.
2. Full validation with --strict; every cross-link between units, guides, grammar points and cards resolves; every card a lesson teaches has `unit` and `level`.
3. Mobile and accessibility pass over the Uzbek pages (360 and 320 px, keyboard only, screen-reader labels, contrast, reduced motion), as QA-TK-2 did.
4. The sitemap and the pre-rendered guides include every B1 guide and interlude.
5. Extend the morphology engine to the B2 forms of the coverage table (unreal conditions, -sa ham, -ganiga qaramay, -gandek, -gani, -maslik, -moqda, -yotir, -ajak, -ur, the B2 helper verbs, -gan sari, -gan taqdirda, -magunça), with tests. Turn its warnings into errors if no batch since QA-UZ-1 produced one.
6. Update the README and UZ-PROJECT.md with what this pass taught. In your final reply, list what the native review of A2–B1 should look at first, and say plainly whether the B1 Uzbek reads well enough to build B2 on, and what should change first if not.

Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

_Phase 4 — B2 (prompts 27–32)._ Run this phase only once QA-UZ-2 says the B1 Uzbek holds up. Five batches write B2, FC-6 to FC-8 bring the deck to 1,600 words, and QA-UZ-3 checks the level before its native review. B2 lessons are longer, with a reading in every lesson and an open exercise in every unit; interludes are in Uzbek with a glossary and a short English summary, as in Daily Turkish's B2.

## 27 · B2-1 · b2-u01, b2-u02

```text
This conversation is content batch B2-1 of the Uzbek course (Daily Uzbek): units b2-u01 and b2-u02, the first of B2.

Read uzbek/UZ-PROJECT.md in full, the B2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the B2 part of turkish/CURRICULUM.md and the B2 rows of turkish/PROJECT.md's log (to see how Daily Turkish wrote its B2), the sections of turkmen/TM-PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling. B2 lessons have a `reading` exercise each and every unit at least one `open` exercise; guides run 1,500–3,000 words; interludes are in Uzbek with a glossary and a short English summary. If the Uzbek pages or validator lack anything Daily Turkish's B2 uses, port it first and log it.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b2-u01 teaches reading Cyrillic, never typing it, with UZB.cyr from UZ-CONVERT: the letters, ў ғ қ ҳ, е and э, ё ю я, ц, ъ, and ь in Russian loans; exercises match Cyrillic and Latin, read signs and headlines written for the course, and pick the Latin spelling. Cyrillic text is marked lang="uz-Cyrl" and the spelling setting leaves it alone; the interlude is printed in Cyrillic with the Latin beside it. b2-u02: unreal conditions in the present and the past (-sa edi; -gan bölsa … -ar edi and -gan bölar edi), kaşki, and question word + -sa (Kim kelsa, kelsin); settle the usual forms with the sources you can reach before writing. Qodiriy and Cholpon died in 1938: state the facts with sources, and quote only public-domain text, with our own translations. Interludes: Abdulla Qodiriy and Ötkan kunlar; Cholpon.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B2-1 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 28 · B2-2 · b2-u03, b2-u04

```text
This conversation is content batch B2-2 of the Uzbek course (Daily Uzbek): units b2-u03 and b2-u04.

Read uzbek/UZ-PROJECT.md in full, the B2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b2-u03 sets the ways of saying "although" side by side (-sa ham, -sa-da, -ganiga qaramay, -gan holda) with what each sounds like, and "as if" (xuddi … -gandek, -gan kabi). b2-u04: purpose with -gani after verbs of motion (Öqigani keldim), -iş uçun and -moq uçun, -sin deb, -maslik uçun; noun clauses with -ganligi and -işi as subject or object. Interludes: Alpomish; Katta ashula.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B2-2 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 29 · B2-3 · b2-u05, b2-u06

```text
This conversation is content batch B2-3 of the Uzbek course (Daily Uzbek): units b2-u05 and b2-u06.

Read uzbek/UZ-PROJECT.md in full, the B2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b2-u05 teaches formal and written Uzbek: -moqda, -(a)yotir, -ajak and -ur (read and recognized; written only where the register calls for them), the passive-heavy official style, letters and news. Every news text is written for the course, never copied. b2-u06: -(i)b ketmoq, -(i)b taşlamoq, -(i)b bitirmoq, -a bermoq, -a qolmoq and the polite nudge -(a)qol, and how two helpers combine; a table of examples for each, with fair accept lists where English can't show the nuance. The languages interlude gives facts with sources and ranks no language. Interludes: The languages of Uzbekistan; Kurash.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B2-3 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 30 · B2-4 · b2-u07, b2-u08

```text
This conversation is content batch B2-4 of the Uzbek course (Daily Uzbek): units b2-u07 and b2-u08.

Read uzbek/UZ-PROJECT.md in full, the B2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b2-u07 teaches the particles (-ku, -da, -u/-yu, -çi, -a, -gina with its forms after k and q, axir, hatto, faqat, na … na) through short dialogues, each with what it adds, and accepts answers generously where English can't render a particle. b2-u08: what learners hear in Tashkent (-vot- for -yap and other reductions, forms of address, Russian words in speech), taught for recognition only; written exercises still expect the standard form. Interludes: Muqimiy and Furqat; The dialects of Uzbek.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B2-4 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 31 · B2-5 · b2-u09, b2-u10, the end of B2

```text
This conversation is content batch B2-5 of the Uzbek course (Daily Uzbek): units b2-u09 and b2-u10, the end of B2.

Read uzbek/UZ-PROJECT.md in full, the B2 part and "Notes for writers" of uzbek/UZ-CURRICULUM.md, the sections of turkmen/TM-PROJECT.md and turkish/PROJECT.md the Uzbek spec points to, and the progress log. Run node scripts/uzbek/validate.mjs --vocab. Write from scratch in Uzbek, in the 2027 spelling.

For each unit write the grammar guide, the four lessons, the interlude and the unit file (UZ-PROJECT.md section 9).

Specific to this batch: b2-u09 links clauses: -gan sari (the more…), -ar ekan (as long as), -gani sababli, -gan taqdirda (in case), -magunça (unless, until). b2-u10 teaches idioms of köngil, boş, köz and til with their literal and real meanings, and traditional proverbs with our own translations and when each is said; use no idiom or proverb you can't find in a dictionary or in real Uzbek text. Interludes: Kamoliddin Behzod; Uzbek proverbs.

Set `unit` and `level` on the cards these lessons teach first, and `card` on the vocab entries. Run --batch B2-5 until clean, then --index, test.mjs and morph-test.mjs. Re-read every file. List uncertain forms in the log row. Check the hub and one lesson per unit in Chromium at 360 px, in both spellings. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes.
```

## 32 · QA-UZ-3 · Play-through of B2, final checks

```text
This conversation is QA-UZ-3 of the Uzbek course (Daily Uzbek), after B2 is written.

Read uzbek/UZ-PROJECT.md in full, uzbek/UZ-CURRICULUM.md and the whole progress log.

1. Repeat the play-through of QA-UZ-2 for every B2 lesson and fix the accept and reject lists; check every `open` exercise's model answers and criteria.
2. Full validation with --strict; every cross-link resolves; every card a lesson teaches has `unit` and `level`; the deck's 1,600 cards are all reachable in Browse.
3. The mobile and accessibility pass of QA-UZ-2 on the B2 pages, Cyrillic text included; the sitemap and pre-rendered guides include every B2 guide and interlude.
4. Update the README and UZ-PROJECT.md with what this pass taught, and list what the native review of B2 should look at first.

Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

_Phase 5 — Search pages (prompt 33)._ One last conversation adds the pages people find through search. It needs the engine's B2 forms, so it can run any time after QA-UZ-2.

## 33 · SEO-UZ · Conjugation pages, word lists and cheat sheet

```text
This conversation is SEO-UZ of the Uzbek course (Daily Uzbek).

Read uzbek/UZ-PROJECT.md in full, the progress log and the SEO-TK row of turkmen/TM-PROJECT.md's log; then scripts/turkmen/static-verbs.mjs, static-words.mjs and static-cheatsheet.mjs.

Goal: the same three things for Uzbek, built at mirror time by scripts/uzbek/static*.mjs from the data and the engine:
- uzbek/verbs/<verb>.html for the 100 most frequent verbs of the deck: key forms, notes, the card's example, and a table for every A1–B2 form of the coverage table, each linked to its guide section. Each page shows the 2027 spelling with the 1995 spelling beside it, and its title and text carry both, since most people still search the old way (o'qimoq, oʻqimoq, öqimoq). Titles like "Kelmoq conjugation in Uzbek (to come)". File names in plain letters, with no two verbs sharing an address.
- uzbek/words/: the 1,600-word deck by hundreds, each verb linked to its conjugation page.
- uzbek/grammar-cheat-sheet.html: cases, possessives, "to be", every tense, the main converbs and participles, with examples built by the engine.

Breadcrumbs, share images, sitemap entries, links from the footers, no broken links, no horizontal scroll at 390 px. Check a sample of verb tables against the cards and the native reviews' corrections. Work in the repo on main; don't create a branch, commit or push: Grégoire reviews and pushes. Finish with a row in the progress log.
```

---

**Later.** Each of these needs its own planning conversation once the course has proven itself; ask for its prompt when the time comes.

- **iPhone app** — fork `app-turkmen` into a Daily Uzbek app with the 4+ content filter, once A2 is live.
- **French edition** — as for Daily Turkmen and Daily Turkish; the pages are built on interface strings from the start, so it starts from the spec.
- **Audio** — Azure has two Uzbek neural voices, Madina and Sardor ([Microsoft](https://techcommunity.microsoft.com/t5/ai-azure-ai-services-blog/introducing-more-multilingual-ai-voices-optimized-for/ba-p/4012832)). Recordings could be generated once, stored as files and checked by the native reviewer, which would bring back `listen` exercises.
- **Cyrillic display** — a third choice in the spelling setting, once the converter has proven itself.
- **C1** — planned in `UZ-CURRICULUM.md` first, and only with a native reviewer.

**Sources:** [Uzbekistan to introduce revised Latin alphabet in April 2027](https://www.uzdaily.uz/en/uzbekistan-to-introduce-revised-latin-alphabet-in-april-2027/) (UzDaily) · [New alphabet](https://gov.uz/en/nurota/pages/yangilangan-alifbo) (gov.uz) · [Senate approves Latin alphabet changes](https://timesca.com/uzbekistan-latin-alphabet-changes-senate/) (Times of Central Asia)
