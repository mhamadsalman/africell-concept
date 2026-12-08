# -*- coding: utf-8 -*-
"""h.py - a small phone harness for the 1206t tests: headless Edge 390x844, touch on, iPhone UA, CDP."""
import json, os, socket, subprocess, sys, tempfile, time, urllib.request, base64
sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools")
from record import CDP, EDGE  # noqa: E402
HERE = os.path.dirname(os.path.abspath(__file__))
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
INIT = r"""(function(){var W=window;W.__errs=[];W.addEventListener('error',function(e){W.__errs.push(String(e.message||e.type)+' @'+(e.filename||'')+':'+(e.lineno||''))},true);
W.addEventListener('unhandledrejection',function(e){W.__errs.push('rejection: '+String(e.reason))});var ce=console.error;console.error=function(){W.__errs.push([].join.call(arguments,' '));return ce.apply(console,arguments)};
var st=W.scrollTo;W.__st=0;W.__arm=false;W.scrollTo=function(){if(W.__arm)W.__st++;return st.apply(W,arguments)};
var sb=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){if(W.__arm)W.__st++;return sb.apply(this,arguments)}})()"""
def url_of(page=None):
    page = page or os.path.join(os.path.dirname(HERE), "index.html")
    return page if "://" in page else "file:///" + os.path.abspath(page).replace("\\", "/")
class Phone:
    def __init__(self, w=390, h=844, dsf=2):
        exe = next(e for e in EDGE if os.path.exists(e))
        s = socket.socket(); s.bind(("127.0.0.1", 0)); pn = s.getsockname()[1]; s.close()
        self.proc = subprocess.Popen([exe, "--headless=new", "--remote-debugging-port=%d" % pn, "--user-data-dir=" + tempfile.mkdtemp(prefix="af6_"), "--no-first-run",
                                      "--disable-extensions", "--allow-file-access-from-files", "--mute-audio", "--window-size=%d,%d" % (w, h), "about:blank"],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000 if os.name == "nt" else 0)
        ws = None
        for _ in range(100):
            try:
                tg = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % pn, timeout=2))
                ws = next(t["webSocketDebuggerUrl"] for t in tg if t.get("type") == "page"); break
            except Exception:
                time.sleep(0.15)
        c = self.c = CDP(ws)
        c.send("Page.enable"); c.send("Runtime.enable")
        c.send("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": dsf, "mobile": True})
        c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
        c.send("Emulation.setUserAgentOverride", {"userAgent": UA})
        c.send("Page.addScriptToEvaluateOnNewDocument", {"source": INIT})
    def load(self, url, wait=2.5):
        self.c.send("Page.navigate", {"url": url}); t0 = time.time()
        while time.time() - t0 < 30 and not self.c.js("document.readyState==='complete'"):
            time.sleep(0.2)
        time.sleep(wait)
    def js(self, e): return self.c.js(e)
    def touch(self, kind, pts): self.c.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in pts]})
    def swipe(self, dy=120, y0=600, n=8, x=195, dt=0.016):
        self.touch("touchStart", [(x, y0)])
        for i in range(1, n + 1):
            time.sleep(dt); self.touch("touchMove", [(x, y0 - dy * i / n)])
        self.touch("touchEnd", [])
    def tap(self, x, y):
        self.touch("touchStart", [(x, y)]); time.sleep(0.04); self.touch("touchEnd", [])
    def shot(self, path):
        r = self.c.send("Page.captureScreenshot", {"format": "png"})
        open(path, "wb").write(base64.b64decode(r["data"]))
    def close(self):
        try: self.proc.kill()
        except Exception: pass
