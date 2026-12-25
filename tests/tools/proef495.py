# proef495 (25 dec 2026, Marcel): OpenDuelyst (duelyst-ui.js op de regels in duelyst.js, plaatjes van OpenDuelyst, CC0).
#  A. het spel start via spel.html (demo): kies je deck (6 kant-en-klare decks en Mijn decks), dan "tegen wie?"
#  B. omruilen: 2 kaarten aantikken en omruilen; past op 360 x 640 (veld onder het ☰-menu, hand en knoppen onderin)
#  C. een kaart spelen: tik op een minion in je hand, de vakjes naast je generaal lichten op, tik er een aan
#  D. lopen en aanvallen met een eenheid; de ander slaat terug; vervangen (een keer per beurt)
#  E. Einde beurt: de computer speelt, dan ben jij weer; een spreuk en de bloedspreuk
#  F. de generaal van de ander verslaan = gewonnen, punten één keer naar het scorebord; ↻ = leger kiezen
#  G. samen op één telefoon: "Beurt voor Speler 2"; bewaren ("Verder spelen"); ⚙️ → spelregels; Engels; de maker in de Store
#  H. (stap 2, 25 dec 2026) Mijn decks: een nieuw deck bouwen (leger, generaal, kaarten erbij, Vul aan, Bewaar) en ermee
#     spelen; een openingszet met een doel (Arclyte Sentinel); schaduwkruip
# python3 -I proef495.py <map>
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
S = "() => { const t = window.__duelyst, s = t.spel(); return { aan: s.aan, beurt: s.beurt, mana: s.spelers.map(p => p.mana), hand: s.spelers.map(p => p.hand.slice()), eenheden: s.eenheden.map(e => [e.kaart, e.speler, e.x, e.y, t.S.leven(s, e)]), winnaar: s.winnaar } }"
# Een eigen stand: alleen de twee generaals en wat de test neerzet, speler 1 aan zet met 9 mana.
OPZET = """([legers, eenheden, hand]) => { const t = window.__duelyst, S = t.S
  const s = S.nieuwSpel({ legers, niveau: 'normaal', computer: [false, true], zaad: 7 })
  S.omruilen(s, 0, []); S.omruilen(s, 1, []); S.gebeurtenissen(s)
  for (const [kaart, speler, x, y] of eenheden) s.eenheden.push({ id: ++s.volgnr, kaart, speler, x, y, schade: 0, mods: [], gedispeld: false, generaal: false, moe: false, zetten: 0, aanvallen: 0, verdoofd: 0 })
  s.spelers[0].hand = hand; s.spelers[0].mana = s.spelers[0].maxMana = 9; s.arena = 2
  return t.laad(s) }"""

