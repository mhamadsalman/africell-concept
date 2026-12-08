# sound_late.py - THE SLOW-PHONE FIRST SWIPE (1207a): Slow 3G + CPU x4, the visitor swipes BEFORE the sound files have arrived.
# PASS = that first swipe still unlocks: ONE AudioContext, running, the engine adopts it and starts by itself when it lands,
# the page followed the finger, no second touch needed, no console errors.   python sound_late.py <url> [swipe_at_s=1.6]
import sys, json, time, subprocess, tempfile, urllib.request
sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools\_pylib"); sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools")
from record_scroll import CDP, edge, free_port
url = sys.argv[1]; at = float(sys.argv[2]) if len(sys.argv) > 2 else 1.6
port, prof = free_port(), tempfile.mkdtemp(prefix="late_")
p = subprocess.Popen([edge(), "--headless=new", "--remote-debugging-port=%d" % port, "--user-data-dir=" + prof, "--window-size=390,844",
     "--no-first-run", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)
bad = 0
def ok(k, v, c):
    global bad
    print(("PASS " if c else "FAIL ") + k + " = " + json.dumps(v)); bad += 0 if c else 1
try:
    for _ in range(100):
        try:
            ws = next(t["webSocketDebuggerUrl"] for t in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json" % port)) if t["type"] == "page"); break
        except Exception: time.sleep(0.2)
    c = CDP(ws); c.send("Page.enable"); c.send("Runtime.enable"); c.send("Network.enable")
    c.send("Network.setCacheDisabled", {"cacheDisabled": True})
    c.send("Network.emulateNetworkConditions", {"offline": False, "latency": 400, "downloadThroughput": 50000, "uploadThroughput": 50000})
    c.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    c.send("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 3, "mobile": True})
    c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    c.send("Emulation.setUserAgentOverride", {"userAgent": "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36"})
    c.send("Page.addScriptToEvaluateOnNewDocument", {"source": "window.__err=[];addEventListener('error',e=>__err.push(String(e.message)));(function(){var A=window.AudioContext;window.__acN=0;window.AudioContext=function(o){window.__acN++;return new A(o)};window.AudioContext.prototype=A.prototype})()"})
    c.send("Page.navigate", {"url": url}); t0 = time.time()
    # wait until the hero is on screen (the first screen painted), then swipe at `at` s
    while time.time() - t0 < 25:
        if c.js("!!document.querySelector('.hx') && document.documentElement.classList.contains('fs-on')"): break
        time.sleep(0.1)
    time.sleep(max(0, at - (time.time() - t0)))
    st = c.js("({snd:!!window.AfSound, t:Math.round(performance.now())})")
    ok("swipe came before the sound engine", st, not st["snd"])
    pts = [640, 600, 520, 430, 340, 260]
    c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 195, "y": pts[0]}]})
    for y in pts[1:]:
        time.sleep(0.016); c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 195, "y": y}]})
    c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    time.sleep(0.3)
    a = c.js("({y:scrollY, ctx:window.__fsCtx&&window.__fsCtx.state, gest:!!window.__fsGest, fs:document.documentElement.classList.contains('fs-on'), n:window.__acN})")
    ok("the page followed the finger", a["y"], a["y"] > 150)
    ok("the head unlocked the context inside that touch", a, a["gest"] and a["ctx"] == "running")
    ok("the page is the browser's again (fs-on gone)", a["fs"], not a["fs"])
    t1 = time.time()
    while time.time() - t1 < 40 and not c.js("!!(window.SND && window.SND.on)"): time.sleep(0.25)
    b = c.js("({on:!!(window.SND&&SND.on), same:!!(window.SND&&SND.ctx===window.__fsCtx), ctx:window.SND&&SND.ctx&&SND.ctx.state, n:window.__acN, hello:window.SND&&SND.cfg.hello, err:window.__err})")
    ok("the engine landed and started by itself (no second touch)", {"on": b["on"], "after_s": round(time.time() - t1 + 0.3, 1)}, b["on"])
    ok("it adopted the SAME context", b["same"], b["same"])
    ok("exactly ONE AudioContext", b["n"], b["n"] == 1)
    ok("context running", b["ctx"], b["ctx"] == "running")
    print("     hello kept:", b["hello"], "(dropped when the engine came over 2.5 s after the touch)")
    ok("no console errors", b["err"], not b["err"])
finally:
    p.kill()
print("SLOW FIRST SWIPE " + ("PASS" if not bad else "FAIL (%d)" % bad)); sys.exit(1 if bad else 0)
