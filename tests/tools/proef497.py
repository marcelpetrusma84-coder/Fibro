# proef497 (25 dec 2026, Marcel): de bouwstenen uit de spellen van 24 en 25 dec 2026, in een echte browser.
#  A. spellaag.js: een laag met titel, tekst en knoppen (klein onderschrift, data-keus, licht), een extra vak, sluiten;
#     "Tegen wie?" (makkelijk, normaal, moeilijk, samen, terug) en "Beurt voor …" (pas verder na "Ik ben er");
#     zonder eigen laag maakt hij er zelf een (met de Stekky-kleuren)
#  B. canvasmaat.js: is het vak bij het begin maar een paar pixels hoog (zoals op een iPhone), dan neemt hij de hoogte
#     van het venster; wordt het vak groter, dan krijgt het spel de nieuwe maat; zetCanvas maakt het canvas scherp
#  C. beurtnet.js in het beurtspel-sjabloon (sjabloon-beurtspel-ui.js), twee telefoons op één spelkanaal: een zet komt
#     bij de ander aan; wie later binnenkomt, vraagt de stand op en loopt gelijk; tot het eind spelen; ↻ Opnieuw bij allebei
#  D. potje.js: bewaren en terugkrijgen in localStorage
# Op de oude versie (zonder deze bestanden) mislukt alles.
# python3 -I proef497.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

LAAG = """async () => {
  const { maakSpelLaag, kiesTegenstander, beurtDoorgeven } = await import('./spellaag.js')
  const vak = document.getElementById('spelInhoud')
  vak.innerHTML = '<div class="mijnlaag" style="position:absolute;inset:0;display:none;flex-direction:column"><h2></h2><p></p><div class="rij"></div></div>'
  const el = vak.querySelector('.mijnlaag'), gedaan = []
  const L = maakSpelLaag(el, { knopKlasse: 'mijn-knop', opKnop: () => gedaan.push('ontgrendel') })
  const extra = document.createElement('div'); extra.className = 'mijn-extra'; extra.textContent = 'levels'
  L.toon('Kop', 'Uitleg', [['Een', () => gedaan.push('een'), 'klein onder', 'een'], ['Twee', () => gedaan.push('twee'), true], { tekst: 'Drie', doe: () => gedaan.push('drie'), keus: 'drie' }], { lijst: true, extra })
  const knoppen = [...el.querySelectorAll('.rij button')]
  const a = { kop: el.querySelector('h2').textContent, tekst: el.querySelector('p').textContent, open: L.open(), knoppen: knoppen.map(b => [b.className, b.dataset.keus || '', b.textContent]),
    lijst: el.querySelector('.rij').classList.contains('lijst'), extra: !!el.querySelector('.mijn-extra') }
  knoppen[0].click()
  a.gedaan = gedaan.slice()
  L.toon('Leeg', '', [])
  a.pVerborgen = getComputedStyle(el.querySelector('p')).display === 'none'
  a.extraWeg = !el.querySelector('.mijn-extra')
  L.sluit(); a.dicht = !L.open() && getComputedStyle(el).display === 'none'
  let gekozen = null
  kiesTegenstander(L, { tekst: 'Tegen wie?', kies: n => { gekozen = n }, terug: () => { gekozen = 'terug' } })
  a.tegen = [...el.querySelectorAll('.rij button')].map(b => b.dataset.keus)
  a.tegenKlein = el.querySelector('.rij button small') && el.querySelector('.rij button small').textContent
  el.querySelector('.rij button[data-keus=moeilijk]').click(); a.gekozen = gekozen
  let verder = false
  const p = beurtDoorgeven(L, 'Rood').then(() => { verder = true })
  await new Promise(r => setTimeout(r, 50))
  a.beurt = [el.querySelector('h2').textContent, el.querySelector('p').textContent, verder]
  el.querySelector('.rij button[data-keus=ikbener]').click(); await p
  a.beurtVerder = verder && !L.open()
  // zonder eigen laag: hij maakt er zelf een
  const los = document.createElement('div'); los.style.cssText = 'position:absolute;inset:0'; vak.appendChild(los)
  const L2 = maakSpelLaag(los); L2.toon('Zelf', 'gemaakt', [['Oké', () => {}]])
  const k = los.querySelector('.sl-laag .sl-knop')
  a.zelf = [!!los.querySelector('.sl-laag'), k && getComputedStyle(k).backgroundColor, !!document.getElementById('spellaag-stijl')]
  return a
}"""

