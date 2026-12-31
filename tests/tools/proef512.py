# proef512 (27 dec 2026, Marcel): Tanks of Freedom online met een vriend. Twee telefoons op één spelkanaal
# (een BroadcastChannel, zoals in de chat).
#  A. de uitnodiger kiest een kaart (zonder "Verder spelen"), de ander wacht; daarna staat bij allebei hetzelfde spel
#  B. blauw begint; de ander kan niets; de beurtklok loopt; iedereen ziet zijn eigen AP
#  C. lopen, aanvallen, innemen en maken komen bij de ander aan; wat in de mist gebeurt, ziet hij niet
#  D. Einde beurt: de ander is aan zet
#  E. een gemist bericht: de ander vraagt de stand op en loopt weer gelijk
#  F. na 2 minuten eindigt je beurt vanzelf
#  G. opnieuw openen: je krijgt het spel terug van de ander
#  H. opgeven, ook als het bericht zoekraakt; niets naar het scorebord en je bewaarde potje blijft staan
#  I. ↻ Nieuw spel: de ander ziet wie er kiest; nu is de ander blauw; het hoofdkwartier innemen = allebei de uitslag
#  J. allebei tegelijk op Nieuw spel: de uitnodiger kiest; Engels; studio-spellen
# python3 -I proef512.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAATJES = os.environ.get('TANKS_PLAATJES')
def foto(q, naam):
    if PLAATJES: q.screenshot(path=os.path.join(PLAATJES, naam + '.png'))
def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.tk-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def laagmet(q, t, ms=8000):
    return wacht(q, "() => { const l = document.querySelector('.tk-laag'); return getComputedStyle(l).display !== 'none' && l.textContent.includes(%r) }" % t, ms)
def rustig(q): return wacht(q, "() => window.__tanks && !window.__tanks.bezig()", 10000)
def tik(q, x, y):
    p = q.evaluate("([x, y]) => { window.__tanks.kijk(x, y); return window.__tanks.scherm(x, y) }", [x, y])
    q.mouse.click(p['x'], p['y'])
    q.wait_for_timeout(60); rustig(q)
