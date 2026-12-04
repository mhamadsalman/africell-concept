/* Look upgrade round (2026-12-04). Design concept, not the official Africell website.
   Look 6 - the finger light: a soft magenta/orange light under the finger (or cursor) that crosses a card grid;
            it passes once by itself when the grid first comes into view, then follows the finger and fades on release.
   Look 7 - the sliding words: huge brand-gradient words the scroll slides sideways.
   Phone law: one rAF per frame at most, work only while on screen (IntersectionObserver), transforms/opacity only,
   prefers-reduced-motion = no self-moving light and the words stand still. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var hasIO = 'IntersectionObserver' in w;
  var raf = w.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  /* ================= Look 6: the finger light ================= */
  function fingerLight(grid, cardSel, radius) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(cardSel)), lights = [];
    if (!cards.length) return;
    cards.forEach(function (c) {
      c.classList.add('glow-card');
      c.style.setProperty('--glr', radius + 'px');
      var gl = d.createElement('span'); gl.className = 'gl'; gl.setAttribute('aria-hidden', 'true');
      gl.innerHTML = '<b></b><s></s><i></i>';
      c.insertBefore(gl, c.firstChild);
      lights.push([gl.firstChild, gl.lastChild]);
    });
    var px = 0, py = 0, queued = false, live = !hasIO, swept = false;
    function paint() {
      queued = false;
      for (var k = 0; k < cards.length; k++) {
        var r = cards[k].getBoundingClientRect();
        var t = 'translate3d(' + (px - r.left - radius).toFixed(1) + 'px,' + (py - r.top - radius).toFixed(1) + 'px,0)';
        lights[k][0].style.transform = t; lights[k][1].style.transform = t;
      }
    }
    function at(x, y) { if (x === px && y === py && grid.classList.contains('glow-on')) return; px = x; py = y; if (!queued) { queued = true; raf(paint); } }
    var offT = 0;
    function on() { clearTimeout(offT); grid.classList.add('glow-live'); grid.classList.add('glow-on'); }
    function off() { grid.classList.remove('glow-on'); clearTimeout(offT); offT = setTimeout(function () { grid.classList.remove('glow-live'); }, 700); }
    function finger(e) {
      if (!live) return;
      var t = e.touches ? e.touches[0] : e;
      if (!t) return;
      if (anims.length) stopSweep();
      at(t.clientX, t.clientY); on();
    }
    grid.addEventListener('touchstart', finger, { passive: true });
    grid.addEventListener('touchmove', finger, { passive: true });
    grid.addEventListener('touchend', off, { passive: true });
    grid.addEventListener('touchcancel', off, { passive: true });
    grid.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') finger(e); }, { passive: true });
    grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') off(); }, { passive: true });
    // a horizontal card rail moves the cards under a resting finger: keep the light where the finger is
    grid.addEventListener('scroll', function () { if (grid.classList.contains('glow-on')) at(px, py); }, { passive: true });

    // the light passes once by itself, left to right, the first time the grid is well in view
    // the self-pass runs on the compositor (Web Animations, transform + opacity): no work on the main thread while it plays.
    // Every card gets the same duration and easing, its keyframes the same light path in its own coordinates,
    // so the pieces line up into ONE light crossing the row.
    var anims = [];
    function stopSweep() { anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* */ } }); anims = []; }
    function sweep() {
      if (reduce || swept) return;
      swept = true;
      var g = grid.getBoundingClientRect(), T = 1700, N = 6;
      if (!cards[0].animate) return;
      grid.classList.add('glow-live');
      cards.forEach(function (c, k) {
        var r = c.getBoundingClientRect(), frames = [];
        for (var j = 0; j <= N; j++) {
          var e = j / N;
          var x = g.left - radius * .6 + (g.width + radius * 1.2) * e;
          var y = g.top + g.height * (.62 - .3 * Math.sin(Math.PI * e));
          frames.push({ offset: e, opacity: j === 0 || j === N ? 0 : 1,
            transform: 'translate3d(' + (x - r.left - radius).toFixed(1) + 'px,' + (y - r.top - radius).toFixed(1) + 'px,0)' });
        }
        lights[k].forEach(function (el) {
          anims.push(el.animate(frames, { duration: T, easing: 'cubic-bezier(.65,0,.35,1)' }));
        });
      });
      anims[anims.length - 1].onfinish = function () { anims = []; if (!grid.classList.contains('glow-on')) grid.classList.remove('glow-live'); };
    }
    if (hasIO) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          live = en.isIntersecting;
          if (!live) { stopSweep(); off(); }
          else if (en.intersectionRatio >= .55) sweep();
        });
      }, { threshold: [0, .55, 1] }).observe(grid);
    }
  }

  /* ================= Look 7: the sliding words ================= */
  var blocks = [];
  function slidingWords(el) {
    var rows = Array.prototype.slice.call(el.querySelectorAll('.kt-row')).map(function (row) {
      return { row: row, inner: row.querySelector('.kt-in'), anchor: row.querySelector('.kt-a'), dir: +(row.getAttribute('data-dir') || -1), range: 0, rest: 0 };
    });
    var b = { el: el, rows: rows, live: !hasIO };
    blocks.push(b);
    if (hasIO) new IntersectionObserver(function (es) { b.live = es[0].isIntersecting; if (b.live) kick(); }, { rootMargin: '120px 0px' }).observe(el);
  }
  function measure() {
    blocks.forEach(function (b) {
      b.rows.forEach(function (r) {
        r.range = Math.max(0, r.inner.scrollWidth - r.row.clientWidth);
        // the anchor word rests at the left edge when the block sits near the top of the screen (where it is read)
        if (r.anchor) r.rest = Math.min(0, Math.max(-r.range, 20 - r.anchor.offsetLeft));
      });
    });
    kick();
  }
  var kq = false;
  function kick() { if (!kq) { kq = true; raf(slide); } }
  function slide(now) {
    kq = false;
    var vh = w.innerHeight, ahead = w.AfScroll && !reduce ? w.AfScroll.ahead(typeof now === 'number' ? now : performance.now()) : 0;   // a gliding phone reports its position late
    blocks.forEach(function (b) {
      if (!b.live) return;
      var r = b.el.getBoundingClientRect();
      var p = reduce ? .35 : Math.min(1, Math.max(0, (vh - (r.top - ahead)) / (vh + r.height)));
      var pr = (vh * .85) / (vh + r.height), S = .62 * (vh + r.height);
      b.rows.forEach(function (o) {
        var x = o.anchor ? (reduce ? o.rest : Math.min(0, Math.max(-o.range, o.rest + (p - pr) * S * o.dir)))
                         : (o.dir < 0 ? -p * o.range : -(1 - p) * o.range);
        o.inner.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      });
    });
  }

  function init() {
    var doors = d.querySelector('#doors .doors-row');
    if (doors) fingerLight(doors, '.door', 92);
    var devs = d.querySelector('#devices .dev-row');
    if (devs) fingerLight(devs, '.dev', 170);

    Array.prototype.forEach.call(d.querySelectorAll('[data-kt]'), slidingWords);
    measure();
    if (!reduce) {
      w.addEventListener('scroll', function () { if (w.__stall) slide(); else kick(); }, { passive: true });
      if (w.AfScroll) w.AfScroll.on(kick);   // a frame on every frame the page moves
    }
    w.addEventListener('resize', measure, { passive: true });
    w.addEventListener('load', measure);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
