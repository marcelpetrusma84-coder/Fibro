# proef519 (28 dec 2026, Marcel): HexGP 🏁 de banen in andere landschappen.
#  A. 🗺️ Baan op het startscherm: negen banen; een baan kiezen laadt hem en wordt onthouden
#  B. elke brede baan laadt, zonder de bestanden van de stad, en de automaat rijdt een ronde zonder de rand te raken, over
#     alle checkpoints en in ongeveer de tijd die in hexgl-banen.js staat (par)
#  C. in alle richtingen hard tegen de rand vliegen: je valt nooit van de baan, en één keer botsen kost weinig schild
#  D. een echte race tegen de computer op een brede baan: Go!, rijden, finish; het spookschip is van die baan alleen
#  E. de uitdaging met een tijd gaat naar Neonstad
#  F. samen met een vriend: wie de race kiest, kiest de baan, en de ander krijgt dezelfde
#  G. Engels
# Op de oude versie (alleen de stad) mislukt alles.
# python3 -I proef519.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k): hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
def tekst(q, k): return q.locator('.hx-laag button[data-keus=%s]' % k).text_content()
def geladen(q): return wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000)

# stap voor stap rijden zonder te tekenen: een ronde met de automaat, en daarna tegen de rand
RIJ = """async baan => {
  const h = window.__hexgl.hexGL(), H = window.__hexgl.H, B = await import('./hexgl-banen.js?v=1'), R = await import('./hexgl-race.js?v=1')
  const l = B.LIJN, c = h.components.shipControls, uit = { half: l[0][3], stad: Object.keys(h.track.lib.data.geometries).some(k => /^(bonus[.]base|track[.]cityscape)$/.test(k)), huizen: h.track.gebouwen || null }
  h.active = false; const geluid = bkcore.Audio.play; bkcore.Audio.play = () => {}
  h.difficulty = 0; h.tweakShipControls(); h.basisSchip = null
  const oud = h.gameplay, race = R.maakRace(h, { computers: 1, powerups: false }); race.automaat(true)
  c.reset(h.track.spawn, h.track.spawnRotation); race.reset()
  h.gameplay = { step: 4, timer: { time: { elapsed: 0 } }, update() {} }
  let k = 0, bots = 0, cps = [], ik = race.schepen[0]
  for (; k < 6000 && ik.ronde < 1; k++) {
    h.gameplay.timer.time.elapsed = k * 16.667; c.active = true; c.update(1); race.update(1)
    if (c.collision.left || c.collision.right || c.collision.front) bots++
    const p = c.collisionMap.getPixel(Math.round(1024 + c.dummy.position.x * 2048 / 6000), Math.round(1024 + c.dummy.position.z * 2048 / 6000))
    if (p.r === 255 && p.g === 255 && p.b < 250 && cps[cps.length - 1] !== p.b) cps.push(p.b)
  }
  uit.ms = Math.round(k * 16.667); uit.par = B.baanVan(baan).par[0]; uit.bots = bots; uit.cps = cps.join(''); race.stop()
  h.difficulty = 1; h.tweakShipControls(); uit.val = 0; uit.schild = 1; uit.ver = 0
  for (let i = 5; i < l.length; i += 90) for (let a = 0; a < 12; a++) {
    const P = H.terugPlek(l, i, 0); let y = P.yaw + a * Math.PI / 6 + 0.01; while (y > Math.PI) y -= 2 * Math.PI
    c.reset(new THREE.Vector3(P.x, P.y, P.z), new THREE.Vector3(0, H.yawNaarDraai(y), 0)); c.active = true; c.speed = c.maxSpeed; c.auto = { steer: 0, gas: true, left: false, right: false }
    for (let s = 0; s < 150 && !c.falling; s++) { c.update(1); const p = c.dummy.position; uit.ver = Math.max(uit.ver, Math.min(...[l, B.zijwegVan(baan)].filter(Boolean).map(w => { const q = w[H.dichtstbij(w, p.x, p.z)]; return Math.hypot(q[0] - p.x, q[2] - p.z) - q[3] }))) }
    if (c.falling || c.destroyed) uit.val++
    uit.schild = Math.min(uit.schild, c.shield)
  }
  c.falling = false; c.auto = null; h.gameplay = oud; bkcore.Audio.play = geluid
  return uit }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 640, 360, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => { localStorage.removeItem('fibro_hexgl_baan'); localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0, klasse: 0 })) }")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        # ── A ──
        check(wacht(q, "() => window.__hexgl", 10000) and q.evaluate("() => window.__hexgl.baan()") == 'stad', 'A begin: Neonstad')
        knop(q, 'sprint'); q.locator('[data-keus=hangar-kies]').click()   # 29 dec 2026: eerst de spelsoort, dan het voertuig, dan de baan
        check(keuzes(q) == ['baan-stad', 'baan-woestijn', 'baan-ijs', 'baan-jungle', 'baan-vulkaan', 'baan-strand', 'baan-maan', 'baan-mars', 'baan-station', 'terug'] and '✓' in tekst(q, 'baan-stad'), 'A negen banen: %s' % keuzes(q))
        knop(q, 'baan-woestijn')
        check(q.evaluate("() => localStorage.getItem('fibro_hexgl_baan')") == 'woestijn', 'A gekozen en onthouden')
        check(geladen(q) and q.evaluate("() => window.__hexgl.hexGL().track.name") == 'woestijn', 'A de woestijn is geladen')
        check(wacht(q, "() => window.__hexgl.toestand() === 'race'", 10000), 'A en dan begint de race vanzelf'); q.evaluate("() => window.__hexgl.naarMenu()")
        # ── B en C ──
        for baan in ['stad', 'woestijn', 'ijs', 'jungle', 'vulkaan', 'strand', 'maan', 'mars', 'station']:
            q.evaluate("b => window.__hexgl.wisselBaan(b)", baan)
            if not check(geladen(q) and q.evaluate("() => window.__hexgl.hexGL().track.name") == {'stad': 'Cityscape'}.get(baan, baan), 'B %s: geladen' % baan): continue
            r = q.evaluate(RIJ, baan)
            check(r['half'] >= 80 and not r['stad'], 'B %s: breed (%s), zonder de oude smalle weg te laden' % (baan, r['half']))
            check(r['bots'] == 0 and r['cps'] in ('012', '0120') and abs(r['ms'] - r['par']) < 2500, 'B %s: een ronde zonder botsing (%s, par %s, checkpoints %s)' % (baan, r['ms'], r['par'], r['cps']))
            if baan == 'stad':   # 29 dec 2026: Neonstad is ook breed; de gebouwen staan er niet op
                check(len(r['huizen']) == 8 and q.evaluate("h => import('./hexgl-banen.js?v=1').then(B => h.every(b => B.LIJN.every(p => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[1]), Math.max(b[2] - p[2], 0, p[2] - b[3])) > p[3] + 30)))", r['huizen']), 'B stad: alle acht gebouwen staan naast de weg')
            check(r['val'] == 0 and r['ver'] < 25 and r['schild'] > 0.7, 'C %s: nooit van de baan (%s), botsen kost weinig schild (%.2f)' % (baan, r['val'], r['schild']))
        # ── D ──
        q.evaluate("() => window.__hexgl.wisselBaan('jungle')"); geladen(q); q.evaluate("() => window.__hexgl.naarMenu()")
        knop(q, 'computer'); knop(q, 'normaal'); knop(q, 'aantal-3'); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 25000), 'D Go! in de jungle tegen drie schepen')
        voor = q.evaluate("() => { window.__hexgl.hexGL().versnel = 4; window.__hexgl.race().automaat(true); return window.__hexgl.race().schepen[0].index }")
        check(wacht(q, "() => window.__hexgl.race().schepen.every(s => s.index > 40 && s.ctrl.speed > 1)", 25000), 'D iedereen rijdt')
        q.evaluate("() => window.__hexgl.naarMenu()")
        knop(q, 'sprint'); hexgp_door(q); wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 25000); q.keyboard.down('ArrowUp'); wacht(q, "() => window.__hexgl.opnemer().aantal() > 12", 10000); q.keyboard.up('ArrowUp')
        q.evaluate("() => window.__hexgl.einde(48000, true, 1)")
        t = q.locator('.hx-laag p').text_content()
        verwacht = round(5e8 / (48000 / (52600 / 74000)))
        check('{:,}'.format(verwacht).replace(',', '.') in t, 'D de punten eerlijk omgerekend (%s in: %s)' % (verwacht, t.replace('\n', ' / ')))
        check(q.evaluate("() => [!!localStorage.getItem('fibro_hexgl_spook_jungle'), !!localStorage.getItem('fibro_hexgl_spook'), !!window.__hexgl.spoken().eigen['1']]") == [True, False, True], 'D het spookschip is van de jungle')
        q.evaluate("() => { window.__hexgl.naarMenu(); window.__hexgl.wisselBaan('ijs') }")
        check(not q.evaluate("() => !!window.__hexgl.spoken().eigen['1']"), 'D op het ijs heb je nog geen spookschip')
        # ── E ──
        q.evaluate("() => { for (let d = 1; d < 29; d++) { window.__hexglDatum = '2026-03-' + String(d).padStart(2, '0'); if (window.__hexgl.uitdaging().soort === 'tijd') break } window.__hexgl.naarMenu() }")
        check('(Neonstad)' in q.locator('.hx-laag p').text_content(), 'E de uitdaging zegt op welke baan')
        knop(q, 'dag'); knop(q, 'doen'); hexgp_door(q)
        check(q.evaluate("() => window.__hexgl.baan()") == 'stad' and geladen(q) and wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000) and q.evaluate("() => window.__hexgl.hexGL().track.name") == 'Cityscape', 'E ▶ de uitdaging rijdt op Neonstad')
        ctx.close()
        # ── F ──
        ctx = context(b, 480, 270, has_touch=True)
        q1 = lege_spelpagina(ctx, 'speler1'); q2 = lege_spelpagina(ctx, 'speler2')
        q1.evaluate("() => localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0, klasse: 0 }))")
        start_spel(q1, 'hexgl-ui.js', {'kanaal': [1, 'hx519'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(q2, 'hexgl-ui.js', {'kanaal': [2, 'hx519'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        geladen(q1); geladen(q2)
        check('sprint' not in keuzes(q2) and 'voertuig' in keuzes(q2), 'F Tijn kiest wel een voertuig, geen baan')
        knop(q1, 'sprint'); hexgp_door(q1, 'strand')
        check(wacht(q1, "() => window.__hexgl.toestand() === 'race'", 90000) and wacht(q2, "() => window.__hexgl.toestand() === 'race'", 30000), 'F allebei racen')
        check([x.evaluate("() => window.__hexgl.hexGL().track.name") for x in (q1, q2)] == ['strand', 'strand'], 'F allebei op Koraalbaai')
        # ── G ──
        en = q1.evaluate("() => ['Koraalbaai', 'Kies een baan', 'Negen banen, elk in een ander landschap'].map(z => (window.FIBRO_EN || {})[z])")
        check(en == ['Coral Bay', 'Choose a track', 'Nine tracks, each in a different landscape'], 'G Engels (%s)' % en)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
