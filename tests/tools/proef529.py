# proef529 (30 dec 2026, Marcel): de nieuwe voorkant van de Stekky Store (store.html, storegroepen.js). Op de oude versie mislukt alles.
#  A. bij Games staan HexGP, Citera en Edelmijn groot bovenaan, met een echt beeld uit het spel
#  B. daaronder de kopjes, met de casinospellen onderaan; elk spel staat er precies één keer
#  C. bij elk spel staat of je het alleen of samen speelt; 👥 Met een vriend laat alleen de spellen voor samen zien
#  D. een korte uitleg met "Lees meer"; downloaden werkt gewoon, en de lijst springt dan niet terug
#  F. gedownload? Dan ▶ Spelen: het spel opent in een venster, en als je stopt ben je terug op dezelfde plek in de Store
#  E. Widgets zijn niet veranderd; alles past op 360 breed; Engels
# python3 -I proef529.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
S = sessie('aaaaaaaa-0000-4000-8000-000000000529'); HEB = [{'item_id': 'sudoku'}]
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    if 'store_downloads' in u and route.request.method == 'GET': return route.fulfill(status=200, json=HEB)
    if 'store_downloads' in u and route.request.method == 'POST': HEB.append({'item_id': body['item_id']}); return route.fulfill(status=201, json=None)
    return None
IDS = "s => [...document.querySelectorAll(s)].map(e => e.dataset.id)"
def open_(b, breed, hoog, taal='nl'):
    ctx = context(b, breed, hoog); nep_supabase(ctx, supabase); inloggen(ctx, S)
    if taal == 'en': ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
    q = nieuwe_pagina(ctx, 'store'); q.goto(BASIS + 'store.html'); wacht(q, "() => document.querySelectorAll('#lijst .item').length > 5 && !!document.querySelector('.item[data-id=sudoku].heb')"); return ctx, q
