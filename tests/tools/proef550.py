# proef550 (31 dec 2026, dusty van Tweakers): Tanks of Freedom met een vriend. Speler 1 houdt het echte veld bij, en speler 2
# krijgt alleen wat hij kan zien (tanks-lijn.js, delerkanaal.js). Een derde tabblad luistert mee op de lijn.
#  A. speler 2 krijgt geen eenheden in de mist en niet de AP van speler 1, ook niet over de lijn
#  B. een tank komt uit de mist: speler 2 ziet hem komen, vanaf het eerste vakje dat hij kan zien; weg is ook echt weg
#  C. speler 2 loopt, maakt iets, valt aan en eindigt zijn beurt: bij allebei hetzelfde
#  D. de telefoon van speler 1 geeft geen antwoord: "Wachten op ...", en daarna gaat het gewoon verder
#  E. speler 1 sluit het spel in de beurt van speler 2 en opent het weer: het potje gaat verder
#  F. speler 2 kiest de kaart van een nieuw potje; opgeven door speler 2
#  G. speler 1 is het potje kwijt: speler 2 hoort het, en een nieuw potje werkt
#  H. een vriend met een oude versie van Stekky: een duidelijke zin, bij speler 1 en bij speler 2
# python3 -I proef550.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
STAND = "() => { const t = window.__tanks, v = t.spel(), s = v && (t.L ? t.L.geheim.verberg({ ...v, gebeurd: [] }) : v); return s && [s.kaart, s.blauw, s.speler, s.beurt, s.ap, s.eenheden.map(u => [u.id, u.soort, u.speler, u.x, u.y, u.ap, u.leven]), s.gebouwen.map(b => b.speler), t.online.nr(), s.winnaar] }"
LAAG = "() => { const l = document.querySelector('.tk-laag'); return getComputedStyle(l).display === 'none' ? '' : l.innerText }"
MELDING = "() => { const m = document.querySelector('.tk-melding'); return m.style.display === 'block' ? m.textContent : '' }"
AANZET = lambda n: "() => { const t = window.__tanks, s = t.spel(); return !!s && s.speler === %d && !t.bezig() }" % n
laag = lambda q, t, ms=10000: wacht(q, "() => (%s)().includes(%s)" % (LAAG, json.dumps(t)), ms)
def speler(ctx, kanaal, n):
    q = lege_spelpagina(ctx, 'speler%d' % n); q.evaluate("() => { delete window.RTCPeerConnection; window.RTCPeerConnection = undefined }")   # alles via het spelkanaal, dan kunnen we meeluisteren
    start_spel(q, 'tanks-ui.js', {'kanaal': [n, kanaal], 'benIkSpeler1': n == 1, 'vriendNaam': 'Tijn' if n == 1 else 'Marcel'}); wacht(q, "() => !!window.__tanks"); return q
