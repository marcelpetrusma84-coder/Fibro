# proef485 (24 dec 2026, Marcel: "Stekky op de kast, in Stekky zelf als een widget"). Twee echte toestellen: de tablet
# van Marcel op de kast (Home) en de telefoon van Bram (chat). De foto gaat echt van toestel naar toestel.
#  A  in het begin mag niemand iets op de kast zetten: Bram ziet geen knop
#  B  Marcel kiest Bram; nu krijgt Bram de knop in de chat
#  C  Bram stuurt een foto met tekst: hij staat op de kast, en niets ervan ging over de server
#  D  het grote scherm: foto, afzender, klok; kort tikken op de hoek sluit niet; na herladen vanzelf weer open
#  E  een nieuw berichtje zonder foto staat meteen groot in beeld
#  F  Marcel tikt op het hart: Bram ziet dat hij het mooi vindt, één keer; ook na herladen is het hart rood
#  G  's nachts donker, een tik = even kijken; 3 tellen vasthouden = dicht
#  H  is Bram er even niet, dan komt het hartje als hij weer in Stekky komt
#  I  Marcel haalt Bram van de lijst: zijn foto's zijn weg en Bram krijgt niets meer op de kast
#  J  in het Engels
# python3 -I proef485.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from proeftwee import *
from playwright.sync_api import sync_playwright
W = [{'id': 'opdekast', 'icon': '🖼️', 'titel': 'Op de kast', 'w': 4, 'h': 4, 'aan': True, 'volgorde': 0}]
UIT = os.environ.get('PLAATJES')
def plaatje(pg, naam):
    if UIT: pg.screenshot(path=os.path.join(UIT, naam + '.png'))
