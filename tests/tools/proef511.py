# proef511 (27 dec 2026, Marcel: "Kan je kijken of er bugs zitten in de spellen die ik deze week heb toegevoegd?"):
#  A. Patience: een tweede vinger laat geen kaart zweven; ↻ Nieuw tijdens het winstfeest geeft een schoon nieuw spel
#  B. Elematter: de knoppen van een toren blijven staan als er scherven bij komen (je tik ging verloren)
#  C. 2048: de uitslag komt niet meer over een nieuw spel heen
#  D. de spelregels zijn van boven tot onder te lezen op kleine schermen (Patience, Elematter, 2048, Torenbouw)
#  E. Sudoku liggend: alle cijfers en knoppen op het scherm; staand blijft het zoals het was
#  F. Tanks: Escape sluit "Beurt voor …" niet
#  G. Stekstad: Cijfers open = geen bouwstrook of regel eroverheen; HexGP in het Engels: KM/H
# Op de oude versie mislukken A t/m G.
# python3 -I proef511.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def zeg(wat, ok, info=''): check(bool(ok), wat + (' ' + info if info and not ok else ''))
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/511-' + n + '.png')
WINST = """() => { const s = __patience.P.nieuwSpel('makkelijk'), v = ['A','2','3','4','5','6','7','8','9','10','B','V','H']
  s.eind = ['h','r','k','s'].map(k => v.map(x => k + x)); s.eind[3].pop(); s.rijen = [[{ id: 'sH', open: true }], [], [], [], [], [], []]
  s.stapel = []; s.open = []; s.tijd = 50; __patience.zetSpel(s); __patience.zet({ plek: 'rij', rij: 0, index: 0 }, { plek: 'eind', e: 3 }) }"""