try:
    with sync_playwright() as p:
        b = browser(p); ctx, q = open_(b, 360, 740)
        # ── A ──
        check(q.evaluate(IDS, '.uitgelicht > .item.groot') == ['hexgl', 'isocity', 'edelmijn'], 'A drie grote spellen bovenaan')
        check(wacht(q, "() => [...document.querySelectorAll('.item-plaat')].length === 3 && [...document.querySelectorAll('.item-plaat')].every(i => i.complete && i.naturalWidth === 960)"), 'A de beelden laden')
        r = q.locator('.item-plaat').first.bounding_box(); check(r['width'] > 300 and abs(r['width'] / r['height'] - 16 / 9) < 0.05, 'A over de hele breedte, 16:9 (%.0f x %.0f)' % (r['width'], r['height']))
        # ── B ──
        kop = q.evaluate("() => [...document.querySelectorAll('#lijst section h2')].map(e => e.textContent)"); check(kop == ['Geomon', 'Puzzels', 'Actie', 'Strategie', 'Kaarten', 'Casino'], 'B de kopjes: %s' % kop)
        g = lambda n: q.evaluate(IDS, 'section[data-groep=%s] .item' % n); check('sudoku' in g('puzzel') and 'patience' in g('kaart') and 'tanks' in g('strategie') and 'sprongbot' in g('actie'), 'B de spellen staan bij het goede kopje')
        check({'fruitautomaat', 'pokertexasholdem', 'videopoker', 'eenentwintigen'} <= set(g('casino')), 'B het casino staat apart, onderaan')
        alle = q.evaluate(IDS, '#lijst .item'); store = q.evaluate("async () => (await import('./store.js?v=138')).STORE_ITEMS.filter(i => i.soort === 'game' || i.ookBij === 'game').map(i => i.id)")
        check(sorted(alle) == sorted(store), 'B elk spel staat er precies één keer (%d van %d)' % (len(alle), len(store)))
        # ── C ──
        wie = lambda i: q.locator('.item[data-id=%s] .item-wie' % i).inner_text().replace('\n', ' ')
        check('Alleen' in wie('sudoku') and 'Samen' not in wie('sudoku') and 'Samen' in wie('hexgl') and 'Samen' in wie('pesten'), 'C alleen of samen (%s | %s)' % (wie('sudoku'), wie('hexgl')))
        q.click('.wie-keus [data-samen="1"]'); s = q.evaluate(IDS, '#lijst .item'); check('hexgl' in s and 'pesten' in s and 'sudoku' not in s and 'edelmijn' not in s and len(s) >= 8, 'C 👥 Met een vriend: %s' % s)
        check(q.get_attribute('.wie-keus [data-samen="1"]', 'aria-pressed') == 'true' and 'puzzel' not in q.evaluate("() => [...document.querySelectorAll('#lijst section')].map(e => e.dataset.groep)"), 'C een leeg kopje valt weg'); q.click('.wie-keus [data-samen="0"]')
        # ── D ──
        U = '.item[data-id=toepen] .item-uitleg'; h = q.locator(U).bounding_box()['height']; q.click('.item[data-id=toepen] .item-meer'); check(q.locator(U).bounding_box()['height'] > h + 10 and q.inner_text('.item[data-id=toepen] .item-meer') == 'Lees minder', 'D Lees meer: de hele uitleg')
        q.locator('.item[data-id=toepen] .knop').scroll_into_view_if_needed(); y = q.evaluate('() => scrollY'); q.click('.item[data-id=toepen] .knop')
        check(wacht(q, "() => document.querySelector('.item[data-id=toepen] .knop').textContent.includes('Gedownload')") and {'item_id': 'toepen'} in HEB, 'D downloaden werkt'); check(abs(q.evaluate('() => scrollY') - y) < 150 and y > 500, 'D de lijst springt niet terug (%d -> %d)' % (y, q.evaluate('() => scrollY')))
        # ── F ──
        check(q.locator('.item[data-id=pesten] .speel-knop').count() == 0 and q.inner_text('.item[data-id=toepen] .speel-knop') == '▶ Spelen', 'F ▶ Spelen staat er pas na het downloaden')
        for spel in ('sudoku', 'toepen'):   # een spel zonder en een spel met een titelscherm
            k = q.locator('.item[data-id=%s] .speel-knop' % spel); k.scroll_into_view_if_needed(); y = q.evaluate('() => scrollY'); k.click()
            if spel == 'toepen': wacht(q, "() => !!document.querySelector('.fibro-titelscherm')", 8000); q.wait_for_timeout(700); q.click('.fibro-titelscherm', position={'x': 180, 'y': 450})
            check(wacht(q, "() => (document.querySelector('iframe.fibro-spelvenster') || {}).src?.includes('spel=%s')" % spel, 10000), 'F %s opent in een venster' % spel)
            f = []
            for _ in range(100):   # op een drukke computer is het venster er iets later dan zijn adres
                f = [x for x in q.frames if 'spel.html' in x.url]
                if f: break
                q.wait_for_timeout(100)
            wacht(f[-1], "() => typeof (document.getElementById('sluitKnop') || {}).onclick === 'function'", 15000); f[-1].evaluate("() => document.getElementById('sluitKnop').click()")
            check(wacht(q, "() => !document.querySelector('iframe.fibro-spelvenster')", 8000) and 'store.html' in q.url and abs(q.evaluate('() => scrollY') - y) < 60, 'F %s dicht: terug op dezelfde plek in de Store' % spel)
        # ── E ──
        check(q.evaluate("() => document.documentElement.scrollWidth <= 360 && [...document.querySelectorAll('#lijst .item, #lijst .item *')].every(e => e.getBoundingClientRect().right <= 361)"), 'E alles past op 360 breed')
        q.click('#soorten .main-tab[data-soort=widget]'); check(q.locator('.item-plaat, .wie-keus, #lijst section').count() == 0 and q.locator('#lijst > .raster > .item').count() > 5, 'E Widgets: gewoon een lijst, zoals eerst'); ctx.close()
        ctx, q = open_(b, 1280, 800, 'en'); t = q.inner_text('#lijst'); check(all(x in t for x in ('All games', 'With a friend', 'Puzzles', 'Read more', 'Together')) and not any(x in t for x in ('Lees meer', 'Samen', 'Puzzels')), 'E Engels'); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
