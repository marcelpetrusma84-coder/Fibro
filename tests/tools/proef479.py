# proef479 (22 dec 2026, Marcel): 🎮 Besturing in Stekky Studio, bij het kale platformspel (platformknoppen.js,
# studio-platform-ui.js, sjabloon-platform-ui.js).
#  A. zonder keuze: vegen, geen knoppen op het scherm
#  B. een kruis kiezen: springen staat er meteen bij; acties aanzetten (hoogstens 4), elk uiterlijk maar één keer
#  C. op een telefoon ▶ Uitproberen: de knoppen staan onder het speelveld, lopen en tegelijk springen werkt, je duim schuift
#     van rechts naar links zonder los te laten, dash en slaan doen iets, en vegen op het veld doet niets meer
#  D. liggend passen de knoppen ook, over het speelveld
#  E. elke manier van lopen past op 360 breed (ook met 4 knoppen), niets overlapt; de joystick werkt
#  F. het blijft bewaard, en komt in het pakket
# Op de oude versie bestaat 🎮 Besturing niet (B mislukt).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
FOTO = os.environ.get('FOTO')
def supa(route, u, body):
    if '/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=True)
    if '/rest/v1/profiles' in u:
        p = {"id": UID, "username": "marcel", "is_moderator": True}
        return route.fulfill(status=200, json=p if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    return None
C = "document.getElementById('kpStudio').kpConcept()"
W = "document.querySelector('.proefvenster .sjp').sjpStand().w"

def open_studio(q):
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    q.evaluate("() => { document.getElementById('platformBlok').open = true }")
    wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
    return q
def speel(q):
    q.click('#kpBouw'); wacht(q, "() => document.querySelector('.kp-vol .lved')", 4000)
    q.click('.kp-vol .lved-speel')
    return wacht(q, "() => document.querySelector('.proefvenster .sjp')?.sjpStand && " + W, 8000)
def stop(q):
    q.click('.proefvenster-dicht'); q.wait_for_timeout(200); q.click('.kp-vol .lved-klaar'); q.wait_for_timeout(200)
# een vinger: soort = pointerdown / pointermove / pointerup, op het midden van een knop
VINGER = """([soort, id, knop, op]) => { const el = document.querySelector('.proefvenster .pk'), k = el.querySelector('[data-knop=' + knop + ']'), r = k.getBoundingClientRect()
  const x = r.left + r.width / 2 + (op ? op[0] : 0) * r.width / 2, y = r.top + r.height / 2 + (op ? op[1] : 0) * r.height / 2
  ;(soort === 'pointerdown' ? k : el).dispatchEvent(new PointerEvent(soort, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' })) }"""
def vinger(q, soort, id_, knop, op=None): q.evaluate(VINGER, [soort, id_, knop, op])
STAND = "() => { const s = " + W + ".speler; return { x: s.x, y: s.y, vx: s.vx, grond: s.opGrond } }"
PAST = """sel => { const d = document.querySelector(sel).getBoundingClientRect(), r = [...document.querySelectorAll(sel + ' .pk-knop')].map(k => k.getBoundingClientRect())
  const binnen = r.every(a => a.left >= d.left - 1 && a.right <= d.right + 1 && a.top >= d.top - 1 && a.bottom <= d.bottom + 1)
  const midden = r.map(a => [a.left + a.width / 2, a.top + a.height / 2, Math.min(a.width, a.height) / 2])
  const los = midden.every((a, i) => midden.every((b, j) => i >= j || Math.hypot(a[0] - b[0], a[1] - b[1]) > (a[2] + b[2]) * 0.9))
  return binnen && los }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 360, 740, has_touch=True); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(nieuwe_pagina(ctx, 'studio'))
        # ── A ──
        check(q.evaluate("() => document.querySelector('[data-lopen=schuif]')?.getAttribute('aria-pressed') === 'true' && !document.querySelector('#kpToestel')"), 'A standaard: vegen, geen knoppen')
        speel(q)
        check(q.evaluate("() => !document.querySelector('.proefvenster .pk')"), 'A in het spel ook geen knoppen')
        stop(q)
        # ── B ──
        q.click('[data-lopen=kruis]')
        check(q.evaluate("() => { const x = " + C + ".besturing; return x.lopen === 'kruis' && x.knoppen.length === 1 && x.knoppen[0].actie === 'spring' && !!document.querySelector('#kpToestel .pk') }"), 'B kruis: springen staat er meteen bij, met een voorbeeld')
        q.click('[data-actie=spring] [data-beeld=a]')
        for a in ('dash', 'slaan', 'schiet'): q.click('[data-actie=%s] input' % a)
        check(q.evaluate("() => " + C + ".besturing.knoppen.length === 4 && document.querySelector('[data-actie=ren] input').disabled"), 'B hoogstens 4 knoppen')
        check(q.is_disabled('[data-actie=dash] [data-beeld=a]'), 'B de A is al van springen')
        check('dash, slaan, schieten' in q.input_value('#kpRegels'), 'B de spelregels noemen de knoppen')
        if FOTO: q.locator('#kpBesturing').screenshot(path=FOTO + '/bes-studio.png')
        # ── C ──
        check(speel(q), 'C ▶ Uitproberen')
        q.wait_for_timeout(500)
        check(q.evaluate("() => document.querySelector('.proefvenster canvas').getBoundingClientRect().bottom <= document.querySelector('.proefvenster .pk-knop').getBoundingClientRect().top + 1"), 'C rechtop: het speelveld stopt boven de knoppen')
        check(q.evaluate(PAST, '.proefvenster'), 'C de knoppen passen en overlappen niet')
        if FOTO: q.screenshot(path=FOTO + '/bes-spel.png')
        s0 = q.evaluate(STAND); vinger(q, 'pointerdown', 11, 'rechts'); q.wait_for_timeout(300)
        s1 = q.evaluate(STAND); check(s1['x'] > s0['x'] + 0.5, 'C rechts = lopen (%.1f → %.1f)' % (s0['x'], s1['x']))
        vinger(q, 'pointerdown', 12, 'spring'); q.wait_for_timeout(120)
        s2 = q.evaluate(STAND); check(not s2['grond'] and s2['vx'] > 1, 'C tegelijk springen')
        vinger(q, 'pointerup', 12, 'spring'); vinger(q, 'pointermove', 11, 'links'); q.wait_for_timeout(450)
        check(q.evaluate(STAND)['vx'] < 0, 'C je duim schuift van rechts naar links zonder los te laten')
        vinger(q, 'pointerup', 11, 'links'); wacht(q, "() => " + W + ".speler.vx === 0 && " + W + ".speler.opGrond", 3000)
        check(q.evaluate(STAND)['vx'] == 0, 'C losgelaten = stil')
        for knop, wat in (('dash', 'dashWacht'), ('slaan', 'slagWacht'), ('schiet', 'schietWacht')):
            vinger(q, 'pointerdown', 13, knop); vinger(q, 'pointerup', 13, knop)   # heel kort: telt toch
            check(wacht(q, "() => " + W + ".speler." + wat + " > 0", 1500), 'C ' + knop + ' doet iets, ook bij een korte tik')
        q.wait_for_timeout(900); s3 = q.evaluate(STAND)
        q.mouse.move(180, 300); q.mouse.down(); q.mouse.move(280, 300, steps=5); q.wait_for_timeout(250); s4 = q.evaluate(STAND); q.mouse.up()
        check(abs(s4['x'] - s3['x']) < 0.05, 'C vegen op het veld doet nu niets')
        # ── D ──
        q.set_viewport_size({'width': 740, 'height': 360}); q.wait_for_timeout(400)
        check(q.evaluate(PAST, '.proefvenster') and q.evaluate("() => { const c = document.querySelector('.proefvenster canvas').getBoundingClientRect(), d = document.querySelector('.proefvenster .sjp').getBoundingClientRect(); return Math.abs(c.bottom - d.bottom) < 2 }"), 'D liggend: het hele scherm, de knoppen eroverheen')
        check(q.evaluate("""() => { const h = document.querySelector('.proefvenster .sjp-hulp').getBoundingClientRect(); return [...document.querySelectorAll('.proefvenster .pk-knop')].every(k => { const r = k.getBoundingClientRect(); return r.right < h.left || r.left > h.right || r.top > h.bottom || r.bottom < h.top }) }"""), 'D ❓ zit niet onder de knoppen')
        if FOTO: q.screenshot(path=FOTO + '/bes-liggend.png')
        q.set_viewport_size({'width': 360, 'height': 740}); q.wait_for_timeout(300)
        stop(q)
        # ── E ──
        for l in ('rond', 'balk', 'wijd', 'ladder', 'stok'):
            q.click('[data-lopen=%s]' % l); q.wait_for_timeout(80)
            check(q.evaluate(PAST, '#kpToestel'), 'E %s past met 4 knoppen op 360 breed' % l)
            if FOTO: q.locator('#kpToestel').screenshot(path=FOTO + '/bes-%s.png' % l)
        speel(q); q.wait_for_timeout(300)
        s0 = q.evaluate(STAND); vinger(q, 'pointerdown', 21, 'stok', [0.8, 0]); q.wait_for_timeout(350); s1 = q.evaluate(STAND)
        check(s1['x'] > s0['x'] + 0.5 and 'translate' in q.evaluate("() => document.querySelector('.proefvenster .pk-dop').style.transform"), 'E de joystick loopt en het dopje beweegt mee')
        vinger(q, 'pointerup', 21, 'stok'); stop(q)
        # ── F ──
        q.evaluate("() => document.getElementById('kpStudio').kpBewaard()"); q.wait_for_timeout(300)
        open_studio(q)
        check(q.evaluate("() => { const x = " + C + ".besturing; return x.lopen === 'stok' && x.knoppen.length === 4 }"), 'F na opnieuw laden nog bewaard')
        r = q.evaluate("async () => { const P = await import('./platformpakket.js?v=1'), k = P.maakPakket(" + C + ", {}); return [k.besturing.lopen, k.besturing.knoppen.length, P.valideerPakket(k).filter(x => /besturing|knop/i.test(x)).length] }")
        check(r == ['stok', 4, 0], 'F de besturing zit in het pakket (%s)' % r)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
klaar()
