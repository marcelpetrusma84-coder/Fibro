# proef388 (3 dec 2026, Marcel): Stekky Studio, 🎨 Skin maken (studio-skin-ui.js, studio-skin.js, skinwidgets.js).
#  A. de Studio heeft "🎨 Skin maken" met Radio en Muziekspeler; de prompt voor Gemini noemt de onderdelen
#  B. een plaatje kiezen: het lijstje met onderdelen (schermpje, ▶, 2 × iets ronds) en het plaatje om op te slepen
#  C. slepen met de muis: het schermpje, daarna gaat hij vanzelf naar ▶; iets ronds wordt een vierkantje; nog niet
#     alles = "Wijs nog aan: ..." bij Skinbestand maken
#  D. alles aangewezen, kleuren en namen: het voorbeeld en "✓ Alle vakken staan erop"; het bestand is goed
#     (de vakken in procenten, het draaiende deel vierkant, het plaatje erin)
#  E. op een telefoon (390 breed): slepen met de vinger (touch) werkt ook; geen paginafouten
# Op de oude versie mislukt A (geen 🎨 Skin maken).
# python3 -I proef388.py <map>
import sys, os, time, json, socket, subprocess, tempfile, base64, re
from playwright.sync_api import sync_playwright
MAP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
fout = []
def check(ok, wat):
    print(('OK   ' if ok else 'FOUT ') + wat)
    if not ok: fout.append(wat)

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
TOKEN = json.dumps({"access_token": "x", "refresh_token": "y", "token_type": "bearer", "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": {"id": UID}})
STAND = {'moderator': True}
def supa(route):
    u = route.request.url; m = route.request.method
    een = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    if '/rest/v1/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=STAND['moderator'])
    if '/rest/v1/rpc/' in u: return route.fulfill(status=200, json=None)
    if '/rest/v1/profiles' in u and m == 'GET' and ('id=eq.' + UID) in u:
        p = {"id": UID, "username": "marcel", "is_moderator": STAND['moderator']}
        return route.fulfill(status=200, json=p if een else [p])
    if '/auth/v1/' in u and m == 'GET': return route.fulfill(status=200, json={"id": UID})
    if '/rest/v1/' in u: return route.fulfill(status=200, json=[])
    if m in ('POST', 'PATCH'): return route.fulfill(status=201, json=[])
    return route.fulfill(status=204, body='')

tmp = tempfile.mkdtemp(prefix='proef388_'); PLAAT = os.path.join(tmp, 'plaat.png')
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); poort = sock.getsockname()[1]; sock.close()
www = tempfile.mkdtemp(prefix='proef388w_'); os.symlink(MAP, os.path.join(www, 'Fibro'))
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(poort), '--bind', '127.0.0.1', '--directory', www], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(.8)
basis = 'http://127.0.0.1:%d/Fibro/' % poort

def nieuweContext(browser, breed, hoog):
    ctx = browser.new_context(viewport={'width': breed, 'height': hoog}, service_workers='block')
    ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1).*'), supa)
    ctx.add_init_script("try{localStorage.setItem('sb-qmgatbphiplrfxrljtbe-auth-token'," + json.dumps(TOKEN) + ")}catch(e){}")
    return ctx

import sys, os, time, json, socket, subprocess, tempfile, base64, re
from playwright.sync_api import sync_playwright
MAP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
fout = []
def check(ok, wat):
    print(('OK   ' if ok else 'FOUT ') + wat)
    if not ok: fout.append(wat)

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
TOKEN = json.dumps({"access_token": "x", "refresh_token": "y", "token_type": "bearer", "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": {"id": UID}})
STAND = {'moderator': True}
def supa(route):
    u = route.request.url; m = route.request.method
    een = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    if '/rest/v1/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=STAND['moderator'])
    if '/rest/v1/rpc/' in u: return route.fulfill(status=200, json=None)
    if '/rest/v1/profiles' in u and m == 'GET' and ('id=eq.' + UID) in u:
        p = {"id": UID, "username": "marcel", "is_moderator": STAND['moderator']}
        return route.fulfill(status=200, json=p if een else [p])
    if '/auth/v1/' in u and m == 'GET': return route.fulfill(status=200, json={"id": UID})
    if '/rest/v1/' in u: return route.fulfill(status=200, json=[])
    if m in ('POST', 'PATCH'): return route.fulfill(status=201, json=[])
    return route.fulfill(status=204, body='')


