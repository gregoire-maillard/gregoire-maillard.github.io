# FR-A1-2, reused in FR-A1-3, FR-A1-4 and FR-A2-1 (turkish/FR.md 20). Needs Python Playwright and Chromium; run where the repo can be served (the cloud workspace), e.g. REPO=/path/to/copy python3 play.py a1-u04-l03
# Plays French lessons of Daily Turkish in Chromium (Playwright) at 360 px, reading the DOM and the lesson JSON.
# Usage: python3 play.py <lesson-id> [<lesson-id>...]; plan below says which exercise gets a French variant or a wrong answer.
import json, re, sys, os, threading, http.server, functools, unicodedata
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("REPO", "/home/claude/repo")   # a copy of the repo with the French pages (pages.mjs) and fr/index.json up to date
OUT = os.environ.get("OUT", "/home/claude/build/shots")
os.makedirs(OUT, exist_ok=True)

PLAN = {
    "a2-u01-l01": {"variant": {"e11": "Elif a cuisiné hier soir.", "e09": ["Yemek", "pişirdim", "Can", "da", "evi", "temizledi"]},
                   "wrong": [("e07", "Ayşe dormait beaucoup hier."), ("e06", "Dün sinemaya gittiyiz."), ("e13", 1), ("e02", 1)]},
    "a2-u02-l04": {"variant": {"e10": "Il était une fois un pauvre homme.", "e03": "Tiens, il a neigé !", "e09": ["Keloğlan", "est", "très", "intelligent"]},
                   "wrong": [("e13", "Bir gün Keloğlan zengin oldu."), ("e07", "Elif İstanbul'a gitti."), ("e01", 1), ("e14", 1)]},
    "a2-u03-l04": {"variant": {"e09": "Tu fais quoi ce soir ?", "e04": "Peut-être que j’irai au Canada l’année prochaine.", "e14": "Le train part dans trente minutes.", "e08": ["Yarın", "belki", "gelmeyeceğim"]},
                   "wrong": [("e12", "Bu akşam evdeyeceğim."), ("e03", "Geçen hafta Kapadokya'ya gidiyoruz."), ("e01", 1)]},
    "a2-u01-l01#2": {"variant": {"e11": "Elif a cuisiné hier soir."}, "wrong": [("e07", "Ayşe dormait beaucoup hier.")]},
    "a2-u02-l04#2": {"variant": {"e03": "Tiens, il a neigé !"}, "wrong": [("e13", "Bir gün Keloğlan zengin oldu."), ("e10", "Il était une fois une femme pauvre.")]},
    "a2-u03-l04#2": {"variant": {"e14": "Le train part dans trente minutes.", "e04": "Peut-être que j’irai au Canada l’année prochaine."}, "wrong": [("e09", "Qu’est-ce que vous faites ce soir ?")]},

}

INIT = r"""
(() => {
  const voice = { name: 'Yelda', lang: 'tr-TR', voiceURI: 'test-tr', default: true, localService: true };
  window.__said = [];
  const ss = { getVoices: () => [voice], speak(u) { window.__said.push(u.text); setTimeout(() => { try { u.onend && u.onend({}); } catch (e) {} }, 5); },
    cancel() {}, pause() {}, resume() {}, speaking: false, pending: false, paused: false, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null };
  Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.onend = null;
    this.addEventListener = (ev, f) => { if (ev === 'end') this.onend = f; }; this.removeEventListener = () => {}; };
  try {
    localStorage.setItem('trk:v1:settings', JSON.stringify({ schema: 1, dailyGoal: 20, newPerDay: 15, reviewsPerDay: 200, directions: ['tr-en', 'en-tr'], dayStartHour: 4,
      tts: true, ttsRate: 0.9, keyboardBar: true, unlockAll: true, onlyTaughtWords: false }));
  } catch (e) {}
})();
"""

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

def plain(s):
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", s)
    s = s.replace("**", "").replace("*", "").replace("`", "")
    return norm(s)

def norm(s):
    s = unicodedata.normalize("NFC", s)
    s = re.sub(r"[\s  ]+", " ", s).strip()
    return s

def first(acc):
    return acc[0]

def run(key, page, log):
    lid = key.split("#")[0]
    lesson = json.load(open(f"{ROOT}/assets/data/turkish/fr/lessons/{lid}.json"))
    exs = {e["id"]: e for e in lesson["exercises"]}
    plan = PLAN.get(key, {})
    tries = {}; did = {"variant": 0, "wrong": 0}
    page.goto(f"http://127.0.0.1:8765/fr/turkishlesson.html?id={lid}")
    page.wait_for_selector("#begin", timeout=15000)
    page.screenshot(path=f"{OUT}/{lid}-start.png", full_page=True)
    log.append(f"[{lid}] start: {norm(page.inner_text('body'))[60:240]}")
    page.click("#begin")
    n = 0
    while True:
        n += 1
        if n > 40: raise RuntimeError("too many steps")
        page.wait_for_selector("#ex-body", state="attached", timeout=10000)
        page.wait_for_timeout(150)
        body = page.query_selector("#ex-body")
        ex = identify(page, body, exs)
        key = ex["id"][-3:]
        tries[key] = tries.get(key, 0) + 1
        mode, val = ("right", None)
        if tries[key] == 1 and key in plan.get("variant", {}): mode, val = "variant", plan["variant"][key]
        elif tries[key] == 1 and not did["wrong"]:
            for k, v in plan.get("wrong", []):
                if k == key: mode, val = "wrong", v
        if mode != "right": did[mode] += 1
        answer(page, body, ex, mode, val)
        if ex["type"] != "match":
            page.wait_for_selector("#go:not([disabled])", timeout=5000)
            page.click("#go")
        page.wait_for_selector("#dock:not([hidden])", timeout=8000)
        page.wait_for_timeout(250)
        cls = page.get_attribute("#dock", "class")
        fb = norm(page.inner_text("#fb"))
        sw = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        log.append(f"  {ex['id']} {ex['type']:9} {mode:7} → {cls.replace('dock ', ''):6} | {fb[:150]}{' | SCROLL ' + str(sw) if sw > 0 else ''}")
        if mode in ("variant", "wrong"): page.screenshot(path=f"{OUT}/{ex['id']}-{mode}.png", full_page=False)
        label = norm(page.inner_text("#go"))
        page.click("#go")
        if label in ("Voir le résultat",):
            break
    page.wait_for_timeout(800)
    page.screenshot(path=f"{OUT}/{lid}-end.png", full_page=True)
    log.append(f"[{lid}] end: {norm(page.inner_text('body'))[60:300]}")
    return did

