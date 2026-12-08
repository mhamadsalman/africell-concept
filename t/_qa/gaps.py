# gaps.py [url] : phone 390x844 - every vertical band > 260 px with no visible content, plus section tops (1207b dead-space check)
import sys, json, time
from h import Phone, url_of
P = Phone()
try:
    P.load(sys.argv[1] if len(sys.argv) > 1 else url_of(), 5.0)
    H = P.js("document.documentElement.scrollHeight")
    for y in range(0, int(H), 500): P.js("scrollTo(0,%d)" % y); time.sleep(0.05)
    time.sleep(1.0)
    P.js("scrollTo(0,0)"); time.sleep(0.6)   # 1207b: back to the top, so sticky pins sit where the visitor meets them
    r = P.js("""JSON.stringify((()=>{const els=[...document.querySelectorAll('main *, footer *')].filter(e=>{if(e.closest('[aria-hidden=true]')&&!['CANVAS','IMG','VIDEO'].includes(e.tagName))return false;const s=getComputedStyle(e);const r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.height>6&&r.height<1800&&r.width>24&&(e.children.length===0||['IMG','svg','CANVAS','VIDEO','BUTTON'].includes(e.tagName))});
    const iv=els.map(e=>{const r=e.getBoundingClientRect();return [r.top+scrollY,r.bottom+scrollY,(e.id||e.className.baseVal||e.className||e.tagName).toString().slice(0,24)]}).sort((a,b)=>a[0]-b[0]);
    let end=0,who='';const gaps=[];for(const [a,b,n] of iv){if(a-end>260)gaps.push([Math.round(end),Math.round(a),who,n]);if(b>end){end=b;who=n}}
    const secs=[...document.querySelectorAll('main > section, main > .pin-sticky > section, footer')].map(s=>{const r=s.getBoundingClientRect();return [s.id||s.className.slice(0,14),Math.round(r.top+scrollY),Math.round(r.height)]});
    return {H:document.documentElement.scrollHeight,gaps,secs}})())""")
    print(r)
finally:
    P.close()
