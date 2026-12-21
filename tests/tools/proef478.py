# proef478.py (21 dec 2026, Marcel: "maak het voor alle bekende browsers voor op android en op pc"): de knop Stekky
# installeren op de startpagina (login.html) en op Over Stekky.
#   A  de browser kan het zelf vragen (Chrome, Edge, ...): één tik = meteen die vraag, geen uitleg; daarna "geïnstalleerd"
#   B  nee gezegd: geen uitleg erachteraan, de knop blijft
#   C  geen vraag van de browser: de uitleg opent met alleen de stappen van jouw browser (kiezen kan via een linkje)
#   D  Stekky draait al als app: geen knop
#   E  elke browser heeft stappen en past op een telefoon van 360 breed
#   F  in het Engels
# Op de oude versie was er geen knop op de startpagina.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) '
FF_ANDROID = 'Mozilla/5.0 (Android 16; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0'
SAMSUNG = A + 'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36'
FF_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0'
VRAAG = """keuze => { window.__gevraagd = 0; const e = new Event('beforeinstallprompt', { cancelable: true })
    e.prompt = async () => { window.__gevraagd++ }; e.userChoice = Promise.resolve({ outcome: keuze }); window.dispatchEvent(e) }"""
KLAAR = "() => { const k = document.getElementById('installeerKnop'); return !!k && k.getClientRects().length > 0 }"


def open_(b, pagina='login.html', breed=390, hoog=844, ua=None, script=None):
    ctx = context(b, breed, hoog, **({'user_agent': ua} if ua else {}))
    nep_supabase(ctx, lambda r, u, body: None)
    if script: ctx.add_init_script(script)
    q = nieuwe_pagina(ctx, pagina)
    q.goto(BASIS + pagina)
    return ctx, q


try:
    with sync_playwright() as p:
        b = browser(p)
        for pagina in ('login.html', 'over.html'):
            ctx, q = open_(b, pagina, ua=A + 'Chrome/158.0.0.0 Mobile Safari/537.36')
            check(wacht(q, KLAAR), 'A %s: de knop staat er' % pagina)
            q.evaluate(VRAAG, 'accepted'); q.click('#installeerKnop')
            check(wacht(q, "() => !document.getElementById('installeerMelding').hidden", 4000), 'A %s: melding geïnstalleerd' % pagina)
            check(q.evaluate("window.__gevraagd") == 1 and q.locator('#beginschermScherm').count() == 0, 'A %s: meteen de vraag, geen uitleg' % pagina)
            check(not q.is_visible('#installeerKnop'), 'A %s: de knop is weg' % pagina)
            ctx.close()

        ctx, q = open_(b); wacht(q, KLAAR)
        q.evaluate(VRAAG, 'dismissed'); q.click('#installeerKnop'); q.wait_for_timeout(400)
        check(q.locator('#beginschermScherm').count() == 0 and q.is_visible('#installeerKnop'), 'B nee gezegd: geen uitleg, knop blijft')
        ctx.close()

        for ua, id_, zin, breed in ((SAMSUNG, 'samsung', 'Pagina toevoegen aan', 360), (FF_ANDROID, 'firefox', 'Tik in Firefox', 360), (FF_PC, 'firefox', 'aan taakbalk toevoegen', 1280)):
            ctx, q = open_(b, breed=breed, ua=ua); wacht(q, KLAAR)
            q.click('#installeerKnop')
            check(wacht(q, "() => !!document.getElementById('bsBrowsers')", 4000), 'C %s %d: de uitleg opent' % (id_, breed))
            check(q.get_attribute('#bsBrowsers button[aria-pressed=true]', 'data-browser') == id_, 'C %s: jouw browser gekozen' % id_)
            check(zin in q.inner_text('#beginschermScherm'), 'C %s: de goede stappen' % id_)
            check(not q.is_visible('#bsKeuzes'), 'C %s: je hoeft niets te kiezen' % id_)
            if os.environ.get('FOTO'): q.screenshot(path='%s/alleen%s%d.png' % (os.environ['FOTO'], id_, breed))
            q.click('#bsAnders')
            check(q.is_visible('#bsKeuzes') and q.locator('#bsAnders').count() == 0, 'C %s: klopt het niet, dan kun je toch kiezen' % id_)
            for n in q.evaluate("[...document.querySelectorAll('#bsBrowsers button')].map(k => k.dataset.browser)"):
                q.click('#bsBrowsers button[data-browser=%s]' % n)
                goed = q.evaluate("""() => { const k = document.querySelector('#beginschermScherm [role=dialog]')
                    return k.querySelectorAll('ol li').length > 0 && k.scrollWidth <= k.clientWidth }""")
                check(goed, 'E %d breed: stappen voor %s passen' % (breed, n))
            if os.environ.get('FOTO'): q.click('#bsBrowsers button[data-browser=%s]' % id_); q.screenshot(path='%s/%s%d.png' % (os.environ['FOTO'], id_, breed))
            q.keyboard.press('Escape')
            if os.environ.get('FOTO'): q.wait_for_timeout(500); q.screenshot(path='%s/pagina%s%d.png' % (os.environ['FOTO'], id_, breed))
            ctx.close()

        ctx, q = open_(b, ua=SAMSUNG, script="try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}"); wacht(q, KLAAR)
        check('Install Stekky' in q.inner_text('#installeerKnop'), 'F Engels: de knop')
        q.click('#installeerKnop'); wacht(q, "() => !!document.getElementById('bsBrowsers')", 4000)
        check('Not right?' in q.inner_text('#beginschermScherm') and 'Add page to' in q.inner_text('#beginschermScherm'), 'F Engels: de stappen')
        ctx.close()

        ctx, q = open_(b, script="const m = window.matchMedia.bind(window); window.matchMedia = v => /display-mode: standalone/.test(v) ? { matches: true, addEventListener() {}, addListener() {} } : m(v)")
        q.wait_for_timeout(1500)
        check(not q.is_visible('#installeerKnop'), 'D al als app: geen knop')
        ctx.close()
        b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
klaar()
