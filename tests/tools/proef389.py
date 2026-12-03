# proef389 (3 dec 2026, Marcel): "Maak de widget voor in de store voor het KNMI" - de widget ⛅ Weer op Home.
# (weerwidget.js, widgets.js, edge function weer-ophalen)
#  A. de widget staat in de lijst (Store/Home) en vraagt eerst waar je bent; de server krijgt geen locatie
#  B. 📍 Weer bij mij: de telefoon kiest zelf het dichtstbijzijnde station (Utrecht → De Bilt); temperatuur, Beaufort,
#     regen, twee tips ("Paraplu mee!", "Winterjas, muts en handschoenen aan.") en "Bron: KNMI"; een tik op een knop gaat niet door naar de widget eronder
#  C. Andere plaats: de lijst met stations, kies Schiphol; na herladen onthouden (alleen het station, geen locatie)
#  D. zonder KNMI-sleutel op de server: een nette melding, geen fout
#  E. in het Engels: "Weather near me", "Take an umbrella!", "Source: KNMI", windrichting SW
# Op de oude versie mislukt alles (er was geen weer-widget).
# python3 -I proef389.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000389'
STATIONS = [
    {'id': '0-20000-0-06260', 'naam': 'De Bilt', 'lat': 52.1, 'lon': 5.18, 'tijd': '2026-12-03T15:50:00Z', 't': 6.2, 'wind': 4.4, 'richting': 225, 'regen': 0.6, 'vocht': 93, 'ww': 61, 'wolken': None},
    {'id': '0-20000-0-06240', 'naam': 'Schiphol', 'lat': 52.32, 'lon': 4.79, 'tijd': '2026-12-03T15:50:00Z', 't': 7.6, 'wind': 6.6, 'richting': 250, 'regen': 0, 'vocht': 81, 'ww': None, 'wolken': 8},
    {'id': '0-20000-0-06380', 'naam': 'Maastricht', 'lat': 50.91, 'lon': 5.76, 'tijd': '2026-12-03T15:50:00Z', 't': 4.1, 'wind': 2, 'richting': 180, 'regen': 0, 'vocht': 88, 'ww': None, 'wolken': 2},
]
ST = {'sleutel': True}; VRAGEN = []
def supabase(route, u, body):
    if '/functions/v1/weer-ophalen' in u:
        VRAGEN.append(body)
        if not ST['sleutel']: return route.fulfill(status=503, json={'ok': False, 'reden': 'geen sleutel'})
        return route.fulfill(status=200, json={'ok': True, 'tijd': int(time.time() * 1000), 'stations': STATIONS, 'bron': 'KNMI'})
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=s['user'])
s = sessie(UID)
# In het Engels: taal.js schrijft de pagina opnieuw (dan is ons lege vak weg); daarom hier een kleine T met FIBRO_EN,
# dezelfde woordenlijst die de widget zelf vult.
T_EN = "() => { window.T = (s, v) => String((window.FIBRO_EN || {})[s] || s).replace(/\\{(\\w+)\\}/g, (m, k) => v && k in v ? v[k] : m) }"
def widget(pg, en=False):
    pg.evaluate("() => { document.body.innerHTML = '<div id=blok style=\"width:362px;height:180px;border-radius:18px\"><div id=v style=\"width:100%;height:100%\"></div></div>'; window.doorgetikt = 0; document.getElementById('blok').onclick = () => window.doorgetikt++ }")
    pg.evaluate("""async () => { if (!window.T) await import('./taal.js').catch(() => {}); const m = await import('./widgets.js?v=' + Date.now()); const { supabase } = await import('./supabase.js?v=95')
      window.widgetGetekend = await m.tekenLijstWidget('knmiweer', document.getElementById('v'), { supabase, uid: '""" + UID + """' }) }""")