UID = 'aaaaaaaa-0000-4000-8000-000000000495'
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
        q.goto(BASIS + 'spel.html?spel=duelyst&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__duelyst", 10000), 'A het spel is er')
        check('Kies je deck' in laag(q) and q.locator('.du-laag button[data-keus^=leger-]').count() == 6 and q.locator('.du-laag button[data-keus=decks]').count() == 1, 'A 6 kant-en-klare decks en Mijn decks (%s)' % laag(q)[:40])
        q.locator('.du-laag button[data-keus=leger-4]').click()
        keuzes = q.evaluate("() => [...document.querySelectorAll('.du-laag button[data-keus]')].map(b => b.dataset.keus)")
        check(keuzes == ['makkelijk', 'normaal', 'moeilijk', 'samen', 'terug'] and 'Tegen wie?' in laag(q), 'A tegen wie: %s' % keuzes)
        q.locator('.du-laag button[data-keus=makkelijk]').click()
        # ── B ── omruilen
        check(wacht(q, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 8000) and 'Ruil kaarten om' in laag(q), 'B omruilen: 5 kaarten (%s)' % laag(q)[:30])
        voor = q.evaluate("() => window.__duelyst.spel().spelers[0].hand.slice()")
        q.locator('.du-om .du-kaart').nth(0).click(); q.locator('.du-om .du-kaart').nth(1).click(); q.locator('.du-om .du-kaart').nth(2).click()
        knop = q.locator('.du-laag .rij button').first
        check('Omruilen (2)' in knop.text_content() and q.locator('.du-om .du-kaart.weg').count() == 2, 'B maximaal 2 kaarten omruilen (%s)' % knop.text_content())
        knop.click()
        check(wacht(q, "() => window.__duelyst.spel().fase === 'spel' && !window.__duelyst.bezig()", 8000) and laag(q) == '', 'B het spel begint')
        s = q.evaluate(S)
        check(s['aan'] == 0 and s['mana'] == [2, 3] and len(s['hand'][0]) == 5 and s['hand'][0][:3] == voor[2:], 'B 2 mana tegen 3, de laatste 3 kaarten gebleven (%s)' % s['mana'])
        d = q.evaluate("() => { const s = window.__duelyst.spel(); return [s.spelers[0].leger, s.spelers[0].deck.length + s.spelers[0].hand.length] }")
        check(d == [4, 39], 'B het kant-en-klare Abyssian-deck: 39 kaarten (%s)' % d)
        q.wait_for_timeout(400)
        kop = q.locator('.du-kop').text_content()
        check('Jij' in kop and 'Computer' in kop and '25' in kop, 'B de kop: %s' % kop)
        ctx.close()

        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'klein')
        start_spel(q, 'duelyst-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__duelyst", 10000)
        q.evaluate(OPZET, [[1, 3], [], ['faction1_windbladeadept']])
        rustig(q)
        v = q.locator('.du-veld').bounding_box(); e = q.locator('.du-einde').bounding_box(); k = q.locator('.du-kaart').first.bounding_box()
        check(v['y'] >= 56 and v['height'] > 220 and e['y'] + e['height'] <= 640.5 and e['height'] >= 48 and k['height'] >= 60 and e['x'] + e['width'] <= 360.5, 'B past op 360 x 640 (veld %s, knop %s)' % (v, e))
        kleur = q.evaluate("() => { const c = document.querySelector('.du-veld canvas'), g = c.getContext('2d'); const d = g.getImageData(c.width / 2 | 0, c.height / 2 | 0, 1, 1).data; return [d[0], d[1], d[2]] }")
        check(kleur != [13, 6, 32], 'B de arena is getekend (%s)' % kleur)
        # ── C ── een kaart spelen
        q.locator('.du-kaart').first.click()
        check('Windblade Adept' in q.locator('.du-info').text_content() and 'IJver' in q.locator('.du-info').text_content(), 'C tik op een kaart: de uitleg (%s)' % q.locator('.du-info').text_content()[:60])
        tik(q, 4, 2)
        s = q.evaluate(S)
        check(len(s['hand'][0]) == 1 and len(s['eenheden']) == 2, 'C niet ver weg van je eenheden')
        q.locator('.du-kaart').first.click()
        tik(q, 1, 1)
        s = q.evaluate(S)
        check(['faction1_windbladeadept', 0, 1, 1, 3] in s['eenheden'] and s['mana'][0] == 7 and s['hand'][0] == [], 'C de Adept staat naast de generaal, 2 mana eraf (%s)' % s['mana'])
        ctx.close()

        # ── D t/m F ──
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'spel')
        start_spel(q, 'duelyst-ui.js', {'solo': 'record:100'})
        wacht(q, "() => !!window.__duelyst", 10000)
        q.evaluate("() => { window.__duelystSnel = true }")
        q.evaluate(OPZET, [[2, 5], [['neutral_bloodshardgolem', 0, 2, 2], ['neutral_hailstonegolem', 1, 5, 2]], ['spell_phoenixfire', 'spell_truestrike', 'neutral_necroseer']])
        rustig(q)
        tik(q, 2, 2)
        check(q.evaluate("() => (window.__duelyst.keuze() || {}).soort") == 'eenheid' and 'Bloodshard Golem' in q.locator('.du-info').text_content(), 'D tik op je golem: gekozen')
        tik(q, 4, 2)
        s = q.evaluate(S)
        check(['neutral_bloodshardgolem', 0, 4, 2, 3] in s['eenheden'], 'D hij liep 2 vakjes')
        tik(q, 4, 2); tik(q, 5, 2)
        s = q.evaluate(S)
        check(['neutral_hailstonegolem', 1, 5, 2, 2] in s['eenheden'] and not any(x[0] == 'neutral_bloodshardgolem' for x in s['eenheden']), 'D aanval: 4 schade, en de Hailstone slaat terug (de golem is weg)')
        # vervangen
        q.locator('.du-kaart').nth(2).click()
        voor = q.evaluate(S)['hand'][0]
        q.locator('.du-vervang').click(); rustig(q)
        na = q.evaluate(S)['hand'][0]
        check(len(na) == 3 and na[:2] == voor[:2] and q.evaluate("() => window.__duelyst.spel().spelers[0].vervangen") == 1, 'D vervangen: een andere kaart (%s → %s)' % (voor[2], na[2]))
        q.locator('.du-kaart').nth(2).click()
        check(q.locator('.du-vervang').is_disabled(), 'D maar een keer per beurt')
        # spreuk: Phoenix Fire op de Hailstone
        q.locator('.du-kaart').nth(0).click(); tik(q, 5, 2)
        s = q.evaluate(S)
        check(not any(x[0] == 'neutral_hailstonegolem' for x in s['eenheden']) and s['mana'][0] == 7, 'E Phoenix Fire: 3 schade, de Hailstone is weg')
        # ── E ── einde beurt: de computer
        q.locator('.du-einde').click()
        check(wacht(q, "() => { const s = window.__duelyst.spel(); return s.aan === 0 && s.beurt === 2 && !window.__duelyst.bezig() }", 30000), 'E na Einde beurt speelt de computer, dan ben jij weer')
        # bloedspreuk (Kaleos: Blink) na een paar beurten
        q.evaluate(OPZET, [[5, 2], [['neutral_bloodshardgolem', 0, 1, 1]], []])
        rustig(q)
        q.evaluate("() => { const s = window.__duelyst.spel(); s.spelers[0].bloedKlaar = true }")
        q.locator('.du-bloed').click()
        check('Overload' in q.locator('.du-info').text_content(), 'E de bloedspreuk van Vaath: Overload')
        tik(q, 3, 3)
        s = q.evaluate("() => { const t = window.__duelyst, s = t.spel(); return [t.S.aanval(s, s.eenheden.find(e => e.generaal && e.speler === 0)), s.spelers[0].bloedKlaar, s.spelers[0].mana] }")
        check(s == [3, False, 8], 'E Overload: de generaal +1 aanval, 1 mana (%s)' % s)
        # ── F ── winnen
        q.evaluate(OPZET, [[1, 4], [['neutral_stormmetalgolem', 0, 7, 1]], []])
        rustig(q)
        q.evaluate("() => { const s = window.__duelyst.spel(); s.eenheden.find(e => e.generaal && e.speler === 1).schade = 20 }")
        tik(q, 7, 1); tik(q, 8, 2)
        check(wacht(q, "() => window.__duelyst.voorbij()", 5000), 'F de generaal van de ander verslagen')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.du-laag')).display !== 'none'", 6000) and 'Gewonnen' in laag(q) and 'punten' not in laag(q), 'F %s' % laag(q))
        # 25 dec 2026: het scorebord telt winnen per niveau (CLAUDE.md), niet meer punten
        sc = q.evaluate("() => [window.__scores, window.__uitslag, window.__duelyst.spel().niveau]")
        check(sc[0] == [] and sc[1] == [['winst', sc[2]]], 'F één keer "gewonnen" met het niveau naar het scorebord (%s)' % sc)
        q.locator('.du-laag button').first.click()
        check('Kies je deck' in laag(q), 'F ↻ Nieuw spel: deck kiezen')
        # ── G ── samen op één telefoon, bewaren
        q.locator('.du-laag button[data-keus=leger-6]').click(); q.locator('.du-laag button[data-keus=samen]').click()
        check('Speler 2: kies je deck' in laag(q) and q.locator('.du-laag button[data-keus=decks]').count() == 0, 'G samen: speler 2 kiest ook een deck')
        q.locator('.du-laag button[data-keus=leger-3]').click()
        check(wacht(q, "() => document.querySelector('.du-laag h2').textContent.includes('Beurt voor Speler 1')", 5000), 'G "Beurt voor Speler 1": eerst de telefoon doorgeven')
        q.locator('.du-laag .rij button').first.click()
        check('Speler 1: Ruil kaarten om' in laag(q), 'G speler 1 ruilt om')
        q.locator('.du-laag button[data-keus=houden]').click()
        check(wacht(q, "() => document.querySelector('.du-laag h2').textContent.includes('Beurt voor Speler 2')", 5000), 'G dan speler 2')
        q.locator('.du-laag .rij button').first.click(); q.locator('.du-laag button[data-keus=houden]').click()
        wacht(q, "() => document.querySelector('.du-laag h2').textContent.includes('Beurt voor Speler 1')", 5000)
        q.locator('.du-laag .rij button').first.click(); rustig(q)
        s = q.evaluate("() => { const s = window.__duelyst.spel(); return [s.fase, s.aan, s.computer, s.spelers.map(p => p.leger)] }")
        check(s == ['spel', 0, [False, False], [6, 3]], 'G samen: Vanar tegen Vetruvian, speler 1 begint (%s)' % s)
        q.locator('.du-einde').click()
        check(wacht(q, "() => document.querySelector('.du-laag h2').textContent.includes('Beurt voor Speler 2')", 5000), 'G na Einde beurt: de telefoon naar speler 2')
        q2 = lege_spelpagina(ctx, 'weer')
        start_spel(q2, 'duelyst-ui.js', {'solo': 'record:100'})
        wacht(q2, "() => !!window.__duelyst", 10000)
        knop = q2.locator('.du-laag button[data-keus=verder]')
        check(knop.count() == 1 and 'Vanar' in knop.text_content(), 'G opnieuw openen: "Verder spelen"')
        knop.click()
        check(wacht(q2, "() => document.querySelector('.du-laag h2').textContent.includes('Beurt voor Speler 2')", 5000), 'G verder waar je was')
        q2.close()
        q.locator('.du-laag .rij button').first.click(); rustig(q)
        q.locator('.du-menu').click()
        q.locator('.du-laag button', has_text='Spelregels').click()
        check('Counterplay' in laag(q) and 'mana' in laag(q) and 'Provoceer' in laag(q), 'G ⚙️ → spelregels met de maker')
        ctx.close()

        # ── H ── Mijn decks
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'decks')
        start_spel(q, 'duelyst-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__duelyst", 10000)
        q.locator('.du-laag button[data-keus=decks]').click()
        check(wacht(q, "() => document.querySelector('.dd h2') && document.querySelector('.dd h2').textContent.includes('Mijn decks')", 4000), 'H Mijn decks: de lijst')
        q.locator('.dd button[data-keus=nieuw]').click()
        q.locator('.dd button[data-keus=leger-6]').click()
        check(q.locator('.dd button[data-keus^=generaal-]').count() == 3, 'H drie generaals om uit te kiezen')
        q.locator('.dd button[data-keus=generaal-faction6_altgeneral]').click()
        check(wacht(q, "() => document.querySelectorAll('.dd .dd-kaart').length > 100", 4000), 'H alle kaarten van Vanar en neutraal (%d)' % q.locator('.dd .dd-kaart').count())
        n = q.evaluate("() => [...document.querySelectorAll('.dd .dd-kaart')].map(b => b.dataset.id).filter(id => id.startsWith('faction') && !id.startsWith('faction6')).length")
        check(n == 0, 'H geen kaarten van andere legers')
        q.locator('.dd .dd-kaart[data-id=spell_flashfreeze]').click()
        check('Flash Freeze' in q.locator('.dd-info').text_content(), 'H tik op een kaart: de uitleg')
        q.locator('.dd button[data-keus=erbij]').click(); q.locator('.dd button[data-keus=erbij]').click(); q.locator('.dd button[data-keus=erbij]').click()
        check(q.locator('.dd button[data-keus=erbij]').is_disabled() and '3×' in q.locator('.dd .dd-kaart[data-id=spell_flashfreeze]').text_content(), 'H max 3 dezelfde')
        q.locator('.dd button[data-keus=mana-2]').click()
        check(q.evaluate("() => [...document.querySelectorAll('.dd .dd-kaart')].every(b => window.__duelyst.S.KAARTEN[b.dataset.id].mana === 2)"), 'H filter: alleen kaarten van 2 mana')
        q.locator('.dd button[data-keus=vul]').click()
        check('Klaar om te spelen' in q.locator('.dd-stand').text_content(), 'H Vul aan: het deck is klaar (%s)' % q.locator('.dd-stand').text_content())
        q.locator('.dd-naam').fill('IJsdeck')
        q.locator('.dd button[data-keus=bewaar]').click()
        decks = q.evaluate("() => JSON.parse(localStorage.getItem('fibro_duelyst_decks'))")
        check(len(decks) == 1 and decks[0]['naam'] == 'IJsdeck' and decks[0]['generaal'] == 'faction6_altgeneral' and len(decks[0]['kaarten']) == 39 and decks[0]['kaarten'].count('spell_flashfreeze') == 3, 'H bewaard: IJsdeck met Kara en 39 kaarten')
        q.locator('.dd button[data-keus=terug]').click()
        check('IJsdeck' in q.locator('.dd').text_content() and '✅' in q.locator('.dd').text_content(), 'H in de lijst, klaar om te spelen')
        q.locator('.dd button[data-keus=terug]').click()
        knop = q.locator('.du-laag button[data-keus=deck-0]')
        check(knop.count() == 1 and 'IJsdeck' in knop.text_content(), 'H je eigen deck staat bij Kies je deck')
        knop.click(); q.locator('.du-laag button[data-keus=makkelijk]').click()
        wacht(q, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 8000)
        q.locator('.du-laag button[data-keus=houden]').click(); rustig(q)
        s = q.evaluate("() => { const s = window.__duelyst.spel(); return [s.spelers[0].generaal, s.spelers[0].deck.length + s.spelers[0].hand.length] }")
        check(s == ['faction6_altgeneral', 39], 'H spelen met je eigen deck (%s)' % s)
        # openingszet met een doel en schaduwkruip
        q.evaluate("() => { window.__duelystSnel = true }")
        q.evaluate(OPZET, [[1, 4], [['neutral_hailstonegolem', 1, 2, 1]], ['faction1_arclytesentinel']])
        rustig(q)
        q.locator('.du-kaart').first.click(); tik(q, 1, 1)
        check(q.evaluate("() => !!(window.__duelyst.keuze() || {}).gambit") and 'openingszet' in q.locator('.du-melding').text_content(), 'H Arclyte Sentinel: eerst het vakje, dan vraagt hij om een doel')
        tik(q, 2, 1)
        s = q.evaluate(S)
        check(['faction1_arclytesentinel', 0, 1, 1, 4] in s['eenheden'] and ['neutral_hailstonegolem', 1, 2, 1, 4] in s['eenheden'], 'H de golem ernaast kreeg +2/-2 (%s)' % s['eenheden'])
        q.evaluate("() => { const s = window.__duelyst.spel(); s.kruip.push({ x: 6, y: 4, speler: 1 }) }")
        q.wait_for_timeout(200)
        kleur = q.evaluate("([x, y]) => { const c = document.querySelector('.du-veld canvas'), r = c.getBoundingClientRect(), p = window.__duelyst.scherm(x, y), d = c.getContext('2d').getImageData((p.x - r.left) * c.width / r.width | 0, (p.y - r.top) * c.height / r.height | 0, 1, 1).data; return [d[0], d[1], d[2]] }", [6, 4])
        check(kleur[2] > kleur[1], 'H schaduwkruip is paars getekend (%s)' % kleur)
        ctx.close()

        # Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=duelyst&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__duelyst", 10000)
        check('Choose your deck' in laag(q) and 'Swift assassins' in q.locator('.du-laag button[data-keus=leger-2]').text_content(), 'G Engels: %s' % laag(q)[:40])
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=duelyst] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=duelyst] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op OpenDuelyst van Counterplay Games (CC0-licentie).' in bron[0] and bron[1] == 'https://github.com/open-duelyst/duelyst', 'G Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
