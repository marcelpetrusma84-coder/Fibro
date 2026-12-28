# proef517 (28 dec 2026, Marcel: "een lucht/skybox"): de lucht achter Stekstad 🏙️ (stadslucht.js, tests/gen/isocity/lucht.tsx
# en eiland.ts). Op de oude versie (een donker vlak achter de stad) mislukt alles.
#  A. overdag blauw, 's avonds oranje, 's nachts donker met sterren; regen grijs
#  B. de wolken drijven en schuiven langzamer mee dan de stad; je kunt er gewoon doorheen tikken
#  C. midden in de stad (geen lucht te zien) tekent hij niets
#  D. onder de stad zit de rand van het eiland
#  E. minder beweging: de wolken staan stil; liggend en op de computer vult hij het scherm
#  F. de vier luchten van Marcel (dag, avond, nacht, regen) worden gebruikt
# python3 -I proef517.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/517-' + n + '.png')
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
# de gemiddelde kleur van een strook lucht (deel van de hoogte)
KLEUR = "([van, tot]) => { const c = document.querySelector('.stad-lucht'), h = c.height, d = c.getContext('2d').getImageData(0, h * van | 0, c.width, h * (tot - van) | 0).data, t = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (const j of [0, 1, 2]) t[j] += d[i + j]; return t.map(v => Math.round(v / (d.length / 4))) }"

