# patch_1207b.py - one-shot patch for build 1207b (cache bumps, heat items 1-2, phone dead space, Afrimoney arrival, globe first)
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def rw(p, f):
    s = open(p, encoding='utf-8').read()
    t = f(s)
    assert t != s, p
    open(p, 'w', encoding='utf-8', newline='').write(t)


def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:70], s.count(a))
    return s.replace(a, b)


# 1) cache bumps - every asset
rw('index.html', lambda s: s.replace('?v=1207a', '?v=1207b'))
# the Afrimoney seam: its own denser, warm palette over the white-to-purple fade
rw('index.html', lambda s: rep(s,
   '<div class="seam" aria-hidden="true"><canvas data-dust="seam" data-pal="light"></canvas></div></div>\n<section class="sec afm band"',
   '<div class="seam seam-afm" aria-hidden="true"><canvas data-dust="seam" data-pal="seam" data-rate="14" data-size="1.5" data-max="130"></canvas></div></div>\n<section class="sec afm band"'))


# 2) site.js: hero blobs pause off screen; touch band = no clip-path sweep, only the mist ramps with scroll
def js(s):
    s = rep(s, "$$('main > section, main > nav, main > div, .ftr').forEach(el => io.observe(el));",
            "$$('main > section, main > nav, main > div, .ftr, .hx').forEach(el => io.observe(el));")
    a = "    $$('.afm.band, .g5.band').forEach(el => {\n      let mist, mistV = '';\n"
    b = a + """      const findMist = () => { if (mist === undefined) { const h = (el.closest('.pin-sticky') || el.parentNode.classList.contains('pin-spacer') ? (el.closest('.pin-sticky') || el.parentNode) : el).previousElementSibling; mist = h && h.classList.contains('sm-in') ? h : null; } return mist; };
      /* 1207b: on touch the band arrives with NO clip-path (a clip on a full-bleed band made the first frames hard on a phone);
         it simply scrolls in, and only the mist over the section above ramps with the scroll - smooth from the first pixel */
      if (eased) {
        ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top 55%', onUpdate(self) { const m0 = findMist(); if (!m0) return; const k = Math.min(1, self.progress * 1.3), m = (k * k).toFixed(2); if (m !== mistV) { mistV = m; m0.style.setProperty('--mist', m); } } });
        return;
      }
"""
    return rep(s, a, b)


rw('assets/site.js', js)


# es-ring: no live blur, wider mask stops
def css(s):
    s = rep(s, "radial-gradient(closest-side,transparent 64%,#000 66%,#000 70%,transparent 74%)",
            "radial-gradient(closest-side,transparent 61%,#000 66%,#000 70%,transparent 77%)", 2)
    s = rep(s, "  filter:blur(6px);opacity:.85;animation:esSpin 16s linear infinite}", "  opacity:.85;animation:esSpin 16s linear infinite}")
    return s


rw('assets/site.css', css)


# dust.js: seam layers read their density from the page; a warm 'seam' palette that reads on white AND on purple
def dj(s):
    s = rep(s, "    band: {", "    seam: { cols: ['243,129,48', '160,23,117', '255,150,70', '226,72,170', '255,190,120'], blend: 'source-over', core: false, amax: .95 },\n    band: {")
    s = rep(s, "{ mode: 'rise', pal: cv.getAttribute('data-pal') || 'light', rate: 5, speed: 22, life: 4.2, size: .8, max: 70, alpha: .85 }",
            "{ mode: 'rise', pal: cv.getAttribute('data-pal') || 'light', rate: +(cv.getAttribute('data-rate') || 5), speed: 22, life: 4.2, size: +(cv.getAttribute('data-size') || .8), max: +(cv.getAttribute('data-max') || 70), alpha: cv.hasAttribute('data-size') ? 1 : .85 }")
    s = rep(s, "{ rootMargin: '60px 0px' }", "{ rootMargin: '360px 0px' }")
    return s


rw('assets/dust.js', dj)
# globe: start well before the band, so nothing initialises right at its edge
rw('assets/globe.js', lambda s: rep(s, "}, { rootMargin: '200px 0px' }).observe(bg);", "}, { rootMargin: '700px 0px' }).observe(bg);"))
# 3/4/5) phone layout block
BLK = """
/* ===== 1207b (phone first): NO USELESS SPACE + the Afrimoney arrival =====
   numbers / amie / help are no longer followed by a band, so they lose the 190px mist room; the two sections that still sit above
   a band (bundles -> Afrimoney, devices -> outlets) keep a shorter one under a shorter mist. The Afrimoney globe comes FIRST. */
@media (max-width:759px){
  .numbers,.help{padding-bottom:40px}
  .bundles,.rates,.csr{padding-top:56px}
  .bundles,.devices{padding-bottom:112px}
  .sm-in::before{height:124px}
  .dev-stage{height:200px}
  .seam-afm canvas{height:150px}
  .afm{padding-top:24px}
  .afm .phone-wrap{order:-1;padding-top:168px}
}
"""
rw('assets/look1206.css', lambda s: s + BLK)
print('ok')
