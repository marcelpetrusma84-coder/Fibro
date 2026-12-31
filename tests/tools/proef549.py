# proef549 (31 dec 2026, dusty van Tweakers): OpenDuelyst met een vriend. Speler 1 houdt de echte stand bij, en geen telefoon
# krijgt de kaarten van de ander (duelyst-lijn.js, delerkanaal.js). Een derde tabblad luistert mee op de lijn.
#  A. speler 2 krijgt geen hand, deck of zaadje van speler 1, en ook niet over de lijn; zijn eigen kaarten wel
#  B. speler 2 zet een minion neer, loopt, valt aan, vervangt een kaart en eindigt zijn beurt: bij allebei hetzelfde
#  C. een zet die speler 1 niet goed vindt: "Hier kan niets", en het spel gaat door
#  D. de telefoon van speler 1 geeft geen antwoord: "Wachten op ...", en daarna gaat het gewoon verder
#  E. speler 1 sluit het spel in de beurt van speler 2 en opent het weer: het potje gaat verder
#  F. speler 1 is het potje kwijt: allebei opnieuw een deck kiezen, en spelen kan weer
#  G. een vriend met een oude versie van Stekky: een duidelijke zin; en je bewaarde potje tegen de computer blijft staan
# python3 -I proef549.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
STAND = "() => { const t = window.__duelyst, s = t.spel(); return s && [s.fase, s.aan, s.beurt, s.winnaar, t.online.nr(), s.spelers.map(p => [p.hand.length, p.deck.length, p.mana]), s.eenheden.map(e => [e.kaart, e.speler, e.x, e.y, t.S.leven(s, e)]).sort()] }"
LAAG = "() => { const l = document.querySelector('.du-laag'); return getComputedStyle(l).display === 'none' ? '' : l.innerText }"
AANZET = lambda n: "() => { const t = window.__duelyst, s = t.spel(); return !!s && s.fase === 'spel' && s.aan === %d && !t.bezig() }" % n
MELDING = "() => { const m = document.querySelector('.du-melding'); return m.style.display === 'block' ? m.textContent : '' }"
laag = lambda q, t, ms=10000: wacht(q, "() => (%s)().includes(%s)" % (LAAG, json.dumps(t)), ms)
def speler(ctx, kanaal, n):
    q = lege_spelpagina(ctx, 'speler%d' % n); q.evaluate("() => { window.__duelystSnel = true }")
    start_spel(q, 'duelyst-ui.js', {'kanaal': [n, kanaal], 'benIkSpeler1': n == 1, 'vriendNaam': 'Tijn' if n == 1 else 'Marcel'}); wacht(q, "() => !!window.__duelyst"); return q
def kies(q, l): q.locator('.du-laag button[data-keus=leger-%d]' % l).click()
def ruil(q, weg=0):
    wacht(q, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 15000)
    for i in range(weg): q.locator('.du-om .du-kaart').nth(i).click()
    q.locator('.du-laag button[data-keus=houden]').click()
def begin(q1, q2):
    kies(q2, 6); laag(q1, 'heeft een deck gekozen'); kies(q1, 1)
def tik(q, x, y):
    p = q.evaluate("([x, y]) => window.__duelyst.scherm(x, y)", [x, y]); q.mouse.click(p['x'], p['y']); q.wait_for_timeout(80); wacht(q, "() => !window.__duelyst.bezig()")
