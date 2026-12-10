# proef412 (9 dec 2026, Marcel): Geomon - evolueren. Marcels schildpad wordt op level 16 een Schildvuist (en op 32 een
# Schildridder). geomon.js v18, geomongevecht.js v12, geomonwidget.js v44.
#  A. een schildpad van level 15 op Home: zijn eigen plaatje; bij Lv 15 staat "Evolueert op level 16"
#  B. een gevecht winnen geeft level 16: in de uitslag "Er gebeurt iets..."; na Klaar het evolutiescherm: de schildpad
#     knippert en wordt een Schildvuist ("Schildpad is nu een Schildvuist!")
#  C. daarna woont er een Schildvuist (dezelfde geomon, zelfde id) op Home, Lv 16, "Evolueert op level 32"; zijn
#     aanvallen in een nieuw gevecht zijn die van de Schildvuist
#  D. geen paginafouten
# Op de oude versie mislukt A al (geen schildpad).
# python3 -I proef412.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

_bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef371.py')).read()
exec(_bron[_bron.index('UID = '):_bron.index('with sync_playwright()')].replace('000000000371', '000000000412'))
XP15 = 40 + 20 * 15          # xpNodig(15)
fouten = []

with sync_playwright() as p:
    b = browser(p)
    st0 = {'versie': 1, 'geomon': [{'id': 's1', 'soort': 'schildpad', 'level': 15, 'xp': XP15 - 1, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}],
           'actief': 's1', 'vrij': False, 'radar': True}
    pg = open_home(b, 'A', st0)
    pg.on('pageerror', lambda e: fouten.append(str(e)))

    # ── A ──
    check(pg.evaluate("() => document.querySelector('.gmw-lv')?.textContent") == 'Lv 15', 'A: Lv 15')
    check('Evolueert op level 16' in pg.evaluate("() => document.querySelector('.gmw-lv')?.title") and pg.evaluate("() => document.querySelector('.gmw-lv').dataset.evolueert") == '16', 'A: "Evolueert op level 16"')
    check(wacht(pg, "() => [...document.querySelectorAll('.gmw-veld img')].some(i => i.src.includes('schildpad') && i.naturalWidth > 0)", 4000), 'A: Marcels schildpad op Home')

    # ── B ── winnen en evolueren
    for poging in range(3):
        if pg.evaluate("() => !!document.querySelector('.gmo')"): pg.evaluate("() => document.querySelector('.gmo [data-knop=laat]')?.click()")
        # eerst 0,9 (het platteland), daarna 0,4 (een haan op jouw level, geen kist)
        pg.evaluate('() => { let i = 0; Math.random = () => (i++ === 0 ? 0.9 : 0.4) }')
        pg.click('.gmw-test')
        check(wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000), 'B: een wilde geomon')
        check('Haan' in pg.evaluate("() => document.querySelector('.gmo-titel').textContent"), 'B: een wilde haan')
        pg.evaluate('() => { Math.random = () => 0.5 }')      # in het gevecht: 0,5 (dan wint de schildpad met Kopstoot)
        pg.click('.gmo [data-knop=vecht]')
        wacht(pg, "() => document.querySelectorAll('.gmg-knop[data-aanval]').length === 3", 3000)
        namen = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-aanval]')].map(b => b.dataset.aanval)")
        check(namen == ['kopstoot', 'spetteren', 'intrekken'], 'B: de aanvallen van de schildpad (%s)' % namen)
        uit = vecht_tot_einde(pg, 'kopstoot', 40)
        if uit == 'gewonnen': break
        pg.click('.gmg-knop[data-knop=klaar]')
        pg.evaluate(ST)        # (verloren: opnieuw, met vol leven)
        pg.evaluate("s => localStorage.setItem('%s', JSON.stringify(s))" % SLEUTEL, st0); pg.reload()
        wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    check(uit == 'gewonnen', 'B: gewonnen (%s)' % uit)
    t = pg.evaluate(TEKST)
    check('is nu level 16' in t and 'Er gebeurt iets...' in t, 'B: level 16 en "Er gebeurt iets..." (%s)' % t.replace('\n', ' / '))
    g = pg.evaluate(ST)['geomon'][0]
    check(g['soort'] == 'schildvuist' and g['level'] == 16 and g['id'] == 's1', 'B: bewaard: dezelfde geomon is nu een Schildvuist (%s)' % g)
    pg.click('.gmg-knop[data-knop=klaar]')
    check(wacht(pg, "() => document.querySelector('.gmo[data-scherm=evolutie]')?.classList.contains('bezig')", 3000), 'B: het evolutiescherm')
    check(pg.evaluate("() => { const l = document.querySelector('.gme'); return [l.dataset.van, l.dataset.naar] }") == ['schildpad', 'schildvuist'], 'B: van schildpad naar Schildvuist')
    check(wacht(pg, "() => [...document.querySelectorAll('.gme-mon')].every(i => i.naturalWidth > 0)", 3000), 'B: beide plaatjes laden')
    check(pg.evaluate("() => document.querySelector('.gme [data-knop=ok]').hidden"), 'B: eerst kijken (nog geen knop)')
    check(wacht(pg, "() => document.querySelector('.gme')?.classList.contains('klaar')", 5000), 'B: klaar met veranderen')
    tekst = pg.evaluate("() => document.querySelector('.gme .gmo-tekst').textContent")
    check(tekst == 'Schildpad is nu een Schildvuist!', 'B: "%s"' % tekst)
    pg.click('.gme [data-knop=ok]')

    # ── C ── de Schildvuist op Home
    check(wacht(pg, "() => !document.querySelector('.gmo') && document.querySelector('.gmw-lv')?.textContent === 'Lv 16'", 3000), 'C: Lv 16')
    check('Evolueert op level 32' in pg.evaluate("() => document.querySelector('.gmw-lv')?.title"), 'C: "Evolueert op level 32"')
    check(wacht(pg, "() => [...document.querySelectorAll('.gmw-veld img')].some(i => i.src.includes('schildvuist') && i.naturalWidth > 0)", 4000), 'C: de Schildvuist op Home')
    # weer helemaal beter (na het gevecht had hij weinig leven), dan een nieuw gevecht
    pg.evaluate("k => { const s = JSON.parse(localStorage.getItem(k)); s.geomon[0].leven = 100; localStorage.setItem(k, JSON.stringify(s)) }", SLEUTEL)
    pg.reload(); wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    ontmoet(pg, 0.5); pg.click('.gmo [data-knop=vecht]')
    wacht(pg, "() => document.querySelectorAll('.gmg-knop[data-aanval]').length === 3", 3000)
    namen = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-aanval]')].map(b => b.textContent)")
    check(namen == ['Vuistslag', 'Golfslag', 'Boze blik'], 'C: de aanvallen van de Schildvuist (%s)' % namen)
    check(not fouten, 'D: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
