/* © 2026 Grégoire Maillard. All rights reserved. Not open source: see /LICENSE.txt */
/* Turkish A1 → C2: online profiles (TRK.account). Loaded after turkish.js on every page of the section.

   Without an account nothing changes: progress lives in this browser (turkish.js, store section 8).
   With one, the same three progress parts (course, cards, settings) are also kept in one Supabase row
   per learner (table public.profiles), so they follow the learner to other devices.

     - Sign-in: email + password (the email is confirmed once, when the profile is created), or a
       one-time link sent by email (Supabase "magic link"). "Forgot password?" emails a link that
       opens a "choose a new password" box; magic-link users can set a password the same way.
     - Sync: on load, when the page comes back into view, and a few seconds after each change.
       Each part is compared with what was last synced on this device: whichever side changed wins,
       and when both changed the two are merged (lessons, units, mistakes, flashcards and XP days are
       merged entry by entry). The row's "rev" number stops two devices from overwriting each other.
     - The Supabase library (~50 kB) is only downloaded when someone is signed in, is signing in, or opens
       My Profile, so visitors without an account don't pay for it.

   The publishable key below is meant to be public: the table's row-level security policies are what
   keep each learner's row private. Never put the secret (sb_secret_…) key here. */
(function () {
  "use strict";
  var T = window.TRK;
  if (!T) return;

  var CFG = {
    url: "https://xmbwayxoqlvhqenmiyzr.supabase.co",
    key: "sb_publishable_Xz3OM6yw0acx58SKoVFFaQ_iuQXWIxm",
    // The iPhone app ships its own copy (app/vendor, APP-9): no code downloaded at run time there.
    lib: T.app ? "/assets/js/app/supabase.js" : "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js",
    table: "profiles",       // the person: name, character, time zone (no language in it)
    progress: "enrollments", // one row per person and language: the progress (supabase-v2-multilang.sql)
    lang: T.C.LANG || "tr",  // this course's language code, a row of public.languages
    page: T.C.PREFIX + "/turkish.html",   // the French edition's hub is /fr/turkish.html (FR.md 5.4)
    pushDelay: 4000
  };
  var TOKEN_KEY = "sb-" + CFG.url.replace(/^https:\/\//, "").split(".")[0] + "-auth-token";
  var SYNC_KEY = "trk:v1:sync";
  var store = T.store;


  var A = {
    status: "off",        // off (not loaded) · loading · signed-out · signed-in · unavailable
    user: null,           // { id, email }
    profile: null,        // { display_name }
    sync: "idle",         // idle · syncing · saved · offline · error
    syncedAt: null,
    error: null,          // a message for the profile page
    sentTo: null,         // the email a sign-in link was just sent to
    sentKind: null,       // link · confirm · reset: which email was sent
    recovering: false     // signed in from a "reset password" link: ask for a new password
  };
  var client = null, libPromise = null, subs = [], applying = false, pushTimer = null, chain = Promise.resolve();

  function emit() { try { paintTab(); } catch (e) {} subs.slice().forEach(function (fn) { try { fn(A); } catch (e) { setTimeout(function () { throw e; }); } }); }
  function ls(fn) { try { return fn(window.localStorage); } catch (e) { return null; } }
  function here() { return T.t(T.app ? "account.hereApp" : "account.here"); }
  function hasToken() { return !!ls(function (s) { return s.getItem(TOKEN_KEY); }); }
  function urlHasAuth() { return /(?:^#|&)(?:access_token|error_description|error_code)=/.test(location.hash); }
  function marker() { var m = ls(function (s) { return JSON.parse(s.getItem(SYNC_KEY) || "null"); }); return m && typeof m === "object" ? m : null; }
  function setMarker(m) { ls(function (s) { if (m) s.setItem(SYNC_KEY, JSON.stringify(m)); else s.removeItem(SYNC_KEY); }); }

  // Characters (64×64, drawn for this course). Tekir is the starter every signed-in learner has from the first day
  // (shown until another one is picked; never stored). One per level is unlocked by certifying it (cefr), and two by an
  // achievement (ach: an id of TRK.progress.achievements; tag: the short label under them in My Profile). CHARS-1: the
  // A1 character is Martı, the seagull, in place of Nasreddin Hoca's donkey; its id stays "a1", so a learner who had
  // picked the donkey now has the seagull.
  // Their blurbs and tags in the learner's language are char.<id>.blurb and .tag (FR.md 9.4); the names stay Turkish.
  var START = "tekir";
  var AVATARS = [
    { id: "tekir", cefr: T.t("char.tekir.tag"), name: "Tekir", blurb: T.t("char.tekir.blurb"),
      art: "<circle cx='32' cy='32' r='32' fill='#efe7da'/><path d='M13 64c1-12 8-20 19-20s18 8 19 20z' fill='#df8f3f'/><path d='M26 64c0-8 3-14 6-14s6 6 6 14z' fill='#fbefe0'/><path d='M18 25l1-14 11 8zM46 25l-1-14-11 8z' fill='#e39a4b'/><path d='M20.5 21l.7-6.5 5 3.8zM43.5 21l-.7-6.5-5 3.8z' fill='#f4b6b0'/><ellipse cx='32' cy='31' rx='16' ry='14.5' fill='#e9a256'/><path d='M28 18.5q4 3 8 0M32 17v6M27 21.5l2 2.5M37 21.5l-2 2.5M16.5 30l4 1M16.5 34l4 0M47.5 30l-4 1M47.5 34l-4 0' stroke='#b2662a' stroke-width='1.5' fill='none' stroke-linecap='round'/><ellipse cx='32' cy='37.5' rx='7' ry='5' fill='#fbefe0'/><ellipse cx='26' cy='30' rx='2.6' ry='3' fill='#4a7a34'/><ellipse cx='38' cy='30' rx='2.6' ry='3' fill='#4a7a34'/><ellipse cx='26' cy='30.3' rx='1' ry='2.3' fill='#1f2a1a'/><ellipse cx='38' cy='30.3' rx='1' ry='2.3' fill='#1f2a1a'/><circle cx='26.8' cy='29' r='.7' fill='#fff'/><circle cx='38.8' cy='29' r='.7' fill='#fff'/><path d='M30.4 35h3.2l-1.6 1.9z' fill='#e07a7a'/><path d='M32 36.9q-1.6 2.2-3.4 1.1M32 36.9q1.6 2.2 3.4 1.1' stroke='#8a4a20' stroke-width='1.1' fill='none' stroke-linecap='round'/><path d='M24 37.5l-8-1.5M24 39l-8 1.5M40 37.5l8-1.5M40 39l8 1.5' stroke='#fff' stroke-width='.8' stroke-linecap='round' opacity='.9'/>" },
    { id: "a1", cefr: "A1", name: "Martı", blurb: T.t("char.a1.blurb"),
      art: "<circle cx='32' cy='32' r='32' fill='#cfe5f5'/><path d='M0 52c5-2 9 2 14 0s9 2 14 0 9 2 14 0 9 2 14 0 9 2 8 0v12H0z' fill='#5f9dc6'/><path d='M8 48.6h11l-1.6 2.8H9.8z' fill='#f6f3ec'/><path d='M11.6 46.2h3v2.4h-3z' fill='#c4362f'/><path d='M16 64c0-12 4-21 10-26 2.6-1.6 5.6-2.4 9-2.4s6.4.8 9 2.4c6 5 10 14 10 26z' fill='#fff'/><path d='M37.5 46c8 .5 13 7.5 14 18H34c0-8 .8-13.5 3.5-18z' fill='#9fadba'/><path d='M42 57c3.6 0 7 2.6 9 7h-10z' fill='#2b2f36'/><circle cx='46.6' cy='61.4' r='1' fill='#fff'/><circle cx='35' cy='28' r='13' fill='#fff'/><circle cx='30.6' cy='25.4' r='2.5' fill='#1d1d1f'/><circle cx='31.4' cy='24.6' r='.85' fill='#fff'/><path d='M27 20.8l6 1' stroke='#7d8a96' stroke-width='1.6' stroke-linecap='round'/><circle cx='14' cy='38.6' r='5.4' fill='none' stroke='#c97f36' stroke-width='3.8'/><g fill='#fbe7bf'><circle cx='9.4' cy='37' r='.55'/><circle cx='11' cy='42.6' r='.55'/><circle cx='16.6' cy='43' r='.55'/><circle cx='18.8' cy='37.6' r='.55'/></g><path d='M25 26.6L10.6 30.4c-1.6.4-1.6 2.4 0 2.6L25.4 33z' fill='#f2c53d'/><path d='M25.2 31.2l-14.2 1.6' stroke='#d6a525' stroke-width='.8'/><circle cx='13.6' cy='32.6' r='1.15' fill='#d9412f'/>" },
    { id: "a2", cefr: "A2", name: "Keloğlan", blurb: T.t("char.a2.blurb"),
      art: "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#f6e2bf\"/><path d=\"M12 64c1-11 9-18 20-18s19 7 20 18z\" fill=\"#f4f1ea\"/><path d=\"M12 64c1-10 6-16 13-17l3 17zM52 64c-1-10-6-16-13-17l-3 17z\" fill=\"#c4362f\"/><path d=\"M27 46h10v4c0 2-2 3-5 3s-5-1-5-3z\" fill=\"#e9b78f\"/><ellipse cx=\"15.5\" cy=\"31\" rx=\"3.5\" ry=\"5\" fill=\"#e9b78f\"/><ellipse cx=\"48.5\" cy=\"31\" rx=\"3.5\" ry=\"5\" fill=\"#e9b78f\"/><ellipse cx=\"32\" cy=\"29\" rx=\"16\" ry=\"18\" fill=\"#f2c9a1\"/><ellipse cx=\"27\" cy=\"16\" rx=\"6\" ry=\"3\" fill=\"#fff\" opacity=\".45\"/><path d=\"M23 25.5q3-2 6 0M35 25.5q3-2 6 0\" stroke=\"#5a3a24\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"26\" cy=\"30\" r=\"1.9\" fill=\"#3b2a1e\"/><circle cx=\"38\" cy=\"30\" r=\"1.9\" fill=\"#3b2a1e\"/><path d=\"M31 33q1 2.5 2 0\" stroke=\"#c98d68\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M26 38q6 5 12 0\" stroke=\"#7a3b26\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"21.5\" cy=\"35\" r=\"2.6\" fill=\"#ec9c8a\" opacity=\".6\"/><circle cx=\"42.5\" cy=\"35\" r=\"2.6\" fill=\"#ec9c8a\" opacity=\".6\"/>" },
    { id: "b1", cefr: "B1", name: "Nasreddin Hoca", blurb: T.t("char.b1.blurb"),
      art: "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#dcebd3\"/><path d=\"M10 64c1-12 10-20 22-20s21 8 22 20z\" fill=\"#3f7a52\"/><path d=\"M27 46l5 18 5-18z\" fill=\"#e9e1cf\"/><ellipse cx=\"32\" cy=\"34\" rx=\"12\" ry=\"13\" fill=\"#e7b48e\"/><path d=\"M20 35c0 11 5 20 12 20s12-9 12-20c-2 4-6 6-12 6s-10-2-12-6z\" fill=\"#f7f5f0\"/><path d=\"M25 41q7-4 14 0q-7 3-14 0z\" fill=\"#ebe6dc\"/><path d=\"M14 24c0-9 8-15 18-15s18 6 18 15c0 4-3 6-6 6H20c-3 0-6-2-6-6z\" fill=\"#fbfaf6\"/><path d=\"M17 21c4 3 9 4 15 4s11-1 15-4M15.5 26c5 2 10 3 16.5 3s11.5-1 16.5-3\" stroke=\"#d9d3c5\" stroke-width=\"1.4\" fill=\"none\"/><path d=\"M27 9.5c0-3 2.2-5 5-5s5 2 5 5c-1.5.5-3.2.8-5 .8s-3.5-.3-5-.8z\" fill=\"#3f7a52\"/><path d=\"M24.5 35q2.5-2 5 0M34.5 35q2.5-2 5 0\" stroke=\"#3b2a1e\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M24 31.5q2.5-1.5 5 0M35 31.5q2.5-1.5 5 0\" stroke=\"#f1eee6\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M30 39q2 1.5 4 0\" stroke=\"#c98d68\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/>" },
    { id: "b2", cefr: "B2", name: "Karagöz", blurb: T.t("char.b2.blurb"),
      art: "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#f5cf8c\"/><circle cx=\"32\" cy=\"32\" r=\"26\" fill=\"#f9dfa9\"/><path d=\"M14 64c2-10 9-15 18-15s16 5 18 15z\" fill=\"#2c6e8f\"/><path d=\"M26 49l6 15 6-15z\" fill=\"#e6c94e\"/><path d=\"M21 32c0-8 5-13 12-13 6 0 11 4 12 10l3 5c.6 1-.2 2-1.3 1.8L45 35c-.5 4-2 7-5 9H24c-2-3-3-7-3-12z\" fill=\"#d99b6c\"/><circle cx=\"30.5\" cy=\"42.5\" r=\"9\" fill=\"#1d1d1f\"/><path d=\"M40 41q2-1.5 4-.5\" stroke=\"#1d1d1f\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"38\" cy=\"28.5\" r=\"4.2\" fill=\"#fff\"/><circle cx=\"39.3\" cy=\"28.8\" r=\"2.2\" fill=\"#1d1d1f\"/><path d=\"M34 23.5q4-2.5 8 0\" stroke=\"#1d1d1f\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M20 22c-1-8 3-15 10-17 4-1 6 1 6 3l-1 15c-5-2-10-2-15-1z\" fill=\"#c8312d\"/><path d=\"M19.5 22.5c5-1.5 11-1 16 1l-.5 3c-5-2-10-2.5-15-1z\" fill=\"#e6c94e\"/><path d=\"M33 6c4-2 8 0 9 4\" stroke=\"#c8312d\" stroke-width=\"3\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"42.5\" cy=\"11\" r=\"2.4\" fill=\"#e6c94e\"/><circle cx=\"27\" cy=\"51\" r=\"1.6\" fill=\"#f9dfa9\"/>" },
    { id: "c1", cefr: "C1", name: "Köroğlu", blurb: T.t("char.c1.blurb"),
      art: "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#f2d6cf\"/><path d=\"M48 10l4 1-9 40-3-1z\" fill=\"#8a5a2b\"/><path d=\"M48.5 6l4.5 1.2-1 4.4-4.4-1.2z\" fill=\"#5b3a1c\"/><path d=\"M10 64c1-12 10-19 22-19s21 7 22 19z\" fill=\"#5a4636\"/><path d=\"M23 45l9 10 9-10z\" fill=\"#c23a2b\"/><path d=\"M38 52c4-3 10-3 13 1 3 4 1 10-4 11-6 1-11-3-11-7 0-2 .7-4 2-5z\" fill=\"#a9733e\"/><circle cx=\"44.5\" cy=\"57\" r=\"2\" fill=\"#5b3a1c\"/><ellipse cx=\"32\" cy=\"32\" rx=\"12\" ry=\"14\" fill=\"#d9a07a\"/><path d=\"M19 28c-1-9 5-16 13-16s14 7 13 16c-3-3-8-5-13-5s-10 2-13 5z\" fill=\"#2f2a26\"/><path d=\"M18 27c0-10 6-17 14-17s14 7 14 17c-2-5-7-8-14-8s-12 3-14 8z\" fill=\"#c23a2b\"/><path d=\"M20 22c3-2 7-3 12-3s9 1 12 3\" stroke=\"#e8b04a\" stroke-width=\"1.6\" fill=\"none\" stroke-dasharray=\"1.5 2\"/><path d=\"M44 21c3 1 5 4 4 8l-3-3z\" fill=\"#a52e22\"/><path d=\"M24.5 28.5h5M34.5 28.5h5\" stroke=\"#2f2a26\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"27\" cy=\"31.5\" r=\"1.7\" fill=\"#2f2a26\"/><circle cx=\"37\" cy=\"31.5\" r=\"1.7\" fill=\"#2f2a26\"/><path d=\"M32 33v4\" stroke=\"#b97e5c\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><path d=\"M32 38.5c-3-1.5-7-1-10 2 2-.2 4 .1 5.5 1 2-.7 3.5-1.6 4.5-3zM32 38.5c3-1.5 7-1 10 2-2-.2-4 .1-5.5 1-2-.7-3.5-1.6-4.5-3z\" fill=\"#2f2a26\"/><path d=\"M29.5 43q2.5 1 5 0\" stroke=\"#8a4a36\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"/>" },
    { id: "c2", cefr: "C2", name: "Atatürk", blurb: T.t("char.c2.blurb"),
      art: "<circle cx=\"32\" cy=\"32\" r=\"32\" fill=\"#c8102e\"/><circle cx=\"32\" cy=\"32\" r=\"29\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".3\" stroke-width=\"1\"/><path d=\"M9 64c1-9 8-14 16-15.5h14C47 50 54 55 55 64z\" fill=\"#2a2c33\"/><path d=\"M25 48.5l7 9 7-9z\" fill=\"#f3f1ec\"/><path d=\"M30.6 51l1.4 1.6 1.4-1.6 1 11h-4.8z\" fill=\"#5a1d25\"/><path d=\"M25 48.5l-3 3.5 5.5 9 4.5-4zM39 48.5l3 3.5-5.5 9-4.5-4z\" fill=\"#1d1f24\"/><path d=\"M28.3 43h7.4v6.5c0 1.4-1.7 2.3-3.7 2.3s-3.7-.9-3.7-2.3z\" fill=\"#dcae8c\"/><ellipse cx=\"20.6\" cy=\"32.5\" rx=\"2.2\" ry=\"3.6\" fill=\"#e2b694\"/><ellipse cx=\"43.4\" cy=\"32.5\" rx=\"2.2\" ry=\"3.6\" fill=\"#e2b694\"/><path d=\"M20.4 24c0 13.5 4 22.5 11.6 22.5S43.6 37.5 43.6 24z\" fill=\"#ebc3a2\"/><path d=\"M23.2 36.5c.6 1.5 1.4 2.6 2.4 3.4M40.8 36.5c-.6 1.5-1.4 2.6-2.4 3.4\" stroke=\"#d8a785\" stroke-width=\".9\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M29.6 28.9c-1.9-1-3.9-1.5-6-1.5M34.4 28.9c1.9-1 3.9-1.5 6-1.5\" stroke=\"#4a3426\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M24.4 31.4c1-1 3.6-1.1 5 0-1.4.9-3.8.9-5 0zM34.6 31.4c1.4-1.1 4-1 5 0-1.2.9-3.6.9-5 0z\" fill=\"#fff\"/><circle cx=\"27\" cy=\"31.3\" r=\"1.15\" fill=\"#3f86c9\"/><circle cx=\"37\" cy=\"31.3\" r=\"1.15\" fill=\"#3f86c9\"/><circle cx=\"27\" cy=\"31.3\" r=\".5\" fill=\"#1b2430\"/><circle cx=\"37\" cy=\"31.3\" r=\".5\" fill=\"#1b2430\"/><path d=\"M32.4 30v6.4c0 .6-.6 1.1-1.6 1.2\" stroke=\"#c48d6b\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M29.2 41.4h5.6\" stroke=\"#a5624f\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M19 24.2L18.2 10.4C25 7.4 39 7.4 45.8 10.4L45 24.2C37 22.8 27 22.8 19 24.2z\" fill=\"#38383d\"/><path d=\"M20.5 11.5q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0M19.5 16q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q1.6 -1.3 3.2 0M20 20.5q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0q2 -1.6 4 0\" stroke=\"#4a4a50\" stroke-width=\"1\" fill=\"none\" stroke-linecap=\"round\"/>" },
    { id: "simitci", ach: "streak-30", tag: T.t("char.simitci.tag"), name: "Simitçi", blurb: T.t("char.simitci.blurb"),
      art: "<circle cx='32' cy='32' r='32' fill='#fde2cf'/><path d='M11 64c1-11 9-18 21-18s20 7 21 18z' fill='#f6f3ec'/><path d='M11 64c1-10 6-16 13-17l3 17zM53 64c-1-10-6-16-13-17l-3 17z' fill='#2f5d74'/><path d='M27 45h10v4c0 2-2 3-5 3s-5-1-5-3z' fill='#d79c74'/><ellipse cx='18.8' cy='33' rx='3' ry='4.3' fill='#d79c74'/><ellipse cx='45.2' cy='33' rx='3' ry='4.3' fill='#d79c74'/><ellipse cx='32' cy='32.5' rx='13.5' ry='15' fill='#e7ae84'/><path d='M18.6 31c-.6-6.5 4.6-12.5 13.4-12.5S46 24.5 45.4 31c-1.6-3.6-5.2-6.3-13.4-6.3S20.2 27.4 18.6 31z' fill='#3b2a1e'/><path d='M23.5 27.6q3-1.8 6 0M34.5 27.6q3-1.8 6 0' stroke='#3b2a1e' stroke-width='1.5' fill='none' stroke-linecap='round'/><circle cx='26.8' cy='31.2' r='1.8' fill='#2b1e15'/><circle cx='37.2' cy='31.2' r='1.8' fill='#2b1e15'/><path d='M30.7 33.6q1.3 2.6 2.6 0' stroke='#b9784f' stroke-width='1.3' fill='none' stroke-linecap='round'/><path d='M24.5 38.6c2.2-2.6 5.4-3 7.5-1.3 2.1-1.7 5.3-1.3 7.5 1.3-2.6.7-5.3.5-7.5-.7-2.2 1.2-4.9 1.4-7.5.7z' fill='#3b2a1e'/><path d='M28.3 41.4q3.7 2.4 7.4 0' stroke='#7a3b26' stroke-width='1.4' fill='none' stroke-linecap='round'/><circle cx='22.6' cy='36' r='2.4' fill='#ec8f7c' opacity='.55'/><circle cx='41.4' cy='36' r='2.4' fill='#ec8f7c' opacity='.55'/><ellipse cx='32' cy='16.2' rx='24' ry='4.4' fill='#7d5028'/><ellipse cx='32' cy='15' rx='24' ry='4.4' fill='#b07a45'/><g fill='#c97f36'><ellipse cx='25.5' cy='10.6' rx='6.6' ry='3.3'/><ellipse cx='38.5' cy='10.6' rx='6.6' ry='3.3'/></g><g fill='#6f4320'><ellipse cx='25.5' cy='10.4' rx='2.3' ry='.95'/><ellipse cx='38.5' cy='10.4' rx='2.3' ry='.95'/></g><g fill='#d08a3e'><ellipse cx='18.5' cy='13.8' rx='6.6' ry='3.3'/><ellipse cx='32' cy='14.2' rx='6.6' ry='3.3'/><ellipse cx='45.5' cy='13.8' rx='6.6' ry='3.3'/><ellipse cx='32' cy='6.8' rx='6.6' ry='3.3'/></g><g fill='#6f4320'><ellipse cx='18.5' cy='13.6' rx='2.3' ry='.95'/><ellipse cx='32' cy='14' rx='2.3' ry='.95'/><ellipse cx='45.5' cy='13.6' rx='2.3' ry='.95'/><ellipse cx='32' cy='6.6' rx='2.3' ry='.95'/></g><g fill='#fbe7bf'><circle cx='15.5' cy='12.9' r='.5'/><circle cx='21.5' cy='12.6' r='.5'/><circle cx='18' cy='15.9' r='.5'/><circle cx='29' cy='13.2' r='.5'/><circle cx='35' cy='13' r='.5'/><circle cx='32.5' cy='16.3' r='.5'/><circle cx='42.5' cy='12.7' r='.5'/><circle cx='48.5' cy='12.9' r='.5'/><circle cx='45' cy='15.9' r='.5'/><circle cx='29' cy='5.8' r='.5'/><circle cx='35' cy='5.6' r='.5'/><circle cx='32.4' cy='8.9' r='.5'/><circle cx='23' cy='9.4' r='.5'/><circle cx='41' cy='9.5' r='.5'/></g>" },
    { id: "sahmeran", ach: "known-500", tag: T.t("char.sahmeran.tag"), name: "Şahmeran", blurb: T.t("char.sahmeran.blurb"),
      art: "<circle cx='32' cy='32' r='32' fill='#4d3373'/><circle cx='32' cy='32' r='29' fill='none' stroke='#fff' stroke-opacity='.22' stroke-width='1'/><path d='M17.5 31c0-11 6.5-17 14.5-17s14.5 6 14.5 17v17c-3 2.5-7 2.5-9.5 0V35H27v13c-2.5 2.5-6.5 2.5-9.5 0z' fill='#1f1726'/><path d='M9 64c1-11 10-17 23-17s22 6 23 17z' fill='#2f8f6c'/><path d='M15 56c5-4 11-5.5 17-5.5s12 1.5 17 5.5' stroke='#e7c25a' stroke-width='3.4' fill='none' stroke-linecap='round'/><g fill='#5bb894'><path d='M13 61a3 3 0 0 1 6 0zM21 58.6a3 3 0 0 1 6 0zM29 57.8a3 3 0 0 1 6 0zM37 58.6a3 3 0 0 1 6 0zM45 61a3 3 0 0 1 6 0z'/></g><path d='M43.5 50.5c3-4 7-4.6 9-2.4 1.6 1.8.6 4.4-2 5.2-2.6.8-5.4.2-7-.8z' fill='#2f8f6c'/><circle cx='49.5' cy='49.9' r='.9' fill='#1d1d1f'/><path d='M52.9 50.7l2.4.4M55.3 51.1l1-.8M55.3 51.1l.8 1' stroke='#d9412f' stroke-width='.8' stroke-linecap='round'/><path d='M28 43h8v5c0 1.6-1.8 2.6-4 2.6s-4-1-4-2.6z' fill='#e2ae86'/><ellipse cx='32' cy='31.5' rx='11.5' ry='13.5' fill='#f0c39c'/><path d='M20.6 29c.6-7 5.4-11 11.4-11s10.8 4 11.4 11c-3-3.6-6.6-5-11.4-5.2-4.8.2-8.4 1.6-11.4 5.2z' fill='#1f1726'/><path d='M24.6 26.3q2.6-1.5 5.2 0M34.2 26.3q2.6-1.5 5.2 0' stroke='#1f1726' stroke-width='1.2' fill='none' stroke-linecap='round'/><circle cx='27.2' cy='30.4' r='1.8' fill='#1f1726'/><circle cx='36.8' cy='30.4' r='1.8' fill='#1f1726'/><path d='M25 29.4l-1.4-.9M39 29.4l1.4-.9' stroke='#1f1726' stroke-width='1' stroke-linecap='round'/><path d='M31 33.2q1 1.8 2 0' stroke='#c98d68' stroke-width='1.1' fill='none' stroke-linecap='round'/><path d='M29.2 37.6q2.8 2.2 5.6 0q-2.8-.9-5.6 0z' fill='#c4475a'/><circle cx='23.8' cy='34.6' r='2.2' fill='#ec8f7c' opacity='.45'/><circle cx='40.2' cy='34.6' r='2.2' fill='#ec8f7c' opacity='.45'/><path d='M21.5 19.5l1.2-9 4.8 4.6 4.5-7.4 4.5 7.4 4.8-4.6 1.2 9z' fill='#e7c25a'/><path d='M21.3 19.3h21.4v2.6H21.3z' fill='#c99a2e'/><circle cx='32' cy='14.6' r='1.7' fill='#d9412f'/><circle cx='22.7' cy='10.5' r='1.1' fill='#e7c25a'/><circle cx='41.3' cy='10.5' r='1.1' fill='#e7c25a'/><circle cx='32' cy='7.6' r='1.1' fill='#e7c25a'/>" }
  ];
  var AVATAR_KEY = "trk:v1:avatar", avSeq = 0;
  function byId(id) { for (var i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return AVATARS[i]; return null; }
  A.AVATARS = AVATARS;
  // The character's picture as an <svg>, clipped to a circle. size in px; label for screen readers (none: decorative).
  A.avatarSvg = function (id, size, label) {
    var a = byId(id);
    if (!a) return "";
    var c = "trk-av" + (++avSeq);
    return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '"' + (label ? ' role="img" aria-label="' + T.esc(label) + '"' : ' aria-hidden="true"') + ' style="display:block;flex:none">' +
      '<defs><clipPath id="' + c + '"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#' + c + ')">' + a.art + "</g></svg>";
  };
  A.START = START;
  A.avatar = function () { var v = ls(function (s) { return s.getItem(AVATAR_KEY); }); return byId(v) && v !== START ? v : A.user ? START : null; };
  function setLocalAvatar(id) { ls(function (s) { if (id) s.setItem(AVATAR_KEY, id); else s.removeItem(AVATAR_KEY); }); paintTab(); }
  // Which characters are unlocked (from A.summary()): Tekir, one per certified level, and those whose achievement
  // is earned. An achievement character stays unlocked while it's the one picked: words known well can slip back
  // under the mark after a lapse, and that shouldn't take Şahmeran away from a learner's name.
  A.unlocked = function (summary) {
    var out = {}, got = {}, mine = A.avatar(); out[START] = true;
    summary.levels.forEach(function (l) { if (l.certified) out[l.id] = true; });
    (summary.achievements || []).forEach(function (x) { if (x.done) got[x.id] = true; });
    AVATARS.forEach(function (a) { if (a.ach && (got[a.ach] || a.id === mine)) out[a.id] = true; });
    return out;
  };
  // Picks a character (null: back to the initial). Saved in this browser, and in the profile when signed in.
  A.setAvatar = function (id) {
    if (id && !byId(id)) return Promise.reject(new Error(T.t("account.unknownChar")));
    if (id === START) id = null;   // the starter is the default: nothing to store
    setLocalAvatar(id || null);
    emit();
    if (!A.user || !client) return Promise.resolve();
    return client.from(CFG.table).update({ avatar: id || null }).eq("user_id", A.user.id).then(function (r) {
      if (r.error) throw new Error(/check constraint/.test(r.error.message) ? "the profiles table doesn't know this character yet (run scripts/turkish/supabase-characters.sql)"
        : /avatar/.test(r.error.message) ? "the profiles table has no avatar column yet (run the SQL update)" : r.error.message);
    });
  };
  // The header's My Profile tab shows the chosen character instead of the person icon.
  function paintTab() {
    var tab = document.getElementById("tab-profile");
    if (!tab) return;
    if (!document.getElementById("trk-av-css")) {
      var st = document.createElement("style");
      st.id = "trk-av-css";
      st.textContent = ".at-hdr .at-av{display:block;margin-right:8px;border-radius:50%;box-shadow:0 0 0 1px rgb(15 23 42 / .08)}.at-hdr .at-tab.has-av .at-gear{display:none!important}" +
        "@media (max-width:599px){.at-hdr .at-av{margin-right:0}}";
      document.head.appendChild(st);
    }
    var id = A.avatar(), old = tab.querySelector(".at-av");
    if (old) old.remove();
    tab.classList.toggle("has-av", !!id);
    if (id) {
      var span = document.createElement("span");
      span.className = "at-av";
      span.innerHTML = A.avatarSvg(id, 22);
      tab.insertBefore(span, tab.firstChild);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintTab); else paintTab();

  // A sign-in link that failed (expired or already used) comes back with #error_description=… in the URL.
  (function readLinkError() {
    if (!/(?:^#|&)error_description=/.test(location.hash)) return;
    var p = new URLSearchParams(location.hash.slice(1));
    var code = p.get("error_code") || "";
    A.error = code === "otp_expired" ? T.t("account.linkExpired")
      : T.t("account.linkFailed", { error: (p.get("error_description") || T.t("account.unknownError")).replace(/\+/g, " ") });
    history.replaceState(null, "", CFG.page + "#profile");
  })();

  // A hand-off from the sister course (HANDOFF-1): #handoff=<token_hash>, made by the course-handoff Edge Function
  // when a signed-in learner follows the header's link to the other course's site. Read and removed from the address
  // at once, before the page's own scripts (which wait for DOMContentLoaded) read the hash.
  var handoff = null, handoffPending = false;
  (function readHandoff() {
    var m = /(?:^#|&)handoff=([^&]+)/.exec(location.hash);
    if (!m) return;
    try { handoff = decodeURIComponent(m[1]); } catch (e) { handoff = null; }
    handoffPending = !!handoff;
    history.replaceState(null, "", location.pathname + location.search);
  })();

  // ── loading the library and the client ──
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = CFG.lib; s.async = true;
      s.onload = function () { window.supabase && window.supabase.createClient ? resolve() : reject(new Error(T.t("account.libMissing"))); };
      s.onerror = function () { reject(new Error(T.t("account.libFailed"))); };
      document.head.appendChild(s);
    });
    libPromise.catch(function () { libPromise = null; });
    return libPromise;
  }
  A.ensure = function () {
    if (client) return Promise.resolve(client);
    if (A.status === "off") { A.status = "loading"; emit(); }
    return loadLib().then(function () {
      if (client) return client;
      client = window.supabase.createClient(CFG.url, CFG.key, {
        auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      client.auth.onAuthStateChange(function (event, session) {
        // Supabase asks not to call it again from inside this callback: defer the work.
        setTimeout(function () { onSession(event, session); }, 0);
      });
      return client;
    }).catch(function (e) {
      A.status = "unavailable"; A.error = T.t("account.unreachable", { error: e.message, where: here() });
      emit();
      throw e;
    });
  };

  function onSession(event, session) {
    var before = A.user && A.user.id;
    if (session && session.user) {
      A.user = { id: session.user.id, email: session.user.email };
      A.status = "signed-in";
      if ((event === "SIGNED_IN" || event === "PASSWORD_RECOVERY") && /[?&]signin=1/.test(location.search)) history.replaceState(null, "", CFG.page + "#profile");
      if (event === "PASSWORD_RECOVERY") A.recovering = true;
      if (before !== A.user.id) { A.error = null; A.sentTo = null; emit(); A.syncNow(); }
      else emit();
    } else {
      if (handoffPending) return;   // a hand-off is being used (useHandoff): stay "loading" until it settles
      A.user = null; A.profile = null; A.status = "signed-out"; A.sync = "idle";
      emit();
    }
  }

  // ── signing in and out ──
  A.signIn = function (email) {
    email = String(email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.reject(new Error(T.t("account.badEmail")));
    return A.ensure().then(function (c) {
      return c.auth.signInWithOtp({ email: email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true, data: signupData() } });
    }).then(function (r) {
      if (r.error) throw new Error(/rate limit/i.test(r.error.message) ? T.t("account.tooManyLinks") : r.error.message);
      A.sentTo = email; A.sentKind = "link"; A.error = null; emit();
    });
  };

  // ── email + password ──
  var MIN_PW = 8;
  function checkEmail(email) {
    email = String(email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(T.t("account.badEmail"));
    return email;
  }
  function checkPw(pw) {
    pw = String(pw || "");
    if (pw.length < MIN_PW) throw new Error(T.t("account.pwShort", { n: MIN_PW }));
    return pw;
  }
  function authError(e) {
    var m = (e && e.message) || T.t("account.unknownError");
    if (/invalid login credentials/i.test(m)) return new Error(T.t("account.wrongPw"));
    if (/email not confirmed/i.test(m)) return new Error(T.t("account.unconfirmed"));
    if (/rate limit/i.test(m)) return new Error(T.t("account.tooManyEmails"));
    if (/same.*password|different from the old/i.test(m)) return new Error(T.t("account.samePw"));
    return new Error(m);
  }
  // Where emailed links land. The app's pages live at capacitor://localhost, which no email can open: its links
  // (confirm, reset, sign-in) go to the course on dailyturkish.app, and the learner then signs in in the app (APP-9).
  function redirectTo() { return (T.app ? "https://dailyturkish.app" : location.origin) + CFG.page + "?signin=1"; }
  // Where this device is (MAIL-2): the iPhone app, or the website on a phone or tablet, or on a computer. Saved with a
  // new account (auth.users.raw_user_meta_data.signup_platform; Supabase keeps it only when the account is created).
  function platform() {
    if (T.app) return "ios-app";
    var ua = navigator.userAgent || "";
    var ipad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;   // iPadOS presents itself as a Mac
    return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) || ipad ? "web-mobile" : "web-desktop";
  }
  // What a new account keeps of its first page: the platform, and from a French page the edition's language (FR.md 12.1:
  // a French email template can read it as .Data.locale).
  function signupData() { var d = { signup_platform: platform() }; if (T.C.EDITION === "fr") d.locale = "fr"; return d; }

  // Signs in straight away: no email, no link.
  A.signInPassword = function (email, pw) {
    try { email = checkEmail(email); if (!pw) throw new Error(T.t("account.typePw")); } catch (e) { return Promise.reject(e); }
    return A.ensure().then(function (c) { return c.auth.signInWithPassword({ email: email, password: pw }); })
      .then(function (r) { if (r.error) throw authError(r.error); A.sentTo = null; A.error = null; });
  };
  // Creates the profile. With "Confirm email" on in Supabase, one confirmation email is sent;
  // after that, email + password is all it takes.
  A.signUp = function (email, pw) {
    try { email = checkEmail(email); pw = checkPw(pw); } catch (e) { return Promise.reject(e); }
    return A.ensure().then(function (c) {
      return c.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: redirectTo(), data: signupData() } });
    }).then(function (r) {
      if (r.error) {
        if (/already registered|already exists/i.test(r.error.message)) throw new Error(T.t("account.exists"));
        throw authError(r.error);
      }
      if (r.data && r.data.session) return;                       // email confirmation is off: already signed in
      var ids = r.data && r.data.user && r.data.user.identities;
      if (ids && !ids.length) throw new Error(T.t("account.exists"));
      A.sentTo = email; A.sentKind = "confirm"; A.error = null; emit();
    });
  };
  A.resetPassword = function (email) {
    try { email = checkEmail(email); } catch (e) { return Promise.reject(e); }
    return A.ensure().then(function (c) { return c.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() }); })
      .then(function (r) { if (r.error) throw authError(r.error); A.sentTo = email; A.sentKind = "reset"; A.error = null; emit(); });
  };
  // Sets or changes the password of the signed-in learner (also after a reset link).
  A.setPassword = function (pw) {
    try { pw = checkPw(pw); } catch (e) { return Promise.reject(e); }
    if (!A.user) return Promise.reject(new Error(T.t("account.notSignedIn")));
    return client.auth.updateUser({ password: pw }).then(function (r) {
      if (r.error) throw authError(r.error);
      A.recovering = false; emit();
    });
  };
  // Signing out saves what's left to save, then clears this browser, so the next person starts fresh.
  A.signOut = function () {
    if (!client) return Promise.resolve();
    clearTimeout(pushTimer);
    return queue(push).catch(function () {}).then(function () { return client.auth.signOut(); }).then(function () {
      setMarker(null); setLocalAvatar(null);
      applying = true; try { store.reset(); } finally { applying = false; }
      A.syncedAt = null; A.recovering = false;
      emit();
    });
  };
  A.setName = function (name) {
    name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name) return Promise.reject(new Error(T.t("account.typeName")));
    if (!A.user) return Promise.reject(new Error(T.t("account.notSignedIn")));
    return client.from(CFG.table).update({ display_name: name }).eq("user_id", A.user.id).select("display_name").then(function (r) {
      if (r.error) throw new Error(r.error.message);
      if (!r.data || !r.data.length) throw new Error(T.t("account.noProfile") + " " + T.t(T.app ? "account.noProfileApp" : "account.noProfileReload"));
      A.profile = A.profile || {}; A.profile.display_name = name; emit();
    });
  };
  // Deletes the sign-in, the profile and the online progress (the delete_my_account() function in Supabase).
  A.deleteAccount = function () {
    if (!A.user) return Promise.resolve();
    clearTimeout(pushTimer);
    return client.rpc("delete_my_account").then(function (r) {
      if (r.error) throw new Error(r.error.message);
      return client.auth.signOut({ scope: "local" });
    }).then(function () {
      setMarker(null); setLocalAvatar(null);
      applying = true; try { store.reset(); } finally { applying = false; }
      emit();
    });
  };

  // ── merging two copies of the progress ──
  function isObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function emptyCourse(c) { return !c || (!Object.keys(c.lessons || {}).length && !Object.keys(c.units || {}).length && !(c.xp && c.xp.total)); }
  function emptyCards(c) { return !c || !Object.keys(c.cards || {}).length; }
  // Merging (COMPAT-1): the course script's, shared with "Combine" when a file is imported. It keeps fields
  // this version doesn't know, so a newer device's data isn't lost when an older one syncs.
  function mergeCourse(a, b, now) { return T.progress.mergeCourse(a, b, now); }
  function mergeCards(a, b, now) { return T.progress.mergeCards(a, b, now); }

  // ── what the profile page and the profiles row show ──
  // ix is the course index (T.data.index()); course and cards default to this browser's progress.
  A.summary = function (ix, course, cards, settings) {
    course = course || store.course(); cards = cards || store.cards(); settings = settings || store.settings();
    var f = T.path.flatten(ix), done = function (l) { return !!course.lessons[l.id]; };
    var ready = f.units.filter(function (u) { return u.status === "ready"; });
    var unitsDone = ready.filter(function (u) { return T.path.unitDone(ix, course, u.id); });
    var words = {}, known = {};
    Object.keys(cards.cards).forEach(function (k) {
      var s = cards.cards[k], id = k.split(":")[0];
      if (s.ivl > 0) words[id] = true;                 // graduated from learning at least once
      if (s.ivl >= T.C.SRS.mature) known[id] = true;   // reviewed at 21+ day intervals: known well
    });
    var levels = ix.levels.map(function (lv) {
      var total = lv.units.length, written = lv.units.filter(function (u) { return u.status === "ready"; }).length;
      var d = lv.units.filter(function (u) { return T.path.unitDone(ix, course, u.id); }).length;
      return { id: lv.id, cefr: lv.cefr, title: lv.title, total: total, written: written, done: d, certified: total > 0 && written === total && d === total };
    });
    var certified = null;
    for (var i = 0; i < levels.length && levels[i].certified; i++) certified = levels[i];
    var working = levels[certified ? levels.indexOf(certified) + 1 : 0] || null;
    var active = {};
    Object.keys(course.xp.days).forEach(function (d) { if (course.xp.days[d] > 0) active[d] = true; });
    Object.keys(cards.days).forEach(function (d) { var x = cards.days[d]; if ((x["new"] || 0) + (x.reviews || 0) > 0) active[d] = true; });
    var countRead = function (k) { return ready.filter(function (u) { return course.units[u.id] && course.units[u.id][k]; }).length; };
    return {
      xp: course.xp.total,
      lessons: { done: f.lessons.filter(done).length, written: f.lessons.length },
      units: { done: unitsDone.length, written: ready.length, all: f.units.length,
               mastered: ready.filter(function (u) { return course.units[u.id] && course.units[u.id].reviewed; }).length },
      words: { learned: Object.keys(words).length, known: Object.keys(known).length, total: (ix.flashcards && ix.flashcards.count) || 0 },
      guides: countRead("guide"), interludes: countRead("culture"),
      levels: levels, certified: certified, working: working,
      level: certified ? certified.cefr + " certified" : "Pre-A1",
      daysActive: Object.keys(active).length,
      streak: T.progress.streak(course, settings, Date.now()),
      goal: T.progress.goal(course, settings, Date.now()),
      achievements: T.progress.achievements(ix, course, cards, settings, Date.now())   // CHARS-1: Simitçi and Şahmeran
    };
  };
  function columns(local) {
    return T.data.index().then(function (ix) {
      var s = A.summary(ix, local.course, local.cards, local.settings);
      return { xp: s.xp, lessons_done: s.lessons.done, words_learned: s.words.learned, level: s.level };
    }).catch(function () { return { xp: local.course.xp.total }; });
  }

  // ── syncing ──
  // The French flashcard schedules online (FR.md 8.2): app 1.2 and older read the cards column with the English pair only
  // and write it back without the keys they don't know, so the French pair (tr-fr, fr-tr) lives in a column of its own,
  // enrollments.cards_fr ({ schema: 1, updated, cards }), which they never select. The cards column keeps the English
  // pair, the days and every other field. In the browser and the export file the four directions are one map: split
  // when writing, joined when reading. Without that column (scripts/turkish/supabase-fr.sql not run yet: the row has no
  // cards_fr key), or while it is still empty, the French schedules stay in this browser.
  var FR_CARD = /:(?:tr-fr|fr-tr)$/;
  // (Fields keep their order, so a copy that didn't change still reads the same as JSON.)
  function splitCards(c) {
    var en = {}, fr = {}, mine = {};
    Object.keys(c.cards || {}).forEach(function (k) { if (FR_CARD.test(k)) fr[k] = c.cards[k]; else mine[k] = c.cards[k]; });
    Object.keys(c).forEach(function (k) { en[k] = k === "cards" ? mine : c[k]; });
    return { en: en, fr: { schema: 1, updated: c.updated, cards: fr } };
  }
  // The online cards and French cards as one copy; withTime: the French copy's own time counts (it came from the row).
  function joinCards(en, fr, withTime) {
    if (!en || typeof en !== "object") return en;
    var out = {}, all = {}, fc = (fr && fr.cards) || {};
    Object.keys(en.cards || {}).forEach(function (k) { if (!FR_CARD.test(k)) all[k] = en.cards[k]; });
    Object.keys(fc).forEach(function (k) { if (FR_CARD.test(k)) all[k] = fc[k]; });
    Object.keys(en).forEach(function (k) { out[k] = k === "cards" ? all : en[k]; });
    if (withTime && fr && typeof fr.updated === "string" && (!out.updated || fr.updated > out.updated)) out.updated = fr.updated;
    return out;
  }
  A.splitCards = splitCards; A.joinCards = joinCards;   // for scripts/turkish/test.mjs
  function queue(fn) { var p = chain.then(fn, fn); chain = p.catch(function () {}); return p; }
  function snapshot() { var d = store.exportData(Date.now()); return { course: d.course, cards: d.cards, settings: d.settings }; }
  function markFor(rev, parts) { return { user: A.user.id, rev: rev, course: parts.course.updated, cards: parts.cards.updated, settings: JSON.stringify(parts.settings) }; }
  function changedParts(local, m) {
    return {
      course: !m || local.course.updated !== m.course,
      cards: !m || local.cards.updated !== m.cards,
      settings: !m || JSON.stringify(local.settings) !== m.settings
    };
  }
  function apply(parts) {
    var cur = snapshot();
    if (JSON.stringify(cur) === JSON.stringify(parts)) return { ok: true, errors: [] };
    applying = true;
    try {
      return store.importData({ app: T.C.APP, schema: 1, exported: T.iso(Date.now()), course: parts.course, cards: parts.cards, settings: parts.settings });
    } finally { applying = false; }
  }
  function fail(e) {
    A.sync = navigator.onLine === false || /fetch|network/i.test(String(e && e.message)) ? "offline" : "error";
    A.error = A.sync === "error" ? T.t("account.saveFailed", { error: e && e.message || T.t("account.unknownError"), where: here() }) : null;
    emit();
  }

  // Full sync: read the row, decide part by part, write back what's needed. Retries once on a conflict.
  function fullSync(attempt) {
    if (!A.user || !client) return Promise.resolve();
    A.sync = "syncing"; emit();
    var uid = A.user.id;
    // 1. The person (profiles). The row is made at sign-up by a trigger; made here too if it's missing.
    return client.from(CFG.table).select("user_id, display_name, avatar, timezone, ui_locale").eq("user_id", uid).maybeSingle().then(function (p) {
      if (p.error) throw new Error(p.error.message);
      if (!A.user || A.user.id !== uid) return;
      var prof = p.data;
      A.profile = { display_name: prof ? prof.display_name : null };
      var made = prof ? Promise.resolve() : client.from(CFG.table).upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true }).then(function (w) { if (w.error) throw new Error(w.error.message); });
      return made.then(function () {
        syncAvatar(prof || { user_id: uid, avatar: null });
        syncPerson(prof || { user_id: uid });
        // 2. The progress in this language (enrollments).
        return client.from(CFG.progress).select("*").eq("user_id", uid).eq("lang", CFG.lang).maybeSingle();
      }).then(function (r) { return mergeRow(r, uid, attempt); });
    }).then(function () {
      if (A.user && A.user.id === uid) { A.sync = "saved"; A.syncedAt = Date.now(); A.error = null; emit(); flushExtras(); }
    });
  }
  function mergeRow(r, uid, attempt) {
      if (r.error) throw new Error(r.error.message);
      if (!A.user || A.user.id !== uid) return;
      var row = r.data, local = snapshot(), m = marker();
      if (m && m.user !== uid) m = null;
      if (!row) {   // first time in this language: this browser's progress becomes the enrollment's
        return columns(local).then(function (cols) {
          var ins = Object.assign({ user_id: uid, lang: CFG.lang, course: local.course, cards: splitCards(local.cards).en, settings: local.settings, rev: 1, last_active_at: new Date().toISOString() }, cols);
          return client.from(CFG.progress).insert(ins).then(function (w) {
            if (w.error) { if (w.error.code === "23505" && !attempt) return fullSync(1); throw new Error(w.error.message); }
            setMarker(markFor(1, local));
          });
        });
      }
      // the French schedules: the row's (FR.md 8.2), or this browser's while the row has none to give
      var frCol = Object.prototype.hasOwnProperty.call(row, "cards_fr"), frRow = frCol && row.cards_fr && typeof row.cards_fr === "object";
      var remote = { course: row.course, cards: joinCards(row.cards, frRow ? row.cards_fr : splitCards(local.cards).fr, frRow), settings: row.settings };
      var lc = changedParts(local, m), now = Date.now(), result = {};
      var remoteChanged = function (k) { return !m || (k === "settings" ? JSON.stringify(remote.settings) !== m.settings : !remote[k] || remote[k].updated !== m[k]); };
      ["course", "cards", "settings"].forEach(function (k) {
        if (!remote[k]) { result[k] = local[k]; return; }
        if (!lc[k]) { result[k] = remote[k]; return; }
        if (!remoteChanged(k)) { result[k] = local[k]; return; }
        // both changed (or first sync on this device)
        if (k === "course") result[k] = emptyCourse(local.course) ? remote.course : emptyCourse(remote.course) ? local.course : mergeCourse(local.course, remote.course, now);
        else if (k === "cards") result[k] = emptyCards(local.cards) ? remote.cards : emptyCards(remote.cards) ? local.cards : mergeCards(local.cards, remote.cards, now);
        else result[k] = m ? local.settings : remote.settings;   // first sync on a device: the profile's settings
      });
      var got = apply(result);
      // Refused only when the online copy comes from a newer version (schema above 1) or isn't progress at all:
      // nothing is written then, so the newer copy stays as it is until this device is updated (COMPAT-1).
      if (!got.ok) throw new Error(T.t(got.errors[0] === T.progress.NEWER ? (T.app ? "account.newerApp" : "account.newer") : "account.unreadable"));
      result = snapshot();   // what the store actually holds (repaired and pruned)
      var parts = splitCards(result.cards);
      var same = JSON.stringify(result) === JSON.stringify(remote) && !(frCol && !frRow && Object.keys(parts.fr.cards).length);
      if (same) { setMarker(markFor(row.rev, result)); return; }
      return columns(result).then(function (cols) {
        var stamp = new Date().toISOString();
        var upd = Object.assign({ course: result.course, cards: parts.en, settings: result.settings, rev: row.rev + 1, updated_at: stamp, last_active_at: stamp }, cols);
        if (frCol) upd.cards_fr = parts.fr;
        return client.from(CFG.progress).update(upd).eq("user_id", uid).eq("lang", CFG.lang).eq("rev", row.rev).select("rev").then(function (w) {
          if (w.error) throw new Error(w.error.message);
          if (!w.data || !w.data.length) { if (!attempt) return fullSync(1); throw new Error(T.t("account.conflict")); }
          setMarker(markFor(row.rev + 1, result));
        });
      });
  }
  // Time zone and language of the device, so streaks and reminders follow the learner's own days. Filled once; the
  // language is rewritten when the learner picks the other edition with the switch (FR.md 12.1).
  function syncPerson(prof) {
    var upd = {};
    try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (!prof.timezone && tz && tz.length <= 64) upd.timezone = tz; } catch (e) {}
    var m = /^([a-z]{2})(?:-([a-z]{2}))?/i.exec(navigator.language || "");
    // the language chosen with the switch (FR.md 12.1: course-i18n.js, shared by both courses), else, once, the device's
    var chosen = window.CourseI18n && window.CourseI18n.uiLocale ? window.CourseI18n.uiLocale({ key: "trk:v1:edition", edition: T.C.EDITION, current: prof.ui_locale }) : null;
    if (chosen) upd.ui_locale = chosen;
    else if (!prof.ui_locale && m) upd.ui_locale = m[1].toLowerCase() + (m[2] ? "-" + m[2].toUpperCase() : "");
    if (Object.keys(upd).length) client.from(CFG.table).update(upd).eq("user_id", prof.user_id).then(function () {}, function () {});
    markSeen(prof.user_id);
  }
  // When the profile was last used in the app and on the website (profiles.last_app_at / last_web_at, MAIL-2):
  // one small write at most every 6 hours per device. Ignored if the columns don't exist yet.
  function markSeen(uid) {
    var col = T.app ? "last_app_at" : "last_web_at", key = "trk:account:seen:" + uid, now = Date.now(), last = 0;
    try { last = +localStorage.getItem(key) || 0; } catch (e) {}
    if (now - last < 6 * 3600 * 1000) return;
    var upd = {}; upd[col] = new Date(now).toISOString();
    client.from(CFG.table).update(upd).eq("user_id", uid).then(function (w) {
      if (!w.error) try { localStorage.setItem(key, String(now)); } catch (e) {}
    }, function () {});
  }

  // ── activity, exercise statistics, reports ──
  // activity_days: the last two weeks of the progress's own day logs (XP per day, new cards and reviews per day),
  // written as absolute values, so sending them twice, or from two devices, changes nothing.
  var sentDays = "";
  function pushActivity() {
    if (!A.user || !client) return;
    var d = snapshot(), xd = (d.course.xp && d.course.xp.days) || {}, cd = d.cards.days || {}, uid = A.user.id;
    var since = T.iso(Date.now() - 14 * 864e5).slice(0, 10), days = {};
    Object.keys(xd).concat(Object.keys(cd)).forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= since) days[k] = true; });
    var rows = Object.keys(days).sort().map(function (k) {
      var c = cd[k] || {};
      return { user_id: uid, lang: CFG.lang, day: k, xp: Math.max(0, Math.round(xd[k] || 0)), new_cards: Math.max(0, c["new"] || 0), reviews: Math.max(0, c.reviews || 0) };
    }).filter(function (x) { return x.xp || x.new_cards || x.reviews; });
    var key = JSON.stringify(rows);
    if (!rows.length || key === sentDays) return;
    client.from("activity_days").upsert(rows, { onConflict: "user_id,lang,day" }).then(function (w) { if (!w.error) sentDays = key; }, function () {});
  }
  // item_stats: first tries at each exercise, sent in batches (anonymous: the table has no user in it).
  var attempts = [];
  A.recordAttempt = function (id, ok) {
    if (!A.user || !id || !/^[a-z0-9-]{1,80}$/.test(id)) return;
    attempts.push({ id: id, ok: !!ok });
    if (attempts.length >= 200) flushAttempts();
  };
  function flushAttempts() {
    if (!A.user || !client || !attempts.length) return;
    var batch = attempts.splice(0, 200);
    client.rpc("record_attempts", { p_lang: CFG.lang, items: batch }).then(function (r) { if (r.error && !/sign in/.test(r.error.message)) attempts = batch.concat(attempts).slice(0, 400); }, function () { attempts = batch.concat(attempts).slice(0, 400); });
  }
  function flushExtras() { pushActivity(); flushAttempts(); }
  // feedback: "report a mistake". kind: typo · wrong-answer · audio · other. Needs a profile.
  A.report = function (o) {
    o = o || {};
    if (!A.user || !client) return Promise.reject(new Error(T.t("account.reportSignIn")));
    var msg = String(o.message || "").trim().slice(0, 2000);
    if (!msg) return Promise.reject(new Error(T.t("account.reportEmpty")));
    var kind = ["typo", "wrong-answer", "audio", "other"].indexOf(o.kind) >= 0 ? o.kind : "other";
    return client.from("feedback").insert({ user_id: A.user.id, lang: CFG.lang, item_id: o.itemId ? String(o.itemId).slice(0, 80) : null, kind: kind, message: msg, page: (location.pathname + location.search).slice(0, 200) }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
    });
  };
  // The character: the profile's choice wins; a choice made before signing in is saved to the profile.
  // (Skipped when the table has no avatar column yet.)
  function syncAvatar(row) {
    if (!("avatar" in row)) return;
    var mine = A.avatar();
    if (mine === START) mine = null;
    if (row.avatar && byId(row.avatar) && row.avatar !== START) { if (row.avatar !== mine) setLocalAvatar(row.avatar); }
    else if (mine) client.from(CFG.table).update({ avatar: mine }).eq("user_id", row.user_id).then(function () {});
  }
  // Push: send only the parts changed since the last sync, if nobody else wrote in between.
  function push() {
    if (!A.user || !client) return Promise.resolve();
    var m = marker(), uid = A.user.id;
    if (!m || m.user !== uid) return fullSync(0);
    var local = snapshot(), ch = changedParts(local, m);
    if (!ch.course && !ch.cards && !ch.settings) return Promise.resolve();
    A.sync = "syncing"; emit();
    return columns(local).then(function (cols) {
      var stamp = new Date().toISOString();
      var upd = Object.assign({ rev: m.rev + 1, updated_at: stamp, last_active_at: stamp }, cols);
      ["course", "cards", "settings"].forEach(function (k) { if (ch[k]) upd[k] = local[k]; });
      return client.from(CFG.progress).update(upd).eq("user_id", uid).eq("lang", CFG.lang).eq("rev", m.rev).select("rev");
    }).then(function (w) {
      if (w.error) throw new Error(w.error.message);
      if (!w.data || !w.data.length) return fullSync(0);   // changed elsewhere: merge
      setMarker(markFor(m.rev + 1, local));
      A.sync = "saved"; A.syncedAt = Date.now(); A.error = null; emit(); flushExtras();
    });
  }
  A.syncNow = function () { clearTimeout(pushTimer); return queue(function () { return fullSync(0); }).catch(fail); };
  function schedulePush() {
    if (applying || !A.user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { queue(push).catch(fail); }, CFG.pushDelay);
  }
  A.onChange = function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; };

  store.onChange(schedulePush);
  document.addEventListener("visibilitychange", function () {
    if (!A.user) return;
    if (document.hidden) { if (pushTimer) { clearTimeout(pushTimer); queue(push).catch(fail); } flushAttempts(); }
    else A.syncNow();
  });
  window.addEventListener("online", function () { if (A.user) A.syncNow(); });

  // The iPhone app (TRK.app): profiles work there too since APP-9 (APP-3 had them off), signing in with email and
  // password. Emailed links open dailyturkish.app (redirectTo), so the pages offer no "email me a sign-in link" in the app.
  A.linksOpenWebsite = !!T.app;

  // ── Google and Apple (SEO-9) ──
  // THE SWITCH: list "google" and/or "apple" once that provider is set up in Supabase (Authentication › Sign In /
  // Providers; steps in PROJECT.md 3, Online profiles). Empty: no button anywhere. The website only: in the app, a
  // Google button would also require Sign in with Apple (App Store guideline 4.8) and a way back into the app.
  var OAUTH = [];
  A.providers = T.app ? [] : OAUTH.filter(function (p) { return p === "google" || p === "apple"; });
  // Leaves for Google or Apple, which send the learner back to the course page signed in (redirectTo: the same
  // address as the emailed links, so it is already among Supabase's redirect URLs). A new account made this way has
  // no signup_platform (Supabase takes user data only from signUp and signInWithOtp).
  A.signInWith = function (provider) {
    if (A.providers.indexOf(provider) < 0) return Promise.reject(new Error(T.t("account.noProvider")));
    return A.ensure().then(function (c) { return c.auth.signInWithOAuth({ provider: provider, options: { redirectTo: redirectTo() } }); })
      .then(function (r) { if (r && r.error) throw authError(r.error); });
  };

  // ── "Keep what you've learned" (SEO-9): after a finished lesson or flashcard session, signed out ──
  // A.nudge(el, { xp, streak, cards }) fills el with a small card inviting the learner to create a free account
  // (it links to the course page's sign-in dialog, #signup), and keeps it hidden while someone is signed in or being
  // signed in, in the app, and for 14 days after "Not now" (localStorage "trk:nudge:hide", outside the progress).
  var NUDGE_KEY = "trk:nudge:hide", NUDGE_DAYS = 14;
  A.nudge = function (el, o) {
    if (!el || T.app || A.disabled) return;
    o = o || {};
    var hidden = function () { var t = +ls(function (s) { return s.getItem(NUDGE_KEY); }); return t > 0 && Date.now() - t < NUDGE_DAYS * 864e5; };
    if (hidden()) return;
    if (!document.getElementById("trk-nudge-css")) {
      var st = document.createElement("style");
      st.id = "trk-nudge-css";
      st.textContent = ".trk-nudge{margin:18px auto 4px;max-width:30rem;padding:14px 16px 10px;border:1px solid rgb(40 122 158 / 35%);border-radius:12px;background:var(--blue-tint,#eef5f8);text-align:left}" +
        ".trk-nudge-t{margin:0 0 4px;font-size:15.5px;font-weight:650;line-height:1.35;color:var(--ink,#242424)}" +
        ".trk-nudge-p{margin:0 0 8px;font-size:14px;line-height:1.5;color:var(--body,#4a4a48)}" +
        ".trk-nudge-b{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px}" +
        ".trk-nudge-x{min-height:44px;padding:0 4px;border:0;background:none;font:inherit;font-size:13.5px;color:var(--muted,#6f6f6f);text-decoration:underline;cursor:pointer}" +
        ".trk-nudge-x:hover{color:var(--ink,#242424)}";
      document.head.appendChild(st);
    }
    // what is kept in this browser only: the XP, the streak (from 2 days), or else the flashcards, or the progress
    var what = o.xp > 0 ? (o.streak > 1 ? "xpStreak" : "xp") : o.streak > 1 ? "streak" : o.cards > 0 ? "cards" : "none";
    el.className = "trk-nudge";
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", T.t("account.nudge.label"));
    el.innerHTML = '<p class="trk-nudge-t">' + T.esc(T.t("account.nudge.title")) + "</p>" +
      '<p class="trk-nudge-p">' + T.t("account.nudge." + what + ".html", { xp: o.xp, n: o.streak }) + "</p>" +
      '<div class="trk-nudge-b"><a class="btn primary" href="' + T.C.PAGES.hub + '#signup">' + T.esc(T.t("account.nudge.create")) + "</a>" +
      '<button type="button" class="trk-nudge-x">' + T.esc(T.t("account.nudge.notNow")) + "</button></div>";
    var paint = function () { el.hidden = !!A.user || !(A.status === "off" || A.status === "signed-out") || hidden(); };
    el.querySelector(".trk-nudge-x").addEventListener("click", function () {
      ls(function (s) { s.setItem(NUDGE_KEY, String(Date.now())); });
      el.hidden = true;
    });
    paint();
    if (nudgeOff) nudgeOff();   // a page redraws its end screen: follow the new card only
    nudgeOff = A.onChange(paint);
  };
  var nudgeOff = null;

  // ── the hand-off to the sister course (HANDOFF-1) ──
  // dailyturkish.app and dailyturkmen.app use the same accounts, but a browser keeps each site's sign-in apart. When a
  // signed-in learner clicks the header's link to the other course (a.at-sis, or any link marked data-handoff), this
  // asks the course-handoff Edge Function (scripts/turkish/supabase-course-handoff.ts) for a single-use sign-in token
  // and opens the other site with #handoff=<token>; that site signs in with it: a session of its own, so the two sites
  // never share a refresh token. Signed out, in the app, with a modifier key (new tab) or if anything fails, the link
  // just opens as it is. The token is in the hash, so it never reaches a server log or Google Analytics.
  var SISTER_HOSTS = ["dailyturkish.app", "dailyturkmen.app", "gregoiremaillard.com", "www.gregoiremaillard.com"];
  var HANDOFF_FN = "course-handoff", HANDOFF_WAIT = 4000;
  function sisterLink(a) {
    return !!a && SISTER_HOSTS.indexOf(a.hostname) >= 0 && a.hostname !== location.hostname && /^https:$/.test(a.protocol);
  }
  if (!T.app) document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest("a.at-sis[href], a[data-handoff][href]") : null;
    if (!sisterLink(a) || a.target === "_blank" || !client || !A.user) return;
    e.preventDefault();
    var base = a.href.split("#")[0], hash = a.hash, gone = false;
    function go(token) {
      if (gone) return; gone = true;
      location.href = base + (token ? "#handoff=" + encodeURIComponent(token) : hash);
    }
    setTimeout(function () { go(null); }, HANDOFF_WAIT);   // never keep the learner waiting on a slow answer
    client.functions.invoke(HANDOFF_FN, { body: {} }).then(function (r) {
      go(r && !r.error && r.data && typeof r.data.token_hash === "string" ? r.data.token_hash : null);
    }, function () { go(null); });
  });
  function useHandoff(c) {
    var t = handoff; handoff = null;
    if (!t) return;
    function settle() {
      if (!handoffPending) return;
      handoffPending = false;
      if (!A.user) onSession("SIGNED_OUT", null);
    }
    c.auth.getSession().then(function (r) {
      if (r && r.data && r.data.session) return null;   // already signed in on this site: keep that account
      return c.auth.verifyOtp({ token_hash: t, type: "magiclink" });
    }).then(function (r) {
      // success: Supabase reports SIGNED_IN to onSession; give it a moment before settling
      setTimeout(settle, r && !r.error ? 1500 : 0);
    }, settle);
  }

  T.account = A;
  // Only download the library when it's needed: someone is signed in, or arriving from a sign-in link.
  if (!A.disabled && (hasToken() || urlHasAuth() || handoff)) A.ensure().then(useHandoff, function () { handoffPending = false; });
  else { handoff = null; handoffPending = false; }
})();
