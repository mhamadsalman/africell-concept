/* WordFX - WORDS MOVE TO THEIR MEANING (1207e, his law: «editing the words to match its meaning, the same rule in YouTube
   animations»). A word that names a thing behaves like it:
     data-wordfx="ring"  111 (a call): gathers out of the network's dust, then the footer's sparks fall in a calm trickle
                         off the foot of each "1" (1207f: no bursts).
     data-wordfx="her"   Amie (a girl's name): her pink - a gradient fill that sweeps in, a hand-drawn swash that ends in a
                         heart, three sparkles that pop and twinkle.
   One-shot moves; the trickle stops off screen. Reduced motion: the words stand still, styled.
   Design concept - not the official Africell website */
(function () {
  'use strict';
  var d = document, W = window, M = Math;
  if (!d.querySelector('[data-wordfx]')) return;
  var reduce = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]wfx=0/.test(location.search);
  var coarse = !!(W.matchMedia && W.matchMedia('(pointer: coarse)').matches);
  var COLS = ['#902C8E', '#A01775', '#F26BC4', '#F38130', '#C4529E', '#F26BC4'];

  function onSight(el, share, fn) {
    if (!('IntersectionObserver' in W)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      var e = es[es.length - 1]; if (e.isIntersecting && e.intersectionRatio >= share) { io.disconnect(); fn(); }
    }, { threshold: [0, share] });
    io.observe(el);
  }

  /* ---------------- HER: Amie gets her pink ---------------- */
  function star(cx, cy, r) { return 'M' + cx + ' ' + (cy - r) + 'Q' + cx + ' ' + cy + ' ' + (cx + r) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy + r) + 'Q' + cx + ' ' + cy + ' ' + (cx - r) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy - r) + 'Z'; }
  function her(el) {
    el.classList.add('wfx-her');
    el.insertAdjacentHTML('beforeend',
      '<svg class="wfx-swash" viewBox="0 0 260 70" aria-hidden="true" focusable="false"><defs><linearGradient id="wfxPk" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#C2187E"/><stop offset=".55" stop-color="#F26BC4"/><stop offset="1" stop-color="#F38130"/></linearGradient></defs>' +
      '<path class="s1" pathLength="1" d="M6 40C58 56 150 58 212 34C230 27 236 14 226 11C214 8 211 29 231 31C238 32 242 31 245 29"/>' +
      '<path class="s2" pathLength="1" d="M252 34C240 26 241 15 248 15C250 15 252 17 252 19C252 17 254 15 256 15C263 15 264 26 252 34Z"/></svg>' +
      '<svg class="wfx-spark" viewBox="0 0 60 60" aria-hidden="true" focusable="false">' +
      '<path d="' + star(30, 26, 14) + '" fill="#F26BC4"/><path d="' + star(51, 8, 7) + '" fill="#FFA8D8"/><path d="' + star(10, 48, 6) + '" fill="#F38130"/></svg>');
    if (reduce) { el.classList.add('wfx-on', 'wfx-still'); return; }
    onSight(el, 0.9, function () { setTimeout(function () { el.classList.add('wfx-on'); }, 600); });
  }

  /* ---------------- RING (1207f): 111 gathers, then the FOOTER'S SPARKS fall off the foot of each "1" ----------------
     His words: «I want them to come from the bottom of the 1 and go down not up, like the bottom ones at the bottom of the
     website». The footer's exact spark: its sprite stops (core, .95 at .18, .28 at .45, 0), sizes (dust 2-6, sparks 3-8),
     fade-in 8% / fade-out, twinkle, drag .12^dt and side sway - mirrored to fall. Brand colours (AfDust 'logo' palette: the
     footer sprite in brand colours, as on the light header), because the ground here is white. A calm trickle, never a burst;
     it sleeps off screen and while the tab is hidden. */
  var FC = ['144,44,142', '160,23,117', '243,129,48', '200,90,190'], SPC = {};
  function fspr(c) {
    if (SPC[c]) return SPC[c];
    var s = d.createElement('canvas'); s.width = s.height = 64; var g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(' + c + ',1)'); r.addColorStop(.18, 'rgba(' + c + ',.95)'); r.addColorStop(.45, 'rgba(' + c + ',.28)'); r.addColorStop(1, 'rgba(' + c + ',0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (SPC[c] = s);
  }
  function ring(b) {
    var host = b.parentNode;
    if (reduce || !W.requestAnimationFrame) return;
    var cv = d.createElement('canvas'); cv.className = 'wfx-ring'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    var ctx = cv.getContext('2d'); if (!ctx) { cv.remove(); return; }
    b.classList.add('wfx-wait');
    var DPR = M.min(W.devicePixelRatio || 1, coarse ? 1.5 : 2), PAD = 0, PADB = 0, bw = 0, bh = 0, CW = 0, CH = 0, pts = [], foot = [], A = null, S = [];
    var raf = 0, last = 0, t0 = 0, phase = 0, vis = false, shown = false, lw = 0, acc = 0, T = 0;
    function layout() {
      var hb = host.getBoundingClientRect(), r = b.getBoundingClientRect();
      bw = r.width; bh = r.height; PAD = M.round(bh * 0.5); PADB = M.round(bh * 1.3);   // room below for the fall
      CW = bw + PAD * 2; CH = bh + PAD + PADB;
      cv.style.left = (r.left - hb.left - PAD).toFixed(1) + 'px'; cv.style.top = (r.top - hb.top - PAD).toFixed(1) + 'px';
      cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
      cv.width = M.round(CW * DPR); cv.height = M.round(CH * DPR);
      lw = W.innerWidth;
      sample();
    }
    function sample() {
      var cs = getComputedStyle(b), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 0.78;
      var pt = parseFloat(cs.paddingTop) || 0, ls = parseFloat(cs.letterSpacing) || 0;
      var oc = d.createElement('canvas'); oc.width = M.max(1, M.ceil(bw)); oc.height = M.max(1, M.ceil(bh));
      var o = oc.getContext('2d');
      o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
      var m = o.measureText('1'), fa = m.fontBoundingBoxAscent || fs * 0.9, fd = m.fontBoundingBoxDescent || fs * 0.25;
      var base = pt + (lh - (fa + fd)) / 2 + fa, x = parseFloat(cs.paddingLeft) || 0, txt = (b.textContent || '').trim();
      o.fillStyle = '#000';
      for (var i = 0; i < txt.length; i++) { o.fillText(txt[i], x, base); x += o.measureText(txt[i]).width + ls; }
      var w = oc.width, h = oc.height, data = o.getImageData(0, 0, w, h).data;
      var step = M.max(2, M.round(M.sqrt(bw * bh / (coarse ? 560 : 900))));
      var on = function (xx, yy) { return xx >= 0 && yy >= 0 && xx < w && yy < h && data[(yy * w + xx) * 4 + 3] > 120; };
      pts = []; foot = []; var low = 0;
      for (var y = 0; y < h; y += step) for (var xx = 0; xx < w; xx += step) if (on(xx, y)) { pts.push([xx + PAD, y + PAD]); if (y > low) low = y; }
      // the foot of each "1": ink pixels with nothing under them, in the glyphs' lowest band
      for (var fx = 0; fx < w; fx++) for (var fy = h - 1; fy >= 0; fy--) if (data[(fy * w + fx) * 4 + 3] > 120) { if (fy >= low - step * 2) foot.push([fx + PAD, fy + PAD]); break; }
      pts.r = step * 0.46;
    }
    function spawn() {
      if (!foot.length) return;
      var e = foot[(M.random() * foot.length) | 0], spark = M.random() < .3;
      S.push({ x: e[0], y: e[1] - 1, vx: (M.random() - .5) * (spark ? 30 : 16), vy: spark ? 30 + M.random() * 40 : 18 + M.random() * 26,
        life: spark ? 1.8 + M.random() * 1.4 : 2.6 + M.random() * 2.2, t: 0, s: spark ? 3 + M.random() * 5 : 2 + M.random() * 4, col: (M.random() * FC.length) | 0, tw: M.random() * 6.28 });
    }
    function kick() { if (!raf && !d.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      var dt = M.min(0.05, (now - last) / 1000), t = W.__wfxHold != null ? W.__wfxHold : (now - t0) / 1000; last = now; T += dt;   // __wfxHold: QA stills
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, CW, CH);
      var more = false;
      if (phase === 1 && A) {
        var fade = M.max(0, M.min(1, (t - 1.3) / 0.55)), r = pts.r;
        for (var i = 0; i < A.length; i++) {
          var p = A[i], k = M.max(0, M.min(1, (t - p.dl) / 0.95)), e = 1 - M.pow(1 - k, 3);
          var x = p.sx + (p.tx - p.sx) * e, y = p.sy + (p.ty - p.sy) * e;
          ctx.globalAlpha = (0.2 + 0.8 * M.min(1, k * 1.6)) * (1 - fade);
          ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, r * (0.7 + 0.3 * e), 0, 6.283); ctx.fill();
        }
        if (t > 1.2 && !shown) { shown = true; b.classList.add('wfx-in'); }
        if (t > 1.2 && phase === 1) phase = 1.5;                       // the trickle starts as the digits land
        if (fade >= 1) { A = null; phase = 2; }
        more = true;
      }
      if (phase >= 1.5 && vis && !d.hidden) {
        acc += dt * (coarse ? 12 : 16);
        while (acc >= 1) { acc -= 1; if (S.length < 70) spawn(); }
        more = true;
      }
      var y0 = PAD + bh, fall = CH - y0;
      for (var j = S.length - 1; j >= 0; j--) {
        var s = S[j]; s.t += dt;
        if (s.t >= s.life || s.y > CH + 10) { S.splice(j, 1); continue; }
        var dq = M.pow(.12, dt); s.vx *= dq; s.vy = s.vy * dq + 6 * dt; if (s.vy < 14) s.vy = 14;
        s.x += s.vx * dt + M.sin(T * 1.6 + s.tw) * 8 * dt; s.y += s.vy * dt;
        var fq = s.t / s.life, aq = (fq < .08 ? fq / .08 : 1 - (fq - .08) / .92) * (.7 + .3 * M.sin(T * 7 + s.tw)) * M.min(1, ((CH - s.y) / fall) * 1.8);
        ctx.globalAlpha = M.max(0, aq) * .9; var sq = s.s * (1.15 - fq * .4);
        ctx.drawImage(fspr(FC[s.col]), s.x - sq, s.y - sq, sq * 2, sq * 2);
      }
      ctx.globalAlpha = 1;
      if (more || S.length) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, CW, CH);
    }
    function gather() {
      layout();
      if (!pts.length) { b.classList.add('wfx-in'); phase = 2; kick(); return; }
      A = pts.map(function (q) {
        var ang = M.random() * 6.283, rad = (0.55 + M.random() * 0.75) * M.max(CW, bh + PAD * 2) * 0.5;
        return { tx: q[0], ty: q[1], sx: CW / 2 + M.cos(ang) * rad, sy: PAD + bh / 2 + M.sin(ang) * rad * 0.8, dl: (q[0] / CW) * 0.4 + M.random() * 0.18, c: COLS[(M.random() * COLS.length) | 0] };
      });
      phase = 1; t0 = performance.now(); kick();
    }
    W.__wfxRing = function () { S = []; shown = false; b.classList.remove('wfx-in'); phase = 0; gather(); };   // QA: replay
    onSight(host, 0.5, function () {
      var go = function () { if (phase === 0) gather(); };
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(go, go); else go();
      setTimeout(function () { b.classList.add('wfx-in'); }, 3500);   // a safety net: the number never stays hidden
    });
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) {
      vis = es[es.length - 1].isIntersecting;
      if (vis && phase >= 1.5) kick();
    }, { rootMargin: '60px 0px' }).observe(cv);
    else vis = true;
    d.addEventListener('visibilitychange', function () { if (!d.hidden && vis && phase >= 1.5) kick(); });
    W.addEventListener('resize', function () { if (phase === 2 && W.innerWidth !== lw) layout(); }, { passive: true });
  }

  var go = function () {
    Array.prototype.forEach.call(d.querySelectorAll('[data-wordfx]'), function (el) {
      var k = el.getAttribute('data-wordfx');
      try { if (k === 'her') her(el); else if (k === 'ring') ring(el); } catch (e) { el.classList.add('wfx-in'); }
    });
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', go); else go();
})();
