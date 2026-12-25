# proef494 (24 dec 2026, Marcel): Tanks of Freedom (tanks-ui.js op de regels in tanks.js, pixelart van P1X).
#  A. het spel start via spel.html (demo): 11 kaarten, daarna "tegen wie?" (makkelijk, normaal, moeilijk, samen)
#  B. past op 360 x 640: de kaart onder het ☰-menu, de knoppen onderin groot genoeg; de pixelart is geladen
#  C. tik op je soldaat: hij is gekozen (kaartje met leven en AP); tik op een vakje in zijn bereik: hij loopt (AP eraf)
#  D. aanvallen: een vijand ernaast aantikken = schade (en hij slaat terug)
#  E. innemen: met een soldaat naast een zendmast; maken: tik op je hoofdkwartier, "Maak soldaat · 40 AP"
#  F. schuiven en zoomen; Einde beurt: de computer speelt en dan ben jij weer (beurt 2)
#  G. het hoofdkwartier van de ander innemen = gewonnen, de punten één keer naar het scorebord; ↻ = kaart kiezen
#  H. het potje blijft bewaard ("Verder spelen"); ⚙️ → spelregels met de maker; Engels; de maker in de Store
# python3 -I proef494.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.tk-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def tik(q, x, y):
    p = q.evaluate("([x, y]) => { window.__tanks.kijk(x, y); return window.__tanks.scherm(x, y) }", [x, y])
    q.mouse.click(p['x'], p['y'])
    wacht(q, "() => !window.__tanks.bezig()", 8000)
    q.wait_for_timeout(100)
S = "() => { const s = window.__tanks.spel(); return { ap: s.ap.slice(), beurt: s.beurt, speler: s.speler, eenheden: s.eenheden.map(u => [u.soort, u.speler, u.x, u.y, u.ap, u.leven]), af: s.afgelopen } }"
# Een eigen stand op Wildernis: alleen de eenheden die de test neerzet
OPZET = """(eenheden) => { const t = window.__tanks, S = t.S
  const s = S.nieuwSpel({ kaart: 'hearth_of_wild', niveau: 'normaal', computer: [false, true] })
  s.eenheden = []
  for (const [soort, speler, x, y] of eenheden) s.eenheden.push({ id: ++s.volgnr, soort, speler, x, y, leven: S.EENHEID[soort].leven, ap: S.EENHEID[soort].ap, aanvallen: 1, gedood: 0 })
  s.ap = [100, 0]
  return t.laad(s) }"""

