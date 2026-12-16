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
        .map(tr => [...tr.children].slice(0, 5).map(td => td.textContent.trim()))""")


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

    pg.click('.teach3d-actie')
    check(wacht(pg, "() => !!document.querySelector('.teach3d-scherm[open]')", 3000), 'A: het oefenscherm is open')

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
    pg.click('.teach3d-actie')
    pg.click('.teach3d-balk .teach3d-link')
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
    ctx.close()
klaar()
