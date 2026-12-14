# proef437 (14 dec 2026, Marcel): Geomon - Dr. Geo leest zijn tips voor met een passende stem (voorlezer.js,
# geomonwidget.js openTips). Met een nagemaakte toestelstem (met een vrouwen- en een mannenstem).
#  A. Handige tips: een knop 🔊 Lees voor en bij elke tip een 🔊
#  B. Lees voor: eerst de groet, dan de tips na elkaar; de mannenstem (Xander), rustig en wat laag; de zin die hij zegt
#     licht op en Dr. Geo beweegt; de knop wordt ⏹️ Stop
#  C. Stop: meteen stil; 🔊 bij één tip: alleen die tip; sluiten: stil
#  D. Engels: de Britse mannenstem; een toestel zonder stem: geen knoppen; geen paginafouten
# Op de oude versie mislukt A (Dr. Geo kon niet praten).
# python3 -I proef437.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000437'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
# een nagemaakte toestelstem: elke zin duurt 250 ms; window.__gezegd = wat er gezegd is
NEP_STEM = """
window.__gezegd = []
const stemmen = [{ name: 'Claire', lang: 'nl-NL' }, { name: 'Xander', lang: 'nl-NL' }, { name: 'Kate', lang: 'en-GB' }, { name: 'Daniel', lang: 'en-GB' }]
let huidig = null, klok = null
const synthese = { getVoices: () => stemmen, addEventListener() {},
  speak(u) { window.__gezegd.push({ tekst: u.text, stem: u.voice && u.voice.name, lang: u.lang, toon: u.pitch, tempo: u.rate }); huidig = u
    clearTimeout(klok); klok = setTimeout(() => { if (huidig === u) { huidig = null; u.onend && u.onend() } }, 250) },
  cancel() { clearTimeout(klok); const u = huidig; huidig = null; if (u && u.onerror) u.onerror() },
  get speaking() { return !!huidig } }
Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthese })
window.SpeechSynthesisUtterance = function (t) { this.text = t }
window.__praat = () => !!huidig
"""
GEEN_STEM = "Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }); window.SpeechSynthesisUtterance = undefined"
MON = {'id': 'g1', 'soort': 'kikker', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}


def open_tips(b, taal='nl', stem=True):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GEEN_GPS); ctx.add_init_script(NEP_STEM if stem else GEEN_STEM)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [MON], 'actief': 'g1', 'vrij': False, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a' + taal)
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-pijlen [data-pijl=verder]')", 15000)
    for _ in range(4):
        if pg.evaluate("() => !!document.querySelector('.gmw-drgeo')"): break
        pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(150)
    pg.click('.gmw-drgeo-knop[data-knop=tips]')
    wacht(pg, "() => document.querySelectorAll('.gmo[data-scherm=tips] .gmo-tips-lijst li').length >= 10", 3000)
    return pg


with sync_playwright() as p:
    b = browser(p)
    pg = open_tips(b)

    # ── A ──
    check(pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=tips] [data-knop=voorlezen]')"), 'A: de knop Lees voor')
    n = pg.evaluate("() => document.querySelectorAll('.gmo-tips-lijst li').length")
    check(pg.evaluate("() => document.querySelectorAll('.gmo-tips-lijst li [data-knop=tip-voorlezen]').length") == n, 'A: bij elke tip een 🔊 (%d)' % n)

    # ── B ──
    pg.click('[data-knop=voorlezen]')
    check(wacht(pg, "() => window.__gezegd.length >= 1", 2000), 'B: hij praat')
    g = pg.evaluate("() => window.__gezegd[0]")
    check(g['tekst'].startswith('Hallo, ik ben Dr. Geo'), 'B: eerst de groet (%s)' % g['tekst'])
    check(g['stem'] == 'Xander' and g['lang'] == 'nl-NL', 'B: de Nederlandse mannenstem (%s)' % g)
    check(g['toon'] < 1 and g['tempo'] < 1, 'B: wat lager en rustiger (%s)' % g)
    check(pg.evaluate("() => document.querySelector('.gmo-tips-intro').classList.contains('leest') && document.querySelector('.gmo-drgeo-kop').classList.contains('praat')"), 'B: de groet licht op, Dr. Geo beweegt')
    check(pg.evaluate("() => document.querySelector('[data-knop=voorlezen]').dataset.stand") == 'leest' and 'Stop' in pg.inner_text('[data-knop=voorlezen]'), 'B: de knop wordt Stop')
    check(wacht(pg, "() => window.__gezegd.length >= 3", 3000), 'B: daarna de tips')
    t = pg.evaluate("() => [window.__gezegd[1].tekst, document.querySelectorAll('.gmo-tips-lijst li')[0].innerText]")
    check(t[0] in t[1], 'B: tip 1 (%s)' % t[0])
    check(pg.evaluate("() => document.querySelectorAll('.gmo-tips-lijst li.leest').length === 1"), 'B: precies één tip licht op')

    # ── C ──
    pg.click('[data-knop=voorlezen]')
    k = pg.evaluate("() => window.__gezegd.length")
    pg.wait_for_timeout(800)
    check(pg.evaluate("() => window.__gezegd.length") == k and not pg.evaluate("() => window.__praat()"), 'C: Stop: stil')
    check(pg.evaluate("() => !document.querySelector('.leest') && !document.querySelector('.gmo-drgeo-kop.praat') && document.querySelector('[data-knop=voorlezen]').dataset.stand === 'stil'"), 'C: niets licht meer op')
    pg.click('.gmo-tips-lijst li:nth-child(3) [data-knop=tip-voorlezen]')
    pg.wait_for_timeout(900)
    nieuw = pg.evaluate("k => window.__gezegd.slice(k).map(g => g.tekst)", k)
    tip3 = pg.evaluate("() => document.querySelectorAll('.gmo-tips-lijst li')[2].innerText")
    check(len(nieuw) == 1 and nieuw[0] in tip3, 'C: 🔊 bij tip 3: alleen tip 3 (%s)' % nieuw)
    pg.click('[data-knop=voorlezen]')
    wacht(pg, "() => window.__praat()", 2000)
    pg.click('.gmo[data-scherm=tips] [data-knop=sluit]')
    pg.wait_for_timeout(100)
    check(not pg.evaluate("() => window.__praat()"), 'C: sluiten: stil')

    # ── D ──
    pg2 = open_tips(b, 'en')
    pg2.click('[data-knop=voorlezen]')
    wacht(pg2, "() => window.__gezegd.length >= 1", 2000)
    g = pg2.evaluate("() => window.__gezegd[0]")
    check(g['stem'] == 'Daniel' and g['lang'] == 'en-GB', 'D: Engels: de Britse mannenstem (%s)' % g)
    check('Read aloud' in pg2.inner_text('[data-knop=voorlezen]') or 'Stop' in pg2.inner_text('[data-knop=voorlezen]'), 'D: Engelse knop')
    pg3 = open_tips(b, stem=False)
    check(pg3.evaluate("() => !document.querySelector('[data-knop=voorlezen]') && !document.querySelector('[data-knop=tip-voorlezen]')"), 'D: zonder stem: geen knoppen')
    b.close()

klaar()
