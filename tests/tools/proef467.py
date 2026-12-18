# proef467 (18 dec 2026, Marcel): de blauwdruk-plekhouders van het kale platformspel in Stekky Studio
# (platformplekhouder.js, assets/platform-plekhouder/atlas.webp).
#  A. de kaartjes van de vakjes tonen Marcels blauwdruk-plaatjes (geen gestippeld paars vak meer)
#  B. 🧱 Bouwen: de tegels in het level zijn de blauwdruk-plaatjes
#  C. ▶ Uitproberen: de speler is de blauwdruk-robot (niet het turquoise blokje) en loopt als je naar rechts gaat
# Op de oude versie mislukt A (daar is het een gestippeld paars vak).
# python3 -I proef467.py <map> [map voor schermafdrukken]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
def supa(route, u, body):
    if '/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=True)
    if '/rest/v1/profiles' in u:
        p = {"id": UID, "username": "marcel", "is_moderator": True}
        return route.fulfill(status=200, json=p if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    return None
ED = "document.getElementById('kpStudio').kpEditor"
# telt de pixels van een kleur (met wat speling) op een canvas
TEL = "(cv, [r, g, b], t = 14) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.abs(d[i] - r) < t && Math.abs(d[i + 1] - g) < t && Math.abs(d[i + 2] - b) < t) n++; return n }"
# het midden van een kaartje: blauwig (blauwdruk) of paars (het oude gestippelde vak)?
KAART = "(id) => { const cv = document.querySelector('.kp-vak[data-vakje=\"' + id + '\"] canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let blauw = 0, paars = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 120) continue; if (d[i + 2] > d[i] + 20 && d[i + 1] > d[i] + 5) blauw++; else if (d[i] > d[i + 1] + 30 && d[i + 2] > d[i + 1] + 30) paars++ } return [blauw, paars] }"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = nieuwe_pagina(ctx, 'studio')
        q.goto(BASIS + 'studio.html')
        wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
        q.evaluate("() => { const d = document.getElementById('platformBlok'); d.open = true; d.scrollIntoView() }")
        wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
        # ── A ──
        for id in ['speler', 'muur', 'deur', 'ladder', 'checkpoint']:
            check(wacht(q, "() => { const [b, p] = (" + KAART + ")('" + id + "'); return b > 150 && p < b / 4 }", 6000), 'A het kaartje %s is een blauwdruk-plaatje (%s)' % (id, q.evaluate("() => (" + KAART + ")('" + id + "')")))
        if len(sys.argv) > 2: q.locator('#kpVakjes').screenshot(path=sys.argv[2] + '/plekhouder-kaartjes.png')
        # ── B ──
        q.click('#kpBouw')
        wacht(q, "() => !!document.querySelector('.kp-vol .lved-veld canvas')", 5000)
        q.wait_for_timeout(500)
        cv = "document.querySelector('.kp-vol .lved-veld canvas')"
        check(q.evaluate("() => (" + TEL + ")(" + cv + ", [0x6a, 0x2b, 0xab], 6)") < 50, 'B de muur is niet meer het paarse blok (%s paarse pixels)' % q.evaluate("() => (" + TEL + ")(" + cv + ", [0x6a, 0x2b, 0xab], 6)"))
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/plekhouder-bouwer.png')
        # ── C ──
        q.click('.kp-vol .lved-speel')
        check(wacht(q, "() => { const d = document.querySelector('.proefvenster .sjp'); return d && d.sjpStand && d.sjpStand() }", 8000), 'C ▶ Uitproberen opent het spel')
        sjp = "document.querySelector('.proefvenster .sjp')"
        q.wait_for_timeout(700)
        q.keyboard.press('Space'); q.wait_for_timeout(400)
        q.keyboard.down('ArrowRight'); q.wait_for_timeout(450)
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/plekhouder-lopen.png')
        loopt = q.evaluate("() => { const s = " + sjp + ".sjpStand().w.speler; return s.vx > 0.5 }")
        q.keyboard.up('ArrowRight')
        check(loopt, 'C de speler loopt naar rechts')
        check(q.evaluate("() => (" + TEL + ")(" + sjp + ".querySelector('canvas'), [0x5e, 0xea, 0xd4], 10)") < 20, 'C de speler is de blauwdruk-robot, niet het turquoise blokje')
        q.keyboard.press('ArrowUp'); q.wait_for_timeout(250)
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/plekhouder-springen.png')
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
