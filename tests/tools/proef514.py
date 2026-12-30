# proef514 (27 dec 2026, Marcel: "Ik vind dat iedere stad zijn echte weer moet hebben net als in het echte leven"): het weer
# in Citera 🏙️ (stadsweer.js, tests/gen/isocity/weer.tsx, isocity-ui.js).
#  A. zonder plaats: het weer van het spel, met een knopje; tik erop = uitleg en je plaats kiezen
#  B. plaats gekozen: het echte weer van dat KNMI-station (regen, 6 graden), ook na opnieuw openen
#  C. doorspoelen = weer van het spel; terug naar gewoon = het echte weer
#  D. sneeuw: het gras wordt wit; hitte: meer geld; mist: geen vliegtuigen; onweer: een inslag
#  E. uitzetten; Engels; alles past op 360 breed en liggend
#  F. op bezoek: het weer van de vriend, zonder zijn plaats
# Op de oude versie (zonder weer) mislukt alles.
# python3 -I proef514.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/514-' + n + '.png')
STATIONS = """s => localStorage.setItem('fibro_weerdata', JSON.stringify({ tijd: Date.now(), stations: [
  { id: 'a', naam: 'De Bilt', lat: 52.1, lon: 5.2, wolken: 8, wind: 4, richting: 200, ...s }, { id: 'b', naam: 'Arcen', lat: 51.5, lon: 6.2, t: 15, wolken: 0, wind: 2 }] }))"""
REGEN = {'t': 6.2, 'regen': 1.1}
NU = "() => { const w = __weer.nu(); return w && [w.soort, w.t, w.echt] }"
laag = lambda q: q.evaluate("() => { const l = document.querySelector('.stk .sl-laag'); return l && l.style.display === 'flex' ? l.innerText : '' }")
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]

