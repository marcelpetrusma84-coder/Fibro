# proef510 (26 dec 2026, Marcel: "Maak het dat je elkaars stad kan bezoeken en samen iets kan doen"): Stekstad 🏙️ samen met
# een vriend. Twee telefoons op één spelkanaal (zoals in de chat), met spelnet.js; elk met een eigen browser en opslag.
#  A. allebei het samen-scherm; wie geen stad heeft, kan alleen op bezoek of zelf beginnen
#  B. op bezoek: Marcel moet eerst ja zeggen; Tijn ziet dezelfde stad, zonder gereedschap, en kan niets bouwen
#  C. valsspelen: verzoeken van een gast die niet mag bouwen, of om te slopen, doet de telefoon van Marcel niet
#  D. 👷 aan: Tijn bouwt met zijn vinger, Marcel ziet het en betaalt; wat Marcel bouwt, ziet Tijn
#  E. briefje: Tijn plakt er een, Marcel ziet het met zijn naam; cadeautje: één keer per dag $2.500
#  F. Tijn gaat naar huis: Marcel krijgt een melding, en Tijn heeft nog zijn eigen (lege) begin: niets van Marcel bewaard
#  G. uitnodigen om samen te bouwen: meteen mogen bouwen; Marcel sluit het spel: Tijn gaat vanzelf terug
#  H. nee zeggen kan ook; Stekstad staat bij de spellen met een vriend; alles past op 360 breed
# Op de oude versie (alleen spelen) mislukt alles.
# python3 -I proef510.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
def venster(q):
    l = [f for f in q.frames if 'vendor/isocity' in f.url]; return l[-1]
