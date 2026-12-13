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
            pg.add_init_script(r"""
                window.gesprokenScores = [];
                window.spraakActief = false;
                window.kaartTijdensSpraak = false;
                window.bankTellingen = [];
                document.addEventListener('DOMContentLoaded', () => {
                    new MutationObserver(() => {
                        const info = document.querySelector('.kt-info')?.textContent || '';
                        const score = info.match(/Bank:\s*(\d+)/);
                        if (score && window.bankTellingen.at(-1) !== Number(score[1])) {
                            window.bankTellingen.push(Number(score[1]));
                        }
                    }).observe(document.body, {subtree:true, childList:true, characterData:true});
                });
                let spraak = null;
                Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {
                    constructor(text) { this.text = text; }
                } });
                Object.defineProperty(window, 'speechSynthesis', { value: {
                    getVoices: () => [{lang:'nl-NL'}, {lang:'en-GB'}],
                    speak: uiting => {
                        spraak = uiting;
                        window.spraakActief = true;
                        setTimeout(() => {
                            if (spraak !== uiting) return;
                            window.gesprokenScores.push({tekst:uiting.text, taal:uiting.lang,
                                zichtbaar:document.querySelector('.kt-info')?.textContent || ''});
                            uiting.onstart?.();
                            setTimeout(() => {
                                if (spraak !== uiting) return;
                                window.spraakActief = false;
                                spraak = null;
                                uiting.onend?.();
                            }, 400);
                        }, 10);
                    },
                    cancel: () => { const oud = spraak; spraak = null; window.spraakActief = false; oud?.onerror?.(); },
                } });
                window.bankAnimaties = [];
                const animate = Element.prototype.animate;
                Element.prototype.animate = function(frames, options) {
                    if (this.classList.contains('kt-vlieg') && window.spraakActief) window.kaartTijdensSpraak = true;
                    if (this.classList.contains('kt-vlieg')) window.bankAnimaties.push(options.duration);
                    const animation = animate.call(this, frames, options);
                    if (this.classList.contains('kt-vlieg')) {
                        animation.finished.then(() => { window.laatsteKaartTijd = performance.now(); }).catch(() => {});
                    }
                    return animation;
                };
            """)
            CONSOLE = []
            pg.on('console', lambda m: CONSOLE.append(m.type + ': ' + m.text[:200]) if m.type in ('error', 'warning') else None)
            pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html')
            pg.wait_for_selector('button[data-naam="blijf"]')
            pg.locator('.kt-instelknop').click()
            bankteller = pg.get_by_role('checkbox', name='Toon bankscore per kaart', exact=True)
            check(bankteller.is_checked(), 'de bankscore telt standaard kaart voor kaart mee')
            bankteller.uncheck()
            check(pg.evaluate("() => localStorage.getItem('stekky-blackjack-bank-telling')") == 'uit',
                  'de banktelling kan onafhankelijk van de stem uitgezet worden')
            bankteller.check()
            stem = pg.get_by_role('checkbox', name='Scores uitspreken', exact=True)
            check(not stem.is_checked(), 'gesproken scores staan standaard uit')
            check(pg.get_by_label('Uitspraak', exact=True).is_disabled(), 'spraakkeuzes zijn ondergeschikt aan de aan-uitknop')
            stem.check()
            pg.get_by_label('Uitspraak', exact=True).select_option('nl' if mobiel else 'en')
            pg.get_by_label('Welke scores?', exact=True).select_option('beide' if mobiel else 'ik')
            snelheid = pg.get_by_role('slider', name='Snelheid van de bank')
            check(snelheid.input_value() == '1', 'de huidige banksnelheid is standaard de langzaamste stand')
            factor = 4 if mobiel else 1
            snelheid.focus()
            snelheid.press('End')
            if not mobiel: snelheid.press('Home')
            check(pg.evaluate("() => localStorage.getItem('stekky-blackjack-bank-snelheid')") == str(factor),
                  'de banksnelheid blijft op dit toestel bewaard')
            pauze = pg.get_by_role('slider', name='Pauze voor de uitslag')
            check(pauze.input_value() == '0', 'standaard verschijnt de uitslag met de huidige korte pauze')
            extra = 5000 if mobiel else 0
            pauze.focus()
            pauze.press('End')
            if not mobiel: pauze.press('Home')
            kaartsets = pg.locator('.bj-deck-keuze button')
            check(kaartsets.all_text_contents() == ['Gilded', 'Perkament', 'Cartoon'], 'instellingen tonen alle drie kaartsets')
            for naam, sleutel in [('Gilded', 'salon'), ('Perkament', 'perkament'), ('Cartoon', 'vrolijk')]:
                pg.get_by_role('button', name=naam).click()
                check(pg.locator('.bj-deck-keuze button[aria-pressed="true"]').inner_text() == naam,
                      naam + ' wordt direct de gekozen kaartset')
                check(pg.evaluate("sleutel => localStorage.getItem('stekky-blackjack-kaartenset') === sleutel", sleutel),
                      naam + ' blijft bewaard op dit toestel')
            pg.get_by_role('button', name='Sluiten').click()
            pg.locator('.kt-instelknop').click()
            check(pg.get_by_role('checkbox', name='Toon bankscore per kaart', exact=True).is_checked(),
                  'de keuze voor banktelling blijft bewaard')
            check(pg.get_by_role('slider', name='Snelheid van de bank').input_value() == str(factor),
                  'de gekozen banksnelheid verschijnt bij opnieuw openen van Instellingen')
            check(pg.get_by_role('slider', name='Pauze voor de uitslag').input_value() == str(extra),
                  'de gekozen kijktijd verschijnt bij opnieuw openen van Instellingen')
            check(pg.get_by_label('Uitspraak', exact=True).input_value() == ('nl' if mobiel else 'en'),
                  'de gekozen spreektaal blijft bewaard')
            pg.get_by_role('button', name='Sluiten').click()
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
            check(wacht(pg, "() => { const i = document.querySelector('.bj-gebaar-kaart img'); return !!i && i.complete && i.naturalWidth > 0 }"),
                  'de kaart-handillustratie laadt in het echte gebaar')
            check(wacht(pg, "() => zetten.length === 1 && zetten[0].soort === 'pak'"), 'handactie links pakt één kaart')
            check(wacht(pg, "() => " + RUST + " && document.querySelectorAll('.kt-hand .kt-kaart').length === 3"
                        " && !!document.querySelector('button[data-naam=blijf]')"), 'de kaart ligt zichtbaar in de hand')
            # De stem gaat pas aan in Instellingen ná het delen, dus de beginscore (9) is stil getoond.
            # De eerste uitgesproken score is daarom 11, en die noemt de naam (de rest van de ronde
            # alleen het getal; dat controleren tests/kaart/test-blackjack-stem.mjs en de bankstem hieronder).
            check(pg.evaluate("() => JSON.stringify(gesprokenScores.slice(0,1).map(s => s.tekst))")
                  == ('["Jij, 11"]' if mobiel else '["You, 11"]'),
                  'de eerste uitgesproken score van de ronde noemt je eigen naam')

            pg.evaluate("""() => {
                window.bankAnimaties = [];
                // 11 dec 2026 (Tijns #366): de knop wordt bij het indrukken opnieuw getekend (met data-ingedrukt), dus
                // steeds de knop opzoeken die er NU staat, in plaats van de eerste
                let ingedruktSinds = null
                window.knopDrukDuur = 0
                const plek = document.querySelector('button[data-naam=blijf]').parentElement
                new MutationObserver((_, observer) => {
                    const knop = plek.querySelector('button[data-naam=blijf]')
                    const ingedrukt = knop && ((getComputedStyle(knop).filter === 'brightness(0.78)' && knop.style.transform) || knop.dataset.ingedrukt === '1')
                    if (ingedrukt) ingedruktSinds ??= performance.now()
                    else if (!knop && ingedruktSinds !== null) {
                        window.knopDrukDuur = performance.now() - ingedruktSinds
                        observer.disconnect()
                    }
                }).observe(plek, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'data-ingedrukt'] })
            }""")
            tik(rechts, y)
            if mobiel: tik(rechts, y)
            check(wacht(pg, "() => { const i = document.querySelector('.bj-gebaar-pas img'); return !!i && i.complete && i.naturalWidth > 0 }"),
                  'de pas-handillustratie laadt in het echte gebaar')
            check(wacht(pg, "() => zetten.length === 2 && zetten[1].soort === 'stop'"), 'handactie rechts geeft de beurt door')
            # 11 dec 2026 (Tijns #366): de ingedrukte Ik blijf-knop blijft staan tot het potje klaar is. Daarom eerst
            # tikken terwijl de vriend aan de beurt is (anders tik je op het eindscherm en begint er een nieuw potje).
            tik(links, y); tik(links, y)
            check(pg.evaluate('() => zetten.length === 2'), 'buiten je beurt pakt de handactie geen kaart')
            check(wacht(pg, "() => !document.querySelector('button[data-naam=blijf]')"), 'de knop verdwijnt na de drukanimatie')
            check(pg.evaluate('() => knopDrukDuur >= 225'), 'de ingedrukte stand blijft zichtbaar')
            try:
                pg.locator('.kt-einde').wait_for()
            except Exception:
                # 11 dec 2026: laat zien waar het blijft hangen (voor het uitzoeken van Tijns #366)
                print('HANGT:', pg.evaluate("""() => ({ status: document.querySelector('.kt-status')?.textContent,
                    zetten: zetten.map(z => z && z.soort + ':' + z.wie), knoppen: [...document.querySelectorAll('.kt-knop')].map(k => k.dataset.naam + (k.disabled ? '(uit)' : '')),
                    keuze: document.querySelector('.kt-keuze')?.textContent?.slice(0, 80), einde: !!document.querySelector('.kt-einde'),
                    handen: document.querySelectorAll('.kt-hand .kt-kaart').length })"""), fouten, CONSOLE[-8:])
                raise
            check(480 / factor in pg.evaluate('() => bankAnimaties'),
                  'de gekozen banksnelheid bepaalt de duur van het neerleggen')
            bankspraak = pg.evaluate("() => gesprokenScores.some(s => s.tekst.startsWith('Bank,'))")
            check(bankspraak == mobiel, 'de bank wordt alleen uitgesproken wanneer die keuze aanstaat')
            check(pg.evaluate('() => JSON.stringify(bankTellingen)') == '[8,17]',
                  'de zichtbare bankscore gaat van 8 naar 17 en verklapt geen verborgen kaart')
            if mobiel:
                check(pg.evaluate("() => JSON.stringify(gesprokenScores.slice(-2).map(s => s.tekst))")
                      == '["Bank, 8","17"]', 'de bankstem noemt de naam eenmaal en daarna alleen het totaal')
            check(pg.evaluate('() => !kaartTijdensSpraak'),
                  'ook op 4x snelheid wacht de volgende kaart tot de score volledig uitgesproken is')
            check(pg.evaluate('() => performance.now() - laatsteKaartTijd') >= extra + 350,
                  'na de laatste bankkaart wacht het uitslagvenster de gekozen extra kijktijd')
            ctx.close()

        ctx = context(b, breed=360, hoog=800, has_touch=True, is_mobile=True)
        pg = nieuwe_pagina(ctx, 'Black Jack zonder banktussenstanden')
        pg.add_init_script("""
            localStorage.setItem('stekky-blackjack-bank-telling', 'uit');
            localStorage.setItem('stekky-blackjack-extra-kijktijd', '5000');
            localStorage.setItem('stekky-blackjack-scorestem', JSON.stringify({aan:true, taal:'nl', wie:'bank'}));
            window.bankSpraak = [];
            Object.defineProperty(window, 'SpeechSynthesisUtterance', {value: class {
                constructor(text) {this.text = text;}
            }});
            Object.defineProperty(window, 'speechSynthesis', {value: {
                getVoices: () => [{lang:'nl-NL'}],
                speak: uiting => {
                    window.bankSpraak.push({tekst:uiting.text, tijd:performance.now()});
                    setTimeout(() => {
                        uiting.onstart?.();
                        setTimeout(() => uiting.onend?.(), 400);
                    }, 10);
                },
                cancel: () => {},
            }});
            const animate = Element.prototype.animate;
            Element.prototype.animate = function(frames, options) {
                const animation = animate.call(this, frames, options);
                if (this.classList.contains('kt-vlieg')) {
                    animation.finished.then(() => {window.laatsteKaartTijd = performance.now();}).catch(() => {});
                }
                return animation;
            };
            window.bankTellingen = [];
            document.addEventListener('DOMContentLoaded', () => {
                new MutationObserver(() => {
                    const score = document.querySelector('.kt-info')?.textContent?.match(/Bank: *([0-9]+)/);
                    if (score) window.bankTellingen.push(Number(score[1]));
                }).observe(document.body, {subtree:true, childList:true, characterData:true});
            });
        """)
        pg.goto(BASIS + 'tests/fixtures/blackjack-gebaren.html')
        pg.locator('.kt-knop[data-naam=blijf]').click()
        pg.locator('.kt-einde').wait_for()
        check(pg.evaluate('() => bankTellingen.includes(17) && !bankTellingen.includes(8)'),
              'uitgeschakelde banktelling toont wel de eindstand maar geen tussenstand')
        check(pg.evaluate("() => bankSpraak.length === 1 && bankSpraak[0].tekst === 'Bank, 17'"
                          " && bankSpraak[0].tijd >= laatsteKaartTijd && bankSpraak[0].tijd - laatsteKaartTijd < 150"),
              'de bankstem start bij de laatste kaart, vóór de vijf seconden extra uitslagpauze')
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