def kaart(q, k): q.locator('.tk-laag button[data-keus=kaart-%s]' % k).click()
def gelijk(q1, q2, ms=10000):
    for _ in range(ms // 100):
        a, b = q1.evaluate(STAND), q2.evaluate(STAND)
        if a == b and not q1.evaluate("() => window.__tanks.bezig()") and not q2.evaluate("() => window.__tanks.bezig()"): return True
        q1.wait_for_timeout(100)
    print('   ', a, '\n   ', b); return False
def tik(q, x, y):
    p = q.evaluate("([x, y]) => { window.__tanks.kijk(x, y); return window.__tanks.scherm(x, y) }", [x, y]); q.mouse.click(p['x'], p['y']); q.wait_for_timeout(60); wacht(q, "() => !window.__tanks.bezig()")

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 360, 640, has_touch=True)
        oor = lege_spelpagina(ctx, 'meeluisteren'); oor.evaluate("() => { window.__lijn = []; new BroadcastChannel('a550').onmessage = e => window.__lijn.push(JSON.parse(JSON.stringify(e.data))) }")
        q1, q2 = speler(ctx, 'a550', 1), speler(ctx, 'a550', 2); kaart(q1, 'hearth_of_wild')
        check(wacht(q2, "() => !!window.__tanks.spel() && window.__tanks.klaar()") and gelijk(q1, q2), 'A het spel begint')
        # ── A ──
        r = q2.evaluate("() => { const t = window.__tanks, s = t.spel(), z = t.S.zicht(s, 1); return { blauw: s.eenheden.filter(u => u.speler === 0).length, rood: s.eenheden.filter(u => u.speler === 1).length, ap: s.ap[0] } }")
        n1 = q1.evaluate("() => window.__tanks.spel().eenheden.filter(u => u.speler === 0).length")
        check(n1 > 0 and r['blauw'] == 0 and r['rood'] > 0, 'A speler 1 heeft %d eenheden in de mist; speler 2 heeft die niet (%s)' % (n1, r)); check(r['ap'] == 0 and q1.evaluate("() => window.__tanks.spel().ap[0]") == 20, 'A en niet hoeveel AP speler 1 heeft')
        # ── B ── een blauwe tank aan de rand van wat rood ziet: hij rijdt erin (3 vakjes: 1 in de mist, 2 in zicht), en er weer uit
        weg = q1.evaluate("""() => { const t = window.__tanks, S = t.S, s = t.spel(), z = S.zicht({ ...s, eenheden: [] }, 1), k = (x, y) => z.has(x + ',' + y)
          s.eenheden = []; s.ap = [100, 100]
          for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (S.vrij(s, x, y) && !k(x, y)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const p = [0, 1, 2, 3].map(i => [x + dx * i, y + dy * i]); if (p.every(([a, b]) => S.vrij(s, a, b)) && !k(...p[1]) && k(...p[2]) && k(...p[3])) {
              s.eenheden = [{ id: 7000, soort: 1, speler: 0, x, y, leven: 15, ap: 6, aanvallen: 1, gedood: 0 }]; t.verversZicht(); t.online.stuur(); return p } } }""")
        check(bool(weg) and gelijk(q1, q2) and q2.evaluate("() => window.__tanks.spel().eenheden.length") == 0, 'B een blauwe tank in de mist (%s)' % weg)
        q2.evaluate("() => { window.__cam = JSON.stringify(window.__tanks.cam()) }"); tik(q1, *weg[0]); tik(q1, *weg[3])
        check(gelijk(q1, q2) and q2.evaluate("() => window.__tanks.spel().eenheden.map(u => [u.id, u.x, u.y])") == [[7000, *weg[3]]], 'B hij rijdt het zicht in: nu ziet speler 2 hem')
        check(q2.evaluate("() => window.__cam !== JSON.stringify(window.__tanks.cam())"), 'B en de kaart schuift erheen')
        punten = [g['punten'] for m in oor.evaluate("() => window.__lijn") if m['van'] == 1 for g in (m['payload'].get('staat') or {}).get('gebeurd', []) if g['soort'] == 'beweeg']
        check(punten[-1:] == [[{'x': weg[2][0], 'y': weg[2][1]}, {'x': weg[3][0], 'y': weg[3][1]}]], 'B over de lijn gaat alleen het stukje dat hij kan zien (%s)' % punten[-1:])
        tik(q1, *weg[3]); tik(q1, *weg[0]); check(gelijk(q1, q2) and q2.evaluate("() => window.__tanks.spel().eenheden.length") == 0 and q1.evaluate("() => window.__tanks.spel().eenheden[0].x") == weg[0][0], 'B hij rijdt weg: speler 2 weet niet meer waar hij is')
        # ── C ──
        q1.locator('.tk-einde').click(); check(wacht(q2, AANZET(1)) and gelijk(q1, q2), 'C speler 2 is aan zet')
        hq = q2.evaluate("() => { const h = window.__tanks.spel().gebouwen.find(b => b.soort === 0 && b.speler === 1); return [h.x, h.y, h.spawn.x, h.spawn.y] }")
        tik(q2, *hq[:2]); q2.locator('.tk-maak').click(); check(wacht(q1, "([x, y]) => !!window.__tanks.S.eenheidOp(window.__tanks.spel(), x, y)".replace('([x, y])', '()').replace('x, y)', '%d, %d)' % tuple(hq[2:]))) and gelijk(q1, q2), 'C hij maakt een soldaat')
        check(q2.evaluate("() => { const t = window.__tanks, k = t.keuze(); return !!k && t.spel().eenheden.some(u => u.id === k.eenheid) }"), 'C en die is meteen gekozen')
        check(q2.locator('.tk-kop').text_content().count('AP') == 1 and '%d AP' % q2.evaluate("() => window.__tanks.spel().ap[1]") in q2.locator('.tk-kop').text_content(), 'C hij ziet zijn eigen AP')
        # ── D ──
        q1.evaluate("() => window.__tanks.online.mis(3)"); q2.locator('.tk-einde').click()
        check(wacht(q2, "() => (%s)().includes('Wachten op Marcel')" % MELDING, 5000), 'D geen antwoord: "Wachten op Marcel…"')
        check(wacht(q1, AANZET(0), 10000) and gelijk(q1, q2) and 'Wachten' not in q2.evaluate(MELDING), 'D daarna gaat het vanzelf verder')
        # over de lijn: niets dat speler 2 niet mag weten
        lijst = oor.evaluate("""async () => { const S = await import('./tanks.js'); return window.__lijn.filter(m => m.van === 1 && m.payload.staat).map(m => { const s = m.payload.staat, z = S.zicht(s, 1); return [s.ap[0], s.stats[0].gemaakt, s.volgnr, s.eenheden.filter(u => u.speler === 0 && !z.has(u.x + ',' + u.y)).length] }) }""")
        check(len(lijst) > 5 and all(x == [0, 0, 0, 0] for x in lijst), 'A over de lijn gaat niets uit de mist (%d berichten)' % len(lijst))
        soorten = oor.evaluate("() => [...new Set(window.__lijn.filter(m => m.van === 2).map(m => m.event))].sort()"); check(set(soorten) <= {'actie', 'vraag-stand', 'tk-hoi', 'kiest'}, 'A speler 2 stuurt alleen wat hij wil doen (%s)' % soorten)
        # ── E ──
        q1.locator('.tk-einde').click(); wacht(q2, AANZET(1)); gelijk(q1, q2); stand = q2.evaluate(STAND); q1.close(); q2.wait_for_timeout(300); q1 = speler(ctx, 'a550', 1)
        check(wacht(q1, AANZET(1)) and q1.evaluate(STAND) == stand and q1.evaluate(LAAG) == '', 'E speler 1 opent het spel opnieuw: hetzelfde potje'); check(q1.evaluate("() => window.__tanks.spel().eenheden.some(u => u.id === 7000)"), 'E met de tank in de mist')
        q2.locator('.tk-einde').click(); check(wacht(q1, AANZET(0)) and gelijk(q1, q2), 'E en het gaat gewoon verder')
        # ── F ── opgeven terwijl hij nog op antwoord wacht
        q1.locator('.tk-einde').click(); wacht(q2, AANZET(1)); gelijk(q1, q2); q1.evaluate("() => window.__tanks.online.mis(2)"); q2.locator('.tk-einde').click()
        q2.locator('.tk-menu').click(); q2.locator('.tk-laag button', has_text='Opgeven').click(); q2.locator('.tk-laag button', has_text='Ja, opgeven').click()
        check(laag(q1, 'Tijn geeft op') and 'Gewonnen' in q1.evaluate(LAAG) and laag(q2, 'Verloren'), 'F speler 2 geeft op')
        q2.wait_for_timeout(4500); check(q2.evaluate("() => window.__tanks.voorbij() && window.__tanks.spel().opgegeven === 1") and 'Verloren' in q2.evaluate(LAAG), 'F ook na het late antwoord blijft het klaar')
        q2.locator('.tk-laag button[data-keus=opnieuw]').click(); laag(q1, 'Tijn kiest een kaart'); kaart(q2, 'split')
        check(wacht(q1, "() => window.__tanks.spel().kaart === 'split' && !window.__tanks.voorbij()") and wacht(q2, "() => window.__tanks.spel().kaart === 'split' && !window.__tanks.voorbij()") and gelijk(q1, q2) and q1.evaluate(LAAG) == '' and q2.evaluate(LAAG) == '', 'F speler 2 kiest een kaart: een nieuw potje bij allebei')
        check(q2.evaluate("() => window.__tanks.online.kleur()") == 0 and q2.locator('.tk-einde').is_enabled(), 'F nu is speler 2 blauw en begint')
        r = q2.evaluate("() => { const s = window.__tanks.spel(); return [s.eenheden.filter(u => u.speler === 1).length, s.ap[1]] }"); check(r[1] == 0 and q1.evaluate("() => window.__tanks.spel().eenheden.filter(u => u.speler === 1).length") > r[0], 'F en ziet weer niet alles van rood (%s)' % r)
        zet = q2.evaluate("() => { const t = window.__tanks, s = t.spel(); for (const u of s.eenheden) if (u.speler === 0) { const v = [...t.S.bereik(s, u).values()][0]; if (v) return [u.x, u.y, v.x, v.y] } }")
        tik(q2, *zet[:2]); tik(q2, *zet[2:]); check(gelijk(q1, q2) and q1.evaluate("([x, y]) => { const u = window.__tanks.S.eenheidOp(window.__tanks.spel(), x, y); return !!u && u.speler === 0 }", zet[2:]), 'F hij loopt: bij allebei')
        # ── G ──
        q1.close(); q2.evaluate("() => localStorage.removeItem('fibro_tanks_vriend')"); q1 = speler(ctx, 'a550', 1)
        check(laag(q2, 'Het potje is weg. Marcel kiest een nieuwe kaart.'), 'G speler 1 is het potje kwijt: speler 2 hoort het'); q2.screenshot(path='/tmp/proef550-weg.png')
        kaart(q1, 'crossroad'); check(wacht(q2, "() => !!window.__tanks.spel() && window.__tanks.spel().kaart === 'crossroad'") and gelijk(q1, q2) and q2.evaluate(LAAG) == '', 'G en een nieuw potje werkt'); ctx.close()
        # ── H ──
        ctx = context(b, 360, 640, has_touch=True); q1 = speler(ctx, 'h550', 1); x = lege_spelpagina(ctx, 'oud')
        OUD = "(ev, p) => { const bc = window.__bc ||= new BroadcastChannel('h550'); bc.postMessage({ van: %d, event: ev, payload: p }) }"
        x.evaluate("async () => { const S = await import('./tanks.js'); window.__spel = S.inpakken(S.nieuwSpel({ kaart: 'split', computer: [false, false] })); window.__spel.blauw = 1 }")
        x.evaluate("() => (%s)('zet', { spel: window.__spel, gebeurd: [], nr: 1, spelId: Date.now() })" % (OUD % 2))
        check(laag(q1, 'Tijn heeft nog een oude versie van Stekky'), 'H speler 1 ziet dat Tijn een oude versie heeft'); q1.screenshot(path='/tmp/proef550-oud.png')
        q1.locator('.tk-laag button[data-keus=oud]').click(); check(laag(q1, 'Kies een kaart'), 'H daarna kan hij een kaart kiezen'); q1.close()
        q2 = speler(ctx, 'h550', 2); x.evaluate("() => (%s)('zet', { spel: window.__spel, gebeurd: [], nr: 1, spelId: Date.now() })" % (OUD % 1))
        check(laag(q2, 'Marcel heeft nog een oude versie van Stekky') and q2.evaluate("() => window.__tanks.spel() === null"), 'H speler 2 ook, bij een speler 1 met een oude versie'); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
