# Gilded Age Black Jack: muisklik op pc, dubbeltik op mobiel, eindscores en beurtwisseling.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


try:
    with sync_playwright() as p:
        b = browser(p)
        for mobiel in (False, True):
            breedte, hoogte = (360, 800) if mobiel else (1280, 900)
            ctx = context(b, breed=breedte, hoog=hoogte, has_touch=mobiel, is_mobile=mobiel)
            pg = nieuwe_pagina(ctx, 'Black Jack mobiel' if mobiel else 'Black Jack pc')
            pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html')
            pg.wait_for_selector('button[data-naam="blijf"]')
            hand = pg.locator('.kt-hand').bounding_box()
            y = hand['y'] + hand['height'] * .57
            links = hand['x'] + hand['width'] * .47
            rechts = hand['x'] + hand['width'] * .53
            tik = pg.touchscreen.tap if mobiel else pg.mouse.click

            if mobiel:
                tik(links, y)
                check(pg.evaluate('() => zetten.length === 0'), 'een losse tik verandert de stand niet')
                tik(rechts, y)
                check(pg.evaluate('() => zetten.length === 0'), 'links en rechts na elkaar veranderen de stand niet')
                pg.wait_for_timeout(400)
            else:
                pg.mouse.move(links, y)
                pg.mouse.down()
                pg.mouse.move(links - 25, y, steps=3)
                pg.mouse.move(links, y, steps=3)
                pg.mouse.up()
                check(pg.evaluate('() => zetten.length === 0'), 'een sleepbeweging trekt geen kaart')

            tik(links, y)
            if mobiel: tik(links, y)
            check(wacht(pg, "() => zetten.length === 1 && zetten[0].soort === 'pak'"), 'handactie links pakt één kaart')
            check(wacht(pg, "() => " + RUST + " && document.querySelectorAll('.kt-hand .kt-kaart').length === 3"
                        " && !!document.querySelector('button[data-naam=blijf]')"), 'de kaart ligt zichtbaar in de hand')

            pg.evaluate("""() => {
                const knop = document.querySelector('button[data-naam=blijf]')
                let ingedruktSinds = null
                window.knopDrukDuur = 0
                new MutationObserver((_, observer) => {
                    if (knop.isConnected && ((getComputedStyle(knop).filter === 'brightness(0.78)' && knop.style.transform) || knop.dataset.ingedrukt === '1')) {   // 11 dec 2026: of data-ingedrukt (Tijns #366)
                        ingedruktSinds ??= performance.now()
                    } else if (!knop.isConnected && ingedruktSinds !== null) {
                        window.knopDrukDuur = performance.now() - ingedruktSinds
                        observer.disconnect()
                    }
                }).observe(knop.parentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'data-ingedrukt'] })
            }""")
            tik(rechts, y)
            if mobiel: tik(rechts, y)
            check(wacht(pg, "() => zetten.length === 2 && zetten[1].soort === 'stop'"), 'handactie rechts geeft de beurt door')
            check(wacht(pg, "() => !document.querySelector('button[data-naam=blijf]')"), 'de knop verdwijnt na de drukanimatie')
            check(pg.evaluate('() => knopDrukDuur >= 225'), 'de ingedrukte stand blijft zichtbaar')
            tik(links, y); tik(links, y)
            check(pg.evaluate('() => zetten.length === 2'), 'buiten je beurt pakt de handactie geen kaart')
            pg.locator('.kt-einde').wait_for()
            ctx.close()

        ctx = context(b, breed=1280, hoog=900)
        pg = nieuwe_pagina(ctx, 'Black Jack 20, 21 en 22')
        pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html?stand=20')
        pg.locator('.kt-knop[data-naam=blijf]').wait_for()
        check('Je hebt 20' in pg.locator('.kt-status').inner_text(), 'bij 20 komen de opties na de beurt van de vriend')
        hand = pg.locator('.kt-hand').bounding_box()
        pg.mouse.click(hand['x'] + hand['width'] * .47, hand['y'] + hand['height'] * .57)
        pg.locator('.kt-einde').wait_for()
        rood = pg.locator('.kt-eindesub strong.bj-score-bust')
        groen = pg.locator('.kt-eindesub strong.bj-score-perfect')
        check(rood.inner_text() == '22' and rood.evaluate("e => getComputedStyle(e).color") == 'rgb(161, 24, 46)', '22 staat rood in de uitslag')
        check(groen.inner_text().startswith('21') and groen.locator('[aria-hidden=true]').count() == 1
              and groen.evaluate("e => getComputedStyle(e).color") == 'rgb(16, 71, 45)', '21 staat vet en donkergroen met een icoon')
        ctx.close()
        b.close()
except Exception as e:
    check(False, str(e))
klaar()
