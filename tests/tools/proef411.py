# proef411 (9 dec 2026, Marcel): Geomon Arena - Marcels arena als achtergrond en gevechtsmuziek (geomonarena-ui.js v6).
#  A. het spel heeft de arena als achtergrond (arena-neon.webp wordt geladen; sinds 11 dec het eerste veld); in het keuzescherm nog geen muziek
#  B. het gevecht begint: het gevechtsveld toont de arena (data-gebied=arena) en het deuntje 'geomonarena' speelt
#     (het muziekbestand arena-gevecht.mp3 wordt geladen)
#  C. het gevecht is klaar: de muziek stopt
#  D. muziek uit (de titelmuziek-knop): een nieuw gevecht blijft stil; geen paginafouten
#  E. een wilde geomon (het deuntje 'geomon') speelt dezelfde gevechtsmuziek (arena-gevecht.mp3)
# Op de oude versie mislukt A al (geen achtergrond, geen muziek).
# python3 -I proef411.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'aaaaaaaa-0000-4000-8000-000000000411'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
STAND = {'versie': 1, 'geomon': [{'id': 'kA', 'soort': 'kikker', 'level': 5, 'leven': 70}], 'actief': 'kA', 'munten': 10, 'tas': {}}
NU = "async () => (await import('./titelmuziek.js?v=13')).speeltNu()"
KLAAR = "() => !!document.querySelector('.gar [data-knop=opnieuw]') && (document.querySelector('.gar .gmg-tekst')?.textContent || '').includes('wint!')"
START = """async () => { await import('./taal.js').catch(() => {})
    const { maakSoloKanaal } = await import('./solo.js'); const { bot } = await import('./geomonarena.js')
    ;(await import('./geomonarena-ui.js?v=43')).start({ spelKanaal: maakSoloKanaal(bot, 'makkelijk'), benIkSpeler1: true, vriendNaam: '' }) }"""


def tot_einde(q, max_rondes=40):
    for _ in range(max_rondes):
        if q.evaluate(KLAAR): return True
        q.evaluate("() => { const b = document.querySelector('.gar .gmg-knop[data-aanval]:not(:disabled)'); if (b) b.click() }")
        q.wait_for_timeout(700)
    return wacht(q, KLAAR, 8000)


def begin_gevecht(q):
    q.click('.gar [data-knop=vecht]')
    wacht(q, "() => !!document.querySelector('.gar [data-knop=een]')", 4000); q.click('.gar [data-knop=een]')   # 10 dec 2026: 1 tegen 1
    wacht(q, "() => !!document.querySelector('.gar-mon')", 4000)
    q.click('.gar-mon[data-mon=kA]')
    return wacht(q, "() => document.querySelectorAll('.gar .gmg-knop[data-aanval]').length === 3", 6000)


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=360, hoog=740, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: None)
    q = lege_spelpagina(ctx, 'arena')
    geladen = []
    q.on('request', lambda r: geladen.append(r.url.split('/')[-1]) if ('arena-neon.webp' in r.url or 'arena-gevecht.mp3' in r.url) else None)
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", ['fibro_geomon_' + A, STAND])
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [TOKEN, sessie(A)])
    q.mouse.click(5, 5)                   # geluid mag pas na een tik
    q.evaluate(START)

    # ── A ──
    check(wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 6000), 'A: het keuzescherm')
    bg = q.evaluate("() => getComputedStyle(document.getElementById('spelInhoud')).backgroundImage")
    check('arena-neon.webp' in bg, 'A: de arena is de achtergrond van het spel (%s)' % bg[:80])
    q.wait_for_timeout(600)
    check(any('arena-neon.webp' in u for u in geladen), 'A: het plaatje wordt geladen (%s)' % geladen)
    check(q.evaluate(NU) is None, 'A: in het keuzescherm nog geen muziek')

    # ── B ──
    check(begin_gevecht(q), 'B: het gevecht begint')
    veld = q.evaluate("() => { const v = document.querySelector('.gar .gmg-arena'); return [v.dataset.gebied, getComputedStyle(v).backgroundImage] }")
    check(veld[0] == 'arena' and 'arena-neon.webp' in veld[1], 'B: het gevechtsveld toont de arena (%s)' % veld[0])
    check(wacht(q, "async () => (await import('./titelmuziek.js?v=13')).speeltNu() === 'geomonarena'", 4000), 'B: de gevechtsmuziek speelt (%s)' % q.evaluate(NU))
    q.wait_for_timeout(800)
    check(any('arena-gevecht.mp3' in u for u in geladen), 'B: het muziekbestand wordt geladen (%s)' % geladen)

    # ── C ──
    check(tot_einde(q), 'C: het gevecht is klaar')
    check(wacht(q, "async () => (await import('./titelmuziek.js?v=13')).speeltNu() === null", 4000), 'C: na het gevecht stopt de muziek')

    # ── D ──
    q.evaluate("async () => (await import('./titelmuziek.js?v=13')).zetMuziek(false)")
    q.click('.gar [data-knop=opnieuw]')
    wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 5000)
    check(begin_gevecht(q), 'D: een nieuw gevecht begint')
    q.wait_for_timeout(1000)
    check(q.evaluate(NU) is None, 'D: muziek uit = stil gevecht')

    # ── E ──
    q.evaluate("async () => (await import('./titelmuziek.js?v=13')).zetMuziek(true)")
    best = q.evaluate("async () => (await import('./titelmuziek.js?v=13')).DEUNTJES.geomon.bestand || ''")
    check('arena-gevecht.mp3' in best, 'E: het wilde-geomon-deuntje gebruikt de gevechtsmuziek (%s)' % best)
    q.close()
    b.close()

klaar()
