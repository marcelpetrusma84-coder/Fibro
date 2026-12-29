# proef523 (29 dec 2026, Marcel: "sneller laden"): HexGP laadt snel.
#  A. de scripts van HexGL worden tegelijk opgevraagd (vroeger één voor één) en draaien in de goede volgorde
#  B. HexGP haalt geen speelkaarten op (kaartspel-hulp.js doet dat pas bij de eerste kaart)
#  C. elk plaatje, elke vorm en elk geluid heeft een vingerafdruk (hexgl-bestanden.js)
#  D. op de gebouwde site: de tweede keer komen ze uit de kast van de portier, niet van internet
# Op de oude versie mislukken A, B en C.
# python3 -I proef523.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

GEBOUWD = os.path.exists(os.path.join(MAP, 'vingerafdrukken.json'))
def laad(q):
    q.evaluate("() => localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0, klasse: 0 }))")
    start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
    return wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000)

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 640, 360, has_touch=True); q = lege_spelpagina(ctx, 'a')
        adressen = []; q.on('request', lambda r: adressen.append(r.url))
        bezig = {'nu': 0, 'max': 0, 'vast': True}
        def script(route):   # elk script even vasthouden: komen ze tegelijk, dan staan er veel open
            bezig['nu'] += 1; bezig['max'] = max(bezig['max'], bezig['nu'])
            if bezig['vast']: wachtend.append(route)
            else: route.continue_()
        wachtend = []; ctx.route('**/vendor/hexgl/bkcore/**', script)
        q.evaluate("() => localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0, klasse: 0 }))")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); q.wait_for_timeout(1500)
        check(bezig['max'] >= 8, 'A de scripts tegelijk: %d' % bezig['max'])
        bezig['vast'] = False
        for r in wachtend: r.continue_()
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'A de baan is klaar')
        q.wait_for_timeout(500)
        kaarten = [a for a in adressen if '/kaarten/' in a]; check(not kaarten, 'B geen speelkaarten opgehaald: %d' % len(kaarten))
        spul = [a for a in adressen if re.search(r'/vendor/hexgl/(textures[a-z.]*|geometries|schepen|audio)/', a)]
        zonder = [a for a in spul if not re.search(r'[?]v=' + ('[0-9a-f]{10}$' if GEBOUWD else '1$'), a)]
        check(len(spul) > 30 and not zonder, 'C alles met een vingerafdruk: %d bestanden %s' % (len(spul), zonder[:3]))
        ctx.close()
        if GEBOUWD:
            ctx = context(b, 640, 360, has_touch=True, service_workers='allow'); q = lege_spelpagina(ctx, 'b')
            q.evaluate("async () => { await navigator.serviceWorker.register('./service-worker.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(k => navigator.serviceWorker.addEventListener('controllerchange', k)) }")
            check(laad(q), 'D de eerste keer'); q.wait_for_timeout(1500)
            n = q.evaluate("async () => { let n = 0; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (/vendor\\/hexgl\\/(textures|geometries)/.test(r.url)) n++; return n }")
            check(n > 25, 'D bewaard op het toestel: %d' % n)
            net = []; ctx.on('request', lambda r: net.append(r.url) if r.service_worker else None)
            q.goto(BASIS + 'manifest.json'); q.evaluate("() => { document.body.innerHTML = '<div id=\"spelOverlay\"><div id=\"spelTitelBar\"></div><div id=\"spelInhoud\" style=\"position:fixed;inset:0\"></div></div>' }")
            check(laad(q), 'D de tweede keer')
            opnieuw = [a for a in net if re.search(r'/vendor/hexgl/(textures[a-z.]*|geometries)/', a)]
            check(not opnieuw, 'D niets opnieuw van internet: %s' % opnieuw[:3])
        b.close()
except Exception as e:
    check(False, 'proef onderbroken: ' + str(e)[:300])
klaar()
