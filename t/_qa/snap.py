# snap.py - phone stills of named spots, one sheet.  python snap.py <url> <out.jpg> <WxH> "<sel>[@offsetpx][+waitms]" ...
import sys, json, time, subprocess, tempfile, urllib.request, io, base64
sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools\_pylib"); sys.path.insert(0, r"C:\Users\mhama\Documents\Websites\tools")
from record_scroll import CDP, edge, free_port
from PIL import Image
HI = "--hi" in sys.argv; sys.argv = [a for a in sys.argv if a != "--hi"]
url, out, wh, spots = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
W, H = map(int, wh.split("x")); mob = W < 700
port, prof = free_port(), tempfile.mkdtemp(prefix="snap_")
p = subprocess.Popen([edge(), "--headless=new", "--remote-debugging-port=%d" % port, "--user-data-dir=" + prof, "--window-size=%d,%d" % (W, H),
     "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)
ims = []
try:
    for _ in range(100):
        try:
            ws = next(t["webSocketDebuggerUrl"] for t in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json" % port)) if t["type"] == "page"); break
        except Exception: time.sleep(0.2)
    c = CDP(ws); c.send("Page.enable"); c.send("Runtime.enable")
    c.send("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2 if mob else 1, "mobile": mob})
    if mob: c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    c.send("Page.navigate", {"url": url}); time.sleep(5)
    for s in spots:
        wait = 1500
        if "+" in s: s, w = s.rsplit("+", 1); wait = int(w)
        off = 0
        if "@" in s: s, o = s.split("@"); off = int(o)
        if s == "top": c.js("scrollTo(0,%d)" % off)
        else: c.js("(()=>{const e=document.querySelector(%s);if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY+%d)})()" % (json.dumps(s), off))
        time.sleep(wait / 1000)
        img = Image.open(io.BytesIO(base64.b64decode(c.send("Page.captureScreenshot", {"format": "png"})["data"]))).convert("RGB")
        img = img if HI else img.resize((W, H)); ims.append(img)
    errs = c.js("window.__errs||[]")
finally:
    p.kill()
w0, h0 = ims[0].size
sheet = Image.new("RGB", (w0 * len(ims) + 8 * (len(ims) - 1), h0), "white")
for i, im in enumerate(ims): sheet.paste(im, (i * (w0 + 8), 0))
sheet.save(out, quality=82); print("SNAP", out, len(ims))
