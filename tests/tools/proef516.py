# proef516 (27 dec 2026, Marcel: "ik wil ook dat je dan vrachtwagens, vliegtuigen of schepen moet kopen om te kunnen
# handelen"): handelen met buursteden in Citera 🏙️ (stadshandel.js, tests/gen/isocity/handel.tsx).
#  A. de knop 📦, één keer kiezen waar je stad goed in is, je stad maakt spullen
#  B. een voertuig kopen; zonder weg tot de rand kan het niet weg, en dat staat er
#  C. verkopen en ruilen: spullen eraf, onderweg met een balkje, daarna geld of spullen erbij, en maar één keer
#  D. een stadion kost ook spullen; de haven in de middeleeuwen, met een zeilschip
#  E. dicht en weer open: alles bewaard, en wat intussen terug is, komt binnen; modern heeft andere voertuigen
#  F. past op 360 breed en liggend; Engels
# Op de oude versie (zonder handel) mislukt alles.
# python3 -I proef516.py <map>
import sys, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/516-' + n + '.png')
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
feest = lambda q: q.evaluate("() => document.querySelector('.stk-feest').textContent")
meldt = lambda q, s: wacht(q, "() => document.querySelector('.stk-feest').textContent.includes('%s')" % s, 6000)   # komt via een bericht: even wachten
# een klein stadje: wegen, boerderijen, fabrieken, winkels; x en y krijgen het gebouw b
ZET = """l => { const p = __stad.game.current.latestStateRef.current, G = p.grid.map(r => r.slice()); for (const [x, y, b] of l) G[y][x] = { ...G[y][x], building: { ...G[y][x].building, type: b, level: 1, constructionProgress: 100, abandoned: false, powered: true, watered: true, onFire: false, age: 1 } }
  window.dispatchEvent(new CustomEvent('stekky-stand', { detail: q => ({ ...q, grid: G }) })) }"""
VOOR = "v => __handel.zet(h => ({ h: { ...h, v: { ...h.v, ...v } } }))"
KLAAR = "() => __handel.zet(h => ({ h: { ...h, rit: h.rit.map(r => ({ ...r, klaar: Date.now() - 1 })) } }))"

