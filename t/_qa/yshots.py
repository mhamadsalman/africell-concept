import sys, time, os
from h import Phone
url, out = sys.argv[1], sys.argv[2]; ys = [int(v) for v in sys.argv[3:]]
os.makedirs(out, exist_ok=True); P = Phone()
try:
    P.load(url, 5.0)
    for y in ys:
        P.js("scrollTo(0,%d)" % y); time.sleep(1.6); P.shot(os.path.join(out, "y%05d.png" % y))
finally: P.close()
