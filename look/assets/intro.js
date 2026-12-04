/* intro.js - the brand intro that catches the first natural swipe (phone-sound-unlock). The inline head script adds
   html.su-on + .hx-wait when Web Audio exists; sound-unlock.js (via sound.js) calls window.__suEnter on the first
   swipe / tap / click / wheel / key. On enter: the event 'su:enter' fires ONCE on window as the exit begins, .hx-wait
   leaves (the hero's CSS entrance plays), html gets .su-in (the intro glides up, one transform), then display:none. */
(function () {
  'use strict';
  var d = document.documentElement;
  if (!d.classList.contains('su-on')) return;
  var c = document.getElementById('intro');
  window.__suEnter = function () {
    if (window.__suIn) return; window.__suIn = 1;
    d.classList.remove('hx-wait'); d.classList.add('su-in');
    try { window.dispatchEvent(new Event('su:enter')); } catch (e) { /* */ }
    setTimeout(function () { if (c) c.style.display = 'none'; }, 1000);
    setTimeout(function () { d.classList.add('intro-done'); }, 4200);
  };
  /* the swipe / wheel / key that enters belongs to the intro: it never reaches the page's own listeners
     (the hero would read it as "skip the entrance"); same-node listeners (sound-unlock) still run */
  if (c) ['touchmove', 'wheel'].forEach(function (t) { c.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  addEventListener('keydown', function (e) { if (!window.__suIn) e.stopPropagation(); }, true);
  /* sound-unlock.js or sound.js failed to load: never leave the intro up */
  addEventListener('load', function () { setTimeout(function () { if (!window.SoundUnlock || !window.SoundUnlock.instance) window.__suEnter(); }, 50); });
})();
