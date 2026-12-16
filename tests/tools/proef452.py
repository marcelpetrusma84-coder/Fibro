# proef452 (16 dec 2026, Marcel: "geomon kan zwaar zijn voor sommige telefoons, zoals de radar"): de radar is lichter.
#  A. stilstaan: de GPS geeft steeds een plek (soms 2 m ernaast), maar de wereld wordt maar één keer getekend
#  B. echt verder lopen (10 m): de wereld wordt opnieuw getekend; op een marker tikken niet
#  C. meer van de kaart binnen (een gebouw erbij): opnieuw getekend
#  D. het kompas (tientallen meldingen): de wereld draait mee, de bewegende laag tekent niet extra
#  E. de lichte stand (onthouden op dit toestel): gewone scherpte, markers zonder schaduw, de laag zuiniger; en
#     een radar die te traag tekent, schakelt zelf over en onthoudt dat
#  F. alle soorten weer tekenen zonder fouten (wolken en mist zijn nu kant-en-klare vlekjes)
#  G. geen paginafouten
# Op de oude versie mislukt A (de wereld werd bij elke plek opnieuw getekend).
# python3 -I proef452.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OPEN = r"""async ([extraGebouw, licht]) => {
  try { if (licht) localStorage.setItem('fibro_geomon_radar_licht', '1'); else localStorage.removeItem('fibro_geomon_radar_licht') } catch (e) {}
  const R = await import('./geomonradarscherm.js?v=11')
  await R.laadTegels()
  // tellen hoe vaak de wereld getekend wordt (tekenWereld begint met clearRect op het doek van de wereld); werkt ook op de oude versie
  window.__tel ||= 0
  if (!window.__geteld) { window.__geteld = 1; const orig = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.parentElement?.classList.contains('gmr-wereld') && !this.canvas.className) window.__tel++; return orig.apply(this, a) } }
  const la = 52.1, lo = 5.1, mLon = 111320 * Math.cos(la * Math.PI / 180)
  const oost = m => lo + m / mLon, noord = m => la + m / 111320
  window.__gebouwen = 4
  const wereld = {
    gebied: (a, b) => (b < oost(-40) ? 'water' : 'stad'), veilig: () => true,
    wegen: () => [{ soort: 2, punten: Float64Array.from([noord(-150), oost(10), noord(150), oost(10)]), vak: [0, 0, 0, 0] }],
    gebouwenKlaar: () => true,
    gebouwen: () => Array.from({ length: window.__gebouwen }, (_, i) => ({ lat: noord(-60 + i * 22), lon: oost(35), b: 10, l: 8, hoek: 0 })),
  }
  document.querySelector('.gmr')?.remove()
  const r = R.openRadarScherm({ wereld, muziek: false, weerOphalen: async () => ({ weer: 'zon', wolken: 60, wind: 10, richting: 240 }) })
  window.__radar = r; window.__plek = (mN, mO) => ({ lat: noord(mN), lon: oost(mO) })
  const sig = [{ id: 's1', soort: 'geomon', lat: noord(30), lon: oost(-10) }]
  window.__sig = sig
  r.werkBij({ pos: __plek(0, 0), gebied: 'stad', signalen: sig, automaten: [] })
  // wachten tot alles er is (de tegels, en in een trage testbrowser misschien de lichte stand): dan staat de teller stil
  const tel = () => window.__tel
  let a = -1
  while (a !== tel()) { a = tel(); await new Promise(z => setTimeout(z, 700)) }
  return a
}"""
GETEKEND = "() => window.__tel"

fouten = []
with sync_playwright() as p:
    b = browser(p); ctx = context(b); pg = nieuwe_pagina(ctx, 'A')
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    pg.goto(BASIS + 'over.html')
    g0 = pg.evaluate(OPEN, [False, False])
    # ── A ── stilstaan
    pg.evaluate("""async () => { for (const [n, o] of [[0, 0], [1, 0], [0, -2], [2, 1], [0, 0]]) {
      __radar.werkBij({ pos: __plek(n, o), gebied: 'stad', signalen: __sig, automaten: [] }); await new Promise(z => setTimeout(z, 50)) } }""")
    check(pg.evaluate(GETEKEND) == g0, 'A: stilstaan (vijf GPS-plekken): de wereld één keer getekend (%s)' % pg.evaluate(GETEKEND))
    check(pg.evaluate("() => document.querySelectorAll('.gmr-marker[data-signaal]').length") == 1, 'A: de marker staat er gewoon')
    # ── B ── verder lopen, en op een marker tikken
    pg.evaluate("() => __radar.werkBij({ pos: __plek(10, 0), gebied: 'stad', signalen: __sig, automaten: [] })")
    check(pg.evaluate(GETEKEND) == g0 + 1, 'B: 10 m verder: opnieuw getekend (%s)' % pg.evaluate(GETEKEND))
    pg.click('.gmr-marker[data-signaal]', force=True)
    pg.evaluate("() => __radar.kies('s1')")
    check(pg.evaluate(GETEKEND) == g0 + 1, 'B: op een marker tikken: niet opnieuw getekend (%s)' % pg.evaluate(GETEKEND))
    check(pg.evaluate("() => document.querySelector('.gmr-paneel').dataset.signaal") == 's1', 'B: het paneel toont het gekozen signaal')
    # ── C ── meer van de kaart
    pg.evaluate("() => { window.__gebouwen = 5; __radar.werkBij({ pos: __plek(10, 0), gebied: 'stad', signalen: __sig, automaten: [] }) }")
    check(pg.evaluate(GETEKEND) == g0 + 2, 'C: een gebouw erbij: opnieuw getekend (%s)' % pg.evaluate(GETEKEND))
    # ── D ── het kompas
    d = pg.evaluate("""async () => { const c = document.querySelector('.gmr-sfeer'); await new Promise(z => setTimeout(z, 500))
      const a = Number(c.dataset.beelden), t0 = performance.now()
      for (let i = 0; i < 60; i++) { const e = new Event('deviceorientationabsolute'); Object.assign(e, { alpha: (360 - 90) % 360, absolute: true }); window.dispatchEvent(e) }
      await new Promise(z => setTimeout(z, 1000))
      return [Number(c.dataset.beelden) - a, performance.now() - t0, +document.querySelector('.gmr').dataset.draai] }""")
    per = d[0] / (d[1] / 1000)
    check(per <= 33, 'D: 60 kompasmeldingen: de laag tekent niet extra (%.1f beelden per seconde)' % per)
    check(80 <= d[2] <= 100, 'D: de wereld draait mee naar het oosten (%s)' % d[2])
    check(pg.evaluate(GETEKEND) == g0 + 2, 'D: draaien tekent de wereld niet opnieuw')
    # ── E ── de lichte stand
    pg.evaluate(OPEN, [False, True])
    e = pg.evaluate("""() => { const g = document.querySelector('.gmr'), c = g.querySelector('.gmr-rond canvas'), m = g.querySelector('.gmr-marker')
      return [g.dataset.licht, g.classList.contains('licht'), c.width, Math.round(g.querySelector('.gmr-rond').getBoundingClientRect().width),
        getComputedStyle(m).filter, g.querySelector('.gmr-sfeer').dataset.zuinig] }""")
    check(e[0] == '1' and e[1], 'E: onthouden: de radar begint licht')
    check(abs(e[2] - e[3]) <= 1, 'E: licht: de wereld op gewone scherpte (%s px voor %s px)' % (e[2], e[3]))
    check(e[4] == 'none', 'E: licht: markers zonder schaduw (%s)' % e[4])
    check(e[5] in ('1', '2'), 'E: licht: de bewegende laag is zuiniger (%s)' % e[5])
    # te traag: na twee trage tekenbeurten vanzelf licht (en onthouden). Een testbrowser zonder grafische kaart is zelf
    # al traag (de wereld duurt er ~250 ms): dan schakelt hij al bij het openen. Anders maken we hem hier nagebootst traag.
    pg.evaluate(OPEN, [False, False])
    t = pg.evaluate("""async () => {
      if (document.querySelector('.gmr').dataset.licht !== '1') {
        const echt = performance.now.bind(performance); let extra = 0
        performance.now = () => echt() + extra
        const R = await import('./geomonradarscherm.js?v=11'), orig = CanvasRenderingContext2D.prototype.clearRect
        CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.parentElement?.classList.contains('gmr-wereld') && !this.canvas.className) extra += R.TRAAG_MS + 50; return orig.apply(this, a) }
        for (const m of [20, 40]) __radar.werkBij({ pos: __plek(m, 0), gebied: 'stad', signalen: __sig, automaten: [] })
        CanvasRenderingContext2D.prototype.clearRect = orig; performance.now = echt
        await new Promise(z => setTimeout(z, 200))
      }
      return [document.querySelector('.gmr').dataset.licht, localStorage.getItem('fibro_geomon_radar_licht')] }""")
    check(t[0] == '1', 'E: twee keer te traag: de radar schakelt zelf naar licht (%s)' % t[0])
    check(t[1] == '1', 'E: en onthoudt dat op dit toestel')
    # ── F ── alle soorten weer
    for w in ['zon', 'bewolkt', 'mist', 'regen', 'sneeuw', 'onweer']:
        k = pg.evaluate("""async (w) => { __radar.sfeer.zet({ weer: { weer: w, wolken: 80, wind: 12, richting: 200 } })
          await new Promise(z => setTimeout(z, 300)); return document.querySelector('.gmr-sfeer').dataset.weer }""", w)
        check(k == w, 'F: %s tekent' % w)
    pg.evaluate("() => localStorage.removeItem('fibro_geomon_radar_licht')")
    # ── G ──
    check(not fouten, 'G: geen paginafouten (%s)' % fouten[:2])
    pg.close(); b.close()
klaar()
