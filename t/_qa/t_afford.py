# -*- coding: utf-8 -*-
"""t_afford.py - 1206u: THE SITE TELLS YOU WHAT TO DO, on a phone (headless Edge 390x844, touch, iPhone UA).
    python t_afford.py [index.html] [shots_dir]      exit 0 = every line PASS
Idle -> the page peeks and comes home; a touch cancels it and it never pulls back; the 5G gauge demo fires once, the gauge
follows the fingertip, a touch ends it; the arc is draggable and an up-down swipe on it still scrolls; the sliders and the
device row are walked and put back; the outlet rows open Google Maps directions; under reduced motion nothing runs.
With a shots_dir the hint moments are saved there as PNG."""
import sys, time, json, os
from h import Phone, url_of
bad = 0
def ok(name, cond, val=""):
    global bad; bad += 0 if cond else 1
    print("%s %s%s" % ("PASS" if cond else "FAIL", name, (" = " + (val if isinstance(val, str) else json.dumps(val))) if val != "" else "")); sys.stdout.flush()
page = sys.argv[1] if len(sys.argv) > 1 else None
OUT = sys.argv[2] if len(sys.argv) > 2 else None
if OUT: os.makedirs(OUT, exist_ok=True)
URL = url_of(page) + "?afford=1"
LOG = "JSON.parse(JSON.stringify(window.Afford?Afford.log:{}))"
TIER = "[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})"
def shot(P, name):
    if OUT: P.shot(os.path.join(OUT, name + ".png"))
def center(P, sel, frac=0.45, swipe=True):
    P.js("(function(){var e=document.querySelector('%s'),r=e.getBoundingClientRect();window.scrollTo(0,Math.max(0,r.top+scrollY+r.height/2-innerHeight*%s))})()" % (sel, frac))
    time.sleep(0.35)
    if swipe: P.swipe(dy=24, y0=760, n=4)
def pos(P, sel, fx=0.5, fy=0.5):
    return P.js("(function(){var r=document.querySelector('%s').getBoundingClientRect();return [r.left+r.width*%s,r.top+r.height*%s]})()" % (sel, fx, fy))
def wait_for(P, expr, secs, step=0.05):
    t0 = time.time()
    while time.time() - t0 < secs:
        if P.js(expr): return time.time() - t0
        time.sleep(step)
    return None
def unlock(P):   # the first (sound) swipe: a real scroll, so the peek is over and the page is the browser's
    P.swipe(dy=70, y0=600, n=8); time.sleep(2.8)   # (its glide owns the page for a moment: a test's own scrollTo must wait)

