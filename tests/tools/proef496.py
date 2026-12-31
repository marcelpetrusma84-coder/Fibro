# proef496 (25 dec 2026, Marcel): OpenDuelyst online met een vriend (stap 3). Twee telefoons op één spelkanaal
# (een BroadcastChannel, zoals in de chat).
#  A. allebei "Kies je deck" (zonder computer en zonder "samen"); wie eerst kiest, wacht op de ander
#  B. speler 1 maakt het spel: dezelfde decks en hetzelfde veld bij allebei; speler 2 ziet het veld gespiegeld
#  C. omruilen om de beurt: eerst speler 1 (speler 2 wacht), dan speler 2
#  D. speler 1 zet een minion neer en loopt: bij speler 2 komt hij ook (met animatie), op dezelfde plek
#  E. Einde beurt: speler 2 is aan zet ("Jouw beurt"), speler 1 kan niets; de beurtklok loopt (⏱)
#  F. een gemist bericht: speler 2 vraagt de stand op en loopt weer gelijk
#  G. de beurtklok: na 90 seconden eindigt je beurt vanzelf
#  H. opgeven: de ander wint; ↻ Nieuw spel: allebei weer "Kies je deck"
#  I. de Store: "online met een vriend" in de uitleg; studio-spellen: met.vriend en de chatbalk aan
# python3 -I proef496.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.du-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def rustig(q, ms=15000):
    return wacht(q, "() => window.__duelyst && !window.__duelyst.bezig()", ms)
def tik(q, x, y):
    p = q.evaluate("([x, y]) => window.__duelyst.scherm(x, y)", [x, y])
    q.mouse.click(p['x'], p['y'])
    q.wait_for_timeout(60); rustig(q)
