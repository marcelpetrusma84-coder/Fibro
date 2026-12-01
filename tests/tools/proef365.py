# proef365 (1 dec 2026, Marcel): Poker - de Gilded Age-tafel en de Salonspelers.
#  A. tegen de computer (4 computers): de tegenspelers zijn Salonspelers (salonspelers.js) met een portret in het rondje
#     en hun naam eronder; vier verschillende; de portretten laden echt
#  B. de tafel: groen vilt, gouden lijsten en hoeken, de rode driehoek boven (getekend, .pk-decor); bordeauxrode knoppen
#     met een gouden rand; gouden labels
#  C. op een telefoon (390 x 844) en een computer (1280 x 800) past alles: de vier rondjes in beeld, niets buiten het
#     scherm; foto's in /tmp/proef365-telefoon.png en /tmp/proef365-computer.png
#  D. geen paginafouten
# Op de oude versie mislukken A en B.
# python3 -I proef365.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000365'
NAMEN = ['Top Hat Thomas', 'Diamond Dorothy', 'Green Jacket Greg', 'Bowler Bartholomew', 'Mustache Michael', 'Flapper Fiona',
         'Tweed Ted', 'Feather Flora', 'Choker Charlie', 'Gibson Grace', 'Cavalier Cornelius', 'Cameo Clara']
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    if '/rpc/casino_' in u: return route.fulfill(status=400, json={'message': 'nee'})   # zonder tokens verder
def peil(pg, js, ms=12000):
    for _ in range(ms // 150):
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(150)
    return False
def tafel(b, breed, hoog, foto):
    ctx = context(b, breed, hoog)
    nep_supabase(ctx, supabase)
    inloggen(ctx, sessie(UID), extra={'fibro_kaartstijl': 'salon'})
    pg = nieuwe_pagina(ctx, 'poker %d' % breed)
    pg.goto(BASIS + 'spel.html?spel=pokertexasholdem&titel=1')
    peil(pg, "() => document.querySelectorAll('.niveau-btn[data-niveau]').length === 3")
    pg.click('.niveau-btn[data-niveau=normaal]')
    peil(pg, "() => (document.querySelector('.kt-keuze') || {}).innerText?.includes('Tegen hoeveel computers')")
    pg.click('.kt-keuze button[aria-label="4"]')
    if peil(pg, "() => !!document.querySelector('.cas-zonder')", 5000): pg.click('.cas-zonder')
    peil(pg, "() => document.querySelectorAll('.kt-hand .kt-kaart').length === 2 && document.querySelectorAll('.kt-tz').length === 4", 15000)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=foto)
    return ctx, pg
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx, pg = tafel(b, 390, 844, '/tmp/proef365-telefoon.png')
        tz = pg.evaluate("() => [...document.querySelectorAll('.kt-tz')].map(z => [z.querySelector('.kt-tz-naam').innerText.replace(/^Ⓓ\\s*/, ''), getComputedStyle(z.querySelector('.kt-zetel')).backgroundImage, z.querySelector('.kt-zetel span').innerText])")
        check(len(tz) == 4 and all(n in NAMEN for n, _, _ in tz) and len({n for n, _, _ in tz}) == 4, 'A vier verschillende Salonspelers (%s)' % [t[0] for t in tz])
        check(all('assets/poker/spelers/' in bg and not tekst for _, bg, tekst in tz), 'A met een portret in het rondje, zonder 🤖 (%s)' % [t[1][-40:] for t in tz])
        geladen = pg.evaluate("""async () => Promise.all([...document.querySelectorAll('.kt-tz .kt-zetel')].map(e => new Promise(ok => {
            const u = getComputedStyle(e).backgroundImage.match(/url\\("?([^")]+)"?\\)/)[1], i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = u })))""")
        check(all(w == 128 for w in geladen), 'A de portretten laden (%s)' % geladen)
        naamOnder = pg.evaluate("() => { const z = document.querySelector('.kt-tz'), r1 = z.querySelector('.kt-zetel').getBoundingClientRect(), r2 = z.querySelector('.kt-tz-naam').getBoundingClientRect(); return r2.top >= r1.bottom - 1 }")
        check(naamOnder, 'A de naam staat onder het rondje')
        check(pg.locator('.kt-tafel.pk-gilded .pk-decor .pk-top').count() == 1 and pg.locator('.pk-decor .pk-hoek').count() == 4 and pg.locator('.pk-decor .pk-zij').count() == 2, 'B lijsten, vier hoeken, de driehoek boven en de ruiten opzij')
        knop = pg.evaluate("() => { const s = getComputedStyle(document.querySelector('.kt-knoppen button[data-naam=fold]') || document.querySelector('.kt-knoppen button')); return [s.borderTopColor, s.backgroundImage.slice(0, 40)] }")
        check(knop[0] == 'rgb(201, 162, 74)' and 'linear-gradient' in knop[1], 'B bordeauxrode knoppen met een gouden rand (%s)' % knop)
        pil = pg.evaluate("() => getComputedStyle(document.querySelector('.pk-pil')).borderTopColor")
        check(pil == 'rgb(201, 162, 74)', 'B gouden labels (%s)' % pil)
        buiten = pg.evaluate("() => [...document.querySelectorAll('.kt-tz, .pk-kaart, .kt-knoppen button')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 }).length")
        check(buiten == 0, 'C telefoon: niets buiten het scherm (%d)' % buiten)
        ctx.close()
        ctx, pg = tafel(b, 1280, 800, '/tmp/proef365-computer.png')
        check(pg.locator('.kt-tz').count() == 4 and pg.locator('.pk-decor').count() == 1, 'C computer: vier tegenspelers en de versiering')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