# ---------- 1 idle on the first screen: the page peeks and comes home ----------
P = Phone()
try:
    P.load(URL, 1.0)
    ok("afford: the shared tool is loaded, forced by ?afford=1", P.js("!!(window.Afford&&Afford.force&&!Afford.reduced)"))
    t0 = time.time(); ys = []; shot_done = False
    while time.time() - t0 < 10.5:
        y = P.js("Math.round(scrollY)"); ys.append(y)
        if OUT and not shot_done and y > 105: shot(P, "01_peek_first_screen"); shot_done = True
        time.sleep(0.04)
    first = next((i for i, y in enumerate(ys) if y > 3), None); mx = max(ys)
    after = [y for y in ys[first:]] if first is not None else []
    home = next((i for i, y in enumerate(after) if i > 5 and y == 0), None)
    lg = P.js(LOG)
    ok("peek: idle on the hero, the page glides down about a seventh of the screen", 90 <= mx <= 135, {"max": mx, "after_s": round(first * 10.5 / len(ys), 1) if first is not None else None})
    ok("peek: and glides home (scrollY 0), counted once out and once back", home is not None and lg.get("peek") == 1 and lg.get("peekBack") == 1 and ys[-1] == 0, lg)
    ok("peek: the hero is whole while it peeks (no exit played)", P.js("(function(){var i=document.querySelector('.hx-inner');return (i.style.opacity===''||+i.style.opacity===1)})()"))
    # it comes again while nobody scrolls
    w = wait_for(P, "Afford.log.peek>=2&&scrollY>40", 9)
    ok("peek: it comes again after six idle seconds", w is not None, {"waited": w and round(w, 1)})
    # ---------- 2 a touch cancels it where it is ----------
    P.touch("touchStart", [(195, 420)]); time.sleep(0.05); y1 = P.js("Math.round(scrollY)"); time.sleep(0.7); y2 = P.js("Math.round(scrollY)")
    P.touch("touchEnd", [])
    lg = P.js(LOG)
    ok("peek: a finger stops it at once and it is never pulled back", lg.get("peekCancel") == 1 and abs(y2 - y1) <= 2 and y2 > 0, {"y_at_touch": y1, "y_later": y2, "log": lg})
    unlock(P); n0 = P.js("Afford.log.peek"); time.sleep(7.5)
    ok("peek: after the first real scroll it never comes back", P.js("Afford.log.peek") == n0 and P.js("scrollY>20"), {"peeks": n0})

    # ---------- 3 the 5G gauge: plays, then the fingertip drags it, once ----------
    P.js("window.scrollTo(0,document.querySelector('#network').getBoundingClientRect().top+scrollY-140)"); time.sleep(0.12)
    P.swipe(dy=120); seen = []; t0 = time.time(); ghost_at = None; shots = 0
    while time.time() - t0 < 13:
        s = P.js("({t:%s,g:!!document.querySelector('.g5-meter .afd-dot'),l:(document.querySelector('.g5-meter .afd-label')||{}).textContent||'',o:+(document.querySelector('.g5-meter .afd-dot')||{style:{}}).style.opacity||0})" % TIER)
        if s["g"] and ghost_at is None: ghost_at = time.time() - t0
        if s["g"]: seen.append(s["t"])
        if OUT and s["g"] and s["o"] > 0.9 and ghost_at is not None:
            dt = time.time() - t0 - ghost_at
            if shots == 0 and dt > 0.45: shot(P, "02_gauge_finger_press_40"); shots = 1
            elif shots == 1 and dt > 1.25: shot(P, "03_gauge_finger_drag_100"); shots = 2
        if ghost_at is not None and not s["g"] and time.time() - t0 - ghost_at > 2: break
        time.sleep(0.03)
    lg = P.js(LOG); order = [t for i, t in enumerate(seen) if i == 0 or t != seen[i - 1]]
    ok("5G: on arrival the scene plays, then the hand hint starts (after the clock, not over it)", ghost_at is not None and ghost_at > 2.2 and lg.get("demo", 0) >= 1 and lg.get("hint", 0) >= 1, {"ghost_after_s": ghost_at and round(ghost_at, 1), "log": lg})
    ok("5G: the gauge follows the fingertip 40 -> 60 -> 100, twice", order[:7] in ([3, 0, 1, 2, 0, 1, 2], [0, 1, 2, 0, 1, 2], [0, 1, 2, 0, 1, 2, 3]) or (order.count(0) >= 2 and order.count(2) >= 2 and order.count(1) >= 2), order)
    time.sleep(1.6); e = P.js("({t:%s,unl:document.getElementById('network').classList.contains('is-unl'),layer:!!document.querySelector('.g5-meter .afd-layer')})" % TIER)
    ok("5G: the hint fades and the scene is back on its rest frame (Unlimited)", e["t"] == 3 and e["unl"] and not e["layer"], e)
    h0 = P.js("Afford.log.hint"); P.swipe(dy=-200, y0=300); time.sleep(1.2); P.swipe(dy=200, y0=600); time.sleep(4.5)
    ok("5G: it fires once (away and back: no second hint)", P.js("!document.querySelector('.g5-meter .afd-layer')"), {"hints": [h0, P.js("Afford.log.hint")]})
    # the arc is a real control
    P.js("window.scrollTo(0,document.querySelector('#network').parentNode.getBoundingClientRect().top+scrollY+120)"); time.sleep(1.2)
    def arc(deg):
        return P.js("(function(){var r=document.querySelector('.g5-meter').getBoundingClientRect(),R=r.width*104/240,a=%s*Math.PI/180;return [r.left+r.width/2+R*Math.cos(a),r.top+r.height/2+R*Math.sin(a)]})()" % deg)
    a = arc(216); P.tap(a[0], a[1]); time.sleep(1.1)
    ok("5G: a tap on the arc at 40 picks 40 Mbps", P.js(TIER) == 0 and P.js("document.querySelector('.g5-p').dataset.v||document.querySelector('.g5-p').textContent") == "D6,000", P.js(TIER))
    y0 = P.js("Math.round(scrollY)"); P.touch("touchStart", [tuple(arc(250))])
    for d in range(254, 326, 6):
        time.sleep(0.03); P.touch("touchMove", [tuple(arc(d))])
    mid = P.js("document.querySelector('.g5-meter').classList.contains('is-drag')"); P.touch("touchEnd", []); time.sleep(1.0)
    ok("5G: a drag along the arc to 100 picks 100 Mbps, the page does not move", P.js(TIER) == 2 and mid and abs(P.js("Math.round(scrollY)") - y0) < 3, {"tier": P.js(TIER), "dragging": mid})
    c = pos(P, ".g5-meter", 0.5, 0.8); y0 = P.js("Math.round(scrollY)")
    P.swipe(dy=150, y0=c[1], x=c[0], n=8); time.sleep(0.8); y1 = P.js("Math.round(scrollY)")
    ok("5G: an up-down swipe that starts on the gauge still scrolls the page", y1 - y0 > 60 and P.js(TIER) == 2, {"moved": y1 - y0})
    # ---------- 4 a pinned scene: the light that says the page goes on ----------
    P.js("window.scrollTo(0,document.querySelector('#network').parentNode.getBoundingClientRect().top+scrollY+200)"); time.sleep(0.4); P.swipe(dy=20, y0=700, n=3)
    w = wait_for(P, "!!document.querySelector('.af-more.on')", 7, 0.1); time.sleep(0.9); shot(P, "09_pinned_scene_scroll_light")
    ok("pinned 5G scene, visitor still: the scroll light appears", w is not None and w > 2.5, {"after_s": w and round(w, 1)})
    P.swipe(dy=30, y0=700, n=3); time.sleep(0.7)
    ok("pinned scene: it leaves on the first touch", P.js("!document.querySelector('.af-more.on')"))
    w = wait_for(P, "!!document.querySelector('.af-more.on')", 7, 0.1); c = pos(P, ".af-more"); P.tap(c[0], c[1]); time.sleep(1.8)
    ok("pinned scene: a tap on it takes the visitor to the next section", P.js("document.querySelector('#router').getBoundingClientRect().top") < 420, P.js("Math.round(document.querySelector('#router').getBoundingClientRect().top)"))

    # ---------- 5 the sliders and the device row: walked and put back ----------
    def walk(sel, cen, read, name, shotname, t_shot):
        center(P, cen); v0 = P.js(read); vals = set(); t0 = time.time(); g = None; sd = False
        while time.time() - t0 < 9:
            s = P.js("({v:%s,g:!!document.querySelector('%s .afd-dot')})" % (read, sel))
            if s["g"] and g is None: g = time.time() - t0
            vals.add(s["v"])
            if OUT and g is not None and not sd and time.time() - t0 - g > t_shot: shot(P, shotname); sd = True
            if g is not None and not s["g"] and time.time() - t0 - g > 2: break
            time.sleep(0.04)
        time.sleep(0.8); v1 = P.js(read)
        ok("%s: the fingertip walks the real control and puts it back" % name, g is not None and len(vals) >= 3 and v1 == v0, {"start": v0, "seen": sorted(vals), "end": v1})
    walk(".mix-control", ".mix-control", "+document.getElementById('mixRange').value", "Mix Bundles slider", "04_mix_slider_finger", 1.3)
    walk("#rxCalls", "#rxRange", "+document.getElementById('rxRange').value", "talk calculator slider", "05_talk_slider_finger", 1.3)
    walk("#devices", ".dev-row", "Math.round(document.querySelector('.dev-row').scrollLeft/20)", "device cards row", "06_devices_swipe_finger", 1.3)
    ok("device row: its snap is back after the hint", P.js("document.querySelector('.dev-row').style.scrollSnapType") == "")
    # a touch ends a hint for good (the Mix slider, fresh page below)

    # ---------- 6 the outlets ----------
    P.js("(function(){var e=document.querySelector('.out-tip');window.scrollTo(0,e.getBoundingClientRect().top+scrollY-200)})()"); time.sleep(0.35); P.swipe(dy=24, y0=760, n=4)
    w = wait_for(P, "document.querySelectorAll('.out-a .afd-pulse').length>=3", 5, 0.03); shot(P, "07_outlets_tap_wave")
    tipon = P.js("document.querySelector('.out-tip').classList.contains('af-on')")
    g = wait_for(P, "(function(){var d=document.querySelector('.out-a .afd-dot');return !!d&&+d.style.opacity>0.9})()", 5, 0.03); shot(P, "08_outlets_finger_on_pin")
    ok("outlets: a wave of rings runs over the rows, the tip line pulses with it, the fingertip taps the first pin", w is not None and tipon and g is not None, {"wave_s": w and round(w, 1), "tip": tipon, "log": P.js(LOG)})
    P.js("window.__clk=null;document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.out-a');if(a)window.__clk={href:a.href,target:a.target,prevented:e.defaultPrevented,trusted:e.isTrusted}},false)")
    n_before = len(P.c.send("Target.getTargets").get("targetInfos", []))
    c = pos(P, ".out-a", 0.865, 0.5); P.tap(c[0], c[1]); time.sleep(1.5)
    k = P.js("window.__clk") or {}
    tg = [t.get("url", "") for t in P.c.send("Target.getTargets").get("targetInfos", [])]
    ok("outlets: a tap on a row is a real click on a Google Maps directions link (new tab, not prevented)", bool(k) and k.get("href", "").startswith("https://www.google.com/maps/dir/?api=1&destination=Africell+Banjul") and k.get("target") == "_blank" and not k.get("prevented") and k.get("trusted"), k)
    ok("outlets: the browser opened Google Maps in a new tab", len(tg) > n_before and any("google." in u and "maps" in u for u in tg), [u[:90] for u in tg])
    ok("outlets: the tap ended the hint (rings and fingertip gone)", P.js("!document.querySelector('.out-list .afd-pulse')&&!document.querySelector('.out-a .afd-layer')") or wait_for(P, "!document.querySelector('.out-list .afd-pulse')&&!document.querySelector('.out-a .afd-layer')", 1) is not None, P.js(LOG))
    hrefs = P.js("[].map.call(document.querySelectorAll('a.out-a'),function(a){return a.href.indexOf('https://www.google.com/maps/dir/?api=1&destination=Africell+')===0&&a.target==='_blank'})")
    ok("outlets: all 26 rows are Google Maps directions links", len(hrefs) == 26 and all(hrefs), len(hrefs))
    e = P.js("window.__errs"); ok("no console errors (page 1)", not e, e)
