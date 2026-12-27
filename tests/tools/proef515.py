# proef515 (27 dec 2026, Marcel: "in een tijdperk kiezen waar mee je begint, en dan dat het uiteindelijk een moderne stad
# word"): de tijdperken van Stekstad 🏙️ (stadstijd.js, tests/gen/isocity/tijd.ts en tijd.tsx, isocity-ui.js).
#  A. een nieuwe stad: kies steentijd, middeleeuwen, stoom of modern; past op 360 breed
#  B. middeleeuwen: andere gebouwen, zandwegen, eigen namen in het bouwmenu, en niets wat nog niet bestaat
#  C. te weinig inwoners: je ziet hoe ver je bent; genoeg: naar de volgende tijd, de gebouwen wisselen één voor één
#  D. een monument bewaren met een tik; het blijft middeleeuws; gesloopt = weg
#  E. dicht en weer open: dezelfde tijd en monumenten; een stad van vroeger (zonder tijd) blijft modern
#  G. de karren en de stoomtrein zijn de tekeningen van Marcel; een moderne stad laadt ze niet
#  H. de steentijd: een kampvuur in plaats van een energiecentrale, een hunebed, dragers op de paadjes, en naar de middeleeuwen
#  F. stoom: spoor en een stoomstation mogen, een vliegveld nog niet; Engels; liggend
# Op de oude versie (zonder tijdperken) mislukt alles.
# python3 -I proef515.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/515-' + n + '.png')
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
laag = lambda q: q.evaluate("() => { const l = document.querySelector('.stk .sl-laag'); return l && l.style.display === 'flex' ? l.innerText : '' }")
# een kleine stad neerzetten met n inwoners
STAD = """n => { const g = __stad.game.current, p = g.latestStateRef.current, G = p.grid
  const set = (x, y, b, s = 1, i = 0) => { for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) { const v = G[y + j][x + k]; v.building = { ...v.building, type: j || k ? 'empty' : b, level: 1, constructionProgress: 100, abandoned: false, powered: true, watered: true, population: j || k ? 0 : i, jobs: j || k ? 0 : i, onFire: false, age: 1 } } }
  for (const r of G) for (const v of r) { v.building = { ...v.building, type: 'grass', population: 0, jobs: 0 }; v.zone = 'none' }
  const m = p.gridSize >> 1; for (let i = 5; i < p.gridSize - 5; i++) set(i, m, 'road')
  set(m, m - 3, 'museum', 3, n / 2); set(m + 3, m - 2, 'city_hall', 2, n / 2); for (let i = 1; i < 12; i++) { set(m - i, m - 1, 'school'); set(m - i, m + 1, 'police_station') }
  window.dispatchEvent(new CustomEvent('stekky-stand', { detail: q => ({ ...q, grid: G.slice(), stats: { ...q.stats, population: n } }) })); return m }"""
KIES = "([x, y]) => window.dispatchEvent(new CustomEvent('stekky-kies', { detail: { x, y } }))"
OP = "([x, y]) => __tijd.tijdOp(x, y)"

