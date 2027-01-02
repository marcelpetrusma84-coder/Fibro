# proef524 (30 dec 2026, Marcel: "laten we van citera het menu aanpassen"): op de computer hetzelfde menu als op de telefoon
# (tests/gen/isocity/menu.tsx met pc), in plaats van de zijbalk van IsoCity. Op de oude versie mislukt A.
#  A. geen zijbalk; de strook met kaartjes staat meteen open, onder de stad; alles past op 1440 x 810 en op een lage laptop
#  B. kaartje kiezen en met de muis bouwen, precies op het vakje, ook na het dichtdoen van de strook (de stad wordt hoger)
#  C. toetsen: 4 = Parken, R weg, X slopen, Q kijken, E strook dicht en open; niet als er een venster openstaat
#  D. Zoeken, Begroting en Mijn stad (kaartlagen, groter); de uitleg ligt niet over het menu
#  E. Engels; op de telefoon staat de strook eerst dicht
# python3 -I proef524.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
def open_(ctx, eng=False):
    q = lege_spelpagina(ctx, 'stad'); q.evaluate("() => { window.__stekstadTest = 1 }")
    if eng: q.evaluate("() => { window.T = Object.assign(s => (window.FIBRO_EN || {})[s] || s, { taal: 'en' }) }")
    start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => !!document.querySelector('[data-keus=begin]')", 60000)
    wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
    for k in ('begin', 'tijd-n', 'beginnen'): q.locator('[data-keus=%s]' % k).click()
    f = venster(q); wacht(f, "() => document.querySelector('.sm-onder') && window.__stad && __stad.stand().speed === 1", 20000)
    return q, f
VAK = "(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight] }"
gereed = lambda f: f.evaluate("() => __stad.stand().selectedTool")
tab = lambda f: f.evaluate("() => { const t = document.querySelector('.sm-tabs [aria-selected=true]'); return t && t.dataset.tab }")
def bouw(q, f, soort, dx, dy):
    """klik op een punt van de kaart en zeg op welk vakje het gebouw kwam, en welk vakje daar echt ligt"""
    r_x, r_y, r_b, r_h = f.evaluate("() => { const r = document.querySelector('.touch-none.overflow-hidden').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }"); x_, y_ = r_b * dx, r_h * dy
    # 2 jan 2027: elke stad is anders; ligt er op dat punt water, neem dan het dichtstbijzijnde punt met gras (eerst mislukte de proef dan)
    x_, y_ = f.evaluate("""([x0, y0, w, h]) => { const z = window.__zicht, g = __stad.stand().grid, B = 64, H = B * 0.6; if (!z) return [x0, y0]
        const vak = (x, y) => { const a = (x - z.offset.x) / z.zoom - B / 2, b = (y - z.offset.y) / z.zoom - H / 2; return [Math.round((a / (B / 2) + b / (H / 2)) / 2), Math.round((b / (H / 2) - a / (B / 2)) / 2)] }
        const p = []; for (let dx = -400; dx <= 400; dx += 20) for (let dy = -240; dy <= 240; dy += 20) if (x0 + dx > 40 && x0 + dx < w - 40 && y0 + dy > 40 && y0 + dy < h - 40) p.push([x0 + dx, y0 + dy, Math.hypot(dx, dy)])
        const goed = p.sort((a, b) => a[2] - b[2]).find(([x, y]) => { const [i, j] = vak(x, y); return g[j] && g[j][i] && g[j][i].building.type === 'grass' }); return goed ? goed.slice(0, 2) : [x0, y0] }""", [x_, y_, r_b, r_h])
    # 30 dec 2026: pas klikken als daar de kaart ligt (op een trage computer ligt het menu dat dichtgaat er nog even overheen)
    vrij = wacht(f, "() => { const e = document.elementFromPoint(%f, %f); return !!e && e.tagName === 'CANVAS' && !!e.closest('.touch-none.overflow-hidden') }" % (r_x + x_, r_y + y_), 8000)
    if not vrij: print('     (er ligt iets over de kaart)')
    LIJST = "s => __stad.stand().grid.flatMap((r, j) => r.map((t, i) => t.building.type === s ? i + ',' + j : '').filter(Boolean))"
    eerst = f.evaluate(LIJST, soort)   # 30 dec 2026: alleen wat er bij deze klik bij komt telt
    r = f.evaluate("() => { const r = document.querySelector('.touch-none.overflow-hidden').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }")
    fr = q.locator('iframe').bounding_box(); x, y = x_, y_
    q.mouse.move(fr['x'] + r[0] + x, fr['y'] + r[1] + y); q.mouse.click(fr['x'] + r[0] + x, fr['y'] + r[1] + y)
    wacht(f, "() => __stad.stand().grid.some((r, j) => r.some((t, i) => t.building.type === '%s' && !%s.includes(i + ',' + j)))" % (soort, json.dumps(eerst)), 8000); q.wait_for_timeout(200)   # 30 dec 2026: tot het er staat, geen vaste tijd
    return f.evaluate("""([s, x, y, eerst]) => { const z = window.__zicht, g = __stad.stand().grid, uit = []; g.forEach((r, j) => r.forEach((t, i) => { if (t.building.type === s && !eerst.includes(i + ',' + j)) uit.push([i, j]) }))
        const B = 64, H = B * 0.6, a = (x - z.offset.x) / z.zoom - B / 2, b = (y - z.offset.y) / z.zoom - H / 2; return { uit, hier: [Math.round((a / (B / 2) + b / (H / 2)) / 2), Math.round((b / (H / 2) - a / (B / 2)) / 2)] } }""", [soort, x, y, eerst])
