/* intro.js - the brand intro that catches the first natural swipe (phone-sound-unlock). The inline head script adds
   html.su-on + .hx-wait when Web Audio exists; sound-unlock.js (via sound.js) calls window.__suEnter on the first
   swipe / tap / click / wheel / key. On enter: the event 'su:enter' fires ONCE on window as the exit begins, .hx-wait
   leaves (the hero's CSS entrance plays), html gets .su-in (the signal opens over the hero, one transform), then display:none.
   Variant A adds the footer's sparks to the intro's logo: one small canvas around the mark, stopped when the intro leaves. */
(function () {
  'use strict';
  var d = document.documentElement;
  if (!d.classList.contains('su-on')) return;
  var c = document.getElementById('intro'), fx = null;
  window.__suEnter = function () {
    if (window.__suIn) return; window.__suIn = 1;
    d.classList.remove('hx-wait'); d.classList.add('su-in');
    try { window.dispatchEvent(new Event('su:enter')); } catch (e) { /* */ }
    if (fx) fx.leave();
    setTimeout(function () { if (fx) fx.stop(); if (c) c.style.display = 'none'; }, 1000);
    setTimeout(function () { d.classList.add('intro-done'); }, 4200);
  };
  /* the swipe / wheel / key that enters belongs to the intro: it never reaches the page's own listeners
     (the hero would read it as "skip the entrance"); same-node listeners (sound-unlock) still run */
  if (c) ['touchmove', 'wheel'].forEach(function (t) { c.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  addEventListener('keydown', function (e) { if (!window.__suIn) e.stopPropagation(); }, true);
  /* sound-unlock.js or sound.js failed to load: never leave the intro up */
  addEventListener('load', function () { setTimeout(function () { if (!window.SoundUnlock || !window.SoundUnlock.instance) window.__suEnter(); }, 50); });

  /* ---- the sparks: the closing screen's own (site.js initFooterFx: same sprite, colours, drag, twinkle), rising out of
     the logo's letters and arcs. Canvas = the logo's neighbourhood only, at most 1.5x and 160k pixels. ---- */
  fx = (function () {
    var cv = c && c.querySelector('.iv-fx'), M = Math;
    if (!cv || !cv.getContext || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return null;
    var ctx = cv.getContext('2d'); if (!ctx) return null;
    var W = 1, H = 1, K = 1, S = 1, pts = null, P = [], raf = 0, last = 0, T = 0, t0 = 0, live = true, spawn = true, acc = 0, ready = document.readyState === 'complete';
    var COLS = ['232,190,255', '222,232,255', '255,178,112', '255,196,241'];
    var SP = COLS.map(function (col) {
      var s = document.createElement('canvas'); s.width = s.height = 64; var g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(' + col + ',.95)'); r.addColorStop(.45, 'rgba(' + col + ',.28)'); r.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); return s;
    });
    var img = new Image();
    function size() {
      var r = cv.getBoundingClientRect(); W = M.max(1, r.width); H = M.max(1, r.height);
      S = M.min(window.devicePixelRatio || 1, 1.5, M.sqrt(160000 / (W * H)));
      cv.width = M.round(W * S); cv.height = M.round(H * S); pts = null;
      K = (W / 1.32) / 304;                                   /* the footer's sizes and speeds, scaled to this logo (304 px there on a phone) */
    }
    /* the mark's own pixels are the spawn points (logo box inside the canvas: x .16/1.32, y .4614/.86 of it, 1 x .3172 wide) */
    function points() {
      var lw = W / 1.32, lh = lw * 203 / 640, ox = lw * .16, oy = lw * .4614, w = 160, h = 51, out = [];
      try {
        var o = document.createElement('canvas'); o.width = w; o.height = h; var g = o.getContext('2d'); g.drawImage(img, 0, 0, w, h);
        var px = g.getImageData(0, 0, w, h).data;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 140) out.push([ox + x / w * lw, oy + y / h * lh, y < 18 ? 1 : 0]);
      } catch (e) { out = []; }
      if (out.length < 20) for (var i = 0; i < 200; i++) out.push([ox + M.random() * lw, oy + lh * (.3 + M.random() * .6), 0]);
      return out;
    }
    function frame(now) {
      raf = 0; if (!live) return;
      var dt = M.min(.05, last ? (now - last) / 1000 : .016); last = now; T += dt;
      if (!t0) { if (!ready) { raf = requestAnimationFrame(frame); return; } t0 = now; }   /* the trickle starts once the page's own load work is over */
      var age = (now - t0) / 1000;
      if (spawn && pts) {                                      /* nothing before the letters land, then the footer's steady trickle */
        acc += dt * 30 * M.max(0, M.min(1, (age - .1) / 1.2));
        while (acc >= 1) {
          acc -= 1; if (P.length > 150) continue;
          var p = pts[(M.random() * pts.length) | 0], arc = p[2] && age > .6;
          if (p[2] && !arc) continue;
          P.push({ x: p[0], y: p[1], vx: (M.random() - .5) * 50 * K, vy: (-30 - M.random() * 70) * K, life: 2.2 + M.random() * 2, t: 0, s: (3.5 + M.random() * 8) * K * (arc ? 1.15 : 1), col: arc ? 2 : (M.random() * 4) | 0, tw: M.random() * 6.28 });
        }
      }
      ctx.setTransform(S, 0, 0, S, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (var i = P.length - 1; i >= 0; i--) {
        var q = P[i]; q.t += dt;
        if (q.t >= q.life) { P.splice(i, 1); continue; }
        var dr = M.pow(.12, dt); q.vx *= dr; q.vy = q.vy * dr - 6 * K * dt;
        q.x += q.vx * dt + M.sin(T * 1.6 + q.tw) * 8 * K * dt; q.y += q.vy * dt;
        var f = q.t / q.life, a = (f < .08 ? f / .08 : 1 - (f - .08) / .92) * (.7 + .3 * M.sin(T * 7 + q.tw)) * M.min(1, q.y / (H * .12));
        if (a <= 0) continue;
        ctx.globalAlpha = a; var ss = q.s * (1.15 - f * .4);
        ctx.drawImage(SP[q.col], q.x - ss, q.y - ss, ss * 2, ss * 2);
      }
      ctx.globalAlpha = 1;
      if (!spawn && !P.length) { live = false; return; }
      raf = requestAnimationFrame(frame);
    }
    function wake() { if (live && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    size();
    img.onload = function () { pts = points(); };
    img.src = 'assets/brand/africell-logo-white.png';
    addEventListener('resize', function () { if (live) { size(); if (img.complete && img.naturalWidth) pts = points(); } });
    addEventListener('load', function () { ready = true; }); setTimeout(function () { ready = true; }, 2500);
    document.addEventListener('visibilitychange', wake);
    wake();
    return {
      leave: function () { spawn = false; },
      stop: function () { live = false; if (raf) cancelAnimationFrame(raf); raf = 0; P.length = 0; }
    };
  })();
})();
