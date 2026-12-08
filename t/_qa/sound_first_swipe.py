# -*- coding: utf-8 -*-
"""
sound_first_swipe.py - the first-swipe proof of site-t on the shared sound engine (site-sound-mix.js + sound-recipe.js).
Headless Edge 390x844, touch through CDP Input.dispatchTouchEvent (autoplay blocked until a real gesture).

    python sound_first_swipe.py [index.html | url]

PAGE 1: one swipe on the hero -> the page followed the finger and glided on, userActivation, ONE AudioContext running,
        html lost fs-on, `hello` scheduled (not dropped by the calm), sound really flows, no console errors,
        the next swipe scrolls natively, a section arriving plays `whoosh`, the footer plays `swell`.
PAGE 2: one tap on a button (no swipe) -> sound on, hello, no scroll, the button got its click; a later tap plays `tap`.
Exit 0 = every line PASS.
"""
import json, os, shutil, socket, subprocess, sys, tempfile, time, urllib.request
TOOLS = r"C:\Users\mhama\Documents\Websites\tools"
sys.path.insert(0, TOOLS)
from record import CDP, EDGE  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(HERE), "index.html")
URL = PAGE if "://" in PAGE else "file:///" + os.path.abspath(PAGE).replace("\\", "/")

# before any page script: count AudioContexts, note the event each resume() ran inside, collect errors
INIT = r"""(function(){var W=window,A=W.AudioContext;W.__acN=0;W.__res=[];W.__errs=[];W.__plays=[];
 W.addEventListener('error',function(e){W.__errs.push(String(e.message||e.type)+' @'+(e.filename||'')+':'+(e.lineno||''))},true);
 W.addEventListener('unhandledrejection',function(e){W.__errs.push('rejection: '+String(e.reason))});
 var ce=console.error;console.error=function(){W.__errs.push([].join.call(arguments,' '));return ce.apply(console,arguments)};
 ['touchstart','touchend','pointerup','click','keydown'].forEach(function(t){addEventListener(t,function(){W.__ev=t;setTimeout(function(){if(W.__ev===t)W.__ev=null},0)},true)});
 if(A){W.AudioContext=function(o){W.__acN++;var c=new A(o);var r=c.resume.bind(c);c.resume=function(){W.__res.push(W.__ev||'none');return r()};return c};W.AudioContext.prototype=A.prototype}
})()"""
# once the page's scripts are in: log every cue the engine really schedules (name, audio time, seconds after the begin)
HOOK = r"""(function(){var A=window.AfSound,ac=A.ac;A.ac=function(){var c=ac.apply(A,arguments),E=window.SND&&SND.engine;
 if(E&&!E.__h){E.__h=1;var p=E.play,b=E.begin;E.begin=function(t){window.__beganAt=t;return b.apply(E,arguments)};
  E.play=function(n,t,k){var at=(k&&k.at)||t;window.__plays.push({n:n,at:+at.toFixed(3),after:+(at-(window.__beganAt||0)).toFixed(3),clock:+c.currentTime.toFixed(3)});return p.apply(E,arguments)}}
 return c};return true})()"""
STATE = r"""(function(){var S=window.SND,d=document.documentElement;return {y:Math.round(scrollY),active:!!(navigator.userActivation&&navigator.userActivation.hasBeenActive),
 ctx:S&&S.ctx?S.ctx.state:'none',acN:window.__acN,resumedIn:window.__res,fsOn:d.classList.contains('fs-on'),sndOn:d.classList.contains('snd-on'),sndHeard:d.classList.contains('snd-heard'),
 on:!!(window.AfSound&&AfSound.on),unlock:window.SoundUnlock&&SoundUnlock.instance?SoundUnlock.instance.state():null,plays:window.__plays,errs:window.__errs,
 scene:S?S.currentScene():null,phoneShaping:S?S.info().phoneShaping:null}})()"""
RMS = r"""(async function(){var S=SND,c=S.ctx,a=c.createAnalyser();a.fftSize=4096;S.engine.out.connect(a);var m=0,d=new Float32Array(4096);
 for(var i=0;i<16;i++){await new Promise(function(r){setTimeout(r,50)});a.getFloatTimeDomainData(d);var s=0;for(var j=0;j<d.length;j++)s+=d[j]*d[j];m=Math.max(m,Math.sqrt(s/d.length))}
 return m})()"""