UID = 'aaaaaaaa-0000-4000-8000-000000000494'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html
        ctx = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=tanks&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__tanks", 10000), 'A het spel is er')
        check('Kies een kaart' in laag(q) and q.locator('.tk-laag button[data-keus^=kaart-]').count() == 11, 'A 11 kaarten (%s)' % laag(q)[:50])
        q.locator('.tk-laag button[data-keus=kaart-crossroad]').click()
        keuzes = q.evaluate("() => [...document.querySelectorAll('.tk-laag button[data-keus]')].map(b => b.dataset.keus)")
        check(keuzes == ['makkelijk', 'normaal', 'moeilijk', 'samen', 'terug'] and 'Tegen wie?' in laag(q), 'A tegen wie: %s' % keuzes)   # 25 dec 2026: spellaag.js geeft Terug ook een data-keus
        q.locator('.tk-laag button[data-keus=makkelijk]').click()
        check(wacht(q, "() => window.__tanks.klaar() && window.__tanks.spel().kaart === 'crossroad'", 8000) and laag(q) == '', 'A het spel begint op Kruispunt')
        s = q.evaluate("() => { const s = window.__tanks.spel(); return [s.niveau, s.computer, s.ap[0], s.speler] }")
        check(s == ['makkelijk', [False, True], 20, 0], 'A makkelijk tegen de computer, blauw begint met 20 AP (%s)' % s)
        check('Blauw' in q.locator('.tk-wie').text_content() and '20 AP' in q.locator('.tk-ap').text_content(), 'A de kop: %s / %s' % (q.locator('.tk-wie').text_content(), q.locator('.tk-ap').text_content()))
        ctx.close()

        # ── B ── maat
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'klein')
        start_spel(q, 'tanks-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__tanks", 10000)
        q.evaluate("() => window.__tanks.nieuw(0, 'normaal')")
        wacht(q, "() => window.__tanks.klaar()", 8000)
        v = q.locator('.tk-veld').bounding_box(); e = q.locator('.tk-einde').bounding_box(); n = q.locator('.tk-volgende').bounding_box()
        check(v['y'] >= 56 and v['height'] > 300 and e['y'] + e['height'] <= 640.5 and e['height'] >= 48 and n['height'] >= 48 and e['x'] + e['width'] <= 360.5, 'B past op 360 x 640 (veld %s, knop %s)' % (v, e))
        kleur = q.evaluate("() => { const c = document.querySelector('.tk-veld canvas'), g = c.getContext('2d'); const d = g.getImageData(c.width / 2 | 0, c.height / 2 | 0, 1, 1).data; return [d[0], d[1], d[2]] }")
        check(kleur != [43, 143, 214], 'B de kaart is getekend (midden %s)' % kleur)
        ctx.close()

        # ── C t/m G ──
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'spel')
        start_spel(q, 'tanks-ui.js', {'solo': 'record:100'})
        wacht(q, "() => !!window.__tanks", 10000)
        hq = q.evaluate("() => { const s = window.__tanks.S.nieuwSpel({ kaart: 'hearth_of_wild' }); return s.gebouwen.filter(b => b.soort === 0).map(b => [b.speler, b.x, b.y, b.spawn]) }")
        blauw = [h for h in hq if h[0] == 0][0]; rood = [h for h in hq if h[0] == 1][0]
        bx, by = blauw[3]['x'], blauw[3]['y']   # de uitgang van het blauwe hoofdkwartier
        q.evaluate(OPZET, [[0, 0, bx, by], [0, 1, rood[3]['x'], rood[3]['y']]])
        wacht(q, "() => window.__tanks.klaar()", 8000)
        # C: kiezen en lopen
        tik(q, bx, by)
        check(q.evaluate("() => (window.__tanks.keuze() || {}).eenheid > 0") and 'Soldaat' in q.locator('.tk-kaartje').text_content() and '4/4' in q.locator('.tk-kaartje').text_content(), 'C tik op je soldaat: gekozen (%s)' % q.locator('.tk-kaartje').text_content())
        doel = q.evaluate("() => { const t = window.__tanks, s = t.spel(), u = s.eenheden.find(e => e.speler === 0); const r = [...t.S.bereik(s, u).values()].find(v => v.kost === 2); return [r.x, r.y] }")
        tik(q, doel[0], doel[1])
        s = q.evaluate(S)
        mijn = [u for u in s['eenheden'] if u[1] == 0][0]
        check(mijn[2:5] == [doel[0], doel[1], 2] and s['ap'][0] == 98, 'C hij liep 2 vakjes: AP van hem 2 over, de pot 98 (%s, %s)' % (mijn, s['ap']))
        # D: aanvallen (een rode soldaat ernaast)
        naast = q.evaluate("([x, y]) => { const S = window.__tanks.S, s = window.__tanks.spel(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (S.vrij(s, x + dx, y + dy)) return [x + dx, y + dy]; return null }", [bx, by])
        q.evaluate(OPZET, [[1, 0, bx, by], [0, 1, naast[0], naast[1]]])
        wacht(q, "() => window.__tanks.klaar()", 8000)
        vrijnaast = naast
        check(vrijnaast is not None, 'D een rode soldaat naast de tank')
        tik(q, bx, by); tik(q, vrijnaast[0], vrijnaast[1])
        s = q.evaluate(S)
        check(not any(u[1] == 1 for u in s['eenheden']) and s['ap'][0] == 99, 'D tank (10) tegen soldaat (10): weg, 1 AP (%s)' % s)
        # E: innemen en maken
        mast = q.evaluate("() => { const s = window.__tanks.spel(), S = window.__tanks.S; for (const b of s.gebouwen) if (b.soort === 4 && b.speler === -1) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (S.vrij(s, b.x + dx, b.y + dy)) return [b.x, b.y, b.x + dx, b.y + dy]; return null }")
        q.evaluate(OPZET, [[0, 0, mast[2], mast[3]]])
        wacht(q, "() => window.__tanks.klaar()", 8000)
        tik(q, mast[2], mast[3]); tik(q, mast[0], mast[1])
        eigen = q.evaluate("([x, y]) => window.__tanks.S.gebouwOp(window.__tanks.spel(), x, y).speler", [mast[0], mast[1]])
        check(eigen == 0, 'E de zendmast is van blauw')
        tik(q, blauw[1], blauw[2])
        knop = q.locator('.tk-maak')
        check(knop.count() == 1 and 'Maak soldaat · 40 AP' in knop.text_content() and knop.is_enabled(), 'E tik op je hoofdkwartier: "Maak soldaat · 40 AP"')
        voor = q.evaluate(S)['ap'][0]
        knop.click(); wacht(q, "() => !window.__tanks.bezig()", 5000)
        s = q.evaluate(S)
        check(s['ap'][0] == voor - 40 and any(u[2] == bx and u[3] == by and u[1] == 0 for u in s['eenheden']), 'E een nieuwe soldaat bij de uitgang, 40 AP eraf (%s → %s)' % (voor, s['ap'][0]))
        # F: schuiven, zoomen, einde beurt
        c0 = q.evaluate("() => ({ ...window.__tanks.cam() })")
        vak = q.locator('.tk-veld canvas').bounding_box()
        q.mouse.move(vak['x'] + 200, vak['y'] + 200); q.mouse.down(); q.mouse.move(vak['x'] + 120, vak['y'] + 150, steps=5); q.mouse.up()
        c1 = q.evaluate("() => ({ ...window.__tanks.cam() })")
        check(abs(c1['x'] - c0['x']) > 20, 'F schuiven met je vinger (%s → %s)' % (c0['x'], c1['x']))
        q.locator('.tk-in').click()
        check(q.evaluate("() => window.__tanks.cam().z") > c1['z'], 'F + zoomt in')
        q.locator('.tk-einde').click()
        check(wacht(q, "() => { const s = window.__tanks.spel(); return s.speler === 0 && s.beurt === 2 && !window.__tanks.bezig() }", 30000), 'F na Einde beurt speelt de computer, dan beurt 2 voor jou')
        # G: winnen
        q.evaluate(OPZET, [[0, 0, rood[3]['x'], rood[3]['y']]])
        wacht(q, "() => window.__tanks.klaar()", 8000)
        tik(q, rood[3]['x'], rood[3]['y']); tik(q, rood[1], rood[2])
        check(wacht(q, "() => window.__tanks.voorbij()", 4000), 'G het hoofdkwartier van rood ingenomen')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.tk-laag')).display !== 'none'", 5000) and 'Gewonnen' in laag(q) and 'punten' not in laag(q), 'G %s' % laag(q))
        # 25 dec 2026: het scorebord telt winnen per niveau (CLAUDE.md), niet meer punten
        sc = q.evaluate("() => [window.__scores, window.__uitslag]")
        check(sc[0] == [] and sc[1] == [['winst', 'normaal']], 'G één keer "gewonnen op normaal" naar het scorebord (%s)' % sc)
        q.locator('.tk-laag button').first.click()
        check('Kies een kaart' in laag(q), 'G ↻ Nieuw spel: kaart kiezen')
        # H: bewaard
        q.locator('.tk-laag button[data-keus=kaart-split]').click(); q.locator('.tk-laag button[data-keus=normaal]').click()
        wacht(q, "() => window.__tanks.klaar() && window.__tanks.spel().kaart === 'split'", 8000)
        q2 = lege_spelpagina(ctx, 'weer')
        start_spel(q2, 'tanks-ui.js', {'solo': 'record:100'})
        wacht(q2, "() => !!window.__tanks", 10000)
        check(q2.locator('.tk-laag button[data-keus=verder]').count() == 1 and 'Gesplitst' in q2.locator('.tk-laag button[data-keus=verder]').text_content(), 'H opnieuw openen: "Verder spelen" (Gesplitst)')
        q2.locator('.tk-laag button[data-keus=verder]').click()
        check(wacht(q2, "() => window.__tanks.klaar() && window.__tanks.spel().kaart === 'split'", 8000), 'H verder op dezelfde kaart')
        q2.close()
        q.locator('.tk-menu').click()
        q.locator('.tk-laag button', has_text='Spelregels').click()
        check('P1X' in laag(q) and 'hoofdkwartier' in laag(q), 'H ⚙️ → spelregels met de maker')
        ctx.close()

        # ── H ── Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=tanks&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__tanks", 10000)
        check('Choose a map' in laag(q) and 'Crossroad' in q.locator('.tk-laag button[data-keus=kaart-crossroad]').text_content(), 'H Engels: %s' % laag(q)[:60])
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=tanks] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=tanks] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/w84death/Tanks-of-Freedom', 'H Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