def naarScherm(pg, x, y):
    """pixels op het plaatje (640 x 320) -> plek op het scherm"""
    r = pg.evaluate("() => { const r = document.getElementById('skPlaat').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }")
    return r[0] + x / 640 * r[2], r[1] + y / 320 * r[3]

def sleep(pg, x0, y0, x1, y1):
    pg.evaluate("() => document.getElementById('skPlaat').scrollIntoView({ block: 'center' })")
    a = naarScherm(pg, x0, y0); b = naarScherm(pg, x1, y1)
    pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, steps=3); pg.mouse.move(*b, steps=3); pg.mouse.up()

def veeg(pg, x0, y0, x1, y1):
    """met de vinger (pointer-events van het type touch)"""
    a = naarScherm(pg, x0, y0); b = naarScherm(pg, x1, y1)
    pg.evaluate("""([a, b]) => { const p = document.getElementById('skPlaat'); const e = (t, x, y) => p.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }))
      e('pointerdown', a[0], a[1]); e('pointermove', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); e('pointermove', b[0], b[1]); e('pointerup', b[0], b[1]) }""", [a, b])

NU = "() => document.querySelector('#skPlekken .sk-plekknop[aria-pressed=true]')?.dataset.plek"
PLAATJE = os.path.join(MAP, 'muziekskins', 'cassette.webp')

