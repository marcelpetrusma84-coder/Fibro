# proef497 (25 dec 2026, Marcel): losse spellen van andere makers (BLAUWDRUK-MAKERS.md), de proefcode in _losse-spellen/.
#  Het spel draait op een ander adres (andere poort) in een iframe met alleen sandbox="allow-scripts".
#  A. twee spelers: Tikrace start in de goede taal, tikken komen bij de ander aan, winnen en verliezen, score en einde
#  B. afgesloten: het spel kan niet bij de opslag (waar je inlog staat), niet in de pagina, niet op internet, geen nieuw
#     venster openen en je niet naar een andere site sturen
#  C. Stekky controleert: gekke scores geweigerd, hoogstens 10 berichten per seconde, te veel bewaren mag niet
#  D. voortgang komt terug als je het spel opnieuw opent
# De map _losse-spellen/ komt niet online en zit dus niet in _site/: deze proef leest hem uit de repo zelf.
# python3 -I proef497.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

LOS = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '_losse-spellen'))
def serveer(pad):
    class H(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header('Access-Control-Allow-Origin', '*'); super().end_headers()
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=pad))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/' % s.server_port
STEKKY, SPELLEN = serveer(LOS), serveer(os.path.join(LOS, 'tikrace'))   # twee adressen, zoals straks

OPEN = """async ([adres, wie, spelers]) => {
    const m = await import('/speelvenster.js'); window.log ||= []; window.s ||= {}
    const vak = document.body.appendChild(document.createElement('div'))
    window.s[wie] = m.openLosSpel(vak, adres, { spelId: 'tikrace' + wie, taal: wie === 2 ? 'en' : 'nl', speler: wie, spelers, maxScore: 10000,
        opScore: x => log.push(wie + ' score ' + x), opEinde: x => log.push(wie + ' ' + x), opBericht: x => { log.push(wie + ' bericht'); window.s[3 - wie]?.bericht(x) } })
    window.s[wie].venster.style.cssText = 'width:360px;height:380px;border:0' }"""
AFGESLOTEN = """async adres => { const uit = {}
    try { uit.opslag = 'open ' + localStorage.length } catch (e) { uit.opslag = e.name }
    try { uit.pagina = 'open ' + parent.document.title } catch (e) { uit.pagina = e.name }
    try { await fetch(adres + 'speelvenster.js'); uit.internet = 'open' } catch (e) { uit.internet = 'dicht' }
    try { uit.venster = window.open(adres) ? 'open' : 'dicht' } catch (e) { uit.venster = e.name }
    try { top.location = adres + 'tikrace/'; uit.weg = 'open' } catch (e) { uit.weg = e.name }
    return uit }"""

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 390, 844, has_touch=True, service_workers='allow')   # ('block' zet zelf een script in het venster, dat daar niet mag)
        q = nieuwe_pagina(ctx, 'losse spellen')
        q.goto(STEKKY); q.evaluate("() => { document.body.innerHTML = ''; localStorage.setItem('sb-inlog', 'GEHEIM') }")   # (de lijst van de map = een lege pagina)
        # ── A ── twee spelers
        q.evaluate(OPEN, [SPELLEN + 'index.html', 1, 2]); q.evaluate(OPEN, [SPELLEN + 'index.html', 2, 2])
        q.wait_for_selector('iframe >> nth=1')
        een, twee = q.frame_locator('iframe >> nth=0'), q.frame_locator('iframe >> nth=1')
        een.get_by_text('Jij 0 - 0 vriend').wait_for(timeout=10000); twee.get_by_text('You 0 - 0 friend').wait_for(timeout=10000)
        check(True, 'A twee spelers, elk in hun eigen taal')
        for _ in range(4): twee.locator('#tik').click()
        een.get_by_text('Jij 0 - 4 vriend').wait_for(timeout=5000); check(True, 'A de tikken van je vriend komen aan')
        for _ in range(20): een.locator('#tik').click(); q.wait_for_timeout(110)
        een.get_by_text('Gewonnen!').wait_for(timeout=5000); twee.get_by_text('You lose').wait_for(timeout=5000)
        log = q.evaluate('log')
        check('1 gewonnen' in log and '2 verloren' in log, 'A winnen en verliezen komen bij Stekky aan')
        check(sum(x.startswith('1 score') for x in log) == 1, 'A de score komt één keer aan')

        # ── B ── afgesloten
        fr = [f for f in q.frames if f != q.main_frame][0]
        uit = fr.evaluate(AFGESLOTEN, STEKKY)
        check(uit['opslag'] == 'SecurityError', 'B het spel kan niet bij de opslag (%s)' % uit['opslag'])
        check(uit['pagina'] == 'SecurityError', 'B het spel kan niet in de pagina van Stekky (%s)' % uit['pagina'])
        check(uit['internet'] == 'dicht', 'B het spel kan niet naar een andere site (%s)' % uit['internet'])
        check(uit['venster'] != 'open', 'B het spel kan geen nieuw venster openen (%s)' % uit['venster'])
        q.wait_for_timeout(300)
        check(uit['weg'] != 'open' and q.url == STEKKY, 'B het spel kan je niet wegsturen (%s)' % uit['weg'])
        check(q.evaluate("() => s[1].venster.getAttribute('sandbox')") == 'allow-scripts', 'B alleen allow-scripts')

        # ── C ── Stekky controleert
        q.wait_for_timeout(1100); q.evaluate("() => { log.length = 0 }")
        fr.evaluate("() => { for (const n of [99999, -1, NaN, '50', Infinity]) Stekky.score(n); for (let i = 0; i < 40; i++) Stekky.stuur({ tikken: 1 }) }")
        q.wait_for_timeout(300); log = q.evaluate('log')
        check(not any('score' in x for x in log), 'C gekke scores worden geweigerd (%s)' % log[:3])
        check(log.count('1 bericht') == 10, 'C hoogstens 10 berichten per seconde (%d)' % log.count('1 bericht'))
        check(fr.evaluate("() => Stekky.bewaar('x'.repeat(200000))") is False, 'C te veel bewaren mag niet')

        # ── D ── voortgang
        q.evaluate("() => { s[1].sluit(); s[2].sluit() }"); check(q.locator('iframe').count() == 0, 'D sluiten haalt het venster weg')
        q.evaluate(OPEN, [SPELLEN + 'index.html', 1, 1])
        q.frame_locator('iframe').get_by_text('Beste tijd').wait_for(timeout=10000); check(True, 'D je beste tijd is bewaard')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'proef liep vast: ' + str(e)[:300])
klaar()