def identify(page, body, exs):
    left = list(exs.values())
    if body.query_selector(".match"):
        trs = [norm(b.inner_text()) for b in body.query_selector_all('.m[data-side="tr"]')]
        return next(e for e in left if e["type"] == "match" and sorted(p[0] for p in e["pairs"]) == sorted(trs))
    if body.query_selector(".conj"):
        q = norm(body.query_selector("h2.q").inner_text())
        return next(e for e in left if e["type"] == "conjugate" and plain(e["label"]) == q)
    if body.query_selector(".listen"):
        page.wait_for_function("window.__said.length > 0", timeout=4000)
        said = page.evaluate("window.__said[window.__said.length - 1]")
        return next(e for e in left if e["type"] == "listen" and e["tr"] == said)
    if body.query_selector("p.cloze"):
        en = norm(body.query_selector("p.en").inner_text())
        return next(e for e in left if e["type"] == "cloze" and norm(e["fr"]) == en)
    if body.query_selector(".prompt"):
        pr = norm(body.query_selector(".prompt p").inner_text())
        typ = "wordbank" if body.query_selector(".bank") else "translate"
        return next(e for e in left if e["type"] == typ and norm(e["prompt"]) == pr)
    if body.query_selector(".bank"):
        q = norm(body.query_selector("h2.q").inner_text())
        return next(e for e in left if e["type"] == "morph" and norm(e["gloss"]) in q)
    if body.query_selector(".opts"):
        q = norm(body.query_selector("h2.q").inner_text())
        return next(e for e in left if e["type"] == "mcq" and plain(e["question"]) == q)
    raise RuntimeError("unknown exercise: " + body.inner_html()[:300])

def click_tiles(body, words):
    for w in words:
        for b in body.query_selector_all(".bank .tile:not(.used)"):
            if norm(b.inner_text()).lower() == norm(w).lower():
                b.click(); break
        else:
            raise RuntimeError(f"no tile {w}")

def answer(page, body, ex, mode, val):
    t = ex["type"]
    if t in ("mcq",) or (t == "listen" and ex["mode"] == "choose"):
        i = ex["answer"] if mode == "right" else val
        body.query_selector(f'input[type=radio][value="{i}"]').evaluate("r => r.closest('label').click()")
    elif t == "listen":
        body.query_selector("textarea").fill(ex["tr"] if mode == "right" else val)
    elif t == "translate":
        body.query_selector("textarea").fill(first(ex["accept"]) if mode == "right" else val)
    elif t == "cloze":
        for i, b in enumerate(ex["blanks"]):
            if "accept" in b:
                el = body.query_selector(f'input.blank[data-b="{i}"]')
                if el and not el.is_disabled(): el.fill(b["accept"][0])
            else:
                g = body.query_selector(f'.bopts[data-b="{i}"]')
                r = g.query_selector(f'input[value="{b["answer"]}"]')
                if r and not r.is_disabled(): r.evaluate("r => r.closest('label').click()")
    elif t == "wordbank":
        click_tiles(body, ex["answer"] if mode == "right" else val)
    elif t == "morph":
        click_tiles(body, ex["parts"])
    elif t == "conjugate":
        for i, c in enumerate(ex["cells"]):
            el = body.query_selector(f'.cin[data-c="{i}"]')
            if not el.is_disabled(): el.fill(c["accept"][0])
    elif t == "match":
        for tr, fr in ex["pairs"]:
            for b in body.query_selector_all('.m[data-side="tr"]:not(.done)'):
                if norm(b.inner_text()) == tr: b.click(); break
            for b in body.query_selector_all('.m[data-side="en"]:not(.done)'):
                if norm(b.inner_text()) == norm(fr): b.click(); break
    else:
        raise RuntimeError(t)

if __name__ == "__main__":
    srv = serve()
    log, errors = [], []
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={"width": 360, "height": 780}, locale="fr-FR", device_scale_factor=2)
        ctx.add_init_script(INIT)
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1:8765/") else r.abort())
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type} {m.text}") if m.type == "error" and "net::ERR_FAILED" not in m.text else None)
        page.on("requestfailed", lambda r: errors.append(f"failed {r.url}") if r.url.startswith("http://127.0.0.1") else None)
        page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
        try:
            for lid in sys.argv[1:]:
                for attempt in range(5):
                    did = run(lid, page, log)
                    if did["variant"] and did["wrong"]: break
                    log.append(f"  (no variant or no wrong answer drawn this time: playing {lid} again)")
        except Exception as e:
            log.append("FAILED: " + str(e)[:300]); page.screenshot(path=f"{OUT}/fail.png")
        br.close()
    srv.shutdown()
    print("\n".join(log))
    print("\nERRORS:" if errors else "\nNo script errors, no failed local requests.")
    for e in errors: print(" ", e)
