# proef366 (1 dec 2026, Marcel): Poker heet nu "Gilded Age Poker" en heeft een nieuw icoon (het gouden bord uit de intro).
#  A. de Store (Games): de naam Gilded Age Poker, niet meer "Poker Texas Hold'em"; het icoon is het nieuwe plaatje
#  B. de titelbalk van het spel: Gilded Age Poker
#  C. geen paginafouten
# Op de oude versie mislukken A en B.
# python3 -I proef366.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000366'
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
def peil(pg, js, ms=12000):
    for _ in range(ms // 150):
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(150)
    return False
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b)
        nep_supabase(ctx, supabase)
        inloggen(ctx, sessie(UID), extra={'fibro_opslagtip_later': str(10 ** 13), 'fibro_eigennaam_gevraagd_' + UID: '1'})
        pg = nieuwe_pagina(ctx, 'store')
        pg.goto(BASIS + 'store.html')
        peil(pg, "() => !!document.querySelector('#soorten .main-tab[data-soort=game]')")
        pg.click('#soorten .main-tab[data-soort=game]')
        check(peil(pg, "() => !!document.querySelector('#lijst .item[data-id=pokertexasholdem]')"), 'A Poker staat in de Store')
        tekst = pg.inner_text('#lijst .item[data-id=pokertexasholdem]') if pg.locator('#lijst .item[data-id=pokertexasholdem]').count() else ''
        check('Gilded Age Poker' in tekst and "Poker Texas Hold'em" not in tekst, 'A de naam is Gilded Age Poker (%s)' % tekst[:60].replace('\n', ' '))
        icoon = pg.evaluate("""async () => { const i = document.querySelector('#lijst .item[data-id=pokertexasholdem] img'); if (!i) return null
            await new Promise(ok => i.complete ? ok() : (i.onload = ok, i.onerror = ok))
            const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 32, 32)
            const d = x.getImageData(4, 12, 24, 8).data; let r = 0, g = 0, bl = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; bl += d[k + 2] }
            return [i.getAttribute('src'), Math.round(r / (d.length / 4)), Math.round(g / (d.length / 4)), Math.round(bl / (d.length / 4))] }""")
        # het nieuwe icoon: donkergroen bord met goud (de oude dobbelsteen was wit)
        check(icoon and 'spelicoon/pokertexasholdem.webp' in icoon[0] and icoon[1] < 170 and icoon[3] < 150, 'A het nieuwe icoon (%s)' % icoon)
        pg.goto(BASIS + 'spel.html?spel=pokertexasholdem&titel=1')
        check(peil(pg, "() => (document.getElementById('spelTitelBar') || {}).innerText?.includes('Gilded Age Poker')"), 'B de titelbalk: Gilded Age Poker')
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
