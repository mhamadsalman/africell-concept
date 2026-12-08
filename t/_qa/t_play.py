# -*- coding: utf-8 -*-
"""t_play.py - NO HALF STATES on a phone (law 7g): after ONE small swipe and no more input every set-piece stands on a rest frame.
    python t_play.py [index.html|url]      exit 0 = every line PASS
Hero exit, the 87 scene, 5G, the river, the story. Also: nothing scrolls the page by script after the first (sound) swipe."""
import sys, time, json
from h import Phone, url_of
bad = 0
def ok(name, cond, val=""):
    global bad; bad += 0 if cond else 1
    print("%s %s%s" % ("PASS" if cond else "FAIL", name, (" = " + (val if isinstance(val, str) else json.dumps(val))) if val != "" else ""))
P = Phone(); url = url_of(sys.argv[1] if len(sys.argv) > 1 else None)
try:
    P.load(url, 6.0)
    HERO = "(()=>{var i=document.querySelector('.hx-inner'),s=document.querySelector('.hx-stage');return {o:i.style.opacity,t:i.style.transform,so:s.style.opacity,y:Math.round(scrollY)}})()"
    # 1 hero: a small first swipe (the sound swipe) leaves the hero whole
    P.swipe(dy=60, n=10, dt=0.03); time.sleep(2.5)
    a = P.js(HERO); ok("hero: a small swipe that leaves it on screen rests on the whole hero", a["o"] in ("", "1.000") and a["t"] == "", a)
    P.js("window.__arm=true")
    # a real swipe further: once 42% has left, the exit plays through by the clock
    P.swipe(dy=300, n=10, dt=0.016); time.sleep(0.25); m = P.js(HERO); time.sleep(2.6); b = P.js(HERO)
    ok("hero: past the threshold the exit plays through (text gone, no more input)", float(b["o"] or 1) == 0 and b["y"] < 844, {"mid": m, "end": b})
    c1 = P.js(HERO); time.sleep(0.5); c2 = P.js(HERO); ok("hero: rest frame holds", c1 == c2)
    def goto(sel, off):   # the test's own jump (not counted), then ONE small real swipe
        P.js("window.__arm=false;(function(){var e=document.querySelector('%s');var y=e.getBoundingClientRect().top+scrollY+(%d);window.scrollTo(0,y)})();window.__arm=true" % (sel, off))
        time.sleep(0.6)
    # 2 the 87 scene
    goto('#n87s', -830); s0 = P.js("document.getElementById('n87s').classList.contains('lit')")
    P.swipe(dy=160); time.sleep(3.4)
    s1 = P.js("(()=>{var e=document.getElementById('n87s');return {lit:e.classList.contains('lit'),cap:e.querySelector('.n87s-cap').style.opacity,badge:e.querySelector('.n87s-badge').style.transform}})()")
    ok("87: one small swipe, the scene plays to its end frame", s1["lit"] and float(s1["cap"] or 0) == 1 and "scale(1)" in s1["badge"], {"before": s0, "after": s1})
    # 3 5G
    goto('#network', -140)
    P.swipe(dy=120); time.sleep(1.0)
    g0 = P.js("[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})"); time.sleep(4.2)
    g1 = P.js("(()=>({tier:[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')}),off:document.querySelector('.gauge-fill').style.strokeDashoffset,unl:document.getElementById('network').classList.contains('is-unl')}))()")
    ok("5G: one small swipe, the gauge climbs all four speeds and rests", g1["tier"] == 3 and float(g1["off"]) == 0 and g1["unl"], {"1s": g0, "end": g1})
    # tap a tier: the clock goes there, nothing scrolls
    y0 = P.js("Math.round(scrollY)"); r = P.js("(()=>{var b=document.querySelector('button[data-tier=\"1\"]').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()")
    P.tap(r[0], r[1]); time.sleep(1.4)
    g2 = P.js("[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})")
    ok("5G: a tap on 60 Mbps shows it without scrolling the page", g2 == 1 and abs(P.js("Math.round(scrollY)") - y0) < 2, {"tier": g2})
    # 4 the river
    goto('.river-stage', -140)
    P.swipe(dy=120); time.sleep(8.8)
    h1 = P.js("({n:document.getElementById('hudN').textContent,name:document.getElementById('hudName').textContent})")
    ok("river: one small swipe, the light travels to Basse and rests", h1["n"] == "26", h1)
    # 5 the story
    goto('#story .st-pin', -140)
    P.swipe(dy=120); time.sleep(7.8)
    t1 = P.js("({ch:[].findIndex.call(document.querySelectorAll('#story .st-ch'),function(l){return l.classList.contains('on')}),cnt:document.getElementById('stCount').textContent})")
    ok("story: one small swipe, the five chapters play and rest on Today", t1["ch"] == 4, t1)
    # back above a scene: it plays home
    goto('#network', -1750); P.swipe(dy=-60, y0=300); time.sleep(1.6)
    g3 = P.js("[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})")
    ok("5G: scrolled back above it, the scene is home again", g3 == 0, {"tier": g3, "y": P.js("Math.round(scrollY)"), "pinTop": P.js("Math.round(document.querySelector('#network').parentNode.getBoundingClientRect().top+scrollY)")})
    ok("no script scrolling after the first swipe (scrollTo / scrollIntoView calls)", P.js("window.__st") == 0, P.js("window.__st"))
    e = P.js("window.__errs"); ok("no console errors", not e, e)
finally:
    P.close()
print("T_PLAY", "PASS" if not bad else "FAIL (%d)" % bad); sys.exit(1 if bad else 0)
