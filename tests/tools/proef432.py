# proef432 (12 dec 2026, Marcel): "ik wil de informatie van 1, 2, 3 toevoegen" - weerwaarschuwingen, zonkracht en de
# regenradar van het KNMI in de weer-widget (weerwidget.js v5, edge function weer-ophalen).
#  A. op de widget: een oranje balk "Code oranje: gladheid" en "☔ Regen over 20 min"; de balk opent het scherm
#  B. in het scherm (v6: veegbare kaarten): op de kaart van vandaag alleen "Code oranje: gladheid" (geen tips), op morgen
#     de zonkracht 6 met de tip om je in te smeren, op overmorgen "Mogelijk gevaarlijk weer"; daaronder "Regen komende
#     2 uur" met de staafjes en de zin "Over 20 minuten begint het te regenen"; past op 360 px
#  C. tik op vandaag: de waarschuwing met uitleg en advies; tik op overmorgen: het gestippelde blok en de zonkracht
#  D. alleen een radar (geen verwachting): de knop 📅 staat er ook; blijft het droog, dan de grafiek "Temperatuur komende
#     24 uur" in plaats van de regen (warmst/koudst, een lijn, regenstaafjes later op de dag)
#  F. (v8) de grafieken zijn veegbaar: regen op komst = regen vooraan, daarachter temperatuur en zonkracht; een zonnige
#     droge dag (Maastricht, zonkracht 5) = de zonkracht vooraan, met een staafje per dag
#  E. in het Engels: "Code orange", "Rain next 2 hours", "Rain starts in 20 minutes", "UV index"
# Op de oude versie mislukt alles (er waren geen waarschuwingen, zonkracht of radar).
# python3 -I proef432.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from datetime import date, timedelta, datetime, timezone
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000432'
D = lambda n: (date.today() + timedelta(days=n)).isoformat()
nu = datetime.now(timezone.utc).replace(second=0, microsecond=0)
start = nu - timedelta(minutes=nu.minute % 5)
iso = lambda t: t.strftime('%Y-%m-%dT%H:%M:%SZ')
RADAR = {'start': iso(start), 'stap': 5, 'mm': [0, 0, 0, 0, 0, 1.2, 3.5, 6, 4, 2, 0.5, 0] + [0] * 13}
dag = lambda n, mn, mx, regen, soort, wolken=80: {'datum': D(n), 'min': mn, 'max': mx, 'regen': regen, 'sneeuw': 0, 'wind': 4, 'stoot': 9, 'wolken': wolken, 'mist': 0, 'soort': soort}
OPZ = lambda x: x.strftime('%Y-%m-%dT%H:%M:%S.000Z')
W_ORANJE = {'id': 'w1', 'soort': 'waarschuwing', 'kleur': 'oranje', 'fenomeen': 'Road ice', 'kop': {'nl': 'Code oranje: gladheid', 'en': 'Code orange: road ice'},
            'uitleg': {'nl': 'Plaatselijk ijzel op wegen en fietspaden.', 'en': 'Freezing rain on roads in places.'}, 'gebied': {'nl': 'Utrecht', 'en': 'Utrecht'},
            'advies': {'nl': 'Pas je snelheid aan · Houd afstand', 'en': 'Adjust your speed · Keep distance'}, 'van': OPZ(nu - timedelta(hours=1)), 'tot': OPZ(nu + timedelta(hours=6))}
W_MOGELIJK = {'id': 'w2', 'soort': 'mogelijk', 'kleur': 'geel', 'fenomeen': 'Snow', 'kop': {'nl': 'Mogelijk sneeuw', 'en': 'Possibly snow'}, 'uitleg': {'nl': '', 'en': ''},
              'gebied': {'nl': 'Midden', 'en': 'Centre'}, 'advies': {'nl': '', 'en': ''}, 'van': OPZ(datetime.combine(date.today() + timedelta(days=2), datetime.min.time()).astimezone(timezone.utc) + timedelta(hours=6)), 'tot': OPZ(datetime.combine(date.today() + timedelta(days=2), datetime.min.time()).astimezone(timezone.utc) + timedelta(hours=20))}