MAAT = """async () => {
  const { volgMaat, schermMaat, zetCanvas } = await import('./canvasmaat.js')
  const vak = document.getElementById('spelInhoud')
  vak.innerHTML = '<div class="vk" style="position:absolute;left:0;top:60px;width:300px;height:3px"></div>'
  const v = vak.querySelector('.vk'), maten = []
  const volger = volgMaat(v, m => maten.push([Math.round(m.breed), Math.round(m.hoog), m.dpr]))
  const eerst = maten[0]
  v.style.height = '400px'
  await new Promise(r => setTimeout(r, 300))
  const c = document.createElement('canvas'); vak.appendChild(c); const g = zetCanvas(c, 100, 50, 2)
  volger.stop(); v.style.height = '200px'
  await new Promise(r => setTimeout(r, 300))
  return { eerst, laatste: maten.at(-1), aantal: maten.length, hoogte: window.innerHeight, canvas: [c.width, c.height, !!g], los: Math.round(schermMaat(v).hoog) }
}"""

POTJE = """async () => {
  const { maakPotje } = await import('./potje.js')
  const p = maakPotje('fibro_proef497_potje', { geldig: s => !s.klaar })
  p.bewaar({ stand: [1, 2, 3], beurt: 4 })
  const terug = p.lees(), ruw = localStorage.getItem('fibro_proef497_potje')
  p.bewaar({ klaar: true }); const klaar = p.lees()
  p.wis(); const weg = localStorage.getItem('fibro_proef497_potje')
  const n = maakPotje('fibro_proef497_niveau', { ruw: true }); n.bewaar('moeilijk')
  return { terug, ruw, klaar, weg, niveau: [localStorage.getItem('fibro_proef497_niveau'), n.lees()] }
}"""

STOKJES = "() => document.querySelectorAll('.sj-stokjes span').length"
STATUS = "() => document.querySelector('.sj-status').textContent"


def pak(q, n):
    q.locator('.sj-knoppen button', has_text='Pak %d' % n).click()


