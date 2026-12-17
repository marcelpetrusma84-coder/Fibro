# proef460 (17 dec 2026, Marcel: "de radar is een apparaat, het omhulsel moet er als een echt apparaat uitzien"):
# de Geomon-radar zit in Marcels eigen apparaat (geomonradarscherm.js v18, assets/geomon/radar-toestel.webp).
#  A. het apparaat staat er: het plaatje is geladen, de kaart zit achter het ronde glas en de informatie op het schermpje
#  B. de knoppen op het apparaat (sluiten, kompas, muziek, radar uit) zijn te tikken: niets ligt eroverheen
#  C. de meter en de lampjes: zonder signaal in rust, met een gekozen signaal wijst de meter en gaan er lampjes aan
#  D. het hele apparaat past op het scherm: een kleine telefoon (360 x 640), een grote (412 x 915) en liggend
#  E. geen paginafouten
#  v19 (17 dec 2026, Marcel: "maak de knoppen die je kan gebruiken duidelijker"): bij B ook: elke knop heeft een knopkop met
#  een symbool en een naamplaatje, en de muziekknop krijgt een ander symbool als je hem uitzet
# Op de oude versie mislukt A al (er is geen apparaat).
# python3 -I proef460.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OPEN = r"""async (kies) => {
  const R = await import('./geomonradarscherm.js?v=1')
  const la = 52.1, lo = 5.1
  const wereld = { gebied: () => 'stad', veilig: () => true, wegen: () => [], gebouwenKlaar: () => true, gebouwen: () => [] }
  document.querySelector('.gmr')?.remove()
  window.__radar = R.openRadarScherm({ wereld, weerOphalen: async () => null, muziek: true, opUit: () => {}, opAutomaat: () => {}, bron: 'OpenStreetMap' })
  window.__radar.werkBij({ pos: { lat: la, lon: lo }, gebied: 'stad', automaten: [],
    signalen: [{ id: 1, soort: 'geomon', lat: la + 0.0003, lon: lo }] })
  if (kies) window.__radar.kies(1)
  await new Promise(z => setTimeout(z, 300))
  return true
}"""

TOESTEL = r"""async () => {
  const t = document.querySelector('.gmr-toestel'), k = t?.querySelector('.gmr-kast')
  if (k && !k.complete) await new Promise(z => { k.onload = k.onerror = z })
  const r = t?.getBoundingClientRect(), rond = t?.querySelector('.gmr-rond')?.getBoundingClientRect()
  return { er: !!t, plaatje: !!k && k.naturalWidth > 0, rondIn: !!rond && rond.left >= r.left && rond.right <= r.right + 0.5 && rond.top >= r.top,
    rondMidden: rond ? [(rond.left + rond.width / 2 - r.left) / r.width, (rond.top + rond.height / 2 - r.top) / r.height] : null,
    lcd: !!t?.querySelector('.gmr-lcd .gmr-status') && !!t?.querySelector('.gmr-lcd .gmr-paneel'),
    past: !!r && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, breed: r?.width }
}"""

KNOPPEN = r"""() => ['sluit', 'draai', 'muziek', 'uit'].map(k => {
  const e = document.querySelector('.gmr [data-knop=' + k + ']'), r = e.getBoundingClientRect()
  const x = r.left + r.width / 2, y = r.top + r.height / 2
  return [k, document.elementFromPoint(x, y) === e, r.width >= 20, x > 0 && x < innerWidth && y > 0 && y < innerHeight]
})"""

METER = r"""() => { const t = document.querySelector('.gmr-toestel')
  return { wijzer: t.style.getPropertyValue('--wijzer'), sterk: t.dataset.sterk, actief: t.dataset.actief,
    aan: [...t.querySelectorAll('.gmr-led')].filter(l => getComputedStyle(l).backgroundImage.includes('255, 255, 255')).length } }"""

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=360, hoog=640)
    pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'over.html')

    # ── A ── het apparaat
    pg.evaluate(OPEN, False)
    t = pg.evaluate(TOESTEL)
    check(t['er'] and t['plaatje'], 'A: het apparaat staat er, met Marcels plaatje (%s)' % t)
    check(t['rondIn'] and abs(t['rondMidden'][0] - 0.5) < 0.02 and abs(t['rondMidden'][1] - 0.395) < 0.02, 'A: de kaart zit achter het ronde glas (%s)' % t['rondMidden'])
    check(t['lcd'], 'A: status en paneel staan op het schermpje')

    # ── B ── knoppen op het apparaat
    kn = pg.evaluate(KNOPPEN)
    check(all(k[1] and k[2] and k[3] for k in kn), 'B: alle knoppen zijn te tikken (%s)' % kn)
    pg.click('.gmr [data-knop=draai]')
    check(pg.get_attribute('.gmr [data-knop=draai]', 'aria-pressed') == 'false', 'B: kompasknop werkt (noord boven)')
    kop = pg.evaluate(r"""() => ['sluit', 'draai', 'muziek', 'uit'].map(k => { const e = document.querySelector('.gmr [data-knop=' + k + ']')
      return [k, e.dataset.label || '', e.style.getPropertyValue('--icoon').includes('svg'), getComputedStyle(e, '::after').content] })""")
    check(all(k[1] and k[2] and k[1] in k[3] for k in kop), 'B: elke knop heeft een symbool en een naamplaatje (%s)' % [(k[0], k[1], k[2]) for k in kop])
    m_voor = pg.evaluate("() => document.querySelector('.gmr [data-knop=muziek]').style.getPropertyValue('--icoon')")
    pg.click('.gmr [data-knop=muziek]')
    m_na = pg.evaluate("() => document.querySelector('.gmr [data-knop=muziek]').style.getPropertyValue('--icoon')")
    check(m_voor != m_na, 'B: de muziekknop toont of de muziek aan of uit staat')
    pg.click('.gmr [data-knop=muziek]')
    pg.click('.gmr [data-knop=draai]')

    # ── C ── meter en lampjes
    m0 = pg.evaluate(METER)
    check(m0['wijzer'] == '-55deg' and m0['sterk'] == '0' and m0['actief'] == '1', 'C: zonder signaal: meter in rust (%s)' % m0)
    check(m0['aan'] == 2, 'C: bovenin branden groen (actief) en blauw (GPS) (%s)' % m0['aan'])
    pg.click('.gmr-marker[data-signaal]', force=True)
    m1 = pg.evaluate(METER)
    check(m1['wijzer'] != '-55deg' and m1['sterk'] in ('1', '2', '3'), 'C: met een signaal wijst de meter (%s)' % m1)
    check(m1['aan'] == 2 + int(m1['sterk']), 'C: de lampjes tonen de signaalsterkte (%s)' % m1)
    check(pg.locator('.gmr-lcd [data-knop=volg]').count() == 1, 'C: Volgen staat op het schermpje')

    # ── D ── past op elk scherm
    for br, ho in [(360, 640), (412, 915), (740, 360)]:
        pg.set_viewport_size({'width': br, 'height': ho})
        pg.wait_for_timeout(200)
        t = pg.evaluate(TOESTEL)
        check(t['past'] and t['breed'] > 150, 'D: het apparaat past op %d x %d (%s)' % (br, ho, t['breed']))
    pg.evaluate("() => window.__radar.sluit()")
    b.close()
klaar()
