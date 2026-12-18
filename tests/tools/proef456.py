# proef456 (16 dec 2026, Marcel): 3Dteach telt per vraag hoe vaak die goed en fout is, en toont dat in een
# uitklapbare tabel in de opties. Sorteren op fout/goed/totaal/percentage/vraag, oplopend of aflopend,
# filteren (fouten, goed, open, meer fout/goed), zoeken op vraag of antwoord, n/a bij nog-niet-beantwoord,
# en een keuze tussen deze sessie (geheugen) en alle dagen (localStorage).
# Op de oude versie is er geen .teach3d-stats en geen telling na een antwoord.
# python3 -I proef456.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000444'


def rijen(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('.teach3d-stats-tabel tbody tr')]
        .map(tr => [0,1,2,4,5].map(i => tr.children[i].textContent.trim()))""")


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=1000, hoog=900)
    inloggen(ctx, None, extra={'fibro_teach3d_goedDuur': '0'})
    pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'tests/fixtures/teach3d-preview.html')

    check(wacht(pg, "() => !!document.querySelector('.teach3d-widget .teach3d-stats')", 5000),
          'A: de sectie Statistieken per vraag staat bij de widget')
    check(pg.evaluate("() => document.querySelectorAll('.teach3d-stats-tabel tbody tr').length") == 90,
          'A: de tabel laat alle 90 vragen zien')
    check(wacht(pg, "() => document.querySelector('h1 .teach3d-logo')?.naturalWidth > 0", 3000),
          'A: het blauwe Plus-logo laadt op de paarse achtergrond')
    volgorde = pg.get_by_role('switch', name='Zoals lijst nu staat', exact=True)
    check(not volgorde.is_visible(), 'A: zonder eerdere tabel of resultaten is lijstvolgorde verborgen')
    pg.click('.teach3d-stats > summary')
    check(wacht(pg, "() => ![...document.querySelectorAll('input[role=switch]')].find(e => e.parentElement.textContent === 'Zoals lijst nu staat').parentElement.hidden", 3000),
          'A: na openen van de tabel is lijstvolgorde beschikbaar')
    pg.get_by_role('switch', name='Random', exact=True).check()
    check(not volgorde.is_visible(), 'A: Random verbergt lijstvolgorde ook met een eerdere tabel')
    pg.get_by_role('switch', name='Random', exact=True).uncheck()
    pg.reload()
    pg.locator('.teach3d-widget .teach3d-actie').wait_for()
    check(volgorde.is_visible(), 'A: een eerder opgebouwde tabel blijft na herladen bekend')
    pg.get_by_role('tab', name='Lijst 2', exact=True).click()
    check(not volgorde.is_visible(), 'A: een nieuwe lijst heeft een eigen tabelvoorwaarde')
    pg.get_by_role('tab', name='Lijst 1', exact=True).click()
    check(volgorde.is_visible(), 'A: terug naar de eerder bekeken lijst toont lijstvolgorde')

    pg.click('.teach3d-actie')
    check(wacht(pg, "() => !!document.querySelector('.teach3d-scherm[open]')", 3000), 'A: het oefenscherm is open')
    check(wacht(pg, "() => document.querySelector('.teach3d-merk .teach3d-logo')?.naturalWidth > 0", 3000),
          'A: het Plus-logo staat ook in de oefenkop')
    logo_plek = pg.locator('.teach3d-merk').bounding_box()
    vraag_voor_logo = pg.locator('.teach3d-vraag').inner_text()
    pg.get_by_role('button', name='Logo verbergen', exact=True).click()
    check(pg.get_by_role('button', name='Logo tonen', exact=True).is_visible()
          and pg.locator('.teach3d-merk .teach3d-logo').evaluate('e => getComputedStyle(e).opacity') == '0'
          and pg.locator('.teach3d-merk').bounding_box() == logo_plek,
          'A: logo verdwijnt met behoud van de aanklikplek en indeling')
    pg.get_by_role('button', name='Logo tonen', exact=True).click()
    check(pg.locator('.teach3d-merk .teach3d-logo').evaluate('e => getComputedStyle(e).opacity') == '1'
          and pg.locator('.teach3d-vraag').inner_text() == vraag_voor_logo
          and not pg.locator('.teach3d-instel').is_visible(),
          'A: logo komt terug zonder vraagwisseling of openen van opties')

    # Eerste vraag fout: "Oo" -> het eerste antwoord is "Nee", niet de ster.
    pg.evaluate("() => document.querySelectorAll('.teach3d-antwoord')[0].click()")
    check(wacht(pg, "() => (document.querySelector('.teach3d-vraag')?.textContent || '') === 'Hindi'", 3000),
          'A: na een fout gaat hij door')

    # Tweede vraag goed: "Hindi" -> het derde antwoord heeft de ster.
    pg.evaluate("() => document.querySelectorAll('.teach3d-antwoord')[2].click()")
    check(wacht(pg, "() => (document.querySelector('.teach3d-vraag')?.textContent || '') === 'Siguro'", 3000),
          'A: na een goed antwoord gaat hij door')

    # Tijdens het oefenen: dubbelklik op de balk, klap de sectie uit.
    pg.eval_on_selector('.teach3d-balk', "e => e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))")
    check(wacht(pg, "() => !document.querySelector('.teach3d-instel')?.hidden && !!document.querySelector('.teach3d-instel .teach3d-stats')", 3000),
          'A: na starten zijn de opties open met de statistieken erin')
    pg.click('.teach3d-instel .teach3d-stats > summary')
    check(pg.evaluate("() => document.querySelector('.teach3d-instel .teach3d-stats').open"), 'A: de sectie klapt uit')
    check(pg.evaluate("() => [...getComputedStyle(document.querySelector('.teach3d-stats > summary'), '::before').content].some(c => c.codePointAt(0) === 0x25BE)"),
          'A: het pijltje is één teken, geen gekke tekens')
    check(pg.evaluate("() => [...document.querySelectorAll('.teach3d-stats-tabel tbody tr td:nth-last-child(2)')].filter(td => td.textContent === 'n/a').length") == 88,
          'A: de 88 nog-niet-beantwoorde vragen tonen n/a, zonder gekke tekens')

    r = rijen(pg)
    check(len(r) == 90 and r[0][0].startswith('Oo') and r[0][2] == '1',
          'A: standaard gesorteerd op vaakst fout staat Oo bovenaan met 1 fout (%s)' % (r[0] if r else None))
    check(len(r) > 1 and r[1][0].startswith('Hindi') and r[1][1] == '1',
          'A: Hindi staat erna met 1 goed (%s)' % (r[1] if len(r) > 1 else None))

    pg.select_option('.teach3d-stats-filter', 'fouten')
    check(len(rijen(pg)) == 1, 'B: filter "Met fouten" geeft 1 vraag')
    pg.select_option('.teach3d-stats-filter', 'goed')
    check(len(rijen(pg)) == 1, 'B: filter "Goed beantwoord" geeft 1 vraag')
    pg.select_option('.teach3d-stats-filter', 'meer-fout')
    check(rijen(pg)[0][0].startswith('Oo'), 'B: filter "Meer fout dan goed" geeft Oo')
    pg.select_option('.teach3d-stats-filter', 'meer-goed')
    check(rijen(pg)[0][0].startswith('Hindi'), 'B: filter "Meer goed dan fout" geeft Hindi')
    pg.select_option('.teach3d-stats-filter', 'open')
    check(len(rijen(pg)) == 88, 'B: filter "Nog niet beantwoord" geeft 88 vragen')

    pg.select_option('.teach3d-stats-filter', 'alles')
    pg.select_option('.teach3d-stats-sorteer', 'percentage')
    check(rijen(pg)[0][0].startswith('Hindi'), 'C: sorteren op percentage zet Hindi bovenaan')
    pg.select_option('.teach3d-stats-sorteer', 'vraag')
    pg.select_option('.teach3d-stats-richting', 'asc')
    check(rijen(pg)[0][0].startswith('Ako rin'), 'C: alfabetisch oplopend begint bij Ako rin')

    pg.fill('.teach3d-stats-zoek', 'Salamat')
    z = rijen(pg)
    check(len(z) == 1 and z[0][0].startswith('Salamat') and z[0][1] == '0',
          'C: zoeken op "Salamat" geeft één vraag, nog niet geteld')

    # D: na het kruisje moet de sectie gewoon in de widget blijven staan.
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    check(wacht(pg, "() => !document.querySelector('.teach3d-scherm')", 3000), 'D: het kruisje sluit het scherm')
    check(pg.evaluate("""() => { const s = document.querySelector('.teach3d-widget .teach3d-stats')
        return !!s && s.open && s.getBoundingClientRect().height > 0 }"""),
          'D: de uitklapsectie staat na sluiten open in de widget')

    # E: deze sessie versus alle dagen (localStorage).
    pg.fill('.teach3d-stats-zoek', '')
    pg.select_option('.teach3d-stats-sorteer', 'fout')
    pg.select_option('.teach3d-stats-richting', 'desc')
    pg.select_option('.teach3d-stats-bereik', 'sessie')
    s = rijen(pg)
    check(s[0][0].startswith('Oo') and s[0][2] == '1', 'E: deze sessie laat 1 fout voor Oo zien')
    check(s[1][0].startswith('Hindi') and s[1][1] == '1', 'E: deze sessie laat 1 goed voor Hindi zien')
    pg.select_option('.teach3d-stats-bereik', 'alles')
    a = rijen(pg)
    check(a[0][0].startswith('Oo') and a[0][2] == '1' and a[1][0].startswith('Hindi') and a[1][1] == '1',
          'E: alle dagen laat dezelfde telling zien direct na het antwoorden')

    pg.reload()
    check(wacht(pg, "() => !!document.querySelector('.teach3d-widget .teach3d-stats')", 5000),
          'E: na herladen staat de sectie er nog')
    pg.click('.teach3d-widget .teach3d-stats > summary')
    pg.select_option('.teach3d-stats-bereik', 'sessie')
    n = rijen(pg)
    check(n[0][0].startswith('Oo') and n[0][2] == '0', 'E: na herladen is deze sessie leeg')
    pg.select_option('.teach3d-stats-bereik', 'alles')
    o = rijen(pg)
    check(o[0][0].startswith('Oo') and o[0][2] == '1' and o[1][0].startswith('Hindi') and o[1][1] == '1',
          'E: na herladen zijn de tellingen van alle dagen bewaard')

    # F: een eigen lijst heeft eigen tellingen; de standaardlijst blijft ongewijzigd.
    pg.click('.teach3d-tab-add')
    pg.get_by_role('button', name='Lijst importeren', exact=True).click()
    pg.fill('.teach3d-import textarea', 'Test = (A)(B*)(C)(D)\nTwee = (X*)(Y)(Z)(W)')
    pg.click('.teach3d-import button[type=submit]')
    check(wacht(pg, "() => (document.querySelector('.teach3d-vraag')?.textContent || '') === 'Test'", 3000),
          'F: de eigen lijst wordt gebruikt')
    pg.evaluate("() => document.querySelectorAll('.teach3d-antwoord')[0].click()")
    pg.wait_for_timeout(1300)
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    check(wacht(pg, "() => !document.querySelector('.teach3d-scherm')", 3000), 'F: het scherm sluit')
    f = rijen(pg)
    check(len(f) == 2 and f[0][0].startswith('Test') and f[0][2] == '1' and f[1][0].startswith('Twee') and f[1][4] == 'n/a',
          'F: de eigen lijst heeft 2 rijen met eigen telling (%s)' % (f[:2] if f else None))
    pg.locator('.teach3d-tab:not(.teach3d-tab-add)').nth(0).click()
    d = rijen(pg)
    check(len(d) == 90 and d[0][0].startswith('Oo') and d[0][2] == '1',
          'F: de standaardlijst heeft nog 90 rijen met de oude telling (%s)' % (d[0] if d else None))
    pg.select_option('.teach3d-stats-bereik', 'sessie')
    check(rijen(pg)[0][2] == '0', 'F: de sessie van de standaardlijst is leeg gebleven')

    # G: een regel klikken laat hem naar voren komen; het rode kruis haalt de vraag uit de lijst.
    pg.select_option('.teach3d-stats-bereik', 'alles')
    pg.select_option('.teach3d-stats-sorteer', 'fout')
    pg.select_option('.teach3d-stats-richting', 'desc')
    pg.locator('.teach3d-stats-tabel tbody tr').nth(0).click()
    check(pg.evaluate("""() => { const tr = document.querySelector('.teach3d-stats-tabel tbody tr')
        const b = tr.querySelector('.teach3d-stats-verwijderknop')
        return tr.classList.contains('is-geselecteerd') && !!b && getComputedStyle(b).display !== 'none'
          && getComputedStyle(b).backgroundColor === 'rgb(211, 33, 69)' }"""),
          'G: de regel springt naar voren met een zichtbaar rood kruisje')
    pg.locator('.teach3d-stats-tabel tbody tr').nth(0).locator('td').nth(1).dblclick()
    check('is-geselecteerd' not in (pg.locator('.teach3d-stats-tabel tbody tr').nth(0).get_attribute('class') or ''),
          'G: dubbelklikken op een cijfer maakt de rode regel weer normaal')
    pg.locator('.teach3d-stats-tabel tbody tr').nth(0).click()
    pg.locator('.teach3d-stats-tabel tbody tr').nth(0).locator('.teach3d-stats-verwijderknop').click()
    check(wacht(pg, "() => document.querySelectorAll('.teach3d-stats-tabel tbody tr').length === 89", 3000),
          'G: de tabel heeft nu 89 regels')
    check(pg.evaluate("() => ![...document.querySelectorAll('.teach3d-stats-tabel tbody tr td:first-child')].some(td => td.textContent.startsWith('Oo'))"),
          'G: Oo staat niet meer in de tabel')
    check(pg.evaluate("""() => { const t = localStorage.getItem('fibro_teach3d_lijst_lokaal_t_1') || ''
        return t.split(/\\r?\\n/).length === 89 && !t.includes('Oo =') }"""),
          'G: de opgeslagen lijst heeft 89 regels zonder Oo')
    pg.click('.teach3d-actie')
    check(wacht(pg, "() => (document.querySelector('.teach3d-vraag')?.textContent || '') !== 'Oo'", 3000),
          'G: Oo komt niet meer terug bij het oefenen')
    check(pg.evaluate("() => (document.querySelector('.teach3d-voortgang')?.textContent || '').includes('89')"),
          'G: het oefenscherm toont 89 vragen')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')

    # Beide varianten lopen via de echte widgetregistratie, ook na opgeslagen Plus-keuzes.
    pg.evaluate("""() => {
        localStorage.setItem('fibro_teach3d_lijst_lokaal_alleenFouten', '1')
        localStorage.setItem('fibro_teach3d_lijst_lokaal_random', '1')
    }""")
    pg.goto(BASIS + 'tests/fixtures/teach3d-preview.html?versie=basis')
    pg.locator('.teach3d-widget .teach3d-actie').wait_for()
    check(not pg.locator('.teach3d-widget .teach3d-opties').is_visible(),
          'H: basis heeft geen statistieken of oefenopties')
    pg.click('.teach3d-actie')
    check(wacht(pg, "() => document.querySelectorAll('.teach3d-antwoord').length === 4", 3000),
          'H: basis oefent de volledige lijst ondanks opgeslagen Plus-filter')
    pg.eval_on_selector('.teach3d-balk', "e => e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))")
    check(not pg.locator('.teach3d-instel').is_visible(),
          'H: basis opent ook via dubbelklik geen Plus-opties')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    pg.goto(BASIS + 'tests/fixtures/teach3d-preview.html?versie=plus')
    pg.locator('.teach3d-widget .teach3d-actie').wait_for()
    check(pg.locator('.teach3d-widget .teach3d-opties').is_visible(),
          'H: plus toont alle instellingen')
    check(pg.get_by_role('switch', name='Alleen de fouten', exact=True).is_checked(),
          'H: basis overschrijft de opgeslagen Plus-voorkeur niet')
    pg.get_by_role('switch', name='Geluid', exact=True).check()
    pg.locator('.teach3d-volume input').press('End')
    check(pg.locator('.teach3d-volume input').input_value() == '200',
          'I: het volume kan harder dan de standaardsterkte')
    pg.reload()
    pg.locator('.teach3d-widget .teach3d-actie').wait_for()
    check(pg.locator('.teach3d-volume input').input_value() == '200',
          'I: de volumekeuze is na herladen bewaard')
    pg.get_by_role('switch', name='Geluid', exact=True).uncheck()
    check(pg.locator('.teach3d-volume input').is_disabled(),
          'I: de volumeschuif grijst uit als geluid uit staat')
    pg.get_by_role('tab', name='Lijst 2', exact=True).dblclick()
    check(pg.locator('.teach3d-brontekst').input_value().startswith('Ako ='),
          'J: dubbelklikken op een lijst toont de oorspronkelijke vragen en antwoordmarkeringen')
    check(pg.locator('.teach3d-bron').get_by_role('button', name='Split up', exact=True).is_disabled(),
          'J: Split up is zichtbaar en staat klaar voor de volgende stap')
    check(pg.locator('.teach3d-brontekst').get_attribute('readonly') is not None,
          'J: de bronweergave wijzigt de ingevoerde lijst niet')
    pg.locator('.teach3d-bron').get_by_role('button', name='Sluiten', exact=True).click()
    pg.get_by_role('tab', name='Lijst 1', exact=True).click()
    # Beide mobiele schermen moeten binnen 360 px blijven, ook met open Plus-opties.
    pg.set_viewport_size({'width': 360, 'height': 640})
    for versie in ('basis', 'plus'):
        pg.goto(BASIS + 'tests/fixtures/teach3d-preview.html?versie=' + versie)
        pg.locator('.teach3d-widget .teach3d-actie').wait_for()
        pg.get_by_role('switch', name='Alleen de fouten', exact=True).uncheck() if versie == 'plus' else None
        pg.click('.teach3d-widget .teach3d-actie')
        check(wacht(pg, "() => document.querySelectorAll('.teach3d-antwoord').length === 4", 3000),
              'I: vier antwoorden in ' + versie)
        check(pg.evaluate("""() => [...document.querySelectorAll('.teach3d-balk button,.teach3d-antwoord')].every(e => {
            const r=e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
        })"""), 'I: alle quizknoppen passen in 360x640 bij ' + versie)
        check(pg.locator('.teach3d-scherm').get_attribute('data-geen-swipe') is not None,
              'I: de quiz houdt de veeg binnen het scherm bij ' + versie)
        pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    check(pg.evaluate("""() => {
        const e = document.querySelector('.teach3d-stats-lijst');
        return e.clientWidth <= innerWidth && e.scrollWidth > e.clientWidth
            && getComputedStyle(e).overflowX === 'scroll'
            && getComputedStyle(e).overscrollBehaviorX === 'contain'
            && document.documentElement.scrollWidth <= innerWidth;
    }"""), 'I: de brede statistiektabel schuift intern zonder de hele pagina te verbreden')
    pg.locator('.teach3d-vraag-slot').click()
    vast_x = pg.locator('.teach3d-stats-tabel tbody tr td').nth(0).bounding_box()['x']
    cijfer_x = pg.locator('.teach3d-stats-tabel tbody tr td').nth(1).bounding_box()['x']
    pg.eval_on_selector('.teach3d-stats-lijst', 'e => { e.scrollLeft = 80 }')
    check(abs(pg.locator('.teach3d-stats-tabel tbody tr td').nth(0).bounding_box()['x'] - vast_x) < 1
          and pg.locator('.teach3d-stats-tabel tbody tr td').nth(1).bounding_box()['x'] < cijfer_x,
          'K: het slot houdt Vraag vast terwijl de cijferkolommen verschuiven')
    pg.get_by_role('switch', name='Random', exact=True).uncheck()
    pg.get_by_role('switch', name='Zoals lijst nu staat', exact=True).check()
    pg.select_option('.teach3d-stats-sorteer', 'vraag')
    pg.select_option('.teach3d-stats-richting', 'asc')
    eerste_vraag = pg.locator('.teach3d-stats-vraagtekst').first.evaluate('e => e.firstChild.textContent')
    pg.click('.teach3d-widget .teach3d-actie')
    check(wacht(pg, "() => document.querySelectorAll('.teach3d-antwoord').length === 4", 3000)
          and pg.locator('.teach3d-vraag').inner_text() == eerste_vraag,
          'L: overhoren begint met de eerste vraag uit de gekozen sortering')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    pg.get_by_role('switch', name='Timer', exact=True).check()
    check(not pg.get_by_role('switch', name='Count-down', exact=True).is_checked(),
          'M: Timer en Count-down zijn onderling exclusief')
    pg.clock.install()
    pg.click('.teach3d-widget .teach3d-actie')
    pg.clock.fast_forward(3000)
    check(pg.locator('.teach3d-tijd').inner_text() == '00:03', 'M: timer telt vanaf Start oefenen')
    check(not pg.locator('.teach3d-balk .teach3d-link').is_visible(), 'M: importeren verdwijnt tijdens overhoren')
    klokplek = pg.locator('.teach3d-tijd').bounding_box()
    pg.click('.teach3d-tijd')
    check(pg.locator('.teach3d-tijd').get_attribute('aria-label') == 'Klok tonen'
          and pg.locator('.teach3d-tijd-waarde').evaluate('e => getComputedStyle(e).opacity') == '0'
          and pg.locator('.teach3d-tijd').bounding_box() == klokplek,
          'M: aanklikken verbergt cijfers en bewaart de aanraakplek zonder de knoppen te verschuiven')
    pg.clock.fast_forward(2000)
    pg.click('.teach3d-tijd')
    check(pg.locator('.teach3d-tijd').inner_text() == '00:05'
          and pg.locator('.teach3d-tijd-waarde').evaluate('e => getComputedStyle(e).opacity') == '1',
          'M: opnieuw aanklikken toont de doorgelopen timer')
    pg.click('.teach3d-pauze')
    pg.clock.fast_forward(2000)
    check(pg.locator('.teach3d-tijd').inner_text() == '00:05', 'M: pauze zet de klok stil')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    pg.get_by_role('switch', name='Count-down', exact=True).check()
    check(not pg.get_by_role('switch', name='Timer', exact=True).is_checked(), 'M: countdown schakelt timer uit')
    minuten = pg.locator('.teach3d-minuten input')
    check(minuten.input_value() == '15' and minuten.get_attribute('min') == '1'
          and minuten.get_attribute('max') == '90', 'M: countdown heeft standaard 15 minuten en bereik 1 tot 90')
    minuten.fill('1')
    minuten.press('Tab')
    pg.click('.teach3d-widget .teach3d-actie')
    pg.click('.teach3d-tijd')
    pg.clock.fast_forward(60000)
    check(pg.locator('.teach3d-vraag').inner_text() == 'Tijd is om'
          and pg.locator('.teach3d-tijd').inner_text() == '00:00', 'M: ook een verborgen countdown stopt de overhoring op nul')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    pg.get_by_role('switch', name='Count-down', exact=True).uncheck()
    pg.get_by_role('switch', name='Zoals lijst nu staat', exact=True).uncheck()
    pg.select_option('.teach3d-herhaal select', 'superfast')
    snelheid = pg.locator('.teach3d-snelheid input')
    check(snelheid.input_value() == '1.5' and snelheid.get_attribute('min') == '1'
          and snelheid.get_attribute('max') == '2.5', 'N: Super fast heeft standaard 1,5 seconde en bereik 1 tot 2,5')
    snelheid.press('Home')
    pg.click('.teach3d-tab-add')
    pg.get_by_role('button', name='Lijst importeren', exact=True).click()
    pg.fill('.teach3d-import textarea', 'Snel 1 = (A*)(B)(C)(D)\nSnel 2 = (A)(B*)(C)(D)\nSnel 3 = (A)(B)(C*)(D)')
    pg.click('.teach3d-import button[type=submit]')
    pg.clock.fast_forward(500)
    pg.click('.teach3d-pauze')
    pg.clock.fast_forward(2000)
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 1'
          and pg.locator('.teach3d-score-gemist').inner_text() == 'gemist : 0', 'N: pauze bevriest ook de Super fast-antwoordtijd')
    pg.click('.teach3d-pauze')
    pg.clock.fast_forward(500)
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 2'
          and pg.locator('.teach3d-score-gemist').inner_text() == 'gemist : 1'
          and pg.locator('.teach3d-score-fout').inner_text() == 'fout : 0', 'N: te laat telt één keer als gemist en niet als fout')
    pg.locator('.teach3d-antwoord').nth(0).click()
    pg.clock.fast_forward(220)
    pg.locator('.teach3d-antwoord').nth(2).click()
    pg.clock.fast_forward(220)
    check(pg.locator('.teach3d-feedback').inner_text() == '1 goed · 1 fout · 1 gemist',
          'N: eindtelling houdt goed, fout en gemist apart')
    check(pg.locator('.teach3d-score-gemist').evaluate('e => getComputedStyle(e).color') == 'rgb(255, 180, 84)',
          'N: gemist heeft oranje tekst')
    pg.click('.teach3d-balk .teach3d-sluit:not(.teach3d-pauze)')
    pg.reload()
    pg.locator('.teach3d-widget .teach3d-actie').wait_for()
    check(pg.locator('.teach3d-stats-gemist').all_text_contents().count('1') == 1,
          'N: de gemiste vraag blijft na herladen in de statistieken staan')
    check(pg.locator('.teach3d-herhaal select').input_value() == 'superfast'
          and pg.locator('.teach3d-snelheid input').input_value() == '1', 'N: modus en antwoordtijd blijven bewaard')
    # Studie gebruikt geen Super fast-deadline en bewaart kennis los van oefenscores.
    pg.get_by_role('button', name='Studie modus', exact=True).click()
    check(pg.locator('.teach3d-vraag').inner_text() == 'Studie-instellingen', 'O: studie begint met instellingen')
    pg.locator('.teach3d-studie-startvraag').first.get_by_role('button', name='Ja', exact=True).click()
    tweede = pg.locator('.teach3d-studie-startvraag').nth(1)
    tweede.get_by_role('button', name='Gefasseerd', exact=True).click()
    check(tweede.get_by_role('button', name='Gefasseerd', exact=True).get_attribute('data-kies') == '1'
          and tweede.get_by_role('button', name='Ja', exact=True).get_attribute('data-kies') == '0'
          and tweede.get_by_role('button', name='Ja', exact=True).get_attribute('aria-pressed') == 'false',
          'O: Gefasseerd is gekozen en Ja is uitgegrijsd')
    pg.get_by_role('button', name='Start studeren', exact=True).click()
    geluidknop = pg.get_by_role('button', name='Antwoordgeluid uitzetten', exact=True)
    check(geluidknop.get_attribute('aria-pressed') == 'true', 'O: antwoordgeluid staat aan')
    geluidknop.click()
    check(pg.get_by_role('button', name='Antwoordgeluid aanzetten', exact=True).get_attribute('aria-pressed') == 'false',
          'O: antwoordgeluid is uit te zetten')
    pg.get_by_role('button', name='Antwoordgeluid aanzetten', exact=True).click()
    eenkeerknop = pg.get_by_role('button', name='Antwoord in 1x aanzetten', exact=True)
    check(eenkeerknop.get_attribute('aria-pressed') == 'false', 'O: Gefasseerd-stijl staat aan')
    check(pg.get_by_role('button', name='Toon antwoord', exact=True).count() == 1,
          'O: Gefasseerd toont eerst Toon antwoord')
    stijl = pg.locator('.teach3d-studie-toon-tekst').evaluate(
        "e => { const s = getComputedStyle(e); return s.color + '|' + s.fontStyle + '|' + s.fontFamily + '|' + s.animationDuration }")
    check(stijl.startswith('rgb(255, 224, 102)|italic|') and 'system-ui' in stijl,
          'O: Toon antwoord is geel en schuin, anders dan het echte antwoord')
    check(stijl.endswith('|4s'), 'O: Toon antwoord fadet in 4 seconden')
    knopstijl = pg.get_by_role('button', name='Toon antwoord', exact=True).evaluate(
        "e => getComputedStyle(e).animationName + '|' + getComputedStyle(e).opacity")
    check(knopstijl == 'none|1', 'O: de knop zelf fadet niet')
    eenkeerknop.click()
    check(pg.get_by_role('button', name='Gefasseerd aanzetten', exact=True).get_attribute('aria-pressed') == 'true'
          and pg.get_by_role('button', name='Toon antwoord', exact=True).count() == 0
          and pg.get_by_role('button', name='A', exact=True).count() == 1,
          'O: icoon zet antwoord in 1x aan en toont het meteen')
    pg.get_by_role('button', name='Gefasseerd aanzetten', exact=True).click()
    check(pg.get_by_role('button', name='Antwoord in 1x aanzetten', exact=True).get_attribute('aria-pressed') == 'false'
          and pg.get_by_role('button', name='Toon antwoord', exact=True).count() == 1,
          'O: icoon zet Gefasseerd weer aan')
    pg.clock.fast_forward(5000)
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 1', 'O: studie wacht op de gebruiker')
    pg.get_by_role('button', name='Toon antwoord', exact=True).click()
    check(pg.locator('.teach3d-studie-keuzes button').count() == 2, 'O: antwoord maakt ruimte voor kennisbeoordeling')
    pg.get_by_role('button', name='Had ik niet geweten', exact=True).click()
    vorige = pg.get_by_role('button', name='Vorige vraag', exact=True)
    volgende = pg.get_by_role('button', name='Volgende vraag', exact=True)
    check(vorige.is_enabled() and not volgende.is_enabled(), 'O: na de eerste vraag kan je alleen terug')
    vorige.click()
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 1'
          and pg.locator('.teach3d-studie-keuzes').count() == 0
          and '1 had ik niet geweten' in pg.locator('.teach3d-studie-score').inner_text(),
          'O: terug naar een beantwoorde vraag telt niet opnieuw')
    volgende.click()
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 2'
          and not volgende.is_enabled(), 'O: vooruit is er pas nadat je terug bent')
    # Gefasseerd staat nog aan: ook bij vraag 2 eerst Toon antwoord, net als bij vraag 1.
    pg.get_by_role('button', name='Toon antwoord', exact=True).click()
    pg.get_by_role('button', name='Had ik geweten', exact=True).click()
    check(vorige.is_enabled() and not volgende.is_enabled(), 'O: na afronden blijft terug mogelijk')
    pg.get_by_role('button', name='Sluiten', exact=True).click()
    pg.reload()
    pg.locator('.teach3d-stats>summary').click()
    pg.locator('.teach3d-stats-tabel th.teach3d-stats-kennis').nth(1).get_by_role('button', name='Had ik niet geweten').click()
    check(pg.locator('.teach3d-stats-sorteer').input_value() == 'onbekend'
          and pg.locator('.teach3d-stats-richting').input_value() == 'desc', 'O: klik op kolomkop kiest onbekend aflopend')
    row = pg.locator('.teach3d-stats-tabel tbody tr').first
    check('Snel 1' in row.inner_text() and row.locator('.teach3d-stats-kennis').all_text_contents() == ['0', '1'],
          'O: kennis blijft bewaard en onbekend sorteert bovenaan')
    pg.locator('.teach3d-stats-tabel th.teach3d-stats-kennis').nth(1).get_by_role('button', name='Had ik niet geweten').click()
    check(pg.locator('.teach3d-stats-richting').input_value() == 'asc', 'O: nog een klik wisselt naar oplopend')
    # Terug naar aflopend, zodat Snel 1 (1x niet geweten) bovenaan staat en oefenen daarmee begint.
    pg.locator('.teach3d-stats-tabel th.teach3d-stats-kennis').nth(1).get_by_role('button', name='Had ik niet geweten').click()
    check(pg.locator('.teach3d-stats-richting').input_value() == 'desc', 'O: een derde klik zet weer aflopend')
    pg.get_by_role('switch', name='Zoals lijst nu staat', exact=True).check()
    pg.select_option('.teach3d-herhaal select', 'geen')
    check(pg.locator('.teach3d-oefen-start .teach3d-actie-icoon').inner_text() == '🎯',
          'O: Start oefenen heeft een doel-icoon')
    check(pg.locator('.teach3d-studie-start').evaluate(
          "e => { const s = getComputedStyle(e); return s.borderTopStyle + '|' + s.color }"
          ) == 'solid|rgb(168, 233, 184)',
          'O: Studie modus is een ondergeschikte groene chip')
    pg.get_by_role('button', name='Start oefenen', exact=True).click()
    check(pg.locator('.teach3d-vraag').inner_text() == 'Snel 1', 'O: oefenen volgt de kennis-sortering')
    pg.get_by_role('button', name='A', exact=True).click()
    pg.get_by_role('button', name='Sluiten', exact=True).click()
    check(pg.locator('.teach3d-stats-tabel tbody tr').first.locator('.teach3d-stats-kennis').all_text_contents() == ['0', '1'],
          'O: een oefenantwoord wist kennisbeoordelingen niet')
    pg.get_by_role('button', name='Studie modus', exact=True).click()
    pg.locator('.teach3d-studie-startvraag').first.get_by_role('button', name='Ja', exact=True).click()
    pg.locator('.teach3d-studie-startvraag').nth(1).get_by_role('button', name='Gefasseerd', exact=True).click()
    pg.get_by_role('button', name='Start studeren', exact=True).click()
    pg.get_by_role('button', name='Toon antwoord', exact=True).click()
    pg.get_by_role('button', name='Kennisbeoordeling uitzetten', exact=True).click()
    check(pg.locator('.teach3d-vraag').inner_text() != 'Snel 1'
          and pg.locator('.teach3d-studie-keuzes').count() == 0, 'O: uitzetten stopt de kennisvragen')
    pg.get_by_role('button', name='Kennisbeoordeling aanzetten', exact=True).click()
    check(pg.locator('.teach3d-studie-keuzes').count() > 0
          or pg.get_by_role('button', name='Toon antwoord', exact=True).count() > 0,
          'O: aanzetten zet kennisbeoordeling weer aan')
    pg.get_by_role('button', name='Kennisbeoordeling uitzetten', exact=True).click()
    pg.get_by_role('button', name='Sluiten', exact=True).click()
    pg.reload()
    pg.get_by_role('button', name='Studie modus', exact=True).click()
    check(pg.locator('.teach3d-studie-startvraag').first.get_by_role('button', name='Nee', exact=True).get_attribute('data-kies') == '1',
          'O: uitgezet blijft uitgezet na herladen')
    pg.locator('.teach3d-studie-startvraag').nth(1).get_by_role('button', name='Gefasseerd', exact=True).click()
    pg.get_by_role('button', name='Start studeren', exact=True).click()
    pg.get_by_role('button', name='Sluiten', exact=True).click()
    pg.locator('.teach3d-tab[aria-selected=true]').press('F2')
    pg.get_by_label('Naam van de lijst', exact=True).fill('Mijn studie')
    pg.get_by_role('button', name='Naam opslaan', exact=True).click()
    pg.reload()
    check(pg.locator('.teach3d-tab[aria-selected=true]').inner_text() == 'Mijn studie', 'P: F2-naam blijft bewaard')
    # Antwoord in 1x tonen slaat de kennisvraag over, ook als beoordelen aan staat.
    pg.get_by_role('button', name='Studie modus', exact=True).click()
    pg.locator('.teach3d-studie-startvraag').first.get_by_role('button', name='Ja', exact=True).click()
    pg.locator('.teach3d-studie-startvraag').nth(1).get_by_role('button', name='Ja', exact=True).click()
    pg.get_by_role('button', name='Start studeren', exact=True).click()
    pg.clock.fast_forward(5000)
    # De volgorde volgt de lijst (na herladen weer de standaardsortering), dus lees welke vraag er staat.
    eerste = pg.locator('.teach3d-vraag').inner_text()
    letter = {'Snel 1': 'A', 'Snel 2': 'B', 'Snel 3': 'C'}[eerste]
    check(pg.get_by_role('button', name='Toon antwoord', exact=True).count() == 0
          and pg.get_by_role('button', name=letter, exact=True).count() == 1,
          'P: antwoord in 1x toont het antwoord meteen')
    pg.get_by_role('button', name=letter, exact=True).click()
    check(pg.locator('.teach3d-vraag').inner_text() != eerste
          and pg.locator('.teach3d-studie-keuzes').count() == 0,
          'P: bij 1x volgt geen kennisvraag')
    pg.get_by_role('button', name='Sluiten', exact=True).click()
    ctx.close()
klaar()
