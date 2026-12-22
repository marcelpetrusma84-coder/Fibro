# proef481 (22 dec 2026, Marcel: "dat daar ook precies de tiles in het vakje passen"): de blauwdruk-achtergrond van een kaal
# platformspel (platformblauwdruk.js).
#  A. in de bouwer: de lijnen van de blauwdruk liggen precies op de randen van de tegels, ook na zoomen
#  B. in het spel ook, en ook als je gelopen hebt (hij schuift even hard mee als het level)
#  C. onder ⚙️ Level heet "geen achtergrond" nu Blauwdruk
# Op de oude versie was de achtergrond effen (A mislukt).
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
# Hoe licht is het op de rand van een tegel, vergeleken met ernaast? Per kolom het midden (de mediaan) van een strook lucht.
# x0 = waar tegel 0 begint, P = de tegel in canvaspixels, y1-y2 = de strook; geeft per rand of de lichtste kolom daar ligt.
LIJNEN = """([sel, x0, P, y1, y2]) => { const c = document.querySelector(sel), g = c.getContext('2d'), b = c.width, d = g.getImageData(0, y1, b, y2 - y1).data, h = y2 - y1
  const licht = x => { const a = []; for (let y = 0; y < h; y++) { const i = (y * b + x) * 4; a.push(d[i] + d[i + 1] + d[i + 2]) } a.sort((p, q) => p - q); return a[a.length >> 1] }
  let goed = 0, n = 0
  for (let t = Math.ceil((3 - x0) / P); x0 + t * P < b - P / 2 && n < 12; t++) { const r = x0 + t * P; if (r < P / 2) continue
    let top = -1, plek = 0; for (let x = Math.round(r - P * 0.45); x <= Math.round(r + P * 0.45); x++) { const l = licht(x); if (l > top) { top = l; plek = x } }
    n++; if (Math.abs(plek - r) <= 2) goed++ }
  return [goed, n] }"""
ED = "document.getElementById('kpStudio').kpEditor"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 780, has_touch=True); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(nieuwe_pagina(ctx, 'studio'))
        q.click('[data-soort=klassiek]'); q.wait_for_timeout(300)
        q.click('#kpBouw'); wacht(q, "() => document.querySelector('.kp-vol .lved')", 4000); q.wait_for_timeout(700)
        # ── A ──
        def bouwer():
            r = q.evaluate("""() => { const c = document.querySelector('.kp-vol .lved-veld canvas'), d = c.width / c.getBoundingClientRect().width, a = %s.plekVan(4, 3), b = %s.plekVan(5, 4), P = (b.x - a.x) * d
              return [a.x * d - P * 4.5, P, Math.max(0, Math.round(a.y * d - P * 0.45)), Math.round(a.y * d + P * 0.45)] }""" % (ED, ED))
            return r, q.evaluate(LIJNEN, ['.kp-vol .lved-veld canvas'] + r)
        r, l = bouwer()
        check(l[1] >= 4 and l[0] == l[1], 'A bouwer: elke tegelrand ligt op een lijn (%s van %s, tegel %.1f)' % (l[0], l[1], r[1]))
        if FOTO: q.screenshot(path=FOTO + '/bd-bouwer.png')
        q.mouse.move(200, 400); q.keyboard.down('Control'); q.mouse.wheel(0, -300); q.keyboard.up('Control'); q.wait_for_timeout(400)
        r2, l = bouwer()
        check(l[1] >= 2 and l[0] == l[1] and abs(r2[1] - r[1]) > 1, 'A ook na zoomen (%s van %s, tegel %.1f)' % (l[0], l[1], r2[1]))
        q.click('.kp-vol .lved-tab[aria-label="Level"]')
        # ── C ──
        check('Blauwdruk' in q.inner_text('#kpVolAchtergrond'), 'C ⚙️ Level: Blauwdruk is de standaard')
        q.keyboard.press('Escape'); q.evaluate("() => document.querySelector('.kp-vol .lved-speel').click()")
        wacht(q, "() => document.querySelector('.proefvenster .sjp')?.sjpStand && " + W, 8000); q.wait_for_timeout(500)
        # ── B ──
        def spel():
            r = q.evaluate("() => document.querySelector('.proefvenster .sjp').sjpRooster()")
            y = round(r['y'] + r['P'] * 5.1)
            return r, q.evaluate(LIJNEN, ['.proefvenster canvas', r['x'], r['P'], y, y + round(r['P'] * 0.8)])
        r, l = spel(); check(l[1] >= 6 and l[0] >= l[1] - 1, 'B spel: de lijnen liggen op de tegelranden (%s van %s)' % tuple(l))
        q.keyboard.down('ArrowRight'); q.wait_for_timeout(1300); q.keyboard.up('ArrowRight'); q.wait_for_timeout(500)
        r3, l = spel(); check(r3['x'] < r['x'] - 10 and l[1] >= 6 and l[0] >= l[1] - 1, 'B na lopen nog steeds (%s van %s, %d opgeschoven)' % (l[0], l[1], r['x'] - r3['x']))
        if FOTO: q.screenshot(path=FOTO + '/bd-spel.png')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
klaar()
