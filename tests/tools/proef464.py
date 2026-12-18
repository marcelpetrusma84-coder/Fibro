# proef464 (18 dec 2026, Marcel): de camera bij samen spelen in een platformspel, alleen in een rustig level, en de
# webcamrondjes inklappen. Echte chat.html met een vriend (Bram), Sprongbot samen (de chat-kant; wat het spel meldt:
# tests/sprongbot, cameraMag).
#  A. Sprongbot samen, gewoon level: geen 📹 in het ☰-menu (de camera mag niet)
#  B. het spel meldt een rustig level ('fibro-spel-camera', mag: true): 📹 in ☰, en een tip
#  C. met de rondjes in beeld: de knop ▴ klapt ze in (geen rondjes, het spel krijgt de ruimte terug, webcamRuimte 0,
#     onthouden op het toestel); 📹 ▾ klapt ze weer uit
#  D. weer druk (mag: false): de rondjes weg en geen 📹 meer in ☰
#  E. spel dicht en opnieuw open: weer zonder camera (begint niet "rustig")
#  F. dammen (beurtspel) blijft zoals het was: 📹 in ☰
# Op de oude versie mislukt A (daar had Sprongbot de camera nooit, dus B mislukt) en C (geen inklapknop).
# python3 -I proef464.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'
STAND = {'pub': None}

def supa(route, u, body):
    m = route.request.method
    enkel = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    vr = {"id": BRAM, "username": "Bram", "display_name": None, "avatar_url": "\U0001F438", "online_status": True, "public_key": STAND['pub'], "avatar_data": None}
    ik = {"id": MARCEL, "username": "Marcel", "display_name": None, "avatar_url": "\U0001F419"}
    if '/rest/v1/messages' in u and m == 'POST': return route.fulfill(status=201, json={"id": "m0000000-0000-4000-8000-000000000099"})
    if '/rest/v1/friendships' in u: return route.fulfill(status=200, json=[{"user_id": MARCEL, "friend_id": BRAM, "status": "accepted", "profiles": vr}])
    if '/rest/v1/profiles' in u and m == 'GET':
        if enkel: return route.fulfill(status=200, json=vr if BRAM in u else ik)
        return route.fulfill(status=200, json=[vr] if ('in.' in u or BRAM in u) else [ik])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json={"id": MARCEL, "aud": "authenticated"})
    if '/functions/v1/' in u: return route.fulfill(status=200, json={})
    return None

def ws(w):   # nep-Realtime: alles met ok beantwoorden
    def bericht(m):
        if isinstance(m, (bytes, bytearray)): return
        try: a = json.loads(m)
        except Exception: return
        if isinstance(a, list) and len(a) == 5: w.send(json.dumps([a[0], a[1], a[2], 'phx_reply', {'status': 'ok', 'response': {}}]))
    w.on_message(bericht)

