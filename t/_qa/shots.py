# shots.py <index.html> <outdir> <tag> : hero at rest + given selectors, phone 390x844
import sys, time, os
from h import Phone, url_of
page, out, tag = sys.argv[1], sys.argv[2], sys.argv[3]
sels = sys.argv[4:]
os.makedirs(out, exist_ok=True)
P = Phone()
try:
    P.load(url_of(page), 8.0)
    P.shot(os.path.join(out, tag + "_hero.png"))
    for k, s in enumerate(sels):
        sel, off = (s.split("@") + ["0"])[:2]
        P.js("(function(){var e=document.querySelector('%s');window.scrollTo(0,e.getBoundingClientRect().top+scrollY+(%s))})()" % (sel, off))
        time.sleep(float(os.environ.get("WAIT", "2.2")))
        P.shot(os.path.join(out, "%s_%02d.png" % (tag, k)))
finally:
    P.close()
