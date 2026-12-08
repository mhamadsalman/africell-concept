# one build id on every local css/js URL of site-t\index.html + <meta name="build">
import re, sys, io
P = r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\index.html"
bid = sys.argv[1]
t = io.open(P, encoding='utf-8', newline='').read()
t, n = re.subn(r'((?:href|src)=")(assets/[^"?#]+\.(?:css|js))(?:\?v=[^"]*)?(")', lambda m: m.group(1) + m.group(2) + '?v=' + bid + m.group(3), t)
t, k = re.subn(r'<meta name="build" content="[^"]*">', '<meta name="build" content="%s">' % bid, t)
io.open(P, 'w', encoding='utf-8', newline='').write(t)
print('stamped', n, 'urls with', bid, '| build meta', k, '| unstamped:', re.findall(r'(?:href|src)="(assets/[^"]+\.(?:css|js))"', t))
