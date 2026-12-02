# proef386 (3 dec 2026, Marcel): twee bouwstenen uit Geomon, los gebruikt (overgang.js, plaatjevlakken.js).
#  A. speelOvergang lang: knippert, roept klaar() pas na ~860 ms aan, en ruimt zichzelf op; kort: klaar na ~160 ms
#  B. maakPlaatje + vlak: de tekening als achtergrond, zo groot als past op 360 x 640, en een knop precies op de plek
#     die je in procenten opgeeft (en hij is te tikken)
# Op de oude versie mislukt alles (de bestanden bestonden nog niet).
# python3 -I proef386.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=360, hoog=640)
    pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'over.html')

    # ── A ── de overgang
    r = pg.evaluate("""async () => {
      const O = await import('./overgang.js?v=1')
      const t0 = performance.now(); let klaarNa = 0
      const f = O.speelOvergang(() => { klaarNa = performance.now() - t0 })
      const er = !!document.querySelector('.sk-overgang[data-overgang=lang]'), stijl = !!document.getElementById('sk-overgang-stijl')
      const anim = getComputedStyle(f).animationName
      await new Promise(r => setTimeout(r, 400)); const teVroeg = klaarNa
      await new Promise(r => setTimeout(r, 900))
      const weg = !document.querySelector('.sk-overgang')
      const t1 = performance.now(); let kort = 0
      O.speelOvergang(() => { kort = performance.now() - t1 }, { kort: true, klasse: 'mijn' })
      const kortEr = !!document.querySelector('.sk-overgang.mijn[data-overgang=kort]')
      await new Promise(r => setTimeout(r, 450))
      return { er, stijl, anim, teVroeg, klaarNa: Math.round(klaarNa), weg, kortEr, kort: Math.round(kort), kortWeg: !document.querySelector('.sk-overgang') }
    }""")
    check(r['er'] and r['stijl'] and r['anim'] == 'sk-ov-flits', 'A: de lange overgang knippert (%s)' % r)
    check(r['teVroeg'] == 0 and 800 <= r['klaarNa'] <= 1100, 'A: klaar() pas na ~860 ms (%s)' % r['klaarNa'])
    check(r['weg'], 'A: daarna is hij weg')
    check(r['kortEr'] and 120 <= r['kort'] <= 400 and r['kortWeg'], 'A: kort: één flits, klaar na ~160 ms, eigen klasse (%s)' % r)

    # ── B ── een getekend plaatje met een knop erop
    r = pg.evaluate("""async () => {
      const P = await import('./plaatjevlakken.js?v=1')
      const kast = P.maakPlaatje({ plaatje: './assets/geomon/automaat-zorg.webp?v=1', r: 1.9274 })
      Object.assign(kast.style, { position: 'fixed', left: '10px', top: '10px', zIndex: 99999 })
      const knop = P.vlak(document.createElement('button'), [27.5, 83.6, 45, 5.9]); knop.textContent = 'Sluiten'
      window.__getikt = 0; knop.onclick = () => window.__getikt++
      kast.append(knop); document.body.append(kast)
      await new Promise(r => setTimeout(r, 50))
      const k = kast.getBoundingClientRect(), b = knop.getBoundingClientRect()
      const plaatje = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = getComputedStyle(kast).backgroundImage.slice(5, -2) })
      return { breed: k.width, hoog: k.height, links: (b.left - k.left) / k.width * 100, boven: (b.top - k.top) / k.height * 100,
               kb: b.width / k.width * 100, kh: b.height / k.height * 100, plaatje, x: b.left + b.width / 2, y: b.top + b.height / 2 }
    }""")
    check(r['plaatje'] > 100, 'B: de tekening is de achtergrond')
    check(r['hoog'] <= 640 * 0.88 + 1 and r['breed'] <= 360 * 0.92 + 1 and abs(r['hoog'] / r['breed'] - 1.9274) < 0.02, 'B: zo groot als past, in de goede verhouding (%dx%d)' % (r['breed'], r['hoog']))
    check(abs(r['links'] - 27.5) < 0.5 and abs(r['boven'] - 83.6) < 0.5 and abs(r['kb'] - 45) < 0.5 and abs(r['kh'] - 5.9) < 0.5, 'B: de knop staat precies op de plek (%s)' % r)
    pg.mouse.click(r['x'], r['y'])
    check(pg.evaluate("() => window.__getikt") == 1, 'B: tikken op die plek drukt de knop in')
    ctx.close()
    b.close()

klaar()
