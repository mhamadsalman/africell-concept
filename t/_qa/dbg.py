import time, json
from h import Phone, url_of
P=Phone()
try:
    P.load(url_of(),5)
    P.swipe(dy=60); time.sleep(3)
    T="[].findIndex.call(document.querySelectorAll('.g5-ladder li'),function(l){return l.classList.contains('on')})"
    P.js("(function(){var e=document.querySelector('#network');window.scrollTo(0,e.getBoundingClientRect().top+scrollY-140)})()"); time.sleep(.5)
    P.swipe(dy=120); time.sleep(5); print('end',P.js(T), P.js("Math.round(scrollY)"), P.js("Math.round(document.querySelector('.pin-sticky').getBoundingClientRect().top+scrollY)"))
    r=P.js("(()=>{var b=document.querySelector('button[data-tier=\"1\"]').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()"); P.tap(r[0],r[1]); time.sleep(1.4); print('tap',P.js(T))
    P.js("window.scrollTo(0,scrollY-1200)"); time.sleep(2); print('after jump up',P.js(T),P.js("Math.round(scrollY)"))
    P.swipe(dy=-60,y0=300); time.sleep(2); print('after swipe',P.js(T),P.js("Math.round(scrollY)"), P.js("window.__stall"))
finally: P.close()
