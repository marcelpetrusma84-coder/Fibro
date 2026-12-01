# proef368 (1 dec 2026, Marcel): de Gilded Age-tafel is te kiezen bij alle kaartspellen (🎴 > Tafel).
#  A. Pesten: in 🎴 staan Groen casino, Houten tafel en Gilded Age
#  B. Gilded Age kiezen: het groene vilt met de versiering (gouden lijsten, de driehoek boven) en de gouden knoppen
#  C. bewaard: Toepen opent daarna ook met de Gilded Age-tafel
#  D. terug naar hout: geen versiering en geen gouden knoppen meer (die horen bij Gilded Age)
#  E. Gilded Age Poker houdt zijn eigen keuze (de gewone kaartspellen veranderen die niet); geen paginafouten
# Foto: /tmp/proef368-pesten.png. Op de oude versie mislukt A.
# python3 -I proef368.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
def peil(pg, js, ms=12000):
    for _ in range(ms // 150):
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(150)
    return False
def open_spel(ctx, spel):
    pg = nieuwe_pagina(ctx, spel)
    pg.goto(BASIS + 'manifest.json')
    pg.evaluate("s => { localStorage.setItem('fibro_taal', 'nl'); localStorage.setItem('fibro_solo_niveau_' + s, 'makkelijk') }", spel)
    pg.goto(BASIS + 'spel.html?spel=%s&titel=1' % spel)
    peil(pg, "() => !!document.querySelector('.niveau-btn[data-niveau=makkelijk]')")
    pg.click('.niveau-btn[data-niveau=makkelijk]')
    if spel == 'pokertexasholdem':
        peil(pg, "() => !!document.querySelector('.kt-keuze button[aria-label=\"1\"]')"); pg.click('.kt-keuze button[aria-label="1"]')
    if peil(pg, "() => !!document.querySelector('.cas-zonder')", 3000): pg.click('.cas-zonder')
    peil(pg, "() => !!document.querySelector('.kt-tafel .kt-hand .kt-kaart')", 15000)
    return pg
STAND = """() => { const t = document.querySelector('.kt-tafel'), d = t.querySelector(':scope > .pk-decor'), k = t.querySelector('.kt-knoppen .kt-knop, .kt-knop')
    return { gilded: t.classList.contains('pk-gilded'), hout: t.classList.contains('kt-hout'), stijl: t.classList.contains('pk-stijl'),
      versiering: !!d && getComputedStyle(d).display !== 'none', knop: k ? getComputedStyle(k).borderTopColor : '' } }"""
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b)
        pg = open_spel(ctx, 'pesten')
        pg.click('.kt-stijlknop')
        peil(pg, "() => document.querySelectorAll('.kt-ondergrondkeuze').length >= 3", 4000)
        tafels = pg.evaluate("() => [...document.querySelectorAll('.kt-ondergrondkeuze')].map(b => b.dataset.ondergrond + ':' + b.innerText.trim())")
        check(tafels == ['casino:Groen casino', 'hout:Houten tafel', 'gilded:Gilded Age'], 'A drie tafels, ook Gilded Age (%s)' % tafels)
        pg.click('.kt-ondergrondkeuze[data-ondergrond=gilded]'); pg.wait_for_timeout(400)
        st = pg.evaluate(STAND)
        check(st['gilded'] and st['stijl'] and st['versiering'], 'B Pesten op de Gilded Age-tafel, met versiering (%s)' % st)
        check(st['knop'] in ('rgb(201, 162, 74)', 'rgb(240, 205, 110)'), 'B gouden knoppen (%s)' % st['knop'])
        pg.screenshot(path='/tmp/proef368-pesten.png')
        pg.close()
        q = open_spel(ctx, 'toepen')
        st = q.evaluate(STAND)
        check(st['gilded'] and st['versiering'], 'C Toepen opent ook met Gilded Age (bewaard) (%s)' % st)
        q.click('.kt-stijlknop'); peil(q, "() => !!document.querySelector('.kt-ondergrondkeuze[data-ondergrond=hout]')", 4000)
        q.click('.kt-ondergrondkeuze[data-ondergrond=hout]'); q.wait_for_timeout(400)
        st = q.evaluate(STAND)
        check(st['hout'] and not st['gilded'] and not st['stijl'] and not st['versiering'], 'D terug naar hout: geen versiering en geen gouden knoppen (%s)' % st)
        q.close()
        r = open_spel(ctx, 'pokertexasholdem')
        st = r.evaluate(STAND)
        check(st['gilded'] and st['stijl'], 'E Poker houdt zijn eigen Gilded Age-tafel (%s)' % st)
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
