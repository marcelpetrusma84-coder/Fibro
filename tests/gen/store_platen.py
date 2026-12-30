"""store_platen.py (30 dec 2026) - de grote plaatjes bovenaan de Stekky Store: echte beelden uit HexGP, Citera en Edelmijn.
Een spel erbij: een functie hieronder, en een regel in UITGELICHT (storegroepen.js).
Opnieuw maken: node tests/tools/bouw-site.mjs && python3 tests/gen/store_platen.py _site [hexgl isocity edelmijn]
"""
import sys, os, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
from proefhulp import *
from playwright.sync_api import sync_playwright
from PIL import Image
UIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'store')


def bewaar(naam, png, vak=None):
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if vak: im = im.crop(vak)
    b, h = im.size; doel = 16 / 9   # het midden, 16:9
    if b / h > doel: n = int(h * doel); im = im.crop(((b - n) // 2, 0, (b - n) // 2 + n, h))
    else: n = int(b / doel); im = im.crop((0, (h - n) // 2, b, (h - n) // 2 + n))
    im = im.resize((960, 540), Image.LANCZOS); pad = os.path.join(UIT, naam + '.webp'); im.save(pad, quality=60, method=6); print(naam, os.path.getsize(pad))


def hexgl(b):
    ctx = context(b, 1280, 720); q = lege_spelpagina(ctx, 'hexgp'); q.evaluate("() => localStorage.setItem('fibro_hexgl_baan', JSON.stringify('strand'))")
    start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag [data-keus=snel], .hx-laag button')", 60000)
    wacht(q, "() => window.__hexgl.geladen ? window.__hexgl.geladen() : true", 60000); q.wait_for_timeout(4000)
    k = lambda x: q.locator('.hx-laag [data-keus=%s]' % x).click()
    if q.locator('.hx-laag [data-keus=computer]').count() == 0: k('meer')
    k('computer'); k('normaal'); k('aantal-3'); hexgp_door(q, os.environ.get('BAAN', 'strand'))
    wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 90000)
    q.evaluate("() => window.__hexgl.race().automaat(true)")
    q.add_style_tag(content='.hx-overlay,.hx-pad,.hx-plaats,.hx-item,.hx-kop,[class*=hx-]:not(.hx-main):not(.hx-buhne):not(.hx){visibility:hidden!important}.hx-main,.hx-main *{visibility:visible!important}')
    for i, ms in enumerate((900, 1500, 2500, 4000, 6000)):
        q.wait_for_timeout(ms); open('/tmp/hex%d.png' % i, 'wb').write(q.screenshot())
    n = int(os.environ.get('HEX', '2')); bewaar('hexgl', open('/tmp/hex%d.png' % n, 'rb').read(), (110, 60, 1170, 656))   # /tmp/hex0.png tot hex4.png: kies de mooiste met HEX=n; ctx.close()


def edelmijn(b):
    ctx = context(b, 390, 844, has_touch=True, device_scale_factor=3); q = lege_spelpagina(ctx, 'mijn'); start_spel(q, 'edelmijn-ui.js', {'solo': 'record:0'}); wacht(q, "() => !!window.__mijn", 20000); q.wait_for_timeout(1500)
    q.evaluate("""() => { const { M, LEVELS } = window.__mijn, lv = LEVELS.find(l => l.doelen.length > 1 && l.kleuren >= 5) || LEVELS[5]; const s = M.nieuwSpel(lv, Math.random)
        const zet = (x, y, sp) => { const c = M.cel(s, x, y); if (c && c.s) c.s.sp = sp }; zet(3, 4, 'boorH'); zet(5, 4, 'tnt'); zet(2, 5, 'nucleair'); window.__mijn.begin(lv.nummer, s) }""")
    q.wait_for_timeout(1500); r = q.locator('.mijn-bord').bounding_box(); d = 3
    open('/tmp/mijn.png', 'wb').write(q.screenshot()); h = r['width'] * 9 / 16; y = r['y'] + (r['height'] - h) / 2
    bewaar('edelmijn', open('/tmp/mijn.png', 'rb').read(), tuple(int(v * d) for v in (r['x'], y, r['x'] + r['width'], y + h))); ctx.close()


def isocity(b):
    ctx = context(b, 1280, 720); q = lege_spelpagina(ctx, 'stad'); q.evaluate("() => { window.__stekstadTest = 1; localStorage.setItem('fibro_isocity_weer', '{\"uit\":true}') }")
    start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
    q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click(); f = [x for x in q.frames if 'vendor/isocity' in x.url][-1]
    try: f.locator('.su-dicht').click(timeout=15000)
    except Exception: pass
    # een echt stadje neerzetten: wegen in blokken, met huizen, winkels, torens, een park en water
    f.evaluate("""() => { const R = (a, i) => a[i % a.length]; window.dispatchEvent(new CustomEvent('stekky-stand', { detail: p => ({ ...p, hour: 12, grid: p.grid.map((r, y) => r.map((v, x) => {
        const n = p.grid.length, dx = x - n / 2, dy = y - n / 2, d = Math.hypot(dx, dy), h = (x * 7 + y * 13 + (x * y) % 5)
        let t = 'grass', z = 'none'
        if (dx > 9 && Math.abs(dy) < 14) t = 'water'
        else if (d < 15 && (x % 4 === 0 || y % 4 === 0)) t = 'road'
        else if (d < 6) { t = R(['shop_small', 'shop_medium', 'office_low', 'shop_small', 'house_medium'], h); z = 'commercial' }
        else if (d < 14) { t = R(['house_small', 'house_medium', 'house_small', 'tree', 'house_medium', 'park', 'house_small'], h); z = t.startsWith('house') ? 'residential' : 'none' }
        else if (h % 3 === 0) t = 'tree'
        return { ...v, zone: z, building: { ...v.building, type: t, level: 1 + h % 3, population: 6, powered: true, watered: true, constructionProgress: 100, abandoned: false } } })) }) })) }""")
    q.wait_for_timeout(2500)
    # alleen de stad in beeld: menu's weg, en schuiven tot het midden van de stad midden in beeld staat
    f.evaluate("() => { window.addEventListener('stekky-zicht', e => { window.__zicht = e.detail }) }")
    if f.locator('[data-menu=bouw]').count() and f.locator('.sm-tabs').count(): f.locator('[data-menu=bouw]').click(); q.wait_for_timeout(600)
    vak = f.locator('.touch-none.overflow-hidden').first
    for _ in range(int(os.environ.get('ZOOM', '2'))): vak.dispatch_event('wheel', {'deltaY': -100, 'clientX': 640, 'clientY': 300, 'bubbles': True, 'cancelable': True}); q.wait_for_timeout(250)
    for _ in range(8):
        r = vak.bounding_box(); z = f.evaluate("() => [__zicht.offset.x, __zicht.offset.y, __zicht.zoom, __stad.stand().gridSize]")
        dx, dy = r['width'] / 2 - (z[0] + 32 * z[2]), r['height'] / 2 - (z[1] + z[3] / 2 * 38.4 * z[2])
        if abs(dx) + abs(dy) < 20: break
        dx, dy = max(-300, min(300, dx)), max(-200, min(200, dy)); mx, my = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        q.mouse.move(mx, my); q.mouse.down(button='middle'); q.mouse.move(mx + dx, my + dy, steps=6); q.mouse.up(button='middle'); q.wait_for_timeout(400)
    q.wait_for_timeout(3000); open('/tmp/stad.png', 'wb').write(q.screenshot()); r = vak.bounding_box(); bewaar('isocity', open('/tmp/stad.png', 'rb').read(), tuple(int(v) for v in (r['x'] + 110, r['y'] + 4, r['x'] + r['width'] - 200, r['y'] + r['height'] - 4))); ctx.close()


with sync_playwright() as p:
    b = browser(p)
    for n in sys.argv[2:] or ('hexgl', 'isocity', 'edelmijn'):
        try: globals()[n](b)
        except Exception as e: print(n, 'FOUT', str(e)[:300])
    b.close()
