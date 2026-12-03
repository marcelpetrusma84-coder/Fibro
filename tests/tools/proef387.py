# proef387 (3 dec 2026, Marcel): skins voor de muziekspeler (muziekwidget.js v4, muziekskins.js, skinmaker.js).
#  A. Home met een Funkwhale-nummer: 🎨 Skin geeft het keuzescherm (Standaard + Cassette + Platenspeler)
#  B. Cassette kiezen: bewaard ({ ..., skin: 'cassette' }) en meteen te zien: het plaatje uit de app, de titel op het
#     etiket, twee spoeltjes; nog GEEN verbinding met Funkwhale
#  C. ▶: de Funkwhale-speler komt onder de cassette en de spoeltjes draaien; ■: speler weg, spoeltjes stil
#  D. ✏️ Wijzigen en opslaan houdt de skin; Platenspeler (één plaat); Standaard = het gewone kaartje; geen paginafouten
# Op de oude versie mislukt A (geen 🎨 Skin).
# python3 -I proef387.py <map>
import sys, os, time, json, socket, subprocess, tempfile, re, urllib.parse
from playwright.sync_api import sync_playwright
MAP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
fout = []
def check(ok, wat):
    print(('OK   ' if ok else 'FOUT ') + wat)
    if not ok: fout.append(wat)

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
TOKEN = json.dumps({"access_token": "x", "refresh_token": "y", "token_type": "bearer", "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": {"id": UID}})
RIJEN = set()
def supa(route):
    u = route.request.url; m = route.request.method
    if '/rest/v1/store_downloads' in u:
        if m == 'GET': return route.fulfill(status=200, json=[{'item_id': i} for i in sorted(RIJEN)])
        if m == 'POST': RIJEN.add(json.loads(route.request.post_data or '{}').get('item_id')); return route.fulfill(status=201, body='')
        if m == 'DELETE':
            q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query); RIJEN.discard((q.get('item_id') or ['eq.'])[0][3:])
            return route.fulfill(status=204, body='')
    if '/rest/v1/profiles' in u and m == 'GET':
        rij = {"id": UID, "username": "Marcel", "is_moderator": False}
        if 'vnd.pgrst.object' in (route.request.headers.get('accept') or ''): return route.fulfill(status=200, json=rij)
        return route.fulfill(status=200, json=[rij])
    if m in ('POST', 'PATCH'): return route.fulfill(status=201, body='')
    return route.fulfill(status=200, json=[])

www = tempfile.mkdtemp(prefix='proef387_'); os.symlink(MAP, os.path.join(www, 'Fibro'))
s = socket.socket(); s.bind(('127.0.0.1', 0)); poort = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(poort), '--bind', '127.0.0.1', '--directory', www], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
BASIS = 'http://127.0.0.1:%d/Fibro/' % poort
fouten = []
def wacht(pg, js, ms=15000):  # met evaluate: wait_for_function gebruikt eval, en dat houdt de huisregel van Home tegen
    eind = time.time() + ms / 1000
    while time.time() < eind:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        time.sleep(0.15)
    return False
