/* WordFX - WORDS MOVE TO THEIR MEANING (1207e, his law: «editing the words to match its meaning, the same rule in YouTube
   animations»). A word that names a thing behaves like it:
     data-wordfx="ring"  111 (a call): gathers out of the network's dust, then RINGS - two quick bursts of sparks off its
                         edges every few seconds, like a phone. A tap rings it at once.
     data-wordfx="her"   Amie (a girl's name): her pink - a gradient fill that sweeps in, a hand-drawn swash that ends in a
                         heart, three sparkles that pop and twinkle.
   One-shot moves; the ring sleeps between bursts and stops off screen. Reduced motion: the words stand still, styled.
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

  /* ---------------- RING: 111 gathers, then rings like a phone ---------------- */
  function ring(b) {
    var host = b.parentNode;
    if (reduce || !W.requestAnimationFrame) return;
    var cv = d.createElement('canvas'); cv.className = 'wfx-ring'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    var ctx = cv.getContext('2d'); if (!ctx) { cv.remove(); return; }
    b.classList.add('wfx-wait');
    var DPR = M.min(W.devicePixelRatio || 1, 2), PAD = 0, bw = 0, bh = 0, CW = 0, CH = 0, pts = [], edge = [], A = null, S = [];
    var raf = 0, last = 0, t0 = 0, phase = 0, vis = false, timer = 0, shown = false, lw = 0;
    function layout() {
      var hb = host.getBoundingClientRect(), r = b.getBoundingClientRect();
      bw = r.width; bh = r.height; PAD = M.round(bh * 0.5);
      CW = bw + PAD * 2; CH = bh + PAD * 2;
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
      pts = []; edge = [];
      for (var y = 0; y < h; y += step) for (var xx = 0; xx < w; xx += step) {
        if (!on(xx, y)) continue;
        pts.push([xx + PAD, y + PAD]);
        if (!on(xx + step, y) || !on(xx - step, y) || !on(xx, y + step) || !on(xx, y - step)) edge.push([xx + PAD, y + PAD]);
      }
      pts.r = step * 0.46;
    }
    function burst(n, sp) {
      if (!edge.length) return;
      var cx = CW / 2, cy = CH / 2;
      for (var i = 0; i < n; i++) {
        var e = edge[(M.random() * edge.length) | 0], dx = e[0] - cx, dy = e[1] - cy, l = M.sqrt(dx * dx + dy * dy) || 1;
        var a = M.atan2(dy, dx) + (M.random() - 0.5) * 0.9, v = (38 + M.random() * 80) * (sp || 1);
        S.push({ x: e[0], y: e[1], vx: M.cos(a) * v, vy: M.sin(a) * v - 12, age: 0, life: 0.75 + M.random() * 0.6, r: 1 + M.random() * 1.3, c: COLS[(M.random() * COLS.length) | 0] });
      }
      kick();
    }
    function ringRing() { burst(coarse ? 22 : 30); setTimeout(function () { burst(coarse ? 16 : 22, 0.8); }, 190); }
    function cycle() { timer = 0; if (!vis || d.hidden) return; ringRing(); timer = setTimeout(cycle, 2900); }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      var dt = M.min(0.05, (now - last) / 1000), t = W.__wfxHold != null ? W.__wfxHold : (now - t0) / 1000; last = now;   // __wfxHold: QA stills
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
        if (fade >= 1) { phase = 2; A = null; ringRing(); timer = setTimeout(cycle, 2900); }
        more = true;
      }
      for (var j = S.length - 1; j >= 0; j--) {
        var s = S[j]; s.age += dt;
        if (s.age >= s.life) { S.splice(j, 1); continue; }
        s.vx *= 0.975; s.vy = s.vy * 0.975 - 10 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        var a = 1 - s.age / s.life;
        ctx.globalAlpha = a * a; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.55 + 0.45 * a), 0, 6.283); ctx.fill();
      }
      if (more || S.length) raf = requestAnimationFrame(frame);
    }
    function gather() {
      layout();
      if (!pts.length) { b.classList.add('wfx-in'); return; }
      A = pts.map(function (q) {
        var ang = M.random() * 6.283, rad = (0.55 + M.random() * 0.75) * M.max(CW, CH) * 0.5;
        return { tx: q[0], ty: q[1], sx: CW / 2 + M.cos(ang) * rad, sy: CH / 2 + M.sin(ang) * rad * 0.8 + CH * 0.15, dl: (q[0] / CW) * 0.4 + M.random() * 0.18, c: COLS[(M.random() * COLS.length) | 0] };
      });
      phase = 1; t0 = performance.now(); kick();
    }
    W.__wfxRing = function () { if (timer) clearTimeout(timer); timer = 0; S = []; shown = false; b.classList.remove('wfx-in'); phase = 0; gather(); };   // QA: replay
    onSight(host, 0.5, function () {
      var go = function () { if (phase === 0) gather(); };
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(go, go); else go();
      setTimeout(function () { b.classList.add('wfx-in'); }, 3500);   // a safety net: the number never stays hidden
    });
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) {
      vis = es[es.length - 1].isIntersecting;
      if (vis && phase === 2 && !timer) timer = setTimeout(cycle, 600);
      if (!vis && timer) { clearTimeout(timer); timer = 0; }
    }).observe(host);
    host.addEventListener('pointerdown', function () { if (phase === 2) burst(coarse ? 34 : 44, 1.25); }, { passive: true });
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
