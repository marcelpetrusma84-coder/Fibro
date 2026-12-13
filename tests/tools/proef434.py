# proef434 (13 dec 2026, Marcel): Geomon - de radarknop is Marcels ronde radar (assets/geomon/radarknop.webp).
#  A. radar uit: de knop is rond, met het plaatje erin (geladen), zonder gloed; het woord Radar staat er (voorlezen)
#  B. tik: de radar gaat aan en het radarscherm opent; terug op Home gloeit de knop
#  C. Engels: Radar; past naast de muntenknop op een telefoon van 360 px; geen paginafouten
# Op de oude versie mislukt A (de knop was een 📡 met tekst).
# python3 -I proef434.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000434'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
MON = {'id': 'k1', 'soort': 'kikker', 'level': 3, 'leven': 100, 'buik': 90, 'blij': 80, 'schoon': 80}


def open_home(b, taal=None):
    ctx = context(b, breed=360, hoog=900, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GPS)
    extra = {'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [MON], 'actief': 'k1', 'vrij': False, 'radar': False, 'munten': 5, 'tas': {}}}
    if taal: extra['fibro_taal'] = taal
    inloggen(ctx, S, extra=extra)
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-radar')", 15000)
    return pg


KNOP = """() => { const k = document.querySelector('.gmw-radar'), im = k.querySelector('img.gmw-radarrond'), r = k.getBoundingClientRect()
  return { rond: getComputedStyle(k).borderRadius === '50%', b: Math.round(r.width), h: Math.round(r.height), aan: k.classList.contains('aan'),
    src: im ? im.src : '', geladen: !!(im && im.complete && im.naturalWidth > 50), tekst: k.textContent.trim(), label: k.getAttribute('aria-label'),
    gloed: getComputedStyle(k).boxShadow, zichtbaar: r.right <= innerWidth && r.left >= 0 } }"""

with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b)

    # ── A ──
    check(wacht(pg, "() => document.querySelector('.gmw-radar img')?.complete && document.querySelector('.gmw-radar img').naturalWidth > 50", 5000), 'A: het plaatje laadt')
    k = pg.evaluate(KNOP)
    check(k['rond'] and abs(k['b'] - k['h']) <= 1 and k['b'] >= 40, 'A: een rond rondje van minstens 40 px (%s)' % k)
    check('radarknop.webp?v=' in k['src'], 'A: Marcels radar, met ?v= (%s)' % k['src'])
    check(not k['aan'] and '0px 0px 0px 2px' not in k['gloed'], 'A: radar uit: geen gloed (%s)' % k['gloed'])
    check(k['tekst'] == 'Radar' and k['label'] == 'Radar' and '\U0001F4E1' not in k['tekst'], 'A: het woord Radar (voorlezen), geen 📡 (%s)' % k)
    check(k['zichtbaar'], 'A: past op 360 px')

    # ── B ──
    pg.click('.gmw-radar')
    check(wacht(pg, "() => !!document.querySelector('.gmr')", 4000), 'B: tik = het radarscherm')
    pg.evaluate("() => document.querySelector('.gmr [data-knop=sluit], .gmr [data-knop=terug], .gmr .gmr-sluit')?.click()")
    if pg.evaluate("() => !!document.querySelector('.gmr')"): pg.keyboard.press('Escape')
    wacht(pg, "() => !document.querySelector('.gmr')", 3000)
    k = pg.evaluate(KNOP)
    check(k['aan'] and '0px 0px 0px 2px' in k['gloed'], 'B: radar aan: de knop gloeit (%s)' % k['gloed'])

    # ── C ──
    pg2 = open_home(b, 'en')
    k = pg2.evaluate(KNOP)
    check(k['tekst'] == 'Radar' and k['label'] == 'Radar', 'C: Engels: Radar')
    m = pg2.evaluate("() => { const a = document.querySelector('.gmw-munt').getBoundingClientRect(), r = document.querySelector('.gmw-radar').getBoundingClientRect(); return r.left >= a.right - 1 }")
    check(m, 'C: naast de muntenknop')
    b.close()

klaar()
