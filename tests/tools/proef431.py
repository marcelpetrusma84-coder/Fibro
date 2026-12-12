# proef431 (12 dec 2026, Marcel): "ik wil ook een overzicht van de rest van de week van de weer widget" (gekozen: alleen
# het KNMI, dus vandaag, morgen en overmorgen). weerwidget.js v3, edge function weer-ophalen (dagen per station).
# v3 (12 dec 2026, Marcel: "het weer kunnen swipen van vandaag, morgen en overmorgen; alleen de belangrijkste berichten
# op de dag zelf, als dat er niet is dan pas handige tips"):
#  A. op de widget de knop 📅; die opent het scherm "Weerverwachting · De Bilt" over Home met een kaart per dag naast
#     elkaar (elk zo breed als het scherm): Vandaag (plaatje, woord, 7° 2°, Droog, wind, één tip), vegen naar Morgen en
#     Overmorgen (de belangrijkste tip), met stipjes eronder die meelopen; op een stipje tikken gaat naar die dag
#  B. een dag van gisteren staat er niet tussen; onderaan een korte bronregel; op een telefoon van 360 px past alles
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
        vakken = pg.evaluate("[...document.querySelectorAll('.wv-kaart')].map(v => { const r = v.getBoundingClientRect(); return [v.dataset.datum, v.innerText.replace(/\\n/g, ' '), Math.round(r.width), Math.round(r.top), Math.round(r.left)] })")
        check(len(vakken) == 3 and [v[0] for v in vakken] == [D(0), D(1), D(2)], 'B drie dagen, gisteren niet (%s)' % [v[:2] for v in vakken])
        if len(vakken) == 3:
            v0, v1, v2 = vakken
            check('Vandaag' in v0[1] and '☁️' in v0[1] and 'Bewolkt' in v0[1] and '7°' in v0[1] and '2°' in v0[1] and 'Droog' in v0[1] and '3 Bft' in v0[1], 'A Vandaag: ☁️ Bewolkt 7° 2° Droog 3 Bft (%s)' % v0[1])
            check('Trek een dikke jas aan.' in v0[1] and 'Een droge dag' not in v0[1], 'A Vandaag: één tip (geen waarschuwing of zonkracht) (%s)' % v0[1])
            check(v0[2] > 300 and v0[2] == v1[2] == v2[2] and v0[3] == v1[3] == v2[3] and v1[4] > 330, 'A de kaarten naast elkaar, elk zo breed als het scherm (%s)' % [v[2:] for v in vakken])
            check('Morgen' in v1[1] and '🌧️' in v1[1] and 'Regen' in v1[1] and '4,8 mm' in v1[1] and 'Harde wind verwacht' in v1[1] and 'Paraplu' not in v1[1], 'A Morgen: 🌧️ Regen 4,8 mm, alleen de belangrijkste tip (%s)' % v1[1])
            check('Overmorgen' in v2[1] and '❄️' in v2[1] and '2,5 mm sneeuw' in v2[1] and 'Kans op gladheid' in v2[1], 'A Overmorgen: ❄️ 2,5 mm sneeuw, Kans op gladheid (%s)' % v2[1])
        check(pg.locator('.wv-stip').count() == 3 and pg.evaluate("document.querySelector('.wv-stip').classList.contains('aan')"), 'A drie stipjes, de eerste aan')
        pg.evaluate("(() => { const b = document.querySelector('.wv-baan'); b.scrollTo({ left: b.clientWidth }) })()")
        check(wacht(pg, "document.querySelector('.wv-blad').dataset.dag === '1' && document.querySelectorAll('.wv-stip')[1].classList.contains('aan')"), 'A vegen naar morgen: het tweede stipje gaat aan')
        pg.click('.wv-stip >> nth=2')
        check(wacht(pg, "document.querySelector('.wv-blad').dataset.dag === '2'"), 'A tik op het derde stipje: overmorgen')
        check('Bron: KNMI' in t and 'Tik op een dag voor meer.' in t and 'HARMONIE' not in t, 'B onderaan alleen een korte bronregel')
        past = pg.evaluate("(() => { const b = document.querySelector('.wv-blad'); const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && b.scrollWidth <= b.clientWidth && b.scrollHeight <= b.clientHeight + 1 })()")
        check(past, 'B op 360 px past alles, zonder te scrollen')
        pg.wait_for_timeout(300); pg.evaluate("document.querySelector('.wv-baan').scrollTo({ left: 0 })"); pg.wait_for_timeout(400)
        pg.screenshot(path='/tmp/weer-verwachting.png')
        pg.evaluate("(() => { const b = document.querySelector('.wv-baan'); b.scrollTo({ left: b.clientWidth }) })()"); pg.wait_for_timeout(400)
        pg.click('.wv-dag[data-datum="%s"]' % D(1))
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'dag'"), 'C tik op Morgen: de dag')
        t = pg.inner_text('.wv-blad')
        check('Windstoten' in t and 'Bewolking' in t and 'Mist' in t and 'Geen' in t and '80%' in t and '40 km/u' in t and 'HARMONIE-AROME' in t, 'C windstoten, bewolking, mist en de uitleg over de verwachting (%s)' % t.replace('\n', ' | ')[:300])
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
        check('Weather forecast' in t and 'Today' in t and 'Tomorrow' in t and 'Strong wind expected' in t and '4.8 mm' in t and 'Source: KNMI' in t, 'E Weather forecast, Today, Tomorrow, Strong wind expected, 4.8 mm (%s)' % t.replace('\n', ' | ')[:300])
        pg.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
