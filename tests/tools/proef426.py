# proef426 (11 dec 2026, Marcel): de portier (service-worker.js) bewaart Geomon-plaatjes en -geluiden op de telefoon.
#  A. met de echte portier: een gevechtsachtergrond, een arenaveld, een geomon-plaatje en een dierengeluid komen na één
#     keer laden in de mediakast (fibro-media-...)
#  B. zonder internet laden ze nog steeds (uit de kast), en een plaatje zonder ?v= of de kaart komt er niet in
#  C. een nieuwe versie (?v=99) vervangt de oude in de kast (de oude gaat eruit)
# Op de oude versie mislukt A (Geomon kwam niet in de kast).
# python3 -I proef426.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

LAAD = """async lijst => { const r = []; for (const a of lijst) { try { const x = await fetch(a); r.push(x.ok) } catch (e) { r.push(false) } } return r }"""
IN_KAST = """async () => { const k = (await caches.keys()).find(n => /^fibro-media-/.test(n)); if (!k) return []
  return (await (await caches.open(k)).keys()).map(r => r.url.split('/Fibro/')[1]) }"""
BESTANDEN = ['assets/geomon/veld/bos-nacht.webp?v=2', 'assets/geomon/arena-neon.webp?v=1', 'assets/geomon/beer-voor.webp?v=1', 'assets/geomon/geluid/beer.mp3?v=1']
NIET = ['assets/geomon/beer-voor.webp', 'assets/geomon/LEESMIJ.md']

with sync_playwright() as p:
    b = browser(p)
    ctx = b.new_context(service_workers='allow')
    pg = ctx.new_page()
    pg.goto(BASIS + 'over.html')
    pg.evaluate("async () => { await navigator.serviceWorker.register('./service-worker.js'); await navigator.serviceWorker.ready }")
    pg.reload(); pg.wait_for_function("() => !!navigator.serviceWorker.controller", timeout=10000)
    # ── A ──
    ok = pg.evaluate(LAAD, BESTANDEN + NIET)
    pg.wait_for_timeout(500)
    kast = pg.evaluate(IN_KAST)
    check(all(ok), 'A: alles laadt (%s)' % ok)
    check(all(a in kast for a in BESTANDEN), 'A: achtergrond, arenaveld, geomon en geluid staan in de mediakast (%s)' % [a for a in kast if 'geomon' in a])
    # ── B ──
    ctx.set_offline(True)
    weg = pg.evaluate(LAAD, BESTANDEN)
    check(all(weg), 'B: zonder internet laden ze nog steeds (%s)' % weg)
    ctx.set_offline(False)
    check(not any(a in kast for a in NIET), 'B: zonder ?v= of geen plaatje: niet in de kast')
    # ── C ──
    pg.evaluate(LAAD, ['assets/geomon/arena-neon.webp?v=99']); pg.wait_for_timeout(500)
    kast = pg.evaluate(IN_KAST)
    check('assets/geomon/arena-neon.webp?v=99' in kast and 'assets/geomon/arena-neon.webp?v=1' not in kast, 'C: de nieuwe versie vervangt de oude (%s)' % [a for a in kast if 'neon' in a])
    b.close()
klaar()