KAST = '[data-id=opdekast] >> '
KNOP = "() => { const k = document.getElementById('opDeKastKnop'); return !!k && !k.hidden }"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-proxy-server', '--disable-features=WebRtcHideLocalIpsWithMdns'])
    sl = {}
    extra = {'fibro_widgets_profiel_' + MARCEL: W, 'fibro_widgets_home_' + MARCEL: [], 'fibro_profiel_' + MARCEL: {'naam': 'Marcel'}}
    cm, m = toestel(b, MARCEL, sl, extra, viewport={'width': 1024, 'height': 768}, has_touch=True)
    cb, q = toestel(b, BRAM, sl, {'fibro_profiel_' + BRAM: {'naam': 'Bram'}})
    m.clock.install(time='2026-12-24T14:05:00'); m.clock.resume()
    post = []
    for c in (cm, cb): c.on('request', lambda r: post.append(r.post_data or '') if r.method == 'POST' and 'supabase' in r.url else None)
    m.goto(BASIS + 'index.html'); q.goto(BASIS + 'chat.html?vriend=' + MARCEL)
    # ── A ──
    check(wacht(m, "() => document.querySelector('.odk')?.innerText.includes('Kies eerst wie')", 20000), 'A de widget vraagt eerst wie er iets op mag zetten')
    wacht(q, "() => !!document.getElementById('opDeKastKnop')", 15000); q.wait_for_timeout(9000)
    check(not q.evaluate(KNOP), 'A Bram ziet nog geen knop')
    # ── B ──
    m.click(KAST + 'text=Kies vrienden'); m.click(KAST + '.odk-lijst label'); m.click(KAST + 'text=✓ Klaar')
    q.reload()
    check(wacht(q, KNOP, 20000), 'B nu wel: ' + q.evaluate("document.getElementById('opDeKastKnop').textContent"))
    # ── C ──
    foto = q.evaluate("""() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1600; const x = c.getContext('2d')
        const g = x.createLinearGradient(0, 0, 0, 1600); g.addColorStop(0, '#7cc6ff'); g.addColorStop(.6, '#ffe2b0'); g.addColorStop(.61, '#3f8f4f'); g.addColorStop(1, '#1f5f2f'); x.fillStyle = g; x.fillRect(0, 0, 2400, 1600)
        x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(1800, 420, 170, 0, 7); x.fill(); return c.toDataURL('image/png').split(',')[1] }""")
    q.click('#opDeKastKnop')
    check(q.is_disabled('.kst-stuur'), 'C zonder foto of tekst kun je niets sturen')
    q.set_input_files('.kst input[type=file]', {'name': 'f.png', 'mimeType': 'image/png', 'buffer': base64.b64decode(foto)})
    wacht(q, "() => !!document.querySelector('.kst-foto img')")
    q.fill('.kst textarea', 'Groetjes uit het park'); q.wait_for_timeout(300); plaatje(q, 'sturen'); q.click('.kst-stuur')
    check(wacht(q, "() => (document.querySelector('.kst-meld')?.textContent || '').includes('staat op de kast')", 40000), 'C Bram: het staat op de kast')
    check(wacht(m, "() => document.querySelector('.odk-beeld img')?.naturalWidth === 1600 && document.querySelector('.odk').innerText.includes('Groetjes uit het park') && document.querySelector('.odk-wie').innerText.includes('Bram')"), 'C de foto (1600 breed), de tekst en Bram op Home')
    check(not any('Groetjes' in x for x in post), 'C de tekst ging niet over de server')
    m.wait_for_timeout(300); plaatje(m, 'home')
    # ── D ──
    m.click(KAST + 'text=Groot scherm')
    check(wacht(m, "() => { const l = document.querySelector('.odk-scherm'); return !!l && !!l.querySelector('.odk-vlak img') && l.innerText.includes('Bram') && l.querySelector('.odk-klok').textContent.startsWith('14:') }"), 'D groot: foto, Bram en de klok')
    m.click('.odk-hoek'); m.wait_for_timeout(400)
    check(m.evaluate("() => !!document.querySelector('.odk-scherm') && document.querySelector('.odk-tip')?.textContent.includes('3 tellen')"), 'D kort tikken op de hoek: alleen uitleg')
    m.wait_for_timeout(3200); plaatje(m, 'groot')
    m.reload()
    check(wacht(m, "() => !!document.querySelector('.odk-scherm .odk-vlak img')", 20000), 'D na herladen vanzelf weer groot, met de foto')
    # ── E ──
    m.wait_for_timeout(3000)
    def stuur(tekst):
        if q.query_selector('.kst'): q.evaluate("document.querySelector('.kst').remove()")
        q.click('#opDeKastKnop'); q.fill('.kst textarea', tekst); q.click('.kst-stuur')
        wacht(q, "() => { const t = document.querySelector('.kst-meld')?.textContent || ''; return t && !t.includes('Onderweg') }", 60000)
        return q.evaluate("document.querySelector('.kst-meld')?.textContent || ''")
    r = stuur('Welterusten oma!')
    check('staat op de kast' in r and wacht(m, "() => document.querySelector('.odk-scherm .odk-tekst')?.textContent === 'Welterusten oma!'"), 'E berichtje zonder foto meteen groot in beeld (%s)' % r)
    m.wait_for_timeout(200); plaatje(m, 'berichtje')
    # ── F ──
    m.click('.odk-scherm .odk-hart')
    check(wacht(q, "() => document.querySelector('.kst-hart')?.textContent.includes('vindt mooi')"), 'F Bram ziet het hartje')
    plaatje(q, 'hartje')
    q.evaluate("document.querySelectorAll('.kst-hart').forEach(e => e.remove())"); m.wait_for_timeout(500)
    m.reload(); wacht(m, "() => !!document.querySelector('.odk-scherm .odk-hart')", 20000); m.wait_for_timeout(4000)
    check(m.evaluate("document.querySelector('.odk-scherm .odk-hart').classList.contains('aan')") and not q.query_selector('.kst-hart'), 'F na herladen nog rood, en Bram krijgt het niet nog een keer')
    # de foto's wisselen elke minuut
    m.clock.run_for(66000)
    check(wacht(m, "() => !!document.querySelector('.odk-scherm .odk-vlak img')", 8000), 'F na een minuut komt de vorige foto weer langs')
    # ── H ──
    q.goto('about:blank'); m.wait_for_timeout(1500)
    m.click('.odk-scherm .odk-hart'); m.wait_for_timeout(500)
    q.goto(BASIS + 'index.html')
    check(wacht(q, "() => document.querySelector('.kst-hart')?.textContent.includes('vindt mooi')", 20000), 'H Bram was weg: het hartje komt als hij Home opent')
    # ── G ──
    m.clock.set_system_time('2026-12-24T23:10:00') if hasattr(m.clock, 'set_system_time') else None
    m.clock.run_for(6000)
    check(wacht(m, "() => document.querySelector('.odk-scherm').classList.contains('nacht')"), 'G 23:10 = donker'); plaatje(m, 'nacht')
    m.mouse.click(500, 400)
    check(wacht(m, "() => !document.querySelector('.odk-scherm').classList.contains('nacht')", 3000), 'G een tik = even kijken')
    h = m.locator('.odk-hoek').bounding_box(); m.mouse.move(h['x'] + 48, h['y'] + 48); m.mouse.down()
    check(wacht(m, "() => !document.querySelector('.odk-scherm')", 8000), 'G 3 tellen vasthouden = dicht'); m.mouse.up()
    m.reload(); wacht(m, "() => !!document.querySelector('.odk-beeld')", 15000); m.wait_for_timeout(500)
    check(not m.query_selector('.odk-scherm'), 'G en hij blijft dicht')
    # ── I ──
    m.click(KAST + '[aria-label="Wie mag er iets op zetten?"]'); m.click(KAST + '.odk-lijst label'); m.click(KAST + 'text=✓ Klaar')
    check(wacht(m, "() => document.querySelector('.odk').innerText.includes('Kies eerst wie')"), 'I Bram van de lijst: zijn foto\'s zijn weg')
    q.goto(BASIS + 'chat.html?vriend=' + MARCEL); wacht(q, KNOP, 15000); q.wait_for_timeout(3000)
    r = stuur('Mag ik nog?')
    check('staat nu niet aan' in r and 'Mag ik' not in m.inner_text('.odk'), 'I Bram komt er niet meer op (%s)' % r)
    # ── J ── in het Engels
    q.evaluate("localStorage.setItem('fibro_taal', 'en')"); m.evaluate("localStorage.setItem('fibro_taal', 'en')")
    q.goto(BASIS + 'chat.html?vriend=' + MARCEL); m.goto(BASIS + 'index.html')
    check(wacht(m, "() => document.querySelector('.odk')?.innerText.includes('Choose friends')", 20000), 'J Engels: de widget')
    check(wacht(q, "() => document.getElementById('opDeKastKnop')?.textContent.includes(\"Put something on Marcel's shelf\")", 20000), 'J Engels: de knop in de chat')
    b.close()
klaar()
