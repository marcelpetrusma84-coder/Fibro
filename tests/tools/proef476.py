# 3Dteach Plus: tekstweergave werkt tijdens oefenen; Home-widgets klappen via de titelbalk in.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844)
    inloggen(ctx, None, extra={'fibro_teach3d_goedDuur': '0'})
    pg = nieuwe_pagina(ctx, '3Dteach Plus')
    pg.goto(BASIS + 'tests/fixtures/teach3d-preview.html?versie=plus')
    check(wacht(pg, "() => !!document.querySelector('.teach3d-groep-c input[type=range]')", 5000),
          'Plus toont tekstweergave met schuiven op mobiel')
    check(pg.locator('.teach3d-groep-c input[type=range]').count() == 7,
          'grootte, schaduw en 3D-diepte hebben elk een eigen instelling')
    pg.eval_on_selector('.teach3d-groep-c', "e => e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))")
    check(pg.locator('.teach3d-tekstweergave-toggle').get_attribute('aria-expanded') == 'false'
          and pg.locator('.teach3d-tekstweergave-inhoud').is_hidden(),
          'dubbelklik op de hele sectie klapt tekstweergave dicht')
    pg.get_by_role('button', name='Tekst weergave', exact=True).click()
    check(pg.locator('.teach3d-tekstweergave-inhoud').is_visible(),
          'de kop klapt tekstweergave ook weer open')
    pg.locator('.teach3d-groep-c input[type=range]').nth(0).evaluate("e => {e.value='48'; e.dispatchEvent(new Event('input',{bubbles:true}))}")
    pg.locator('.teach3d-groep-c input[type=range]').nth(5).evaluate("e => {e.value='75'; e.dispatchEvent(new Event('input',{bubbles:true}))}")
    pg.get_by_role('button', name='Start oefenen', exact=True).click()
    check(pg.locator('.teach3d-scherm').evaluate("e => e.style.getPropertyValue('--teach3d-studie-knopgrootte')") == '48px'
          and pg.locator('.teach3d-scherm').evaluate("e => e.style.getPropertyValue('--teach3d-vraag-schaduw')") != 'none',
          'tekstgrootte en 3D-effect gelden ook in het oefenscherm')
    pg.reload()
    check(wacht(pg, "() => !!document.querySelector('.teach3d-groep-c input[type=range]')", 5000)
          and pg.locator('.teach3d-groep-c input[type=range]').nth(0).input_value() == '48',
          'de gekozen tekstgrootte blijft bewaard')

    pg.goto(BASIS + 'tests/fixtures/teach3d-home-preview.html')
    check(wacht(pg, "() => document.querySelectorAll('.teach3d-kop-uitklap').length === 2", 5000),
          'beide Home-widgets hebben een aanklikbare titelbalk')
    for id, titel in [('teach3d', '3Dteach'), ('teach3dplus', '3Dteach plus')]:
        widget = pg.locator('.widget-blok[data-id=%s]' % id)
        kop = widget.locator('.widget-header')
        check('teach3d-dicht' in (widget.get_attribute('class') or '')
              and widget.locator('.widget-inhoud').is_hidden()
              and kop.get_attribute('aria-expanded') == 'false'
              and widget.evaluate("e => e.style.gridRow") == 'span 1'
              and widget.locator('.widget-titel').inner_text() == titel,
              '%s begint ingeklapt met alleen de titel en een compacte rij' % titel)
        kop.click()
        check(widget.locator('.widget-inhoud').is_visible() and kop.get_attribute('aria-expanded') == 'true',
              '%s gaat pas open na een expliciete klik' % titel)
        if id == 'teach3dplus':
            check(widget.locator('.teach3d-logo').count() == 1, 'Plus toont het logo na uitklappen')
        kop.click()
        check(widget.locator('.widget-inhoud').is_hidden(), '%s klapt via de titel weer in' % titel)
        kop.press('Enter')
        check(widget.locator('.widget-inhoud').is_visible(), 'Enter opent %s' % titel)
    pg.evaluate("() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }))")
    check(pg.locator('.widget-blok:not(.teach3d-dicht)').count() == 2,
          'een eerste pageshow klapt widgets die je net zelf opende niet alsnog in')
    pg.evaluate("() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))")
    check(pg.locator('.widget-blok.teach3d-dicht').count() == 2,
          'terugkeer naar Home vanuit de browsercache klapt beide widgets weer in')
    for kop in pg.locator('.teach3d-kop-uitklap').all(): kop.press(' ')
    check(pg.locator('.widget-blok:not(.teach3d-dicht)').count() == 2, 'Spatie klapt beide widgets expliciet uit')
    pg.goto(BASIS + 'manifest.json')
    pg.go_back()
    check(wacht(pg, "() => document.querySelectorAll('.widget-blok.teach3d-dicht').length === 2", 5000),
          'na weggaan naar een andere pagina en terugkomen beginnen beide widgets weer ingeklapt')
    for kop in pg.locator('.teach3d-kop-uitklap').all(): kop.click()
    pg.reload()
    check(wacht(pg, "() => document.querySelectorAll('.widget-blok.teach3d-dicht').length === 2", 5000),
          'ook na herladen beginnen beide widgets ingeklapt, zonder de open stand te bewaren')
    ctx.close()
klaar()