STAND = "() => { const t = window.__duelyst, s = t.spel(); return s && { fase: s.fase, aan: s.aan, beurt: s.beurt, legers: s.spelers.map(p => p.leger), eenheden: s.eenheden.map(e => [e.kaart, e.speler, e.x, e.y, t.S.leven(s, e)]).sort(), nr: t.online.nr(), winnaar: s.winnaar } }"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        q1 = lege_spelpagina(ctx, 'speler1')
        q2 = lege_spelpagina(ctx, 'speler2')
        start_spel(q1, 'duelyst-ui.js', {'kanaal': [1, 'du496'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(q2, 'duelyst-ui.js', {'kanaal': [2, 'du496'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        for q in (q1, q2): wacht(q, "() => !!window.__duelyst", 10000)
        # ── A ──
        for q, wie in ((q1, 1), (q2, 2)):
            keuzes = q.evaluate("() => [...document.querySelectorAll('.du-laag button[data-keus]')].map(b => b.dataset.keus)")
            check('Kies je deck' in laag(q) and 'leger-1' in keuzes and 'decks' in keuzes and 'verder' not in keuzes, 'A speler %d: Kies je deck (%s)' % (wie, keuzes))
        q2.locator('.du-laag button[data-keus=leger-6]').click()
        check('Wachten op Marcel' in laag(q2), 'A speler 2 kiest eerst en wacht (%s)' % laag(q2))
        check(wacht(q1, "() => document.querySelector('.du-laag').textContent.includes('Tijn heeft een deck gekozen')", 6000), 'A speler 1 ziet dat Tijn al een deck heeft')
        # ── B ──
        q1.locator('.du-laag button[data-keus=leger-1]').click()
        check(wacht(q1, "() => window.__duelyst.spel() && window.__duelyst.spel().fase === 'omruilen'", 8000), 'B speler 1 maakt het spel')
        check(wacht(q2, "() => window.__duelyst.spel() && window.__duelyst.spel().fase === 'omruilen'", 8000), 'B speler 2 krijgt het ook')
        s1, s2 = q1.evaluate(STAND), q2.evaluate(STAND)
        check(s1['legers'] == [1, 6] and s1 == s2, 'B dezelfde stand bij allebei: Lyonar tegen Vanar (%s)' % s1['legers'])
        h1 = q1.evaluate("() => window.__duelyst.spel().spelers.map(p => p.hand.length + p.deck.length)")
        check(h1 == [39, 39], 'B allebei een deck van 39 kaarten')
        # gespiegeld: bij speler 2 staat zijn eigen generaal (rechts in het spel) links op het scherm
        x1 = q1.evaluate("() => window.__duelyst.scherm(0, 2).x"); x2 = q2.evaluate("() => window.__duelyst.scherm(0, 2).x")
        check(x1 < 195 and x2 > 195, 'B speler 2 ziet het veld gespiegeld (zijn generaal links) (%d, %d)' % (x1, x2))
        # ── C ──
        check(wacht(q1, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 6000), 'C speler 1 ruilt eerst om')
        check('Wachten op Marcel' in laag(q2) and 'ruilt kaarten om' in laag(q2), 'C speler 2 wacht (%s)' % laag(q2))
        q1.locator('.du-laag button[data-keus=houden]').click()
        check(wacht(q2, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 8000), 'C daarna speler 2')
        check('Wachten op Tijn' in laag(q1), 'C en speler 1 wacht')
        q2.locator('.du-om .du-kaart').first.click()
        q2.locator('.du-laag button[data-keus=houden]').click()
        check(wacht(q1, "() => window.__duelyst.spel().fase === 'spel' && getComputedStyle(document.querySelector('.du-laag')).display === 'none'", 8000), 'C het spel begint bij speler 1')
        rustig(q1); rustig(q2)
        check(q1.evaluate(STAND) == q2.evaluate(STAND) and q1.evaluate(STAND)['aan'] == 0, 'C speler 1 is aan zet, de stand is gelijk')
        # ── D ── een minion neerzetten en lopen (eigen stand opzetten bij speler 1 en sturen)
        q1.evaluate("() => { window.__duelystSnel = true }"); q2.evaluate("() => { window.__duelystSnel = true }")
        q1.evaluate("() => { const s = window.__duelyst.spel(); s.spelers[0].hand[0] = 'neutral_saberspinetiger'; s.spelers[0].mana = 9 }")
        q1.locator('.du-kaart').first.click(); tik(q1, 1, 1)
        check(wacht(q2, "() => window.__duelyst.spel().eenheden.some(e => e.kaart === 'neutral_saberspinetiger' && e.x === 1 && e.y === 1)", 8000), 'D de Saberspine Tiger staat ook bij speler 2')
        tik(q1, 1, 1); tik(q1, 3, 1)
        check(wacht(q2, "() => window.__duelyst.spel().eenheden.some(e => e.kaart === 'neutral_saberspinetiger' && e.x === 3 && e.y === 1)", 8000), 'D hij liep bij speler 2 ook naar 3,1')
        rustig(q2)
        check(q1.evaluate(STAND) == q2.evaluate(STAND), 'D de stand is gelijk')
        # speler 2 kan niets in de beurt van speler 1
        check(q2.locator('.du-einde').is_disabled(), 'D speler 2 kan geen Einde beurt geven')
        # ── E ──
        # 31 dec 2026: speler 1 heeft de echte stand (delerkanaal.js), dus de kaart voor F leggen we daar neer
        q1.evaluate("() => { const s = window.__duelyst.spel(); s.spelers[1].hand[0] = 'spell_phoenixfire'; s.spelers[1].maxMana = 9 }")
        q1.locator('.du-einde').click()
        check(wacht(q2, "() => window.__duelyst.spel().aan === 1 && !window.__duelyst.bezig()", 8000), 'E speler 2 is aan zet')
        check(wacht(q2, "() => document.querySelector('.du-melding').textContent.includes('Jouw beurt')", 3000), 'E "Jouw beurt" bij speler 2')
        check(q1.locator('.du-einde').is_disabled() and 'Tijn is aan zet' in q1.locator('.du-info').text_content(), 'E speler 1 wacht: "Tijn is aan zet…"')
        q2.wait_for_timeout(1200)
        check('⏱' in q2.locator('.du-sp1').text_content() and '⏱' in q1.locator('.du-sp1').text_content(), 'E de beurtklok staat bij Tijn (%s)' % q2.locator('.du-sp1').text_content())
        # ── F ── een gemist bericht: speler 1 doet een zet die speler 2 niet krijgt
        q2.locator('.du-kaart').first.click(); tik(q2, 0, 2)
        check(wacht(q1, "() => { const s = window.__duelyst.spel(), t = window.__duelyst; return t.S.leven(s, s.eenheden.find(e => e.generaal && e.speler === 0)) === 22 }", 8000), 'F Phoenix Fire van speler 2 op speler 1: 3 schade, ook bij speler 1')
        q2.locator('.du-einde').click(); rustig(q2)
        wacht(q1, "() => window.__duelyst.spel().aan === 0 && !window.__duelyst.bezig()", 8000)
        # speler 2 'mist' de volgende zet (het bericht raakt zoek)
        q2.evaluate("() => window.__duelyst.online.mis(1)")
        nr1 = q1.evaluate("() => window.__duelyst.online.nr()")
        q1.evaluate("() => window.__duelyst.eindeBeurt()")
        # 30 dec 2026: niet na een halve seconde naar de stand kijken: soms had speler 2 hem dan al opgevraagd en was hij al hersteld
        check(wacht(q2, "() => window.__duelyst.online.gemist() === 1", 5000), 'F speler 2 heeft de zet gemist')
        check(wacht(q2, "() => window.__duelyst.spel().aan === 1 && window.__duelyst.online.nr() >= %d" % (nr1 + 1), 10000), 'F speler 2 vraagt de stand op en loopt weer gelijk')
        check(q1.evaluate(STAND) == q2.evaluate(STAND), 'F de stand is gelijk')
        # ── G ── de beurtklok: zet de start van de beurt van speler 2 91 s terug
        q2.evaluate("() => { window.__duelyst.spel().beurtStart = Date.now() - 91000 }")
        check(wacht(q2, "() => window.__duelyst.spel().aan === 0", 5000), 'G na 90 seconden eindigt de beurt vanzelf')
        check(wacht(q1, "() => window.__duelyst.spel().aan === 0 && !window.__duelyst.bezig()", 8000), 'G speler 1 is weer aan zet')
        # ── H ── opgeven
        q1.locator('.du-menu').click()
        check(q1.locator('.du-laag button', has_text='Nieuw spel').count() == 0, 'H online: geen "Nieuw spel" midden in het spel')
        q1.locator('.du-laag button', has_text='Opgeven').click(); q1.locator('.du-laag button', has_text='Ja, opgeven').click()
        check(wacht(q2, "() => window.__duelyst.voorbij()", 8000) and wacht(q2, "() => document.querySelector('.du-laag h2').textContent.includes('Gewonnen')", 6000), 'H speler 1 geeft op: speler 2 heeft gewonnen')
        check(wacht(q1, "() => document.querySelector('.du-laag h2').textContent.includes('Verloren')", 6000), 'H speler 1 heeft verloren')
        q1.locator('.du-laag button').first.click()
        check('Kies je deck' in laag(q1), 'H ↻ Nieuw spel: speler 1 kiest een deck')
        check(wacht(q2, "() => document.querySelector('.du-laag h2').textContent.includes('Kies je deck')", 6000), 'H speler 2 ook ("Marcel wil nog een keer!")')
        q1.locator('.du-laag button[data-keus=leger-3]').click(); q2.locator('.du-laag button[data-keus=leger-5]').click()
        check(wacht(q2, "() => window.__duelyst.spel().fase === 'omruilen' && window.__duelyst.spel().spelers[1].leger === 5 && !window.__duelyst.voorbij()", 8000), 'H een nieuw spel: Vetruvian tegen Magmar')
        ctx.close()

        # ── I ── de Store en studio-spellen
        ctx = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'manifest.json')
        met = q.evaluate("async () => (await import('./studio-spellen.js')).STUDIO_SPELLEN.find(s => s.id === 'duelyst')")
        check(met['met']['vriend'] and met['met']['chatbalk'] and not met['met']['webcam'] and 'online met een vriend' in met['uitleg'][0], 'I studio-spellen: met een vriend en de chatbalk aan')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
