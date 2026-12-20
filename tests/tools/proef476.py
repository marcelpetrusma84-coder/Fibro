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
    basis = pg.locator('.widget-blok[data-id=teach3d]')
    plus = pg.locator('.widget-blok[data-id=teach3dplus]')
    plus.locator('.widget-header').click()
    check(plus.get_attribute('class').find('teach3d-dicht') >= 0
          and plus.locator('.widget-titel').inner_text() == '3Dteach plus',
          'Plus klapt in en toont de titel als tekst')
    plus.locator('.widget-header').press('Enter')
    check('teach3d-dicht' not in (plus.get_attribute('class') or '')
          and plus.locator('.teach3d-logo').count() == 1,
          'Enter opent Plus en toont het logo opnieuw')
    basis.locator('.widget-header').click()
    check('teach3d-dicht' in (basis.get_attribute('class') or ''),
          'ook de basiswidget klapt via de titelbalk in')
    ctx.close()
klaar()
