# one-off: the 1206t HTML edits on site-t (facts in force, alt, SEO, tap-to-dial, outlets with directions, photo, seams)
import re, io, urllib.parse
P = r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\index.html"
t = io.open(P, encoding='utf-8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
def rep(a, b, n=1):
    global t
    c = t.count(a)
    assert c == n, (a[:70], c, n)
    t = t.replace(a, b)
# 1 FACTS: the 87 change is in force
rep('<li>From 4 September 2026, every Africell number begins with <b>87</b></li>', '<li>Since 4 September 2026, every Africell number begins with <b>87</b></li>', 2)
rep('New numbers · from 4 September 2026', 'New numbers · since 4 September 2026')
rep('The Gambia is moving from 7-digit to 9-digit numbers. From 4 September 2026, every Africell number begins with 87: just add 87 in front of the number you have.',
    'The Gambia has moved from 7-digit to 9-digit numbers. Since 4 September 2026 every Africell number begins with 87: just add 87 in front of the 7 digits you had.')
rep('<p>From 4 September 2026, every Africell number begins with 87.</p>', '<p>Since 4 September 2026 every Africell number begins with 87.</p>')
rep('>Type the 7 digits you have today.</p>', '>Type the 7 digits you had before.</p>')
rep('placeholder="Type your 7 digits"', 'placeholder="Type your old 7 digits"')
rep('only the way you dial your number changes.">', 'only the way you dial your number has changed.">')
# 7b SEO / share tags
rep('<meta name="twitter:card" content="summary_large_image">',
    '<meta property="og:site_name" content="Africell Gambia (design concept)">' + nl +
    '<meta property="og:locale" content="en_GB">' + nl +
    '<meta property="og:image:type" content="image/jpeg">' + nl +
    '<meta property="og:image:alt" content="The Gambian Network: Africell\'s signal arcs in purple and orange over a map of The Gambia">' + nl +
    '<meta name="twitter:card" content="summary_large_image">' + nl +
    '<meta name="twitter:title" content="Africell Gambia · The Gambian Network">' + nl +
    '<meta name="twitter:description" content="A new website concept for Africell Gambia: 87 numbers, 5G, bundles and Afrimoney.">' + nl +
    '<meta name="twitter:image" content="https://mhamadsalman.github.io/africell-concept/assets/og.jpg">' + nl +
    '<meta name="twitter:image:alt" content="The Gambian Network: Africell\'s signal arcs in purple and orange over a map of The Gambia">' + nl +
    '<meta name="format-detection" content="telephone=no">' + nl +
    '<link rel="canonical" href="https://mhamadsalman.github.io/africell-concept/">' + nl +
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Africell Gambia · The Gambian Network (design concept)","description":"A design concept for Africell Gambia: 5G for home and office, Mix Bundles, Afrimoney, eSIM, the 87 numbers and 26 outlets. Not the official Africell website.","inLanguage":"en","isAccessibleForFree":true,"about":{"@type":"Organization","name":"Africell Gambia","url":"https://africell.gm/"}}</script>')
rep('eSIM, the new 87 numbers and 26 outlets.', 'eSIM, the 87 numbers and 26 outlets.')
# 7a ALT on every image
rep('<img class="logo-p" src="assets/brand/africell-logo-purple.png" width="640" height="203" alt="">', '<img class="logo-p" src="assets/brand/africell-logo-purple.png" width="640" height="203" alt="africell">')
rep('<img class="hx-poster" src="assets/img/hero-arcs.png" width="821" height="684" alt="" decoding="async">', '<img class="hx-poster" src="assets/img/hero-arcs.png" width="821" height="684" alt="Africell\'s three signal arcs in purple, magenta and orange" decoding="async">')
rep('sizes="(min-width:960px) 46vw, 260vw" width="1600" height="750" alt=""', 'sizes="(min-width:960px) 46vw, 260vw" width="1600" height="750" alt="A park in Banjul in magenta evening light"')
rep('src="assets/img/af/n87/n87-glow.webp" width="344" height="243" alt=""', 'src="assets/img/af/n87/n87-glow.webp" width="344" height="243" alt="The glow of the 87"')
rep('src="assets/img/af/n87/n87-off.webp" width="568" height="367" alt=""', 'src="assets/img/af/n87/n87-off.webp" width="568" height="367" alt="A giant 87, unlit"')
t, n = re.subn(r'(<img class="n87s-on" src="assets/img/af/n87/n87\.webp"[^>]*?) alt=""', r'\1 alt="A giant neon 87"', t); assert n == 1
rep('<img class="n87s-badge" src="assets/img/af/n87/badge.webp" width="480" height="207" alt=""', '<img class="n87s-badge" src="assets/img/af/n87/badge.webp" width="480" height="207" alt="Our new start"')
rep('<img class="n87s-people" src="assets/img/af/n87/people.webp" width="781" height="432" alt=""', '<img class="n87s-people" src="assets/img/af/n87/people.webp" width="781" height="432" alt="Five friends sitting on the grass with their phones"')
rep('<div class="router-pic" aria-hidden="true"><span class="router-glow"></span><img src="assets/img/af/cpe-5g.png" width="174" height="328" loading="lazy" decoding="async" alt="">',
    '<div class="router-pic"><span class="router-glow" aria-hidden="true"></span><img src="assets/img/af/cpe-5g.png" width="174" height="328" loading="lazy" decoding="async" alt="The white Africell 5G CPE router">')
rep('sizes="100vw" width="1920" height="1280" loading="lazy" decoding="async" alt=""', 'sizes="100vw" width="1920" height="1280" loading="lazy" decoding="async" alt="The River Gambia winding through mangroves, seen from the air"')
rep('width="1920" height="1079" loading="lazy" decoding="async" alt=""', 'width="1920" height="1079" loading="lazy" decoding="async" alt="Arch 22 in Banjul, seen from the air"')
rep('<p class="ftr-mark ftr-logo" aria-hidden="true"><img src="assets/brand/africell-logo-white.png" width="640" height="203" alt="">', '<p class="ftr-mark ftr-logo"><img src="assets/brand/africell-logo-white.png" width="640" height="203" alt="africell">')
# 2c the stock suit portrait -> two men outdoors with a phone (Unsplash, photos\CREDITS.md: men-outdoor-phone)
rep('src="assets/img/devices-man.jpg" srcset="assets/img/devices-man-s.jpg 720w, assets/img/devices-man.jpg 1200w" sizes="(min-width:960px) 44vw, 100vw" width="1200" height="750" loading="lazy" decoding="async" alt="A man in a suit checks his phone at his desk"',
    'src="assets/img/people-men.jpg" srcset="assets/img/people-men-s.jpg 720w, assets/img/people-men.jpg 1200w" sizes="(min-width:960px) 44vw, 100vw" width="__W__" height="__H__" loading="lazy" decoding="async" alt="Two men at a table under a tree share something on a phone"')
from PIL import Image
w, h = Image.open(r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\assets\img\people-men.jpg").size
ws = Image.open(r"C:\Users\mhama\Documents\Websites\clients\africell-concept\site-t\assets\img\people-men-s.jpg").size[0]
t = t.replace('__W__', str(w)).replace('__H__', str(h)).replace('people-men-s.jpg 720w, assets/img/people-men.jpg 1200w', 'people-men-s.jpg %dw, assets/img/people-men.jpg %dw' % (ws, w))
# 7c tap-to-dial on every USSD code / short number
rep('<div><b>*120# 6</b><span>Mix Bundles</span></div>', '<a data-tel="*120#"><b>*120# 6</b><span>Mix Bundles</span></a>')
rep('<div><b>*777#</b><span>Afrimoney</span></div>', '<a data-tel="*777#"><b>*777#</b><span>Afrimoney</span></a>')
rep('<div><b>111</b><span>Support</span></div>', '<a data-tel="111"><b>111</b><span>Support</span></a>')
a, b = t.split('<ul class="mq-list" aria-hidden="true">')
def mq(s, extra):
    s = s.replace('for <em>D99</em> · *135#</li>', 'for <em>D99</em> · <a class="mq-code"%s data-tel="*135#">*135#</a></li>' % extra, 1)
    s = s.replace('from <em>D10</em> · *120# then 6</li>', 'from <em>D10</em> · <a class="mq-code"%s data-tel="*120#">*120#</a> then 6</li>' % extra, 1)
    s = s.replace('register free · *777#</li>', 'register free · <a class="mq-code"%s data-tel="*777#">*777#</a></li>' % extra, 1)
    return s
i = a.rfind('<ul class="mq-list">'); a = a[:i] + mq(a[i:], '')
j = b.find('</ul>'); b = mq(b[:j], ' tabindex="-1"') + b[j:]
t = a + '<ul class="mq-list" aria-hidden="true">' + b
assert t.count('class="mq-code"') == 6
rep('<li><span>Register: *777#</span></li><li><span>Care: 777</span></li>', '<li><a data-tel="*777#">Register: *777#</a></li><li><a data-tel="777">Care: 777</a></li>')
rep('<li><span>Call 111</span></li><li><span>info@africell.gm</span></li>', '<li><a data-tel="111">Call 111</a></li><li><a data-mail="info@africell.gm">info@africell.gm</a></li>')
rep('<div class="sc-dock"><span>Register free<br>with your ID</span><b>*777#</b></div>', '<div class="sc-dock"><span>Register free<br>with your ID</span><b>*777#</b></div>')
rep('<p>Dial <a class="code" data-tel="*120#">*120#</a> then <span class="code">6</span></p>', '<p>Dial <a class="code" data-tel="*120#">*120#</a> then <span class="code">6</span></p>')
# 7d the outlets: a proper list, every outlet a tap for directions
G = [('Greater Banjul &amp; Kombo', '', [('Banjul', 'Hagan Street'), ('Bakau', 'Mamakoto'), ('Kairaba Avenue', '43 Kairaba Av'), ('Serrekunda Market', ''), ('Senegambia', ''), ('Brusubi', 'Turn Table'), ('Tropic Mall', ''), ('Coastal Road Market', ''), ('Churchill Town', ''), ('Bundung Highway', ''), ('Tabokoto', ''), ('Jambanjelly', ''), ('Tanji Market', ''), ('Gunjur', ''), ('Brikama', 'Gunjur Junction'), ('Yundum', 'Airport arrivals')]),
     ('Across the river', ' narrow', [('Barra', ''), ('Amdalai', '')]),
     ('Up the river', '', [('Bwiam', 'Police Station'), ('Farafenni', 'Police Station'), ('Soma Market', ''), ('Kaur', ''), ('Brikama Ba Market', ''), ('Bansang Garage', ''), ('Gambisara', ''), ('Basse', '')])]
assert sum(len(g[2]) for g in G) == 26
def li(n, s):
    q = urllib.parse.quote_plus('Africell ' + n + (' ' + s if s else '') + ', The Gambia')
    return ('<li><a class="out-a" href="https://www.google.com/maps/dir/?api=1&amp;destination=%s" target="_blank" rel="noopener" aria-label="Directions to the Africell outlet: %s%s">'
            '<span class="out-n">%s%s</span><span class="out-go" aria-hidden="true"><svg class="ico"><use href="#i-pin"/></svg></span></a></li>') % (q, n, (', ' + s) if s else '', n, (' <small>%s</small>' % s) if s else '')
cols = ''
for name, cls, items in G:
    cols += ('      <div class="out-col%s" data-reveal>' + nl + '        <h3>%s <span>%d</span></h3>' + nl + '        <ul>' + nl + '          %s' + nl + '        </ul>' + nl + '      </div>' + nl) % (cls, name, len(items), ''.join(li(*x) for x in items))
i = t.index('<div class="out-cols">'); j = t.index('<p class="out-yundum"')
k = t.rfind('</div>', i, j)
t = t[:i] + '<div class="out-cols">' + nl + cols + '    ' + t[k:]
rep('<p class="eyebrow" data-reveal>All 26 outlets</p>', '<p class="eyebrow" data-reveal>All 26 outlets</p>' + nl + '    <p class="out-tip" data-reveal><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>Tap an outlet for directions</p>')
# 5 seams: zero-height, inside a zero-height holder (no space between sections)
rep('<div class="seam" aria-hidden="true"><canvas data-dust="seam" data-pal="light"></canvas></div>', '<div class="sm-in" aria-hidden="true">' + nl + '<div class="seam" aria-hidden="true"><canvas data-dust="seam" data-pal="light"></canvas></div></div>', 4)
io.open(P, 'w', encoding='utf-8', newline='').write(t)
print('ok', len(t))
