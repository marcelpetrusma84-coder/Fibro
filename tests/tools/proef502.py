# proef502 (25 dec 2026, Marcel): HexGL 🏁 medailles en de dagelijkse uitdaging.
#  A. op het startscherm de uitdaging van vandaag (📅) en de knop 🏅 Uitdaging en medailles; dat scherm: de opdracht,
#     nog geen medailles, ▶ Doe de uitdaging
#  B. de uitdaging "sprint in de klasse Snel sneller dan 1:00,00" (7 jan 2027): ▶ start een sprint in Snel, ook als
#     je eigen instelling Normaal is; te langzaam = niet gehaald; snel genoeg = gehaald, met 🔥 1 dag op rij
#  C. medailles in de tijdrit: zilver, daarna goud ("Nieuwe medaille"), en "Voor goud: onder …"; bewaard
#  D. de reeks: de dag erna weer gehaald = 🔥 2 dagen op rij; een dag overslaan = weer 1
#  E. tegen de computer: winnen op normaal = zilveren medaille; de uitdaging "win tegen 5 op normaal" (27 dec 2026)
#  F. power-ups gebruiken telt (30 dec 2026: 5 power-ups en bij de eerste drie)
#  G. Engels
# Op de oude versie (zonder medailles) mislukt alles.
# python3 -I proef502.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
def datum(q, d):
    q.evaluate("d => { window.__hexglDatum = d }", d)
