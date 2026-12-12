# proef431 (12 dec 2026, Marcel): "ik wil ook een overzicht van de rest van de week van de weer widget" (gekozen: alleen
# het KNMI, dus vandaag, morgen en overmorgen). weerwidget.js v3, edge function weer-ophalen (dagen per station).
# v2 (12 dec 2026, Marcel: "op de dag zelf de weersverwachting over de hele breedte met relevante informatie, en eronder
# 2 vakjes naast elkaar voor morgen en overmorgen; visueel aantrekkelijk", plus woord en tip per dag, uitleg, tik op een dag):
#  A. op de widget de knop 📅; die opent het scherm "Weerverwachting · De Bilt" over Home: vandaag over de hele breedte
#     (plaatje, woord, 7° 2°, Droog, wind, bewolking, twee tips), eronder Morgen en Overmorgen naast elkaar (woord, de belangrijkste tip)
#  B. een dag van gisteren staat er niet tussen; onderaan de uitleg over de verwachting; op een telefoon van 360 px past alles
#  C. tik op Morgen: alles van die dag (windstoten, bewolking, mist, alle tips); Terug; ✕ sluit het scherm
#  D. een station zonder verwachting: geen knop 📅
#  E. in het Engels: "Weather forecast", "Today", "Tomorrow", "Strong wind expected"
# Op de oude versie mislukt A tot en met E (er was geen knop 📅).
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
        pg.set_viewport_size({'width': 360, 'height': 760})
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "!!document.querySelector('.wv-blad')"), 'A het scherm met de verwachting gaat open')
        t = pg.inner_text('.wv-blad')
        check('Weerverwachting' in t and 'De Bilt' in t, 'A "Weerverwachting" met De Bilt (%s)' % t.replace('\n', ' | ')[:200])
        vakken = pg.evaluate("[...document.querySelectorAll('.wv-dag')].map(v => { const r = v.getBoundingClientRect(); return [v.dataset.datum, v.innerText.replace(/\\n/g, ' '), Math.round(r.width), Math.round(r.top)] })")
        check(len(vakken) == 3 and [v[0] for v in vakken] == [D(0), D(1), D(2)], 'B drie dagen, gisteren niet (%s)' % [v[:2] for v in vakken])
        if len(vakken) == 3:
            v0, v1, v2 = vakken
            check('Vandaag' in v0[1] and '☁️' in v0[1] and 'Bewolkt' in v0[1] and '7°' in v0[1] and '2°' in v0[1] and 'Droog' in v0[1] and '3 Bft' in v0[1], 'A Vandaag: ☁️ Bewolkt 7° 2° Droog 3 Bft (%s)' % v0[1])
            check('Trek een dikke jas aan.' in v0[1], 'A Vandaag met een tip (%s)' % v0[1])
            check(v0[2] > 300 and v1[2] < 200 and v2[2] < 200 and v1[3] == v2[3] and v1[3] > v0[3], 'A vandaag over de hele breedte, morgen en overmorgen naast elkaar eronder (%s)' % [v[2:] for v in vakken])
            check(v1[1].startswith('Morgen') and '🌧️' in v1[1] and 'Regen' in v1[1] and '4,8 mm' in v1[1] and 'Harde wind verwacht' in v1[1], 'A Morgen: 🌧️ Regen 4,8 mm, de belangrijkste tip: Harde wind verwacht (%s)' % v1[1])
            check(v2[1].startswith('Overmorgen') and '❄️' in v2[1] and '2,5 mm sneeuw' in v2[1] and 'Kans op gladheid' in v2[1], 'A Overmorgen: ❄️ 2,5 mm sneeuw, Kans op gladheid (%s)' % v2[1])
        check('HARMONIE-AROME' in t and '2,5 dag' in t and 'Tik op een dag voor meer.' in t, 'B onderaan de uitleg')
        past = pg.evaluate("(() => { const b = document.querySelector('.wv-blad'); const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && [...b.querySelectorAll('*')].every(e => { const q = e.getBoundingClientRect(); return q.width === 0 || q.right <= r.right + 1 }) && b.scrollWidth <= b.clientWidth })()")
        check(past, 'B op 360 px breed past alles (niets steekt uit)')
        pg.wait_for_timeout(400); pg.screenshot(path='/tmp/weer-verwachting.png')
        pg.click('.wv-dag[data-datum="%s"]' % D(1))
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'dag'"), 'C tik op Morgen: de dag')
        t = pg.inner_text('.wv-blad')
        check('Windstoten' in t and 'Bewolking' in t and 'Mist' in t and 'Geen' in t and '80%' in t and '40 km/u' in t, 'C windstoten, bewolking, mist (%s)' % t.replace('\n', ' | ')[:300])
        check('Paraplu mee!' in t and 'Trek een dikke jas aan.' in t, 'C alle tips van die dag')
        pg.screenshot(path='/tmp/weer-dag.png')
        pg.click('.wv-terug')
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'overzicht'"), 'C Terug naar het overzicht')
        pg.click('.wv-x')
        check(wacht(pg, "!document.querySelector('.wv')"), 'C ✕ sluit het scherm')
        # ── D ──
        pg.click('text=Andere plaats'); pg.click('.weer-lijst button:has-text("Schiphol")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Schiphol')") and pg.locator('[data-knop=dagen]').count() == 0, 'D Schiphol zonder verwachting: geen knop 📅')
        pg.close(); ctx.close()
        # ── E ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation'], locale='en-GB'); nep_supabase(ctx, supabase); inloggen(ctx, s, 'en')
        pg = lege_spelpagina(ctx, 'en', 'en'); pg.evaluate(T_EN); widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Weather near me')"), 'E "Weather near me"')
        pg.click('text=📍 Weather near me')
        check(wacht(pg, "!!document.querySelector('[data-knop=dagen]')"), 'E de knop 📅')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "!!document.querySelector('.wv-blad')"), 'E het scherm gaat open')
        t = pg.inner_text('.wv-blad')
        check('Weather forecast' in t and 'Today' in t and 'Tomorrow' in t and 'Strong wind expected' in t and '4.8 mm' in t and 'Forecast: KNMI' in t, 'E Weather forecast, Today, Tomorrow, Strong wind expected, 4.8 mm (%s)' % t.replace('\n', ' | ')[:300])
        pg.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
