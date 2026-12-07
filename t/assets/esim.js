/* esim.js (1207) - THE eSIM SCENE. The Africell SIM dissolves into the site's dots (purple / magenta / orange), they
   stream into the phone and draw the eSIM QR on its screen, the bars fill, "Africell 4G · Connected", "3 GB free".
   Plays ON A CLOCK (6.6 s) once the stage is ~35% in view - no scroll scrubbing, it always ends on the designed rest frame.
   The three steps light in sync; a tap on a step jumps the scene there; "Play again" at the end.
   Light: dot count x AFQ.k, canvas at AFQ.dpr, draws only while on screen, the loop stops at the rest frame.
   prefers-reduced-motion = the rest frame at once. Test hook: window.__esimP = 0..1 holds the scene at that moment. */
(function () {
  'use strict';
  var W = window, D = document;
  var stage = D.getElementById('exStage'); if (!stage) return;
  var sec = stage.closest('section') || D;
  var cv = stage.querySelector('.ex-cv'), ctx = cv && cv.getContext('2d'); if (!ctx) return;
  var sim = stage.querySelector('.ex-sim'), slot = D.getElementById('exSlot'), scr = stage.querySelector('.ex-screen');
  var steps = [].slice.call(sec.querySelectorAll('.ex-step')), replay = sec.querySelector('.ex-replay');
  var reduce = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var Q = function () { return W.AFQ || { dpr: Math.min(W.devicePixelRatio || 1, 2), k: 1, tier: 'high' }; };

  /* ---- the clock (seconds) ---- */
  var DUR = 6.6, T_S2 = 1.3, T_W0 = 1.35, T_W = 1.1, T_S3 = 3.4, T_SC0 = 3.95, T_SC1 = 4.75, T_OK = 4.85, T_GB = 5.4;
  var SEG = [0, T_S2 / DUR, T_S3 / DUR, 1];
  var SIM_A = -9 * Math.PI / 180;

  /* ---- a 21 x 21 QR-like matrix (finders + timing + seeded fill) ---- */
  var seed = 7; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var N = 21, mods = [];
  (function () {
    var m = [], r, c;
    for (r = 0; r < N; r++) { m[r] = []; for (c = 0; c < N; c++) m[r][c] = -1; }
    var fin = function (R, C) {
      for (var y = -1; y <= 7; y++) for (var x = -1; x <= 7; x++) {
        var rr = R + y, cc = C + x; if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
        var ring = Math.max(Math.abs(y - 3), Math.abs(x - 3));
        m[rr][cc] = (ring === 3 || ring <= 1) ? 1 : 0;
      }
    };
    fin(0, 0); fin(0, 14); fin(14, 0);
    for (c = 8; c < 13; c++) { m[6][c] = c % 2 ? 0 : 1; m[c][6] = c % 2 ? 0 : 1; }
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
      if (m[r][c] === -1) m[r][c] = rnd() < 0.47 ? 1 : 0;
      if (m[r][c] === 1) mods.push([r, c]);
    }
  })();

  var hex = function (h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; };
  var PUR = hex('#902C8E'), MAG = hex('#C2187F'), ORA = hex('#F28C28'), GOLD = hex('#EDB54A'), BEAD0 = hex('#E46AD8'), BEAD1 = hex('#FFB8E9');
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var mix = function (a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  var css = function (c, al) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + al + ')'; };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ---- geometry (layout boxes, immune to the reveal transforms) ---- */
  var G = null, P = [];
  var off = function (el) { var x = 0, y = 0; while (el && el !== stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };
  function measure() {
    var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return false;
    var q = Q(), dpr = q.dpr || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var so = off(sim), lo = off(slot), sc = off(scr);
    var qs = slot.offsetWidth * 0.86, cell = qs / N;
    G = { w: w, h: h, sx: so[0] + sim.offsetWidth / 2, sy: so[1] + sim.offsetHeight / 2, sw: sim.offsetWidth, sh: sim.offsetHeight,
      qx: lo[0] + slot.offsetWidth * 0.07, qy: lo[1] + slot.offsetWidth * 0.07, qs: qs, cell: cell,
      rx: sc[0], ry: sc[1], rw: scr.offsetWidth, rh: scr.offsetHeight, k: w / 400, hi: q.tier === 'high', halo: q.tier !== 'low' };
    build(q.k || 1);
    return true;
  }
  function origin() { // a point on the card (local + world), outside the cut corner
    var lx, ly;
    do { lx = rnd() - 0.5; ly = rnd() - 0.5; } while (lx > 0.33 && ly < -0.5 + (lx - 0.33) * 1.353);
    var X = lx * G.sw, Y = ly * G.sh, ca = Math.cos(SIM_A), sa = Math.sin(SIM_A);
    var chip = lx > -0.39 && lx < -0.12 && ly > -0.23 && ly < 0.12;
    return { u: lx + 0.5, x: G.sx + X * ca - Y * sa, y: G.sy + X * sa + Y * ca, chip: chip };
  }
  function flightColor(o) { if (o.chip) return rnd() < 0.55 ? GOLD : ORA; var r = rnd(); return r < 0.5 ? PUR : r < 0.88 ? MAG : ORA; }
  function build(k) {
    seed = 1207; P = [];
    var i, o, p, K = G.k;
    for (i = 0; i < mods.length; i++) { // every dark module of the QR is one dot from the card
      o = origin();
      var r = mods[i][0], c = mods[i][1], tx = G.qx + (c + 0.5) * G.cell, ty = G.qy + (r + 0.5) * G.cell;
      var lift = -(36 + rnd() * 30) * K;
      p = { q: 1, ox: o.x, oy: o.y, tx: tx, ty: ty, s: T_W0 + (1 - o.u) * T_W + rnd() * 0.12, d: 0.95 + rnd() * 0.4,
        c1x: lerp(o.x, tx, 0.3) + (rnd() - 0.5) * 16 * K, c1y: o.y + lift, c2x: lerp(o.x, tx, 0.74), c2y: ty + lift * 0.55,
        col: flightColor(o), end: mix(BEAD0, BEAD1, clamp((r + c) / 40 * 0.7 + rnd() * 0.3)), cr: c, rr: r };
      P.push(p);
    }
    var extra = Math.round(300 * k);
    for (i = 0; i < extra; i++) { // the dust: into the screen glow, or up and away
      o = origin();
      var into = rnd() < 0.62, ex, ey;
      if (into) { ex = G.rx + G.rw * (0.15 + rnd() * 0.7); ey = G.ry + G.rh * (0.2 + rnd() * 0.45); }
      else { ex = o.x + (rnd() * 90 - 15) * K; ey = o.y - (50 + rnd() * 130) * K; }
      var lf = -(24 + rnd() * 50) * K;
      p = { q: 0, ox: o.x, oy: o.y, tx: ex, ty: ey, s: T_W0 + (1 - o.u) * T_W + rnd() * 0.25, d: 0.8 + rnd() * 0.9,
        c1x: lerp(o.x, ex, 0.3) + (rnd() - 0.5) * 40 * K, c1y: o.y + lf, c2x: lerp(o.x, ex, 0.7), c2y: ey + lf * 0.5,
        col: flightColor(o), r: (0.5 + rnd() * 0.9) * Math.max(0.8, K), into: into };
      P.push(p);
    }
  }
  var rr = ctx.roundRect ? function (x, y, s, r) { ctx.beginPath(); ctx.roundRect(x, y, s, s, r); ctx.fill(); } : function (x, y, s) { ctx.fillRect(x, y, s, s); };

  /* ---- the lamps: a white-hot heart, a soft additive halo in the brand tint (no halo on the low tier) ---- */
  var WHITE = [255, 255, 255], LIL = hex('#E07AD6'), SPR = {};
  function sprite(c) {
    var key = c.join(','); if (SPR[key]) return SPR[key];
    var s = D.createElement('canvas'); s.width = s.height = 64; var g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, css(c, 0.95)); gr.addColorStop(0.22, css(c, 0.5)); gr.addColorStop(0.55, css(c, 0.14)); gr.addColorStop(1, css(c, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); SPR[key] = s; return s;
  }
  function lamp(x, y, r, col, base, a, halo) {
    if (halo) { var hs = r * 6.5; ctx.globalAlpha = a * 0.9; ctx.drawImage(sprite(base), x - hs / 2, y - hs / 2, hs, hs); }
    ctx.globalAlpha = a; ctx.fillStyle = css(mix(col, WHITE, 0.3), 1); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.48, 0, 6.283); ctx.fill();
  }
  function bez(p, lp) {
    var e = ease(lp), mt = 1 - e;
    return [mt * mt * mt * p.ox + 3 * mt * mt * e * p.c1x + 3 * mt * e * e * p.c2x + e * e * e * p.tx,
      mt * mt * mt * p.oy + 3 * mt * mt * e * p.c1y + 3 * mt * e * e * p.c2y + e * e * e * p.ty];
  }

  var lastKey = '';
  /* ---- one frame of the scene at time t (s) ---- */
  function draw(t) {
    if (!G) return;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, G.w, G.h);
    var cell = G.cell, i, p, lp, xy, col, base, a, g, r;
    var scan = t > T_SC0 && t < T_SC1 ? (t - T_SC0) / (T_SC1 - T_SC0) : -1, scanY = G.qy + scan * G.qs;
    var qcx = G.qx + G.qs / 2, qcy = G.qy + G.qs / 2, NG = G.hi ? 4 : G.halo ? 3 : 1;
    // 1) the landed beads on the night screen, additive: the QR reads as light
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < P.length; i++) {
      p = P[i]; if (!p.q || t < p.s + p.d) continue;
      var since = t - p.s - p.d, pop = since < 0.25 ? 1 + 0.6 * (1 - since / 0.25) : 1;
      col = p.end; base = LIL;
      if (scan >= 0) { var dy = Math.abs(p.ty - scanY) / cell; if (dy < 2.4) { col = mix(col, ORA, 1 - dy / 2.4); if (dy < 1.2) base = ORA; } }
      if (t > T_OK && t < T_OK + 1.1) { var dd = Math.hypot(p.tx - qcx, p.ty - qcy) / G.qs, wv = T_OK + dd * 0.7, gg = 1 - Math.abs(t - wv) / 0.14; if (gg > 0) { col = mix(col, WHITE, gg); base = MAG; } }
      lamp(p.tx, p.ty, cell * 0.3 * pop, col, base, 1, G.halo);
    }
    // 2) the stream: lamps in flight, each with a short trail so the move reads as one line
    ctx.globalCompositeOperation = 'source-over';
    for (i = 0; i < P.length; i++) {
      p = P[i]; if (t < p.s) continue;
      lp = (t - p.s) / p.d; if (lp >= 1) continue;
      if (p.q) { col = lp > 0.7 ? mix(p.col, p.end, (lp - 0.7) / 0.3) : p.col; r = cell * (0.26 + 0.08 * Math.sin(Math.PI * lp)); a = 1; }
      else { col = p.col; r = p.r * (p.into ? 1 - 0.45 * lp : 1); a = p.into ? 1 - lp * lp : (1 - lp) * 0.9; }
      for (g = NG; g >= 1; g--) { // the trail, faint to bright
        var lg = lp - g * 0.045; if (lg <= 0) continue;
        xy = bez(p, lg); ctx.globalAlpha = a * 0.5 * (1 - g / (NG + 1)); ctx.fillStyle = css(col, 1);
        ctx.beginPath(); ctx.arc(xy[0], xy[1], r * (1 - g * 0.14), 0, 6.283); ctx.fill();
      }
      xy = bez(p, lp);
      lamp(xy[0], xy[1], r, col, p.col, a, p.q ? G.halo : G.hi);
    }
    ctx.globalAlpha = 1;
  }
  var sfx = function (n) { try { if (W.AfSound) W.AfSound.fx(n); } catch (e) { /* */ } };
  function render(pp, live) {
    var t = pp * DUR;
    var s = t < T_S2 ? 1 : t < T_S3 ? 2 : t < T_OK ? 3 : 4;
    var bars = t < T_OK ? 0 : Math.min(4, 1 + Math.floor((t - T_OK) / 0.14));
    var key = s + '|' + bars;
    if (live && lastKey && key !== lastKey) sfx(s === 4 && lastKey.charAt(0) !== '4' ? 'chime' : 'tick');
    lastKey = key;
    stage.setAttribute('data-s', s); stage.setAttribute('data-b', bars);
    stage.classList.toggle('is-chk', t >= 0.55);
    stage.classList.toggle('is-scan', scanOn(t));
    stage.classList.toggle('is-ok', t >= T_OK);
    stage.classList.toggle('is-gb', t >= T_GB);
    if (scanOn(t)) stage.style.setProperty('--sy', clamp((t - T_SC0) / (T_SC1 - T_SC0)).toFixed(3));
    // the card wipes away from the phone side as its dots leave
    var wv = 1 - clamp((t - T_W0) / T_W), mk;
    if (wv >= 1) mk = 'none'; else { var e1 = (wv * 112 - 8).toFixed(1), e2 = (wv * 112 + 2).toFixed(1); mk = 'linear-gradient(90deg,#000 ' + e1 + '%,transparent ' + e2 + '%)'; }
    sim.style.webkitMaskImage = mk; sim.style.maskImage = mk; sim.style.visibility = wv <= 0 ? 'hidden' : '';
    // the steps
    var rest = pp >= 1, cur = s <= 1 ? 0 : s === 2 ? 1 : 2;
    steps.forEach(function (b, i) {
      var f = clamp((pp - SEG[i]) / (SEG[i + 1] - SEG[i]));
      b.style.setProperty('--f', f.toFixed(3));
      var liveStep = !rest && i === cur;
      b.classList.toggle('is-live', liveStep); b.classList.toggle('is-done', rest || f >= 1);
      if (liveStep) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    draw(t);
  }
  function scanOn(t) { return t >= T_SC0 - 0.05 && t < T_SC1 + 0.05; }

  /* ---- play on a clock, only while on screen ---- */
  var p = 0, playing = false, vis = false, started = false, last = 0, raf = 0, afforded = false;
  function frame(now) {
    raf = 0; if (!playing || !vis) { last = 0; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    p = Math.min(1, p + dt / DUR); render(p, true);
    if (p >= 1) { playing = false; atRest(); } else raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && playing && vis) { last = 0; raf = requestAnimationFrame(frame); } }
  function play(from) {
    started = true; if (!G) measure();
    if (reduce) { p = 1; render(1); atRest(); return; }
    p = from; playing = true; lastKey = ''; if (replay) replay.hidden = true; render(p); kick();
  }
  function atRest() {
    if (replay) replay.hidden = false;
    if (!afforded && W.Afford && W.Afford.tap) { afforded = true; try { W.Afford.tap(steps, { label: 'Tap a step', id: 'esim-steps', watch: stage }); } catch (e) { /* */ } }
  }
  steps.forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (reduce) { started = true; p = [0.16, 0.2, 1][i]; render(p); return; }
      play(SEG[i]);
    });
  });
  if (replay) replay.addEventListener('click', function () { play(0); });

  function init() {
    measure(); render(reduce ? 1 : 0);
    if (reduce) { p = 1; started = true; atRest(); }
    if ('IntersectionObserver' in W) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          vis = en.isIntersecting;
          if (vis && !started && en.intersectionRatio >= 0.34) play(0);
          if (vis) kick();
        });
      }, { threshold: [0, 0.35] }).observe(stage);
    } else if (!started) { p = 1; render(1); atRest(); }
    var rz = function () { if (measure()) render(p); };
    if ('ResizeObserver' in W) new ResizeObserver(rz).observe(stage); else W.addEventListener('resize', rz);
    W.addEventListener('afq', rz);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(rz);
  }
  try {
    Object.defineProperty(W, '__esimP', { configurable: true,
      get: function () { return p; },
      set: function (v) { playing = false; started = true; p = clamp(+v || 0); measure(); render(p); if (replay) replay.hidden = p < 1; } });
  } catch (e) { /* */ }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
