import sys, time
from h import Phone, url_of
P = Phone()
try:
    P.load(url_of(), 5.0)
    H = P.js("document.documentElement.scrollHeight")
    for y in range(0, int(H), 500): P.js("scrollTo(0,%d)" % y); time.sleep(0.05)
    time.sleep(1.0)
    print(P.js(sys.argv[1]))
finally:
    P.close()
