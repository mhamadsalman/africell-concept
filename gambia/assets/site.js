/* Africell Gambia - luxury concept. Design concept, not the official Africell website. */
(function () {
  'use strict';
  const d = document, root = d.documentElement;
  const $ = (s, c) => (c || d).querySelector(s);
  const $$ = (s, c) => Array.from((c || d).querySelectorAll(s));
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const reduce = mm('(prefers-reduced-motion: reduce)');
  const fine = mm('(hover: hover) and (pointer: fine)');
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const hasG = () => !!(window.gsap && !reduce);
  let lenis = null;
  if (mm('(hover: none), (pointer: coarse)') || /Android|iPhone|iPad/i.test(navigator.userAgent)) root.classList.add('is-touch');
  const scrubbers = []; // pinned scenes register a render that can be re-run from the plain scroll position
  // touch screens report their scroll position late while they glide (afscroll.js): there the pinned scenes are drawn on every
  // frame from AfScroll's position, never from the stepping number of a scroll event
  const eased = !!(window.AfScroll && window.AfScroll.touch);
  /* 1206u THE SITE TELLS YOU WHAT TO DO: assets/affordance.js (byte copy of Websites\\tools\\affordance.js). Tools (window.__vt),
     #still and #intro-delay keep the plain page; reduced motion and ?afford=0 are the tool's own. */
  const AF = window.Afford && !window.__vt && !/#still|intro-delay/.test(location.hash) ? window.Afford : null;
  /* the ghost fingertip DRIVES the real control: apply(k) gets 0 -> 1 on its first pass and 1 -> 0 on its second, so the control
     ends where it began; end(natural) once, after the last lift or when the visitor's own finger lands on `touch`. */
  const driven = (touch, xy, apply, end) => {
    let lastT = 0, loop = 1, over = false, tm = 0;
    const fin = natural => { if (over) return; over = true; clearTimeout(tm); touch.removeEventListener('pointerdown', hit, true); touch.removeEventListener('touchstart', hit, true); if (end) end(natural); };
    const hit = e => { if (e.isTrusted !== false) fin(false); };
    touch.addEventListener('pointerdown', hit, true); touch.addEventListener('touchstart', hit, { capture: true, passive: true });
    return (t, host) => {
      if (t < lastT - 0.5) loop++; lastT = t;
      const k = loop % 2 ? t : 1 - t;
      if (!over) { apply(k, loop); if (loop >= 2 && t === 1 && !tm) tm = setTimeout(() => fin(true), 520); }
      return xy(k, host);
    };
  };
  /* WRAPPER around the shared tool (it is not edited): Afford binds its "the visitor touched it, never hint again" listeners the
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
  /* a pinned scene. Desktop: ScrollTrigger pins it, as always. Touch: CSS sticky holds it - the phone's own compositor stops it on
     the exact frame, where a script switching it to fixed acts on a late scroll number and lets the scene slip before it catches */
  const pinScene = (el, dist, render, before) => {
    if (!eased) {
      return ScrollTrigger.create({
        trigger: el, start: 'top top', end: () => '+=' + dist(),
        pin: true, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: self => render(self.progress), onRefresh: self => { if (before) before(); render(self.progress); }
      });
    }
    const wrap = d.createElement('div'), cs = getComputedStyle(el);
    wrap.className = 'pin-sticky'; wrap.style.marginTop = cs.marginTop; wrap.style.marginBottom = cs.marginBottom;
    el.parentNode.insertBefore(wrap, el); wrap.appendChild(el);
    el.style.marginTop = el.style.marginBottom = '0'; el.style.position = 'sticky'; el.style.top = '0';
    const size = () => { wrap.style.height = (el.offsetHeight + dist()) + 'px'; };
    size();
    return ScrollTrigger.create({
      trigger: wrap, start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true,
      onRefreshInit: size, onRefresh: self => { if (before) before(); render(self.progress); }
    });
  };
  /* NO HALF STATES (1206t, law 7g): on touch a pinned scene is never tied to where the finger stopped. The pin is short (about
     one screen, CSS sticky, native scroll, nothing scrolls the page); once the scene is nearly pinned a CLOCK plays the very same
     render(0..1) to its end frame, and scrolling back above it plays it home. Desktop keeps the scrubbed pin as it was.
     o: hold (pin length in screens), dur / back (seconds), enter / leave (screens before the pin). Returns go(p) for taps. */
  const playScene = (el, dist, render, o, before) => {
    if (!eased) { const st0 = pinScene(el, dist, render, before); scrub(st0, render); return { st: st0, go: null }; }
    let p = 0, target = 0, rate = 1, on = false, raf = 0, lastT = 0, scrubDone = false;
    const host = el.closest('section') || el;
    const tick = now => {
      raf = 0; const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const step = rate * dt; p = Math.abs(target - p) <= step || host.classList.contains('offscr') ? target : p + Math.sign(target - p) * step; render(p);   // far off screen: straight to the rest frame, no work nobody sees
      if (p !== target) raf = requestAnimationFrame(tick);
      else if (o.auto && target === 1 && on) autoNext();
    };
    /* 1207b: THE SCENE MOVES ON BY ITSELF. When the clock rests on its end frame and the visitor has not scrolled for a moment,
       a pill says "Scrolling on" and the page glides to the next section; any touch or scroll cancels it. */
    let autoT = 0, autoDone = false, pill = null;
    const autoCancel = () => { clearTimeout(autoT); autoT = 0; if (pill) pill.classList.remove('on'); };
    const autoNext = () => {
      if (autoDone || autoT || reduce) return;
      if (!pill) { pill = d.createElement('div'); pill.className = 'auto-pill'; pill.innerHTML = '<i></i>Scrolling on'; host.appendChild(pill); }
      const y0 = window.scrollY;
      setTimeout(() => { if (autoT) pill.classList.add('on'); }, 500);
      autoT = setTimeout(() => {
        autoT = 0; if (Math.abs(window.scrollY - y0) > 40 || !on) { autoCancel(); return; }
        autoDone = true; pill.classList.remove('on');
        const base = el.parentNode.classList.contains('pin-sticky') ? el.parentNode : el, nx = base.nextElementSibling || host.nextElementSibling, y = nx ? nx.getBoundingClientRect().top + window.scrollY - (o.autoOff || 0) : window.scrollY + window.innerHeight;
        if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
      }, o.autoWait || 2200);
      const stop = () => { autoCancel(); ['touchstart', 'wheel'].forEach(t => window.removeEventListener(t, stop)); };
      ['touchstart', 'wheel'].forEach(t => window.addEventListener(t, stop, { passive: true }));
    };
    const go = (t, r) => {
      target = t; rate = r;
      if (reduce || window.__stall || window.__vtStill) { p = t; render(p); return; }
      if (!raf && p !== target) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    };
    let st = null;
    const check = (y, force) => {
      if (!st) return;
      // 1207e: a scene that follows the finger takes ONLY AfScroll's eased y (every frame); the raw scroll event's late, stepping
      // number fought it (one frame eased, the next raw = the judder he felt)
      if (y == null && !force && (o.follow || o.scrubIn)) return;
      const yy = y == null ? window.scrollY : y, vh = window.innerHeight;
      /* 1207e o.follow (river 09, story 13): NO HOLD. The scene is drawn straight from where the page is while it crosses the
         screen (o.from = screens below the top where it starts, o.span = screens it takes) - the page never stops under the finger */
      if (o.follow) {
        const q = Math.max(0, Math.min(1, (yy - (st.start - vh * o.from)) / (vh * o.span)));
        if (q !== p) { p = target = q; render(p); }
        return;
      }
      /* 1207d o.scrubIn (5G): the scene FOLLOWS THE FINGER while it rises into view (AfScroll's eased y = every frame, smooth),
         plays its climb ONCE, then rests back on its first frame and hands over (o.onDone: the hint). No clock, no replays. */
      if (o.scrubIn) {
        if (scrubDone) return;
        const q = Math.max(0, Math.min(1, (yy - (st.start - vh * 0.9)) / (vh * 0.85)));
        if (q !== p && !raf) { p = target = q; render(p); }
        /* 1207f (his words: «it should go back to 6000d immediately without hopping back to others in the way back and stay
           there»): ONE direct move to the first frame - o.rest draws it (no tier in between, no ticks); p is 0 from here on,
           and scrubDone keeps it there for good (scrolling never moves it again; only a tap or a drag does) */
        if (q >= 1) {
          scrubDone = true;
          setTimeout(() => {
            on = true;
            if (o.rest) { if (raf) { cancelAnimationFrame(raf); raf = 0; } p = target = 0; o.rest(0.8); }
            else go(0, 1 / 0.8);
            setTimeout(() => { el.classList.add('is-yours'); if (o.onDone) o.onDone(); }, 850);
          }, 700);
        }
        return;
      }
      if (!on && yy > st.start - vh * o.enter) { on = true; go(1, 1 / o.dur); }
      else if (on && yy < st.start - vh * o.leave) { on = false; go(0, 1 / o.back); }
    };
    // 1207b: o.nopin = no sticky hold at all on touch (5G: the old hold felt like the page caught the finger); the clock still plays
    st = (o.nopin || o.follow) ? ScrollTrigger.create({ trigger: el, start: 'top top', end: '+=1', invalidateOnRefresh: true, onRefresh: () => { if (before) before(); check(undefined, true); render(p); } })
      : pinScene(el, () => Math.round(window.innerHeight * o.hold), () => { check(); render(p); }, before);
    scrubbers.push(check);
    window.addEventListener('scroll', () => check(), { passive: true });
    el.setAttribute('data-play', '');
    // follow mode: a tap moves the PAGE to that frame (the scene keeps following the page, never a second clock against it)
    const goFollow = (t, secs) => { const y = st.start - window.innerHeight * o.from + t * window.innerHeight * o.span; if (lenis) lenis.scrollTo(y, { duration: secs ? secs + 0.5 : 1 }); else window.scrollTo({ top: y, behavior: 'smooth' }); };
    return { st, go: o.follow ? goFollow : (t, secs) => { scrubDone = true; on = true; go(t, Math.max(Math.abs(t - p) / (secs || 0.7), 0.05)); }, at: () => p, done: () => scrubDone && !raf && el.classList.contains('is-yours') };
  };
  /* 1207g ARRIVE (09 river, 13 story - his «I arrived at 09 and found it all the way up ?! Cant go back also by scrolling left»,
     «13 was too fast also and could not go back»): NO PIN, NO HOLD and NOT tied to the vertical scroll (a scene drawn from the
     scroll with no pin is finished before it is fully on screen). When the section is ~60% on screen a CLOCK plays it ONCE from its
     first frame (o.dur seconds); a horizontal swipe on o.surf scrubs it finger-following (o.px = pixels for the whole travel) or
     steps it (o.steps / o.cur / o.at); a drag stops the clock. Vertical swipes stay the page's (touch-action: pan-y, the direction
     is decided from the first 8 px). Touch only - desktop keeps its scrubbed pin. */
  const arriveScene = (sec, surf, render, o) => {
    let p = 0, target = 0, rate = 1, raf = 0, lastT = 0, played = false;
    const tick = now => {
      raf = 0; const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const step = rate * dt; p = Math.abs(target - p) <= step ? target : p + Math.sign(target - p) * step; render(p);
      if (p !== target) raf = requestAnimationFrame(tick);
    };
    const go = (t, secs) => {
      target = t; rate = Math.max(Math.abs(t - p) / Math.max(secs, 0.05), 0.05);
      if (reduce || window.__stall || window.__vtStill) { p = t; render(p); return; }
      if (!raf && p !== target) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; target = p; };
    const check = () => {
      if (played) return;
      const r = sec.getBoundingClientRect(), vh = window.innerHeight, vis = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (vis / Math.min(r.height || 1, vh) >= (o.seen || 0.6)) { played = true; sec.classList.add('is-played'); go(1, o.dur * (1 - p)); }
    };
    scrubbers.push(check); window.addEventListener('scroll', check, { passive: true }); setTimeout(check, 300);
    surf.style.touchAction = 'pan-y';
    let id = null, x0 = 0, y0 = 0, p0 = 0, dir = 0, lx = 0, lt = 0, v = 0;
    surf.addEventListener('pointerdown', e => { if (e.button > 0) return; id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; dir = 0; v = 0; lt = performance.now(); }, { passive: true });
    surf.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!dir) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        dir = Math.abs(dx) > Math.abs(dy) ? 1 : -1;
        if (dir < 0) { id = null; return; }   // vertical: the page's
        played = true; stop(); p0 = p; x0 = lx = e.clientX; lt = performance.now();
        try { surf.setPointerCapture(id); } catch (_) {}
        sec.classList.add('is-drag'); return;
      }
      if (o.px) {
        const now = performance.now(); v = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
        // the map follows the finger: drag right = the map moves right = back toward the coast
        p = target = Math.max(0, Math.min(1, p0 - (e.clientX - x0) / o.px())); render(p);
      }
    }, { passive: true });
    const end = e => {
      if (e.pointerId !== id) return; id = null; if (dir !== 1) return; dir = 0; sec.classList.remove('is-drag');
      const dx = e.clientX - x0;
      if (o.px) { if (e.type === 'pointerup' && performance.now() - lt < 90 && Math.abs(v) > 0.25) go(Math.max(0, Math.min(1, p - v * 240 / o.px())), 0.5); }
      else if (o.steps && Math.abs(dx) > 34) { const k = Math.max(0, Math.min(o.steps - 1, o.cur() + (dx < 0 ? 1 : -1))); go(o.at(k), 0.55); }
    };
    surf.addEventListener('pointerup', end); surf.addEventListener('pointercancel', end);
    render(0);
    return { go: (t, secs) => { played = true; sec.classList.add('is-played'); go(t, secs || 0.6); }, at: () => p };
  };
  const scrub = (st, render) => { let lp = -1; scrubbers.push(y => { const p = Math.max(0, Math.min(1, ((y == null ? window.scrollY : y) - st.start) / ((st.end - st.start) || 1))); if (y != null && p === lp) return; lp = p; render(p); }); };

  /* ---------------- swap a number / word with a soft roll ---------------- */
  function swapText(el, val) {
    if (!el) return;
    el.dataset.v = val;
    if (el.textContent === val) return;
    if (!hasG() || window.__stall) { el.textContent = val; return; }
    gsap.killTweensOf(el);
    gsap.timeline()
      .to(el, { yPercent: -70, opacity: 0, duration: .16, ease: 'power2.in' })
      .add(() => { el.textContent = el.dataset.v; })
      .fromTo(el, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'expo.out' });
  }

  /* ---------------- header: solid after the hero, hides on the way down ---------------- */
  function initHeader() {
    const h = $('#hdr'); if (!h) return;
    let last = window.scrollY || 0;
    const on = () => {
      const y = window.scrollY || 0;
      h.classList.toggle('scrolled', y > 40);
      if (!root.classList.contains('menu-open')) {
        if (y > last + 6 && y > 520) h.classList.add('hide');
        else if (y < last - 6 || y < 200) h.classList.remove('hide');
      }
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    on();
    const hero = $('#top');
    if (hero && 'IntersectionObserver' in window) new IntersectionObserver(([en]) => { if (!en.isIntersecting || en.boundingClientRect.top < -40) h.classList.add('scrolled'); else if ((window.scrollY || 0) <= 40) h.classList.remove('scrolled'); }, { threshold: [0, .95, 1] }).observe(hero);
  }

  /* ---------------- scrollspy: the header shows where you are ---------------- */
  function initSpy() {
    const map = new Map();
    $$('.nav a[href^="#"], .pill87').forEach(a => { const t = d.getElementById(a.getAttribute('href').slice(1)); if (t) map.set(t, a); });
    if (!map.size || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ents => {
      ents.forEach(en => { const a = map.get(en.target); if (a) a.classList.toggle('active', en.isIntersecting); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, t) => io.observe(t));
  }

  /* ---------------- numbers and codes: tappable where a real dialer exists ---------------- */
  let canDial = false;
  try { canDial = window.top === window.self; } catch (e) { canDial = false; }
  const telHref = code => 'tel:' + encodeURIComponent(code).replace(/%2A/gi, '*');
  function initDial() {
    if (!canDial) return;
    root.classList.add('can-dial');
    $$('[data-tel]').forEach(a => { a.setAttribute('href', telHref(a.dataset.tel)); a.setAttribute('aria-label', 'Dial ' + a.dataset.tel); });
    $$('[data-sms]').forEach(a => { a.setAttribute('href', 'sms:' + a.dataset.sms + (a.dataset.body ? '?body=' + encodeURIComponent(a.dataset.body) : '')); });
    $$('[data-mail]').forEach(a => { a.setAttribute('href', 'mailto:' + a.dataset.mail); });
  }

  /* ---------------- the concept tag steps aside when the footer says it in full ---------------- */
  function initTag() {
    const tag = $('.concept-tag'), legal = $('.ftr-legal');
    if (!tag || !legal || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([en]) => tag.classList.toggle('off', en.isIntersecting), { threshold: 0 }).observe(legal);
  }

  /* ---------------- scroll lock (menu + sheet) ---------------- */
  function lock(on) {
    root.classList.toggle('locked', on);
    if (lenis) { on ? lenis.stop() : lenis.start(); }
  }

  /* ---------------- mobile menu ---------------- */
  let closeMenu = () => {};
  function initMenu() {
    const btn = $('.menu-btn'), menu = $('#menu'); if (!btn || !menu) return;
    const set = open => {
      menu.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) { menu.removeAttribute('inert'); $('#hdr').classList.remove('hide'); }
      else menu.setAttribute('inert', '');
      lock(open);
    };
    closeMenu = () => { if (menu.classList.contains('open')) set(false); };
    btn.addEventListener('click', () => set(!menu.classList.contains('open')));
    d.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------------- smooth anchors ---------------- */
  function initAnchors() {
    d.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const id = a.getAttribute('href'); if (!id || id.length < 2) return;
      const t = d.getElementById(id.slice(1)); if (!t) return;
      e.preventDefault();
      const wasMenu = root.classList.contains('menu-open');
      closeMenu();
      const go = () => {
        if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.5 });
        else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      };
      wasMenu ? setTimeout(go, 60) : go();
      try { history.replaceState(null, '', id); } catch (err) { /* file:// */ }
    });
  }

  /* ---------------- buy sheet: shows the real code, never collects data ---------------- */
  function initSheet() {
    const sheet = $('#sheet'); if (!sheet) return;
    const k = $('#sheetK'), title = $('#sheetTitle'), box = $('#sheetCodeBox'), code = $('#sheetCode'),
      how = $('#sheetHow'), note = $('#sheetNote'), copy = $('#sheetCopy');
    let opener = null;
    const close = () => {
      sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); sheet.setAttribute('inert', '');
      lock(false); if (opener) opener.focus({ preventScroll: true });
    };
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-sheet]');
      if (b) {
        e.preventDefault(); opener = b;
        k.textContent = b.dataset.k || 'How to get it';
        title.textContent = b.dataset.title || '';
        if (b.dataset.code) {
          box.hidden = false; code.textContent = b.dataset.code; copy.dataset.copy = b.dataset.copy || b.dataset.code; copy.querySelector('span').textContent = 'Copy';
          const dial = $('#sheetDial'); if (dial) dial.setAttribute('href', telHref(b.dataset.copy || b.dataset.code));
        }
        else box.hidden = true;
        how.textContent = b.dataset.how || '';
        note.textContent = b.dataset.note || 'Design concept: nothing is sent from this page.';
        sheet.removeAttribute('inert'); sheet.setAttribute('aria-hidden', 'false'); sheet.classList.add('open'); lock(true);
        setTimeout(() => $('.sheet-close', sheet).focus({ preventScroll: true }), 80);
        return;
      }
      if (e.target.closest('[data-close]')) close();
    });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) close(); });
    copy.addEventListener('click', () => {
      const txt = copy.dataset.copy || '';
      const done = ok => { copy.querySelector('span').textContent = ok ? 'Copied' : 'Select it'; };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false));
        else done(false);
      } catch (err) { done(false); }
    });
  }

  /* ---------------- videos: posters first, load near view, play only in view ---------------- */
  function initVideos() {
    const hero = $('.hero-video');
    const lazy = $$('video[data-src]');
    if (reduce || saveData) {
      if (hero) { hero.removeAttribute('autoplay'); try { hero.pause(); } catch (e) { /* */ } if (saveData) { hero.preload = 'none'; } }
      return;
    }
    const play = v => { const p = v.play && v.play(); if (p && p.catch) p.catch(() => {}); };
    if (!('IntersectionObserver' in window)) { lazy.forEach(v => { v.src = v.dataset.src; play(v); }); return; }
    const vis = new WeakMap();
    const loader = new IntersectionObserver(ents => {
      ents.forEach(en => {
        if (!en.isIntersecting) return;
        const v = en.target;
        if (!v.getAttribute('src')) {
          v.src = v.dataset.src; v.load();
          v.addEventListener('loadeddata', () => { if (vis.get(v)) play(v); }, { once: true });
        }
        loader.unobserve(v);
      });
    }, { rootMargin: '700px 0px' });
    const player = new IntersectionObserver(ents => {
      ents.forEach(en => {
        const v = en.target; vis.set(v, en.isIntersecting);
        if (en.isIntersecting) { if (v.getAttribute('src') || v.currentSrc) play(v); }
        else { try { v.pause(); } catch (e) { /* */ } }
      });
    }, { threshold: 0.01 });
    lazy.forEach(v => { loader.observe(v); player.observe(v); });
    if (hero) player.observe(hero);
  }

  /* ---------------- Mix Bundles slider (real five tiers) ---------------- */
  function initMix() {
    const range = $('#mixRange'); if (!range) return;
    const T = [
      { data: '40', unit: 'MB', sms: '100', price: '10' },
      { data: '100', unit: 'MB', sms: '400', price: '25' },
      { data: '250', unit: 'MB', sms: '1,000', price: '50' },
      { data: '750', unit: 'MB', sms: '2,000', price: '100' },
      { data: '1.5', unit: 'GB', sms: '3,000', price: '150' }
    ];
    const stageEl = $('.mix-stage'), ticks = $$('.mix-tick'), eData = $('#mixData'), eUnit = $('#mixUnit'), eSms = $('#mixSms'), ePrice = $('#mixPrice'), get = $('#mixGet');
    let cur = -1;
    const set = i => {
      i = Math.max(0, Math.min(4, Math.round(+i)));
      range.value = i;
      range.style.setProperty('--pct', (i / 4 * 100) + '%');
      if (i === cur) return;
      if (stageEl) { stageEl.style.setProperty('--i', i); if (cur >= 0 && !reduce) { stageEl.classList.toggle('pk', false); void stageEl.offsetWidth; stageEl.classList.toggle('pk', true); } }
      // 1207b THE CLIMB AND THE PEAK: up = a rising tone per step; the biggest bundle = its own moment (burst + chord), as on QCell
      if (cur >= 0) { if (i === 4 && cur < 4) sfx('peak'); else if (i > cur) sfx('step' + Math.min(3, i)); else sfx('tick'); }
      if (stageEl) { stageEl.classList.toggle('is-max', i === 4); if (i === 4 && cur >= 0 && cur < 4 && !reduce) { stageEl.classList.remove('peak'); void stageEl.offsetWidth; stageEl.classList.add('peak'); } }
      cur = i;
      const t = T[i];
      ticks.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
      swapText(eData, t.data); swapText(eSms, t.sms); swapText(ePrice, t.price);
      if (eUnit.textContent !== t.unit) eUnit.textContent = t.unit;
      const label = t.data + ' ' + t.unit + ' + ' + t.sms + ' SMS for D' + t.price;
      range.setAttribute('aria-valuetext', label);
      if (get) get.dataset.title = label;
    };
    range.addEventListener('input', () => set(range.value));
    ticks.forEach((b, k) => b.addEventListener('click', () => set(k)));
    set(range.value);
  }

  /* ---------------- 87: see your new number (local only, nothing sent or stored) ---------------- */
  function init87() {
    const inp = $('#n87'); if (!inp) return;
    const out = $('#n87Out'), slots = $$('.n87-d', out), msg = $('#n87Msg');
    const render = () => {
      const v = inp.value.replace(/\D/g, '').slice(0, 7);
      if (inp.value !== v) inp.value = v;
      slots.forEach((s, k) => {
        const c = v[k] || '';
        if (s.dataset.v === c) return;
        s.dataset.v = c; s.textContent = c || '·'; s.classList.toggle('filled', !!c);
        if (c && !reduce) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); }
      });
      const done = v.length === 7;
      if (done && !out.classList.contains('done')) { out.classList.remove('done'); void out.offsetWidth; sfx('chime'); }
      out.classList.toggle('done', done);
      if (done) msg.innerHTML = 'Your new number: <b>87 ' + v.slice(0, 3) + ' ' + v.slice(3) + '</b>. Same SIM, same everything.';
      else if (v.length) msg.textContent = (7 - v.length) + ' more digit' + (7 - v.length > 1 ? 's' : '') + ' to go.';
      else msg.textContent = 'Type the 7 digits you had before.';
    };
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    render();
  }

  /* ---------------- Afrimoney live feed: a seamless CSS loop (two identical lists, translateY 0 -> -50%) ---------------- */
  function initFeed() {
    const feed = $('#afmFeed'); if (!feed) return;
    const phone = feed.closest('.phone-wrap') || feed;
    if (!('IntersectionObserver' in window)) { phone.classList.add('live'); return; }
    // runs only while on screen; paused (never reset) off screen, so it never jumps
    new IntersectionObserver(([en]) => { phone.classList.toggle('live', en.isIntersecting); }, { rootMargin: '120px 0px' }).observe(phone);
  }

  /* ---------------- sound hooks (assets/sound.js; silent unless the visitor turned sound on) ---------------- */
  const sfx = name => { try { if (window.AfSound) window.AfSound.fx(name); } catch (e) { /* */ } };

  /* ---------------- Amie: a seamless looping chat on the phone (time-driven, so the end flows into the start) ---------------- */
  function initAmie() {
    const body = $('#amieChat'); if (!body) return;
    const phone = body.closest('.phone-wrap') || body;
    const mix = '<p class="ch-cap">Mix Bundles · 30 days</p><ul class="ch-list">' +
      [['40 MB + 100 SMS', 'D10'], ['100 MB + 400 SMS', 'D25'], ['250 MB + 1,000 SMS', 'D50'], ['750 MB + 2,000 SMS', 'D100'], ['1.5 GB + 3,000 SMS', 'D150']]
        .map((r, i) => '<li' + (i === 2 ? ' class="pk"' : '') + '><span>' + r[0] + '</span><b>' + r[1] + '</b></li>').join('') +
      '</ul><p class="ch-sm">Or dial *120# then 6.</p>';
    const S = [
      { t: 0.5, who: 'me', h: 'Hi Amie' },
      { t: 1.15, end: 2.3, who: 'typing' },
      { t: 2.3, who: 'amie', h: 'Hello, I\'m Amie, Africell\'s assistant. How can I help you today?' },
      { t: 4.1, who: 'me', h: 'I\'d like a Mix Bundle' },
      { t: 4.75, end: 5.9, who: 'typing' },
      { t: 5.9, who: 'amie', h: mix, cls: 'card', pick: 8.6 },
      { t: 8.9, who: 'me', h: 'The D50 one, please' },
      { t: 9.55, end: 10.7, who: 'typing' },
      { t: 10.7, who: 'amie', h: '<p>250 MB + 1,000 SMS for <b>D50</b>, valid 30 days. Shall I activate it?</p><div class="ch-chips"><span>Yes, activate</span><span>No, thanks</span></div>', tap: 12.3 },
      { t: 12.75, who: 'me', h: 'Yes, activate' },
      { t: 13.4, end: 14.5, who: 'typing' },
      { t: 14.5, who: 'amie', cls: 'ok', h: '<p><i class="ch-ok"><svg class="ico"><use href="#i-check"/></svg></i>Done! Your Mix Bundle is active: <b>250 MB + 1,000 SMS</b> for 30 days.</p>', done: true }
    ];
    const LOOP = 19.2, OUT0 = 17.5, OUT1 = 18.2, IN0 = 18.35, IN1 = 19.0;
    body.innerHTML = '';
    S.forEach(m => {
      const el = d.createElement('div');
      el.className = 'msg ' + (m.who === 'typing' ? 'bot typing' : m.who === 'amie' ? 'bot' : m.who) + (m.cls ? ' ' + m.cls : '');
      el.innerHTML = '<div class="mi">' + (m.who === 'typing' ? '<p><i></i><i></i><i></i></p>' : m.cls === 'card' ? '<div class="bub">' + m.h + '</div>' : (m.h.charAt(0) === '<' ? m.h : '<p>' + m.h + '</p>')) + '</div>';
      body.appendChild(el); m.el = el; m.on = false;
      m.pk = $('.pk', el); m.chip = $('.ch-chips span', el);
    });
    const win = body.parentNode;
    let T = 0, last = 0, run = false, raf = 0, prevT = 0;
    const apply = (t, quiet) => {
      if (t < prevT) {                                       // wrapped: reset instantly while the chat is faded out
        body.classList.add('reset');
        S.forEach(m => { m.on = false; m.el.classList.remove('in'); if (m.pk) m.pk.classList.remove('on'); if (m.chip) m.chip.classList.remove('on'); });
        void body.offsetHeight; body.classList.remove('reset');
      }
      prevT = t;
      S.forEach(m => {
        const want = t >= m.t && (m.end == null || t < m.end);
        if (want !== m.on) {
          m.on = want; m.el.classList.toggle('in', want);
          if (want && !quiet) sfx(m.who === 'typing' ? 'typing' : m.done ? 'done' : m.who === 'me' ? 'sent' : 'msg');
        }
        if (m.pk) m.pk.classList.toggle('on', t >= m.pick);
        if (m.chip) { const on = t >= m.tap; if (on !== m.chip.classList.contains('on')) { m.chip.classList.toggle('on', on); if (on && !quiet) sfx('tap'); } }
      });
      const o = t < OUT0 ? 1 : t < OUT1 ? 1 - (t - OUT0) / (OUT1 - OUT0) : t < IN0 ? 0 : Math.min(1, (t - IN0) / (IN1 - IN0));
      win.style.opacity = o.toFixed(3);
    };
    const frame = now => {
      raf = 0; if (!run) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; T += dt;
      apply(T % LOOP);
      raf = requestAnimationFrame(frame);
    };
    if (reduce || !('IntersectionObserver' in window)) { apply(LOOP * 0.84, true); return; }
    apply(0, true);
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !run) { run = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); }
      else if (!en.isIntersecting && run) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.2 }).observe(phone);
  }

  /* ---------------- bundle finder: 3 taps to the right offer, with its real price and code (nothing is sent) ---------------- */
  function initFinder() {
    const box = $('#finder'); if (!box) return;
    const stage = $('.fd-stage', box), dots = $$('.fd-dots li', box), dotsBox = $('.fd-dots', box);
    const Q = {
      social: { q: 'How much do you use?', o: [
        ['s1', 'A little', '40 MB + 100 SMS'], ['s3', 'Every day', '250 MB + 1,000 SMS'], ['s5', 'A lot', '1.5 GB + 3,000 SMS']] },
      calls: { q: 'Who do you call most?', o: [
        ['c1', 'Africell numbers', 'Family and friends on Africell'], ['c2', 'Other networks', 'Any number in The Gambia'], ['c3', 'I am travelling', 'Roaming abroad']] },
      home: { q: 'How many people online?', o: [
        ['h1', 'A few', '40 Mbps'], ['h2', 'The whole family', '60 Mbps'], ['h3', 'A busy office', '100 Mbps'], ['h4', 'No limits', 'Unlimited speed']] },
      money: { q: 'What do you need to do?', o: [
        ['m1', 'Send money', 'At home and abroad'], ['m2', 'Pay bills', 'NAWEC and Cash Power'], ['m3', 'Receive money', 'From abroad, or your salary']] }
    };
    const mixR = (p, data, sms) => ({ k: 'Mix Bundle · 30 days', big: 'D' + p, line: data + ' + ' + sms + ' SMS', code: '*120#', dial: '*120#', step: 'Dial *120# then choose 6', how: 'On your Africell line, dial *120# and choose 6. Or buy it in the MyAfricell app.' });
    const g5 = (p, sp) => ({ k: '5G home & office · 30 days', big: 'D' + p, line: sp + ' · unlimited data', extra: 'Fair usage 1,000 GB, then 1 Mbps. The Africell 5G router connects up to 32 users.', out: true });
    const afm = line => ({ k: 'Afrimoney', big: '*777#', line, extra: 'Registration is free with your ID. Every transaction needs your own PIN.', code: '*777#', dial: '*777#', step: 'Dial *777#', how: 'Dial *777# on your Africell line. Afrimoney care: 777, free from Africell lines.' });
    const RES = {
      s1: mixR(10, '40 MB', '100'), s3: mixR(50, '250 MB', '1,000'), s5: Object.assign(mixR(150, '1.5 GB', '3,000'), { extra: 'Need more data? 4G Mega and Social Media Bundles too: prices on africell.gm.' }),
      c1: { k: 'TOK · 30 days', big: 'D99', line: '1,600 minutes between two Africell numbers', code: '*135#', dial: '*135#', step: 'Dial *135#', how: 'Dial *135# on your Africell line.' },
      c2: { k: 'Pay As You Go', big: 'D3.7', unit: '/min', line: 'to other networks · D2.6/min Africell to Africell', extra: 'SMS D0.4 on-net, D1.1 off-net. Top up airtime with Afrimoney or at any outlet.', code: '*777#', dial: '*777#', step: 'Buy airtime with Afrimoney', how: 'Dial *777# to buy airtime with Afrimoney, or top up at any Africell outlet.' },
      c3: { k: 'Roaming', big: 'D100', unit: '+', line: 'Buy at least D100 credit, then SMS "Sub" to 1001', sms: '1001', step: 'SMS "Sub" to 1001', how: 'Make sure you have at least D100 credit, then send an SMS with the word Sub to 1001.' },
      h1: g5('6,000', '40 Mbps'), h2: g5('7,000', '60 Mbps'), h3: g5('11,000', '100 Mbps'), h4: g5('20,000', 'Unlimited speed'),
      m1: afm('Send money at home and abroad'), m2: afm('Pay NAWEC bills and Cash Power'), m3: afm('Receive international remittances and your salary')
    };
    const first = $('.fd-step', stage);
    const setDots = n => { dots.forEach((li, i) => li.classList.toggle('on', i < n)); if (dotsBox) dotsBox.setAttribute('aria-label', 'Step ' + n + ' of 3'); };
    const fit = el => { stage.style.height = el.offsetHeight + 'px'; };
    const show = (el, back) => {
      const cur = $('.fd-step.on', stage);
      if (el.parentNode !== stage) stage.appendChild(el);
      void el.offsetWidth;
      if (cur && cur !== el) { cur.classList.remove('on'); cur.classList.add(back ? 'out-r' : 'out-l'); setTimeout(() => { cur.classList.remove('out-l', 'out-r'); if (cur !== first) cur.remove(); }, 650); }
      el.classList.remove('pre-r', 'pre-l'); el.classList.add('on'); fit(el);
    };
    const mk = html => { const el = d.createElement('div'); el.className = 'fd-step pre-r'; el.innerHTML = html; return el; };
    const back = '<button class="fd-back" type="button" data-back><svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>Back</button>';
    stage.addEventListener('click', e => {
      const opt = e.target.closest('.fd-opt'); if (opt) { opt.classList.add('picked'); setTimeout(() => opt.classList.toggle('picked', false), 800); }
      const go = e.target.closest('[data-go]'), pick = e.target.closest('[data-pick]'), bk = e.target.closest('[data-back]'), again = e.target.closest('[data-again]');
      if (go) {
        const q = Q[go.dataset.go]; box.dataset.cat = go.dataset.go;
        const el = mk(back + '<p class="fd-q">' + q.q + '</p><div class="fd-opts' + (q.o.length > 3 ? ' four' : '') + '">' +
          q.o.map(o => '<button class="fd-opt sm" type="button" data-pick="' + o[0] + '"><span class="fd-tx"><b>' + o[1] + '</b><small>' + o[2] + '</small></span><svg class="ico fd-go" aria-hidden="true"><use href="#i-arrow"/></svg></button>').join('') + '</div>');
        el.dataset.step = '2'; show(el); setDots(2);
      } else if (pick) {
        const r = RES[pick.dataset.pick]; if (!r) return;
        const act = r.out
          ? '<a class="btn btn-primary btn-sm" href="#outlets">Find an outlet<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></a><a class="btn btn-ghost btn-sm" data-tel="111"' + (canDial ? ' href="tel:111"' : '') + '>Call 111</a>'
          : r.sms
            ? '<a class="btn btn-primary btn-sm"' + (canDial ? ' href="sms:1001?body=Sub"' : '') + ' data-sheet data-k="' + r.k + '" data-title="' + r.line.replace(/"/g, '&quot;') + '" data-how="' + r.how.replace(/"/g, '&quot;') + '">' + r.step + '</a>'
            : '<button class="btn btn-primary btn-sm" type="button" data-sheet data-k="' + r.k + '" data-title="' + (r.line + (r.big.charAt(0) === 'D' ? ' · ' + r.big : '')).replace(/"/g, '&quot;') + '" data-code="' + r.code + '" data-copy="' + r.dial + '" data-how="' + r.how.replace(/"/g, '&quot;') + '">' + r.step + '</button>';
        const el = mk(back + '<div class="fd-res"><p class="fd-rk">' + r.k + '</p><p class="fd-big">' + r.big + (r.unit ? '<small>' + r.unit + '</small>' : '') + '</p><p class="fd-line">' + r.line + '</p>' +
          (r.extra ? '<p class="fd-extra">' + r.extra + '</p>' : '') + '<div class="fd-acts">' + act + '</div><button class="fd-again" type="button" data-again>Start again</button></div>');
        el.dataset.step = '3'; show(el); setDots(3); sfx('chime');
      } else if (bk) {
        const cur = $('.fd-step.on', stage), n = +(cur && cur.dataset.step) || 1;
        if (n === 3 && box.dataset.cat) { const b = $('[data-go="' + box.dataset.cat + '"]', first); if (b) { b.click(); return; } }
        first.classList.add('pre-l'); show(first, true); setDots(1);
      } else if (again) { first.classList.add('pre-l'); show(first, true); setDots(1); }
    });
    const rf = () => { const cur = $('.fd-step.on', stage); if (cur) fit(cur); };
    if ('ResizeObserver' in window) new ResizeObserver(rf).observe(box); else window.addEventListener('resize', rf);
    rf();
  }

  /* ---------------- eSIM set-piece: check -> outlet -> scan -> bars fill -> Connected · 3 GB free (time-driven, seamless 10 s loop) ---------------- */
  function initEsim() {
    const box = $('.esim-visual.es-live'); if (!box) return;
    // a decorative QR (21 x 21, three finder squares), drawn once as SVG
    let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let r = '';
    const fin = (x, y) => '<rect x="' + x + '" y="' + y + '" width="7" height="7" rx="1.2" fill="none" stroke="#2A0B2D" stroke-width="1.2" transform="translate(.6 .6) scale(.83)"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx=".6" fill="#2A0B2D"/>';
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      if (rnd() < .5) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    const qr = '<svg viewBox="-1 -1 23 23"><rect x="-1" y="-1" width="23" height="23" rx="2" fill="#fff"/><g fill="#2A0B2D">' + r + '</g>' + fin(0, 0) + fin(14, 0) + fin(0, 14) + '</svg>';
    $$('.es-qr', box).forEach(el => { el.innerHTML = qr; });
    const steps = $$('.esim .step');
    // timeline (s): 1 check 0-2.3 · 2 outlet 2.3-4.6 · 3 scan 4.6-5.9, activate 5.9-6.7 · bars 6.7-7.5 · connected 7.5-9.3 · fade 9.3-10
    const LOOP = 10;
    let T = 0, last = 0, run = false, raf = 0, prev = '', vis = false;
    const apply = t => {
      const s = t < 2.3 ? 1 : t < 4.6 ? 2 : t < 7.5 ? 3 : 4;
      const bars = t < 6.7 ? 0 : Math.min(4, 1 + Math.floor((t - 6.7) / 0.2));
      const st = s + '|' + (t >= .7 ? 'k' : '') + (t >= 3.0 ? 'q' : '') + (t >= 5.9 ? 'a' : '') + bars + (t >= 9.3 ? 'f' : '');
      if (st === prev) return;
      const was = prev; prev = st;
      box.dataset.s = s; box.dataset.b = bars;
      box.classList.toggle('k', t >= .7); box.classList.toggle('q', t >= 3.0); box.classList.toggle('a', t >= 5.9); box.classList.toggle('fade', t >= 9.3);
      steps.forEach((el, i) => el.classList.toggle('live', i === Math.min(2, s - 1)));
      if (vis && was) { if (s === 4 && was.charAt(0) !== '4') sfx('chime'); else if (was.charAt(0) !== String(s) || (bars && was.indexOf(String(bars)) < 0)) sfx('tick'); }
    };
    const frame = now => {
      raf = 0; if (!run) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; T += dt;
      apply(T % LOOP); raf = requestAnimationFrame(frame);
    };
    if (reduce || !('IntersectionObserver' in window)) { apply(8); return; }
    apply(0);
    new IntersectionObserver(([en]) => {
      vis = en.intersectionRatio > 0.35;
      if (en.isIntersecting && !run) { run = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); }
      else if (!en.isIntersecting && run) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: [0, 0.35, 0.6] }).observe(box);
  }

  /* ---------------- 10 story: a pinned, cinematic timeline (2001 -> 2006 -> 2018 -> 2026 -> Today) ---------------- */
  function initStory() {
    const sec = $('#story'), pin = sec && $('.st-pin', sec); if (!pin) return;
    const svs = $$('.sv', sec), chs = $$('.st-ch', sec), labs = $$('.st-labs b', sec), fill = $('.st-fill', sec), cnt = $('#stCount');
    sec.classList.add('st-live');
    let cur = 0, counted = false;
    const set = i => {
      if (i === cur) return; const back = i < cur; cur = i; sfx('tick');
      svs.forEach((v, k) => { v.classList.toggle('on', k === i); });
      chs.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('past', k < i); });
      labs.forEach((b, k) => b.classList.toggle('on', k <= i));
      if (i === 4 && cnt && !counted) {
        counted = true; const o = { v: 0 };
        if (window.__stall) cnt.textContent = '2,000,000';
        else gsap.to(o, { v: 2000000, duration: 1.4, ease: 'power3.out', onUpdate: () => { cnt.textContent = Math.round(o.v).toLocaleString('en-US'); } });
      }
      void back;
    };
    const render = p => { if (fill) fill.style.transform = 'scaleX(' + p.toFixed(4) + ')'; set(Math.min(4, Math.floor(p * 5 * 0.999 + 0.0001))); };
    // touch (1207g, his «13 was too fast also and could not go back»): no pin, no hold - on arrival the five chapters play on a
    // clock (~3 s each) once and rest on Today; a horizontal swipe steps them (left = next, right = previous); a year jumps to it
    const pl = eased ? arriveScene(sec, pin, render, { dur: 15, steps: 5, cur: () => cur, at: k => k === 4 ? 1 : (k + 0.5) / 5 })
      : playScene(pin, () => Math.round(window.innerHeight * 1.7), render, { hold: 0.3, dur: 15, back: 0.9, enter: 0.12, leave: 0.5 });
    if (pl.go) { sec.classList.add('st-play'); labs.forEach((b, k) => b.addEventListener('click', () => pl.go((k + 0.5) / 5, 0.5))); }
  }

  /* ---------------- rates: tabs (Calls · SMS · SIM) + a live talk calculator; TOK steps in when it is the smart pick ---------------- */
  function initRates() {
    const box = $('#rx'); if (!box) return;
    const tabs = $$('.rx-tab', box), panes = $$('.rx-pane', box), ind = $('.rx-ind', box), panesBox = $('.rx-panes', box);
    let clr = 0; const fit = () => {};
    const moveInd = () => { const t = $('.rx-tab.on', box); if (t && ind) { ind.style.width = t.offsetWidth + 'px'; ind.style.transform = 'translateX(' + t.offsetLeft + 'px)'; } };
    tabs.forEach((t, i) => t.addEventListener('click', () => {
      if (t.classList.contains('on')) return;
      panesBox.style.height = panesBox.offsetHeight + 'px';
      tabs.forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-selected', String(k === i)); });
      panes.forEach((p, k) => p.classList.toggle('on', k === i));
      void panesBox.offsetWidth; panesBox.style.height = panes[i].offsetHeight + 'px';
      clearTimeout(clr); clr = setTimeout(() => { panesBox.style.height = ''; }, 650);
      moveInd();
    }));
    const range = $('#rxRange'), eMin = $('#rxMin'), eA = $('#rxA'), eB = $('#rxB'), bA = $('#rxBarA'), bB = $('#rxBarB'), tok = $('#rxTok'), save = $('#rxSave');
    const MAX = 300 * 3.7;
    let tokOn = false, lastStep = -1;
    const calc = () => {
      const m = +range.value, a = m * 2.6, b = m * 3.7;
      range.style.setProperty('--pct', ((m - 10) / 290 * 100) + '%');
      eMin.textContent = m; eA.textContent = a.toFixed(2); eB.textContent = b.toFixed(2);
      bA.style.transform = 'scaleX(' + (a / MAX).toFixed(4) + ')'; bB.style.transform = 'scaleX(' + (b / MAX).toFixed(4) + ')';
      const on = a > 99;
      if (on) save.textContent = ' At ' + m + ' minutes on Africell numbers, that saves D' + (a - 99).toFixed(2) + '.';
      if (on !== tokOn) { tokOn = on; tok.classList.toggle('on', on); if (on) sfx('chime'); fit(); }
      const st = Math.floor(m / 25); if (st !== lastStep) { if (lastStep >= 0) sfx('tick'); lastStep = st; }
    };
    range.addEventListener('input', calc);
    calc(); moveInd(); fit();
    if ('ResizeObserver' in window) new ResizeObserver(() => { moveInd(); fit(); }).observe(box);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { moveInd(); fit(); });
  }

  /* ---------------- the quick doors: inline under the hero, then a thumb dock at the bottom of the phone ---------------- */
  function initDock() {
    const dock = $('#dock'), doors = $('#doors'), ftr = $('.ftr'); if (!dock || !doors || !('IntersectionObserver' in window)) return;
    let past = false, foot = false;
    const upd = () => { const on = past && !foot && !root.classList.contains('menu-open'); dock.classList.toggle('on', on); root.classList.toggle('dock-on', on); if (on) dock.removeAttribute('inert'); else dock.setAttribute('inert', ''); };
    new IntersectionObserver(([en]) => { past = !en.isIntersecting && en.boundingClientRect.top < 0; upd(); }, { threshold: 0 }).observe(doors);
    if (ftr) new IntersectionObserver(([en]) => { foot = en.isIntersecting; upd(); }, { threshold: 0 }).observe(ftr);
    let mo = root.classList.contains('menu-open'); new MutationObserver(() => { const m = root.classList.contains('menu-open'); if (m !== mo) { mo = m; upd(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------------- footer: a slow living nebula, a steady trickle of sparks off the logo and dust rising (no bursts: calm luxury) ---------------- */
  function initFooterFx() {
    const ftr = $('.ftr'), cv = $('.ftr-fx'); if (!ftr || !cv || !cv.getContext) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0, run = false, raf = 0, last = 0, T = 0;
    const COLS = [[232, 190, 255], [222, 232, 255], [255, 178, 112], [255, 196, 241]];
    // one soft glow sprite per colour, drawn once
    const sprite = c => {
      const s = d.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d');
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(' + c + ',.95)');
      r.addColorStop(0.45, 'rgba(' + c + ',.28)'); r.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); return s;
    };
    const SP = COLS.map(sprite);
    const blob = (c, a) => {
      const s = d.createElement('canvas'); s.width = s.height = 256; const g = s.getContext('2d');
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(' + c + ',' + a + ')'); r.addColorStop(0.5, 'rgba(' + c + ',' + (a * 0.35) + ')'); r.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = r; g.fillRect(0, 0, 256, 256); return s;
    };
    // the nebula: big soft clouds on slow orbits (visible motion within a second)
    const NEB = [
      { s: blob('196,92,220', 0.55), r: 0.62, ox: 0.25, oy: 0.35, ax: 0.16, ay: 0.08, sp: 0.25, ph: 0 },
      { s: blob('243,129,48', 0.38), r: 0.48, ox: 0.78, oy: 0.55, ax: 0.14, ay: 0.12, sp: 0.22, ph: 2 },
      { s: blob('120,140,255', 0.32), r: 0.55, ox: 0.6, oy: 0.2, ax: 0.18, ay: 0.07, sp: 0.18, ph: 4 },
      { s: blob('255,120,210', 0.42), r: 0.5, ox: 0.4, oy: 0.75, ax: 0.2, ay: 0.06, sp: 0.29, ph: 1 }
    ];
    const P = []; const MAX = 520;
    const origin = () => {
      const img = $('.ftr-logo img'), fr = ftr.getBoundingClientRect();
      if (!img) return [W / 2, H * 0.22, 200];
      const r = img.getBoundingClientRect();
      return [r.left - fr.left + r.width / 2, r.top - fr.top + r.height / 2, r.width];
    };
    const add = (x, y, vx, vy, life, size, col) => { if (P.length < MAX) P.push({ x, y, vx, vy, life, t: 0, size, col, tw: Math.random() * 6.28 }); };
    const resize = () => {
      const r = ftr.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(ftr); else window.addEventListener('resize', resize);
    // a steady trickle of sparks rising off the logo, and dust drifting through the whole footer
    let org = null;
    const step = (dt, draw) => {
      if (!org || draw) org = origin();
      const [ox, oy, lw] = org;
      if (Math.random() < dt * 34) add(ox + (Math.random() - 0.5) * lw, oy + (Math.random() - 0.3) * lw * 0.2, (Math.random() - 0.5) * 50, -30 - Math.random() * 70, 2.4 + Math.random() * 2.2, 4 + Math.random() * 9, (Math.random() * 4) | 0);
      if (Math.random() < dt * 26) add(Math.random() * W, H + 10, (Math.random() - 0.5) * 20, -24 - Math.random() * 40, 6 + Math.random() * 6, 2 + Math.random() * 5, (Math.random() * 4) | 0);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.t += dt;
        if (p.t >= p.life || p.y < -40 || p.x < -40 || p.x > W + 40) { P.splice(i, 1); continue; }
        const drag = Math.pow(0.12, dt); p.vx *= drag; p.vy = p.vy * drag - 6 * dt;
        p.x += p.vx * dt + Math.sin(T * 1.6 + p.tw) * 8 * dt; p.y += p.vy * dt;
        if (!draw) continue;
        const f = p.t / p.life, a = (f < 0.08 ? f / 0.08 : 1 - (f - 0.08) / 0.92) * (0.7 + 0.3 * Math.sin(T * 7 + p.tw));
        ctx.globalAlpha = Math.max(0, a); const s = p.size * (1.15 - f * 0.4);
        ctx.drawImage(SP[p.col], p.x - s, p.y - s, s * 2, s * 2);
      }
    };
    // the footer arrives already alive: ~3 s of sparks and dust simulated before the first frame
    let warmed = false;
    const warm = () => { if (warmed) return; warmed = true; for (let k = 0; k < 90; k++) { T += 1 / 30; step(1 / 30, false); } };
    const frame = now => {
      raf = 0; if (!run) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; T += dt;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const R = Math.max(W, H);
      for (const b of NEB) {
        const k = T * b.sp + b.ph, sz = R * b.r * (1 + 0.12 * Math.sin(k * 1.3));
        const x = W * (b.ox + b.ax * Math.sin(k)), y = H * (b.oy + b.ay * Math.cos(k * 0.8));
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(k * 1.7); ctx.drawImage(b.s, x - sz / 2, y - sz / 2, sz, sz);
      }
      step(dt, true);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(frame);
    };
    if (reduce || !('IntersectionObserver' in window)) { run = true; T = 2; frame(performance.now()); run = false; return; }
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !run) { warm(); run = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); }
      else if (!en.isIntersecting && run) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0 }).observe(ftr);
  }

  /* ---------------- split helpers ---------------- */
  function splitWords(el, cls) {
    const out = [];
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(' ')); return; }
            if (cls === 'sw') {
              const s = d.createElement('span'); s.className = 'sw'; s.textContent = p; frag.appendChild(s); out.push(s);
            } else {
              const w = d.createElement('span'); w.className = 'w';
              const i = d.createElement('span'); i.className = 'wi'; i.textContent = p;
              w.appendChild(i); frag.appendChild(w); out.push(i);
            }
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return out;
  }

  /* =====================================================================
     MOTION (GSAP + ScrollTrigger + Lenis)
     ===================================================================== */
  function initMotion() {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
    if (window.Lenis && !touch) {   // phones keep native scroll: smoothest there, and no per-frame scroll work
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // --- pinned scenes first, top to bottom, so later triggers see their spacers ---
    init5G();
    initRiver();
    initStory();
    try { initAfford(); } catch (err) { if (window.console) console.error(err); }

    // --- split headings ---
    // split headings: each LINE rises out of its mask together, lines 90 ms apart - lands as the heading arrives
    const lineIdx = wis => { let top = null, n = -1; return wis.map(w => { const t = Math.round(w.parentNode.offsetTop); if (top === null || Math.abs(t - top) > 4) { n++; top = t; } return n; }); };
    $$('[data-split]').forEach(el => {
      const wis = splitWords(el, 'w');
      el.classList.add('is-split');
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => {
          if (el.getBoundingClientRect().bottom < 0) { gsap.set(wis, { yPercent: 0, y: 0, rotate: 0 }); el.classList.add('in'); return; }
          const li = lineIdx(wis);
          gsap.fromTo(wis, { yPercent: 118, y: 0, rotate: 3.5, transformOrigin: '0% 100%' }, {
            yPercent: 0, y: 0, rotate: 0, duration: 0.78, ease: 'expo.out', stagger: (i) => li[i] * 0.09 + (i % 3) * 0.012,
            onComplete: () => el.classList.add('in')
          });
        }
      });
    });

    // --- statement: words light up as you read ---
    $$('[data-scrub]').forEach(el => {
      const ws = splitWords(el, 'sw');
      el.classList.add('is-split');
      /* 1207d MotionSites word-by-word blur reveal (an intentional text reveal, never over a photo): each .word goes from
         .12 + blur(4px) to 1 + sharp, scrubbed 'top 85%' -> 'top 35%', the block turns 2deg -> 0. Touch: AfScroll's eased y.
         The filter lives only while the block is in its run; past it every word is filter:none. */
      if (el.hasAttribute('data-blur')) {
        el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
        ws.forEach(w => w.classList.add('word'));
        const tl = gsap.timeline({ paused: true });
        tl.fromTo(el, { rotate: 2 }, { rotate: 0, ease: 'none', duration: 1 }, 0)
          .fromTo(ws, { opacity: 0.12, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0px)', ease: 'none', duration: 0.3, stagger: 0.7 / Math.max(1, ws.length - 1) }, 0);
        let lp = -1;
        const set = p => {
          p = Math.max(0, Math.min(1, p)); if (p === lp) return; lp = p; tl.progress(p);
          if (p >= 1) ws.forEach(w => { w.style.filter = 'none'; });
        };
        if (eased) {
          let top = 0;
          const measure = () => { top = el.getBoundingClientRect().top + window.scrollY; };
          measure(); ScrollTrigger.addEventListener('refresh', measure);
          scrubbers.push(y => { const vh = window.innerHeight, r = top - (y == null ? window.scrollY : y); set((vh * 0.85 - r) / (vh * 0.5)); });
        } else ScrollTrigger.create({ trigger: el, start: 'top 85%', end: 'top 35%', onUpdate: s => set(s.progress), onRefresh: s => set(s.progress) });
        return;
      }
      // touch: the words light up on a clock once the statement is in sight (never half lit where the finger stopped)
      if (eased) gsap.fromTo(ws, { opacity: 0.17 }, { opacity: 1, ease: 'none', duration: 0.5, stagger: 1.7 / Math.max(1, ws.length), scrollTrigger: { trigger: el, start: 'top 78%', toggleActions: 'play none none reverse' } });
      else gsap.fromTo(ws, { opacity: 0.17 }, {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: el, start: 'top 86%', end: 'bottom 62%', scrub: 0.4 }
      });
    });

    // --- 1207d scroll-scrubbed film (MotionSites scroll-landing / WISA): behind #about the film's time follows the scroll ---
    // all-intra copy (every frame a keyframe) so each seek is one frame; seeks only when the last one landed; asleep off screen
    (() => {
      const v = $('video[data-scrub-video]'); if (!v) return;
      const box = v.closest('section') || v.parentNode;
      if (navigator.connection && navigator.connection.saveData) return;   // Save-Data: the poster only
      v.muted = true; v.preload = 'metadata'; v.src = v.dataset.scrubSrc;
      let dur = 0, want = -1, on = false, top = 0, h = 1;
      const measure = () => { const r = box.getBoundingClientRect(); top = r.top + window.scrollY; h = r.height || 1; };
      const seek = () => {
        if (want < 0 || !dur || v.seeking) return;
        const t = want * Math.max(0, dur - 0.05); if (Math.abs(v.currentTime - t) > 0.015) v.currentTime = t;
      };
      const go = y => {
        if (!on) return;
        const vh = window.innerHeight, sy = y == null ? window.scrollY : y;
        want = Math.max(0, Math.min(1, (sy + vh - top) / (h + vh))); seek();
      };
      v.addEventListener('loadedmetadata', () => { dur = v.duration || 0; v.classList.add('ready'); go(); });
      v.addEventListener('seeked', seek);
      new IntersectionObserver(es => {
        on = es[es.length - 1].isIntersecting;
        if (on) { measure(); if (v.preload !== 'auto') v.preload = 'auto'; go(); }
      }, { rootMargin: '240px 0px' }).observe(box);
      window.addEventListener('resize', measure, { passive: true });
      ScrollTrigger.addEventListener('refresh', measure);
      if (eased) window.AfScroll.on(y => go(y)); else window.addEventListener('scroll', () => go(), { passive: true });
      // iOS draws no frame until the film has played once: prime it on the first touch
      const prime = () => { try { const p = v.play(); if (p && p.then) p.then(() => { v.pause(); seek(); }).catch(() => {}); } catch (e) { /* */ } };
      window.addEventListener('touchstart', prime, { once: true, passive: true });
    })();

    // --- reveals ---
    // short and on time: starts as the block enters, done within ~0.7 s; anything already scrolled past just appears
    const done = e => { e.classList.add('in'); gsap.set(e, { clearProps: 'transform,opacity' }); };
    const reveal = els => {
      const vh = window.innerHeight, live = [];
      els.forEach(e => { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh * 1.4) done(e); else live.push(e); });
      if (!live.length) return;
      gsap.fromTo(live, { opacity: 0, y: 28 }, {
        opacity: 1, y: 0, duration: 0.62, ease: 'power3.out', stagger: 0.055, overwrite: true,
        onComplete: () => live.forEach(done)
      });
    };
    ScrollTrigger.batch('[data-reveal]:not([data-wipe])', { start: 'top 90%', once: true, onEnter: reveal, interval: 0.05 });

    // photos: a clip-path wipe up from the bottom while the picture settles from a slight zoom - the signature moment
    $$('[data-wipe]').forEach(el => {
      const img = el.tagName === 'IMG' ? el : $('img', el);
      const fin = () => { el.classList.add('in'); gsap.set(el, { clearProps: 'clipPath,opacity,transform' }); };
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => {
          if (el.getBoundingClientRect().bottom < 0) { fin(); if (img) gsap.set(img, { scale: 1 }); return; }
          const tl = gsap.timeline({ onComplete: fin });
          tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.out' }, 0);
          if (img) tl.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 0.95, ease: 'expo.out' }, 0);
        }
      });
    });

    // colour blocks: the purple bands sweep open from an inset card to full bleed as they come up
    $$('.afm.band, .g5.band').forEach(el => {
      let mist, mistV = '';
      const findMist = () => { if (mist === undefined) { const h = (el.closest('.pin-sticky') || el.parentNode.classList.contains('pin-spacer') ? (el.closest('.pin-sticky') || el.parentNode) : el).previousElementSibling; mist = h && h.classList.contains('sm-in') ? h : null; } return mist; };
      /* 1207b: on touch the band arrives with NO clip-path (a clip on a full-bleed band made the first frames hard on a phone);
         it simply scrolls in, and only the mist over the section above ramps with the scroll - smooth from the first pixel */
      if (eased) {
        ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top 55%', onUpdate(self) { const m0 = findMist(); if (!m0) return; const k = Math.min(1, self.progress * 1.3), m = (k * k).toFixed(2); if (m !== mistV) { mistV = m; m0.style.setProperty('--mist', m); } } });
        return;
      }
      gsap.fromTo(el, { clipPath: 'inset(0% 5% 0% 5% round 36px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.out',
        // fully open = no clip at all: a clip left on the band makes a phone mask the whole band on every frame
        onUpdate() {
          const pr = this.progress(); if (pr >= 1) el.style.clipPath = el.style.webkitClipPath = 'none';
          // 1206t: the mist over the foot of the section above (look1206.css .sm-in) comes up as the band opens to full width
          if (mist === undefined) { const h = (el.closest('.pin-sticky') || el.parentNode.classList.contains('pin-spacer') ? (el.closest('.pin-sticky') || el.parentNode) : el).previousElementSibling; mist = h && h.classList.contains('sm-in') ? h : null; }
          if (mist) { const k = Math.min(1, pr * 1.4), m = (k * k).toFixed(2); if (m !== mistV) { mistV = m; mist.style.setProperty('--mist', m); } }
        },
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: 0.3 }
      });
    });

    // --- counters ---
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({
        trigger: el, start: 'top 94%', once: true,
        onEnter: () => gsap.to(o, { v: end, duration: end > 1000 ? 1.1 : 0.85, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-US'); } })
      });
    });

    // --- parallax photos ---
    $$('[data-speed]').forEach(el => {
      const s = parseFloat(el.dataset.speed) || 0.06;
      gsap.fromTo(el, { yPercent: -s * 100 }, {
        yPercent: s * 100, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // --- hero: the 3D scene (hero3d.js) drives its own scroll exit through --hx-p ---

    // --- story beam ---
    const tl = $('.tl');
    if (tl) {
      gsap.fromTo('.tl-beam', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 82%', end: 'bottom 66%', scrub: 0.3 } });
      $$('.tl-item').forEach(it => ScrollTrigger.create({ trigger: it, start: 'top 84%', onEnter: () => it.classList.add('on'), onLeaveBack: () => it.classList.remove('on') }));
    }

    // --- desktop niceties: magnetic buttons + soft cursor light ---
    if (fine) {
      $$('[data-magnetic]').forEach(el => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3' });
        el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.32); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
        el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
      const c = $('.cursor-light');
      if (c && window.innerWidth >= 1100) {
        const cx = gsap.quickTo(c, 'x', { duration: 0.9, ease: 'power3' }), cy = gsap.quickTo(c, 'y', { duration: 0.9, ease: 'power3' });
        window.addEventListener('pointermove', e => { c.classList.add('on'); cx(e.clientX); cy(e.clientY); }, { passive: true });
        d.addEventListener('pointerleave', () => c.classList.remove('on'));
      }
    }

    // --- frame-starved browsers: keep GSAP and ScrollTrigger moving on a timer ---
    const nudge = () => { try { ScrollTrigger.update(); gsap.ticker.tick(); } catch (e) { /* */ } scrubbers.forEach(f => f()); };
    setInterval(() => { if (window.__stall) nudge(); }, 80);
    if (eased) window.AfScroll.on(y => { if (!window.__stall) scrubbers.forEach(f => f(y)); });
    window.addEventListener('scroll', () => { if (window.__stall) nudge(); }, { passive: true });

    // --- keep measurements honest ---
    const refresh = () => ScrollTrigger.refresh();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);

    // safety net: anything that has sat in view for a while but is still hidden is simply shown
    const seen = new Map(), t0 = Date.now();
    const net = setInterval(() => {
      const now = Date.now(), vh = window.innerHeight;
      $$('[data-reveal]:not(.in), [data-wipe]:not(.in), [data-split].is-split:not(.in)').forEach(el => {
        const r = el.getBoundingClientRect();
        const first = seen.get(el);
        if (r.top < vh * 0.95 && r.bottom > 0) {
          if (first == null) seen.set(el, now);
          else if (now - first > 1500) {
            el.classList.add('in');
            if (el.hasAttribute('data-split')) gsap.set($$('.wi', el), { yPercent: 0, y: 0, rotate: 0 });
            else gsap.set(el, { clearProps: 'transform,opacity,clipPath' });
            if (el.hasAttribute('data-wipe')) { const im = el.tagName === 'IMG' ? el : $('img', el); if (im) gsap.set(im, { scale: 1 }); }
          }
        } else seen.set(el, null);
      });
      if (window.__stall) {
        $$('[data-count]').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.top < vh && r.bottom > 0) el.textContent = (+el.dataset.count).toLocaleString('en-US');
        });
      }
      if (now - t0 > 600000) clearInterval(net);
    }, 600);
  }

  /* ---------------- 03 5G: pinned speed scene ---------------- */
  function init5G() {
    const sec = $('#network'); if (!sec) return;
    const val = $('.g5-val', sec), price = $('.g5-p', sec), rows = $$('.g5-ladder li', sec);
    const arcs = $$('.gauge-fill, .gauge-glow', sec);
    const T = [{ v: 40, p: 'D6,000' }, { v: 60, p: 'D7,000' }, { v: 100, p: 'D11,000' }, { v: 0, p: 'D20,000', unl: true }];
    const PTS = [[0, .05], [.13, .3], [.25, .3], [.38, .45], [.5, .45], [.63, .7], [.75, .7], [.89, 1], [1, 1]];
    const fillAt = p => { for (let i = 1; i < PTS.length; i++) { if (p <= PTS[i][0]) { const a = PTS[i - 1], b = PTS[i]; return a[1] + (b[1] - a[1]) * ((p - a[0]) / (b[0] - a[0])); } } return 1; };
    const tierAt = p => (p < .31 ? 0 : p < .56 ? 1 : p < .81 ? 2 : 3);
    const num = { v: 40 };
    let cur = 0, quiet = false, restTw = null;
    const setTier = i => {
      if (i === cur) return;
      cur = i; if (!quiet) sfx('tick');
      rows.forEach((r, k) => r.classList.toggle('on', k === i));
      swapText(price, T[i].p);
      if (T[i].unl) sec.classList.add('is-unl');
      else {
        sec.classList.remove('is-unl');
        if (window.__stall) { num.v = T[i].v; val.textContent = T[i].v; }
        else gsap.to(num, { v: T[i].v, duration: 0.55, ease: 'power3.out', overwrite: true, onUpdate: () => { val.textContent = Math.round(num.v); } });
      }
    };
    const knob = $('.gauge-knob', sec);
    const drawArc = f => {
      const off = (100 - 100 * f).toFixed(2);
      arcs.forEach(el => { el.style.strokeDashoffset = off; });
      if (knob) { const a = (135 + 270 * f) * Math.PI / 180; knob.setAttribute('transform', 'translate(' + (120 + 104 * Math.cos(a)).toFixed(1) + ' ' + (120 + 104 * Math.sin(a)).toFixed(1) + ')'); }
    };
    const render = p => {
      if (restTw) { restTw.kill(); restTw = null; }
      drawArc(fillAt(p));
      setTier(tierAt(p));
    };
    /* 1207f: after the climb the gauge goes STRAIGHT home to D6,000 / 40 Mbps - one arc sweep from the top, the plan swaps 3 -> 0
       in one crossfade, no tier in between, no tick */
    const rest = secs => {
      const a = { f: fillAt(1) };
      quiet = true; setTier(0); quiet = false;
      if (window.__stall) { drawArc(fillAt(0)); return; }
      restTw = gsap.to(a, { f: fillAt(0), duration: secs, ease: 'power2.inOut', onUpdate: () => drawArc(a.f), onComplete: () => { restTw = null; } });
    };
    // touch: the gauge climbs the four speeds on a clock and rests on the last; a tap on a tier sends the clock there (no scrolling)
    const pl = playScene(sec, () => Math.round(window.innerHeight * 2.6), render, { nopin: true, scrubIn: true, rest, hold: 0, dur: 2.7, back: 0.9, enter: 0.55, leave: 0.9 });
    const st = pl.st;
    // tapping a tier jumps the scene to it
    $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.tier, target = [.18, .44, .69, .94][i];
      if (pl.go) { pl.go(target, 0.6); return; }
      const y = st.start + (st.end - st.start) * target;
      if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }));
    /* 1206u: THE ARC IS A REAL CONTROL (people took the gauge for a photo). A drag along it, or a tap on it, picks the nearest of
       the four plans. Only a sideways drag is the gauge's: an up-down swipe stays the page's (touch-action: pan-y in look1206.css),
       so the gauge never holds a visitor who wants to scroll on. */
    const meter = $('.g5-meter', sec), TG = [.18, .44, .69, .94];
    if (!meter) return;
    let onUse = null;   // the visitor picked a plan with their own hand
    const pick = (i, secs) => {
      if (pl.go) { pl.go(TG[i], secs || 0.35); return; }
      const y = st.start + (st.end - st.start) * TG[i];
      if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    };
    const tierAtXY = (x, y, loose) => {
      const r = meter.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width * 104 / 240, dist = Math.hypot(x - cx, y - cy);
      if (!loose && (dist < R * 0.62 || dist > R * 1.4)) return -1;            // a press starts on the ring, not on the number inside it
      const a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 225) % 360;       // 0 at the arc's start (bottom left), 270 at its end
      const f = a > 315 ? 0 : Math.min(1, a / 270);
      return f < .375 ? 0 : f < .575 ? 1 : f < .85 ? 2 : 3;
    };
    if (window.PointerEvent) {
      let id = null, x0 = 0, y0 = 0, drag = false, last = -1;
      const end = e => {
        if (e.pointerId !== id) return;
        if (e.type === 'pointerup' && !drag) { const i = tierAtXY(e.clientX, e.clientY); if (i >= 0) { pick(i, 0.5); if (onUse) onUse(); } }
        id = null; drag = false; meter.classList.remove('is-drag');
      };
      meter.addEventListener('pointerdown', e => {
        if (id !== null || (e.pointerType === 'mouse' && e.button) || tierAtXY(e.clientX, e.clientY) < 0) return;
        id = e.pointerId; x0 = e.clientX; y0 = e.clientY; drag = false; last = -1;
        try { meter.setPointerCapture(id); } catch (x) { /* */ }
      });
      meter.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return;
        if (!drag) {
          const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
          if (dx + dy < 7) return;
          if (e.pointerType !== 'mouse' && dy > dx * 1.15) { try { meter.releasePointerCapture(id); } catch (x) { /* */ } id = null; return; }   // up-down: the page's swipe, not the gauge's
          drag = true; meter.classList.add('is-drag');
        }
        const i = tierAtXY(e.clientX, e.clientY, true); if (i !== last) { last = i; pick(i, 0.3); if (onUse) onUse(); }
      });
      meter.addEventListener('pointerup', end); meter.addEventListener('pointercancel', end);
    }
    /* the hint: the scene's own clock climbs the speeds first (touch); when it rests the fingertip presses the arc at 40 and drags
       it over the top to 100, twice - the gauge follows it, as it will follow the visitor - and the scene goes back to its rest */
    if (AF) {
      const inner = $('.g5-inner', sec) || sec;
      let kicked = false;
      const ready = () => {
        if (!pl.go) return true;
        return pl.done();   // 1207d: the climb played once with the scroll and came home to D6,000 - now the hint, never a replay
      };
      const cancel = onArrive(meter, 0.6, () => {
        let lastT = 0, loop = 1, over = false, tm = 0, li = -1, lp = 0;
        const fin = natural => { if (over) return; over = true; clearTimeout(tm); inner.removeEventListener('pointerdown', hit, true); inner.removeEventListener('touchstart', hit, true); if (natural && pl.go) pl.go(TG[0], 0.6); };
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
      onUse = cancel;
      $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', used));
    }
  }

  /* ---------------- 1206u: the site tells a first-time visitor what to do (scroll, hold and move, tap) ---------------- */
  function initAfford() {
    if (!AF) return;
    const sheetOpen = () => { const s = $('#sheet'); return !!s && s.getAttribute('aria-hidden') === 'false'; };
    /* 1 THE FIRST SCREEN (phones): six seconds idle on the hero (its opening has landed by then) and the page itself glides down
       a seventh of the screen, shows the doors row and glides home; again every six seconds until the first real scroll. Any touch
       stops it where it is. Desktop keeps its own Scroll cue and its scrubbed hero. */
    /* 1207a THE PAGE PLAYS ITSELF: the hero lands (2.6 s), the map demos its blooms and a fingertip taps it ("Tap the map"), then
       at 4.6 s the page glides down a fifth of the screen to show what comes next and back, then the dot Scroll cue rises. The first
       touch, wheel or key ends all of it. */
    if (eased) AF.peek({ after: 4600, repeat: 7000, vh: 0.2, duration: 900, until: 'firstScroll', when: () => window.scrollY <= 4 && !root.classList.contains('menu-open') });
    const pinB = $('.hx-pin[data-anchor="Banjul"]');
    if (pinB && eased) setTimeout(() => { if (window.scrollY <= 4 && AF.sinceInput() > 2000) AF.tap([pinB], Object.assign({}, NOW, { id: 'heromap', label: 'Tap the map', labelAt: [.5, -1.6] })); }, 2700);
    /* 2 A PINNED SCENE HOLDS A FULL, SEALED SCREEN (5G, the river, the story): nothing of the next section shows and a peek would
       show nothing either. So when a visitor sits still on one, a small light says the page goes on; a tap on it takes them there. */
    if (eased) {
      const pins = $$('.pin-sticky');
      const cue = d.createElement('button'); cue.type = 'button'; cue.className = 'af-more'; cue.tabIndex = -1;
      cue.setAttribute('aria-label', 'Scroll down, the page continues'); cue.innerHTML = '<i aria-hidden="true"></i><span>Scroll</span>';
      d.body.appendChild(cue);
      let shown = null;
      const hero = $('.hx'), t0 = performance.now();
      /* the first screen counts too (1207a): idle on the hero once its opening has landed = the dot cue, bottom centre */
      const pinned = () => { const vh = window.innerHeight; if (hero && window.scrollY <= 4 && performance.now() - t0 > 3600) return hero;
        for (let i = 0; i < pins.length; i++) { const r = pins[i].getBoundingClientRect(); if (r.top <= 2 && r.bottom > vh + 60) return pins[i]; } return null; };
      const show = w => { if (w === shown) return; shown = w; cue.classList.toggle('on', !!w); if (w) cue.classList.toggle('af-hero', w === hero); };
      setInterval(() => { if (d.hidden) return; show((AF.sinceInput() > 3500 || (shown === null && window.scrollY <= 4 && AF.sinceInput() > 3000)) && !$('.afd-layer') && !root.classList.contains('menu-open') && !sheetOpen() ? pinned() : null); }, 500);
      AF.onScroll(() => show(null));
      AF.onInput(e => { if (!e || !cue.contains(e.target)) show(null); });
      cue.addEventListener('click', () => {
        const w = shown || pinned(); show(null); if (!w) return;
        if (w === hero) { window.scrollTo({ top: Math.round(window.innerHeight * 0.85), behavior: 'smooth' }); return; }
        window.scrollTo({ top: Math.round(w.getBoundingClientRect().bottom + window.scrollY - 76), behavior: 'smooth' });
      });
    }
    /* 3 SLIDERS: the fingertip takes the real thumb for a walk (there, then back to where it stood) */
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
      const far = () => Math.min(130, row.scrollWidth - row.clientWidth), box = row.parentNode;   // the fingertip lives on the row's parent: it must not ride away with the cards
      const cancel = onArrive(row, 0.5, () => {
        if (row.scrollLeft > 4) return;
        row.style.scrollSnapType = 'none';
        const b0 = box.getBoundingClientRect(), r0 = row.getBoundingClientRect();
        AF.demo(row, Object.assign({ id: 'devrow', host: box, touch: row, hint: 'drag', loops: 2, travel: 1250, label: 'Swipe', labelAt: [.5, (r0.top - b0.top + r0.height * .43 + 34) / b0.height],
          path: driven(row, k => { const r = row.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: r.left - b.left + r.width * (.8 - .5 * k), y: r.top - b.top + r.height * .43 }; },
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
  }

  /* ---------------- 09 outlets: the river of light (pinned, travels west to east) ---------------- */
  function initRiver() {
    const sec = $('#outlets'), dataEl = $('#riverData'); if (!sec || !dataEl) return;
    const D = JSON.parse(dataEl.textContent);
    const stage = $('.river-stage', sec), track = $('.river-track', sec), head = $('#rvHead');
    const lits = $$('.rv-lit, .rv-lit-glow', sec), stEls = $$('.st', sec), prog = $('.river-prog i', sec);
    const hudN = $('#hudN'), hudName = $('#hudName'), hudSub = $('#hudSub');
    let scale = 1, vw = 1, last = -1, curP = 0;
    const measure = () => { scale = track.getBoundingClientRect().height / D.h; vw = stage.clientWidth; };
    const lut = D.lut;
    const at = x => {
      let lo = 0, hi = lut.length - 1;
      if (x <= lut[0][0]) return { f: 0, y: lut[0][2] };
      if (x >= lut[hi][0]) return { f: lut[hi][1], y: lut[hi][2] };
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (lut[m][0] <= x) lo = m; else hi = m; }
      const a = lut[lo], b = lut[hi], t = (x - a[0]) / (b[0] - a[0]);
      return { f: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t };
    };
    const render = p => {
      curP = p; const hx = D.x0 + (D.x1 - D.x0) * p;
      track.style.transform = 'translate3d(' + (vw * 0.5 - hx * scale).toFixed(1) + 'px,0,0)';
      const r = at(hx);
      const off = (1000 - 1000 * r.f).toFixed(1);
      lits.forEach(el => { el.style.strokeDashoffset = off; });
      head.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + r.y.toFixed(1) + ')');
      if (prog) prog.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      let n = 0; while (n < D.st.length && D.st[n][0] <= hx + 2) n++;
      if (n !== last) {
        last = n;
        stEls.forEach((el, i) => el.classList.toggle('on', i < n));
        const s = D.st[Math.max(0, n - 1)];
        hudN.textContent = String(n).padStart(2, '0');
        hudName.textContent = n ? s[1] : 'The Atlantic coast';
        hudSub.textContent = n ? (s[2] || s[3]) : (eased ? 'Swipe the map to travel the river' : 'Scroll to travel the river');
      }
    };
    measure();
    // touch (1207g, his «I arrived at 09 and found it all the way up ?! Cant go back also by scrolling left»): no pin, no hold -
    // on arrival the light travels coast to Basse on a 7 s clock, once; a horizontal drag on the map scrubs it both ways
    if (eased) {
      arriveScene(sec, $('.river-scroller', sec) || stage, render, { dur: 7, px: () => { measure(); return Math.max(120, (D.x1 - D.x0) * scale); } });
      window.addEventListener('resize', () => { measure(); render(curP); });
    } else playScene($('.river-pin', sec), () => { measure(); return Math.round((D.x1 - D.x0) * scale * 0.62); }, render, { hold: 0.3, dur: 7, back: 1.1, enter: 0.12, leave: 0.5 }, measure);
    render(0);
  }

  /* ---------------- boot ---------------- */
  initHeader();
  initSpy();
  initDial();
  initTag();
  initMenu();
  initAnchors();
  initSheet();
  initVideos();
  initMix();
  init87();
  initFeed();
  initAmie();
  initEsim();
  initRates();
  initDock();
  initFinder();
  initFooterFx();
  initOffscreen();

  /* a section far from the screen stops its looping CSS animations (.offscr in site.css): a phone restyles and repaints for
     every running animation on the page, also the ones nobody can see */
  function initOffscreen() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ents => ents.forEach(en => en.target.classList.toggle('offscr', !en.isIntersecting)), { rootMargin: '320px 0px' });
    $$('main > section, main > nav, main > div, .ftr, .hx').forEach(el => io.observe(el));
  }
  /* ?perf=1 : a tiny meter (build, frames per second, worst frame) - loaded only when asked for */
  if (/[?&]perf=1/.test(location.search)) {
    const s = d.createElement('script'), b = $('meta[name="build"]');
    s.src = 'assets/perf.js' + (b ? '?v=' + b.content : ''); d.head.appendChild(s);
  }

  /* static mode (reduced motion / no GSAP): the 5G tiers are simple buttons */
  function init5GStatic() {
    const sec = $('#network'); if (!sec) return;
    const val = $('.g5-val', sec), price = $('.g5-p', sec), rows = $$('.g5-ladder li', sec), arcs = $$('.gauge-fill, .gauge-glow', sec);
    const T = [[40, 'D6,000', .3], [60, 'D7,000', .45], [100, 'D11,000', .7], [0, 'D20,000', 1]];
    $$('button[data-tier]', sec).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.tier;
      rows.forEach((r, k) => r.classList.toggle('on', k === i));
      sec.classList.toggle('is-unl', i === 3);
      if (i < 3) val.textContent = T[i][0];
      price.textContent = T[i][1];
      arcs.forEach(a => { a.style.strokeDashoffset = (100 - 100 * T[i][2]).toFixed(1); });
      const kn = $('.gauge-knob', sec), ka = (135 + 270 * T[i][2]) * Math.PI / 180;
      if (kn) kn.setAttribute('transform', 'translate(' + (120 + 104 * Math.cos(ka)).toFixed(1) + ' ' + (120 + 104 * Math.sin(ka)).toFixed(1) + ')');
    }));
  }

  const canAnimate = root.classList.contains('js') && window.gsap && window.ScrollTrigger && !reduce;
  if (!canAnimate) { root.classList.remove('js'); init5GStatic(); return; }
  try {
    initMotion();
    window.__ready = true;
  } catch (err) {
    if (window.console) console.error(err);
    root.classList.remove('js');
    window.__ready = true;
  }
})();
