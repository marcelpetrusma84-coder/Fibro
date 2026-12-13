# proef415 (10 dec 2026, Marcel): Geomon Arena 2 tegen 2 (geomonarena-ui.js v7, geomonarena.js v3, geomondubbel.js).
#  A. bij Vechten kies je 1 tegen 1 of 2 tegen 2; met maar één geomon kan 2 tegen 2 niet
#  B. 2 tegen 2 tegen de computer: kies twee geomon, de computer kiest er ook twee; twee tegen twee op het veld
#  C. tik op de rechter tegenstander (🎯), kies voor allebei een aanval: de ronde wordt gespeeld
#  D. doorvechten tot het einde: één uitslag, geen ervaring voor je geomon (13 dec 2026: in de Arena kun je niet levelen); in het Engels "2 vs 2"; geen paginafouten
# Op de oude versie mislukt A al (geen keuze 1 tegen 1 of 2 tegen 2).
# python3 -I proef415.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'aaaaaaaa-0000-4000-8000-000000000415'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
def mon(id, soort, level): return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}
EEN = {'versie': 1, 'geomon': [mon('kA', 'kikker', 5)], 'actief': 'kA', 'munten': 10, 'tas': {}}
DRIE = {'versie': 1, 'geomon': [mon('kA', 'beer', 12), mon('kB', 'haan', 12), mon('kC', 'kikker', 4)], 'actief': 'kA', 'munten': 10, 'tas': {}}
START = """async () => { await import('./taal.js').catch(() => {})
    const { maakSoloKanaal } = await import('./solo.js'); const { bot } = await import('./geomonarena.js?v=52')
    ;(await import('./geomonarena-ui.js?v=52')).start({ spelKanaal: maakSoloKanaal(bot, 'makkelijk'), benIkSpeler1: true, vriendNaam: '' }) }"""
ST = "() => JSON.parse(localStorage.getItem('fibro_geomon_%s'))" % A


def open_arena(b, st, taal='nl'):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: None)
    q = lege_spelpagina(ctx, 'arena')
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", ['fibro_geomon_' + A, st])
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [TOKEN, sessie(A)])
    q.evaluate(START)
    wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 6000)
    q.click('.gar [data-knop=vecht]')
    wacht(q, "() => !!document.querySelector('.gar [data-knop=twee]')", 4000)
    return q


KIEST = "() => !!document.querySelector('.gar .gmg-knop[data-aanval]:not(:disabled)') || !!document.querySelector('.gar [data-knop=opnieuw]')"

with sync_playwright() as p:
    b = browser(p)
    # ── A ──
    q = open_arena(b, EEN)
    check(q.evaluate("() => !!document.querySelector('.gar [data-knop=een]') && document.querySelector('.gar [data-knop=twee]').disabled"), 'A: 1 tegen 1 of 2 tegen 2; met één geomon kan 2 tegen 2 niet')
    q.close()

    # ── B ──
    q = open_arena(b, DRIE)
    q.click('.gar [data-knop=twee]')
    check(wacht(q, "() => document.querySelectorAll('.gar-mon').length === 3 && document.querySelector('.gar [data-knop=klaar2]').disabled", 4000), 'B: kies twee geomon (Vechten! kan nog niet)')
    q.click('.gar-mon[data-mon=kA]'); q.click('.gar-mon[data-mon=kB]')
    check(wacht(q, "() => !document.querySelector('.gar [data-knop=klaar2]').disabled", 2000), 'B: twee gekozen')
    q.click('.gar [data-knop=klaar2]')
    check(wacht(q, "() => document.querySelectorAll('.gar .gmd-tegen').length === 2 && document.querySelectorAll('.gar .gmd-mijn').length === 2", 6000), 'B: twee tegen twee op het veld')

    # ── C ──
    wacht(q, KIEST, 6000)
    q.click('.gar .gmd-tegen[data-i="1"]')
    check(wacht(q, "() => document.querySelector('.gar .gmd-tegen[data-i=\"1\"]').classList.contains('doelwit')", 2000), 'C: de rechter is je doel')
    for _ in range(2):
        wacht(q, KIEST, 4000); q.click('.gar .gmg-knop[data-aanval]'); q.wait_for_timeout(150)
    check(wacht(q, "() => (document.querySelector('.gar .gmg-tekst')?.textContent || '').includes('Ronde 2') || !!document.querySelector('.gar [data-knop=opnieuw]')", 15000), 'C: de ronde is gespeeld')

    # ── D ──
    for _ in range(40):
        if q.evaluate("() => !!document.querySelector('.gar [data-knop=opnieuw]')"): break
        if not wacht(q, KIEST, 15000): break
        b2 = q.query_selector('.gar .gmg-knop[data-aanval]:not(:disabled)')
        if b2: b2.click()
        q.wait_for_timeout(150)
    t = q.evaluate("() => document.querySelector('.gar .gmg-tekst')?.textContent || ''")
    check('wint!' in t and 'ervaring' not in t, 'D: een uitslag, zonder ervaring (%s)' % t.replace('\n', ' | '))
    st = q.evaluate(ST)
    xp = {g['id']: g.get('xp', 0) + g['level'] * 1000 for g in st['geomon']}
    check(xp['kA'] == 12000 and xp['kB'] == 12000 and xp['kC'] == 4000, 'D: niemand kreeg ervaring (%s)' % xp)
    q.close()
    q = nieuwe_pagina(context(b), 'en'); q.goto(BASIS + 'manifest.json')
    en = q.evaluate("async () => { window.FIBRO_EN = null; await import('./taal-en.js?v=' + Date.now()); return [window.FIBRO_EN['2 tegen 2'], window.FIBRO_EN['1 tegen 1 of 2 tegen 2?']] }")
    check(en == ['2 vs 2', '1 vs 1 or 2 vs 2?'], 'D: in het Engels (%s)' % en)
    b.close()

klaar()
