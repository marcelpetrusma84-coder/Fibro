# proef424 (11 dec 2026, Marcel): Geomon Arena - kies een veld (geomonarena-ui.js v8, ARENA_VELDEN).
#  A. bij Vechten staat een rij met zes velden (klassiek, neon, stadion, ruïne, canyon, stadspark); klassiek is gekozen
#  B. tik op Canyon: dat veld is gekozen en is de achtergrond van het hele spel; alle zes plaatjes laden
#  C. kies 1 tegen 1 en een geomon: het gevecht speelt op de canyon; tijdens het gevecht staat de rij er niet meer
#  D. in het Engels: "Choose a field", "Ruins", "City park"; geen paginafouten
# Op de oude versie mislukt A al (geen velden).
# python3 -I proef424.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'aaaaaaaa-0000-4000-8000-000000000424'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
def mon(id, soort, level): return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}
ST = {'versie': 1, 'geomon': [mon('kA', 'beer', 12), mon('kB', 'haan', 12)], 'actief': 'kA', 'munten': 10, 'tas': {}}
# de versie van het spel uit studio-spellen.js (zoals de app hem laadt)
START = """async () => { await import('./taal.js').catch(() => {})
    const v = (await (await fetch('./studio-spellen.js')).text()).match(/"id":"geomonarena".*?"v":(\\d+)/)[1]
    const { maakSoloKanaal } = await import('./solo.js'); const { bot } = await import('./geomonarena.js?v=' + v)
    ;(await import('./geomonarena-ui.js?v=' + v)).start({ spelKanaal: maakSoloKanaal(bot, 'makkelijk'), benIkSpeler1: true, vriendNaam: '' }) }"""
ACHTER = "() => getComputedStyle(document.getElementById('spelInhoud')).getPropertyValue('--gar-plaatje')"

def open_arena(b):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: None)
    q = lege_spelpagina(ctx, 'arena')
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", ['fibro_geomon_' + A, ST])
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [TOKEN, sessie(A)])
    q.evaluate(START)
    wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 6000)
    q.click('.gar [data-knop=vecht]')
    wacht(q, "() => !!document.querySelector('.gar [data-knop=een]')", 4000)
    return q

fouten = []
with sync_playwright() as p:
    b = browser(p)
    q = open_arena(b)
    q.on('pageerror', lambda e: fouten.append(str(e)))
    # ── A ──
    velden = q.evaluate("() => [...document.querySelectorAll('.gar .gar-veld')].map(b => b.dataset.veld)")
    check(velden == ['klassiek', 'neon', 'stadion', 'ruine', 'canyon', 'park'], 'A: zes velden om uit te kiezen (%s)' % velden)
    check(q.evaluate("() => document.querySelector('.gar .gar-veld.gekozen')?.dataset.veld") == 'klassiek', 'A: klassiek is gekozen')
    check('arena.webp' in q.evaluate(ACHTER), 'A: de klassieke arena is de achtergrond')
    # ── B ──
    q.click('.gar .gar-veld[data-veld=canyon]')
    check(wacht(q, "() => document.querySelector('.gar .gar-veld.gekozen')?.dataset.veld === 'canyon'", 3000), 'B: Canyon is gekozen')
    check('arena-canyon.webp' in q.evaluate(ACHTER), 'B: de canyon is de achtergrond van het spel (%s)' % q.evaluate(ACHTER)[-60:])
    geladen = q.evaluate("""async () => (await Promise.all([...document.querySelectorAll('.gar .gar-veld i')].map(i => new Promise(z => {
        const img = new Image(); img.onload = () => z(img.naturalWidth > 600); img.onerror = () => z(false); img.src = i.style.backgroundImage.slice(5, -2) })))).every(Boolean)""")
    check(geladen, 'B: alle zes plaatjes laden')
    # ── C ──
    q.click('.gar [data-knop=een]')
    wacht(q, "() => !!document.querySelector('.gar .gar-mon')", 3000)
    check(q.evaluate("() => document.querySelector('.gar .gar-veld.gekozen')?.dataset.veld") == 'canyon', 'C: bij het kiezen van je geomon staat Canyon nog gekozen')
    q.click('.gar .gar-mon[data-mon=kA]')
    check(wacht(q, "() => !!document.querySelector('.gmg-arena')", 6000), 'C: het gevecht begint')
    bg = q.evaluate("() => getComputedStyle(document.querySelector('.gmg-arena')).backgroundImage")
    check('arena-canyon.webp' in bg, 'C: het gevecht speelt op de canyon (%s)' % bg[-60:])
    check(not q.evaluate("() => !!document.querySelector('.gar .gar-veld')"), 'C: tijdens het gevecht staat de rij velden er niet')
    q.close()
    # ── D ──
    q = nieuwe_pagina(context(b), 'en'); q.goto(BASIS + 'manifest.json')
    en = q.evaluate("async () => { window.FIBRO_EN = null; await import('./taal-en.js?v=' + Date.now()); return ['Kies een veld', 'Ruïne', 'Stadspark', 'Stadion'].map(k => window.FIBRO_EN[k]) }")
    check(en == ['Choose a field', 'Ruins', 'City park', 'Stadium'], 'D: in het Engels (%s)' % en)
    check(not fouten, 'D: geen paginafouten (%s)' % fouten[:3])
    b.close()
klaar()