STATIONS = [
    {'id': '0-20000-0-06260', 'naam': 'De Bilt', 'lat': 52.1, 'lon': 5.18, 'tijd': iso(nu), 't': 1.2, 'wind': 3, 'richting': 225, 'regen': 0, 'vocht': 85, 'ww': None, 'wolken': 6,
     'dagen': [dag(0, -1, 3, 2.5, 'Buien'), dag(1, 8, 22, 0, 'Zonnig', 10), dag(2, 0, 2, 1.5, 'Sneeuw')], 'waarschuwingen': [W_ORANJE, W_MOGELIJK], 'radar': RADAR},
    {'id': '0-20000-0-06240', 'naam': 'Schiphol', 'lat': 52.32, 'lon': 4.79, 'tijd': iso(nu), 't': 7.6, 'wind': 6.6, 'richting': 250, 'regen': 0, 'vocht': 81, 'ww': None, 'wolken': 8, 'radar': {**RADAR, 'mm': [0] * 25}},
]
uur0 = nu.replace(minute=0)
UREN = {'start': iso(uur0), 'stap': 60, 't': [5, 4, 4, 3, 3, 2, 2, 3, 5, 7, 9, 10, 11, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 4, 3, 3, 3, 3, 4, 5, 6, 7, 8, 8, 7, 6],
        'r': [0] * 14 + [0.4, 1.2, 0.6] + [0] * 19}
STATIONS[1]['uren'] = UREN
STATIONS.append({'id': '0-20000-0-06380', 'naam': 'Maastricht', 'lat': 50.91, 'lon': 5.77, 'tijd': iso(nu), 't': 14, 'wind': 2, 'richting': 180, 'regen': 0, 'vocht': 60, 'ww': None, 'wolken': 1,
                 'dagen': [dag(0, 6, 19, 0, 'Zonnig', 10), dag(1, 8, 21, 0, 'Zonnig', 10)], 'radar': {**RADAR, 'mm': [0] * 25}, 'uren': UREN})