bad = 0


def ok(name, cond, val=""):
    global bad
    bad += 0 if cond else 1
    print("%s %s%s" % ("PASS" if cond else "FAIL", name, (" = " + (val if isinstance(val, str) else json.dumps(val))) if val != "" else ""))


def touch(c, kind, pts):
    c.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in pts]})


def swipe(c, y0=640, y1=260, n=6, x=195):
    touch(c, "touchStart", [(x, y0)])
    for i in range(1, n + 1):
        time.sleep(0.016)
        touch(c, "touchMove", [(x, y0 + (y1 - y0) * i / n)])
    held = c.js("Math.round(scrollY)")
    touch(c, "touchEnd", [])
    return held


def tap(c, x, y):
    touch(c, "touchStart", [(x, y)])
    time.sleep(0.04)
    touch(c, "touchEnd", [])


def awaitjs(c, expr):
    r = c.send("Runtime.evaluate", {"awaitPromise": True, "returnByValue": True, "expression": expr})
    return (r or {}).get("result", {}).get("value")


def load(c):
    c.send("Page.navigate", {"url": URL})
    t0 = time.time()
    while time.time() - t0 < 25 and not c.js("!!(window.AfSound&&window.SND&&document.readyState==='complete')"):
        time.sleep(0.2)
    time.sleep(1.5)
    return c.js(HOOK)