def laag(q): return q.evaluate("() => { const l = document.querySelector('.stk .sl-laag'); return l && l.style.display === 'flex' ? l.innerText : '' }")
def feest(q): return q.evaluate("() => document.querySelector('.stk-feest').textContent")
def keus(q, k): q.locator('.stk [data-keus=%s]' % k).click()
def knop(q, k): q.locator('.stk-balk [data-samen=%s]' % k).click()
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/510-' + n + '.png')
WEG = "() => __stad.stand().grid.flat().filter(t => t.building.type === 'road').length"
IS = "([x, y]) => __stad.stand().grid[y][x].building.type"
def tot(q, f, js, arg, wil, ms=12000):
    for _ in range(ms // 200):
        try:
            if f().evaluate(js, arg) == wil: return True
        except Exception: pass
        q.wait_for_timeout(200)
    return False
# de berichten van de ene telefoon naar de andere: twee losse browsers, dus het kanaal loopt via deze test
KAN = """nr => { const lui = {}; window.__in = (e, p) => { for (const f of (lui[e] || [])) f({ payload: p }) }
  window.__kanaal = { on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return this }, send(m) { window.__uit(m.event, m.payload); return Promise.resolve('ok') } } }"""

try:
    with sync_playwright() as p:
        b = browser(p); q = {}; post = []
        def telefoon(nr):
            ctx = context(b, 360, 640, has_touch=True, user_agent=UA)
            t = lege_spelpagina(ctx, 'telefoon%d' % nr); q[nr] = t
            t.expose_function('__uit', lambda e, d, van=nr: post.append((3 - van, e, d)))
            return ctx
        def start(nr, naam):
            q[nr].evaluate(KAN, nr); q[nr].evaluate("() => { window.__stekstadTest = 1 }")
            q[nr].evaluate("async ([een, naam]) => { await import('./taal.js'); (await import('./isocity-ui.js')).start({ spelKanaal: window.__kanaal, benIkSpeler1: een, vriendNaam: naam }) }", [nr == 1, naam])
        def bezorg(ms=1500):   # de post rondbrengen
            for _ in range(ms // 50):
                while post:
                    naar, e, d = post.pop(0)
                    if naar in q: q[naar].evaluate("([e, d]) => window.__in && window.__in(e, d)", [e, d])
                q[1].wait_for_timeout(50)
        def tot2(test, ms=20000):
            for _ in range(ms // 250):
                bezorg(250)
                try:
                    if test(): return True
                except Exception: pass
            return False
        c1, c2 = telefoon(1), telefoon(2)
        # ── A ── Marcel heeft een stad, Tijn niet
        start(1, 'Tijn')
        check(wacht(q[1], "() => window.__stekstad && window.__stekstad.klaar()", 60000), 'A Marcel: geladen')
        keus(q[1], 'begin'); keus(q[1], 'tijd-n'); q[1].locator('.stk-naam').fill('Marcelstad'); keus(q[1], 'beginnen')
        f1 = lambda: venster(q[1]); f2 = lambda: venster(q[2])
        tot(q[1], f1, "() => __stad.stand().cityName", None, 'Marcelstad')
        f1().get_by_text('Geen tips meer').click(timeout=15000)
        f1().evaluate("""async () => { const w = ms => new Promise(r => setTimeout(r, ms)), g = () => __stad.game.current, s = __stad.stand()
            for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { const t = s.grid[y][x]; t.building = { ...t.building, type: 'grass' }; t.zone = 'none' }
            g().setTool('road'); await w(300); for (let x = 3; x < 15; x++) g().placeAtTile(x, 8); await w(200); g().setTool('select') }""")
        start(2, 'Marcel')
        wacht(q[2], "() => window.__stekstad && window.__stekstad.klaar()", 60000)
        check(tot2(lambda: 'Op bezoek bij Marcel' in laag(q[2]) and 'Marcelstad' in laag(q[2])), 'A Tijn ziet dat Marcel er is, met zijn stad')
        check('Samen bouwen in mijn stad' not in laag(q[2]) and 'Begin je stad' in laag(q[2]), 'A zonder eigen stad kun je niemand uitnodigen')
        foto(q[2], 'samenscherm')
        # ── B ──
        keus(q[2], 'bezoek'); check(tot2(lambda: 'wil bij je stad op bezoek' in laag(q[1])), 'B Marcel krijgt de vraag'); foto(q[1], 'vraag')
        check('Wachten op antwoord' in laag(q[2]), 'B Tijn wacht op antwoord')
        keus(q[1], 'ja')
        check(tot2(lambda: not laag(q[2]) and f2().evaluate("() => __stad.stand().cityName") == 'Marcelstad', 45000), 'B Tijn is in Marcelstad')
        check(f2().evaluate(WEG) == f1().evaluate(WEG) == 12, 'B dezelfde wegen')
        check(not f2().locator('.fixed.bottom-0').first.is_visible() and q[2].locator('.stk-balk b').text_content() == '👀 Bij Marcel', 'B alleen kijken: geen gereedschap in beeld')
        f2().evaluate("async () => { __stad.game.current.setTool('road'); await new Promise(r => setTimeout(r, 200)); __stad.game.current.placeAtTile(5, 5); __stad.game.current.setTool('select') }"); bezorg(1500)
        check(f2().evaluate(IS, [5, 5]) == 'grass' and f1().evaluate(IS, [5, 5]) == 'grass', 'B bouwen lukt niet, ook niet in zijn eigen beeld')
        foto(q[2], 'opbezoek')
        # ── C ──
        q[2].evaluate("() => window.__stekstad.stuur({ t: 'zet', l: [[5, 5, 'road']] })"); bezorg(3000)
        check(f1().evaluate(IS, [5, 5]) == 'grass', 'C een verzoek zonder toestemming doet niets')
        # ── D ──
        knop(q[1], 'mag'); check(tot2(lambda: q[2].evaluate("() => window.__stekstad.samen().mag") and f2().locator('.fixed.bottom-0').first.is_visible()), 'D 👷 aan: Tijn krijgt gereedschap')
        q[2].evaluate("() => window.__stekstad.stuur({ t: 'zet', l: [[4, 8, 'bulldoze'], [4, 8, 'zone_water'], [-1, 2, 'road'], [2, 999, 'road'], ['x', 1, 'road'], [6, 6, 'constructor'], [6, 6, 'expand_city']] })"); bezorg(2500)
        check(f1().evaluate(IS, [4, 8]) == 'road' and f1().evaluate(IS, [6, 6]) == 'grass' and f1().evaluate(WEG) == 12, 'C slopen, water maken en onzin doet de telefoon van Marcel nooit')
        geld = f1().evaluate("() => __stad.stand().stats.money"); voor = f2().evaluate(WEG)
        f2().locator('.sm-balk [data-gereed=road]').tap()
        cdp = c2.new_cdp_session(q[2])
        def raak(s, l): cdp.send('Input.dispatchTouchEvent', {'type': s, 'touchPoints': [{'x': x, 'y': y} for x, y in l]})
        raak('touchStart', [(100, 420)])
        for i in range(1, 13): raak('touchMove', [(100 + i * 12, 420 + i * 6)]); q[2].wait_for_timeout(16)
        raak('touchEnd', [])
        check(tot2(lambda: f1().evaluate(WEG) >= 12 + 4), 'D Tijn sleept een weg, Marcel ziet hem (%s stukjes)' % (f1().evaluate(WEG) - 12))
        check(f1().evaluate("() => __stad.stand().stats.money") < geld, 'D de stad betaalt')
        check(f1().evaluate("() => __stad.stand().selectedTool") == 'select', 'D Marcel houdt zijn eigen gereedschap')
        f1().evaluate("async () => { const g = () => __stad.game.current; g().setTool('water_tower'); await new Promise(r => setTimeout(r, 200)); g().placeAtTile(10, 9); g().setTool('select') }")
        check(tot2(lambda: f2().evaluate(IS, [10, 9]) == 'water_tower'), 'D wat Marcel bouwt, ziet Tijn')
        check(tot2(lambda: f1().evaluate(WEG) == f2().evaluate(WEG)), 'D allebei dezelfde stad')
        foto(q[2], 'meebouwen')
        # ── E ──
        knop(q[2], 'briefje'); check(q[2].locator('.stk-keus button').count() == 8, 'E acht plaatjes'); foto(q[2], 'briefje')
        q[2].locator('[data-briefje="❤️"]').click(); q[2].wait_for_timeout(400); q[2].touchscreen.tap(180, 330)
        check(tot2(lambda: f1().locator('.stad-briefje').count() == 1 and f2().locator('.stad-briefje').count() == 1), 'E het briefje hangt bij allebei'); bezorg(400)
        f1().evaluate("() => document.querySelector('.stad-briefje').click()"); q[1].wait_for_timeout(200)
        check('Tijn' in f1().locator('.stad-briefje').text_content(), 'E met de naam van Tijn'); foto(q[1], 'eigenaar')
        geld = f1().evaluate("() => __stad.stand().stats.money")
        knop(q[2], 'cadeau'); check(tot2(lambda: 'Tijn geeft je stad' in feest(q[1])), 'E cadeautje: melding bij Marcel')
        check(f1().evaluate("() => __stad.stand().stats.money") >= geld + 2000, 'E $2.500 erbij')
        geld = f1().evaluate("() => __stad.stand().stats.money"); q[2].evaluate("() => localStorage.clear()")
        knop(q[2], 'cadeau'); bezorg(2000)
        check('Morgen weer' in feest(q[2]) and f1().evaluate("() => __stad.stand().stats.money") < geld + 2000, 'E maar één per dag, ook als je je telefoon leegmaakt')
        # ── F ──
        balk = q[2].locator('.stk-balk').bounding_box(); check(balk['x'] + balk['width'] <= 300 and q[2].evaluate("() => document.documentElement.scrollWidth") <= 360, 'H de balk past naast het menu (360 breed)')
        knop(q[2], 'weg'); check(tot2(lambda: 'is weer weg' in feest(q[1]) and not q[1].locator('.stk-balk').is_visible()), 'F Marcel ziet dat Tijn weg is')
        check(tot2(lambda: 'Begin je stad' in laag(q[2])), 'F Tijn is terug: nog steeds geen eigen stad')
        check(f2().evaluate("async () => (await indexedDB.databases()).length && await new Promise(k => { const o = indexedDB.open('stekky-isocity'); o.onsuccess = () => { const v = o.result.transaction('kv').objectStore('kv').get('isocity-game-state'); v.onsuccess = () => k(v.result === undefined) } })"), 'F de stad van Marcel is niet op de telefoon van Tijn bewaard')
        # ── G ── nu nodigt Marcel uit
        q[1].evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        c1.close(); del q[1]; post.clear()
        c1 = telefoon(1); start(1, 'Tijn'); wacht(q[1], "() => window.__stekstad && window.__stekstad.klaar()", 60000)
        keus(q[1], 'begin'); keus(q[1], 'tijd-n'); q[1].locator('.stk-naam').fill('Nieuwstad'); keus(q[1], 'beginnen'); tot(q[1], f1, "() => __stad.stand().cityName", None, 'Nieuwstad')
        q[1].evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))"); bezorg(3000)
        q[2].evaluate("() => window.__stekstad.stuur({ t: 'vraag' })"); check(tot2(lambda: 'wil bij je stad' in laag(q[1])), 'H nog een vraag'); keus(q[1], 'nee')
        check(tot2(lambda: 'Samen bouwen in mijn stad' in laag(q[1])), 'H nee zeggen: terug in het menu')
        keus(q[1], 'samenbouwen'); check(tot2(lambda: 'vraagt je mee te bouwen in Nieuwstad' in laag(q[2])), 'G Tijn wordt uitgenodigd'); keus(q[2], 'ja')
        check(tot2(lambda: not laag(q[2]) and f2().evaluate("() => __stad.stand().cityName") == 'Nieuwstad' and q[2].evaluate("() => window.__stekstad.samen().mag"), 45000), 'G samen bouwen: Tijn mag meteen bouwen')
        q[1].evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        check(tot2(lambda: 'Begin je stad' in laag(q[2]), 25000), 'G Marcel stopt: Tijn gaat vanzelf terug')
        # ── H ──
        s = open(os.path.join(MAP, 'studio-spellen.js'), encoding='utf-8').read(); i = s.index('"id":"isocity"')
        check('"vriend":true' in s[i:s.index('\n', i)], 'H Stekstad staat bij de spellen met een vriend')
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