def race(q):
    return wacht(q, "() => window.__hexgl.toestand() === 'race'", 8000)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'solo')
        datum(q, '2027-01-07')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        # ── A ──
        check(wacht(q, "() => window.__hexgl", 10000) and 'dag' in keuzes(q) and '📅 Rij een sprint in de klasse Snel sneller dan 1:00,00' in laag(q), 'A startscherm: %s' % laag(q).replace('\n', ' / '))
        knop(q, 'dag')
        t = laag(q)
        check('Uitdaging en medailles' in t and 'Vandaag: Rij een sprint' in t and 'Sprint: Rustig —' in t and 'Tegen de computer: —' in t and keuzes(q) == ['doen', 'terug'], 'A het scherm: %s' % t.replace('\n', ' / '))
        check(wacht(q, "() => window.__hexgl.klaar()", 90000), 'A de baan is geladen')
        # ── B ──
        knop(q, 'doen'); hexgp_door(q)
        check(race(q) and q.evaluate("() => [window.__hexgl.rondes(), window.__hexgl.hexGL().difficulty, window.__hexgl.instellingen().klasse]") == [1, 1, 0], 'B ▶ een sprint in Snel (je instelling blijft Rustig)')
        q.evaluate("() => window.__hexgl.einde(65000, true, 1)")
        check('gehaald' not in laag(q) and q.evaluate("() => window.__hexgl.dag().laatst") is None, 'B te langzaam: niet gehaald (%s)' % laag(q).replace('\n', ' / '))
        # ── C ── (65 s in Snel = brons)
        check('🥉 Nieuwe medaille: Brons!' in laag(q) and 'Voor zilver: onder 1:00,00' in laag(q), 'C brons, en wat je voor zilver nodig hebt')
        knop(q, 'menu'); knop(q, 'dag'); knop(q, 'doen'); hexgp_door(q); race(q)
        q.evaluate("() => window.__hexgl.einde(57000, true, 1)")
        t = laag(q)
        check('📅 Uitdaging van vandaag gehaald! 🔥 1 dag op rij' in t and '🥈 Nieuwe medaille: Zilver!' in t, 'B en C snel genoeg: gehaald, zilver (%s)' % t.replace('\n', ' / '))
        knop(q, 'nogeens'); race(q)   # nog een keer: dezelfde sprint in Snel
        q.evaluate("() => window.__hexgl.einde(53000, true, 1)")
        t = laag(q)
        check('🥇 Nieuwe medaille: Goud!' in t and 'gehaald' not in t and 'Voor' not in t, 'C goud, en de uitdaging telt maar één keer per dag (%s)' % t.replace('\n', ' / '))
        q.evaluate("() => window.__hexgl.einde(58000, true, 1)")
        check('🥈 Zilver' in laag(q) and 'Nieuwe medaille' not in laag(q) and q.evaluate("() => window.__hexgl.medailles()['1-1']") == 'goud', 'C langzamer: goud blijft')
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_medailles'))['1-1']") == 'goud', 'C bewaard')
        knop(q, 'menu')
        check(keuzes(q)[2] == 'dag' and '✅' in laag(q), 'A/B op het startscherm: ✅ (%s)' % laag(q).replace('\n', ' / '))
        knop(q, 'dag')
        check('Gehaald!' in laag(q) and 'Snel 🥇 Goud' in laag(q) and keuzes(q) == ['terug'] and '🔥 1 dag op rij' in laag(q), 'C het medaillescherm: %s' % laag(q).replace('\n', ' / '))
        knop(q, 'terug')
        # ── D ── (8 jan: een uitdaging met een Grand Prix of de computer; we nemen zijn eigen soort)
        datum(q, '2027-01-08')
        u = q.evaluate("() => window.__hexgl.uitdaging()")
        # rechtstreeks: de regels zelf (hexgl.js) met een uitslag die past
        uit = {'tijd': {'modus': 'tijdrit', 'rondes': 1, 'klasse': u.get('klasse', 0), 'ms': 1000, 'gefinisht': True},
               'schild': {'modus': 'tijdrit', 'rondes': 3, 'ms': 1000, 'gefinisht': True, 'schild': 1},
               'winnen': {'modus': 'computer', 'rondes': 3, 'ms': 1000, 'gefinisht': True, 'plaats': 1, 'niveau': 'moeilijk', 'aantal': 5},
               'powerups': {'modus': 'computer', 'rondes': 3, 'ms': 1000, 'gefinisht': True, 'plaats': 1, 'powerups': 9}}[u['soort']]
        check(q.evaluate("([u, x]) => window.__hexgl.H.haaltUitdaging(u, x)", [u, uit]), 'D 8 jan: %s' % u['soort'])
        d2 = q.evaluate("() => { const H = window.__hexgl.H; return H.dagGehaald(window.__hexgl.dag(), '2027-01-08') }")
        d3 = q.evaluate("d => window.__hexgl.H.dagGehaald(d, '2027-01-10')", d2)
        check(d2['reeks'] == 2 and d3['reeks'] == 1 and d3['totaal'] == 3, 'D de reeks: %s dan %s' % (d2, d3))
        # ── E ──
        datum(q, '2026-12-27')
        knop(q, 'dag')
        check('Win tegen 5 computerschepen op normaal' in laag(q), 'E 27 dec: %s' % laag(q).replace('\n', ' / '))
        knop(q, 'doen'); hexgp_door(q)
        check(race(q) and q.evaluate("() => [window.__hexgl.computer().niveau, window.__hexgl.computer().aantal, window.__hexgl.race().schepen.length]") == ['normaal', 5, 6], 'E ▶ een race tegen 5 op normaal')
        q.evaluate("() => { const r = window.__hexgl.race(); for (const s of r.schepen) if (!s.ik) s.kapot = true }")
        q.evaluate("() => window.__hexgl.einde(200000, true, 3)")
        t = laag(q)
        check('Gewonnen' in t and '🥈 Nieuwe medaille: Zilver!' in t and '🔥 1 dag op rij' in t, 'E gewonnen: zilver en de uitdaging (%s)' % t.replace('\n', ' / '))
        # ── F ──
        datum(q, '2026-12-30')
        knop(q, 'menu'); knop(q, 'dag')
        check('Gebruik 5 power-ups' in laag(q), 'F 30 dec: power-ups')
        knop(q, 'doen'); hexgp_door(q); race(q)
        q.evaluate("() => { const r = window.__hexgl.race(); for (let i = 0; i < 4; i++) { r.geefItem('boost'); r.gebruik() } }")
        check(q.evaluate("() => window.__hexgl.race().gebruikt()") == 4, 'F 4 power-ups geteld')
        q.evaluate("() => { const r = window.__hexgl.race(); for (const s of r.schepen) if (!s.ik) s.kapot = true }")
        q.evaluate("() => window.__hexgl.einde(200000, true, 3)")
        check('gehaald' not in laag(q), 'F 4 is te weinig')
        knop(q, 'nogeens'); race(q)
        check(q.evaluate("() => window.__hexgl.race().gebruikt()") == 0, 'F een nieuwe race begint weer bij 0')
        q.evaluate("() => { const r = window.__hexgl.race(); for (let i = 0; i < 5; i++) { r.geefItem('schild'); r.gebruik() } for (const s of r.schepen) if (!s.ik) s.kapot = true }")
        q.evaluate("() => window.__hexgl.einde(200000, true, 3)")
        check('Uitdaging van vandaag gehaald' in laag(q), 'F 5 power-ups: gehaald (%s)' % laag(q).replace('\n', ' / '))
        q.close()
        # ── G ──
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en'); window.__hexglDatum = '2027-01-07' } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag button[data-keus=dag]')", 10000)
        check('Drive a sprint in class Pro faster than 1:00,00' in laag(q) and 'Challenge and medals' in q.locator('.hx-laag button[data-keus=dag]').text_content(), 'G Engels: %s' % laag(q).replace('\n', ' / '))
        knop(q, 'dag')
        check('Pro 🥇 Gold' in laag(q) and 'Against the computer: 🥈 Silver' in laag(q), 'G Engels: %s' % laag(q).replace('\n', ' / '))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