try:
    with sync_playwright() as p:
        b = browser(p)
        def open_(ctx, weer, start=True, extra=None):
            q = lege_spelpagina(ctx, 'weer'); q.evaluate("() => { window.__stekstadTest = 1 }"); q.evaluate(STATIONS, weer)
            if extra: q.evaluate(extra)
            start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
            if q.locator('[data-keus=begin]').count(): q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click()
            else: q.locator('[data-keus=verder]').click()
            return q, venster(q)
        KEUS = "() => localStorage.setItem('fibro_isocity_weer', JSON.stringify({ station: 'a', naam: 'De Bilt' }))"

        # ── A ──
        ctx = context(b, 360, 640, has_touch=True); q, f = open_(ctx, REGEN)
        f.locator('.su-dicht').click(timeout=15000)
        check(wacht(f, "() => __weer.nu() && !__weer.nu().echt", 8000), 'A zonder plaats: het weer van het spel')
        q.wait_for_timeout(1000)   # de tip vaagt weg
        k = f.locator('.stad-weerknop'); m = k.bounding_box()
        check('📍' in k.inner_text() and m['height'] >= 44 and m['x'] >= 0, 'A een grote knop met een speld om je plaats te kiezen'); foto(q, 'zonder')
        check(k.evaluate("e => { const r = e.getBoundingClientRect(); return [3, r.height - 3].every(d => { const t = document.elementFromPoint(r.left + r.width / 2, r.top + d); return t && e.contains(t) }) }"), 'A de knop zit niet half achter de balk')
        k.click(); check(wacht(q, "() => /Dit is het weer van het spel/.test(document.querySelector('.stk .sl-laag').innerText)", 4000), 'A tik: uitleg'); foto(q, 'uitleg')
        q.locator('[data-keus=plaats]').click(); lijst = q.locator('select.stk-naam')
        check(lijst.locator('option').all_inner_texts() == ['Arcen', 'De Bilt'], 'A de weerstations op volgorde'); foto(q, 'plaats')

        # ── B ──
        lijst.select_option('a'); q.locator('[data-keus=ditweer]').click()
        check(wacht(f, "() => { const w = __weer.nu(); return w.echt && w.soort === 'regen' && w.t === 6 }", 8000), 'B het echte weer: regen, 6 graden (%s)' % f.evaluate(NU))
        check(k.inner_text().replace('\n', '') == '🌧️6°', 'B de knop: %r' % k.inner_text())
        q.wait_for_timeout(1500); foto(q, 'regen')
        check(f.evaluate("() => { const c = document.querySelector('.stad-weer .gmv-achter'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > 500 }"), 'B het regent over de stad')
        k.click(); wacht(q, "() => /De Bilt/.test(document.querySelector('.stk .sl-laag').innerText)", 4000)
        check('Bron: KNMI' in laag(q) and 'langzamer' in laag(q), 'B uitleg met de bron en wat het doet'); foto(q, 'uitleg-echt'); q.locator('[data-keus=terug]').click()
        check(f.evaluate("() => { const e = document.elementFromPoint(180, 300); return e.tagName === 'CANVAS' && !e.closest('.stad-weer') }"), 'B je kunt door het weer heen bouwen')

        # ── C ──
        wacht(f, "() => __stad.stand().speed === 1", 5000)   # na het uitlegscherm loopt de stad pas weer als het bericht binnen is
        f.get_by_label('3 keer zo snel').first.click()
        if not wacht(f, "() => __stad.stand().speed === 3", 4000): f.get_by_label('3 keer zo snel').first.click()   # de stad begon net opnieuw te lopen (trage computer)
        check(wacht(f, "() => !__weer.nu().echt", 15000), 'C doorspoelen: het weer van het spel')
        f.evaluate("() => __stad.game.current.setSpeed(0)"); q.wait_for_timeout(600); check(not f.evaluate(NU)[2], 'C pauze na doorspoelen verandert niets')
        f.evaluate("() => __stad.game.current.setSpeed(1)")
        check(wacht(f, "() => __weer.nu().echt && __weer.nu().soort === 'regen'", 5000), 'C gewone snelheid: weer het echte weer')

        # ── D ──
        def zet(w): f.evaluate("w => window.dispatchEvent(new MessageEvent('message', { data: { stekky: 'weer', aan: true, echt: w }, source: parent, origin: location.origin }))", w); q.wait_for_timeout(1600)
        f.evaluate("() => { const s = __stad.stand(); for (let y = 0; y < s.gridSize; y++) for (let x = 0; x < s.gridSize; x++) { const t = s.grid[y][x]; t.building = { ...t.building, type: 'grass' }; t.zone = 'none' } }")
        LICHT = "() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(c.width / 2 - 60, c.height / 2 - 60, 120, 120).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4) }"
        zet({'soort': 'zon', 't': 15}); groen = f.evaluate(LICHT); zet({'soort': 'sneeuw', 't': -1}); wit = f.evaluate(LICHT); foto(q, 'sneeuw')
        check(wit > groen + 60, 'D sneeuw: het gras wordt wit (%d -> %d)' % (groen, wit))
        zet({'soort': 'zon', 't': 15}); check(abs(f.evaluate(LICHT) - groen) < 12, 'D daarna is het gras weer groen')
        for soort, js in (('hitte', 'i.geld > 1 && i.brand > 1'), ('mist', '!i.vlieg'), ('storm', 'i.bouw < .8'), ('onweer', 'i.bliksem')):
            zet({'soort': soort, 't': 10}); check(f.evaluate('() => { const i = __weer.invloed(); return ' + js + ' }'), 'D %s werkt op de stad' % soort); foto(q, soort)
        f.evaluate("() => { __stad.game.current.setTool('power_plant'); }"); q.wait_for_timeout(200); f.evaluate("() => { __stad.game.current.placeAtTile(20, 20); __stad.game.current.setTool('select') }"); wacht(f, "() => __stad.stand().grid[20][20].building.type === 'power_plant'", 10000); q.wait_for_timeout(800)
        f.evaluate("() => __weer.zetInslag({ x: 20, y: 20 })")
        check(wacht(f, "() => __stad.game.current.latestStateRef.current.grid[20][20].building.onFire", 20000), 'D de bliksem geeft brand op de plek van de inslag')

        # ── E ──
        k.click(); q.locator('[data-keus=weeruit]').click()
        check(wacht(f, "() => __weer.nu() === null && !document.querySelector('.stad-weerknop')", 4000), 'E weer uit')
        q.locator('.stk').evaluate("() => __stekstad.regels()"); check('Het weer doet mee' in laag(q), 'E staat in de spelregels')
        q.evaluate("() => __stekstad.weer()"); q.locator('[data-keus=weeruit]').click(); check(wacht(f, "() => !!__weer.nu()", 4000), 'E en weer aan'); ctx.close()
        ctx = context(b, 740, 360, has_touch=True); q, f = open_(ctx, REGEN, extra=KEUS)
        check(wacht(f, "() => __weer.nu() && __weer.nu().echt", 10000), 'E je plaats is onthouden'); q.wait_for_timeout(800); foto(q, 'liggend')
        r = f.evaluate("() => { const r = document.querySelector('.stad-weerknop').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('.stad-weerknop') }"); check(r, 'E liggend is de knop te raken'); ctx.close()

        # ── F ── de gast ziet het weer van de eigenaar
        ctx = context(b, 360, 640, has_touch=True); q = lege_spelpagina(ctx, 'gast'); q.evaluate(STATIONS, REGEN)
        q.evaluate("async () => { window.__uit = []; const lui = {}; window.__in = (e, p) => (lui[e] || []).forEach(f => f({ payload: p })); window.__kanaal = { on(_, f, fn) { (lui[f.event] ||= []).push(fn); return this }, send(m) { __uit.push(JSON.stringify(m)); return Promise.resolve('ok') } }; localStorage.setItem('fibro_isocity_weer', JSON.stringify({ station: 'a', naam: 'De Bilt' })); window.__stekstadTest = 1; await import('./taal.js'); (await import('./isocity-ui.js')).start({ spelKanaal: __kanaal, benIkSpeler1: true, vriendNaam: 'Tijn' }) }")
        wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000); f = venster(q); wacht(f, "() => __weer.nu() && __weer.nu().echt", 8000)
        q.evaluate("() => __stekstad.test.gast({ soort: 'sneeuw', t: -3, echt: true })")
        wacht(q, "() => [...document.querySelectorAll('iframe')].some(i => /bezoek=1/.test(i.src))", 8000); q.wait_for_timeout(4000); f = venster(q)
        check(wacht(f, "() => window.__weer && __weer.nu() && __weer.nu().soort === 'sneeuw' && __weer.nu().t === -3", 20000), 'F op bezoek: het weer van je vriend')
        q.evaluate("() => __stekstad.weer()"); check('stad van Tijn' in laag(q) and 'De Bilt' not in laag(q) and q.locator('[data-keus=plaats]').count() == 0, 'F de uitleg noemt de vriend, geen plaats')
        check('De Bilt' not in ''.join(q.evaluate('() => __uit')), 'F je plaats gaat nooit naar je vriend'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
