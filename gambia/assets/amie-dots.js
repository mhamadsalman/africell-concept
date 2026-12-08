/* =====================================================================
   Africell Gambia concept - AMIE IN DOTS, INTO THE CHAT (1207b)
   Amie is Africell's own Amie (assets/img/af/amie-whatsapp.jpg), redrawn as ~8.8k dots on a night card that sits right
   above the chat phone. On arrival (wrap ~30% into view) one timed move, ~4.3 s:
     network dust gathers into her portrait (face first, outward) -> one soft light glint across her ->
     a thin ribbon of magenta dots peels off her collar and flows into Amie's round avatar in the chat header,
     which pulses once. Then the render loop STOPS. The portrait stays as the section's picture of Amie.
   Heat: all motion is in the vertex shader (one uniform per frame), rAF only while the move plays AND the section is on
   screen (IntersectionObserver), DPR <= 2, canvas only as tall as the card + the chat header, no per-frame layout reads.
   A tap on her sends one ripple (1.3 s of frames, then stop). Reduced motion / no WebGL: the still portrait, drawn once.
   window.__amieSeek(t) holds the timeline at t seconds (QA stills). Data: amie-dots-data.js (site-t/_qa/amie_build.py).
   Design concept - not the official Africell website
   ===================================================================== */
(function () {
  'use strict';
  var d = document, W = window, wrap = d.querySelector('.amie-wrap');
  if (!wrap || wrap.__am) return; wrap.__am = 1;
  var reduce = !!(W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var T = W.THREE;
  var END = 4.3, LAND = 3.55;

  function withData(f) {
    if (W.__amieDots) return f();
    W.__amieDotsReady = f;
    var s = d.createElement('script'); s.src = 'assets/amie-dots-data.js?v=1207b'; s.async = true; d.head.appendChild(s);
  }

  withData(function () {
    W.__amieDotsReady = null;
    var M = W.__amieMeta, bin = atob(W.__amieDots), n = M.n, st = M.stride;
    var u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var dv = new DataView(u8.buffer);
    var aN = new Float32Array(n * 2), aO = new Float32Array(n * 2), aR = new Float32Array(n * 4), aC = new Float32Array(n * 4);
    var fx = M.face[0], fy = M.face[1], rnd = mulberry(7);
    for (i = 0; i < n; i++) {
      var o = i * st, nx = dv.getUint16(o, true) / 65535, ny = dv.getUint16(o + 2, true) / 65535;
      aN[i * 2] = nx; aN[i * 2 + 1] = ny;
      var an = rnd() * 6.2832, rr = 0.35 + 0.65 * Math.sqrt(rnd());
      aO[i * 2] = Math.cos(an) * rr; aO[i * 2 + 1] = Math.sin(an) * rr;
      var sd = rnd(), dist = Math.sqrt((nx - fx) * (nx - fx) + (ny - fy) * (ny - fy) * 1.6);
      var flow = ny > 0.88 ? true : ny > 0.8 && Math.abs(nx - fx) > 0.12 ? (rnd() < 0.3) : false;
      aR[i * 4] = flow ? 0.55 * rnd() + 0.45 * Math.min(1, Math.max(0, (0.98 - ny) / 0.2)) : sd;
      aR[i * 4 + 1] = flow ? 1 : 0;
      aR[i * 4 + 2] = 0.1 + Math.min(dist, 0.8) * 0.95 + sd * 0.22;
      aR[i * 4 + 3] = u8[o + 7] / 255;
      aC[i * 4] = u8[o + 4] / 255; aC[i * 4 + 1] = u8[o + 5] / 255; aC[i * 4 + 2] = u8[o + 6] / 255; aC[i * 4 + 3] = u8[o + 8] / 255;
    }

    var canvas = d.createElement('canvas'); canvas.className = 'am-canvas';
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', "Amie, Africell's assistant on WhatsApp, drawn in dots of light");
    var tag = d.createElement('p'); tag.className = 'am-tag'; tag.setAttribute('aria-hidden', 'true'); tag.innerHTML = '<b>Amie</b> &middot; Africell assistant';
    wrap.insertBefore(canvas, wrap.firstChild); wrap.insertBefore(tag, canvas.nextSibling);
    wrap.classList.add('am-on');

    var PR = Math.min(W.devicePixelRatio || 1, 2), box = [0, 0, 1, 1], dest = [0, 0, 18], cw = 0, ch = 0, stageH = 0, spread = 200, px = 3;

    function layout() {
      var ww = wrap.clientWidth, desk = W.innerWidth >= 960;
      stageH = Math.round(Math.min(ww * 1.04, desk ? 420 : 384));
      wrap.style.setProperty('--am-h', stageH + 'px');
      var ph = stageH - 20, pw = ph * M.w / M.h;
      box = [(ww - pw) / 2 - pw * 0.15, 24, pw, ph];
      spread = ww * 0.48; px = M.step / M.w * pw * 1.12;
      measureDest();
      cw = ww; ch = Math.max(stageH, Math.round(dest[1] + dest[2] + 26));
    }
    function measureDest() {
      var av = wrap.querySelector('.ch-av'), wr = wrap.getBoundingClientRect();
      if (!av) { dest = [cw / 2, stageH + 30, 18]; return; }
      var r = av.getBoundingClientRect();
      dest = [r.left + r.width / 2 - wr.left, r.top + r.height / 2 - wr.top, r.width / 2];
    }

    /* ---------- still portrait (reduced motion, or no WebGL) ---------- */
    function still() {
      layout();
      canvas.width = Math.round(cw * PR); canvas.height = Math.round(ch * PR); canvas.style.height = ch + 'px';
      var g = canvas.getContext('2d'); if (!g) return;
      g.setTransform(PR, 0, 0, PR, 0, 0); g.clearRect(0, 0, cw, ch);
      for (var j = 0; j < n; j++) {
        if (aR[j * 4 + 1] > 0.5 && aN[j * 2 + 1] > 0.8) continue;
        var a = aC[j * 4 + 3], r = px * aR[j * 4 + 3] * 0.5;
        g.fillStyle = 'rgba(' + (aC[j * 4] * 255 | 0) + ',' + (aC[j * 4 + 1] * 255 | 0) + ',' + (aC[j * 4 + 2] * 255 | 0) + ',' + a.toFixed(3) + ')';
        g.beginPath(); g.arc(box[0] + aN[j * 2] * box[2], box[1] + aN[j * 2 + 1] * box[3], r, 0, 6.2832); g.fill();
      }
    }
    var renderer = null;
    if (!reduce && T) {
      try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); }
      catch (e) { renderer = null; }
      if (renderer && !renderer.getContext()) renderer = null;
    }
    if (!renderer) {
      still();
      if (W.ResizeObserver) { var lw0 = wrap.clientWidth; new ResizeObserver(function () { if (wrap.clientWidth !== lw0) { lw0 = wrap.clientWidth; still(); } }).observe(wrap); }
      return;
    }

    /* ---------- the move (WebGL points, all motion in the shader) ---------- */
    renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(PR);
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aN', new T.BufferAttribute(aN, 2)); geo.setAttribute('aO', new T.BufferAttribute(aO, 2));
    geo.setAttribute('aR', new T.BufferAttribute(aR, 4)); geo.setAttribute('aC', new T.BufferAttribute(aC, 4));
    var U = { uT: { value: 0 }, uBox: { value: new T.Vector4() }, uRes: { value: new T.Vector2(1, 1) }, uDest: { value: new T.Vector3() },
      uPx: { value: 3 }, uSpread: { value: 200 }, uRip: { value: new T.Vector3(0, 0, -9) } };
    var mat = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: [
        'uniform float uT,uPx,uSpread;uniform vec4 uBox;uniform vec2 uRes;uniform vec3 uDest,uRip;',
        'attribute vec2 aN,aO;attribute vec4 aR,aC;varying vec4 vC;',
        'void main(){',
        ' vec2 tp=uBox.xy+aN*uBox.zw;',
        ' float l=clamp((uT-aR.z)/1.1,0.,1.);float e=1.-pow(1.-l,3.);',
        ' vec2 sp=tp+aO*uSpread+vec2(0.,-uSpread*.06);vec2 dr=tp-sp;',
        ' vec2 p=mix(sp,tp,e)+vec2(-dr.y,dr.x)*sin(e*3.14159)*.22*(aR.x-.5);',
        ' float sz=aR.w*mix(.45,1.,e);float al=aC.a*mix(.09,1.,smoothstep(0.,.4,l));vec3 col=aC.rgb;',
        ' float gb=(uT-1.95)/.75;float bd=(aN.x*.55+aN.y)-(gb*1.9-.3);',
        ' col+=exp(-bd*bd/.005)*step(0.,gb)*step(gb,1.)*.32;',
        ' if(aR.y>.5){float s=clamp((uT-2.45-aR.x*.95)/.85,0.,1.);',
        '  if(s>0.){float se=s*s*(3.-2.*s);vec2 d2=uDest.xy+aO*uDest.z*.5;',
        '   vec2 c1=vec2(mix(tp.x,d2.x,.25),mix(tp.y,d2.y,.6));',
        '   p=mix(mix(tp,c1,se),mix(c1,d2,se),se);sz*=mix(1.,.6,se);',
        '   col=mix(col,vec3(.95,.2,.6),se*.85);al=max(al,.75*se)*(1.-smoothstep(.78,1.,s));}}',
        ' float rt=uT-uRip.z;if(rt>0.&&rt<1.3){vec2 v=p-uRip.xy;float dd=length(v);float k=(dd-rt*230.);',
        '  float w=sin(k/13.)*exp(-k*k/1600.)*(1.-rt/1.3);p+=v/(dd+.001)*w*6.;col+=max(w,0.)*.16;}',
        ' vec2 c=p/uRes*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);',
        ' gl_PointSize=max(1.,uPx*sz);vC=vec4(col,al);}'
      ].join('\n'),
      fragmentShader: [
        'varying vec4 vC;',
        'void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.3,r)*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,a);}'
      ].join('\n')
    });
    var pts = new T.Points(geo, mat); pts.frustumCulled = false;
    var scene = new T.Scene(); scene.add(pts); var cam = new T.Camera();

    function applyLayout() {
      layout();
      renderer.setSize(cw, ch, false); canvas.style.height = ch + 'px';
      U.uBox.value.set(box[0], box[1], box[2], box[3]); U.uRes.value.set(cw, ch);
      U.uDest.value.set(dest[0], dest[1], dest[2]); U.uPx.value = px * PR; U.uSpread.value = spread;
    }
    var tl = 0, state = 'idle', vis = false, raf = 0, last = 0, held = false, ripEnd = -1, landed = false, destFresh = false;
    function draw() { U.uT.value = tl; renderer.render(scene, cam); }
    function needs() { return !held && vis && (state === 'play' || tl < ripEnd); }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(now - last, 50) / 1000 : 0.016; last = now;
      tl += dt;
      if (state === 'play') {
        if (!destFresh && tl > 2.3) { destFresh = true; measureDest(); U.uDest.value.set(dest[0], dest[1], dest[2]); }
        if (!landed && tl > LAND) { landed = true; wrap.classList.add('am-landed'); }
        if (tl >= END) { tl = Math.max(END, tl); state = 'done'; }
      }
      draw();
      if (needs()) raf = requestAnimationFrame(tick); else last = 0;
    }
    function run() { if (!raf && needs()) { last = 0; raf = requestAnimationFrame(tick); } }

    applyLayout(); draw();
    if (W.ResizeObserver) { var lw = wrap.clientWidth; new ResizeObserver(function () { if (wrap.clientWidth !== lw) { lw = wrap.clientWidth; applyLayout(); draw(); } }).observe(wrap); }

    if (W.IntersectionObserver) {
      new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; if (vis) run(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } }).observe(canvas);
      new IntersectionObserver(function (es, io) {
        if (es[es.length - 1].isIntersecting && state === 'idle') { state = 'play'; io.disconnect(); run(); }
      }, { rootMargin: '0px 0px -30% 0px' }).observe(canvas);
    } else { vis = true; state = 'play'; run(); }

    wrap.addEventListener('pointerdown', function (e) {
      if (state === 'idle' || held) return;
      var r = wrap.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (y > stageH) return;
      U.uRip.value.set(x, y, tl); ripEnd = tl + 1.3; run();
    }, { passive: true });
    d.addEventListener('visibilitychange', function () { if (d.hidden && raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } else run(); });

    /* QA: hold the timeline at t seconds (null = release) */
    W.__amieSeek = function (t) {
      if (t == null) { held = false; run(); return; }
      held = true; if (raf) { cancelAnimationFrame(raf); raf = 0; }
      tl = t; if (state === 'idle') state = 'play';
      measureDest(); U.uDest.value.set(dest[0], dest[1], dest[2]);
      wrap.classList.toggle('am-landed', t > LAND); draw();
    };
    W.__amieState = function () { return { state: state, t: +tl.toFixed(2), raf: !!raf, vis: vis, n: n, h: ch }; };
  });

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
})();
