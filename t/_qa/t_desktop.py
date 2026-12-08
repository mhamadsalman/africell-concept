# -*- coding: utf-8 -*-
"""t_desktop.py - 1206u on a laptop (headless Edge 1440x900, mouse): no errors, no peek (desktop keeps its Scroll cue and its
scrubbed hero), the 5G arc answers a mouse drag, the hint layer shows on the gauge.   python t_desktop.py [shots_dir]"""
import sys, time, json, os, base64, socket, subprocess, tempfile, urllib.request
sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools")
from record import CDP, EDGE  # noqa: E402
from h import INIT, url_of
OUT = sys.argv[1] if len(sys.argv) > 1 else None
bad = 0
def ok(name, cond, val=""):
    global bad; bad += 0 if cond else 1
    print("%s %s%s" % ("PASS" if cond else "FAIL", name, (" = " + json.dumps(val)) if val != "" else ""))
exe = next(e for e in EDGE if os.path.exists(e))
s = socket.socket(); s.bind(("127.0.0.1", 0)); pn = s.getsockname()[1]; s.close()
proc = subprocess.Popen([exe, "--headless=new", "--remote-debugging-port=%d" % pn, "--user-data-dir=" + tempfile.mkdtemp(prefix="af6d_"), "--no-first-run",
                         "--disable-extensions", "--allow-file-access-from-files", "--mute-audio", "--window-size=1440,900", "about:blank"],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000 if os.name == "nt" else 0)
try:
    ws = None
    for _ in range(100):
        try:
            tg = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % pn, timeout=2))
            ws = next(t["webSocketDebuggerUrl"] for t in tg if t.get("type") == "page"); break
        except Exception:
            time.sleep(0.15)
    c = CDP(ws); c.send("Page.enable"); c.send("Runtime.enable")
    c.send("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
    c.send("Page.addScriptToEvaluateOnNewDocument", {"source": INIT})
    c.send("Page.navigate", {"url": url_of(None) + "?afford=1&predict=0"})   # predict=0: headless Edge reports no mouse, this is the page's own desktop switch
    t0 = time.time()
    while time.time() - t0 < 30 and not c.js("document.readyState==='complete'"): time.sleep(0.2)
    mx = 0; t0 = time.time()
    while time.time() - t0 < 8: mx = max(mx, c.js("Math.round(scrollY)")); time.sleep(0.1)
    ok("desktop: no peek (the page stays still on the hero), the Scroll cue is shown and leads to the next row", mx == 0 and c.js("getComputedStyle(document.querySelector('.scroll-cue')).display") != "none" and c.js("document.querySelector('.scroll-cue').getAttribute('href')") == "#doors", {"max_scroll": mx})
    def mouse(kind, x, y, btn="left"):
        c.send("Input.dispatchMouseEvent", {"type": kind, "x": x, "y": y, "button": btn if kind != "mouseMoved" else "none", "buttons": 1 if kind != "mouseReleased" else 0, "clickCount": 1 if kind != "mouseMoved" else 0})
    # into the pinned 5G scene (the test's own jump)
    c.js("(function(){var e=document.querySelector('#network');window.scrollTo(0,e.getBoundingClientRect().top+scrollY+40)})()"); time.sleep(1.5)
    c.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 700, "y": 500, "deltaX": 0, "deltaY": 60}); time.sleep(1.2)
    g = None; t0 = time.time()
    while time.time() - t0 < 6:
        if c.js("(function(){var d=document.querySelector('.g5-meter .afd-dot');return !!d&&+d.style.opacity>0.9})()"): g = time.time() - t0; break
        time.sleep(0.05)
    time.sleep(0.9)
    if OUT:
        os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, "12_laptop_gauge_hint.png"), "wb").write(base64.b64decode(c.send("Page.captureScreenshot", {"format": "png"})["data"]))
    ok("desktop: the fingertip shows the drag on the gauge", g is not None, {"after_s": g and round(g, 1)})
    time.sleep(5.5)
    TIER = "[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})"
    def arc(deg):
        return c.js("(function(){var r=document.querySelector('.g5-meter').getBoundingClientRect(),R=r.width*104/240,a=%s*Math.PI/180;return [r.left+r.width/2+R*Math.cos(a),r.top+r.height/2+R*Math.sin(a)]})()" % deg)
    a = arc(216); mouse("mouseMoved", a[0], a[1]); mouse("mousePressed", a[0], a[1])
    for dgr in range(222, 330, 6):
        p = arc(dgr); mouse("mouseMoved", p[0], p[1]); time.sleep(0.03)
    mouse("mouseReleased", p[0], p[1]); time.sleep(2.2)
    ok("desktop: a mouse drag along the arc to 100 picks 100 Mbps (the pinned scene travels there)", c.js(TIER) == 2, {"tier": c.js(TIER)})
    a = arc(256.5); mouse("mouseMoved", a[0], a[1]); mouse("mousePressed", a[0], a[1]); mouse("mouseReleased", a[0], a[1]); time.sleep(2.2)
    ok("desktop: a click on the arc at 60 picks 60 Mbps", c.js(TIER) == 1, {"tier": c.js(TIER)})
    e = c.js("window.__errs"); ok("desktop: no console errors", not e, e)
finally:
    proc.kill()
print("T_DESKTOP", "PASS" if not bad else "FAIL (%d)" % bad); sys.exit(1 if bad else 0)
