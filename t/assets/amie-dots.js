/* =====================================================================
   Africell Gambia concept - AMIE FROM THE NETWORK'S LIGHT (1207, steal: ms-particle-self, beads: the lit 3D hero recipe)
   A night stage inside the Amie section. The network's dots (purple / magenta / orange, drifting in nodes and links)
   gather into Amie's portrait in her own colours, sampled from one small JPEG (colour + depth): 24k-46k glass-lamp
   beads by AFQ tier, depth from the photo, depth of field per bead, an added halo, no post pass. The camera pushes in
   on her face, she holds still and breathes (~1.8 s), then the camera dives into the phone in her hand and the real
   chat phone takes over. Plays on a clock once ~35% in view (no half states). A touch ripples her, a tap dives now,
   "Watch Amie arrive again" replays. window.__amieP = 0..1 holds the timeline for stills.
   three.js r149 (window.THREE). Without WebGL or with reduced motion: the chat phone shows as before.
   Design concept - not the official Africell website
   ===================================================================== */
(function () {
  'use strict';
  var d = document, wrap = d.querySelector('.amie-wrap');
  if (!wrap || !window.THREE || !window.IntersectionObserver) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var T = window.THREE;
  var touch = !!(window.matchMedia && matchMedia('(hover: none), (pointer: coarse)').matches);
  var Q = window.AFQ || { tier: 'high', dpr: Math.min(window.devicePixelRatio || 1, 2), k: 1 };

  var canvas = d.createElement('canvas'); canvas.className = 'ad-canvas'; canvas.setAttribute('aria-hidden', 'true');
  var btn = d.createElement('button'); btn.type = 'button'; btn.className = 'ad-replay'; btn.textContent = 'Watch Amie arrive again';
  var cap = d.createElement('p'); cap.className = 'ad-cap'; cap.setAttribute('aria-hidden', 'true');
  cap.innerHTML = '<b>Amie</b>, built from the network&rsquo;s light. <span>' + (touch ? 'Touch her · tap to chat' : 'Move over her · click to chat') + '</span>';
  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  if (!renderer.getContext()) return;
  renderer.setClearColor(0x0b0612, 1);

  var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.005, 60);
  var TN = Math.tan(15 * Math.PI / 180);
  var PR = Q.dpr || 1, M = null, geo = null, N = 0, ready = false, started = false;
  var FX = 0, FY = 0, FZ = 0.3, PHX = 0, PHY = 0, PHZ = 0.3, DZ = 0.42;

  var U = {
    uG: { value: 0 }, uTime: { value: 0 }, uPR: { value: PR }, uProj: { value: 800 }, uSize: { value: touch ? 0.0047 : 0.0040 },
    uDive: { value: 0 }, uBreath: { value: 0 }, uFocus: { value: 5 }, uCoc: { value: 0.014 }, uFace: { value: new T.Vector2() },
    uPtr: { value: new T.Vector3(0, 0, 0) }, uGain: { value: 1 }
  };
  var BU = { uRes: { value: new T.Vector2(1, 1) }, uGlow: { value: new T.Vector2(0.6, 0.7) }, uG: U.uG, uDive: U.uDive };

  /* ---------- the night behind her: one triangle, a plum glow at her face, a low ember, a vignette ---------- */
  (function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    var m = new T.ShaderMaterial({
      uniforms: BU, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: [
        'uniform vec2 uRes,uGlow; uniform float uG,uDive; varying vec2 vUv;',
        'float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }',
        'void main(){',
        ' vec2 a=vec2(uRes.x/uRes.y,1.); vec2 p=vUv*a;',
        ' vec3 c=mix(vec3(.035,.016,.06),vec3(.085,.03,.105),vUv.y);',
        ' float gd=length(p-uGlow*a); c+=vec3(.36,.07,.33)*exp(-gd*gd*2.6)*(.2+.16*uG);',
        ' float ed=length(p-vec2(.15,-.05)*a); c+=vec3(.42,.16,.03)*exp(-ed*ed*4.)*.16*uG;',
        ' c*=1.-.45*smoothstep(.45,1.15,length(vUv-.5)*1.6);',
        ' float w=smoothstep(.62,1.,uDive); c=mix(c,vec3(.965,.94,.975),w*w);',
        ' c+=(h(gl_FragCoord.xy)-.5)/255.;',
        ' gl_FragColor=vec4(c,1.);',
        '}'].join('\n')
    });
    var bg = new T.Mesh(g, m); bg.frustumCulled = false; bg.renderOrder = 0; scene.add(bg);
  })();

  /* ---------- the beads: sampled from the portrait (colour left, depth right) ---------- */
  function build(img) {
    var w = M.w, h = M.h, c2 = d.createElement('canvas'); c2.width = w * 2; c2.height = h;
    var x2 = c2.getContext('2d'); x2.drawImage(img, 0, 0);
    var px = x2.getImageData(0, 0, w * 2, h).data;
    var k = Q.k || 1, accF = Math.min(1, 0.6 + 0.8 * (k - 0.5)), accB = 0.45 * Math.pow(k, 1.2);
    var fb = M.faceBox, pb = M.phoneBox, list = [];
    var fcx = (fb[0] + fb[2]) / 2, fcy = (fb[1] + fb[3]) / 2, frx = (fb[2] - fb[0]) * 0.62, fry = (fb[3] - fb[1]) * 0.62;
    var BY = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
      3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {   // ordered dither: even beads at any density, the face densest
      var dep = px[(y * w * 2 + w + x) * 4];
      if (dep < 26) continue;
      var fu = (x / w - fcx) / frx, fv = (y / h - fcy) / fry, fw = Math.max(0, Math.min(1, 1.6 - 1.6 * Math.sqrt(fu * fu + fv * fv)));
      var acc = accB + (accF - accB) * fw;
      if ((BY[(y & 7) * 8 + (x & 7)] + 0.5) / 64 > acc) continue;
      list.push(x, y, acc);
    }
    var n = list.length / 3, ord = new Uint32Array(n), i, j, t;
    for (i = 0; i < n; i++) ord[i] = i;
    for (i = n - 1; i > 0; i--) { j = (Math.random() * (i + 1)) | 0; t = ord[i]; ord[i] = ord[j]; ord[j] = t; }   // shuffled: any first N is an even sample
    N = n;
    var pos = new Float32Array(n * 3), st = new Float32Array(n * 3), col = new Float32Array(n * 4), sd = new Float32Array(n * 4);
    /* the network: 46 nodes on a wide shell, dots gathered at nodes and strung along links */
    var nodes = [], NN = 46;
    for (i = 0; i < NN; i++) {
      var th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), rr = 1.7 + Math.random() * 1.9;
      nodes.push([Math.cos(th) * Math.sin(ph) * rr * 1.25, Math.cos(ph) * rr * 0.95, Math.sin(th) * Math.sin(ph) * rr * 0.9 - 0.3]);
    }
    var fsx = 0, fsy = 0, fsz = 0, fn = 0, psz = 0, pn = 0;
    for (i = 0; i < n; i++) {
      var o = ord[i] * 3, ix = list[o], iy = list[o + 1], f = list[o + 2];
      var jx = ix + (Math.random() - 0.5) * 0.7, jy = iy + (Math.random() - 0.5) * 0.7;
      var ci = (iy * w * 2 + ix) * 4, di = (iy * w * 2 + w + ix) * 4;
      var X = (jx / w * 2 - 1) * M.sx, Y = 1 - jy / h * 2, Z = (px[di] - 40) / 215 * DZ;
      pos[i * 3] = X; pos[i * 3 + 1] = Y; pos[i * 3 + 2] = Z;
      var r = px[ci] / 255, g = px[ci + 1] / 255, b = px[ci + 2] / 255;
      col[i * 4] = r; col[i * 4 + 1] = g; col[i * 4 + 2] = b; col[i * 4 + 3] = Math.sqrt(accF / f);
      var u2 = ix / w, v2 = iy / h, mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = 0.3 * r + 0.59 * g + 0.11 * b;
      var scr = (u2 > pb[0] + 0.012 && u2 < pb[2] - 0.012 && v2 > pb[1] + 0.012 && v2 < pb[3] - 0.012 && mx - mn < 0.16 && lum > 0.38) ? 1 : 0;
      if (f >= accF * 0.98) { fsx += X; fsy += Y; fsz += Z; fn++; }
      if (scr) { psz += Z; pn++; }
      var nd = nodes[(Math.random() * NN) | 0], sx, sy, sz;
      if (Math.random() < 0.38) {   // a link to a near node
        var nb = nodes[((nodes.indexOf(nd) + 1 + ((Math.random() * 3) | 0)) % NN)], tt = Math.random();
        sx = nd[0] + (nb[0] - nd[0]) * tt; sy = nd[1] + (nb[1] - nd[1]) * tt; sz = nd[2] + (nb[2] - nd[2]) * tt;
      } else {
        var s = 0.05 + Math.pow(Math.random(), 2) * 0.32, a1 = Math.random() * 6.283, a2 = Math.acos(2 * Math.random() - 1);
        sx = nd[0] + Math.cos(a1) * Math.sin(a2) * s; sy = nd[1] + Math.cos(a2) * s; sz = nd[2] + Math.sin(a1) * Math.sin(a2) * s;
      }
      st[i * 3] = sx; st[i * 3 + 1] = sy; st[i * 3 + 2] = sz;
      var rnd = Math.random(), dF = Math.min(1, Math.hypot(X - M.face[0], Y - M.face[1]) / 1.7);
      sd[i * 4] = rnd; sd[i * 4 + 1] = Math.random(); sd[i * 4 + 2] = 0.42 * (0.55 * dF + 0.45 * Math.random()); sd[i * 4 + 3] = scr;
    }
    if (fn) { FX = fsx / fn; FY = fsy / fn; FZ = fsz / fn; } else { FX = M.face[0]; FY = M.face[1]; }
    PHX = M.phone[0]; PHY = M.phone[1]; PHZ = pn ? psz / pn : DZ * 0.8;
    U.uFace.value.set(FX, FY);
    geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aStart', new T.BufferAttribute(st, 3));
    geo.setAttribute('aCol', new T.BufferAttribute(col, 4));
    geo.setAttribute('aSeed', new T.BufferAttribute(sd, 4));
    var m = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: [
        'attribute vec3 aStart; attribute vec4 aCol; attribute vec4 aSeed;',
        'uniform float uG,uTime,uPR,uProj,uSize,uDive,uBreath,uFocus,uCoc,uGain; uniform vec2 uFace; uniform vec3 uPtr;',
        'varying vec3 vCol; varying float vA,vHeat,vCore,vHalo;',
        'vec3 ramp(float x){ vec3 c=mix(vec3(.165,.039,.18),vec3(.565,.173,.557),smoothstep(0.,.32,x));',
        ' c=mix(c,vec3(.761,.094,.498),smoothstep(.32,.52,x)); c=mix(c,vec3(.949,.651,.353),smoothstep(.52,.76,x));',
        ' return mix(c,vec3(1.,.96,.9),smoothstep(.76,1.,x)); }',
        'vec3 pal(float i){ return i<.36?vec3(.62,.2,.62):i<.7?vec3(.86,.14,.56):vec3(1.,.58,.18); }',
        'void main(){',
        ' float k=clamp((uG-aSeed.z)/.58,0.,1.); float e=k*k*k*(k*(k*6.-15.)+10.);',
        ' vec3 t=position; t.xy+=(t.xy-uFace)*uBreath;',
        ' t.x+=.0035*sin(uTime*1.3+aSeed.x*31.); t.y+=.0035*cos(uTime*1.1+aSeed.x*27.);',
        ' vec3 s=aStart; float an=uTime*.06+aSeed.x*.02; s.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*s.xz;',
        ' s+=.05*vec3(sin(uTime*.6+aSeed.x*40.),cos(uTime*.5+aSeed.y*40.),sin(uTime*.4+aSeed.x*17.));',
        ' vec3 p=mix(s,t,e); float sw=(1.-e)*(1.-e)*(1.3+aSeed.y*1.2);',
        ' vec2 q=p.xz-vec2(uFace.x*.5,0.); p.xz=vec2(uFace.x*.5,0.)+mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*q;',
        ' vec2 dv=p.xy-uPtr.xy; float rp=exp(-dot(dv,dv)*34.)*uPtr.z*e;',
        ' p.xy+=normalize(dv+1e-4)*rp*.11; p.z+=rp*.24;',
        ' vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;',
        ' float z=max(.006,-mv.z);',
        ' float core=max(1.15,uSize*aCol.w*uProj/z*mix(2.1,1.,e)*(1.+rp*1.4)*(1.-.45*aSeed.w*uDive));',
        ' float blur=uCoc*uProj*abs(1./z-1./uFocus);',
        ' float tot=core+blur; float H=2.6;',
        ' gl_PointSize=min(tot*H,96.*uPR);',
        ' vCore=core/(tot*H);',
        ' float l=dot(aCol.rgb,vec3(.3,.59,.11)); float x=smoothstep(.015,1.,l); x=pow(x,1.15);',
        ' vec3 tc=mix(ramp(x),aCol.rgb*1.1,.22);',
        ' float ce=smoothstep(.3,1.,k);',
        ' vec3 c=mix(pal(aSeed.y)*1.05,tc,ce);',
        ' c=mix(c,vec3(1.,.5,.82),clamp(rp*1.3,0.,1.));',
        ' float scr=aSeed.w*smoothstep(.0,.55,uDive); c=mix(c,vec3(.86,.8,.92),scr);',
        ' float tw=.85+.15*sin(uTime*2.3+aSeed.x*50.);',
        ' vHeat=(mix(.9,smoothstep(.72,1.,x)*1.1,ce)*tw+rp*1.2+scr*.5)*smoothstep(1.4,5.,core);',
        ' vHalo=mix(.42,.03+.14*x*x+.12*smoothstep(.72,1.,x),ce)+rp*.4+scr*.15;',
        ' float en=core*core/(tot*tot);',
        ' vA=uGain*mix(.7,1.,e)*max(en,.1)*smoothstep(.01,.12,z);',
        ' vCol=c;',
        '}'].join('\n'),
      fragmentShader: [
        'varying vec3 vCol; varying float vA,vHeat,vCore,vHalo;',
        'void main(){',
        ' vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard;',
        ' float rc=r/vCore; float co=1.-smoothstep(.72,1.,rc);',
        ' float rim=mix(1.,.52,smoothstep(.25,1.,rc));',
        ' float heart=exp(-rc*rc*6.)*vHeat;',
        ' vec2 hq=q/vCore-vec2(-.34,-.38); float hl=exp(-dot(hq,hq)*22.)*.45*smoothstep(0.,.3,vHeat);',
        ' float halo=exp(-r*r*4.5)*vHalo*(1.-co*.8);',
        ' vec3 col=vCol*rim*co+vec3(1.,.95,.9)*(heart*.55+hl)*co+vCol*halo;',
        ' gl_FragColor=vec4(col*vA,1.);',
        '}'].join('\n')
    });
    var pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 1; scene.add(pts);
    ready = true; layout(); if (seen) go(); else if (visible) start();
  }

  /* ---------- the portrait loads only when the visitor nears the section (a script, so it also runs from a file) ---------- */
  var asked = false, lastScroll = 0;
  window.addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true });
  function load() {
    if (asked) return; asked = true;
    window.__amieDotsReady = function () {
      M = window.__amieMeta;
      var im = new Image();
      /* 1207a: the heavy build waits for the finger to rest (no scroll for 180 ms), then for an idle moment - never mid-swipe */
      var ric = window.requestIdleCallback || function (f) { return setTimeout(f, 40); };
      var idle = function (f) { (function w() { if (performance.now() - lastScroll < 180) return setTimeout(w, 120); ric(f, { timeout: 1500 }); })(); };
      im.onload = function () { idle(function () { try { var t0 = performance.now(); build(im); window.__adBuildMs = Math.round(performance.now() - t0); idle(function () { try { layout(); renderer.compile(scene, camera); } catch (e) { /* */ } }, { timeout: 1500 }); } catch (e) { off(); } }, { timeout: 1500 }); };
      im.onerror = off; im.src = window.__amieImg;
    };
    if (window.__amieImg) return window.__amieDotsReady();
    var sc = d.createElement('script'); sc.src = 'assets/amie-dots-data.js?v=1207'; sc.async = true; sc.onerror = off; d.head.appendChild(sc);
  }
  new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { rootMargin: '900px 0px' }).observe(wrap);
  wrap.appendChild(canvas); wrap.appendChild(cap); wrap.appendChild(btn); wrap.classList.add('ad-on');

  function off() { wrap.classList.remove('ad-on'); wrap.classList.add('ad-done'); running = false; }

  var W = 1, H = 1, zW = 6, zF = 2.4, portrait = true;
  function fit(hx, hy) { return Math.max(hy / TN, hx / (TN * camera.aspect)); }
  function layout() {
    W = Math.max(1, wrap.clientWidth); H = Math.max(1, wrap.clientHeight);
    renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    U.uPR.value = PR; U.uProj.value = H * PR / (2 * TN); BU.uRes.value.set(W, H);
    if (!M) return;
    portrait = camera.aspect < 0.9;
    zW = fit(M.sx * 1.04, 1.04) + 0.1;
    zF = portrait ? (touch ? fit(0.47, 0.6) : fit(0.58, 0.72)) : fit(0.7, 0.7);
    U.uGain.value = portrait ? 0.92 : 0.88;
  }
  var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { if (ready) layout(); }, 150); });
  window.addEventListener('afq', function () {   // the page dropped a tier: fewer beads, lower pixel ratio, live
    var k0 = Q.k || 1; Q = window.AFQ || Q; PR = Q.dpr || 1;
    if (geo) geo.setDrawRange(0, Math.floor(N * Math.min(1, (Q.k || 1) / k0)));
    if (ready) layout();
  });

  /* ---------- the clock: gather 2.4 s, push in to her face, she holds still ~1.8 s, the dive 1.6 s, the chat ---------- */
  var G = 2.4, P0 = 1.45, P1 = 3.2, H1 = 5.0, DV = 1.6, TOT = H1 + DV;
  var state = 'wait', tl = 0, last = 0, running = false, visible = false, seen = false, clock = 0, frames = 0, slowSum = 0;
  var px = 0, py = 0, pa = 0, tpx = 0, tpy = 0, tpa = 0, lastIn = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function go() { if (!ready) return; if (state === 'wait') { state = 'play'; tl = 0; } start(); }
  function start() { if (!running && visible && !d.hidden && ready && state !== 'done') { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function dive() { if (state === 'play' && tl < H1) { tl = H1; try { window.AfSound && AfSound.fx('whoosh'); } catch (e) { /* */ } } }
  var tgt = new T.Vector3(), fp = new T.Vector3();
  function frame(now) {
    running = false;
    if (!visible || d.hidden) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; U.uTime.value = clock;
    if (frames < 60) { frames++; if (frames > 10) slowSum += dt; if (frames === 60 && slowSum / 50 > (touch ? 0.026 : 0.034)) { PR = Math.min(PR, touch ? 1 : 1.5); layout(); geo.setDrawRange(0, Math.floor(N * 0.6)); } }
    var held = typeof window.__amieP === 'number';
    if (held) tl = cl(window.__amieP) * TOT; else if (state === 'play') tl += dt;
    if (touch && lastIn && now - lastIn > 280) tpa = 0;
    var kk = 1 - Math.exp(-dt / 0.09); px += (tpx - px) * kk; py += (tpy - py) * kk; pa += (tpa - pa) * (1 - Math.exp(-dt / 0.16));
    mx += (tmx - mx) * (1 - Math.exp(-dt / 0.6)); my += (tmy - my) * (1 - Math.exp(-dt / 0.6));
    U.uPtr.value.set(px, py, pa);
    render(tl);
    if (!held && tl >= TOT - 0.32 && !wrap.classList.contains('ad-done')) wrap.classList.add('ad-done');
    if (!held && tl >= TOT) { state = 'done'; return; }   // the chat has the stage: no more frames
    start();
  }
  function render(t) {
    var g = cl(t / G), push = ease(cl((t - P0) / (P1 - P0))), dv = cl((t - H1) / DV), hold = cl((t - P1) / 0.4) * (1 - dv);
    U.uG.value = g; U.uDive.value = dv; U.uBreath.value = 0.0045 * Math.sin(clock * 2.0) * hold;
    var tx = FX * push, ty = (FY - (portrait ? 0.16 : 0.06)) * push, tz = 0.12 + (FZ - 0.12) * push;
    var dist = zW * (1.22 - 0.22 * eo(g)); dist = dist + (zF - dist) * push;
    var yaw = 0.42 * (1 - eo(g)) + 0.035 * Math.sin(clock * 0.45) * (1 - dv) + mx * 0.07 * (1 - dv);
    var pit = 0.1 * (1 - eo(g)) + 0.022 * Math.sin(clock * 0.31) * (1 - dv) + my * 0.05 * (1 - dv);
    if (dv > 0) {
      var pan = ease(cl(dv / 0.62)), de = ease(dv);
      tx += (PHX - tx) * pan; ty += (PHY - ty) * pan; tz += (PHZ - tz) * pan;
      dist = Math.exp(Math.log(dist) + (Math.log(0.022) - Math.log(dist)) * de);
      yaw += (-0.12 - yaw) * pan; pit *= 1 - pan;
    }
    tgt.set(tx, ty, tz);
    camera.position.set(tx + Math.sin(yaw) * Math.cos(pit) * dist, ty + Math.sin(pit) * dist, tz + Math.cos(yaw) * Math.cos(pit) * dist);
    camera.lookAt(tgt);
    U.uFocus.value = dist;
    fp.set(FX, FY + 0.06, FZ).project(camera); BU.uGlow.value.set(fp.x * 0.5 + 0.5, fp.y * 0.5 + 0.5);
    renderer.render(scene, camera);
  }

  /* ---------- the finger / the cursor ---------- */
  var ndc = new T.Vector3();
  function aim(cx, cy) {
    var r = canvas.getBoundingClientRect(); if (!r.width) return;
    var nx = (cx - r.left) / r.width * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1;
    tmx = -nx; tmy = -ny;
    ndc.set(nx, ny, 0.5).unproject(camera);
    var dir = ndc.sub(camera.position).normalize(), pz = FZ * 0.85, t = (pz - camera.position.z) / dir.z;
    tpx = camera.position.x + dir.x * t; tpy = camera.position.y + dir.y * t; tpa = 1; lastIn = performance.now();
  }
  var downX = 0, downY = 0, downT = 0;
  canvas.addEventListener('pointermove', function (ev) { if (state === 'play' && tl < H1) aim(ev.clientX, ev.clientY); }, { passive: true });
  canvas.addEventListener('pointerleave', function () { tpa = 0; tmx = tmy = 0; }, { passive: true });
  canvas.addEventListener('pointerdown', function (ev) { downX = ev.clientX; downY = ev.clientY; downT = performance.now(); aim(ev.clientX, ev.clientY); }, { passive: true });
  canvas.addEventListener('pointerup', function (ev) {
    if (Math.abs(ev.clientX - downX) + Math.abs(ev.clientY - downY) < 12 && performance.now() - downT < 400) dive();
  }, { passive: true });
  btn.addEventListener('click', function () {
    wrap.classList.remove('ad-done'); state = 'play'; tl = 0; start();
  });

  new IntersectionObserver(function (en) {
    visible = en[0].isIntersecting;
    if (visible && en[0].intersectionRatio >= 0.35) { seen = true; go(); }
    else if (visible) start();
  }, { threshold: [0, 0.35] }).observe(wrap);
  d.addEventListener('visibilitychange', start);
  window.__adStat = function () { return { state: state, t: Math.round(tl * 100) / 100, n: N, pr: PR, tier: Q.tier, drawn: geo && geo.drawRange.count, running: running }; };
})();
