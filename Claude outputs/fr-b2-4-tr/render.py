# Renders the French guides and interludes of FR-A1-4 (FR-A2-1, FR-B2-4) in Chromium at 360 and 1280 px: errors, overflow, raw markup.
import os, re, sys, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT = os.environ.get("REPO", "/home/claude/repo"); OUT = os.environ.get("OUT", "/home/claude/build/guides"); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
ids = [f"b2-u{u}-{k}" for u in ("07", "08") for k in ("grammar", "culture")]
errors = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    for w in (360, 1280):
        ctx = br.new_context(viewport={"width": w, "height": 900}, locale="fr-FR")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1:8766/") else r.abort())
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type} {m.text}") if m.type == "error" and "net::ERR_FAILED" not in m.text else None)
        page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
        for gid in ids + ["index"]:
            url = f"http://127.0.0.1:8766/fr/turkishguide.html" + ("" if gid == "index" else f"?id={gid}")
            page.goto(url); page.wait_for_timeout(1200)
            txt = page.inner_text("main") if page.query_selector("main") else page.inner_text("body")
            sw = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            raw = re.findall(r"\*\*|(?<!\w)\*\w|\w\*(?!\w)|`|\]\(|Bientôt disponible", txt)
            wide = page.evaluate("""() => [...document.querySelectorAll('main *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0 && !['TABLE','TBODY','TR','svg'].includes(e.tagName)).slice(0,5).map(e => e.tagName + '.' + e.className + ': ' + e.textContent.slice(0,40))""")
            print(f"{w:5} {gid:16} words={len(txt.split()):5} scroll={sw} raw={raw[:5]} wide={wide}")
            page.screenshot(path=f"{OUT}/{gid}-{w}.png", full_page=True)
        ctx.close()
    br.close()
srv.shutdown()
print("errors:", errors or "none")