# 31 dec 2026: speler 1 heeft het echte veld; speler 2 alleen wat hij kan zien (tanks-lijn.js). Dat laatste moet gelijk zijn
STAND = "() => { const t = window.__tanks, v = t.spel(), s = v && t.L.geheim.verberg({ ...v, gebeurd: [] }); return s && { kaart: s.kaart, blauw: s.blauw, speler: s.speler, beurt: s.beurt, ap: s.ap, eenheden: s.eenheden.map(u => [u.id, u.soort, u.speler, u.x, u.y, u.ap, u.leven]), gebouwen: s.gebouwen.map(b => b.speler), nr: t.online.nr(), id: t.online.spelId(), winnaar: s.winnaar } }"
def gelijk(a, b, ms=10000):
    for _ in range(ms // 100):
        rustig(a); rustig(b)
        if a.evaluate(STAND) == b.evaluate(STAND): return True
        a.wait_for_timeout(100)
    print(a.evaluate(STAND), b.evaluate(STAND)); return False
# Een proefstand neerzetten bij speler 1 (alleen de eenheden en de AP); speler 2 krijgt er wat hij van mag zien
OPZET = """([eenheden, ap]) => { const t = window.__tanks, S = t.S, s = t.spel()
  s.eenheden = eenheden.map(([soort, speler, x, y], i) => ({ id: 500 + i, soort, speler, x, y, leven: S.EENHEID[soort].leven, ap: S.EENHEID[soort].ap, aanvallen: 1, gedood: 0 }))
  s.volgnr = 600; s.ap = ap; t.verversZicht(); t.online.stuur() }"""
def opzet_neer(q1, q2, o): q1.evaluate(OPZET, o); gelijk(q1, q2)

def open_spel(q, een, kanaal='tk512', naam=None):
    start_spel(q, 'tanks-ui.js', {'kanaal': [1 if een else 2, kanaal], 'benIkSpeler1': een, 'vriendNaam': naam or ('Tijn' if een else 'Marcel')})
    wacht(q, "() => !!window.__tanks", 10000)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 360, 640, has_touch=True)
        q1 = lege_spelpagina(ctx, 'speler1'); q2 = lege_spelpagina(ctx, 'speler2')
        # een potje tegen de computer dat al bewaard was
        q1.evaluate("async () => { const S = await import('./tanks.js'); localStorage.setItem('fibro_tanks_potje', JSON.stringify(S.nieuwSpel({ kaart: 'split' }))) }")
        bewaard = q1.evaluate("() => localStorage.getItem('fibro_tanks_potje')")
        open_spel(q1, True); open_spel(q2, False)
        # ── A ──
        keuzes = q1.evaluate("() => [...document.querySelectorAll('.tk-laag button[data-keus]')].map(b => b.dataset.keus)")
        check(len(keuzes) == 11 and 'verder' not in keuzes and 'Je speelt met Tijn' in laag(q1), 'A de uitnodiger kiest uit 11 kaarten (%s)' % laag(q1)[-60:])
        check('Wachten op Marcel' in laag(q2) and q2.locator('.tk-laag button').count() == 0, 'A de ander wacht (%s)' % laag(q2))
        q1.locator('.tk-laag button[data-keus=kaart-hearth_of_wild]').click()
        check(wacht(q2, "() => window.__tanks.spel() && window.__tanks.klaar()", 10000) and gelijk(q1, q2) and laag(q1) == '' and laag(q2) == '', 'A allebei hetzelfde spel')
        # ── B ──
        m1, m2 = q1.locator('.tk-melding').text_content(), q2.locator('.tk-melding').text_content()
        check(m1 == 'Jij bent blauw en begint!' and m2 == 'Jij bent rood. Marcel begint.', 'B %s / %s' % (m1, m2))
        check(q1.locator('.tk-einde').is_enabled() and q2.locator('.tk-einde').is_disabled() and 'Marcel is aan zet' in q2.locator('.tk-kaartje').text_content(), 'B alleen blauw kan iets doen')
        k1, k2 = q1.locator('.tk-kop').text_content(), q2.locator('.tk-kop').text_content()
        check('⏱' in k1 and 'Jij' in k1 and '20 AP' in k1 and 'Marcel' in k2 and '⚡ 0 AP' in k2, 'B de kop: %s / %s' % (k1, k2))
        t0 = q2.locator('.tk-wie').text_content(); q2.wait_for_timeout(2200)
        check(q2.locator('.tk-wie').text_content() != t0, 'B de klok loopt ook bij de ander')
        menu = q2.locator('.tk-menu').bounding_box()
        check(menu['x'] + menu['width'] <= 360 and menu['y'] < 70, 'B de kop past op één regel op 360 breed (%s)' % menu)
        foto(q1, 'begin1'); foto(q2, 'begin2')
        # ── C ──
        plek = q1.evaluate("""() => { const t = window.__tanks, S = t.S, s = t.spel(); s.eenheden = []
          const hq = s.gebouwen.filter(b => b.soort === 0).sort((a, b) => a.speler - b.speler)
          const uit = { blauw: [hq[0].x, hq[0].y], bs: [hq[0].spawn.x, hq[0].spawn.y], rood: [hq[1].x, hq[1].y], rs: [hq[1].spawn.x, hq[1].spawn.y] }
          for (const b of s.gebouwen) if (b.soort === 4 && b.speler === -1 && !uit.mast) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (S.vrij(s, b.x + dx, b.y + dy)) uit.mast = [b.x, b.y, b.x + dx, b.y + dy]
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (S.vrij(s, uit.rs[0] + dx, uit.rs[1] + dy)) uit.naast = [uit.rs[0] + dx, uit.rs[1] + dy]
          return uit }""")
        opzet = [[[0, 0, *plek['bs']], [1, 0, *plek['naast']], [2, 1, *plek['rs']], [0, 0, plek['mast'][2], plek['mast'][3]]], [100, 100]]
        opzet_neer(q1, q2, opzet)
        # lopen in de mist: de ander hoort er niets van, en zijn kaart schuift niet
        q2.evaluate("() => { const t = window.__tanks; window.__cam = JSON.stringify(t.cam()) }"); nr = q2.evaluate("() => window.__tanks.online.nr()")
        doel = q1.evaluate("([x, y]) => { const t = window.__tanks, s = t.spel(), u = t.S.eenheidOp(s, x, y); const r = [...t.S.bereik(s, u).values()].find(v => v.kost === 2); return [r.x, r.y] }", plek['bs'])
        tik(q1, *plek['bs']); tik(q1, *doel)
        er = "([x, y]) => !!window.__tanks.S.eenheidOp(window.__tanks.spel(), x, y)"
        check(gelijk(q1, q2) and q1.evaluate(er, doel) and not q2.evaluate(er, doel) and q2.evaluate("() => window.__tanks.online.nr()") == nr, 'C de soldaat liep naar %s; in de mist hoort de ander er niets van' % doel)
        check(q2.evaluate("() => window.__cam === JSON.stringify(window.__tanks.cam())"), 'C in de mist: de kaart van de ander schuift niet mee (dat zou hem verraden)')
        # aanvallen: een blauwe helikopter en soldaat; de rode helikopter kan door een tank niet geraakt worden
        opzet[0][1][0] = 2
        opzet[0][0] = [0, 0, *plek['bs']]
        opzet_neer(q1, q2, opzet)
        tik(q1, *plek['naast']); tik(q1, *plek['rs'])
        check(gelijk(q1, q2) and q2.evaluate("() => window.__tanks.spel().eenheden.find(u => u.id === 502).leven") == 2, 'C aanval: de rode helikopter heeft nog 2 leven, bij allebei')
        check(q2.evaluate("() => window.__cam !== JSON.stringify(window.__tanks.cam())"), 'C dit ziet de ander wel: de kaart schuift erheen')
        foto(q2, 'aanval2')
        tik(q1, *plek['mast'][2:]); tik(q1, *plek['mast'][:2])
        check(gelijk(q1, q2) and q2.evaluate("([x, y]) => window.__tanks.S.gebouwOp(window.__tanks.spel(), x, y).speler", plek['mast'][:2]) == 0, 'C de zendmast is bij allebei van blauw')
        opzet_neer(q1, q2, opzet)
        q1.evaluate("([x, y]) => { const s = window.__tanks.spel(); s.eenheden = s.eenheden.filter(u => u.x !== x || u.y !== y) }", plek['bs'])
        tik(q1, *plek['blauw']); q1.locator('.tk-maak').click(); q1.wait_for_timeout(100)
        check(gelijk(q1, q2) and q1.evaluate(er, plek['bs']) and not q2.evaluate(er, plek['bs']), 'C een nieuwe soldaat; de ander weet dat niet')
        # ── D ──
        q1.locator('.tk-einde').click()
        check(wacht(q2, "() => window.__tanks.spel().speler === 1", 8000) and gelijk(q1, q2), 'D rood is aan zet')
        check('Jouw beurt' in q2.locator('.tk-melding').text_content() and q2.locator('.tk-einde').is_enabled() and q1.locator('.tk-einde').is_disabled() and 'Tijn is aan zet' in q1.locator('.tk-kaartje').text_content(), 'D "Jouw beurt" bij de een, wachten bij de ander')
        # ── E ──
        q1.evaluate("() => window.__tanks.online.mis(1)")
        q2.evaluate("() => window.__tanks.eindeBeurt()")
        check(wacht(q1, "() => window.__tanks.spel().speler === 0", 8000) and gelijk(q1, q2), 'E en loopt daarna weer gelijk')
        # ── F ──
        q1.locator('.tk-menu').click()
        check(q1.locator('.tk-laag button', has_text='Nieuw spel').count() == 0, 'F geen Nieuw spel midden in een potje')
        q1.evaluate("() => window.__tanks.online.klokTerug(121)")
        check(wacht(q2, "() => window.__tanks.spel().speler === 1", 6000) and laag(q1) == '' and gelijk(q1, q2), 'F na 2 minuten eindigt de beurt vanzelf (ook met het menu open)')
        # ── G ── allebei de kanten opnieuw openen
        voor = q1.evaluate(STAND)
        q2.close(); q2 = lege_spelpagina(ctx, 'speler2b'); open_spel(q2, False)
        check(wacht(q2, "() => !!window.__tanks.spel()", 8000) and gelijk(q1, q2) and q2.evaluate(STAND) == voor and q2.locator('.tk-einde').is_enabled(), 'G speler 2 opende het spel opnieuw en speelt verder')
        q1.close(); q1 = lege_spelpagina(ctx, 'speler1b'); open_spel(q1, True)
        check(wacht(q1, "() => !!window.__tanks.spel()", 8000) and gelijk(q1, q2) and laag(q1) == '', 'G de uitnodiger ook')
        # ── H ── opgeven door wie wacht, terwijl het bericht zoekraakt
        q1.locator('.tk-menu').click(); q1.locator('.tk-laag button', has_text='Opgeven').click()
        q1.evaluate("() => window.__tanks.online.stil(true)"); q2.evaluate("() => window.__tanks.online.mis(1)")
        q1.locator('.tk-laag button', has_text='Ja, opgeven').click()
        q1.evaluate("() => window.__tanks.online.stil(false)")
        check(laagmet(q1, 'Verloren') and not q2.evaluate("() => window.__tanks.voorbij()"), 'H opgegeven, maar de ander weet het nog niet')
        q2.evaluate("() => window.__tanks.eindeBeurt()")
        check(laagmet(q2, 'Gewonnen') and 'Marcel geeft op' in laag(q2), 'H na zijn volgende zet weet hij het wel (%s)' % laag(q2))
        foto(q2, 'einde2')
        check(q1.evaluate("() => [window.__scores || [], window.__uitslag || []]") == [[], []] and q1.evaluate("() => localStorage.getItem('fibro_tanks_potje')") == bewaard, 'H niets naar het scorebord, het bewaarde potje staat er nog')
        # ── I ──
        q1.locator('.tk-laag button[data-keus=opnieuw]').click()
        check(laagmet(q2, 'Marcel kiest een kaart') and q2.locator('.tk-laag button').count() == 0, 'I de ander ziet dat Marcel kiest')
        q1.locator('.tk-laag button[data-keus=kaart-hearth_of_wild]').click()
        check(wacht(q2, "() => !window.__tanks.voorbij() && laagdicht()".replace('laagdicht()', "getComputedStyle(document.querySelector('.tk-laag')).display === 'none'"), 8000) and gelijk(q1, q2), 'I een nieuw spel bij allebei')
        check(q2.evaluate("() => window.__tanks.online.kleur()") == 0 and q2.locator('.tk-einde').is_enabled() and q1.locator('.tk-einde').is_disabled(), 'I nu is de ander blauw en begint')
        opzet = [[[0, 0, *plek['rs']], [0, 1, *plek['bs']]], [20, 20]]
        opzet_neer(q1, q2, opzet)
        tik(q2, *plek['rs']); tik(q2, *plek['rood'])
        check(laagmet(q2, 'Gewonnen') and laagmet(q1, 'Verloren'), 'I het hoofdkwartier ingenomen: gewonnen en verloren')
        # ── J ──
        q1.evaluate("() => document.querySelector('.tk-laag button[data-keus=opnieuw]').click()"); q2.evaluate("() => { const k = document.querySelector('.tk-laag button[data-keus=opnieuw]'); if (k) k.click() }")
        check(laagmet(q2, 'kiest een kaart', 6000) and 'Kies een kaart' in laag(q1), 'J allebei tegelijk: de uitnodiger kiest')
        # valt de uitnodiger weg, dan mag de ander na een tijdje kiezen
        q1.close()
        check(wacht(q2, "() => document.querySelectorAll('.tk-laag button').length > 0", 15000), 'J is hij weg, dan mag jij kiezen')
        ctx.close()
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'en', 'en')
        # taal.js schrijft in het Engels de woordenlijst in de pagina (document.write): eerst laden, dan het vak terugzetten
        doc = q.evaluate("async () => { const h = document.body.innerHTML; await import('./taal.js'); return h }")
        q.evaluate("() => document.close()"); wacht(q, "() => !!document.body && document.readyState === 'complete'", 10000)
        q.evaluate("h => { document.body.innerHTML = h }", doc)
        open_spel(q, True, 'tk512en')
        check('You are playing with Tijn. Choose a map.' in laag(q), 'J Engels: %s' % laag(q)[-60:])
        met = q.evaluate("async () => (await import('./studio-spellen.js')).STUDIO_SPELLEN.find(s => s.id === 'tanks')")
        check(met['met']['vriend'] and met['met']['chatbalk'] and 'online met een vriend' in met['uitleg'][0], 'J studio-spellen: met een vriend en de chatbalk')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
