#!/usr/bin/env python3
"""CHARS-1: Martı replaces the donkey as the A1 character; Simitçi (30-day streak) and Şahmeran (500 words known well)
are unlocked by achievements. Run from the repo root: python3 "Claude outputs/chars-1/chars1_patch.py".
Every edit is an exact match that must be found exactly once, so the script stops before writing anything if a file
isn't as expected."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, "entries.json"), encoding="utf-8"))
files = {}

def load(p):
    if p not in files:
        files[p] = open(p, encoding="utf-8").read()
    return files[p]

def rep(p, old, new):
    s = load(p)
    n = s.count(old)
    if n != 1:
        sys.exit("%s: expected 1 match, found %d for: %s" % (p, n, old[:90]))
    files[p] = s.replace(old, new)

def lines_with(p, prefix):
    return [i for i, l in enumerate(load(p).split("\n")) if l.startswith(prefix)]

# ───────────── assets/js/turkish-account.js ─────────────
ACC = "assets/js/turkish-account.js"
rep(ACC,
    "  // Level characters (64×64, drawn for this course). Each one is unlocked by certifying its level, except Tekir,\n"
    "  // the starter every signed-in learner has from the first day (shown until another one is picked; never stored).\n",
    "  // Characters (64×64, drawn for this course). Tekir is the starter every signed-in learner has from the first day\n"
    "  // (shown until another one is picked; never stored). One per level is unlocked by certifying it (cefr), and two by an\n"
    "  // achievement (ach: an id of TRK.progress.achievements; tag: the short label under them in My Profile). CHARS-1: the\n"
    "  // A1 character is Martı, the seagull, in place of Nasreddin Hoca's donkey; its id stays \"a1\", so a learner who had\n"
    "  // picked the donkey now has the seagull.\n")
L = load(ACC).split("\n")
i = lines_with(ACC, '    { id: "a1", cefr: "A1", name: "Hoca\'nın Eşeği"')
if len(i) != 1 or not L[i[0] + 1].startswith('      art: "'):
    sys.exit("turkish-account.js: the A1 entry isn't where expected")
L[i[0]:i[0] + 2] = E["a1"].split("\n")
j = [k for k, l in enumerate(L) if l.startswith('    { id: "c2", cefr: "C2"')]
if len(j) != 1 or not L[j[0] + 1].rstrip().endswith('" }') or L[j[0] + 2].strip() != "];":
    sys.exit("turkish-account.js: the C2 entry isn't the last one")
L[j[0] + 1] = L[j[0] + 1].rstrip() + ","
L[j[0] + 2:j[0] + 2] = E["extra"].split("\n")
files[ACC] = "\n".join(L)
rep(ACC,
    "  // Which characters are unlocked: one per certified level (from A.summary()).\n"
    "  A.unlocked = function (summary) {\n"
    "    var out = {}; out[START] = true;\n"
    "    summary.levels.forEach(function (l) { if (l.certified) out[l.id] = true; });\n"
    "    return out;\n"
    "  };\n",
    "  // Which characters are unlocked (from A.summary()): Tekir, one per certified level, and those whose achievement\n"
    "  // is earned. An achievement character stays unlocked while it's the one picked: words known well can slip back\n"
    "  // under the mark after a lapse, and that shouldn't take Şahmeran away from a learner's name.\n"
    "  A.unlocked = function (summary) {\n"
    "    var out = {}, got = {}, mine = A.avatar(); out[START] = true;\n"
    "    summary.levels.forEach(function (l) { if (l.certified) out[l.id] = true; });\n"
    "    (summary.achievements || []).forEach(function (x) { if (x.done) got[x.id] = true; });\n"
    "    AVATARS.forEach(function (a) { if (a.ach && (got[a.ach] || a.id === mine)) out[a.id] = true; });\n"
    "    return out;\n"
    "  };\n")
rep(ACC,
    "      goal: T.progress.goal(course, settings, Date.now())\n    };\n",
    "      goal: T.progress.goal(course, settings, Date.now()),\n"
    "      achievements: T.progress.achievements(ix, course, cards, settings, Date.now())   // CHARS-1: Simitçi and Şahmeran\n    };\n")
rep(ACC,
    'if (r.error) throw new Error(/avatar/.test(r.error.message) ? "the profiles table has no avatar column yet (run the SQL update)" : r.error.message);',
    'if (r.error) throw new Error(/check constraint/.test(r.error.message) ? "the profiles table doesn\'t know this character yet (run scripts/turkish/supabase-characters.sql)"\n'
    '        : /avatar/.test(r.error.message) ? "the profiles table has no avatar column yet (run the SQL update)" : r.error.message);')

# ───────────── assets/js/turkish.js ─────────────
TJ = "assets/js/turkish.js"
rep(TJ,
    '      ["known-100", "Sağlam hafıza", "Solid memory", "Know 100 words well (reviewed at 3+ week intervals)", nKnown, 100, "∞", "c1"],\n',
    '      ["known-100", "Sağlam hafıza", "Solid memory", "Know 100 words well (reviewed at 3+ week intervals)", nKnown, 100, "∞", "c1"],\n'
    '      ["known-500", "Fil hafızası", "Elephant memory", "Know 500 words well (reviewed at 3+ week intervals)", nKnown, 500, "∞∞", "c1"],   // unlocks Şahmeran (CHARS-1)\n')

# ───────────── scripts/turkish/test.mjs ─────────────
TT = "scripts/turkish/test.mjs"
rep(TT, "  assert.equal(first.length, 32);\n", "  assert.equal(first.length, 33);\n")
rep(TT, '  assert.equal(by["words-100"].have, 1);          // one word, counted once for its two directions\n',
    '  assert.equal(by["words-100"].have, 1);          // one word, counted once for its two directions\n'
    '  assert.equal(by["known-500"].need, 500);        // Şahmeran\'s achievement (CHARS-1)\n')

# ───────────── turkish.html ─────────────
H = "turkish.html"
# achievements: the new one in the Words group, and the character an achievement unlocks
rep(H, '["Words", ["words-100", "words-500", "words-1000", "known-100", "cards-100"]]',
    '["Words", ["words-100", "words-500", "words-1000", "known-100", "known-500", "cards-100"]]')
rep(H, "      function achLi(a) {\n",
    "      // CHARS-1: the character an achievement unlocks (Simitçi, Şahmeran), where characters are offered; else null\n"
    "      function charFor(id) { return A && A.AVATARS && !NOACCT ? A.AVATARS.filter(function (c) { return c.ach === id; })[0] || null : null; }\n"
    "      function achLi(a) {\n")
rep(H, "'<span class=\"a-how\">' + esc(a.text) + \"</span>\" +",
    "'<span class=\"a-how\">' + esc(a.text) + (charFor(a.id) ? \". Unlocks \" + esc(charFor(a.id).name) + \".\" : \"\") + \"</span>\" +")
rep(H, "<span class=\"t-s\">' + esc(a.text) + \"</span></span>\";",
    "<span class=\"t-s\">' + esc(a.text) + (charFor(a.id) ? \". New character: \" + esc(charFor(a.id).name) : \"\") + \"</span></span>\";")
# the character card
rep(H, "      // ── characters: one per level, unlocked by certifying it ──\n",
    "      // ── characters: Tekir, one per level unlocked by certifying it, and two unlocked by an achievement (CHARS-1) ──\n"
    "      var charWhy = {};   // id → why that character is still locked (HTML), said when it's clicked\n"
    "      function lcFirst(t) { return t.charAt(0).toLowerCase() + t.slice(1); }\n")
rep(H, "        var open = A.unlocked(s), mine = A.avatar(), n = Object.keys(open).length;\n",
    "        var open = A.unlocked(s), mine = A.avatar(), n = Object.keys(open).length, achBy = {};\n"
    "        (s.achievements || []).forEach(function (x) { achBy[x.id] = x; });\n"
    "        charWhy = {};\n")
rep(H, "            var ok = !!open[a.id], on = ok && a.id === mine;\n",
    "            var ok = !!open[a.id], on = ok && a.id === mine, x = a.ach ? achBy[a.ach] : null;\n"
    "            var lock = a.ach ? \"Earn \" + (x ? x.tr : \"an achievement\") + \" to unlock \" + a.name + (x ? \": \" + lcFirst(x.text) : \"\") : \"Certify \" + a.cefr + \" to unlock \" + a.name;\n"
    "            if (!ok) charWhy[a.id] = !a.ach ? \"Certify <b>\" + a.cefr + \"</b> to unlock \" + (a.cefr === \"A1\" ? \"your first character\" : \"this character\") + \": finish every unit of the level.\"\n"
    "              : x ? 'Earn <b lang=\"tr\">' + esc(x.tr) + \"</b> to unlock \" + esc(a.name) + \": \" + esc(lcFirst(x.text)) + \". \" + num(x.have) + \" of \" + num(x.need) + \" so far.\" : esc(lock) + \".\";\n")
rep(H, "' title=\"' + esc(ok ? a.name + \": \" + a.blurb : \"Certify \" + a.cefr + \" to unlock \" + a.name) + '\">'",
    "' title=\"' + esc(ok ? a.name + \": \" + a.blurb : lock) + '\">'")
rep(H, "<span class=\"lv\">' + a.cefr + \"</span>\"", "<span class=\"lv\">' + esc(a.cefr || a.tag) + \"</span>\"")
rep(H, "\", locked: certify \" + a.cefr + \" to unlock\"", "\", locked: \" + esc(lcFirst(lock))")
rep(H, "if (b.getAttribute(\"aria-disabled\") === \"true\") { pf.charMsg = \"Certify <b>\" + a.cefr + \"</b> to unlock \" + (a.cefr === \"A1\" ? \"your first character\" : \"this character\") + \": finish every unit of the level.\"; renderProfile(); return; }",
    "if (b.getAttribute(\"aria-disabled\") === \"true\") { pf.charMsg = charWhy[id] || null; renderProfile(); return; }")
# the greeter: the seagull, with an eyelid, a happy eye and a wing over its eye (it was the donkey's two hooves)
rep(H, "      /* the greeter, drawn from the A1 character's artwork with eyelids, happy eyes and two hooves added:\n"
       "         it blinks, covers its eyes while a password is typed, peeks when it's shown, shakes its head at an error, hops at the end */\n",
    "      /* the greeter, drawn from the A1 character's artwork (Martı, the seagull, CHARS-1) with an eyelid, a happy eye and a wing added:\n"
    "         it blinks, covers its eye while a password is typed, peeks when it's shown, shakes its head at an error, hops at the end */\n")
rep(H, "      .cr .cr-paw { transform: translateY(42px);", "      .cr .cr-paw { transform: translateY(46px);")
rep(H, "      // The greeter: the A1 character's artwork with eyelids, happy eyes and two hooves added (see .cr in the CSS).\n",
    "      // The greeter: the A1 character's artwork (Martı, CHARS-1) with an eyelid, a happy eye and a wing added (see .cr in the CSS).\n")
s = load(H)
a = s.find("        var lid = function (x) { return '<ellipse class=\"cr-lid\"")
b = s.find("        return '<svg class=\"cr cr-bob\"", a)
if a < 0 or b < 0 or s.count("        var lid = function (x)") != 1:
    sys.exit("turkish.html: the greeter's drawing isn't where expected")
files[H] = s[:a] + (
    "        // the seagull is in profile: one eye at (30.6, 25.4), and its near wing comes up from below the circle to cover it\n"
    "        var lid = '<ellipse class=\"cr-lid\" cx=\"30.6\" cy=\"25.4\" rx=\"2.8\" ry=\"2.75\" fill=\"#fff\"/>';\n"
    "        var joy = '<path class=\"cr-joy\" d=\"M28.2 26.3q2.4-2.8 4.8 0\" fill=\"none\" stroke=\"#1d1d1f\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>';\n"
    "        var wing = '<g class=\"cr-paw\"><path d=\"M37 72C35.6 54 31 38 25.6 25c-1-2.6 1.2-4.9 3.6-3.6C38 27 47 45 55 72z\" fill=\"#9fadba\" stroke=\"#7d8a96\" stroke-width=\"1\"/>' +\n"
    "          '<path d=\"M38.5 66C37 52 33.5 40 30 31M44 66C41 53 37 42 32.6 34\" stroke=\"#8796a3\" stroke-width=\"1\" fill=\"none\" stroke-linecap=\"round\"/>' +\n"
    "          '<path d=\"M25.6 25c-1-2.6 1.2-4.9 3.6-3.6 2.6 1.6 5 3.8 7 6.4l-8.4 3.2c-.8-1.9-1.5-3.9-2.2-6z\" fill=\"#2b2f36\"/><circle cx=\"28.4\" cy=\"24\" r=\"1\" fill=\"#fff\"/></g>';\n"
) + s[b:]
rep(H, "a.art + lid(26.5) + lid(37.5) + joy(26.5) + joy(37.5) + paw(13, 24.5, 26.5) + paw(51, 39.5, 37.5) + \"</g></svg>\"",
    "a.art + lid + joy + wing + \"</g></svg>\"")

# ───────────── Supabase: the avatar column's allowed values ─────────────
SP = "scripts/turkish/supabase-profiles.sql"
rep(SP, "-- The character picked on the profile page (added 22 Oct 2026).\nalter table public.profiles add column if not exists avatar text\n  check (avatar in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2'));\n",
    "-- The character picked on the profile page (added 22 Oct 2026; Simitçi and Şahmeran added 28 Nov 2026, CHARS-1:\n"
    "-- an existing table gets them from supabase-characters.sql).\n"
    "alter table public.profiles add column if not exists avatar text\n"
    "  check (avatar in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'simitci', 'sahmeran'));\n")
SC = "scripts/turkish/supabase-characters.sql"
if os.path.exists(SC):
    sys.exit(SC + " already exists")
files[SC] = """-- Daily Turkish, CHARS-1 (28 Nov 2026): two new characters, Simitçi and Şahmeran, can be saved in profiles.avatar.
-- Supabase → SQL Editor → New query → paste → Run. Safe to run again.
-- (Martı, the new A1 character, keeps the A1 id 'a1', so it needs nothing.)

-- Drop whichever check the avatar column has now (its name depends on how it was made), then add the new list.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%avatar%'
  loop
    execute format('alter table public.profiles drop constraint %I', c);
  end loop;
end $$;

alter table public.profiles add constraint profiles_avatar_check
  check (avatar in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'simitci', 'sahmeran'));
"""

# ───────────── App Store listing: 33 achievements ─────────────
LS = "app/store/listing.md"
s = load(LS)
for old in ["(32 achievements, the reminder", "a study calendar and 32 achievements."]:
    rep(LS, old, old.replace("32", "33"))

for p, s in files.items():
    open(p, "w", encoding="utf-8").write(s)
    print("wrote", p)