ZICHT = "() => { window.addEventListener('stekky-zicht', e => { window.__zicht = e.detail }); const s = __stad.stand(); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const t = s.grid[y][x]; t.building = { ...t.building, type: 'grass' }; t.zone = 'none' } }"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1440, 810); q, f = open_(ctx)
        # ── A ──
        check(f.evaluate("() => !document.querySelector('.ml-56') && !document.body.innerText.includes('Gereedschap')"), 'A geen zijbalk meer')
        check(tab(f) == 'basis' and f.locator('.sm-kaart').count() == 6, 'A de strook met kaartjes staat meteen open')
        s, k = f.evaluate(VAK, '.sm-pc'), f.evaluate(VAK, '.touch-none.overflow-hidden')
        check(s[3] <= s[5] + 1 and abs(k[3] - s[1]) < 3 and s[0] == 0 and abs(s[2] - s[4]) < 1, 'A het menu staat helemaal in beeld, onder de stad (%s / %s)' % (s, k))
        wacht(f, "() => !!document.querySelector('.su')", 15000); q.wait_for_timeout(300)
        t = f.evaluate(VAK, '.su'); check(t[3] <= s[1] + 2, 'D de uitleg ligt niet over het menu (%s)' % t)
        f.locator('.su-dicht').click(); q.wait_for_timeout(500)
        # ── B ──
        f.evaluate(ZICHT); f.locator('.touch-none.overflow-hidden').first.dispatch_event('wheel', {'deltaY': -100, 'clientX': 600, 'clientY': 200, 'bubbles': True, 'cancelable': True}); q.wait_for_timeout(500)
        f.locator('[data-tab=parken]').click(); f.locator('[data-gereed=park]').click(); check(gereed(f) == 'park' and 'Klein park' in f.locator('.sm-regel').inner_text(), 'B een kaartje kiezen')
        r = bouw(q, f, 'park', .5, .5); check(r['uit'] == [r['hier']], 'B met de muis bouwen, precies op het vakje (%s)' % r)
        hoog = f.evaluate(VAK, '.touch-none.overflow-hidden'); f.locator('[data-menu=bouw]').click(); q.wait_for_timeout(500)
        nu = f.evaluate(VAK, '.touch-none.overflow-hidden'); c = f.evaluate(VAK, '.touch-none.overflow-hidden canvas')
        check(tab(f) is None and nu[3] > hoog[3] + 120 and abs(c[3] - nu[3]) < 2, 'B strook dicht: meer stad, en de tekening groeit mee (%s -> %s)' % (hoog[3], c[3]))
        r = bouw(q, f, 'park', .5, .7); check(r['uit'] == [r['hier']], 'B ook dan precies op het vakje (%s)' % r)
        # ── C ──
        for toets, wat in (('4', None), ('r', 'road'), ('x', 'bulldoze'), ('q', 'select')):
            q.keyboard.press(toets); q.wait_for_timeout(250)
            check(tab(f) == 'parken' if wat is None else gereed(f) == wat, 'C toets %s (%s, %s)' % (toets, tab(f), gereed(f)))
        q.keyboard.press('e'); q.wait_for_timeout(250); dicht = tab(f) is None; q.keyboard.press('e'); q.wait_for_timeout(250); check(dicht and tab(f) == 'parken', 'C toets E: strook dicht en open')
        # ── D ──
        f.locator('[data-scherm=budget]').click(); check(wacht(f, "() => document.querySelector('[role=dialog]')", 5000) and 'egroting' in f.locator('[role=dialog]').first.inner_text(), 'D Begroting')
        q.keyboard.press('r'); q.wait_for_timeout(200); check(gereed(f) == 'select', 'C met een venster open doen de toetsen niets'); q.keyboard.press('Escape'); q.wait_for_timeout(500)
        f.locator('[data-zoek]').click(); check(wacht(f, "() => !!document.querySelector('[role=dialog] input')", 5000), 'D Zoeken'); q.keyboard.press('Escape'); q.wait_for_timeout(500)
        f.locator('[data-menu=stad]').click(); check(f.locator('.sm-stad [data-laag]').count() == 8 and f.locator('.sm-stad [data-scherm]').count() == 0, 'D Mijn stad: de kaartlagen, de schermen staan al in de balk')
        f.locator('[data-laag=power]').click(); q.wait_for_timeout(300); check('Stroom' in f.locator('.sm-regel').inner_text() and tab(f) == 'parken', 'D kaartlaag Stroom, en de strook is er weer')
        ctx.close()
        ctx = context(b, 1280, 620); q, f = open_(ctx, eng=True)
        s = f.evaluate(VAK, '.sm-pc'); k = f.evaluate(VAK, '.touch-none.overflow-hidden')
        check(s[3] <= s[5] + 1 and k[3] - k[1] > 180, 'A op een lage laptop past alles, met genoeg stad (%s / %s)' % (s, k))
        t = f.locator('.sm-pc').inner_text(); check(all(w in t for w in ('Look', 'Build', 'Road', 'Demolish', 'Search', 'Budget', 'Parks')), 'E Engels'); ctx.close()
        ctx = context(b, 390, 844, has_touch=True, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'); q, f = open_(ctx)
        check(tab(f) is None and f.locator('.sm-pc').count() == 0 and f.locator('.sm-rechts').count() == 0, 'E op de telefoon is er niets veranderd'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
