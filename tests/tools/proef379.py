# Black Jack: onthouden zonder inzet, uitslag opnieuw aantikken en de verborgen lounge.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, breed=360, hoog=800, has_touch=True, is_mobile=True, reduced_motion='reduce')
        ctx.add_init_script("""localStorage.setItem('sb-preview-auth-token',
            JSON.stringify({user:{user_metadata:{geboortejaar:1990}}}))""")
        pg = nieuwe_pagina(ctx, 'Black Jack zonder inzet en 18+')
        pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html?solo=1')

        pg.locator('.cas-onthoud input').check()
        pg.locator('.cas-zonder').tap()
        pg.locator('.kt-instelknop').tap()
        titel = pg.locator('.kt-instelkeus .kt-keuzekaart > div').first
        optie = pg.locator('.bj-lounge-optie input[type=checkbox]')
        check(not optie.is_visible(), '18+ is eerst verborgen')
        for _ in range(3): titel.tap()
        check(optie.is_visible(), '18+ verschijnt na drie tikken')
        optie.check()
        schuif = pg.locator('.bj-lounge-bereik input')
        check(schuif.get_attribute('min') == '2' and schuif.get_attribute('max') == '10', 'de slider heeft bereik 2–10')
        schuif.focus()
        schuif.press('Home')
        check(schuif.input_value() == '2', 'twee kledingstukken gekozen')
        pg.locator('.kt-instelkeus .kt-knop').tap()

        pg.wait_for_function("() => document.querySelector('.kt-einde, button[data-naam=blijf]')")
        # 31 dec 2026: de eerste ronde heeft echt geschudde kaarten. Krijg je meteen 21, dan blijft het spel vanzelf (de knop staat
        # dan uit) en hoef je niet te tikken. Ongeveer 1 op de 25 keer ging de test daarop mis.
        if pg.evaluate("() => !document.querySelector('.kt-einde') && document.querySelector('button[data-naam=blijf]')?.disabled === false"):
            pg.locator('button[data-naam=blijf]').tap()
        pg.locator('.kt-einderegels').wait_for(timeout=15000)
        rijen = pg.locator('.kt-einderegels strong').all_text_contents()
        check(len(rijen) == 3 and rijen[0].startswith('Gewonnen: ') and rijen[1].startswith('Verloren: ')
              and rijen[2] == 'Netto deze sessie: 0 tokens', 'winst, verlies en netto hebben aparte vette regels')
        pg.touchscreen.tap(10, 10)

        for verwacht in ('Glanzende hakken', 'Sokken'):
            pg.locator('button[data-naam=blijf]').tap()
            pg.locator('.bj-lounge-prop').wait_for(timeout=10000)
            check(pg.locator('.bj-lounge-prop strong').inner_text() == verwacht, 'dealer laat ' + verwacht + ' vallen')
            check(not pg.locator('.kt-einde').is_visible(), 'eerst de kaart en het voorwerp, daarna de uitslag')
            pg.locator('.kt-einde').wait_for(timeout=6000)
            if verwacht == 'Glanzende hakken': pg.touchscreen.tap(10, 10)

        check(pg.locator('.kt-einderegels').inner_text().count('+500') == 2, '500 tokens staan als bonus én sessienetto')
        check(pg.evaluate('() => inzetvragen()') == 1, 'volgende rondes openen zonder opnieuw naar inzet te vragen')

        pg.reload()
        pg.locator('.bj-beurtmelding').wait_for()
        check(pg.locator('.cas-inzet').count() == 0 and pg.evaluate('() => inzetvragen()') == 0,
              'na herladen binnen dezelfde tab blijft zonder inzet voor de sessie gekozen')
        ctx.close()

        ctx = context(b, breed=1280, hoog=900)
        ctx.add_init_script("""localStorage.setItem('sb-preview-auth-token',
            JSON.stringify({user:{user_metadata:{geboortejaar:1990}}}))""")
        pg = nieuwe_pagina(ctx, 'Black Jack 18+ op pc')
        pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html?solo=1')
        pg.locator('.cas-zonder').click()
        pg.locator('.kt-instelknop').click()
        titel = pg.locator('.kt-instelkeus .kt-keuzekaart > div').first
        optie = pg.locator('.bj-lounge-optie input[type=checkbox]')
        check(not optie.is_visible(), '18+ is op pc ook eerst verborgen')
        titel.click(click_count=3)
        optie.check()
        check(pg.locator('.bj-lounge-bereik input').is_visible(), 'drie muisklikken openen dezelfde 18+-optie')
        ctx.close()
        b.close()
except Exception as e:
    check(False, str(e))
klaar()
