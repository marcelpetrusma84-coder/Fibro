# proef409 (9 dec 2026, Marcel): Geomon - avontuurlijke muziek op de radar (geomonradarscherm.js v13).
#  A. de radar opent met muziek: knop 🔊 in de kop, het deuntje 'geomonradar' speelt en het muziekbestand wordt geladen
#  B. 🔊 uit: 🔇, de muziek stopt, en dat blijft zo als je de radar opnieuw opent (bewaard op dit toestel)
#  C. weer aan; daarna een gevecht (het deuntje 'geomon'): als dat stopt, gaat de radarmuziek vanzelf verder
#  D. sluiten = stil
#  E. openRadarScherm({ muziek: false }) (de demo op de startpagina): geen knop en geen muziek
#  F. de kop past op een telefoon van 360 px (met de extra knop)
# Op de oude versie mislukt A al (geen knop, geen muziek).
# python3 -I proef409.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OPEN = r"""async (muziek) => {
  const R = await import('./geomonradarscherm.js?v=13')
  const la = 52.1, lo = 5.1
  const wereld = { gebied: () => 'stad', veilig: () => true, wegen: () => [], gebouwenKlaar: () => true, gebouwen: () => [] }
  document.querySelector('.gmr')?.remove()
  window.__radar = R.openRadarScherm({ wereld, weerOphalen: async () => null, muziek })
  window.__radar.werkBij({ pos: { lat: la, lon: lo }, gebied: 'stad', signalen: [], automaten: [] })
  return true
}"""
NU = "async () => (await import('./titelmuziek.js?v=13')).speeltNu()"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=360, hoog=640)
    pg = nieuwe_pagina(ctx, 'A')
    geladen = []
    pg.on('request', lambda r: geladen.append(r.url) if 'radar-avontuur.mp3' in r.url else None)
    pg.goto(BASIS + 'over.html')
    pg.click('body')                       # geluid mag pas na een tik

    # ── A ── muziek aan bij het openen
    pg.evaluate(OPEN, True)
    knop = '.gmr [data-knop=muziek]'
    check(pg.locator(knop).count() == 1, 'A: knop muziek in de kop')
    check(pg.get_attribute(knop, 'aria-pressed') == 'true' and '\U0001F50A' in pg.inner_text(knop), 'A: muziek staat aan (🔊)')
    check(pg.evaluate(NU) == 'geomonradar', 'A: het radardeuntje speelt (%s)' % pg.evaluate(NU))
    pg.wait_for_timeout(1000)
    check(len(geladen) > 0, 'A: het muziekbestand wordt geladen (%s)' % geladen[:1])

    # ── B ── uit, en bewaard
    pg.click(knop)
    check(pg.get_attribute(knop, 'aria-pressed') == 'false' and '\U0001F507' in pg.inner_text(knop), 'B: 🔇 na een tik')
    check(pg.evaluate(NU) is None, 'B: de muziek stopt')
    check(pg.evaluate("() => localStorage.getItem('fibro_geomon_radar_muziek')") == 'uit', 'B: bewaard op dit toestel')
    pg.evaluate("() => window.__radar.sluit()")
    pg.evaluate(OPEN, True)
    pg.wait_for_timeout(1800)
    check(pg.get_attribute(knop, 'aria-pressed') == 'false' and pg.evaluate(NU) is None, 'B: opnieuw open: nog steeds stil')

    # ── C ── weer aan, en verder na een gevecht
    pg.click(knop)
    check(pg.evaluate(NU) == 'geomonradar', 'C: weer aan: het radardeuntje speelt')
    pg.evaluate("async () => (await import('./titelmuziek.js?v=13')).speelTitelMuziek('geomon')")
    check(pg.evaluate(NU) == 'geomon', 'C: tijdens een gevecht het gevechtsdeuntje')
    pg.wait_for_timeout(1800)
    check(pg.evaluate(NU) == 'geomon', 'C: de radar onderbreekt het gevecht niet')
    pg.evaluate("async () => (await import('./titelmuziek.js?v=13')).stopTitelMuziek(0.2)")
    check(wacht(pg, "async () => (await import('./titelmuziek.js?v=13')).speeltNu() === 'geomonradar'", 4000), 'C: na het gevecht gaat de radarmuziek verder')

    # ── D ── sluiten
    pg.evaluate("() => window.__radar.sluit()")
    check(pg.evaluate(NU) is None, 'D: dicht = stil')
    pg.wait_for_timeout(1800)
    check(pg.evaluate(NU) is None, 'D: en hij komt niet vanzelf terug')

    # ── E ── de demo: geen muziek
    pg.evaluate(OPEN, False)
    pg.wait_for_timeout(1800)
    check(pg.locator(knop).count() == 0 and pg.evaluate(NU) is None, 'E: muziek: false = geen knop en geen muziek')

    # ── F ── past op 360 px
    pg.evaluate(OPEN, True)
    m = pg.evaluate("""() => { const k = document.querySelector('.gmr-kop'); const r = k.getBoundingClientRect()
      const kn = [...k.children].map(e => e.getBoundingClientRect()); return [r.right, Math.max(...kn.map(x => x.right)), innerWidth, k.scrollWidth - k.clientWidth] }""")
    check(m[1] <= m[0] + 0.5 and m[0] <= m[2] + 0.5 and m[3] <= 0, 'F: de kop past op 360 px (%s)' % m)
    pg.evaluate("() => window.__radar.sluit()")
    b.close()
klaar()
