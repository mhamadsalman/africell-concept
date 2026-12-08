# one-off: NO HALF STATES (1206t) - the pinned scenes, the statement, the 87 scene and the hero exit run on a clock on touch
import io
B = r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\assets" + "\\"
def patch(name, pairs):
    p = B + name; t = io.open(p, encoding='utf-8', newline='').read()
    nl = chr(13) + chr(10) if chr(13) in t else chr(10)
    for a, b in pairs:
        a = a.replace(chr(10), nl); b = b.replace(chr(10), nl)
        assert t.count(a) == 1, (name, a[:80], t.count(a))
        t = t.replace(a, b)
    io.open(p, 'w', encoding='utf-8', newline='').write(t)

patch('site.js', [
("  const scrub = (st, render) => {",
"""  /* NO HALF STATES (1206t, law 7g): on touch a pinned scene is never tied to where the finger stopped. The pin is short (about
     one screen, CSS sticky, native scroll, nothing scrolls the page); once the scene is nearly pinned a CLOCK plays the very same
     render(0..1) to its end frame, and scrolling back above it plays it home. Desktop keeps the scrubbed pin as it was.
     o: hold (pin length in screens), dur / back (seconds), enter / leave (screens before the pin). Returns go(p) for taps. */
  const playScene = (el, dist, render, o, before) => {
    if (!eased) { const st0 = pinScene(el, dist, render, before); scrub(st0, render); return { st: st0, go: null }; }
    let p = 0, target = 0, rate = 1, on = false, raf = 0, lastT = 0;
    const tick = now => {
      raf = 0; const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const step = rate * dt; p = Math.abs(target - p) <= step ? target : p + Math.sign(target - p) * step; render(p);
      if (p !== target) raf = requestAnimationFrame(tick);
    };
    const go = (t, r) => {
      target = t; rate = r;
      if (reduce || window.__stall || window.__vtStill) { p = t; render(p); return; }
      if (!raf && p !== target) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    };
    let st = null;
    const check = y => {
      if (!st) return; const yy = y == null ? window.scrollY : y, vh = window.innerHeight;
      if (!on && yy > st.start - vh * o.enter) { on = true; go(1, 1 / o.dur); }
      else if (on && yy < st.start - vh * o.leave) { on = false; go(0, 1 / o.back); }
    };
    st = pinScene(el, () => Math.round(window.innerHeight * o.hold), () => { check(); render(p); }, before);
    scrubbers.push(check);
    window.addEventListener('scroll', () => check(), { passive: true });
    el.setAttribute('data-play', '');
    return { st, go: (t, secs) => { on = true; go(t, Math.max(Math.abs(t - p) / (secs || 0.7), 0.05)); }, at: () => p };
  };
  const scrub = (st, render) => {"""),
("""    const st = pinScene(pin, () => Math.round(window.innerHeight * 1.7), render);
    scrub(st, render);
  }""",
"""    // touch: the five chapters tour themselves on a clock (1.25 s each) and rest on Today; a year on the rail jumps to it
    const pl = playScene(pin, () => Math.round(window.innerHeight * 1.7), render, { hold: 0.8, dur: 6.25, back: 0.9, enter: 0.12, leave: 0.5 });
    if (pl.go) { sec.classList.add('st-play'); labs.forEach((b, k) => b.addEventListener('click', () => pl.go((k + 0.5) / 5, 0.5))); }
  }"""),
("""    const st = pinScene(sec, () => Math.round(window.innerHeight * 2.6), render);
    scrub(st, render);
    // tapping a tier jumps the scene to it
    $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.tier, target = [.18, .44, .69, .94][i];""",
"""    // touch: the gauge climbs the four speeds on a clock and rests on the last; a tap on a tier sends the clock there (no scrolling)
    const pl = playScene(sec, () => Math.round(window.innerHeight * 2.6), render, { hold: 0.9, dur: 3.4, back: 0.9, enter: 0.12, leave: 0.5 });
    const st = pl.st;
    // tapping a tier jumps the scene to it
    $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.tier, target = [.18, .44, .69, .94][i];
      if (pl.go) { pl.go(target, 0.6); return; }"""),
("""    const st = pinScene($('.river-pin', sec), () => { measure(); return Math.round((D.x1 - D.x0) * scale * 0.62); }, render, measure);
    scrub(st, render);
    render(0);""",
"""    // touch: the light travels the whole river on a clock, coast to Basse, and rests there with all 26 outlets lit
    playScene($('.river-pin', sec), () => { measure(); return Math.round((D.x1 - D.x0) * scale * 0.62); }, render, { hold: 0.9, dur: 7, back: 1.1, enter: 0.12, leave: 0.5 }, measure);
    render(0);"""),
("""      gsap.fromTo(ws, { opacity: 0.17 }, {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: el, start: 'top 86%', end: 'bottom 62%', scrub: 0.4 }
      });""",
"""      // touch: the words light up on a clock once the statement is in sight (never half lit where the finger stopped)
      if (eased) gsap.fromTo(ws, { opacity: 0.17 }, { opacity: 1, ease: 'none', duration: 0.5, stagger: 1.7 / Math.max(1, ws.length), scrollTrigger: { trigger: el, start: 'top 78%', toggleActions: 'play none none reverse' } });
      else gsap.fromTo(ws, { opacity: 0.17 }, {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: el, start: 'top 86%', end: 'bottom 62%', scrub: 0.4 }
      });"""),
])