finally:
    P.close()

# ---------- 7 a touch ends a hint for good; the tap-to-dial hints ----------
P = Phone()
try:
    P.load(URL, 3.0); unlock(P)
    center(P, ".mix-control")
    w = wait_for(P, "(function(){var d=document.querySelector('.mix-control .afd-dot');return !!d&&+d.style.opacity>0.9})()", 5, 0.03); time.sleep(0.5)
    c = pos(P, "#mixRange", 0.12, 0.5); P.tap(c[0], c[1]); time.sleep(0.6)
    lg = P.js(LOG)
    ok("Mix slider: the visitor's finger on it ends the hint at once, for good", w is not None and P.js("!document.querySelector('.mix-control .afd-dot')") and lg.get("hintStop", 0) >= 1, lg)
    v = P.js("+document.getElementById('mixRange').value"); time.sleep(3.0)
    ok("Mix slider: and the hint leaves the control where the visitor put it", P.js("+document.getElementById('mixRange').value") == v and P.js("!document.querySelector('.mix-control .afd-layer')"), v)
    # gauge: a touch during the hint
    P.js("window.scrollTo(0,document.querySelector('#network').getBoundingClientRect().top+scrollY-140)"); time.sleep(0.12); P.swipe(dy=120)
    w = wait_for(P, "(function(){var d=document.querySelector('.g5-meter .afd-dot');return !!d&&+d.style.opacity>0.9})()", 9, 0.03); time.sleep(0.9)
    c = pos(P, "button[data-tier=\"1\"]"); h0 = P.js("Afford.log.hintStop"); P.tap(c[0], c[1]); time.sleep(1.3)
    ok("5G: a touch during the hint stops it at once and the visitor's pick stands (60 Mbps)", w is not None and P.js("!document.querySelector('.g5-meter .afd-dot')") and P.js("Afford.log.hintStop") == h0 + 1 and P.js(TIER) == 1, {"tier": P.js(TIER)})
    time.sleep(2.5); ok("5G: nothing moves it afterwards", P.js(TIER) == 1 and P.js("!document.querySelector('.g5-meter .afd-layer')"))
    # tap-to-dial codes
    center(P, ".afm-codes"); t0 = P.js("Afford.log.tap")
    w = wait_for(P, "document.querySelectorAll('.afm-codes .afd-pulse').length>=1", 5, 0.03)
    g = wait_for(P, "(function(){var d=document.querySelector('.afm-codes .afd-dot');return !!d&&+d.style.opacity>0.9})()", 5, 0.03); shot(P, "10_afrimoney_tap_to_dial")
    ok("Afrimoney codes: rings + a fingertip say they dial on a tap", w is not None and g is not None and P.js("document.querySelector('.afm-codes a').getAttribute('href')") == "tel:*777%23", P.js("document.querySelector('.afm-codes a').getAttribute('href')"))
    center(P, ".help-big")
    g = wait_for(P, "(function(){var d=document.querySelector('.help-big .afd-dot');return !!d&&+d.style.opacity>0.9})()", 6, 0.03); shot(P, "11_help_111_tap_to_call")
    ok("111: the fingertip says it calls on a tap", g is not None and P.js("document.querySelector('.help-big').getAttribute('href')") == "tel:111")
    e = P.js("window.__errs"); ok("no console errors (page 2)", not e, e)