def main():
    exe = next(e for e in EDGE if os.path.exists(e))
    s = socket.socket(); s.bind(("127.0.0.1", 0)); pn = s.getsockname()[1]; s.close()
    prof = tempfile.mkdtemp(prefix="affs_")
    proc = subprocess.Popen([exe, "--headless=new", "--remote-debugging-port=%d" % pn, "--user-data-dir=" + prof, "--no-first-run", "--disable-extensions",
                             "--allow-file-access-from-files", "--mute-audio", "--autoplay-policy=user-gesture-required", "--window-size=390,844", "about:blank"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000 if os.name == "nt" else 0)
    try:
        ws = None
        for _ in range(100):
            try:
                tg = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % pn, timeout=2))
                ws = next(t["webSocketDebuggerUrl"] for t in tg if t.get("type") == "page"); break
            except Exception:
                time.sleep(0.15)
        c = CDP(ws)
        c.send("Page.enable"); c.send("Runtime.enable")
        c.send("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True})
        c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
        c.send("Page.addScriptToEvaluateOnNewDocument", {"source": INIT})

        print("--- PAGE 1: ONE SWIPE ON THE HERO ---", URL)
        ok("page loaded with AfSound + SND, cue log hooked", bool(load(c)))
        b = c.js(STATE)
        ok("before any touch: no AudioContext, fs-on armed, sound off", b["acN"] == 0 and b["fsOn"] and not b["on"] and not b["sndHeard"],
           {k: b[k] for k in ("acN", "fsOn", "on", "sndOn", "sndHeard", "y")})
        held = swipe(c)
        rms = awaitjs(c, RMS)                                  # the first 0.8 s after the lift: only the hello can be sounding
        time.sleep(0.3)
        a = c.js(STATE)
        ok("the page followed the finger (scrollY while held)", held and held > 300, held)
        ok("and glided on after the lift", a["y"] > (held or 0) + 20, a["y"])
        ok("navigator.userActivation.hasBeenActive", a["active"])
        ok("AudioContext running", a["ctx"] == "running", a["unlock"])
        ok("exactly ONE AudioContext", a["acN"] == 1, a["acN"])
        print("     resume() calls ran inside: %s (headless Edge starts a context without a gesture, so none is needed here; userActivation is the proof)" % a["resumedIn"])
        ok("html lost fs-on", not a["fsOn"])
        ok("html has snd-on + snd-heard, AfSound.on true", a["sndOn"] and a["sndHeard"] and a["on"])
        hello = [p for p in a["plays"] if p["n"] == "hello"]
        ok("`hello` scheduled on the first swipe (not dropped by the calm)", len(hello) == 1 and hello[0]["after"] < 0.2, a["plays"])
        ok("sound flows on that swipe (output RMS in its first 0.8 s)", (rms or 0) > 1e-4, round(rms or 0, 5))
        # the next swipe is the browser's own scroll; a section arriving plays the whoosh (after the 1.6 s calm)
        time.sleep(1.6)
        y1 = c.js("Math.round(scrollY)")
        swipe(c, 700, 300, 12)
        time.sleep(1.0)
        a2 = c.js(STATE)
        ok("the next swipe scrolls natively", a2["y"] > y1 + 200, [y1, a2["y"]])
        for _ in range(4):                                     # walk on, one calm swipe at a time, until a section has arrived
            if any(p["n"] == "whoosh" for p in a2["plays"]):
                break
            time.sleep(1.0); swipe(c, 700, 300, 12); time.sleep(1.0); a2 = c.js(STATE)
        ok("a section arriving plays `whoosh`", any(p["n"] == "whoosh" for p in a2["plays"]), [p["n"] for p in a2["plays"]])
        c.js("window.scrollTo(0, document.documentElement.scrollHeight)")
        time.sleep(2.2)
        a3 = c.js(STATE)
        ok("the footer arriving plays `swell`", any(p["n"] == "swell" for p in a3["plays"]), [p["n"] for p in a3["plays"]])
        ok("still exactly ONE AudioContext", a3["acN"] == 1, a3["acN"])
        ok("no console errors", not a3["errs"], a3["errs"])
        print("     scene now: %s · phone shaping: %s" % (a3["scene"], a3["phoneShaping"]))

        print("--- PAGE 2: ONE TAP ON A BUTTON (no swipe) ---")
        ok("page reloaded", bool(load(c)))
        pick = c.js(r"""(function(){var L=[].slice.call(document.querySelectorAll('button, .btn, a, [role="button"]')),o=null;
          for(var i=0;i<L.length&&!o;i++){var e=L[i],r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            if(r.width<20||r.height<20||y<0||y>800||x<0||x>390)continue;var h=document.elementFromPoint(x,y);if(!h||!(h===e||e.contains(h)))continue;
            var href=e.getAttribute('href')||'';if(e.tagName==='A'&&href.charAt(0)!=='#')continue;
            e.addEventListener('click',function(ev){window.__clicks=(window.__clicks||0)+1;if(e.tagName==='A')ev.preventDefault()});
            o={x:Math.round(x),y:Math.round(y),tag:e.tagName,cls:e.className,text:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30)}}
          return o})()""")
        ok("a button on the first screen", bool(pick), pick)
        tap(c, pick["x"], pick["y"])
        time.sleep(0.9)
        t1 = c.js(STATE); clicks = c.js("window.__clicks||0")
        ok("tap -> AudioContext running, user activation, ONE context", t1["ctx"] == "running" and t1["active"] and t1["acN"] == 1, t1["unlock"])
        ok("tap -> `hello` scheduled", [p["n"] for p in t1["plays"]][:1] == ["hello"], t1["plays"])
        ok("tap did not scroll", t1["y"] == 0, t1["y"])
        ok("the button got its click", clicks == 1, clicks)
        ok("html lost fs-on, has snd-on", not t1["fsOn"] and t1["sndOn"])
        time.sleep(1.4)                                        # past the first-second calm
        pick2 = c.js(r"""(function(){var L=[].slice.call(document.querySelectorAll('button, .btn, a, [role="button"]'));
          for(var i=0;i<L.length;i++){var e=L[i],r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            if(r.width<20||r.height<20||y<0||y>800||x<0||x>390)continue;var h=document.elementFromPoint(x,y);if(!h||!(h===e||e.contains(h)))continue;
            var href=e.getAttribute('href')||'';if(e.tagName==='A'&&href.charAt(0)!=='#')continue;
            if(e.tagName==='A')e.addEventListener('click',function(ev){ev.preventDefault()});
            return {x:Math.round(x),y:Math.round(y),tag:e.tagName,text:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30)}}return null})()""")
        y_before = c.js("Math.round(scrollY)")
        tap(c, pick2["x"], pick2["y"])
        time.sleep(0.6)
        t2 = c.js(STATE)
        ok("a tap on a button plays `tap`", any(p["n"] == "tap" for p in t2["plays"]), [p["n"] for p in t2["plays"]])
        ok("and does not scroll", t2["y"] == y_before, [y_before, t2["y"]])
        ok("no console errors", not t2["errs"], t2["errs"])
        print("FIRST SWIPE PROOF", "PASS" if not bad else "FAIL (%d)" % bad)
    finally:
        proc.kill()
        shutil.rmtree(prof, ignore_errors=True)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