tekst = lambda pg: pg.evaluate("document.getElementById('v').innerText")
UTRECHT = {'latitude': 52.09, 'longitude': 5.12}
try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A + B ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation']); nep_supabase(ctx, supabase); inloggen(ctx, s)
        pg = lege_spelpagina(ctx, 'weer')
        lijst = pg.evaluate("async () => (await import('./widgets.js?v=' + Date.now())).WIDGET_LIJST.find(w => w.id === 'knmiweer')")
        check(lijst and lijst['persoonlijk'] and lijst['titelEn'] == 'Weather', 'A ⛅ Weer staat in de lijst, persoonlijk')
        widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Weer bij mij')"), 'A eerst: 📍 Weer bij mij')
        check('Kies een plaats' in tekst(pg) and 'Je locatie blijft op dit toestel' in tekst(pg), 'A Kies een plaats en de uitleg over je locatie')
        check(VRAGEN and all(v == {} for v in VRAGEN), 'A de server krijgt geen locatie (%s)' % VRAGEN[:2])
        pg.click('text=📍 Weer bij mij')
        check(wacht(pg, "document.getElementById('v').innerText.includes('De Bilt')"), 'B Utrecht → het station De Bilt')
        t = tekst(pg)
        check('6°' in t and 'Regen' in t and 'Wind 3 Bft ZW' in t and 'Regen 0,6 mm/u' in t, 'B 6°, Regen, Wind 3 Bft ZW, 0,6 mm/u (%s)' % t.replace('\n', ' | '))
        check('Paraplu mee!' in t and 'Winterjas, muts en handschoenen aan.' in t and 'Bron: KNMI' in t, 'B twee tips "Paraplu mee!" en "Winterjas, muts en handschoenen aan." en "Bron: KNMI" (%s)' % t.replace('\n', ' | '))
        check(pg.evaluate("window.doorgetikt") == 0, 'B een tik op de knop gaat niet door naar de widget eronder')
        check(all(v == {} for v in VRAGEN), 'B ook nu geen locatie naar de server')
        pg.screenshot(path='/tmp/weer-debilt.png', clip={'x': 0, 'y': 0, 'width': 370, 'height': 190})
        # ── C ──
        pg.click('text=Andere plaats')
        check(wacht(pg, "document.querySelectorAll('.weer-lijst button').length === 4"), 'C de lijst met 3 stations en Terug')
        pg.click('.weer-lijst button:has-text("Schiphol")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Schiphol')") and '8°' in tekst(pg) and 'Bewolkt' in tekst(pg), 'C Schiphol: 8°, Bewolkt')
        bewaard = pg.evaluate("localStorage.getItem('fibro_weer_" + UID + "')")
        check(bewaard and 'Schiphol' in bewaard and '52.0' not in bewaard and '5.12' not in bewaard, 'C alleen het station onthouden, niet je locatie (%s)' % bewaard)
        widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Schiphol')"), 'C na herladen nog steeds Schiphol')
        pg.close(); ctx.close()
        # ── D ──
        ST['sleutel'] = False
        ctx = context(b); nep_supabase(ctx, supabase); inloggen(ctx, s)
        pg = lege_spelpagina(ctx, 'zonder-sleutel'); widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Het weer staat nog niet aan.')"), 'D zonder sleutel: "Het weer staat nog niet aan."')
        pg.close(); ctx.close(); ST['sleutel'] = True
        # ── E ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation'], locale='en-GB'); nep_supabase(ctx, supabase); inloggen(ctx, s, 'en')
        pg = lege_spelpagina(ctx, 'en', 'en'); pg.evaluate(T_EN); widget(pg)
        check(wacht(pg, "document.getElementById('v').innerText.includes('Weather near me')"), 'E "Weather near me"')
        pg.click('text=📍 Weather near me')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Source: KNMI')"), 'E "Source: KNMI"')
        t = tekst(pg)
        check('Take an umbrella!' in t and 'Wind 3 Bft SW' in t and 'Rain 0.6 mm/h' in t, 'E Take an umbrella!, SW, 0.6 mm/h (%s)' % t.replace('\n', ' | '))
        pg.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
