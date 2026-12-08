import sys, time, json
from h import Phone, url_of
P = Phone()
try:
    P.load(url_of(None) + "?afford=1", 3.0)
    P.js("window.__io=[];new IntersectionObserver(function(es){es.forEach(function(e){window.__io.push([Math.round(performance.now()),e.isIntersecting,+e.intersectionRatio.toFixed(2),Math.round(scrollY)])})},{threshold:[0,.5]}).observe(document.querySelector('.g5-meter'))")
    P.swipe(dy=70, y0=600, n=8); time.sleep(2.8)
    P.js("window.__t1=Math.round(performance.now());window.scrollTo(0,document.querySelector('#network').getBoundingClientRect().top+scrollY-140)"); time.sleep(0.12)
    P.swipe(dy=120)
    time.sleep(5)
    print(P.js("JSON.stringify({t1:window.__t1,io:window.__io,afs:window.__afs,afd:window.__afd,log:Afford.log})"))
finally:
    P.close()
