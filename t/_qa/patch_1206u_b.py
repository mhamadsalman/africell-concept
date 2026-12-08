# 1206u, second pass on assets/site.js: the shared Afford tool is called only on ARRIVAL (onArrive wrapper), never at page load
import io
P = r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\assets\site.js"
t = io.open(P, encoding='utf-8', newline='').read()
crlf = '\r\n' in t
t = t.replace('\r\n', '\n')
a = """      return xy(k, host);
    };
  };
"""
assert t.count(a) == 1
t = t.replace(a, a + """  /* WRAPPER around the shared tool (it is not edited): Afford binds its "the visitor touched it, never hint again" listeners the
     moment demo()/tap() is called, so a scroll swipe that merely lands on a big control while the visitor is still on the way to
     it would kill the hint before it was ever shown. Here the tool is called only on ARRIVAL: the thing is `share` in sight, the
     visitor has been still for 450 ms, no other hint is on, `ready()` says yes. The returned function cancels a pending arrival
     (the visitor really used the control first). */
  const onArrive = (el, share, go, ready) => {
    if (!AF || !el || !('IntersectionObserver' in window)) return () => {};
    let iv = 0, done = false;
    const vis = () => { const r = el.getBoundingClientRect(), H = window.innerHeight; return r.height > 0 && r.width > 0 ? (Math.min(r.bottom, H) - Math.max(r.top, 0)) / Math.min(r.height, H) : 0; };
    const stop = () => { done = true; io.disconnect(); if (iv) clearInterval(iv); iv = 0; };
    const tick = () => {
      if (d.hidden || AF.sinceInput() < 450 || root.classList.contains('menu-open') || $('.afd-layer') || vis() < share || (ready && !ready())) return;
      stop(); go();
    };
    const io = new IntersectionObserver(es => {
      const on = es[es.length - 1].isIntersecting;
      if (on && !iv && !done) iv = setInterval(tick, 180); else if (!on && iv) { clearInterval(iv); iv = 0; }
    }, { threshold: [0, .5] });
    io.observe(el);
    return stop;
  };
  const NOW = { still: 0, share: 0.01 };   // the tool's own arrival: at once (ours has just said yes)
""")
i = t.index("    /* the hint: the scene's own clock climbs the speeds first (touch)")
j = t.index("  /* ---------------- 1206u: the site tells a first-time visitor what to do")
gauge = """    /* the hint: the scene's own clock climbs the speeds first (touch); when it rests the fingertip presses the arc at 40 and drags
       it over the top to 100, twice - the gauge follows it, as it will follow the visitor - and the scene goes back to its rest */
    if (AF) {
      const inner = $('.g5-inner', sec) || sec;
      let kicked = false;
      const ready = () => {
        if (!pl.go) return true;
        const p = pl.at(); if (p >= 0.98) return true;
        if (!kicked && p < 0.02) { kicked = true; pl.go(1, 2.7); }   // the visitor stopped just short of the pin: play it for them
        return false;
      };
      const cancel = onArrive(meter, 0.6, () => {
        let lastT = 0, loop = 1, over = false, tm = 0, li = -1, lp = 0;
        const fin = natural => { if (over) return; over = true; clearTimeout(tm); inner.removeEventListener('pointerdown', hit, true); inner.removeEventListener('touchstart', hit, true); if (natural && pl.go) pl.go(1, 0.9); };
        const hit = e => { if (e.isTrusted !== false) fin(false); };
        inner.addEventListener('pointerdown', hit, true); inner.addEventListener('touchstart', hit, { capture: true, passive: true });
        AF.demo(meter, Object.assign({ id: 'g5', touch: inner, hint: 'turn', loops: 2, travel: 1500, label: 'Drag to choose', labelAt: [.5, -.085],
          path: t => {
            if (t < lastT - 0.5) loop++; lastT = t;
            if (!over && pl.go) {
              const i = t < 0.19 ? 0 : t < 0.69 ? 1 : 2;
              if (i !== li || loop !== lp) { li = i; lp = loop; pl.go(TG[i], i ? 0.3 : 0.5); }
              if (loop >= 2 && t === 1 && !tm) tm = setTimeout(() => fin(true), 620);
            }
            const r = meter.getBoundingClientRect(), a = (216 + 108 * t) * Math.PI / 180, R = r.width * 104 / 240;   // 40 sits at 216 deg, 100 at 324
            return { x: r.width / 2 + R * Math.cos(a), y: r.height / 2 + R * Math.sin(a) };
          } }, NOW));
      }, ready);
      // the visitor picked a plan first: they know, no hint
      const used = e => { if (e.isTrusted !== false) cancel(); };
      meter.addEventListener('pointerdown', e => { if (tierAtXY(e.clientX, e.clientY) >= 0) used(e); });
      $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', used));
    }
  }

"""
t = t[:i] + gauge + t[j:]
i = t.index("    /* 3 SLIDERS: the fingertip takes the real thumb for a walk")
j = t.index("  }\n", t.index("    if (eased) AF.tap($$('#story .st-labs b')"))
body = """    /* 3 SLIDERS: the fingertip takes the real thumb for a walk (there, then back to where it stood) */
    const slide = (range, host, to, o) => {
      if (!range || !host) return;
      const min = +range.min, max = +range.max, step = +range.step || 1, TH = 30;
      const set = v => { v = Math.round(v / step) * step; if (+range.value !== v) { range.value = v; range.dispatchEvent(new Event('input', { bubbles: true })); } };
      const cancel = onArrive(range, 0.6, () => {
        const from = +range.value;
        AF.demo(range, Object.assign({ host: host, touch: host, hint: 'drag', loops: 2, travel: 1350,
          path: driven(host, k => {
            const hr = host.getBoundingClientRect(), r = range.getBoundingClientRect(), f = (from + (to - from) * k - min) / (max - min);
            return { x: r.left - hr.left + TH / 2 + (r.width - TH) * f, y: r.top - hr.top + r.height / 2 };
          }, k => set(from + (to - from) * k), natural => { if (natural) set(from); }) }, NOW, o));
      });
      host.addEventListener('input', e => { if (e.isTrusted) cancel(); });
      host.addEventListener('click', e => { if (e.isTrusted) cancel(); });
    };
    slide($('#mixRange'), $('.mix-control'), 4, { id: 'mix', label: 'Slide to choose', labelAt: [.5, -.2] });
    slide($('#rxRange'), $('#rxCalls'), 120, { id: 'rx' });
    /* 4 THE DEVICE CARDS (a sideways row on phones): the fingertip swipes the row to the next card and back */
    const row = $('.dev-row');
    if (row && row.scrollWidth > row.clientWidth + 24) {
      const far = () => Math.min(170, row.scrollWidth - row.clientWidth);
      const cancel = onArrive(row, 0.5, () => {
        if (row.scrollLeft > 4) return;
        row.style.scrollSnapType = 'none';
        AF.demo(row, Object.assign({ id: 'devrow', touch: row, hint: 'drag', loops: 2, travel: 1250, label: 'Swipe', labelAt: [.5, .5],
          path: driven(row, k => { const r = row.getBoundingClientRect(); return { x: r.width * (.8 - .52 * k), y: r.height * .43 }; },
            k => { row.scrollLeft = far() * k; }, () => { row.style.scrollSnapType = ''; }) }, NOW));
      });
      row.addEventListener('scroll', () => { if (row.style.scrollSnapType !== 'none' && row.scrollLeft > 4) cancel(); }, { passive: true });
    }
    /* 5 TAPS: the things that act on a tap but look like pictures */
    const taps = (els, share, o, also) => { if (els.length) onArrive(o.watch || els[0], share, () => { AF.tap(els, Object.assign({}, NOW, o)); if (also) also(); }); };
    const tip = $('.out-tip');
    taps($$('.out-a'), 0.6, { id: 'outlets', max: 8, gap: 120, at: [.865, .5] }, () => { if (tip) setTimeout(() => tip.classList.add('af-on'), 150); });   // the tip line pulses once, with the wave
    taps($$('.afm-codes .code-card'), 0.6, { id: 'afmcodes', at: [.82, .5], label: 'Tap to dial', labelAt: [1.02, -.2] });
    taps($$('.mix-how a.code'), 0.6, { id: 'mixcode', ghost: false });
    taps($$('.n87-field'), 0.6, { id: 'n87', ghost: false });
    taps($$('.help-big'), 0.6, { id: 'help111', at: [.16, .5], label: 'Tap to call', labelAt: [.5, 1.08] });
    if (eased) taps($$('#story .st-labs b'), 0.6, { id: 'styears', ghost: false, gap: 110, watch: $('#story .st-labs') });
"""
t = t[:i] + body + t[j:]
if crlf:
    t = t.replace('\n', '\r\n')
io.open(P, 'w', encoding='utf-8', newline='').write(t)
print('patched')