try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        # ── A ──
        q = lege_spelpagina(ctx, 'laag')
        a = q.evaluate(LAAG)
        check(a['kop'] == 'Kop' and a['tekst'] == 'Uitleg' and a['open'], 'A de laag is open met titel en tekst')
        check(a['knoppen'] == [['mijn-knop', 'een', 'Eenklein onder'], ['mijn-knop licht', '', 'Twee'], ['mijn-knop', 'drie', 'Drie']], 'A knoppen: klein onderschrift, licht, data-keus (%s)' % a['knoppen'])
        check(a['lijst'] and a['extra'], 'A onder elkaar (lijst) en het extra vak')
        check(a['gedaan'] == ['ontgrendel', 'een'], 'A tik: eerst opKnop (geluid aan), dan de knop (%s)' % a['gedaan'])
        check(a['pVerborgen'] and a['extraWeg'] and a['dicht'], 'A zonder tekst geen lege regel; het extra vak gaat weer weg; sluiten')
        check(a['tegen'] == ['makkelijk', 'normaal', 'moeilijk', 'samen', 'terug'] and a['tegenKlein'] == 'Tegen de computer' and a['gekozen'] == 'moeilijk', 'A Tegen wie? (%s, %s)' % (a['tegen'], a['gekozen']))
        check(a['beurt'] == ['Beurt voor Rood', 'Geef de telefoon aan Rood.', False] and a['beurtVerder'], 'A Beurt voor Rood: pas verder na "Ik ben er" (%s)' % a['beurt'])
        check(a['zelf'][0] and a['zelf'][1] == 'rgb(139, 63, 209)' and a['zelf'][2], 'A zonder eigen laag: een eigen laag in de Stekky-kleuren (%s)' % a['zelf'])
        # ── B ──
        m = q.evaluate(MAAT)
        check(m['eerst'][0] == 300 and m['eerst'][1] >= m['hoogte'] - 60 - 2, 'B een vak van 3 pixels hoog: de hoogte van het venster (%s)' % m['eerst'])
        check(m['laatste'][:2] == [300, 400], 'B het vak wordt 400 hoog: het spel krijgt de nieuwe maat (%s)' % m['laatste'])
        check(m['canvas'] == [200, 100, True], 'B zetCanvas: scherp met dpr 2 (%s)' % m['canvas'])
        check(m['los'] == 200, 'B na stop() geen nieuwe maten meer; schermMaat los werkt (%s)' % m['los'])
        # ── D ──
        d = q.evaluate(POTJE)
        check(d['terug'] == {'stand': [1, 2, 3], 'beurt': 4} and '"beurt":4' in d['ruw'], 'D bewaren en terugkrijgen (%s)' % d['ruw'])
        check(d['klaar'] is None and d['weg'] is None, 'D geldig zegt nee bij een afgelopen potje; wis gooit het weg')
        check(d['niveau'] == ['moeilijk', 'moeilijk'], 'D gewone tekst (ruw) voor een instelling (%s)' % d['niveau'])
        q.close()
        # ── C ──
        q1 = lege_spelpagina(ctx, 'speler1'); q2 = lege_spelpagina(ctx, 'speler2')
        start_spel(q1, 'sjabloon-beurtspel-ui.js', {'kanaal': [1, 'bn497'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(q2, 'sjabloon-beurtspel-ui.js', {'kanaal': [2, 'bn497'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        check(q1.evaluate(STOKJES) == 15 and 'Jouw beurt' in q1.evaluate(STATUS) and 'Wachten op Marcel' in q2.evaluate(STATUS), 'C 15 stokjes; speler 1 begint, speler 2 wacht')
        pak(q1, 3)
        check(wacht(q2, "() => document.querySelectorAll('.sj-stokjes span').length === 12", 4000) and 'Jouw beurt' in q2.evaluate(STATUS), 'C de zet komt aan: 12 stokjes en speler 2 is aan de beurt')
        pak(q2, 2)
        check(wacht(q1, "() => document.querySelectorAll('.sj-stokjes span').length === 10", 4000), 'C en terug: 10 stokjes')
        # iemand die later binnenkomt (of een bericht miste) vraagt de stand op
        q3 = lege_spelpagina(ctx, 'later')
        start_spel(q3, 'sjabloon-beurtspel-ui.js', {'kanaal': [3, 'bn497'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        check(q3.evaluate(STOKJES) == 15, 'C wie later binnenkomt, begint bij 15')
        check(wacht(q3, "() => document.querySelectorAll('.sj-stokjes span').length === 10", 8000), 'C na het opvragen van de stand: ook 10 stokjes (vraag-stand)')
        q3.close()
        for q, n in ((q1, 3), (q2, 3), (q1, 3), (q2, 1)):
            pak(q, n); q.wait_for_timeout(150)
        check(wacht(q1, "() => document.querySelectorAll('.sj-stokjes span').length === 0", 4000), 'C tot het laatste stokje')
        check(wacht(q2, "() => document.querySelector('.sj-status').textContent.includes('Marcel wint')", 4000) and 'Jij wint' in q1.evaluate(STATUS), 'C speler 2 pakte het laatste: Marcel wint (%s / %s)' % (q1.evaluate(STATUS), q2.evaluate(STATUS)))
        q2.locator('.sj-opnieuw').click()
        check(wacht(q1, "() => document.querySelectorAll('.sj-stokjes span').length === 15", 4000) and q2.evaluate(STOKJES) == 15, 'C ↻ Opnieuw: allebei weer 15 stokjes')
        check('Jouw beurt' in q1.evaluate(STATUS), 'C en speler 1 begint weer')
        pak(q1, 1)
        check(wacht(q2, "() => document.querySelectorAll('.sj-stokjes span').length === 14", 4000), 'C het nieuwe potje loopt: 14 stokjes bij speler 2')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