LAYOUT = "() => JSON.parse(localStorage.getItem('fibro_widgets_profiel_%s') || '[]').filter(w => w.aan).map(w => w.id + ':' + w.w + 'x' + w.h)" % UID
RIJ_ZICHTBAAR = "() => { const r = document.getElementById('widgetRij-peertube'); return !!r && getComputedStyle(r).display !== 'none' }"
NEP = """<!doctype html><html><body style="background:#123;color:#fff">nep-speler
<script>
let open = 'fout'
try { open = window.open('https://example.org/koop') === null ? 'tegengehouden' : 'geopend' } catch (e) { open = 'tegengehouden' }
parent.postMessage({ nep: location.hostname, open }, '*')
</script></body></html>"""
BLOK = '.widget-blok[data-id=muziekwidget]'
CODE_OUD = '<iframe style="border: 0; width: 350px; height: 470px;" src="https://bandcamp.com/EmbeddedPlayer/album=3656183138/size=large/bgcol=ffffff/linkcol=0687f5/track=3220102216/transparent=true/" seamless><a href="https://iemand.bandcamp.com/album/plaat">Plaat</a></iframe>'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-proxy-server'])
        ctx = b.new_context(service_workers='block', locale='nl-NL', viewport={'width': 390, 'height': 844})
        ctx.route('**/*supabase.co/**', supa)
        ctx.route_web_socket('**/realtime/v1/websocket**', lambda w: None)
        buiten = []
        def overig(r):
            buiten.append(r.request.url); r.fulfill(status=204, body='')
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)(?!.*supabase\.co).*'), overig)
        def nep(r):
            buiten.append(r.request.url); r.fulfill(status=200, content_type='text/html', body=NEP)
        ctx.route('https://bandcamp.com/EmbeddedPlayer/**', nep)
        ctx.route('https://open.audio/front/embed.html**', nep)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: fouten.append(str(e)[:200])); pg.on('dialog', lambda d: d.accept())
        pg.goto(BASIS + 'manifest.json')
        pg.evaluate("t => { localStorage.setItem('sb-qmgatbphiplrfxrljtbe-auth-token', t); localStorage.setItem('fibro_taal', 'nl'); localStorage.setItem('fibro_opslagtip_later', String(Date.now())) }", TOKEN)
        pg.evaluate("uid => localStorage.setItem('fibro_widgets_profiel_' + uid, JSON.stringify([{ id: 'mood', icon: '😊', titel: 'Mood', w: 4, h: 1, volgorde: 0, aan: true }]))", UID)
        pg.evaluate("uid => localStorage.setItem('fibro_eigennaam_gevraagd_' + uid, '1')", UID)  # niet om een naam vragen
        pg.evaluate("uid => localStorage.setItem('fibro_widgets_profiel_' + uid, JSON.stringify([{ id: 'muziekwidget', icon: '🎧', titel: 'Funkwhale', w: 4, h: 3, volgorde: 0, aan: true }]))", UID)
        pg.evaluate("uid => localStorage.setItem('muziekwidget_' + uid, JSON.stringify({ bron: 'funkwhale', server: 'open.audio', soort: 'track', id: '84899', titel: 'Mijn plaat' }))", UID)
        RIJEN.add('muziekwidget')
        CFG = "uid => JSON.parse(localStorage.getItem('muziekwidget_' + uid) || 'null')"

        # ── A ──
        pg.goto(BASIS + 'index.html')
        check(wacht(pg, "() => !!document.querySelector('%s .mw-skinknop')" % BLOK, 15000), 'A: 🎨 Skin bij de muziekspeler')
        pg.click(BLOK + ' .mw-skinknop')
        check(wacht(pg, "() => document.querySelectorAll('%s .mw-skinoptie').length === 3" % BLOK, 4000), 'A: 3 keuzes (Standaard, Cassette, Platenspeler)')
        check(pg.get_attribute(BLOK + ' .mw-skinoptie[data-skin=standaard]', 'aria-pressed') == 'true', 'A: Standaard staat aan')
        pg.locator(BLOK).screenshot(path='/tmp/muziek-skin-kiezen.png')

        # ── B ──
        pg.click(BLOK + ' .mw-skinoptie[data-skin=cassette]')
        check(wacht(pg, "() => (JSON.parse(localStorage.getItem('muziekwidget_%s') || '{}').skin) === 'cassette'" % UID, 5000), 'B: bewaard met skin cassette (%s)' % pg.evaluate(CFG, UID))
        check(wacht(pg, "() => !!document.querySelector('%s .mw-skin')" % BLOK, 5000), 'B: de cassette is te zien')
        bg = pg.evaluate("() => document.querySelector('%s .mw-skin').style.backgroundImage" % BLOK)
        check('muziekskins/cassette.webp' in bg, 'B: het plaatje uit de app (%s)' % bg[:70])
        check(wacht(pg, "() => new Promise(ok => { const m = /url\\(\"([^\"]+)\"\\)/.exec(document.querySelector('%s .mw-skin').style.backgroundImage); const i = new Image(); i.onload = () => ok(i.naturalWidth === 640); i.onerror = () => ok(false); i.src = m[1] })" % BLOK, 5000), 'B: het plaatje laadt (640 breed)')
        check('Mijn plaat' in pg.inner_text(BLOK + ' .mw-sscherm') and 'van open.audio' in pg.inner_text(BLOK + ' .mw-sscherm'), 'B: titel en bron op het etiket')
        check(pg.locator(BLOK + ' .mw-draai').count() == 2, 'B: twee spoeltjes')
        binnen = pg.evaluate("""() => { const v = document.querySelector('%s .mw-skin').getBoundingClientRect(), s = document.querySelector('%s .mw-sscherm').getBoundingClientRect(), k = document.querySelector('%s .mw-skin .mw-speel').getBoundingClientRect()
          return v.width > 250 && s.left >= v.left && s.right <= v.right + 1 && k.top > v.top + v.height / 2 && k.width > 30 }""" % (BLOK, BLOK, BLOK))
        check(binnen, 'B: etiket en ▶ op hun plek op de cassette')
        time.sleep(0.4)
        check(not any('embed.html' in u for u in buiten), 'B: nog geen verbinding met Funkwhale')
        pg.locator(BLOK).screenshot(path='/tmp/muziek-skin-cassette.png')

        # ── C ──
        pg.evaluate("window.__mw = []; addEventListener('message', e => window.__mw.push(e.data))")
        pg.click(BLOK + ' .mw-skin .mw-speel')
        check(wacht(pg, "() => window.__mw.some(m => m && m.nep === 'open.audio')", 6000), 'C: ▶ laadt de Funkwhale-speler')
        check(pg.evaluate("() => { const f = document.querySelector('%s iframe.mw-speler'), v = document.querySelector('%s .mw-skin'); return !!f && f.getAttribute('sandbox') === 'allow-scripts allow-same-origin' && f.getBoundingClientRect().top >= v.getBoundingClientRect().bottom - 1 }" % (BLOK, BLOK)), 'C: de speler staat onder de cassette, in een afgesloten kader')
        check(pg.evaluate("() => getComputedStyle(document.querySelector('%s .mw-draai')).animationName" % BLOK) == 'mw-rond', 'C: de spoeltjes draaien')
        check(pg.get_attribute(BLOK + ' .mw-skin .mw-speel', 'aria-pressed') == 'true', 'C: ▶ is nu ■')
        pg.locator(BLOK).screenshot(path='/tmp/muziek-skin-speelt.png')
        pg.click(BLOK + ' .mw-skin .mw-speel')
        check(pg.locator(BLOK + ' iframe.mw-speler').count() == 0 and pg.evaluate("() => getComputedStyle(document.querySelector('%s .mw-draai')).animationName" % BLOK) == 'none', 'C: ■ = speler weg en de spoeltjes stil')

        # ── D ──
        pg.click(BLOK + ' .mw-wijzig')
        pg.fill(BLOK + ' .mw-titel', 'Andere titel')
        pg.click(BLOK + ' .mw-opslaan')
        check(wacht(pg, "() => (document.querySelector('%s .mw-sscherm') || {}).innerText?.includes('Andere titel')" % BLOK, 5000) and (pg.evaluate(CFG, UID) or {}).get('skin') == 'cassette', 'D: wijzigen houdt de skin (%s)' % pg.evaluate(CFG, UID))
        pg.click(BLOK + ' .mw-skinknop')
        pg.click(BLOK + ' .mw-skinoptie[data-skin=platen]')
        check(wacht(pg, "() => (document.querySelector('%s .mw-skin') || {}).style?.backgroundImage?.includes('platen') && document.querySelectorAll('%s .mw-draai').length === 1" % (BLOK, BLOK), 5000), 'D: de platenspeler, met één plaat')
        pg.locator(BLOK).screenshot(path='/tmp/muziek-skin-platen.png')
        pg.click(BLOK + ' .mw-skinknop')
        pg.click(BLOK + ' .mw-skinoptie[data-skin=standaard]')
        check(wacht(pg, "() => !document.querySelector('%s .mw-skin') && !!document.querySelector('%s .mw-speel')" % (BLOK, BLOK), 5000) and 'skin' not in (pg.evaluate(CFG, UID) or {}), 'D: Standaard = het gewone kaartje, zonder skin')
        check(not fouten, 'D: geen paginafouten (%s)' % fouten[:2])
        b.close()
finally:
    srv.kill()
print('\n' + ('ALLES GOED' if not fout else '%d FOUT(EN)' % len(fout)))
sys.exit(1 if fout else 0)
