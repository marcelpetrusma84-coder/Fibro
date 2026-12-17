# proef450 (16 dec 2026, Marcel): een eigen level van Sprongbot samen spelen via de chat, en alleen spelen via spel.html
# (zoals vanaf Home en het profiel van een vriend).
#  A. samen: Marcel (de uitnodiger) ziet 🛠️ op het startbord, Tijn niet
#  B. Marcel bouwt een level (een rij munten erbij) en drukt op ▶ Samen dit level spelen
#  C. allebei spelen ze Marcels level: Tijn krijgt precies hetzelfde level (met de munten) en de naam
#  D. allebei bij de deur = 🎉 Gehaald! bij allebei
#  E. ↻ Opnieuw spelen = weer hetzelfde eigen level; ✕ Terug in de bouwer = weer de gewone levels
#  F. alleen spelen via spel.html (vanaf Home of een vriendprofiel): 🛠️ staat op het startscherm en werkt
#  G. vanaf Home met een account: 👤 Tegen een vriend staat op het startscherm van Sprongbot (de uitnodiger kiest daarna
#     in de chat een eigen level, zie A tot en met E)
#  H. geen paginafouten
# Op de oude versie mislukt alles (een eigen level kon niet samen, en er was geen 🛠️).
# python3 -I proef450.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

STAND = "document.querySelector('.spb').spbStand()"
BORD_OPEN = "() => !document.querySelector('.spb-bord').hidden"
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        m = lege_spelpagina(ctx, 'Marcel'); t = lege_spelpagina(ctx, 'Tijn')
        start_spel(m, 'sprongbot-ui.js?v=1', {'kanaal': [1, 'spb450'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(t, 'sprongbot-ui.js?v=1', {'kanaal': [2, 'spb450'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        # ── A ──
        check(wacht(m, "() => !document.querySelector('.spb-start').disabled && !document.querySelector('.spb-maak').hidden", 20000), 'A Marcel ziet 🛠️')
        check(wacht(t, "() => document.querySelector('.spb-maak').hidden", 5000), 'A Tijn niet (de uitnodiger kiest)')
        # ── B ──
        m.click('.spb-maak')
        check(wacht(m, "() => document.querySelector('.lvm') && document.querySelector('.lved-speel').textContent.includes('Samen')", 4000), 'B de bouwer, met ▶ Samen dit level spelen')
        m.evaluate("() => { const ed = document.querySelector('.spb').spbMaker.editor, k = ed.kaart(); k[4] = k[4].slice(0, 5) + 'ooooo' + k[4].slice(10); ed.zet(k) }")
        m.click('.lved-tab[aria-label="Level"]'); m.fill('.lvm-naam', 'Marcels baan')
        kaart = m.evaluate("() => document.querySelector('.spb').spbMaker.editor.kaart()")
        m.wait_for_timeout(400)
        m.click('.lved-speel')
        # ── C ──
        check(wacht(m, "() => document.querySelector('.spb-bord').hidden && " + STAND + ".fase === 'speel' && " + STAND + ".eigen", 8000), 'C Marcel speelt zijn level')
        check(wacht(t, "() => document.querySelector('.spb-bord').hidden && " + STAND + ".fase === 'speel' && " + STAND + ".eigen", 8000), 'C Tijn speelt mee')
        check(t.evaluate("() => " + STAND + ".eigen.kaart") == kaart and t.evaluate("() => " + STAND + ".w.munten.length") == 5, 'C precies hetzelfde level, met de 5 munten')
        check(wacht(t, "() => document.querySelector('.spb-level').textContent.includes('Marcels baan')", 3000), 'C Tijn ziet de naam')
        # ── D ──
        for q in (m, t): q.evaluate("() => { const s = " + STAND + ", d = s.w.lv.deur; s.samen.ikAf = 0; s.w.speler.x = d.x; s.w.speler.y = d.y; s.w.speler.vy = 0 }")
        for q, wie in ((m, 'Marcel'), (t, 'Tijn')):
            check(wacht(q, "() => " + STAND + ".fase === 'over' && " + STAND + ".gewonnen && !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-bord h2').textContent.includes('Gehaald')", 10000), 'D %s: 🎉 Gehaald!' % wie)
        # ── E ──
        m.click('.spb-start')
        check(wacht(t, "() => " + STAND + ".fase === 'speel' && " + STAND + ".eigen && !" + STAND + ".gewonnen", 8000), 'E ↻ Opnieuw = weer het eigen level (ook bij Tijn)')
        m.evaluate("() => { const s = " + STAND + "; s.levens = 1; s.w.speler.y = 99 }")
        wacht(m, "() => " + STAND + ".fase === 'over'", 6000); wacht(m, BORD_OPEN, 4000)
        m.click('.spb-maak'); wacht(m, "() => document.querySelector('.lvm')", 3000); m.click('.lvm-dicht')
        wacht(m, "() => !document.querySelector('.lvm') && !document.querySelector('.spb-start').disabled", 4000)
        m.click('.spb-start')
        check(wacht(t, "() => " + STAND + ".fase === 'speel' && !" + STAND + ".eigen && " + STAND + ".levelNr === 0", 8000), 'E ✕ Terug = weer de gewone levels')
        ctx.close()
        # ── F ── spel.html (zoals vanaf Home en een vriendprofiel)
        ctx2 = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx2, 'spel.html')
        q.goto(BASIS + 'spel.html?spel=sprongbot&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => document.querySelector('.spb-maak') && !document.querySelector('.spb-maak').hidden", 10000), 'F 🛠️ op het startscherm van spel.html')
        q.click('.spb-maak')
        check(wacht(q, "() => document.querySelector('.lvm') && document.querySelector('.lved').dataset.status === 'goed'", 6000), 'F de bouwer werkt')
        q.click('.lved-speel')
        check(wacht(q, "() => " + STAND + ".eigen && " + STAND + ".fase === 'speel'", 4000), 'F je eigen level alleen spelen')
        ctx2.close()
        # ── G ── met een account (zoals vanaf Home): ook Tegen een vriend
        ctx3 = context(b, 390, 844, has_touch=True)
        S = sessie('aaaaaaaa-0000-4000-8000-000000000450')
        nep_supabase(ctx3, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
        inloggen(ctx3, S)
        q = nieuwe_pagina(ctx3, 'home')
        q.goto(BASIS + 'spel.html?spel=sprongbot&titel=1')
        check(wacht(q, "() => document.getElementById('startKnop') && document.getElementById('vriendKnop')", 15000), 'G 👤 Tegen een vriend op het startscherm')
        check('vriend' in (q.text_content('#vriendKnop') or '').lower(), 'G de knop heet Tegen een vriend')
        ctx3.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
