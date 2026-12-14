# proef367 (1 dec 2026, Marcel): Black Jack wordt Gilded Age Black Jack.
#  A. de intro: Marcels plaatje (assets/blackjack/intro.webp, 1376 x 768), geen extra titel; de muziek is dezelfde als
#     bij Gilded Age Poker (Gilded Spades)
#  B. de naam: in de titelbalk en in de Store "Gilded Age Black Jack"; het nieuwe icoon (het gouden bord)
#  C. de tafel van Gilded Age Poker (gilded-tafel.js): de versiering, bordeauxrode knoppen met goud, gouden pilletjes;
#     de achtergrond kiezen in 🎴 (Gilded Age, pokertafel, groen casino, hout), apart bewaard voor Black Jack
#  D. de dealer is een Salonspeler met portret en naam (tegen de computer)
#  E. geen paginafouten. Foto's: /tmp/proef367-intro.png, /tmp/proef367-tafel.png
# Op de oude versie mislukt bijna alles.
# python3 -I proef367.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000367'
NAMEN = ['Top Hat Thomas', 'Diamond Dorothy', 'Green Jacket Greg', 'Bowler Bartholomew', 'Mustache Michael', 'Flapper Fiona',
         'Tweed Ted', 'Feather Flora', 'Choker Charlie', 'Gibson Grace', 'Cavalier Cornelius', 'Cameo Clara']
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    if '/rpc/casino_' in u: return route.fulfill(status=400, json={'message': 'nee'})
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
        # ── A ── de intro
        q = lege_spelpagina(ctx, 'intro')
        q.evaluate(r"""async () => { window.TS = await import('./titelscherm.js?v=41')
            window.TM = await import('./titelmuziek.js?v=' + (await (await fetch('./titelscherm.js')).text()).match(/titelmuziek\.js\?v=(\w+)/)[1])
            TS.toonTitelscherm({ spelId: 'eenentwintigen', naam: 'Gilded Age Black Jack' }) }""")
        q.wait_for_timeout(2600)
        q.screenshot(path='/tmp/proef367-intro.png')
        maat = q.evaluate("() => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok([0, 0]); i.src = './assets/blackjack/intro.webp?v=1' })")
        check(maat == [1376, 768], 'A het intro-plaatje laadt (%s)' % maat)
        scene = q.evaluate("async () => { const S = await import('./titelscenes.js?v=' + (await (await fetch('./titelscherm.js')).text()).match(/titelscenes\\.js\\?v=(\\w+)/)[1]); return [!!S.SCENES.eenentwintigen.geenTitel, !!S.SCENES.kaart21] }")
        check(scene == [True, True], 'A geen extra titel over het plaatje; het oude titelscherm blijft te lenen als kaart21 (%s)' % scene)
        rand = q.evaluate("""() => { const c = document.querySelector('canvas'), x = c.getContext('2d'), d = x.getImageData(0, Math.round(c.height * 0.985), c.width, 1).data
            let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3 }""")
        check(rand > 30, 'A het plaatje vult het scherm (onderrand %d)' % rand)
        muziek = q.evaluate("() => [TM.speeltNu(), TM.DEUNTJES.eenentwintigen === TM.DEUNTJES.pokertexasholdem, String(TM.DEUNTJES.eenentwintigen.bestand)]")
        check(muziek[0] == 'eenentwintigen' and muziek[1] and 'gilded-spades' in muziek[2], 'A dezelfde muziek als Gilded Age Poker (%s)' % muziek)
        q.close()
        # ── B ── de Store
        pg = nieuwe_pagina(ctx, 'store')
        pg.goto(BASIS + 'store.html')
        peil(pg, "() => !!document.querySelector('#soorten .main-tab[data-soort=game]')")
        pg.click('#soorten .main-tab[data-soort=game]')
        peil(pg, "() => !!document.querySelector('#lijst .item[data-id=eenentwintigen]')")
        tekst = pg.inner_text('#lijst .item[data-id=eenentwintigen]') if pg.locator('#lijst .item[data-id=eenentwintigen]').count() else ''
        check('Gilded Age Black Jack' in tekst, 'B in de Store: Gilded Age Black Jack (%s)' % tekst[:40].replace('\n', ' '))
        icoon = pg.evaluate("() => (document.querySelector('#lijst .item[data-id=eenentwintigen] img') || {}).getAttribute?.('src')")
        check(icoon and 'eenentwintigen.webp?v=' in icoon,   # 14 dec 2026: het nummer kan ook een vingerafdruk zijn
              'B het nieuwe icoon (%s)' % icoon)
        # ── C, D ── de tafel
        pg.goto(BASIS + 'spel.html?spel=eenentwintigen&titel=1')
        peil(pg, "() => document.querySelectorAll('.niveau-btn[data-niveau]').length === 3")
        check('Gilded Age Black Jack' in pg.inner_text('#spelTitelBar'), 'B de titelbalk: Gilded Age Black Jack')
        pg.click('.niveau-btn[data-niveau=normaal]')
        if peil(pg, "() => !!document.querySelector('.cas-zonder')", 6000): pg.click('.cas-zonder')
        peil(pg, "() => document.querySelectorAll('.kt-hand .kt-kaart').length >= 2", 15000)
        pg.wait_for_timeout(1500)
        pg.screenshot(path='/tmp/proef367-tafel.png')
        t = pg.evaluate("""() => { const t = document.querySelector('.kt-tafel'); return { stijl: t.classList.contains('pk-stijl'), gilded: t.classList.contains('pk-gilded'),
            decor: !!t.querySelector(':scope > .pk-decor .pk-top'), pil: (() => { const p = document.querySelector('.gd-pil'); return p ? getComputedStyle(p).borderTopColor : '' })(),
            knop: (() => { const k = document.querySelector('.kt-knoppen .kt-knop'); return k ? getComputedStyle(k).borderTopColor : '' })() } }""")
        check(t['stijl'] and t['gilded'] and t['decor'], 'C de Gilded Age-tafel met versiering (%s)' % t)
        check(t['pil'] == 'rgb(201, 162, 74)', 'C gouden pilletjes (%s)' % t['pil'])
        check(t['knop'] in ('', 'rgb(201, 162, 74)', 'rgb(240, 205, 110)', 'rgb(255, 233, 163)'),   # 11 dec 2026: of de gouden Ik blijf-knop (Tijns #366)
              'C bordeauxrode knoppen met goud (%s)' % t['knop'])
        dealer = pg.evaluate("() => [document.querySelector('.kt-andernaam').innerText, getComputedStyle(document.querySelector('.kt-zetel-ander')).backgroundImage]")
        check(dealer[0] in NAMEN and 'assets/poker/spelers/' in dealer[1], 'D de dealer is een Salonspeler met portret (%s)' % dealer[0])
        maat = pg.evaluate("() => getComputedStyle(document.querySelector('.kt-zetel-ander')).backgroundSize")
        check(maat == 'cover', 'D het hele portret past in het rondje (%s)' % maat)
        pg.click('.kt-stijlknop')
        peil(pg, "() => document.querySelectorAll('.kt-ondergrondkeuze').length >= 3", 4000)
        keus = pg.evaluate("() => [...document.querySelectorAll('.kt-ondergrondkeuze')].map(b => b.dataset.ondergrond + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''))")
        check(keus == ['gilded*', 'pokertafel', 'casino', 'hout'], 'C de achtergrond kiezen in 🎴 (%s)' % keus)
        pg.click('.kt-ondergrondkeuze[data-ondergrond=casino]'); pg.wait_for_timeout(300)
        bewaard = pg.evaluate("() => [localStorage.getItem('fibro_kaartondergrond_blackjack'), localStorage.getItem('fibro_kaartondergrond_poker'), document.querySelector('.kt-tafel').classList.contains('pk-gilded')]")
        check(bewaard == ['casino', None, False], 'C apart bewaard voor Black Jack (%s)' % bewaard)
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