def open_studio(pg):
    pg.goto(basis + 'studio.html')
    pg.wait_for_function("() => !document.getElementById('inhoud').classList.contains('verborgen')", timeout=15000)
    pg.evaluate("() => { document.getElementById('skinBlok').open = true }")

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--no-proxy-server'])
        paginafouten = []
        STAND['moderator'] = True

        # ── A ──
        ctx = nieuweContext(browser, 1280, 900); pg = ctx.new_page(); pg.on('pageerror', lambda e: paginafouten.append(str(e)))
        open_studio(pg)
        opties = pg.evaluate("() => [...document.querySelectorAll('#skWidget option')].map(o => o.value)")
        check(opties == ['radio', 'muziek'], 'A: 🎨 Skin maken met Radio en Muziekspeler (%s)' % opties)
        pg.select_option('#skWidget', 'muziek')
        pg.evaluate("() => { document.querySelector('#skinBlok details').open = true }")
        pg.fill('#skThema', 'ruimte')
        prompt = pg.input_value('#skPromptTekst')
        check('ruimte' in prompt and 'De knop ▶' in prompt and 'EMPTY' in prompt, 'A: de prompt voor Gemini noemt het thema en de onderdelen')

        # ── B ──
        pg.set_input_files('#skBestand', PLAATJE)
        pg.wait_for_function("() => !document.getElementById('skWerk').classList.contains('verborgen')", timeout=8000)
        plekken = pg.evaluate("() => [...document.querySelectorAll('#skPlekken .sk-plekknop')].map(b => b.dataset.plek)")
        check(plekken == ['scherm', 'speel', 'draai.0', 'draai.1'], 'B: onderdelen: schermpje, ▶, 2 × iets ronds (%s)' % plekken)
        check(pg.evaluate(NU) == 'scherm', 'B: het schermpje is als eerste aan de beurt')
        verh = pg.evaluate("() => { const r = document.getElementById('skPlaat').getBoundingClientRect(); return r.width / r.height }")
        check(abs(verh - 2) < 0.02, 'B: het plaatje met de goede verhouding (%.3f)' % verh)

        # ── C ──
        sleep(pg, 48, 29, 592, 96)
        check(pg.evaluate(NU) == 'speel', 'C: na het schermpje gaat hij vanzelf naar ▶')
        check(pg.locator('#skPlaat .sk-vakje[data-plek=scherm]').count() == 1, 'C: het schermpje staat op het plaatje')
        pg.click('#skTitel'); pg.fill('#skTitel', 'Ruimtecassette'); pg.fill('#skTitelEn', 'Space tape')
        pg.click('#skMaak')
        check('Wijs nog aan: De knop ▶' in pg.inner_text('#skMelding'), 'C: nog niet alles: "Wijs nog aan: De knop ▶" (%s)' % pg.inner_text('#skMelding')[:80])
        sleep(pg, 270, 248, 370, 304)
        pg.click('#skPlekken .sk-plekknop[data-plek="draai.0"]')
        sleep(pg, 146, 135, 260, 223)                                   # scheef: wordt een vierkantje
        d0 = pg.evaluate("() => { const r = document.querySelector('#skPlaat .sk-vakje[data-plek=\"draai.0\"]').getBoundingClientRect(); return [r.width, r.height] }")
        check(abs(d0[0] - d0[1]) < 2, 'C: iets ronds wordt een vierkantje (%s)' % d0)
        check(pg.evaluate(NU) == 'draai.1', 'C: dan het tweede ronde deel')

        # ── D ──
        sleep(pg, 406, 135, 494, 223)
        check('Alle vakken staan erop' in pg.inner_text('#skStatus'), 'D: "✓ Alle vakken staan erop" (%s)' % pg.inner_text('#skStatus'))
        check(pg.locator('#skVoorbeeld .sm-vlak .sk-vb').count() == 4 and 'Voorbeeldtekst' in pg.inner_text('#skVoorbeeld'), 'D: het voorbeeld met de vier vakken')
        pg.fill('#skKleuren input[data-kleur=tekst]', '#102030')
        pg.locator('#skinBlok').screenshot(path='/tmp/studio-skin.png')
        with pg.expect_download() as dl:
            pg.click('#skMaak')
        pad = dl.value.path(); naam = dl.value.suggested_filename
        f = json.load(open(pad))
        sk = f.get('skin', {})
        check(naam == 'muziek-ruimtecassette.stekkyskin.json' and f.get('soort') == 'stekkyskin' and f.get('widget') == 'muziek', 'D: het bestand %s' % naam)
        check(sk.get('b') == 640 and sk.get('h') == 320 and sk.get('naam') == 'Ruimtecassette' and f.get('titelEn') == 'Space tape' and sk.get('tekst') == '#102030', 'D: maat, namen en kleur (%s)' % {k: sk.get(k) for k in ('b', 'h', 'naam', 'tekst')})
        s = sk.get('scherm', [0, 0, 0, 0])
        check(abs(s[0] - 7.5) < 0.8 and abs(s[1] - 9.06) < 1.5 and abs(s[2] - 85) < 1.5 and abs(s[3] - 20.94) < 2, 'D: het schermpje in procenten (%s)' % s)
        d = sk.get('draai', [])
        check(len(d) == 2 and all(abs(r[2] * 640 - r[3] * 320) < 3 for r in d), 'D: twee draaiende delen, vierkant (%s)' % d)
        check(str(f.get('plaatje', '')).startswith('data:image/'), 'D: het plaatje zit in het bestand')
        check('is gemaakt' in pg.inner_text('#skMelding'), 'D: melding: stuur het naar Claude of Tijn')
        ctx.close()

        # ── E ──
        ctx = nieuweContext(browser, 390, 844); pg = ctx.new_page(); pg.on('pageerror', lambda e: paginafouten.append(str(e)))
        open_studio(pg)
        pg.select_option('#skWidget', 'muziek')
        pg.set_input_files('#skBestand', PLAATJE)
        pg.wait_for_function("() => !document.getElementById('skWerk').classList.contains('verborgen')", timeout=8000)
        pg.locator('#skPlaat').scroll_into_view_if_needed()
        veeg(pg, 48, 29, 592, 96)
        check(pg.locator('#skPlaat .sk-vakje[data-plek=scherm]').count() == 1 and pg.evaluate(NU) == 'speel', 'E: telefoon: slepen met de vinger werkt')
        check(pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), 'E: telefoon: de pagina schuift niet opzij')
        ctx.close()

        check(not paginafouten, 'geen paginafouten (%s)' % paginafouten[:3])
        browser.close()
finally:
    server.kill()
print('\n' + ('ALLES GOED' if not fout else '%d FOUT(EN)' % len(fout)))
sys.exit(1 if fout else 0)
