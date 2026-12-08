# -*- coding: utf-8 -*-
"""t_edges.py - NO HARD CUTS (law 7h) on a phone:  python t_edges.py [index.html]
Every boundary between two grounds (hero, doors, the offers ribbon, each section, each band's foot, the footer) is brought to the
middle of a 390 x 844 screen. Around it no pixel row may jump from the row above on the median of 10 columns in the page
margins (LIMIT): a ground's straight colour edge crosses every column; cards and words never reach the margins. Exit 0 = no hard edge."""
import sys, time, io, os
from PIL import Image
from h import Phone, url_of
LIMIT = 9
P = Phone(); bad = 0
try:
    P.load(url_of(sys.argv[1] if len(sys.argv) > 1 else None) + "#still", 5.0)
    P.js("(function(){var s=document.createElement('style');s.textContent='.hdr,.dock{visibility:hidden!important}';document.head.appendChild(s)})()")
    js = r"""JSON.stringify((function(){function top(e){return Math.round(e.getBoundingClientRect().top+scrollY)}function bot(e){return Math.round(e.getBoundingClientRect().bottom+scrollY)}
      var out=[],q=function(s){return document.querySelector(s)};
      [['hero','doors','#doors',0],['doors','ribbon','.marquee',0],['ribbon','numbers','#numbers',0]].forEach(function(a){out.push([a[0],a[1],top(q(a[2]))])});
      var ids=['router','bundles','afrimoney','esim','rates','devices','outlets','about','story','community','help'],prev='numbers';
      ids.forEach(function(id){var e=q('#'+id);var w=e.closest('.pin-sticky')||e;out.push([prev,id,top(w)]);prev=id});
      out.push(['numbers','5G band',top(q('#network').closest('.pin-sticky')||q('#network'))]);
      out.push(['5G foot','router',bot(q('#network').closest('.pin-sticky')||q('#network'))]);
      out.push(['afrimoney foot','esim',bot(q('#afrimoney'))]);
      out.push(['river foot','outlets list',top(q('.out-list'))]);
      out.push(['help','footer',top(q('.ftr'))]);
      return out})())"""
    import json
    jobs = json.loads(P.js(js))
    outdir = os.environ.get("EDGE_SHOTS")
    for i, (a, b, y) in enumerate(jobs):
        P.js("window.scrollTo(0,%d)" % (y - 422)); time.sleep(3.2 if b in ("5G band", "afrimoney") or a == "bundles" else 1.5)
        path = os.path.join(outdir or os.path.dirname(os.path.abspath(__file__)), "_edge_%02d.png" % i); P.shot(path)
        im = Image.open(path).convert("RGB"); px = im.load(); W, H = im.size; mid = H // 2
        if not outdir: os.remove(path)
        cols = [4, 9, 14, 19, 24, W - 25, W - 20, W - 15, W - 10, W - 5]; worst, at = 0, 0   # device px: the page margins, where no card reaches
        span = 30 if "ribbon" in (a, b) else 120
        for yy in range(mid - span, mid + span):
            j = sorted(max(abs(px[x, yy][k] - px[x, yy - 1][k]) for k in range(3)) for x in cols)[5]
            if j > worst: worst, at = j, (yy - mid) // 2
        ok = worst <= LIMIT; bad += 0 if ok else 1
        print("%-4s %-15s -> %-13s worst row jump %3d at %+4d px" % ("ok" if ok else "HARD", a, b, worst, at))
finally:
    P.close()
print("BOUNDARIES %s" % ("PASS" if not bad else "FAIL (%d hard)" % bad)); sys.exit(1 if bad else 0)