# is een knop of kop helemaal te zien (na scrollen) en te raken?
RAAK = """async e => { e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 120)); const r = e.getBoundingClientRect()
  const m = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= -1 && r.bottom <= innerHeight + 1 && !!m && (e.contains(m) || m.contains(e)) }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        def op(spel, w=360, h=640, ms=1000):
            ctx = context(b, w, h, has_touch=True); q = lege_spelpagina(ctx, spel)
            start_spel(q, spel + '-ui.js', {'solo': 'record:0'}); q.wait_for_timeout(ms); return ctx, q

        # A. Patience
        ctx, q = op('patience'); q.locator('.pa-laag button').filter(has_text='Makkelijk').click(); q.wait_for_timeout(500)
        (ax, ay), (bx, by) = q.evaluate("() => [2, 5].map(r => { const k = __patience.kaart(__patience.spel().rijen[r].at(-1).id).getBoundingClientRect(); return [k.x + k.width / 2, k.y + k.height / 2] })")
        c = ctx.new_cdp_session(q)
        def vingers(soort, *l): c.send('Input.dispatchTouchEvent', {'type': soort, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in l]})
        vingers('touchStart', (1, ax, ay)); vingers('touchMove', (1, ax + 30, ay + 40)); vingers('touchStart', (1, ax + 30, ay + 40), (2, bx, by))
        vingers('touchMove', (1, ax + 30, ay + 40), (2, bx + 30, by + 30)); vingers('touchEnd', (1, ax + 30, ay + 40)); vingers('touchEnd'); q.wait_for_timeout(500)
        zeg('A patience: na twee vingers zweeft er geen kaart', q.locator('.pa-kaart.sleep').count() == 0)
        q.evaluate(WINST); q.wait_for_timeout(400); q.evaluate("() => document.querySelector('.pa-nieuw').click()"); q.wait_for_timeout(200)
        q.locator('.pa-laag button').filter(has_text='Makkelijk').click(); q.wait_for_timeout(3500)
        r = q.evaluate("() => [getComputedStyle(document.querySelector('.pa-laag')).display, __patience.spel().gewonnen, [...document.querySelectorAll('.pa-kaart')].filter(e => e.style.opacity === '0.15').length]")
        zeg('A patience: nieuw spel tijdens het winstfeest is schoon', r == ['none', False, 0], str(r)); ctx.close()

        # B. Elematter
        ctx, q = op('elematter'); q.locator('.elw-laag button').first.click(); q.wait_for_timeout(200)
        r = q.evaluate("""async () => { const g = __elematter, s = g.spel(), w = ms => new Promise(r => setTimeout(r, ms)); s.scherven = 1e6
          for (let i = 0; i < 6; i++) g.E.botZet(s); const t = s.torens[0]; g.open(t.k, t.r); await w(100)
          const knop = document.querySelector('.elw-verkoop'); g.E.startStop(s)
          for (let i = 0; i < 8; i++) { s.scherven += 5; await w(80) }
          return [!!knop, !!knop && knop.isConnected] }""")
        zeg('B elematter: de knop blijft staan als er scherven bij komen', r == [True, True], str(r))
        r = q.evaluate("""async () => { const g = __elematter, s = g.spel(), w = ms => new Promise(r => setTimeout(r, ms)), tekst = () => [...document.querySelectorAll('.elw button')].filter(b => b.offsetParent && b.disabled).length
          const rijk = tekst(); s.scherven = 0; await w(300); return [rijk, tekst()] }""")
        zeg('B elematter: te weinig scherven is nog steeds te zien', r[1] > r[0], str(r)); ctx.close()

        # C. 2048
        ctx, q = op('tegels2048')
        q.evaluate("() => { __tegels2048.zet({ bord: [[2,4,8,16],[32,64,128,256],[512,1024,2,4],[8,16,32,32]], punten: 500, zetten: 9, doorspelen: true, gewonnen: true }); for (const r of ['onder','links','boven','rechts']) __tegels2048.schuif(r) }")
        over = q.evaluate("() => __tegels2048.spel().over"); q.locator('.t48-opnieuw').click(); q.wait_for_timeout(900)
        zeg('C 2048: geen uitslag over het nieuwe spel', over and q.evaluate("() => getComputedStyle(document.querySelector('.t48-laag')).display") == 'none'); ctx.close()

        # D. spelregels
        for spel in ('patience', 'elematter', 'tegels2048', 'torenbouw'):
            for w, h in ((320, 568), (740, 360)):
                ctx, q = op(spel, w, h, 2500 if spel == 'torenbouw' else 1000)
                q.evaluate("() => [...document.querySelectorAll('button')].find(b => b.offsetParent && /❓|Spelregels/.test(b.textContent)).click()"); q.wait_for_timeout(300)
                kop = q.locator('h2').filter(has_text='Spelregels').first.evaluate_handle('e => e')
                laatste = q.evaluate_handle("() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.closest('.rij')).pop()")
                zeg('D %s %dx%d: spelregels helemaal te lezen' % (spel, w, h), q.evaluate(RAAK, kop) and q.evaluate(RAAK, laatste)); ctx.close()

        # E. Sudoku
        for w, h in ((740, 360), (844, 390), (1024, 768), (360, 640), (320, 568)):
            ctx, q = op('sudoku', w, h); q.locator('.sdk-laag button').filter(has_text='Makkelijk').click(); q.wait_for_timeout(900)
            r = q.evaluate("""() => { const b = [...document.querySelectorAll('.sdk-pad button, .sdk-acties button')].filter(e => e.offsetParent), bord = document.querySelector('.sdk-bord').getBoundingClientRect()
              return [b.length, b.filter(e => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < 0 || r.height < 28 || (r.left < bord.right - 1 && r.top < bord.bottom - 1 && r.bottom > bord.top + 1 && r.right > bord.left + 1) }).length, Math.round(bord.width)] }""")
            zeg('E sudoku %dx%d: bord en knoppen passen' % (w, h), r[0] >= 10 and r[1] == 0 and r[2] >= 200, str(r)); foto(q, 'sudoku-%d' % w); ctx.close()

        # F. Tanks
        ctx, q = op('tanks')
        q.evaluate("async () => { __tanks.nieuw(0, 'normaal', false); await new Promise(r => setTimeout(r, 1000)); __tanks.eindeBeurt() }")
        q.wait_for_timeout(1200); zie = "() => { const k = document.querySelector('.tk-laag [data-keus=ikbener]'); return !!k && !!k.offsetParent }"
        eerst = q.evaluate(zie); q.keyboard.press('Escape'); q.wait_for_timeout(200)
        zeg('F tanks: Escape laat "Beurt voor …" staan', eerst and q.evaluate(zie), str(eerst)); ctx.close()

        # G. Stekstad en HexGP
        ctx, q = op('isocity'); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
        q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click(); f = q.frames[-1]
        f.get_by_text('Geen tips meer').click(); f.locator('[data-menu=bouw]').tap(); f.locator('[data-gereed=tree]').tap()
        voor = f.locator('.sm-regels').count(); f.locator('[data-menu=stad]').tap(); f.locator('[data-scherm=statistics]').tap(); q.wait_for_timeout(700)
        zeg('G stekstad: niets over het scherm Cijfers', voor == 1 and f.locator('.sm-bouw, .sm-regels').count() == 0); foto(q, 'stekstad'); ctx.close()
        ctx = context(b, 360, 640); q = lege_spelpagina(ctx, 'hexgl')
        q.evaluate("() => { window.T = (s, v) => s === 'KM/U' ? 'KM/H' : String(s).replace(/\\{(\\w+)\\}/g, (m, k) => v && k in v ? v[k] : m) }")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); q.wait_for_timeout(1500)
        zeg('G hexgp: KM/U gaat door de vertaling', q.evaluate("() => document.querySelector('.hx-neon .snel small').textContent") == 'KM/H'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
