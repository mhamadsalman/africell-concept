/* The Africell concept's sound as a RECIPE on the shared engine (assets/site-sound-mix.js; master: Websites\tools\site-sound-mix.js).
   The old hand-made engine (assets/sound.js, AfSound) translated 1:1: the same 11 one-shots - same pitches, envelopes, timings,
   the same short echo (0.13 s, feedback .3, low-pass 2600) - written as voices. No music, no ambient bed: only small one-shots per
   moment. `hello` is the first-touch cue (unlock: true): it is heard on the very first swipe.
   Volumes live in ONE place: THE LEVEL TABLE below (master dB + bus dB + per-sound dB) + the mixer's paste (mix: {}).
   Tune on the phone with ?mix=1, check with: python Websites\tools\sound_mix.py <this site>\index.html
   The old global stays as a thin alias at the bottom (window.AfSound: fx, on, ac, start, wants, mute, toggle, ui ...), so the
   head's first-swipe script, site.js, n87scene.js and globe.js run unchanged. */
(function (W) {
  'use strict';
  if (!W.SiteSound) return;                                  // the engine never arrived: the page stays a plain page (head script: 60 ms rule)
  var D = W.document;

  /* ============================ THE LEVEL TABLE (the only place volumes are set) ============================ */
  var LEVEL = {
    master: -23,                                             // dB (the old LIVE_GAIN .22 was -13.2)
    bus: { amb: 0, music: 0, ui: 0, accent: 0 },             // dB per bus (amb and music are empty: no bed, no music)
    sound: {                                                 // dB per sound, on top of its bus
      hello: 4, whoosh: 6, chime: -5, land: 0, msg: -4, sent: -3, done: -5, swell: 2,     // accent bus: the moments
      peak: -2, step: 2,                                                              // 1207b: the bundle climb + its peak
      // 1207f: hello -3 -> +4 and whoosh 3 -> 6: the first swipe must be HEARD on a phone speaker (1207a's first-scroll sound was
      // the +9 whoosh; 1207d cut it to +3 behind a speed gate and the first scroll went silent)
      tap: 3, tick: 9, typing: 3                                                      // ui bus: the small touches
    }
  };
  var L = LEVEL.sound;

  /* the old bell(): a soft glass bell, three inharmonic partials [ratio, gain, decay x] */
  var BELL = [[1, 1, 1], [2.76, 0.3, 1 / 1.8], [5.4, 0.1, 1 / 2.6]];
  function bell(at, f, v, d, pan) { return { o: 'sine', f: f, at: at, a: 0.003, v: v, d: d, h: BELL, pan: pan }; }
  function tone(at, f0, f1, fd, a, v, d, pan) { var x = { o: 'sine', f: f0, at: at, a: a, v: v, d: d, pan: pan || 0 }; if (f1 !== f0) { x.to = f1; x.fd = fd; } return x; }
  function air(at, dur, type, f0, f1, q, v, a, pan) { return { n: 'white', type: type, f: f0, to: f1, q: q, v: v, a: a, dur: dur, at: at, pan: pan || 0 }; }

  var SND = W.SiteSound({
    name: 'africell-concept',
    gain: LEVEL.master,
    bus: LEVEL.bus,
    phone: { hp: 160, presence: 3 },                         // touch screens: the sound sits where a phone speaker plays
    space: { time: 0.13, fb: 0.3, lp: 2600, wet: 0.32, send: { amb: 0, music: 0, ui: 0.4, accent: 0.4 } },
    unlock: false,                                           // this file calls SoundUnlock itself (below), with the AfSound start
    hello: 'hello',                                          // the first-touch cue, played the moment the sound begins
    breath: false,                                           // no music to breathe
    scenes: {                                                // no beds: the scenes exist so sound_mix.py can measure each part
      hero:    { el: '#top',       demo: [[0.1, 'hello'], [5, 'tap']] },
      numbers: { el: '#numbers',   demo: [[2, 'whoosh'], [5, 'chime'], [9, 'tap']] },
      network: { el: '#network',   demo: [[2, 'whoosh'], [5, 'tick'], [7, 'tick'], [9, 'tap']] },
      bundles: { el: '#bundles',   demo: [[2, 'whoosh'], [4, 'tick'], [5, 'tick'], [7, 'tap'], [9, 'chime']] },
      money:   { el: '#afrimoney', demo: [[2, 'whoosh'], [4, 'land'], [8, 'land']] },
      story:   { el: '#story',     demo: [[2, 'whoosh'], [5, 'tick'], [8, 'tick']] },
      esim:    { el: '#esim',      demo: [[2, 'whoosh'], [4, 'tick'], [5.5, 'tick'], [7, 'chime']] },
      care:    { el: '#help',      demo: [[2, 'whoosh'], [6, 'tap']] },
      help:    { el: '#amie',      demo: [[2, 'whoosh'], [3.5, 'typing'], [4.6, 'msg'], [6, 'tap'], [6.8, 'sent'], [8, 'typing'], [9.2, 'done']] },
      footer:  { el: '.ftr',       demo: [[2, 'swell'], [8, 'tap']] }
    },
    sounds: {
      /* ---- the moments (accent bus: a cue that meets another waits its turn, never drops; no pitch variation) ---- */
      hello:  { bus: 'accent', db: L.hello, unlock: true, ring: 1.8,
                v: [air(0, 0.8, 'bandpass', 300, 2000, 1.1, 0.22, 0.1, 0), bell(0.12, 1046.5, 0.3, 1.6, -0.1), bell(0.24, 1568, 0.22, 1.8, 0.15)] },
      whoosh: { bus: 'accent', db: L.whoosh, ring: 0.9,
                v: [air(0, 0.9, 'bandpass', 260, 1700, 1.2, 0.2, 0.5, -0.2), air(0.08, 0.8, 'bandpass', 380, 2300, 1.6, 0.1, 0.45, 0.25)] },
      chime:  { bus: 'accent', db: L.chime, ring: 2.4,
                v: [bell(0, 1318.5, 0.3, 2.2, -0.15), bell(0.14, 1975.5, 0.26, 2.6, 0.15), bell(0.3, 2637, 0.1, 2.4, 0)] },
      land:   { bus: 'accent', db: L.land, ring: 1.3,
                v: [bell(0, 1568, 0.14, 1.3, -0.3), tone(0, 196, 150, 0.4, 0.01, 0.12, 0.5, 0)] },
      msg:    { bus: 'accent', db: L.msg, ring: 0.3,
                v: [tone(0, 560, 900, 0.07, 0.003, 0.3, 0.12, 0.15), tone(0.05, 1350, 1350, 0, 0.002, 0.07, 0.12, 0.15)] },
      sent:   { bus: 'accent', db: L.sent, ring: 0.3,
                v: [tone(0, 980, 640, 0.06, 0.002, 0.22, 0.08, -0.15), air(0, 0.05, 'bandpass', 1800, 3600, 1, 0.05, 0.01, -0.15)] },
      done:   { bus: 'accent', db: L.done, ring: 2.4,
                v: [bell(0, 1046.5, 0.24, 2, -0.2), bell(0.12, 1318.5, 0.24, 2.2, 0), bell(0.24, 1568, 0.26, 2.8, 0.2)] },
      swell:  { bus: 'accent', db: L.swell, ring: 3.5,
                v: [air(0, 2.6, 'bandpass', 180, 1200, 0.9, 0.16, 2.2, 0), bell(1.6, 784, 0.16, 3.5, -0.3), bell(1.9, 1174.7, 0.12, 3.5, 0.3)] },
      /* 1207b THE CLIMB (as QCell's plan switch): one rising tone per bundle step, pitched by the step (D5 F#5 A5 B5), and THE PEAK
         when the biggest bundle lands: a rising chord + a sparkle tail. All in the phone-speaker band, sines only. */
      step0: { bus: 'accent', db: L.step, ring: 0.4, v: [tone(0, 470, 587.3, 0.08, 0.006, 0.16, 0.2, 0), tone(0.012, 880, 1174.7, 0.035, 0.005, 0.05, 0.13, 0)] },
      step1: { bus: 'accent', db: L.step, ring: 0.4, v: [tone(0, 585, 740, 0.08, 0.006, 0.16, 0.21, 0), tone(0.012, 1110, 1480, 0.035, 0.005, 0.05, 0.13, 0)] },
      step2: { bus: 'accent', db: L.step, ring: 0.4, v: [tone(0, 695, 880, 0.08, 0.006, 0.16, 0.22, 0), tone(0.012, 1320, 1760, 0.035, 0.005, 0.05, 0.13, 0)] },
      step3: { bus: 'accent', db: L.step, ring: 0.4, v: [tone(0, 780, 987.8, 0.08, 0.006, 0.16, 0.23, 0), tone(0.012, 1480, 1975.5, 0.035, 0.005, 0.05, 0.13, 0)] },
      peak:  { bus: 'accent', db: L.peak, ring: 2.8,
               v: [air(0, 0.5, 'bandpass', 500, 2600, 1.2, 0.12, 0.28, 0), tone(0, 880, 1174.7, 0.12, 0.006, 0.2, 0.5, -0.1),
                   bell(0.12, 1174.7, 0.24, 1.8, -0.2), bell(0.2, 1480, 0.22, 2, 0.2), bell(0.28, 1760, 0.2, 2.4, 0),
                   bell(0.42, 2349.3, 0.09, 1.4, -0.3), bell(0.5, 2960, 0.07, 1.2, 0.3), bell(0.58, 3520, 0.05, 1, 0)] },
      /* ---- the small touches (ui bus: rate-limited, a hair of variation per play) ---- */
      tap:    { bus: 'ui', db: L.tap,
                v: [tone(0, 920, 620, 0.06, 0.002, 0.32, 0.09, 0), air(0, 0.018, 'highpass', 4200, 4200, 0.7, 0.06, 0.001, 0)] },
      tick:   { bus: 'ui', db: L.tick,
                v: [air(0, 0.016, 'bandpass', 2800, 2500, 2.2, 0.24, 0.001, 0), tone(0, 1800, 1800, 0, 0.001, 0.06, 0.03, 0)] },
      typing: { bus: 'ui', db: L.typing, ring: 0.4,
                v: { n: 'white', type: 'bandpass', f: 3000, to: 2800, q: 3, v: 0.05, a: 0.002, dur: 0.02, pan: 0.2, x: 3, sp: 0.13 } }
    },
    interactions: [
      { sel: 'button, .btn, a, [role="button"], input[type="range"]', on: 'tap', sound: 'tap' },   // soft taps on buttons, links, choices
      { sel: 'main > section', on: 'enter', sound: 'whoosh', gap: 7, once: true, down: true, max: 4, fade: 2.5, maxSpeed: 1400 },   // 1207d: a whisper on the first 4 NEW chapters only, softer each time, then silence
      { sel: '.ftr', on: 'enter', sound: 'swell', gap: 1.6 }                                      // a calm swell when the footer arrives
    ],
    mix: {}                                                  // THE PASTE: "Copy settings" from ?mix=1 goes here
  });
  W.SND = SND;

  /* ============================ the old global, kept as a thin alias ============================ */
  var root = D.documentElement;
  var A = {
    scene: 'main', debug: {},
    get on() { return !!SND.on; },                           // sound started (n87scene.js reads it)
    get muted() { return !!SND.muted; },
    fx: function (name) { SND.play(name); },                 // site.js, n87scene.js, globe.js
    ac: function () { var c = SND.ac(); if (c) A.debug.ctx = c; return c; },   // the head's first-swipe script builds the engine at touchstart
    wants: function () { return SND.wants(); },
    start: function () { var was = SND.on; SND.start(); if (was && SND.muted) SND.mute(false); A.ui(); },
    mute: function (m) { SND.mute(!!m); A.ui(); },
    toggle: function () { if (!SND.on) A.start(); else A.mute(!SND.muted); },
    setScene: function (name) { A.scene = name; if (SND.cfg.scenes[name]) SND.scene(name); },
    render: function (events, seconds) { return W.__renderSound(events, seconds); },
    ui: function () {                                        // html classes: snd-on = sounding now, snd-heard = started once
      var live = !!SND.on && !SND.muted;
      root.classList.toggle('snd-on', live); root.classList.toggle('snd-heard', !!SND.on);
    }
  };
  W.AfSound = A;
  A.ui();
  /* the unlock: sound-unlock.js owns every gesture, resume and interruption (no cover: the first swipe on the hero is the touch).
     Tools (smooth.py's clock, window.__vt) have no gesture to wait for the audio: the first input starts the log. */
  if (W.__vt) {
    var EV = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'], go = function () { EV.forEach(function (e) { D.removeEventListener(e, go, true); }); A.start(); };
    EV.forEach(function (e) { D.addEventListener(e, go, true); });
  } else if (W.SoundUnlock) {
    W.SoundUnlock({ context: A.ac, start: A.start, isOn: A.wants, cover: null });
  } else {                                                   // sound-unlock.js failed to load: plain gestures still start the sound
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (e) { D.addEventListener(e, function () { A.start(); }, { capture: true, passive: true }); });
  }
})(window);