try:
    with sync_playwright() as p:
        b = browser(p)
        def begin(ctx, tijd, naam='Oudstad', taal='nl'):
            q = lege_spelpagina(ctx, 'tijd'); q.evaluate("() => { window.__stekstadTest = 1; localStorage.setItem('fibro_isocity_weer', '{\"uit\":true}') }")
            start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
            if tijd:
                q.locator('[data-keus=begin]').click(); foto(q, 'keuze')
                if tijd == 'm':
                    r = q.locator('.stk .sl-laag button').evaluate_all("l => l.map(k => { const r = k.getBoundingClientRect(); return [r.left, r.right, r.bottom, r.height] })")
                    check(len(r) == 5 and all(x[0] >= 0 and x[1] <= 360 and x[2] <= 640 and x[3] >= 44 for x in r), 'A vier tijdperken en Terug, alles past op 360 breed')
                q.locator('[data-keus=tijd-%s]' % tijd).click(); q.locator('.stk-naam').fill(naam); q.locator('[data-keus=beginnen]').click()
            f = venster(q); return q, f

        # ── A, B ──
        ctx = context(b, 360, 640, has_touch=True); q, f = begin(ctx, 'm')
        check(wacht(f, "() => __tijd.nu().nu === 'm' && __stad.stand().cityName === 'Oudstad'", 8000), 'A de stad begint in de middeleeuwen')
        f.get_by_text('Geen tips meer').click(timeout=15000)
        m = f.evaluate(STAD, 600); wacht(f, "() => performance.getEntriesByType('resource').some(r => /tijd_m/.test(r.name))", 8000); q.wait_for_timeout(2500); foto(q, 'middeleeuwen')
        check(wacht(f, "() => performance.getEntriesByType('resource').some(r => /stijl_karren/.test(r.name))", 20000), 'G de karren van Marcel rijden rond')
        check(f.evaluate("() => !performance.getEntriesByType('resource').some(r => /tijd_s|stijl_handel/.test(r.name))"), 'B alleen het blad van deze tijd is geladen')
        f.locator('[data-menu=bouw]').tap(); namen = []; soorten = []
        for tab in f.locator('.sm-tabs button').all():
            tab.tap(); q.wait_for_timeout(200); namen += [n.replace('\u00ad', '') for n in f.locator('.sm-naam').all_inner_texts()]; soorten += f.locator('.sm-kaart').evaluate_all("l => l.map(k => k.dataset.gereed)")
        check(all(n in namen for n in ('Molen', 'Kathedraal', 'Klooster')), 'B eigen namen: Molen, Kathedraal, Klooster')
        check(not {'airport', 'rail', 'subway', 'space_program'} & set(soorten) and {'power_plant', 'water_tower', 'school'} <= set(soorten), 'B geen vliegveld, spoor of metro, wel een molen en een school'); foto(q, 'bouwmenu')
        f.evaluate("() => __stad.game.current.setTool('airport')"); q.wait_for_timeout(200); f.evaluate("() => __stad.game.current.placeAtTile(8, 8)"); q.wait_for_timeout(500)
        check(f.evaluate("() => __stad.stand().grid[8][8].building.type") == 'grass', 'B een vliegveld neerzetten lukt echt niet')
        f.evaluate("() => __stad.game.current.setTool('select')"); f.locator('[data-menu=bouw]').tap()

        # ── C ──
        k = f.locator('.stad-tijdknop'); q.wait_for_timeout(500)
        check('%' in k.inner_text(), 'C de knop laat zien hoe ver je bent (%s)' % k.inner_text().replace('\n', ' '))
        check(k.evaluate("e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 44 && e.contains(t) }"), 'C de knop is te zien en te raken')
        k.click(); wacht(q, "() => { const l = document.querySelector('.stk .sl-laag'); return l.style.display === 'flex' && /Middeleeuwen/.test(l.innerText) }", 5000); check(q.locator('[data-keus=verder]').count() == 0 and '1.500' in laag(q), 'C te weinig inwoners: je kunt nog niet verder'); foto(q, 'nogniet'); q.locator('[data-keus=terug]').click()
        # D eerst een monument
        f.evaluate(KIES, [m, m - 3]); mon = f.locator('.stad-monument'); mon.wait_for(timeout=4000); foto(q, 'monument')
        r = mon.bounding_box(); check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['height'] >= 44, 'D de monumentknop past')
        mon.click(); check(wacht(f, "() => __tijd.nu().mon.length === 1", 3000) and '✓' in mon.inner_text(), 'D de kathedraal is een monument')
        f.evaluate(KIES, [m - 1, m - 1]); q.wait_for_timeout(200); mon.click(); wacht(f, "() => __tijd.nu().mon.length === 2", 3000)
        f.evaluate(KIES, [m - 4, m]); q.wait_for_timeout(300); check(mon.count() == 0, 'D een weg kan geen monument zijn'); f.evaluate("() => window.dispatchEvent(new CustomEvent('stekky-kies', { detail: null }))")
        f.evaluate(STAD, 4000); check(wacht(f, "() => document.querySelector('.stad-tijdknop').classList.contains('klaar')", 5000), 'C genoeg inwoners: de knop licht op'); foto(q, 'klaar')
        k.click(); wacht(q, "() => { const l = document.querySelector('.stk .sl-laag'); return l.style.display === 'flex' && /Middeleeuwen/.test(l.innerText) }", 5000); check('klaar voor een nieuw tijdperk' in laag(q) and 'Teruggaan kan niet' in laag(q), 'C eerst uitleg'); foto(q, 'verder'); q.locator('[data-keus=verder]').click()
        check(wacht(f, "() => __tijd.nu().nu === 's'", 4000), 'C de tijd van stoom')
        rij = [[m - i, m - 1] for i in range(1, 12)] + [[m - i, m + 1] for i in range(1, 12)]
        eerst = [f.evaluate(OP, r) for r in rij]; check(eerst.count('m') >= 15, 'C in het begin is bijna alles nog oud (%d van 22)' % eerst.count('m'))
        check(wacht(q, "() => /stoom/.test(document.querySelector('.stk-feest').textContent)", 5000), 'C een feestje')
        f.evaluate("() => __stad.game.current.setSpeed(3)"); q.wait_for_timeout(9000); half = [f.evaluate(OP, r) for r in rij]
        check(half.count('s') > eerst.count('s') and half.count('m') > 1, 'C ze wisselen één voor één (%d van 22 nieuw)' % half.count('s')); foto(q, 'wisselen')
        check(wacht(f, "() => { const m = %d; return %s.every(([x, y]) => __tijd.tijdOp(x, y) === 's' || (x === m - 1 && y === m - 1)) }" % (m, rij), 60000), 'C aan het eind is alles van nu, behalve het monument')
        check(f.evaluate(OP, [m, m - 3]) == 'm' and f.evaluate(OP, [m - 1, m - 1]) == 'm', 'D de monumenten zijn middeleeuws gebleven'); q.wait_for_timeout(800); foto(q, 'stoom')
        f.evaluate("() => __stad.game.current.setTool('bulldoze')"); q.wait_for_timeout(200); f.evaluate("m => { __stad.game.current.placeAtTile(m - 1, m - 1); __stad.game.current.setTool('select') }", m)
        check(wacht(f, "() => __tijd.nu().mon.length === 1", 20000), 'D gesloopt: geen monument meer')

        # ── E ──
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.wait_for_timeout(1500); q.close(); q, f = begin(ctx, None)
        check(f.evaluate("() => { const t = __tijd.nu(); return t.nu === 's' && t.mon.length === 1 && t.mon[0].t === 'm' }"), 'E dicht en weer open: dezelfde tijd en hetzelfde monument')
        q.locator('[data-keus=verder]').click(); f.evaluate("() => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: p => { const { tijd, ...r } = p; return r } }))")
        check(wacht(f, "() => __tijd.nu().nu === 'n' && !document.querySelector('.stad-tijdknop')", 4000), 'E een stad van vroeger, zonder tijd, is gewoon modern'); ctx.close()

        # ── F ──
        ctx = context(b, 740, 360, has_touch=True); q, f = begin(ctx, 's'); f.get_by_text('Geen tips meer').click(timeout=15000)
        f.locator('[data-menu=bouw]').tap(); soorten = []
        for tab in f.locator('.sm-tabs button').all(): tab.tap(); q.wait_for_timeout(200); soorten += f.locator('.sm-kaart').evaluate_all("l => l.map(k => k.dataset.gereed)")
        check({'rail', 'rail_station'} <= set(soorten) and 'airport' not in soorten, 'F stoom: wel spoor en een station, geen vliegveld')
        check(f.locator('.stad-tijdknop').evaluate("e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(t) }"), 'F liggend is de knop te raken'); foto(q, 'liggend')
        f.evaluate("() => { const G = __stad.game.current.latestStateRef.current.grid; for (let i = 3; i <= 16; i++) for (const [x, y] of [[i, 3], [i, 16], [3, i], [16, i]]) G[y][x].building = { ...G[y][x].building, type: 'rail' }; window.dispatchEvent(new CustomEvent('stekky-stand', { detail: q => ({ ...q, grid: G.slice() }) })) }")
        check(wacht(f, "() => performance.getEntriesByType('resource').some(r => /stijl_handel/.test(r.name))", 30000), 'G op het spoor rijdt de stoomtrein van Marcel'); q.wait_for_timeout(1500); foto(q, 'trein'); ctx.close()
        # ── H ──
        ctx = context(b, 360, 640, has_touch=True); q, f = begin(ctx, 'o', 'Oerdorp'); f.get_by_text('Geen tips meer').click(timeout=15000)
        m = f.evaluate(STAD, 200); check(wacht(f, "() => ['tijd_o', 'stijl_oer'].every(n => performance.getEntriesByType('resource').some(r => r.name.includes(n)))", 25000), 'H de tekeningen van de steentijd, en dragers op de paadjes')
        check(f.evaluate("() => !performance.getEntriesByType('resource').some(r => /tijd_m|tijd_s|stijl_karren/.test(r.name))"), 'H niets van de andere tijden geladen')
        f.locator('[data-menu=bouw]').tap(); namen = []; soorten = []
        for tab in f.locator('.sm-tabs button').all(): tab.tap(); q.wait_for_timeout(250); namen += [n.replace('\u00ad', '') for n in f.locator('.sm-naam').all_inner_texts()]; soorten += f.locator('.sm-kaart').evaluate_all("l => l.map(k => k.dataset.gereed)")
        check(all(n in namen for n in ('Kampvuur', 'Bron', 'Hunebed', 'Steencirkel')) and not {'airport', 'rail', 'stadium', 'park', 'subway'} & set(soorten), 'H kampvuur, bron, hunebed en steencirkel, en niets nieuws: %s' % namen)
        f.locator('[data-tab=bijzonder]').tap(); q.wait_for_timeout(500); foto(q, 'steentijd-menu'); f.locator('[data-menu=bouw]').tap(); k = f.locator('.stad-tijdknop'); check('🦴' in k.inner_text() and '50%' in k.inner_text(), 'H halverwege naar de middeleeuwen')
        f.evaluate(KIES, [m, m - 3]); f.locator('.stad-monument').click(timeout=5000); f.evaluate("() => window.dispatchEvent(new CustomEvent('stekky-kies', { detail: null }))"); f.evaluate(STAD, 500); wacht(f, "() => document.querySelector('.stad-tijdknop').classList.contains('klaar')", 5000); k.click(); q.locator('[data-keus=verder]').click(timeout=5000)
        check(wacht(f, "() => __tijd.nu().nu === 'm'", 4000) and f.evaluate(OP, [m, m - 3]) == 'o', 'H naar de middeleeuwen, en het hunebed blijft staan'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
