# proef431 (12 dec 2026, Marcel): "ik wil ook een overzicht van de rest van de week van de weer widget" (gekozen: alleen
# het KNMI, dus vandaag, morgen en overmorgen). weerwidget.js v3, edge function weer-ophalen (dagen per station).
#  A. op de widget de knop 📅; een tik laat "Komende dagen · De Bilt" zien met Vandaag, Morgen en Overmorgen: plaatje,
#     hoogste en laagste temperatuur, regen of Droog, wind in Bft; Terug gaat naar het weer van nu
#  B. een dag van gisteren (een oude verwachting) staat er niet tussen; het past in de widget (niets valt eronder weg)
#  C. een station zonder verwachting: geen knop 📅
#  D. in het Engels: "Coming days", "Today", "Tomorrow", "Forecast: KNMI"
# Op de oude versie mislukt A tot en met D (er was geen knop 📅).
# python3 -I proef431.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000431'
D = lambda n: (date.today() + timedelta(days=n)).isoformat()
dag = lambda n, mn, mx, regen, soort, wind=5, sneeuw=0: {'datum': D(n), 'min': mn, 'max': mx, 'regen': regen, 'sneeuw': sneeuw, 'wind': wind, 'stoot': 9, 'wolken': 80, 'mist': 0, 'soort': soort}
STATIONS = [
    {'id': '0-20000-0-06260', 'naam': 'De Bilt', 'lat': 52.1, 'lon': 5.18, 'tijd': '2026-12-12T09:50:00Z', 't': 6.2, 'wind': 4.4, 'richting': 225, 'regen': 0, 'vocht': 85, 'ww': None, 'wolken': 6,
     'dagen': [dag(-1, -5, -1, 0, 'Zonnig'), dag(0, 2.2, 7.0, 0.0, 'Bewolkt'), dag(1, 4.6, 9.5, 4.8, 'Regen', 11), dag(2, -1.4, 1.2, 0.4, 'Sneeuw', 4, 2.5)]},
    {'id': '0-20000-0-06240', 'naam': 'Schiphol', 'lat': 52.32, 'lon': 4.79, 'tijd': '2026-12-12T09:50:00Z', 't': 7.6, 'wind': 6.6, 'richting': 250, 'regen': 0, 'vocht': 81, 'ww': None, 'wolken': 8},
]
def supabase(route, u, body):
    if '/functions/v1/weer-ophalen' in u:
        return route.fulfill(status=200, json={'ok': True, 'tijd': int(time.time() * 1000), 'stations': STATIONS, 'bron': 'KNMI'})
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=s['user'])
s = sessie(UID)
T_EN = "() => { window.T = (s, v) => String((window.FIBRO_EN || {})[s] || s).replace(/\\{(\\w+)\\}/g, (m, k) => v && k in v ? v[k] : m) }"
def widget(pg):
    pg.evaluate("() => { document.body.innerHTML = '<div id=blok style=\"width:362px;height:180px;border-radius:18px\"><div id=v style=\"width:100%;height:100%\"></div></div>' }")
    pg.evaluate("""async () => { if (!window.T) await import('./taal.js').catch(() => {}); const m = await import('./widgets.js?v=' + Date.now()); const { supabase } = await import('./supabase.js?v=95')
      await m.tekenLijstWidget('knmiweer', document.getElementById('v'), { supabase, uid: '""" + UID + """' }) }""")
tekst = lambda pg: pg.evaluate("document.getElementById('v').innerText")
UTRECHT = {'latitude': 52.09, 'longitude': 5.12}
try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A + B ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation']); nep_supabase(ctx, supabase); inloggen(ctx, s)
        pg = lege_spelpagina(ctx, 'dagen'); widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Weer bij mij')"), 'A eerst: 📍 Weer bij mij')
        pg.click('text=📍 Weer bij mij')
        check(wacht(pg, "!!document.querySelector('[data-knop=dagen]')"), 'A De Bilt: de knop 📅 staat er')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Komende dagen')"), 'A Komende dagen')
        t = tekst(pg)
        check('Komende dagen · De Bilt' in t, 'A met de plaats (%s)' % t.replace('\n', ' | '))
        vakken = pg.evaluate("[...document.querySelectorAll('.weer-dag')].map(v => [v.dataset.datum, v.innerText.replace(/\\n/g, ' ')])")
        check(len(vakken) == 3 and [v[0] for v in vakken] == [D(0), D(1), D(2)], 'B drie dagen, gisteren niet (%s)' % vakken)
        if len(vakken) == 3:
            check(vakken[0][1].startswith('Vandaag') and '☁️' in vakken[0][1] and '7° 2°' in vakken[0][1] and 'Droog' in vakken[0][1], 'A Vandaag: ☁️ 7° 2° Droog (%s)' % vakken[0][1])
            check(vakken[1][1].startswith('Morgen') and '🌧️' in vakken[1][1] and '10° 5°' in vakken[1][1] and '4,8 mm' in vakken[1][1] and '6 Bft' in vakken[1][1], 'A Morgen: 🌧️ 10° 5° 💧 4,8 mm 6 Bft (%s)' % vakken[1][1])
            check(vakken[2][1].startswith('Overmorgen') and '❄️' in vakken[2][1] and '2,5 mm sneeuw' in vakken[2][1] and '-1°' in vakken[2][1], 'A Overmorgen: ❄️ 2,5 mm sneeuw, -1° (%s)' % vakken[2][1])
        check('Verwachting: KNMI' in t, 'A onderaan de bron')
        past = pg.evaluate("(() => { const w = document.querySelector('.weer'); const r = w.getBoundingClientRect(); return [...w.querySelectorAll('*')].every(e => { const q = e.getBoundingClientRect(); return q.height === 0 || (q.bottom <= r.bottom + 1 && q.right <= r.right + 1) }) })()")
        check(past, 'B alles past in de widget van 362 x 180')
        pg.screenshot(path='/tmp/weer-dagen.png', clip={'x': 0, 'y': 0, 'width': 370, 'height': 190})
        pg.click('.weer-knopje:has-text("Terug")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Bron: KNMI')") and 'Komende dagen' not in tekst(pg), 'A Terug: het weer van nu')
        # ── C ──
        pg.click('text=Andere plaats'); pg.click('.weer-lijst button:has-text("Schiphol")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Schiphol')") and pg.locator('[data-knop=dagen]').count() == 0, 'C Schiphol zonder verwachting: geen knop 📅')
        pg.close(); ctx.close()
        # ── D ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation'], locale='en-GB'); nep_supabase(ctx, supabase); inloggen(ctx, s, 'en')
        pg = lege_spelpagina(ctx, 'en', 'en'); pg.evaluate(T_EN); widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Weather near me')"), 'D "Weather near me"')
        pg.click('text=📍 Weather near me')
        check(wacht(pg, "!!document.querySelector('[data-knop=dagen]')"), 'D de knop 📅')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Coming days')"), 'D "Coming days"')
        t = tekst(pg)
        check('Today' in t and 'Tomorrow' in t and 'Forecast: KNMI' in t and '4.8 mm' in t, 'D Today, Tomorrow, 4.8 mm, Forecast: KNMI (%s)' % t.replace('\n', ' | '))
        pg.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