try:
    with sync_playwright() as p:
        b = browser(p)
        def begin(ctx, tijd, taal='nl'):
            q = lege_spelpagina(ctx, 'handel'); q.evaluate("() => { window.__stekstadTest = 1; localStorage.setItem('fibro_isocity_weer', '{\"uit\":true}') }")
            if taal == 'en': q.evaluate("() => { window.T = Object.assign(s => (window.FIBRO_EN || {})[s] || s, { taal: 'en' }) }")
            start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
            if tijd: q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-%s]' % tijd).click(); q.locator('[data-keus=beginnen]').click()
            else: q.locator('[data-keus=verder]').click()
            return q, venster(q)

        # ── A ──
        ctx = context(b, 360, 640, has_touch=True); q, f = begin(ctx, 'm'); f.locator('.su-dicht').click(timeout=15000)
        maat = f.evaluate("() => __stad.stand().gridSize"); f.evaluate(ZET, [[x, y, 'grass'] for y in range(4, 12) for x in range(4, 20)] + [[5 + i, 6, 'factory_small'] for i in range(10)] + [[5 + i, 8, 'shop_small'] for i in range(6)])
        k = f.locator('.stad-handelknop'); k.wait_for(timeout=5000); check('❗' in k.inner_text(), 'A de knop vraagt aandacht')
        check(k.evaluate("e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 44 && e.contains(t) }"), 'A de knop is te raken'); foto(q, 'knop')
        k.click(); check(f.locator('.sh-spec').count() == 4, 'A vier dingen om goed in te zijn'); foto(q, 'specialiteit')
        f.locator('[data-spec=e]').click(); check(wacht(f, "() => __handel.nu().spec === 'e'", 3000) and f.locator('.sh-spec').count() == 0, 'A gekozen: eten')
        f.evaluate("() => __stad.game.current.setSpeed(3)"); check(wacht(f, "() => __handel.nu().v.e > 1 && __handel.nu().v.s > 0.5", 45000), 'A de stad maakt vanzelf spullen: %s' % f.evaluate("() => JSON.stringify(__handel.nu().v)"))
        f.evaluate("() => __stad.game.current.setSpeed(1)")

        # ── B ──
        check(f.locator('.sh-voertuig').count() == 2 and f.locator('[data-voertuig=huifkar]').count() == 1, 'B middeleeuwen: een huifkar en een zeilschip'); foto(q, 'handel')
        geld = f.evaluate("() => __stad.stand().stats.money"); f.locator('[data-koop=huifkar]').click()
        check(wacht(f, "() => __handel.nu().wagens.huifkar === 1", 3000) and f.evaluate("() => __stad.stand().stats.money") <= geld - 1500 + 500, 'B gekocht en betaald'); check('Huifkar × 1' in f.locator('[data-voertuig=huifkar]').inner_text(), 'B hij staat in je lijst')
        f.locator('[data-stuur=huifkar]').click(); check(f.locator('.sh-fout').count() == 1 and 'rand van de kaart' in f.locator('.sh-fout').inner_text(), 'B zonder weg tot de rand: uitleg'); foto(q, 'geenweg')

        # ── C ──
        f.evaluate(ZET, [[x, 9, 'road'] for x in range(0, 6)]); f.evaluate(VOOR, {'e': 30, 'b': 30, 's': 30, 't': 30}); q.wait_for_timeout(400)
        west = f.evaluate("() => __handel.buren().findIndex(b => b.kant === 'west')"); f.locator('[data-stad="%d"]' % west).click(); buur = f.evaluate("i => __handel.buren()[i]", west)
        check(f.locator('.sh-deal').count() == 3, 'C drie soorten om te verkopen of te ruilen'); foto(q, 'deal')
        r = f.locator('.sh button').evaluate_all("l => l.filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return [r.left, r.right, r.height] })"); check(all(x[0] >= 0 and x[1] <= 360 and x[2] >= 43 for x in r), 'F alles past op 360 breed, met grote knoppen')
        g = buur['wil'][0]; f.locator('[data-deal=%s] button' % g).first.click()
        check(wacht(f, "() => __handel.nu().rit.length === 1", 3000) and f.evaluate("g => __handel.nu().v[g]", g) < 22, 'C verkocht: tien eraf en onderweg'); check(f.locator('.stad-rit.weg').count() == 1, 'C de huifkar rijdt het scherm uit'); check(meldt(q, 'Op weg naar'), 'C een melding'); q.wait_for_timeout(900); foto(q, 'vertrek')
        check('⏳' in k.inner_text(), 'C de knop laat zien dat er een rit bezig is'); k.click(); check(f.locator('.sh-rit').count() == 1 and f.locator('[data-stuur=huifkar]').is_disabled(), 'C een balkje, en de huifkar is even weg'); foto(q, 'onderweg'); check(f.locator('.sm-dicht').evaluate("e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight }"), 'F ook een lang scherm past, met ✕ in beeld'); f.locator('.sm-dicht').click()
        geld = f.evaluate("() => __stad.game.current.latestStateRef.current.stats.money"); krijgt = f.evaluate("() => __handel.nu().rit[0].krijg.geld"); f.evaluate(KLAAR)
        check(wacht(f, "() => __handel.nu().rit.length === 0", 6000), 'C terug'); q.wait_for_timeout(1500); nu = f.evaluate("() => __stad.game.current.latestStateRef.current.stats.money")
        check(abs(nu - geld - krijgt) < krijgt * .5 and krijgt >= 1000, 'C het geld is er één keer bij (%s, verwacht %s)' % (nu - geld, krijgt)); check(meldt(q, 'terug'), 'C een melding met wat je kreeg: ' + feest(q)); foto(q, 'terug')
        k.click(); f.locator('[data-stuur=huifkar]').click(); f.locator('[data-stad="%d"]' % west).click(); voor = f.evaluate("g => __handel.nu().v[g]", buur['heeft']); f.locator('[data-deal=%s] button' % g).nth(1).click(); wacht(f, "() => __handel.nu().rit.length === 1", 20000); f.evaluate(KLAAR); wacht(f, "() => __handel.nu().rit.length === 0", 20000)
        check(wacht(f, "() => __handel.nu().v['%s'] >= %s" % (buur['heeft'], voor + 10), 15000), 'C geruild voor tien van hun spullen (%s -> %s)' % (voor, f.evaluate("g => __handel.nu().v[g]", buur['heeft'])))

        # ── D ──
        f.evaluate(VOOR, {'e': 0, 'b': 0, 's': 0, 't': 0}); f.locator('[data-menu=bouw]').tap(); f.locator('[data-tab=bijzonder]').tap(); q.wait_for_timeout(300)
        check('🧱' in f.locator('[data-gereed=stadium]').inner_text(), 'D op het kaartje staat welke spullen het kost'); f.locator('[data-gereed=stadium]').scroll_into_view_if_needed(); f.locator('[data-gereed=stadium]').tap(); q.wait_for_timeout(300)
        check(f.locator('.sm-regel.tekort').count() == 1 and f.evaluate("() => __stad.stand().selectedTool") != 'stadium', 'D te weinig spullen: dat staat er'); foto(q, 'tekort')
        BOUW = "async ([t, x, y]) => { const g = () => __stad.game.current; g().setTool(t); await new Promise(r => setTimeout(r, 200)); g().placeAtTile(x, y); await new Promise(r => setTimeout(r, 300)); g().setTool('select') }"
        f.evaluate(BOUW, ['stadium', 14, 8]); check(f.evaluate("() => __stad.stand().grid[8][14].building.type") == 'grass', 'D zonder spullen lukt het echt niet')
        f.evaluate(VOOR, {'b': 60, 't': 30}); f.evaluate(BOUW, ['stadium', 14, 8]); q.wait_for_timeout(400)
        check(f.evaluate("() => { const v = __handel.nu().v; return __stad.stand().grid[8][14].building.type === 'stadium' && v.b < 15 && v.t < 15 }"), 'D met spullen wel, en ze zijn betaald: %s' % f.evaluate("() => JSON.stringify(__handel.nu().v)"))
        f.locator('[data-tab=vervoer]').tap(); check(f.locator('[data-gereed=marina_docks_small]').count() == 1 and 'Haven' in f.locator('[data-gereed=marina_docks_small]').inner_text(), 'D een haven in de middeleeuwen'); f.locator('[data-menu=bouw]').tap()
        f.evaluate(ZET, [[18, 10, 'marina_docks_small']]); f.evaluate(VOOR, {'e': 40, 'b': 40, 's': 40, 't': 40}); k.click(); f.locator('[data-koop=koopvaarder]').click(); f.locator('[data-stuur=koopvaarder]').click()
        check(f.locator('.sh-fout').count() == 0, 'D met een haven kan het zeilschip naar elke stad'); f.locator('.sh-deal button:enabled').first.click(); check(wacht(f, "() => __handel.nu().rit.length === 1 && __handel.nu().rit[0].geef.n === 30", 3000), 'D dertig spullen aan boord')

        f.locator('[data-menu=stad]').tap(); f.locator('[data-handel]').tap(); check(f.locator('.sh').count() == 1, 'D ook te vinden bij Mijn stad'); f.locator('.sm-dicht').click()

        # ── E ──
        f.evaluate(KLAAR.replace('Date.now() - 1', 'Date.now() + 9000')); q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.wait_for_timeout(1500); was = f.evaluate("() => __stad.game.current.latestStateRef.current.stats.money"); q.close(); q, f = begin(ctx, None)
        check(f.evaluate("() => { const h = __handel.nu(); return h.spec === 'e' && h.wagens.huifkar === 1 && h.wagens.koopvaarder === 1 }"), 'E dicht en weer open: alles bewaard')
        check(wacht(f, "() => __handel.nu().rit.length === 0", 20000) and f.evaluate("() => __stad.game.current.latestStateRef.current.stats.money") > was + 1500, 'E wat intussen terug is, komt binnen')
        f.evaluate("() => __tijd.zet(t => ({ ...t, nu: 'n' }))"); check(wacht(f, "() => __handel.nu().wagens.vrachtwagen === 1 && __handel.nu().wagens.containerschip === 1", 5000), 'E een nieuw tijdperk: vrachtwagen en containerschip'); ctx.close()

        # ── F ──
        ctx = context(b, 740, 360, has_touch=True); q, f = begin(ctx, 'n', 'en'); f.locator('.su-dicht').click(timeout=15000)
        k = f.locator('.stad-handelknop'); check(wacht(f, "() => { const e = document.querySelector('.stad-handelknop'), r = e && e.getBoundingClientRect(); return !!e && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }", 20000), 'F liggend is de knop te raken (als de tip weg is)'); k.click(); f.locator('[data-spec=t]').click(); q.wait_for_timeout(300)
        t = f.locator('.sh').inner_text(); check('Technology' in t and 'Cargo plane' in t and 'Container ship' in t and 'Voertuig' not in t, 'F modern en in het Engels'); foto(q, 'engels'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
