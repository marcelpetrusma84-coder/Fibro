# proef454 (16 dec 2026, Marcel): "bij Stijl > Widgets de widgets indelen in social/widgets/games, zodat je niet door een
# lange lijst hoeft te scrollen". Echte profiel.html, tabblad Widgets, met Casino, Geomon, Weer en Radio gedownload.
#  A. bovenaan drie knoppen Sociaal, Widgets, Games; Sociaal staat aan: je ziet Gastenboek en Mood, geen spellen en geen Radio
#  B. Games (echte tik): je ziet Chess, Casino en Geomon; geen Gastenboek; de lijst is veel korter dan alles samen
#  C. Widgets (echte tik): Radio, Weer en Countdown; geen spellen, geen Gastenboek
#  D. opnieuw laden: Widgets staat nog aan (bewaard); een schakelaar werkt nog (echte tik)
#  E. 360 px breed: de knoppen passen naast elkaar, niets schuift zijwaarts; Engels: Social / Widgets / Games
# Op de oude versie mislukt A (er zijn geen knoppen).
# python3 -I proef454.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000454'
def supabase(route, u, body):
    m = route.request.method
    if '/rest/v1/store_downloads' in u and m == 'GET':
        return route.fulfill(status=200, json=[{'item_id': i} for i in ('casino', 'geomon', 'knmiweer', 'radio')])
    if '/rest/v1/profiles' in u and m == 'GET':
        rij = {'id': UID, 'username': 'Marcel', 'is_moderator': False, 'geboortedatum': '1984-01-01'}
        return route.fulfill(status=200, json=rij if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [rij])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    if m in ('POST', 'PATCH'): return route.fulfill(status=201, body='')
def peil(pg, js, ms=12000):
    for _ in range(ms // 150):
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(150)
    return False
# de namen van de widgets die je nu echt ziet
ZICHTBAAR = "() => [...document.querySelectorAll('#panel-widgets .widget-item')].filter(r => r.offsetParent).map(r => r.querySelector('.widget-name').textContent.trim())"
AAN = "() => [...document.querySelectorAll('#panel-widgets [data-groepknop]')].filter(k => k.getAttribute('aria-selected') === 'true').map(k => k.dataset.groepknop)"
EXTRA = {'fibro_opslagtip_later': str(10 ** 13), 'fibro_eigennaam_gevraagd_' + UID: '1', 'fibro_store_' + UID: ['casino', 'geomon', 'knmiweer', 'radio']}
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, breed=360)
        nep_supabase(ctx, supabase)
        ctx.route_web_socket('**/realtime/v1/websocket**', lambda w: None)
        inloggen(ctx, sessie(UID), extra=EXTRA)
        pg = nieuwe_pagina(ctx, 'profiel')
        pg.on('dialog', lambda d: d.accept())
        pg.goto(BASIS + 'profiel.html')
        peil(pg, "() => !!document.getElementById('widgetRij-casino')")
        pg.click('#tab-widgets'); pg.wait_for_timeout(500)
        # A
        knoppen = pg.evaluate("() => [...document.querySelectorAll('#panel-widgets [data-groepknop]')].map(k => k.textContent.trim())")
        check(len(knoppen) == 3 and 'Sociaal' in knoppen[0] and 'Widgets' in knoppen[1] and 'Games' in knoppen[2], 'A drie knoppen: Sociaal, Widgets, Games (%s)' % knoppen)
        check(pg.evaluate(AAN) == ['sociaal'], 'A Sociaal staat aan (%s)' % pg.evaluate(AAN))
        z = pg.evaluate(ZICHTBAAR); alles = pg.evaluate("() => document.querySelectorAll('#panel-widgets .widget-item').length")
        check('Gastenboek' in z and 'Mood' in z and 'Foto grid' in z, 'A Sociaal: Gastenboek, Mood, Foto grid (%s)' % z)
        check('Chess' not in z and 'Radio' not in z and 'Casino' not in z, 'A Sociaal: geen spellen, geen Radio')
        # B
        try: pg.click('[data-groepknop="games"]', timeout=3000)
        except Exception as e: print('   Games:', str(e)[:80])
        pg.wait_for_timeout(300)
        z = pg.evaluate(ZICHTBAAR)
        check('Chess' in z and 'Casino' in z and 'Geomon' in z, 'B Games: Chess, Casino en Geomon (%s)' % z)
        check('Gastenboek' not in z and 'Radio' not in z, 'B Games: geen Gastenboek, geen Radio')
        check(0 < len(z) < alles * 0.6, 'B de lijst is veel korter (%d van %d)' % (len(z), alles))
        # C
        try: pg.click('[data-groepknop="widgets"]', timeout=3000)
        except Exception as e: print('   Widgets:', str(e)[:80])
        pg.wait_for_timeout(300)
        z = pg.evaluate(ZICHTBAAR)
        check('Radio' in z and 'Weer' in z and 'Countdown' in z, 'C Widgets: Radio, Weer, Countdown (%s)' % z)
        check('Chess' not in z and 'Gastenboek' not in z and 'Casino' not in z, 'C Widgets: geen spellen, geen Gastenboek')
        # D
        pg.reload(); peil(pg, "() => !!document.getElementById('widgetRij-casino')")
        pg.click('#tab-widgets'); pg.wait_for_timeout(500)
        check(pg.evaluate(AAN) == ['widgets'], 'D na opnieuw laden staat Widgets nog aan (%s)' % pg.evaluate(AAN))
        voor = pg.evaluate("() => document.getElementById('widget-countdown').className")
        try: pg.click('#widget-countdown', timeout=3000)
        except Exception as e: print('   schakelaar:', str(e)[:80])
        pg.wait_for_timeout(200)
        na = pg.evaluate("() => document.getElementById('widget-countdown').className")
        check('off' in voor and 'on' in na, 'D de schakelaar van Countdown werkt (%s -> %s)' % (voor, na))
        # E
        rect = pg.evaluate("() => [...document.querySelectorAll('#panel-widgets [data-groepknop]')].map(k => { const r = k.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.height)] })")
        naast = len(rect) == 3 and len({r[2] for r in rect}) == 1 and rect[2][1] <= 360 and all(r[3] >= 40 for r in rect)
        check(naast, 'E op 360 px: drie grote knoppen naast elkaar (%s)' % rect)
        check(pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, 'E niets schuift zijwaarts')
        ctx.close()
        ctx = context(b, breed=360)
        nep_supabase(ctx, supabase); ctx.route_web_socket('**/realtime/v1/websocket**', lambda w: None)
        inloggen(ctx, sessie(UID), taal='en', extra=EXTRA)
        pg = nieuwe_pagina(ctx, 'profiel-en')
        pg.goto(BASIS + 'profiel.html'); peil(pg, "() => !!document.getElementById('widgetRij-casino')")
        pg.click('#tab-widgets'); pg.wait_for_timeout(500)
        en = pg.evaluate("() => [...document.querySelectorAll('#panel-widgets [data-groepknop]')].map(k => k.textContent.trim())")
        check(len(en) == 3 and 'Social' in en[0] and 'Widgets' in en[1] and 'Games' in en[2], 'E Engels: Social, Widgets, Games (%s)' % en)
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
