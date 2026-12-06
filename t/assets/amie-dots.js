/* =====================================================================
   Africell Gambia concept - AMIE IN THE NETWORK (1206v, steal: ms-particle-self)
   Amie, Africell's assistant, gathers out of the network's own dots (purple / magenta / orange) when the
   Help section comes into view (1.6 s), ripples under the finger or cursor, then the camera dives into the
   phone in her hand and lands on the real chat. A tap dives at once. Plays on a clock (no half states).
   three.js r149 (window.THREE). Without WebGL or with reduced motion: the chat phone shows as before.
   Design concept - not the official Africell website
   ===================================================================== */
(function () {
  'use strict';
  var d = document, wrap = d.querySelector('.amie-wrap');
  if (!wrap || !window.THREE || !window.IntersectionObserver) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var T = window.THREE, qs = location.search || '';
  var touch = !!(window.matchMedia && matchMedia('(hover: none), (pointer: coarse)').matches);
  var low = touch || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;

  var canvas = d.createElement('canvas'); canvas.className = 'ad-canvas'; canvas.setAttribute('aria-hidden', 'true');
  var btn = d.createElement('button'); btn.type = 'button'; btn.className = 'ad-replay'; btn.textContent = 'Watch Amie arrive again';
  var cap = d.createElement('p'); cap.className = 'ad-cap'; cap.setAttribute('aria-hidden', 'true');
  cap.innerHTML = '<b>Meet Amie</b> · built from the network&rsquo;s own light. <span>' + (touch ? 'Touch her' : 'Move over her') + ', tap to step into the chat.</span>';
  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, powerPreference: 'high-performance', premultipliedAlpha: true }); }
  catch (e) { return; }
  if (!renderer.getContext()) return;
  renderer.setClearColor(0xffffff, 0);
  wrap.appendChild(canvas); wrap.appendChild(cap); wrap.appendChild(btn); wrap.classList.add('ad-on');

  var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.01, 40);
  var PR = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
  var U = {
    uT: { value: 0 }, uTime: { value: 0 }, uPR: { value: PR }, uSize: { value: 2.5 }, uDive: { value: 0 },
    uPtr: { value: new T.Vector3(0, 0, 0) }
  };
  var geo, N = 0, PX = 0, PY = 0, ready = false;

  function build(buf) {
    var h = new Float32Array(buf, 0, 4), n = h[0] | 0; PX = h[1]; PY = h[2];
    var q = new Int16Array(buf, 16, n * 3), dk = new Uint8Array(buf, 16 + n * 6, n), sc = new Uint8Array(buf, 16 + n * 7, n);
    N = low ? Math.min(n, 9500) : n;   // the file is shuffled: the first N are an even sample of her
    var pos = new Float32Array(N * 3), st = new Float32Array(N * 3), aD = new Float32Array(N), aS = new Float32Array(N), aR = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      pos[i * 3] = q[i * 3] / 1e4; pos[i * 3 + 1] = q[i * 3 + 1] / 1e4; pos[i * 3 + 2] = q[i * 3 + 2] / 1e4;
      var a = Math.random() * 6.283, r = 1.6 + Math.random() * 2.4;   // the network's dust: a wide disc around her
      st[i * 3] = Math.cos(a) * r; st[i * 3 + 1] = Math.sin(a) * r * 0.75; st[i * 3 + 2] = (Math.random() - 0.5) * 3;
      aD[i] = dk[i] / 255; aS[i] = sc[i]; aR[i] = Math.random();
    }
    geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aStart', new T.BufferAttribute(st, 3));
    geo.setAttribute('aDark', new T.BufferAttribute(aD, 1));
    geo.setAttribute('aScr', new T.BufferAttribute(aS, 1));
    geo.setAttribute('aRnd', new T.BufferAttribute(aR, 1));
    U.uSize.value = 3.2 * Math.sqrt(15600 / N);
    var m = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false,
      vertexShader: [
        'attribute vec3 aStart; attribute float aDark; attribute float aScr; attribute float aRnd;',
        'uniform float uT,uTime,uPR,uSize,uDive; uniform vec3 uPtr;',
        'varying vec3 vCol; varying float vA;',
        'void main(){',
        ' float k=clamp((uT-aRnd*.42)/.58,0.,1.); k=1.-pow(1.-k,3.);',
        ' vec3 t=position; t.z+=aScr*.22;',
        ' t.x+=.006*sin(uTime*1.3+aRnd*31.); t.y+=.006*cos(uTime*1.1+aRnd*27.);',
        ' vec3 p=mix(aStart,t,k);',
        ' vec2 dv=p.xy-uPtr.xy; float dd=length(dv); float rp=exp(-dd*dd*26.)*uPtr.z*k;',
        ' p.xy+=normalize(dv+1e-4)*rp*.17; p.z+=rp*.28;',
        ' vec4 mv=modelViewMatrix*vec4(p,1.);',
        ' gl_Position=projectionMatrix*mv;',
        ' float z=max(.05,-mv.z);',
        ' gl_PointSize=min(uSize*uPR*(.75+.55*aDark)*(1.+rp*.9+aScr*.3)*(4.2/z),60.);',
        ' float h=clamp(t.y*.5+.5,0.,1.);',
        ' vec3 c=mix(vec3(.953,.506,.188),vec3(.784,.094,.49),smoothstep(.02,.45,h));',
        ' c=mix(c,vec3(.565,.173,.557),smoothstep(.5,.95,h));',
        ' c*=mix(1.12,.78,aDark);',
        ' c=mix(c,vec3(1.,.3,.7),clamp(rp*1.3,0.,1.));',
        ' c=mix(c,vec3(.93,.12,.6),aScr);',
        ' c=mix(vec3(.82,.7,.86),c,k);',
        ' vA=(.5+.5*aDark)*mix(.35,1.,k)*(1.-smoothstep(.75,1.,uDive)*(1.-aScr*.4))*smoothstep(.02,.14,z);',
        ' vCol=c;',
        '}'].join('\n'),
      fragmentShader: [
        'varying vec3 vCol; varying float vA;',
        'void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vCol,smoothstep(.5,.25,r)*vA); }'].join('\n')
    });
    var pts = new T.Points(geo, m); pts.frustumCulled = false; scene.add(pts);
    ready = true; layout(); if (seen) go();
  }
  /* the dots load only when the visitor nears the Help section (a script, so it also runs from a file) */
  var asked = false;
  function load() {
    if (asked) return; asked = true;
    window.__amieDotsReady = function () {
      try { var s = atob(window.__amieDots), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); build(u.buffer); }
      catch (e) { off(); }
    };
    if (window.__amieDots) return window.__amieDotsReady();
    var sc = d.createElement('script'); sc.src = 'assets/amie-dots-data.js?v=1206v'; sc.async = true; sc.onerror = off; d.head.appendChild(sc);
  }
  new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { rootMargin: '1200px 0px' }).observe(wrap);

  function off() { wrap.classList.remove('ad-on'); wrap.classList.add('ad-done'); }

  var W = 1, H = 1, fitZ = 4.3;
  function layout() {
    W = Math.max(1, wrap.clientWidth); H = Math.max(1, wrap.clientHeight);
    renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    var tn = Math.tan(15 * Math.PI / 180);
    fitZ = Math.max(1.06 / tn, 1.1 / (tn * camera.aspect)) + 0.12;   // her whole figure, arm and phone included, with air
  }
  var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { if (ready) layout(); }, 150); });

  /* ---------- the clock: gather 1.6 s, rest 3 s (a ripple demos the touch), dive 1.4 s, the chat ---------- */
  var state = 'wait', t0 = 0, last = 0, running = false, visible = false, seen = false, clock = 0;
  var px = 0, py = 0, pa = 0, tpx = 0, tpy = 0, tpa = 0, lastIn = 0, frames = 0, slowSum = 0;
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function go() { if (!ready) return; if (state === 'wait') { state = 'gather'; t0 = performance.now(); } start(); }
  function start() { if (!running && visible && !d.hidden && state !== 'done' && state !== 'wait') { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function dive() { if (state === 'gather' || state === 'hold') { state = 'dive'; t0 = performance.now(); try { window.AfSound && AfSound.fx('whoosh'); } catch (e) { /* */ } } }
  function frame(now) {
    running = false;
    if (!visible || d.hidden) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; U.uTime.value = clock;
    if (frames < 50) { frames++; slowSum += dt; if (frames === 50 && slowSum / 50 > 0.024) { PR = 1; layout(); geo.setDrawRange(0, Math.floor(N * 0.65)); } }
    var e = (now - t0) / 1000, dv = 0;
    if (state === 'gather') { U.uT.value = Math.min(1, e / 1.6); if (e >= 1.6) { state = 'hold'; t0 = now; e = 0; } }
    if (state === 'hold') {
      U.uT.value = 1;
      if (now - lastIn > 900 && e > 0.5 && e < 2.1) { var s = (e - 0.5) / 1.6; tpx = -0.7 + s * 1.5; tpy = 0.55 - s * 0.9; tpa = 1; }   // the demo ripple
      else if (now - lastIn > 900) tpa = 0;
      if (e >= 3.0) dive();
    }
    if (state === 'dive') { dv = Math.min(1, e / 1.4); U.uDive.value = dv; if (dv >= 1) { state = 'done'; wrap.classList.add('ad-done'); return render(1); } }
    if (touch && now - lastIn > 260 && lastIn) tpa = 0;
    var k = 1 - Math.exp(-dt / 0.09); px += (tpx - px) * k; py += (tpy - py) * k; pa += (tpa - pa) * (1 - Math.exp(-dt / 0.16));
    U.uPtr.value.set(px, py, pa);
    render(dv);
    start();
  }
  function render(dv) {
    var de = ease(dv);
    camera.position.set(PX * 1.05 * de, PY * de * 1.02, fitZ + (0.42 - fitZ) * de);
    camera.lookAt(PX * de, PY * de, -1);
    renderer.render(scene, camera);
  }

  /* ---------- the finger / the cursor ---------- */
  var ndc = new T.Vector3();
  function aim(cx, cy) {
    var r = canvas.getBoundingClientRect(); if (!r.width) return;
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
    var dir = ndc.sub(camera.position).normalize(), t = (0.12 - camera.position.z) / dir.z;
    tpx = camera.position.x + dir.x * t; tpy = camera.position.y + dir.y * t; tpa = 1; lastIn = performance.now();
  }
  var downX = 0, downY = 0, downT = 0;
  canvas.addEventListener('pointermove', function (ev) { if (state === 'hold' || state === 'gather') aim(ev.clientX, ev.clientY); }, { passive: true });
  canvas.addEventListener('pointerleave', function () { tpa = 0; }, { passive: true });
  canvas.addEventListener('pointerdown', function (ev) { downX = ev.clientX; downY = ev.clientY; downT = performance.now(); aim(ev.clientX, ev.clientY); }, { passive: true });
  canvas.addEventListener('pointerup', function (ev) {
    if (Math.abs(ev.clientX - downX) + Math.abs(ev.clientY - downY) < 12 && performance.now() - downT < 400) dive();
  }, { passive: true });
  btn.addEventListener('click', function () {
    wrap.classList.remove('ad-done'); state = 'gather'; t0 = performance.now(); U.uDive.value = 0; U.uT.value = 0; start();
  });

  new IntersectionObserver(function (en) {
    visible = en[0].isIntersecting;
    if (visible && en[0].intersectionRatio >= 0.35) { seen = true; go(); }
    else if (visible) start();
  }, { threshold: [0, 0.35] }).observe(wrap);
  d.addEventListener('visibilitychange', start);
  window.__adStat = function () { return { state: state, n: N, pr: PR, drawn: geo && geo.drawRange.count }; };
})();
