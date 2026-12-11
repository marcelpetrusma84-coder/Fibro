# proef423 (11 dec 2026, Marcel: "performance test set"): hoe snel en hoe zwaar openen Home en de startpagina?
# Een echte Chrome (telefoonmaat) opent de pagina met een nagemaakte server en meet met de eigen klokken van de browser
# (Performance API). De grenzen zijn ruim, zodat een drukke computer bij GitHub niet zomaar rood geeft; ze vangen wel
# een echte verslechtering (een plaatje van 2 MB erbij, een bibliotheek die te vroeg laadt, seconden aan rekenwerk).
#  A. Home (index.html, ingelogd): klaar met tekenen (DOMContentLoaded) binnen 3 s en helemaal geladen binnen 8 s
#  B. Home haalt bij het openen hoogstens 2,5 MB en 250 bestanden op (11 dec 2026: 1,3 MB, 101 bestanden)
#  C. Home laadt bij het openen geen grote bibliotheken (Phaser, Mediabunny, lame, Stockfish, jsQR, de knipper) en
#     geen plaatjes van Koningsjacht of de schaakkamer
#  D. Home: samen hoogstens 2 s aan "lange taken" (rekenwerk dat het scherm laat haperen, elk > 50 ms)
#  E. de startpagina (login.html, stekky.online): klaar binnen 3 s, hoogstens 4 MB (11 dec 2026: 2 MB, met filmpjes)
#  F. Koningsjacht: een potje beginnen haalt hoogstens 1,5 MB aan plaatjes van de tafel, pul en kaarsen op, en geen
#     enkele PNG meer (11 dec 2026: WebP, eerst 2 tot 2,6 MB per plaatje; op de oude versie mislukt F)
#  G. geen paginafouten
# De gemeten getallen staan in de uitvoer; zo zie je ook of het langzaam slechter wordt.
# python3 -I proef423.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000423'
ZWAAR = ('phaser.min.js', 'mediabunny.js', 'lame.min.js', 'stockfish', 'jsQR.js', 'vision_bundle', 'vision_wasm',
         'interactive_segmentation', '/assets/koningsjacht/', '/assets/chess/')

LANGE_TAKEN = """
window.__lang = 0
try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lang += e.duration })
  .observe({ type: 'longtask', buffered: true }) } catch (e) {}
"""

METEN = """() => {
  const n = performance.getEntriesByType('navigation')[0] || {}
  const bronnen = performance.getEntriesByType('resource')
  let bytes = n.encodedBodySize || 0
  for (const b of bronnen) bytes += b.encodedBodySize || b.transferSize || 0
  return { dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0),
           bytes, aantal: bronnen.length + 1, lang: Math.round(window.__lang || 0),
           namen: bronnen.map(b => b.name) }
}"""


def meet(pg, adres, klaar_js):
    pg.goto(BASIS + adres)
    check(wacht(pg, klaar_js, 15000), '%s is open' % adres)
    wacht(pg, "() => document.readyState === 'complete'", 15000)
    pg.wait_for_timeout(2500)  # wat er vlak na het openen nog binnenkomt, telt mee
    m = pg.evaluate(METEN)
    print('     %s: DOMContentLoaded %d ms, geladen %d ms, %d bestanden, %d KB, lange taken %d ms'
          % (adres, m['dcl'], m['load'], m['aantal'], m['bytes'] // 1024, m['lang']))
    return m


with sync_playwright() as p:
    b = browser(p)

    # A-D: Home, ingelogd
    S = sessie(UID)
    ctx = context(b)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(LANGE_TAKEN)
    inloggen(ctx, S)
    pg = nieuwe_pagina(ctx, 'Home')
    m = meet(pg, 'index.html', "() => !!document.getElementById('heroAvatar')")
    check(0 < m['dcl'] <= 3000, 'A: Home is klaar met tekenen binnen 3 s (%d ms)' % m['dcl'])
    check(0 < m['load'] <= 8000, 'A: Home is helemaal geladen binnen 8 s (%d ms)' % m['load'])
    check(m['bytes'] <= 2.5 * 1024 * 1024, 'B: Home haalt hoogstens 2,5 MB op (%d KB)' % (m['bytes'] // 1024))
    check(m['aantal'] <= 250, 'B: Home haalt hoogstens 250 bestanden op (%d)' % m['aantal'])
    zwaar = [n for n in m['namen'] if any(z in n for z in ZWAAR)]
    check(not zwaar, 'C: geen grote bibliotheken of spelplaatjes bij het openen van Home (%s)' % zwaar[:3])
    check(m['lang'] <= 2000, 'D: hoogstens 2 s aan lange taken op Home (%d ms)' % m['lang'])
    ctx.close()

    # E: de startpagina (niet ingelogd)
    ctx = context(b)
    nep_supabase(ctx, lambda route, u, body: None)
    ctx.add_init_script(LANGE_TAKEN)
    inloggen(ctx, None)
    pg = nieuwe_pagina(ctx, 'Start')
    m = meet(pg, 'login.html', "() => document.readyState !== 'loading'")
    check(0 < m['dcl'] <= 3000, 'E: de startpagina is klaar met tekenen binnen 3 s (%d ms)' % m['dcl'])
    check(m['bytes'] <= 4 * 1024 * 1024, 'E: de startpagina haalt hoogstens 4 MB op (%d KB)' % (m['bytes'] // 1024))
    zwaar = [n for n in m['namen'] if any(z in n for z in ZWAAR[:8])]
    check(not zwaar, 'E: de startpagina laadt geen grote bibliotheken (%s)' % zwaar[:3])
    ctx.close()

    # F: Koningsjacht
    ctx = context(b, reduced_motion='reduce')
    nep_supabase(ctx, lambda route, u, body: None)
    inloggen(ctx, None)
    pg = nieuwe_pagina(ctx, 'Koningsjacht')
    pg.goto(BASIS + 'spel.html?spel=koningsjacht&titel=1')
    check(wacht(pg, "() => !!document.querySelector('.kj-niveau')", 15000), 'F: Koningsjacht is open')
    pg.click('.kj-niveau')
    check(wacht(pg, "() => !!document.querySelector('.kj-scene-decor') && getComputedStyle(document.querySelector('.kj-scene-decor')).backgroundImage !== 'none'", 15000), 'F: de tafel staat er')
    pg.wait_for_timeout(2500)
    plaatjes = pg.evaluate("""() => performance.getEntriesByType('resource').filter(b => b.name.includes('/assets/koningsjacht/'))
        .map(b => ({ naam: b.name.split('/').pop().split('?')[0], kb: Math.round((b.encodedBodySize || b.transferSize || 0) / 1024) }))""")
    totaal = sum(x['kb'] for x in plaatjes)
    print('     koningsjacht: %s' % ', '.join('%s %d KB' % (x['naam'], x['kb']) for x in plaatjes))
    check(plaatjes and totaal <= 1536, 'F: een potje Koningsjacht haalt hoogstens 1,5 MB aan plaatjes op (%d KB)' % totaal)
    check(not [x for x in plaatjes if x['naam'].endswith('.png')], 'F: geen PNG-plaatjes meer (%s)' % [x['naam'] for x in plaatjes if x['naam'].endswith('.png')])
    ctx.close()
    b.close()

klaar()  # G