def gelijk(q1, q2, ms=8000):
    for _ in range(ms // 100):
        a, b = q1.evaluate(STAND), q2.evaluate(STAND)
        if a == b and not q1.evaluate("() => window.__duelyst.bezig()") and not q2.evaluate("() => window.__duelyst.bezig()"): return True
        q1.wait_for_timeout(100)
    print('   ', a, '\n   ', b); return False

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 360, 740, has_touch=True)
        oor = lege_spelpagina(ctx, 'meeluisteren')
        oor.evaluate("() => { window.__lijn = []; new BroadcastChannel('a549').onmessage = e => window.__lijn.push(JSON.parse(JSON.stringify(e.data))) }")
        q1, q2 = speler(ctx, 'a549', 1), speler(ctx, 'a549', 2)
        q1.evaluate("() => localStorage.setItem('fibro_duelyst_potje', JSON.stringify({ spelers: [], winnaar: null }))")
        begin(q1, q2); ruil(q1, 1); ruil(q2, 2)
        check(wacht(q1, AANZET(0), 15000) and wacht(q2, AANZET(0), 15000) and gelijk(q1, q2), 'A het spel begint, met bij allebei dezelfde stand')
        # ── A ──
        zicht = lambda: q2.evaluate("() => { const s = window.__duelyst.spel(), [h, m] = s.spelers; return { hij: [...h.hand, ...h.deck].every(k => k === '?'), zaad: s.zaad, ik: m.hand.every(k => k !== '?') && m.hand.length >= 5, op: m.deck.join() === [...m.deck].sort().join() } }")
        r = zicht(); check(r['hij'] and r['zaad'] == 0, 'A speler 2 heeft geen hand, deck of zaadje van speler 1 (%s)' % r); check(r['ik'] and r['op'], 'A wel zijn eigen kaarten, en zijn deck niet op volgorde')
        check(q2.locator('.du-hand .du-kaart canvas').count() == 5, 'A en hij ziet zijn 5 kaarten')
        # ── B ── speler 1 geeft speler 2 een paar vaste kaarten (speler 1 heeft de echte stand), en is dan klaar met zijn beurt
        q1.evaluate("() => { const s = window.__duelyst.spel(), m = s.spelers[1]; m.hand = ['neutral_saberspinetiger', 'spell_phoenixfire', 'spell_mindsteal', 'neutral_saberspinetiger']; m.maxMana = 9; s.spelers[0].deck = s.spelers[0].deck.filter(id => window.__duelyst.S.KAARTEN[id].soort !== 'eenheid') }")
        q1.locator('.du-einde').click(); check(wacht(q2, AANZET(1)) and gelijk(q1, q2), 'B speler 2 is aan zet')
        q2.locator('.du-kaart').first.click(); tik(q2, 7, 2)
        check(wacht(q1, "() => window.__duelyst.spel().eenheden.some(e => e.kaart === 'neutral_saberspinetiger' && e.speler === 1 && e.x === 7)") and gelijk(q1, q2), 'B zijn minion staat er bij allebei')
        tik(q2, 7, 2); tik(q2, 5, 2); check(gelijk(q1, q2) and q1.evaluate("() => window.__duelyst.spel().eenheden.some(e => e.speler === 1 && e.x === 5)"), 'B lopen')
        q2.locator('.du-kaart').first.click(); tik(q2, 0, 2); check(gelijk(q1, q2) and q1.evaluate("() => { const t = window.__duelyst; return t.S.leven(t.spel(), t.S.generaalVan(t.spel(), 0)) }") == 22, 'B een spreuk op de generaal van speler 1')
        voor = q2.evaluate("() => window.__duelyst.spel().spelers[1].hand.length"); q2.locator('.du-kaart').nth(1).click(); q2.locator('.du-vervang').click(); wacht(q2, "() => !window.__duelyst.bezig()")
        check(gelijk(q1, q2) and q1.evaluate("() => window.__duelyst.spel().spelers[1].vervangen") == 1 and q2.evaluate("() => window.__duelyst.spel().spelers[1].hand.length") == voor, 'B een kaart vervangen')
        # ── C ── Mindsteal: het deck van speler 1 heeft geen minions meer, maar dat weet speler 2 niet
        q2.evaluate("() => { const t = window.__duelyst; t.kiesKaart(0) }"); q2.wait_for_timeout(60)
        q2.evaluate("() => { const t = window.__duelyst, e = t.keuze(); t.spel().spelers[1].hand[0] = 'spell_mindsteal'; void e }"); tik(q2, 4, 2)
        check(wacht(q2, "() => (%s)().includes('Hier kan niets')" % MELDING, 4000) and gelijk(q1, q2), 'C een zet die niet mag: "Hier kan niets" (%s)' % q2.evaluate(MELDING))
        q2.locator('.du-einde').click(); check(wacht(q1, AANZET(0)) and gelijk(q1, q2), 'C en het spel gaat door: speler 1 is aan zet')
        lijst = oor.evaluate("() => window.__lijn"); van1 = [m for m in lijst if m['van'] == 1 and 'staat' in m['payload']]
        dicht = all(k == '?' for m in van1 for s in m['payload']['staat']['spelers'] for k in s['hand'] + s['deck']) and all(m['payload']['staat']['zaad'] == 0 for m in van1)
        check(len(van1) > 6 and dicht and not any('spel' in m['payload'] for m in lijst), 'A over de lijn gaat geen hand, deck of zaadje (%d berichten)' % len(van1))
        check(not any('kaart' in g for m in van1 for g in m['payload']['staat']['gebeurd'] if g['soort'] in ('trek', 'vervang', 'verbrand')), 'A ook niet welke kaart iemand trok')
        check(all(not m['payload'].get('deck') for m in lijst if m['van'] == 1), 'A speler 1 stuurt zijn decklijst niet')
        check({m['event'] for m in lijst if m['van'] == 2} <= {'deck', 'actie', 'vraag-stand'}, 'A speler 2 stuurt alleen wat hij wil doen (%s)' % sorted({m['event'] for m in lijst if m['van'] == 2}))
        # ── D ──
        q1.locator('.du-einde').click(); wacht(q2, AANZET(1)); q1.evaluate("() => window.__duelyst.online.mis(3)")
        q2.locator('.du-einde').click(); check(wacht(q2, "() => (%s)().includes('Wachten op Marcel')" % MELDING, 4000), 'D geen antwoord: "Wachten op Marcel…"')
        check(wacht(q1, AANZET(0), 9000) and gelijk(q1, q2) and q2.evaluate(MELDING) == '', 'D daarna gaat het vanzelf verder')
        # ── E ──
        q1.locator('.du-einde').click(); wacht(q2, AANZET(1)); gelijk(q1, q2); stand = q2.evaluate(STAND); q1.close(); q2.wait_for_timeout(300); q1 = speler(ctx, 'a549', 1)
        check(wacht(q1, AANZET(1)) and q1.evaluate(STAND) == stand and q1.evaluate(LAAG) == '', 'E speler 1 opent het spel opnieuw: hetzelfde potje')
        check(q1.evaluate("() => window.__duelyst.spel().spelers.every(p => [...p.hand, ...p.deck].every(k => k !== '?'))"), 'E met de echte stand')
        q2.locator('.du-einde').click(); check(wacht(q1, AANZET(0)) and gelijk(q1, q2), 'E en het gaat gewoon verder')
        # ── F ──
        q1.locator('.du-einde').click(); wacht(q2, AANZET(1)); q1.close(); q2.evaluate("() => localStorage.removeItem('fibro_duelyst_vriend')"); q1 = speler(ctx, 'a549', 1)
        check(laag(q2, 'Het potje is weg') and 'Kies je deck' in q2.evaluate(LAAG), 'F speler 1 is het potje kwijt: speler 2 hoort het'); q2.screenshot(path='/tmp/proef549-weg.png')
        begin(q1, q2); ruil(q1); ruil(q2); check(wacht(q1, AANZET(0), 15000) and wacht(q2, AANZET(0), 15000) and gelijk(q1, q2), 'F en een nieuw potje werkt')
        q2.locator('.du-menu').click(); q2.locator('.du-laag button', has_text='Opgeven').click(); q2.locator('.du-laag button', has_text='Ja, opgeven').click()
        check(laag(q1, 'Gewonnen') and laag(q2, 'Verloren'), 'F speler 2 geeft op'); check(q1.evaluate("() => localStorage.getItem('fibro_duelyst_potje')") is not None, 'G je bewaarde potje tegen de computer blijft staan'); ctx.close()
        # ── G ── een oude versie: die stuurt alles, en vraagt de stand op zonder versie
        ctx = context(b, 360, 740, has_touch=True); q1 = speler(ctx, 'g549', 1)
        OUD = "(ev, p) => { const bc = window.__bc ||= new BroadcastChannel('g549'); bc.postMessage({ van: %d, event: ev, payload: p }) }"
        x = lege_spelpagina(ctx, 'oud'); x.evaluate("async () => { const S = await import('./duelyst.js'); window.__deck = S.computerDeck(3, 7); window.__spel = S.nieuwSpel({ computer: [false, false] }) }")
        x.evaluate("() => (%s)('deck', { deck: window.__deck, ronde: 0 })" % (OUD % 2)); laag(q1, 'heeft een deck gekozen'); kies(q1, 1); laag(q1, 'Ruil kaarten om')
        x.evaluate("() => (%s)('vraag-stand', { spelId: 0, nr: 0 })" % (OUD % 2))
        check(laag(q1, 'Tijn heeft nog een oude versie van Stekky'), 'G speler 1 ziet dat Tijn een oude versie heeft'); q1.screenshot(path='/tmp/proef549-oud.png')
        q1.locator('.du-laag button[data-keus=oud]').click(); check(laag(q1, 'Ruil kaarten om'), 'G daarna kan hij gewoon verder'); q1.close()
        q2 = speler(ctx, 'g549', 2); kies(q2, 6); laag(q2, 'Wachten op Marcel'); x.evaluate("() => (%s)('zet', { spel: window.__spel, gebeurd: [], nr: 1, spelId: Date.now() })" % (OUD % 1))
        check(laag(q2, 'Marcel heeft nog een oude versie van Stekky'), 'G speler 2 ook, bij een speler 1 met een oude versie'); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