finally:
    P.close()

# ---------- 8 reduced motion: nothing runs ----------
P = Phone()
try:
    P.c.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-reduced-motion", "value": "reduce"}]})
    P.load(URL, 1.0); t0 = time.time(); mx = 0
    while time.time() - t0 < 9: mx = max(mx, P.js("Math.round(scrollY)")); time.sleep(0.1)
    ok("reduced motion: the tool knows, and the page never moves by itself", P.js("!!(window.Afford&&Afford.reduced)") and mx == 0 and P.js("Afford.log.peek") == 0, {"max_scroll": mx, "log": P.js(LOG)})
    for sel in ("#network", ".mix-control", "#rxRange", ".dev-row", ".out-tip", ".afm-codes"):
        P.js("(function(){var e=document.querySelector('%s');window.scrollTo(0,e.getBoundingClientRect().top+scrollY-240)})()" % sel); time.sleep(0.3); P.swipe(dy=20, y0=700, n=3); time.sleep(2.6)
        mx = max(mx, P.js("document.querySelectorAll('.afd-layer,.afd-pulse,.afd-dot,.af-more').length"))
    lg = P.js(LOG)
    ok("reduced motion: no fingertip, no ring, no scroll light, no demo anywhere", mx == 0 and lg.get("demo") == 0 and lg.get("tap") == 0 and lg.get("hint") == 0, {"nodes": mx, "log": lg})
    ok("reduced motion: the controls still work (a tier button picks its plan)", P.js("(function(){document.querySelector('button[data-tier=\"2\"]').click();return document.querySelector('.g5-p').textContent})()") == "D11,000")
    e = P.js("window.__errs"); ok("no console errors (reduced motion)", not e, e)
finally:
    P.close()
print("T_AFFORD", "PASS" if not bad else "FAIL (%d)" % bad); sys.exit(1 if bad else 0)