patch('n87scene.js', [
("""    var p = clamp((vh - (r.top - (w.AfScroll ? w.AfScroll.ahead(now || performance.now()) : 0))) / (vh * 0.86));""",
"""    var p = clamp((vh - (r.top - (w.AfScroll ? w.AfScroll.ahead(now || performance.now()) : 0))) / (vh * 0.86));
    // NO HALF STATES (1206t): on touch the scroll only decides WHEN (hysteresis on how far the scene is in sight); a clock plays
    // the same 0..1 to the end frame (2 s) or home (0.7 s), so the scene never rests half risen where the finger stopped
    if (PLAY) {
      if (!pOn && p > 0.19) pOn = true; else if (pOn && p < 0.06) pOn = false;
      var tn = now || performance.now(), pdt = Math.min(0.05, Math.max(0, (tn - pT) / 1000)); pT = tn;
      var tg = pOn ? 1 : 0, stp = pdt / (pOn ? 2.0 : 0.7);
      pC = first ? tg : (Math.abs(tg - pC) <= stp ? tg : pC + (tg > pC ? stp : -stp));
      p = pC; if (pC !== tg) kick();
    }"""),
("  var mx = 0, my = 0, tx = 0, ty = 0, lit = false,",
 "  var PLAY = !!(w.AfScroll && w.AfScroll.touch) && !/[?&]play=0/.test(location.search), pOn = false, pC = 0, pT = 0;\n  var mx = 0, my = 0, tx = 0, ty = 0, lit = false,"),
])

patch('hero3d.js', [
("  if (SDA) root.classList.add('hx-sda');",
"""  // NO HALF STATES (1206t): on touch the exit is played by a clock (see the frame), so the text is written by this script
  var PLAY = touch && !/[?&]play=0/.test(qs), hxOut = false, twOn = false, twFrom = 0, twTo = 0, twT = 0, twDur = 1, hxV = 0;
  if (PLAY) SDA = false;
  if (SDA) root.classList.add('hx-sda');"""),
("""      if (Math.abs(spT - spS) < 0.0004) spS = spT;
      sp = spS;""",
"""      if (Math.abs(spT - spS) < 0.0004) spS = spT;
      sp = spS;
      if (PLAY) {
        /* NO HALF STATES (1206t, law 7g). Two rest frames: the hero whole (0), and its exit played out (text lifted away, the
           camera dived). While most of the hero is on screen it stays whole; once 42% of it has left, a CLOCK plays the same
           exit (the same numbers, 0.9 s) and from there on it follows the page as before; back above 30% a clock brings it home.
           Nothing scrolls the page; the look of every frame is the one of the scrubbed exit. */
        if (!hxOut && spT > 0.42) { hxOut = true; twOn = true; twFrom = hxV; twTo = 0.6; twT = now; twDur = 900; }
        else if (hxOut && spT < 0.30) { hxOut = false; twOn = true; twFrom = hxV; twTo = 0; twT = now; twDur = 600; }
        var tv = twTo;
        if (twOn) { var tk = Math.min(1, (now - twT) / twDur); tv = twFrom + (twTo - twFrom) * easeIO(tk); if (tk >= 1) twOn = false; }
        if (firstDone === false && spT > 0.42) { tv = Math.max(0.6, spT); twOn = false; }   // loaded deep in the page: no replay
        hxV = hxOut ? Math.max(tv, spS >= 0.6 ? hxV + (spS - hxV) * (1 - Math.exp(-dt / 0.07)) : 0, twOn ? 0 : Math.min(hxV, 1)) : tv;
        if (hxOut && !twOn && spS < 0.6) hxV = 0.6;
        sp = hxV;
      }"""),
])
print('ok')