STATIONS[0]['uren'] = UREN
ZK = [{'datum': D(0), 'zonnig': 5.2, 'bewolkt': 0.2}, {'datum': D(1), 'zonnig': 6.2, 'bewolkt': 3.1}, {'datum': D(2), 'zonnig': 0.5, 'bewolkt': 0.3}, {'datum': D(3), 'zonnig': 4.1, 'bewolkt': 2}]
def supabase(route, u, body):
    if '/functions/v1/weer-ophalen' in u:
        return route.fulfill(status=200, json={'ok': True, 'tijd': int(time.time() * 1000), 'stations': STATIONS, 'zonkracht': ZK, 'bron': 'KNMI'})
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
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation']); nep_supabase(ctx, supabase); inloggen(ctx, s)
        pg = lege_spelpagina(ctx, 'extra'); pg.set_viewport_size({'width': 360, 'height': 760}); widget(pg)
        pg.click('text=📍 Weer bij mij')
        # ── A ──
        check(wacht(pg, "!!document.querySelector('.weer-waarsch')"), 'A de waarschuwing als balk op de widget')
        balk = pg.evaluate("(() => { const b = document.querySelector('.weer-waarsch'); return [b.innerText, b.dataset.kleur, getComputedStyle(b).backgroundColor] })()")
        check('Code oranje' in balk[0] and 'gladheid' in balk[0] and balk[1] == 'oranje', 'A "⚠️ Code oranje: gladheid", oranje (%s)' % balk)
        check('☔ Regen over 25 min' in tekst(pg) or '☔ Regen over 20 min' in tekst(pg), 'A "☔ Regen over 20/25 min" (%s)' % tekst(pg).replace('\n', ' | '))
        past = pg.evaluate("(() => { const w = document.querySelector('.weer'); const r = w.getBoundingClientRect(); return [...w.querySelectorAll('.weer-voet, .weer-waarsch')].every(e => e.getBoundingClientRect().bottom <= r.bottom + 1) })()")
        check(past, 'A de balk en de knoppen passen in de widget')
        pg.screenshot(path='/tmp/weer-widget-waarsch.png', clip={'x': 0, 'y': 0, 'width': 370, 'height': 190})
        pg.click('.weer-waarsch')
        # ── B ──
        check(wacht(pg, "!!document.querySelector('.wv-blad')"), 'A de balk opent het scherm')
        pg.wait_for_timeout(400)
        t = pg.inner_text('.wv-blad')
        kaart = lambda n: pg.inner_text('.wv-kaart[data-datum="%s"]' % D(n)).replace('\n', ' ')
        k0, k1, k2 = kaart(0), kaart(1), kaart(2)
        check('Code oranje: gladheid' in k0 and pg.locator('.wv-kaart[data-datum="%s"] .wv-code[data-kleur=oranje]' % D(0)).count() == 1, 'B vandaag: de oranje waarschuwing op de kaart (%s)' % k0)
        check(pg.locator('.wv-kaart[data-datum="%s"] .wv-tip' % D(0)).count() == 0, 'B vandaag: geen tips, want er is een waarschuwing (%s)' % k0)
        check('Zonkracht 0 · laag' in k0, 'B vandaag (bewolkt): Zonkracht 0 · laag')
        check('Zonkracht 6 · hoog' in k1 and 'Hoge zonkracht' in k1 and pg.locator('.wv-kaart[data-datum="%s"] .wv-tip' % D(1)).count() == 1, 'B morgen: zonkracht 6 en alleen die tip (%s)' % k1)
        check('Mogelijk gevaarlijk weer' in k2 and 'sneeuw' in k2, 'B overmorgen: mogelijk gevaarlijk weer (%s)' % k2)
        orde = pg.evaluate("[...document.querySelector('.wv-blad').children].map(e => e.className)")
        grafieken = pg.evaluate("[...document.querySelectorAll('.wv-gkaart')].map(e => e.dataset.grafiek)")
        check('wv-grafieken' in orde and orde.index('wv-grafieken') > orde.index('wv-baan') and grafieken == ['regen', 'temp', 'zon'], 'F regen op komst: regen vooraan, dan temperatuur en zonkracht, onder de dagen (%s %s)' % (orde, grafieken))
        check(pg.locator('.wv-grafieken .wv-stip').count() == 3, 'F drie stipjes onder de grafieken')
        pg.evaluate("(() => { const b = document.querySelector('.wv-gbaan'); b.scrollTo({ left: b.clientWidth }) })()")
        check(wacht(pg, "document.querySelector('.wv-grafieken').dataset.grafiek === 'temp'"), 'F vegen: de temperatuur')
        pg.evaluate("(() => { const b = document.querySelector('.wv-gbaan'); b.scrollTo({ left: 0 }) })()"); pg.wait_for_timeout(300)
        check(pg.locator('.wv-staafjes i').count() >= 23, 'B een staafje per 5 minuten, vanaf nu (%d)' % pg.locator('.wv-staafjes i').count())
        zin = pg.inner_text('.wv-regen-zin')
        check(('Over 25 minuten begint het te regenen' in zin or 'Over 20 minuten begint het te regenen' in zin) and 'Zware regen' in zin, 'B de zin bij de radar (%s)' % zin)
        breed = pg.evaluate("(() => { const b = document.querySelector('.wv-blad'); return b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth && b.scrollHeight <= b.clientHeight + 1 })()")
        check(breed, 'B past op 360 px, zonder te scrollen')
        pg.screenshot(path='/tmp/weer-extra.png', full_page=False)
        pg.click('.wv-kaart[data-datum="%s"]' % D(0))
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'dag'"), 'C tik op vandaag')
        t = pg.inner_text('.wv-blad')
        check('Plaatselijk ijzel' in t and 'Advies: Pas je snelheid aan · Houd afstand' in t and 'knmi.nl' in t, 'C de waarschuwing met uitleg en advies')
        pg.click('.wv-terug')
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'overzicht'"), 'C Terug')
        pg.evaluate("(() => { const b = document.querySelector('.wv-baan'); b.scrollTo({ left: 2 * b.clientWidth }) })()"); pg.wait_for_timeout(400)
        pg.click('.wv-kaart[data-datum="%s"]' % D(2))
        check(wacht(pg, "document.querySelector('.wv-blad')?.dataset.scherm === 'dag'"), 'C de dag van overmorgen')
        t = pg.inner_text('.wv-blad')
        check(pg.locator('.wv-waarsch[data-kleur=geel]').count() == 1 and 'Mogelijk gevaarlijk weer' in t and 'Mogelijk sneeuw' not in t.split('Mogelijk gevaarlijk weer')[0], 'C het blok "Mogelijk gevaarlijk weer"')
        check('Zonkracht' in t and '0,3 · laag' in t, 'C de zonkracht in de details (%s)' % t.replace('\n', ' | ')[:300])
        pg.keyboard.press('Escape')
        check(wacht(pg, "!document.querySelector('.wv')"), 'C Escape sluit')
        # ── D ──
        pg.click('text=Andere plaats'); pg.click('.weer-lijst button:has-text("Schiphol")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Schiphol')") and pg.locator('[data-knop=dagen]').count() == 1, 'D alleen een radar: de knop 📅')
        check('☔' not in tekst(pg) and pg.locator('.weer-waarsch').count() == 0, 'D droog en geen waarschuwing: geen regel en geen balk')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "!!document.querySelector('.wv-temp24')") and pg.evaluate("document.querySelector('.wv-gkaart')?.dataset.grafiek") == 'temp', 'D droog: de temperatuur vooraan')
        t = pg.inner_text('.wv-temp24')
        check('Temperatuur komende 24 uur' in t and 'Warmst om' in t and '11°' in t and 'koudst om' in t and 'regen rond' in t and 'Droog de komende 2 uur' not in t, 'D warmst 11°, koudst, regen rond .. (%s)' % t.replace('\n', ' | ')[:300])
        check(pg.locator('.wv-temp24 path.wv-t').count() == 1 and pg.locator('.wv-temp24 rect.wv-r').count() == 3, 'D een lijn en drie regenstaafjes')
        pg.wait_for_timeout(400); pg.screenshot(path='/tmp/weer-temp24.png')
        pg.keyboard.press('Escape')
        # ── F ──
        pg.click('text=Andere plaats'); pg.click('.weer-lijst button:has-text("Maastricht")')
        check(wacht(pg, "document.getElementById('v').innerText.includes('Maastricht')"), 'F Maastricht')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "!!document.querySelector('.wv-gkaart')") and pg.evaluate("document.querySelector('.wv-gkaart').dataset.grafiek") == 'zon', 'F zonnig en droog: de zonkracht vooraan')
        t = pg.inner_text('.wv-zon')
        check('Zonkracht komende dagen' in t and 'Vandaag zonkracht 5 (hoog)' in t and 'hoogste: morgen 6' in t and pg.locator('.wv-uv-dag').count() == 4, 'F zonkracht 5 vandaag, hoogste morgen 6, vier staafjes (%s)' % t.replace('\n', ' | '))
        kleur = pg.evaluate("getComputedStyle(document.querySelector('.wv-uv-dag i')).backgroundColor")
        check(kleur == 'rgb(251, 146, 60)', 'F vandaag oranje (hoog) (%s)' % kleur)
        pg.wait_for_timeout(400); pg.screenshot(path='/tmp/weer-zon.png')
        pg.close(); ctx.close()
        # ── E ──
        ctx = context(b, geolocation=UTRECHT, permissions=['geolocation'], locale='en-GB'); nep_supabase(ctx, supabase); inloggen(ctx, s, 'en')
        pg = lege_spelpagina(ctx, 'en', 'en'); pg.evaluate(T_EN); widget(pg)
        pg.click('text=📍 Weather near me')
        check(wacht(pg, "!!document.querySelector('.weer-waarsch')") and 'Code orange' in pg.inner_text('.weer-waarsch') and 'road ice' in pg.inner_text('.weer-waarsch'), 'E "Code orange: road ice"')
        pg.click('[data-knop=dagen]')
        check(wacht(pg, "!!document.querySelector('.wv-blad')"), 'E het scherm')
        t = pg.inner_text('.wv-blad')
        check('Rain next 2 hours' in t and ('Rain starts in 25 minutes' in t or 'Rain starts in 20 minutes' in t) and 'UV index 0 · low' in t, 'E Rain next 2 hours, Rain starts in .. minutes, UV index (%s)' % t.replace('\n', ' | ')[:300])
        pg.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