CAM = "() => { const c = document.querySelector('#spelMenuLijst button[data-menu=cam]'); return c ? !c.hidden : null }"
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844); nep_supabase(ctx, supa); inloggen(ctx, sessie(MARCEL))
        ctx.route_web_socket('**/realtime/v1/websocket**', ws)
        ctx.route('**/realtime/v1/api/broadcast**', lambda r: r.fulfill(status=202, body=''))
        q = nieuwe_pagina(ctx, "chat")
        q.goto(BASIS + 'manifest.json')
        STAND['pub'] = q.evaluate("""async uid => { const c = await import('./crypto.js?v=95'); const ik = await c.genereerKeypair(); const v = await c.genereerKeypair();
          c.slaPrivateKeyOp(uid, ik.privateKeyB64); return v.publicKeyB64 }""", MARCEL)
        q.goto(BASIS + "chat.html", wait_until="domcontentloaded")
        if wacht(q, "() => document.querySelectorAll('#vriendenLijst .vriend-item').length === 1", 15000): q.click('#vriendenLijst .vriend-item')
        q.wait_for_timeout(1200)
        q.evaluate("() => { window.__cam = []; addEventListener('fibro-spel-camera', e => window.__cam.push(e.detail.mag)) }")
        q.evaluate("([s, n, u]) => { window.speelMee(s, n, u) }", ['sprongbot', 'sessie1', MARCEL])
        ok = wacht(q, "() => document.getElementById('spelOverlay').classList.contains('open') && document.querySelector('#spelMenuLijst button[data-menu=cam]')", 12000)
        check(ok, 'A Sprongbot samen is open (wacht op Bram), met het ☰-menu (%s)' % q.evaluate("() => [document.getElementById('spelOverlay').className, document.getElementById('spelInhoud').innerHTML.slice(0, 120), !!document.getElementById('spelMenuLijst')]"))
        q.wait_for_timeout(800)
        check(q.evaluate(CAM) is False and not any(q.evaluate("() => window.__cam")), 'A gewoon level: geen 📹 in ☰ (meldingen: %s)' % q.evaluate("() => window.__cam"))
        # ── B ──
        q.evaluate("() => dispatchEvent(new CustomEvent('fibro-spel-camera', { detail: { mag: true } }))")
        check(wacht(q, CAM, 2000), 'B rustig level: 📹 in ☰')
        check(q.evaluate("() => (document.getElementById('spelCamTip') || {}).textContent || ''").find('Rustig') >= 0, 'B een tip: zet je camera aan via ☰')
        # ── C ── (de rondjes in beeld zetten zoals de chat doet als een camera aan staat)
        q.evaluate("() => { localStorage.removeItem('fibro_cam_ingeklapt'); document.getElementById('spelOverlay').classList.add('klein-video-modus') }")
        knop = "document.getElementById('spelCamInklap')"
        check(q.evaluate("() => { const k = " + knop + ", r = k.getBoundingClientRect(); return getComputedStyle(k).display !== 'none' && r.top < 80 && k.textContent === '▴' && getComputedStyle(document.getElementById('spelVideoAnder')).display !== 'none' }"), 'C de rondjes staan er, met de knop ▴')
        hoog = q.evaluate("() => parseFloat(getComputedStyle(document.getElementById('spelInhoud')).paddingTop)")
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/camera-uit.png')
        q.click('#spelCamInklap')
        check(q.evaluate("() => { const o = document.getElementById('spelOverlay'); return o.classList.contains('cam-ingeklapt') && getComputedStyle(document.getElementById('spelVideoAnder')).display === 'none' && getComputedStyle(document.getElementById('spelVideoEigen')).display === 'none' }"), 'C ▴ = ingeklapt: geen rondjes')
        check(hoog > 50 and q.evaluate("() => parseFloat(getComputedStyle(document.getElementById('spelInhoud')).paddingTop)") == 0, 'C het spel krijgt de ruimte terug (%s -> 0)' % hoog)
        check(q.evaluate("() => import('./beurtspel-hulp.js?v=1').then(h => h.webcamRuimte())") == 0 and q.evaluate("() => localStorage.getItem('fibro_cam_ingeklapt')") == '1', 'C webcamRuimte = 0, en onthouden')
        check(q.evaluate("() => " + knop + ".textContent") == '📹 ▾' and q.evaluate("() => " + knop + ".getAttribute('aria-expanded')") == 'false', 'C de knop wordt 📹 ▾')
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/camera-ingeklapt.png')
        q.click('#spelCamInklap')
        check(q.evaluate("() => !document.getElementById('spelOverlay').classList.contains('cam-ingeklapt') && getComputedStyle(document.getElementById('spelVideoAnder')).display !== 'none'") and q.evaluate("() => localStorage.getItem('fibro_cam_ingeklapt')") == '0', 'C 📹 ▾ = weer uitgeklapt')
        # ── D ──
        q.evaluate("() => dispatchEvent(new CustomEvent('fibro-spel-camera', { detail: { mag: false } }))")
        check(wacht(q, "() => !document.getElementById('spelOverlay').classList.contains('klein-video-modus')", 2000) and q.evaluate(CAM) is False, 'D weer druk: de rondjes weg en geen 📹 in ☰')
        # ── E ──
        q.evaluate("() => dispatchEvent(new CustomEvent('fibro-spel-camera', { detail: { mag: true } }))")
        q.evaluate("() => window.sluitSpel(true)"); q.wait_for_timeout(600)
        q.evaluate("([s, n, u]) => { window.speelMee(s, n, u) }", ['sprongbot', 'sessie2', MARCEL])
        wacht(q, "() => document.getElementById('spelOverlay').classList.contains('open') && document.querySelector('#spelMenuLijst button[data-menu=cam]')", 12000)
        q.wait_for_timeout(500)
        check(q.evaluate(CAM) is False, 'E opnieuw open: weer zonder camera')
        q.evaluate("() => window.sluitSpel(true)"); q.wait_for_timeout(600)
        # ── F ──
        q.evaluate("([s, n, u]) => { window.speelMee(s, n, u) }", ['dammen', 'sessie3', MARCEL])
        check(wacht(q, CAM, 12000), 'F dammen: 📹 in ☰ zoals altijd')
        q.evaluate("() => window.sluitSpel(true)")
except Exception as e:
    check(False, 'fout: %s' % e)
klaar(paginafouten=False)
