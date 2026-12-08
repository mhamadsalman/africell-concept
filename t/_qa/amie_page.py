# amie_page.py : writes _qa/amie_test.html - the live #amie section alone (site CSS + three + amie-dots.js), for light QA
import re, os
HERE = os.path.dirname(os.path.abspath(__file__)); html = open(os.path.join(HERE, "..", "index.html"), encoding="utf-8").read()
css = re.findall(r'<link rel="stylesheet" href="(assets/[^"]+)"', html)
sec = re.search(r'<section class="sec help amie-sec" id="amie".*?</section>', html, re.S).group(0)
sprite = re.search(r'<svg[^>]*style="display:none[^"]*"[^>]*>.*?</svg>', html, re.S)
out = "<!doctype html><html><head><meta charset=utf-8><base href='../'><meta name=viewport content='width=device-width,initial-scale=1'>" + \
      "".join('<link rel="stylesheet" href="%s">' % c for c in css) + "<style>[data-reveal],[data-split],[data-wipe]{opacity:1!important;transform:none!important}</style></head><body>" + \
      (sprite.group(0) if sprite else "") + "<div style='height:900px'></div>" + sec + \
      "<div style='height:900px;background:#eee'>next section</div>" + \
      "<script src='https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'></script><script>window.__threeOK=1</script><script src='assets/amie-dots.js'></script></body></html>"
open(os.path.join(HERE, "amie_test.html"), "w", encoding="utf-8").write(out); print(len(css), "css", bool(sprite))
