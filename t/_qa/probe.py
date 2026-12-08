# probe.py - load a page in headless Edge as a phone (390x844, touch) and print the JSON of a JS expression.
#   python probe.py <url> "<js expression>" [--w 390 --h 844] [--wait 4] [--cpu 1]
import sys, json, time, subprocess, tempfile, urllib.request
sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools\_pylib"); sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools")
from record_scroll import CDP, edge, free_port
def a(n, d):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
url, expr = sys.argv[1], sys.argv[2]
W, H, wait, cpu = int(a("--w", 390)), int(a("--h", 844)), float(a("--wait", 4)), float(a("--cpu", 1))
port, prof = free_port(), tempfile.mkdtemp(prefix="probe_")
p = subprocess.Popen([edge(), "--headless=new", "--remote-debugging-port=%d" % port, "--user-data-dir=" + prof, "--window-size=%d,%d" % (W, H),
     "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)
try:
    for _ in range(100):
        try:
            ws = next(t["webSocketDebuggerUrl"] for t in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json" % port)) if t["type"] == "page"); break
        except Exception: time.sleep(0.2)
    c = CDP(ws); c.send("Page.enable"); c.send("Runtime.enable")
    mob = W < 700
    c.send("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 3 if mob else 1, "mobile": mob})
    if mob:
        c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    if cpu > 1: c.send("Emulation.setCPUThrottlingRate", {"rate": cpu})
    c.send("Page.navigate", {"url": url}); time.sleep(wait)
    r = c.send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
    print(json.dumps(r.get("result", {}).get("value", r.get("exceptionDetails"))))
finally:
    p.kill()