try:
    with sync_playwright() as p:
        b = browser(p)
        def open_(ctx):
            q = lege_spelpagina(ctx, 'lucht'); q.evaluate("() => { window.__stekstadTest = 1 }")
            start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
            q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-n]').click(); q.locator('[data-keus=beginnen]').click()
            f = venster(q); tip = f.get_by_text('Geen tips meer')
            try: tip.click(timeout=8000)
            except Exception: pass
            check(wacht(f, "() => window.__lucht && document.querySelector('.stad-lucht')", 10000), 'de lucht is er')
            f.evaluate("() => __stad.game.current.setSpeed(0)"); return q, f
        def zet(q, f, uur, soort):
            f.evaluate("w => window.dispatchEvent(new MessageEvent('message', { data: { stekky: 'weer', aan: true, echt: w }, source: parent, origin: location.origin }))", {'soort': soort, 't': 12})
            f.evaluate("u => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: { ...__stad.game.current.latestStateRef.current, hour: u, speed: 0 } }))", uur); q.wait_for_timeout(4500)

        ctx = context(b, 360, 640, has_touch=True); q, f = open_(ctx)
        # ver uitzoomen met het wiel, zodat je de lucht ziet
        doos = f.locator('.touch-none.overflow-hidden').first
        for _ in range(14): doos.dispatch_event('wheel', {'deltaY': 240, 'clientX': 180, 'clientY': 300, 'bubbles': True, 'cancelable': True})
        q.wait_for_timeout(600)

        # ── F ──
        check(wacht(f, '() => __lucht.stand().platen', 10000), 'F de luchten van Marcel zijn geladen')

        # ── A ──
        zet(q, f, 12, 'zon'); dag = f.evaluate(KLEUR, [0, .4]); foto(q, 'dag')
        check(dag[2] > 200 and dag[2] > dag[0] + 40, 'A overdag blauw (%s)' % dag)
        zet(q, f, 18, 'zon'); avond = f.evaluate(KLEUR, [.5, .9]); foto(q, 'avond')
        check(avond[0] > avond[2] + 40, "A 's avonds oranje (%s)" % avond)
        zet(q, f, 23, 'zon'); nacht = f.evaluate(KLEUR, [0, .4]); foto(q, 'nacht')
        check(sum(nacht) < sum(dag) * .85 and f.evaluate("() => __lucht.stand().sterren") > .9, "A 's nachts donker met sterren (%s)" % nacht)
        zet(q, f, 12, 'regen'); regen = f.evaluate(KLEUR, [0, .4]); foto(q, 'regen')
        check(regen[2] < dag[2] - 40 and regen[2] - regen[0] < dag[2] - dag[0], 'A regen: een grijze lucht (%s)' % regen)
        for s in ('sneeuw', 'onweer', 'bewolkt', 'mist'):
            if PLAAT: zet(q, f, 12, s); foto(q, s)

        if PLAAT: zet(q, f, 23, 'regen'); foto(q, 'nachtregen'); zet(q, f, 6, 'zon'); foto(q, 'ochtend')

        # ── B ──
        zet(q, f, 12, 'zon'); d1 = f.evaluate("() => __lucht.stand()"); q.wait_for_timeout(1000); d2 = f.evaluate("() => __lucht.stand()")
        check(d2['drijf'] > d1['drijf'] and 3 <= d2['beelden'] - d1['beelden'] <= 16, 'B de wolken drijven, zuinig (%d beelden per seconde)' % (d2['beelden'] - d1['beelden']))
        check(f.evaluate("() => { const e = document.elementFromPoint(180, 300); return e.tagName === 'CANVAS' && !e.classList.contains('stad-lucht') }"), 'B de lucht ligt achter de stad')

        # ── D ── de kaart naar de onderste rand schuiven
        def schuif(dy):
            for _ in range(8 if dy < 0 else 1):
                q.mouse.move(180, 370); q.mouse.down(button='middle'); q.wait_for_timeout(60); q.mouse.move(180, 370 + dy / 2); q.mouse.move(180, 370 + dy); q.wait_for_timeout(60); q.mouse.up(button='middle'); q.wait_for_timeout(60)
            q.wait_for_timeout(500)
        schuif(-195); foto(q, 'rand')
        BRUIN = "() => { const c = document.querySelector('.touch-none.overflow-hidden > canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let bruin = 0, leeg = 0; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) leeg++; else if ((d[i] === 125 && d[i + 1] === 86) || (d[i] === 102 && d[i + 1] === 68)) bruin++ } return [bruin, leeg] }"
        r = f.evaluate(BRUIN); check(r[0] > 300 and r[1] > 5000, 'D de rand van het eiland, en daaronder open lucht (%s)' % r)

        # ── C ──
        for _ in range(3): schuif(150)
        for _ in range(12): doos.dispatch_event('wheel', {'deltaY': -240, 'clientX': 180, 'clientY': 200, 'bubbles': True, 'cancelable': True})
        q.wait_for_timeout(800); a = f.evaluate("() => __lucht.stand().beelden"); q.wait_for_timeout(1000); foto(q, 'dichtbij')
        check(f.evaluate("() => __lucht.stand().beelden") == a, 'C geen lucht te zien: niets tekenen'); ctx.close()

        # ── E ──
        for naam, br, ho, extra in (('liggend', 740, 360, {'has_touch': True, 'reduced_motion': 'reduce'}), ('computer', 1280, 800, {})):
            ctx = context(b, br, ho, **extra); q, f = open_(ctx); f.locator('.touch-none.overflow-hidden').first.dispatch_event('wheel', {'deltaY': 900, 'clientX': 300, 'clientY': 200, 'bubbles': True, 'cancelable': True})
            for _ in range(12): f.locator('.touch-none.overflow-hidden').first.dispatch_event('wheel', {'deltaY': 240, 'clientX': 300, 'clientY': 200, 'bubbles': True, 'cancelable': True})
            zet(q, f, 12, 'zon'); foto(q, naam)
            check(f.evaluate("() => { const a = document.querySelector('.stad-lucht').getBoundingClientRect(), d = document.querySelector('.touch-none.overflow-hidden').getBoundingClientRect(); return a.width === d.width && a.height === d.height }"), 'E %s: de lucht vult het scherm' % naam)
            if extra: d = f.evaluate("() => __lucht.stand().drijf"); q.wait_for_timeout(700); check(d == 0 and f.evaluate("() => __lucht.stand().drijf") == 0, 'E minder beweging: de wolken staan stil')
            ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
