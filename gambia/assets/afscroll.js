/* AfScroll - where the page REALLY is, on every frame.
   An iPhone scrolls on its own thread and tells the page its position late: every frame while the finger is on the glass, but
   only about 10 times a second while the page glides after a flick. Anything a script places from window.scrollY (or from
   getBoundingClientRect) then stands still for 6-8 frames and jumps: "it moves in pieces". No emulator shows it.
   This keeps the last reported position and its speed, and between two reports carries the position forward the way the
   glide really goes (the speed dies off like iOS momentum). When the true number lands it blends to it. Scripts ask
   AfScroll.get(now) once per frame instead of reading the scroll position, and AfScroll.on(fn) gives them a frame on every
   frame the page is moving - not only when a scroll event happens to arrive.
   Desktop (mouse, wheel, smooth scroll) is untouched: get() returns the plain scroll position there. */
(function (W) {
  'use strict';
  if (W.AfScroll) return;
  var M = Math, d = document;
  var touch = !!(W.matchMedia && W.matchMedia('(hover: none), (pointer: coarse)').matches) || /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (/[?&]predict=0/.test(location.search)) touch = false;   // ?predict=0 : a test switch
  var TAU = 500;              // iOS momentum: the speed falls by e every ~500 ms
  var lastY = W.scrollY || 0, lastT = performance.now(), v = 0, gap = 16, cur = lastY, curT = 0, memoT = -1, subs = [], raf = 0, maxY = 1e9, limT = 0, finger = false;
  function limits() { maxY = M.max(0, (d.documentElement.scrollHeight || 0) - (W.innerHeight || 0)); }
  W.addEventListener('scroll', function () {
    var t = performance.now(), y = W.scrollY || 0, dt = t - lastT;
    if (dt > 2 && dt < 320) {
      var vr = (y - lastY) / dt;
      if (M.abs(vr) > 14) v = 0;                                   // a jump (a link, a script), not a finger: nothing to carry on
      else { v = dt > 28 ? vr * M.exp(-dt / 2 / TAU) : vr; gap = dt > gap ? M.min(dt, 220) : gap + (dt - gap) * 0.3; }   // late reports: the speed NOW is lower than the average since the last one
    } else if (dt >= 320) { v = 0; gap = 16; }
    lastY = y; lastT = t; if (t - limT > 1500) { limT = t; limits(); } wake();
  }, { passive: true });
  // finger on the glass: reports come every frame, so carry on for one frame at most; released: the glide reports late
  W.addEventListener('touchstart', function () { finger = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (e) { W.addEventListener(e, function (ev) { finger = !!(ev.touches && ev.touches.length); }, { passive: true }); });
  function predicted(now) {
    if (!touch) return lastY;
    var age = Math.max(0, now - lastT);
    if (age > 450 || !v) return lastY;
    var a = M.min(age, finger ? 24 : M.max(140, gap * 1.25));     // never run further ahead than the next report is due
    var y = lastY + v * TAU * (1 - M.exp(-a / TAU));
    return lastY < 0 || lastY > maxY ? lastY : M.max(0, M.min(maxY, y));   // the rubber band at the ends is the phone's own
  }
  function get(now) {
    if (!touch) return W.scrollY || 0;
    if (now === memoT) return cur;
    memoT = now;
    var target = predicted(now), dt = curT ? M.min(100, now - curT) : 0; curT = now;
    // a short blend hides the small correction when a true number lands
    cur = dt ? cur + (target - cur) * (1 - M.exp(-dt / 40)) : target;
    if (M.abs(target - cur) < 0.05 || M.abs(target - cur) > 2400) cur = target;
    return cur;
  }
  function loop(now) {
    raf = 0;
    var y = get(now);
    for (var i = 0; i < subs.length; i++) { try { subs[i](y, now); } catch (e) { /* */ } }
    if (now - lastT < 600 || M.abs(predicted(now) - cur) > 0.05) raf = W.requestAnimationFrame(loop); else curT = 0;
  }
  function wake() { if (touch && subs.length && !raf) raf = W.requestAnimationFrame(loop); }
  W.addEventListener('resize', limits); W.addEventListener('load', limits); limits();
  W.AfScroll = {
    touch: touch,
    get: get,                                                     // the page's position on this frame
    ahead: function (now) { return touch ? get(now) - (W.scrollY || 0) : 0; },   // how far the page really is past what layout reports
    on: function (fn) { subs.push(fn); },                          // fn(y, now) on every frame while the page moves (touch screens)
    stat: function () { return { gap: M.round(gap), v: +v.toFixed(2) }; }
  };
})(window);

/* AFHeat (1207 heat) - ONE place for the phone's heat rules, used by every canvas loop (hero3d, globe, dust).
   - AFHeat.cap: 30 on touch screens (an ambient loop draws every 2nd vsync), 0 = no cap (desktop).
     AFHeat.next(fn, ambient): schedule the next frame; ambient + cap = a short timer, then a frame - the phone can idle between.
   - THERMAL GUARD: loops report each drawn frame (AFHeat.tick(dtMs, targetMs)). If frames run late for 2 s (average > 24 ms
     at 60 fps, > ~41 ms at 30 fps) the page steps ONE quality tier down (AFQ high > mid > low: lower pixel ratio, fewer dots)
     and fires 'afq' + 'afheat'. Never back up in the same visit. At most 2 steps, 4 s apart, never in the first 3 s.
   - AFHeat.saveData / AFHeat.reduce: Save-Data and prefers-reduced-motion. */
(function (W) {
  'use strict';
  if (W.AFHeat) return;
  var n = navigator, mm = function (q) { return !!(W.matchMedia && W.matchMedia(q).matches); };
  var touch = mm('(hover: none), (pointer: coarse)') || /Android|iPhone|iPad/i.test(n.userAgent);
  var saveData = !!(n.connection && n.connection.saveData);
  var H = W.AFHeat = { touch: touch, cap: (touch || saveData) && !/[?&]cap=0/.test(location.search) ? 30 : 0, saveData: saveData,
    reduce: mm('(prefers-reduced-motion: reduce)'), level: 0 };
  var TIERS = { low: [1.25, 0.5], mid: [1.5, 0.75], high: [2, 1] }, t0 = performance.now(), lastStep = 0, sum = 0, cnt = 0, winT = 0;
  H.next = function (fn, ambient) {
    if (ambient && H.cap) return W.setTimeout(function () { W.requestAnimationFrame(fn); }, 1000 / H.cap - 1000 / 60 - 3);
    return W.requestAnimationFrame(fn);
  };
  H.tick = function (dt, target) {
    var now = performance.now();
    if (dt > 250 || dt <= 0 || document.hidden || now - t0 < 3000 || H.level >= 2) return;
    sum += dt - (target || 16.7); cnt++;
    if (!winT) winT = now;
    if (now - winT < 2000) return;
    var late = sum / Math.max(1, cnt); sum = 0; cnt = 0; winT = now;
    if (late > 7.3 && now - lastStep > 4000) H.step();
  };
  H.step = function () {
    var A = W.AFQ; lastStep = performance.now(); H.level++;
    if (A && !A.forced && A.tier !== 'low') {
      var t = A.tier === 'high' ? 'mid' : 'low'; A.tier = t; A.dpr = Math.min(W.devicePixelRatio || 1, TIERS[t][0]); A.k = TIERS[t][1];
      var c = document.documentElement.classList; c.remove('q-low', 'q-mid', 'q-high'); c.add('q-' + t);
      try { W.dispatchEvent(new Event('afq')); } catch (e) { /* */ }
    }
    try { W.dispatchEvent(new Event('afheat')); } catch (e) { /* */ }
  };
})(window);
