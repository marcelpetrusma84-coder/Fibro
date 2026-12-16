# proef451.py (16 dec 2026, Marcel: "in privémodus zie ik de veranderingen wel, maar in de app op mijn iPhone-beginscherm
# niet, ook niet na opnieuw starten"): nieuweversie.js merkt dat er online een nieuwere versie van de pagina staat.
# De pagina komt hier van een nagemaakt adres (nvproef.html): bij het openen (navigatie) de "oude" kopie met stempel
# aaaaaaaaaa, bij de stille controle (fetch) wat er "online" staat.
#   A  online een nieuwere (bbbbbbbbbb), nergens op getikt: de pagina herlaadt één keer vanzelf, de nieuwe kopie ligt in
#      de kast van de portier; blijft de oude toch staan, dan geen tweede keer herladen maar het balkje
#   B  online dezelfde: niets (niet herladen, geen balkje)
#   C  al getikt voordat de controle klaar is: niet herladen, wel het balkje; Vernieuwen herlaadt
#   D  een pagina zonder stempel (niet gebouwd): niet eens navragen
# Op de oude versie (zonder nieuweversie.js) gaan A en C mis.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OUD, NIEUW = 'aaaaaaaaaa', 'bbbbbbbbbb'


def pagina(stempel):
    meta = '<meta name="stekky-versie" content="%s">' % stempel if stempel else ''
    return ('<!DOCTYPE html><html><head>%s<meta charset="UTF-8"><script src="nieuweversie.js?v=1" defer></script></head>'
            '<body style="height:800px"><h1 id="kop">Proef</h1></body></html>') % meta


def opzet(ctx, eigen, online):
    tel = {'nav': 0, 'fetch': 0}
    def via(route):
        if route.request.is_navigation_request():
            tel['nav'] += 1
            route.fulfill(status=200, content_type='text/html', body=pagina(eigen))
        else:
            tel['fetch'] += 1
            route.fulfill(status=200, content_type='text/html', body=pagina(online))
    ctx.route(re.compile(r'.*/nvproef\.html.*'), via)
    ctx.add_init_script("try { caches.open('fibro-v99') } catch (e) {}")
    return tel


try:
    with sync_playwright() as p:
        b = browser(p)
        BALK = "() => !!document.getElementById('nieuweVersieBalk')"

        # ── A ── nieuwer online, niet aangeraakt
        ctx = context(b)
        tel = opzet(ctx, OUD, NIEUW)
        q = nieuwe_pagina(ctx, 'A')
        q.goto(BASIS + 'nvproef.html')
        check(wacht(q, "() => true", 100) and wacht(q, BALK, 8000), 'A na het herladen (oude kopie bleef) het balkje')
        check(tel['nav'] == 2, 'A precies één keer vanzelf herladen (navigaties: %d)' % tel['nav'])
        in_kast = q.evaluate("""async () => { const r = await (await caches.open('fibro-v99')).match(location.origin + location.pathname)
                                return r ? await r.text() : '' }""")
        check('content="%s"' % NIEUW in in_kast, 'A de nieuwe kopie ligt in de kast van de portier')
        q.wait_for_timeout(1500)
        check(tel['nav'] == 2, 'A geen tweede keer herladen')
        ctx.close()

        # ── B ── online dezelfde versie
        ctx = context(b)
        tel = opzet(ctx, OUD, OUD)
        q = nieuwe_pagina(ctx, 'B')
        q.goto(BASIS + 'nvproef.html')
        check(wacht(q, "() => true", 100) and q.wait_for_timeout(3000) is None and tel['fetch'] >= 1, 'B stil nagevraagd')
        check(tel['nav'] == 1 and not q.evaluate(BALK), 'B niet herladen en geen balkje')
        ctx.close()

        # ── C ── al getikt: balkje, en Vernieuwen herlaadt
        ctx = context(b)
        tel = opzet(ctx, OUD, NIEUW)
        q = nieuwe_pagina(ctx, 'C')
        q.goto(BASIS + 'nvproef.html')
        q.mouse.click(200, 300)
        check(wacht(q, BALK, 6000), 'C het balkje "nieuwe versie"')
        check(tel['nav'] == 1, 'C niet vanzelf herladen terwijl je bezig bent')
        tekst = q.text_content('#nieuweVersieBalk') or ''
        check('nieuwe versie van Stekky' in tekst, 'C de tekst (%s)' % tekst[:60])
        q.click('#nieuweVersieKnop')
        check(wacht(q, "() => document.readyState === 'complete'", 6000) and tel['nav'] == 2, 'C Vernieuwen herlaadt de pagina')
        ctx.close()

        # ── D ── geen stempel: niets
        ctx = context(b)
        tel = opzet(ctx, None, NIEUW)
        q = nieuwe_pagina(ctx, 'D')
        q.goto(BASIS + 'nvproef.html')
        q.wait_for_timeout(2500)
        check(tel['fetch'] == 0 and tel['nav'] == 1 and not q.evaluate(BALK), 'D zonder stempel niet navragen')
        ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
