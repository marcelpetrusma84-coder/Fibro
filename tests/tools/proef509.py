# proef509 (26 dec 2026, Marcel: "We doen iso city"): Citera 🏙️, de stedenbouwer IsoCity (isocity-ui.js, vendor/isocity/).
#  A. telefoon van 360 breed: het startscherm, je stad een naam geven, de tijd staat stil tot je begint
#     en de grond en de auto's zijn de tekeningen van Marcel (stijl.ts)
#  B. bouwen met je vinger: slepen legt een hele weg en tekent een wijk, een tik zet één ding neer, met het pijltje
#     schuift de kaart; alle knoppen onderin passen en zijn groot genoeg
#  C. twee vingers zoomen en bouwen niets
#  D. de stad groeit: met weg, stroom en water komen er inwoners; 100 inwoners = een feestje en je record
#  E. pauze via ☰ zet de stad stil; de stad staat niet in localStorage; dicht en weer open = dezelfde stad
#  F. nieuwe stad vraagt eerst of je het zeker weet; spelregels met de maker
#  G. Engels via spel.html; liggend; op de computer; de maker in de Store
# Op de oude versie (zonder Citera) mislukt alles.
# python3 -I proef509.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
KLAAR = "() => window.__stekstad && window.__stekstad.klaar()"
TEL = """() => { const t = { zone: 0 }; for (const r of __stad.stand().grid) for (const c of r) { t[c.building.type] = (t[c.building.type] || 0) + 1; if (c.zone !== 'none') t.zone++ } return t }"""
UID = 'aaaaaaaa-0000-4000-8000-000000000509'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][0]
kop = lambda q: q.evaluate("() => { const l = document.querySelector('.stk .sl-laag'); return l && l.style.display === 'flex' ? l.textContent : '' }")
def foto(q, naam):
    if PLAAT: q.screenshot(path=PLAAT + '/509-' + naam + '.png')

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ──
        ctx = context(b, 360, 640, has_touch=True, user_agent=UA)
        q = lege_spelpagina(ctx, 'stad'); q.evaluate("() => { window.__stekstadTest = 1 }")
        start_spel(q, 'isocity-ui.js', {'solo': 'record:0'})
        check(wacht(q, KLAAR, 60000), 'A geladen')
        f = venster(q)
        check('Citera' in kop(q) and 'Van steentijd tot nu' in kop(q), 'A het spel heet Citera')
        LOGO = "() => { const l = document.querySelector('.stk .sl-laag'), h = l.querySelector('h2'), r = h.getBoundingClientRect(), b = document.querySelector('.stk .rij').getBoundingClientRect(); return l.classList.contains('logo') && /isocity\\/logo/.test(getComputedStyle(h).backgroundImage) && r.width > 250 && r.height > 60 && r.left >= 0 && r.right <= innerWidth && b.top < innerHeight }"
        check(wacht(q, LOGO, 5000), 'A het logo van Citera op het startscherm')
        q.locator('[data-keus=regels]').click(); check(not q.evaluate("() => document.querySelector('.stk .sl-laag').classList.contains('logo')") and 'Spelregels' in kop(q), 'A bij de spelregels een gewone kop'); q.locator('[data-keus=terug]').click()
        if os.environ.get('PLAAT'): q.screenshot(path=os.environ['PLAAT'] + '/509-start.png')
        check('Begin je stad' in kop(q) and 'Verder bouwen' not in kop(q), 'A een nieuwe speler begint een stad')
        check(wacht(f, "() => __stad.stand().speed === 0", 5000), 'A de tijd staat stil achter het startscherm')
        q.wait_for_timeout(5600); q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))"); q.wait_for_timeout(500)
        check(f.evaluate("async () => await new Promise(k => { const o = indexedDB.open('stekky-isocity'); o.onsuccess = () => { const v = o.result.transaction('kv').objectStore('kv').get('isocity-game-state'); v.onsuccess = () => k(v.result === undefined) } })"), 'A alleen het startscherm open: er wordt nog geen lege stad bewaard')
        q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('.stk-naam').fill('Marcelstad'); q.locator('[data-keus=beginnen]').click()
        check(wacht(f, "() => __stad.stand().cityName === 'Marcelstad' && __stad.stand().speed === 1", 5000), 'A de stad heet Marcelstad en de tijd loopt')
        f.get_by_text('Geen tips meer').click(timeout=15000); q.wait_for_timeout(500)
        check(wacht(f, """() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(c.width / 2 - 40, c.height / 2 - 40, 80, 80).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size > 150 }""", 10000), 'A de grond is getekend (de tekening van Marcel), niet één effen kleur')
        check(f.evaluate("() => performance.getEntriesByType('resource').some(r => /stijl_voertuigen/.test(r.name))"), 'A de getekende auto\'s zijn geladen')
        check(f.evaluate("() => !performance.getEntriesByType('resource').some(r => /stijl_karren|stijl_handel|tijd_/.test(r.name))"), 'A een moderne stad laadt de oude tijden niet')
        # een vlak stuk land zonder water of bomen, voor de rest van de test
        f.evaluate("() => { const s = __stad.stand(); for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { const t = s.grid[y][x]; t.building = { ...t.building, type: 'grass' }; t.zone = 'none' } }")

        # ── B ──
        cdp = ctx.new_cdp_session(q)
        def raak(soort, punten): cdp.send('Input.dispatchTouchEvent', {'type': soort, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(punten)]})
        def sleep(van, naar, stappen=12):
            raak('touchStart', [van])
            for i in range(1, stappen + 1):
                raak('touchMove', [(van[0] + (naar[0] - van[0]) * i / stappen, van[1] + (naar[1] - van[1]) * i / stappen)]); q.wait_for_timeout(16)
            raak('touchEnd', []); q.wait_for_timeout(400)
        onder = f.locator('.sm-balk button')
        maten = onder.evaluate_all("l => l.map(k => { const r = k.getBoundingClientRect(); return [r.x, r.right, r.width, r.height] })")
        check(len(maten) == 5 and all(m[0] >= 0 and m[1] <= 360 and m[2] >= 60 and m[3] >= 44 for m in maten), 'B vijf grote knoppen onderin, helemaal in beeld (360 breed)')
        check(onder.all_inner_texts() == ['Kijken', 'Bouwen', 'Weg', 'Slopen', 'Mijn stad'], 'B elke knop heeft een naam')
        sleep((200, 330), (120, 230)); check(f.evaluate(TEL).get('road', 0) == 0, 'B met het pijltje schuift de kaart, er wordt niets gebouwd')
        onder.nth(2).tap(); sleep((100, 300), (260, 380)); weg = f.evaluate(TEL).get('road', 0)
        check(weg >= 6, 'B slepen met één vinger legt een hele weg (%s vakjes)' % weg)
        q.touchscreen.tap(180, 440); q.wait_for_timeout(500)
        check(f.evaluate(TEL).get('road', 0) == weg + 1, 'B een tik legt één stukje weg')
        f.locator('[data-menu=bouw]').tap(); f.locator('[data-gereed=zone_residential]').tap(); sleep((180, 320), (260, 340)); wijk = f.evaluate(TEL)['zone']
        check(wijk >= 4, 'B slepen tekent een woonwijk (%s vakjes)' % wijk)
        check(f.locator('.sm-bouw').is_visible() and f.locator('.sm-bouw').bounding_box()['height'] < 200, 'B de bouwstrook blijft open en is laag, zodat je de stad ziet (%s)' % f.locator('.sm-bouw').bounding_box())
        kaal = []
        for tab in f.locator('.sm-tabs button').all():
            tab.tap(); q.wait_for_timeout(250)
            kaal += f.evaluate("() => [...document.querySelectorAll('.sm-kaart')].filter(k => !k.querySelector('canvas').dataset.klaar || !/\\d|gratis/.test(k.querySelector('.sm-prijs').textContent)).map(k => k.dataset.gereed)")
        check(not kaal and f.locator('.sm-tabs button').count() == 7, 'B zeven tabbladen, elk kaartje heeft een tekening en een prijs %s' % kaal)
        foto(q, 'menu')
        f.evaluate("() => { __stad.stand().stats.money = 100 }"); f.locator('[data-tab=bijzonder]').tap(); f.locator('[data-gereed=museum]').tap(); q.wait_for_timeout(200)
        check('nodig' in f.locator('.sm-regels').inner_text() and f.evaluate("() => __stad.stand().selectedTool") == 'zone_residential', 'B te duur: je leest hoeveel je nog nodig hebt')
        f.evaluate("() => { __stad.stand().stats.money = 100000 }")
        f.locator('[data-menu=stad]').tap(); check(f.locator('.sm-stad [data-scherm]').count() == 4 and f.locator('.sm-stad [data-laag]').count() == 8, 'B Mijn stad: vier schermen en acht kaartlagen')
        f.locator('[data-menu=select]').tap(); f.locator('[data-menu=stad]').tap(); f.locator('[data-laag=power]').tap(); q.wait_for_timeout(300); check('Stroom' in f.locator('.sm-regels').inner_text(), 'B de kaartlaag staat in beeld')
        f.locator('[data-uit=laag]').tap(); check(wacht(f, "() => !document.querySelector('.sm-regels')", 5000), 'B en met één tik weer uit')
        foto(q, 'bouwen')
        # ── C ──
        voor = f.evaluate(TEL); raak('touchStart', [(120, 300)]); raak('touchStart', [(120, 300), (240, 420)])
        for i in range(1, 9): raak('touchMove', [(120 - i * 5, 300 - i * 5), (240 + i * 5, 420 + i * 5)]); q.wait_for_timeout(16)
        raak('touchEnd', []); q.wait_for_timeout(400)
        na = f.evaluate(TEL); check(all(na.get(k) == voor.get(k) for k in ('road', 'zone', 'tree', 'water')), 'C twee vingers (zoomen) bouwen niets')   # huisjes mogen intussen vanzelf groeien

        # ── D ──
        f.evaluate("""async () => { const w = ms => new Promise(r => setTimeout(r, ms)), g = () => __stad.game.current
            const zet = async (t, l) => { g().setTool(t); await w(250); for (const [x, y] of l) g().placeAtTile(x, y); await w(250) }
            const L = (x0, x1, y0, y1) => { const r = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) r.push([x, y]); return r }
            for (const x of [4, 8, 12, 16]) await zet('road', L(x, x, 4, 22)); await zet('road', L(4, 16, 12, 12))
            await zet('power_plant', [[2, 6]]); await zet('power_plant', [[2, 15]]); await zet('water_tower', [[3, 9]]); await zet('water_tower', [[3, 19]])
            await zet('zone_residential', L(5, 7, 4, 11)); await zet('zone_residential', L(5, 7, 13, 20)); await zet('zone_commercial', L(9, 11, 4, 11)); await zet('zone_industrial', L(13, 15, 4, 11))
            g().setTool('select'); g().setSpeed(3) }""")
        check(wacht(q, "() => window.__stekstad.hoogste() >= 100", 120000), 'D de stad groeit tot 100 inwoners (%s)' % q.evaluate("() => window.__stekstad.hoogste()"))
        check(wacht(q, "() => window.__scores.length && window.__scores[0] >= 100", 5000), 'D je record gaat naar het scorebord: %s' % q.evaluate("() => window.__scores"))
        check('inwoners' in q.locator('.stk-feest').text_content(), 'D een feestje bij de mijlpaal')
        foto(q, 'stad')
        # ── E ──
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))")
        check(wacht(f, "() => __stad.stand().speed === 0", 3000), 'E pauze via ☰: de stad staat stil')
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        check(wacht(f, "() => __stad.stand().speed === 3", 3000), 'E verder: weer net zo snel als eerst')
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.wait_for_timeout(2000)
        voor = f.evaluate(TEL)
        check(q.evaluate("() => Object.keys(localStorage).filter(k => k !== 'fibro_taal').length") == 0, 'E de stad staat niet in de localStorage van Stekky')
        q.close(); q = lege_spelpagina(ctx, 'stad2'); q.evaluate("() => { window.__stekstadTest = 1 }")
        start_spel(q, 'isocity-ui.js', {'solo': 'record:100'}); wacht(q, KLAAR, 60000)
        f = venster(q)
        check(f.evaluate(TEL)['road'] == voor['road'] and 'Marcelstad' in kop(q), 'E dicht en weer open: dezelfde stad, Verder bouwen')
        # ── F ──
        q.locator('[data-keus=nieuw]').click(); check('Weet je het zeker?' in kop(q), 'F nieuwe stad: eerst een vraag'); q.locator('[data-keus=terug]').click()
        q.locator('[data-keus=regels]').click(); check('Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).' in kop(q), 'F spelregels met de maker'); q.locator('[data-keus=terug]').click()
        q.locator('[data-keus=verder]').click(); check(wacht(f, "() => __stad.stand().speed > 0", 4000) and not kop(q), 'F verder bouwen')
        ctx.close()

        # ── G ──
        ctx = context(b, 740, 360, has_touch=True, user_agent=UA)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en'); q.goto(BASIS + 'spel.html?spel=isocity&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, KLAAR, 60000) and 'Start your city' in kop(q), 'G Engels via spel.html: %s' % kop(q)[:40])
        q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click()
        check(wacht(venster(q), "() => document.body.innerText.includes('Skip All Tips') && document.body.innerText.includes('Funds')", 15000), 'G het spel zelf ook in het Engels, liggend')
        foto(q, 'liggend'); ctx.close()
        ctx = context(b, 1280, 800); q = lege_spelpagina(ctx, 'pc'); start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, KLAAR, 60000)
        q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click()
        check(wacht(venster(q), "() => document.body.innerText.includes('Kaartje') || document.body.innerText.includes('KAARTJE')", 10000), 'G op de computer: het grote scherm met het kaartje')
        q.wait_for_timeout(1500); foto(q, 'pc'); ctx.close()
        ctx = context(b, 390, 844, has_touch=True); nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store'); q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=isocity] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=isocity] .item-bron'); return e && [e.textContent, e.querySelector('a').href] }")
        check(bron and 'Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/amilich/isometric-city', 'G Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
