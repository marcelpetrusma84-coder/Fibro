# proef384 (2 dec 2026, Marcel): Geomon - zes automaten in Marcels eigen plaatjes (geomonwidget.js, geomon.js, geomonwinkels.js).
#  A. eten, zorg, gewoon, snack, begroeid en roestig: elk met zijn eigen plaatje, 4 vakken, het tegoed op het schermpje,
#     alles past op een telefoon van 360 bij 640; de gewone krijgt een eigen naambordje over het plaatje
#  B. de roestige: 1 munt goedkoper, maar soms zit hij vast (munten weg, niets in je tas)
#  C. met de radar (nagemaakte GPS, testkaartje): bij een tankstation de gewone of de snackautomaat; in het bos eerst
#     "automaat ± ... m" en dan de begroeide automaat; in de stad de roestige. 3 dec 2026: de gewone plek van de roestige
#     ligt vlak bij de rivier (onveilig): daar staat hij niet meer, maar op een andere plek in hetzelfde vakje
#  D. in het Engels: Snack machine, Close, Sweet
# Op de oude versie mislukt A (geen plaatjes, maar twee automaten).
# PROEF_FOTO=<map> maakt schermafbeeldingen. python3 -I proef384.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000384'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
NEP_GPS = """
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; return id },
  clearWatch(id) { delete kanalen[id] }, getCurrentPosition() {} } })
window.__gps = (lat, lon, nauw, tijd) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: nauw }, timestamp: tijd }) }
"""
M = 1 / 111194.9


def stand(**extra):
    d = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 12, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 90, 'schoon': 90}],
         'actief': 'k1', 'vrij': True, 'radar': True}
    d.update(extra)
    return d


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, st, taal='nl'):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx)
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, wie)
    pg.set_viewport_size({'width': 360, 'height': 640})
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-munt')", 15000)
    return pg


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
MUNT = "() => document.querySelector('.gmw-munt')?.textContent || ''"
BUIK = "() => document.querySelector('.gmw-meter[data-meter=buik] .gmw-vul')?.style.width"


AUTOMATEN = ['eten', 'zorg', 'gewoon', 'snack', 'begroeid', 'roestig']
BEGROEID = (52.01537834629615, 5.022448174169281)   # wild:5790,342 in het bos van het testkaartje
BIJ_RIVIER = (52.01927337472896, 5.0030463881262826)   # wild:5790,341: de gewone plek, maar vlak bij de rivier (onveilig)
ROESTIG = (52.016531709453865, 5.009465669797829)   # wild:5790,341:1, de andere plek in hetzelfde vakje (veilig; zie wildePlek in geomonwinkels.js)
FOTO = os.environ.get('PROEF_FOTO')                  # map voor schermafbeeldingen (alleen als je kijkt)


def open_automaat(pg, naam):
    if naam in ('eten', 'zorg'): pg.click('.gmw-test[data-test-automaat=%s]' % ('supermarkt' if naam == 'eten' else 'drogist'))
    else:
        for _ in range(4):   # 🏧 opent de vier andere om de beurt
            knop = '.gmw-test[data-test-automaat]:not([data-test-automaat=supermarkt]):not([data-test-automaat=drogist])'
            if pg.evaluate("s => document.querySelector(s).dataset.testAutomaat", knop) == naam: break
            pg.click(knop); pg.click('.gma-sluit')
        pg.click('.gmw-test[data-test-automaat=%s]' % naam)
    return wacht(pg, "() => !!document.querySelector('.gmo[data-automaat=%s] .gma-kast')" % naam, 3000)


def plaatje_geladen(pg):
    return pg.evaluate("""() => new Promise(ok => { const k = document.querySelector('.gma-kast'); const u = getComputedStyle(k).backgroundImage.slice(5, -2)
      const i = new Image(); i.onload = () => ok(i.naturalWidth > 100 ? u : ''); i.onerror = () => ok(''); i.src = u })""")


def past(pg):
    return pg.evaluate("""() => { const k = document.querySelector('.gma-kast').getBoundingClientRect()
      const binnen = e => { const r = e.getBoundingClientRect(); return r.left >= k.left - 1 && r.right <= k.right + 1 && r.top >= k.top - 1 && r.bottom <= k.bottom + 1 }
      const vakken = [...document.querySelectorAll('.gma-vak')]
      const koop = vakken.every(v => { const b = v.querySelector('.gma-koop').getBoundingClientRect(), r = v.getBoundingClientRect(); return b.bottom <= r.bottom + 1 && b.height >= 24 })
      return { breed: Math.round(k.width), hoog: Math.round(k.height), inBeeld: k.top >= -1 && k.bottom <= innerHeight + 1 && k.left >= 0 && k.right <= innerWidth,
        allesBinnen: [...document.querySelectorAll('.gma-kast > *')].filter(e => getComputedStyle(e).display !== 'none').every(binnen), koop } }""")


def loop(pg, van, tot, t, stap=20):
    """Nagemaakt lopen van punt van naar punt tot (in stapjes); sluit ontmoetingen."""
    import math
    d = math.hypot((tot[0] - van[0]) / M, (tot[1] - van[1]) / M * math.cos(math.radians(van[0])))
    n = max(1, int(d / stap))
    for i in range(1, n + 1):
        t += 20_000
        pg.evaluate('a => __gps(...a)', [van[0] + (tot[0] - van[0]) * i / n, van[1] + (tot[1] - van[1]) * i / n, 8, t])
        if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
        if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=koffer]')"): pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')   # 9 dec 2026: een zorgkoffer in de stad
    return t


with sync_playwright() as p:
    b = browser(p)

    # ── A ── alle zes automaten: eigen plaatje, 4 vakken, past op een telefoon van 360 bij 640
    pg = open_home(b, 'A', stand(munten=50))
    gezien = {}
    for naam in AUTOMATEN:
        check(open_automaat(pg, naam), 'A: de %s-automaat gaat open' % naam)
        url = plaatje_geladen(pg)
        check(('automaat-%s.webp' % naam) in url, 'A: %s: met het eigen plaatje (%s)' % (naam, url[-40:]))
        items = pg.evaluate("() => [...document.querySelectorAll('.gma-vak')].map(v => v.dataset.item)")
        check(len(items) == 4, 'A: %s: 4 vakken (%s)' % (naam, items))
        gezien[naam] = items
        m = past(pg)
        check(m['inBeeld'] and m['allesBinnen'] and m['koop'], 'A: %s: past in beeld en alles staat op de automaat (%s)' % (naam, m))
        check('Tegoed: 50 munten' in pg.evaluate("() => document.querySelector('.gma-tegoed').textContent"), 'A: %s: het schermpje toont je tegoed' % naam)
        if FOTO: pg.wait_for_timeout(1200); pg.screenshot(path=os.path.join(FOTO, 'automaat-%s.png' % naam))
        pg.click('.gma-sluit')
        check(wacht(pg, "() => !document.querySelector('.gmo')", 2000), 'A: %s: Sluiten werkt' % naam)
    check(gezien['eten'] == ['appel', 'koekje', 'visje', 'groentebak'] and gezien['zorg'][0] == 'pleister', 'A: eten en zorg zoals altijd')
    check('snoepje' in gezien['snack'] and 'bessen' in gezien['begroeid'], 'A: snoep in de snackautomaat, bessen in de begroeide')
    # de gewone automaat draagt op het plaatje een andere naam: die is afgedekt
    open_automaat(pg, 'gewoon')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.gma-kop')).display") != 'none', 'A: gewoon: eigen naambordje over het plaatje')
    pg.click('.gma-sluit')
    open_automaat(pg, 'eten')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.gma-kop')).display") == 'none', 'A: eten: het getekende bordje blijft zichtbaar')
    pg.click('.gma-sluit')
    pg.context.close()

    # ── B ── de roestige: 1 munt goedkoper, maar soms zit hij vast
    pg = open_home(b, 'B', stand(munten=10, tas={}))
    open_automaat(pg, 'roestig')
    check(pg.evaluate("() => document.querySelector('.gma-vak[data-item=visje] .gma-koop').textContent") == '🪙 3', 'B: Visje kost hier 3 in plaats van 4')
    pg.evaluate('() => { Math.random = () => 0.1 }')
    pg.click('.gma-vak[data-item=visje] .gma-koop')
    check(wacht(pg, "() => document.querySelector('.gma-tekst').textContent.includes('zit vast')", 2000), 'B: pech: hij zit vast (%s)' % pg.evaluate("() => document.querySelector('.gma-tekst').textContent"))
    st = pg.evaluate(ST)
    check(st['munten'] == 7 and not st.get('tas', {}).get('visje'), 'B: munten weg, geen visje (%s)' % st)
    pg.evaluate('() => { Math.random = () => 0.9 }')
    pg.click('.gma-vak[data-item=visje] .gma-koop')
    check(wacht(pg, "() => document.querySelector('.gma-tekst').textContent.includes('in je tas')", 2000), 'B: nu wel: Visje zit in je tas')
    st = pg.evaluate(ST)
    check(st['munten'] == 4 and st['tas'].get('visje') == 1, 'B: 3 munten, 1 visje (%s)' % st)
    check(pg.evaluate("() => document.querySelector('.gma-vak[data-item=visje] .gma-tas').textContent") == '×1', 'B: ×1 op het vakje')
    pg.click('.gma-sluit')
    pg.context.close()

    # ── C ── met de radar: tankstation, en de automaten die zomaar ergens staan
    pg = open_home(b, 'C', stand(munten=10))
    t = loop(pg, (52.0120 - 150 * M, 5.0040), (52.0120, 5.0040), 1_000_000)
    check(wacht(pg, "() => ['gewoon', 'snack'].includes(document.querySelector('.gmw-automaat')?.dataset.automaat)", 3000)
          and pg.evaluate("() => document.querySelector('.gmw-automaat').dataset.winkel") == 'tankstation',
          'C: bij het tankstation: de gewone of de snackautomaat (%s)' % pg.evaluate("() => document.querySelector('.gmw-automaat')?.dataset.automaat"))
    welke = pg.evaluate("() => document.querySelector('.gmw-automaat').dataset.automaat")
    pg.click('.gmw-automaat')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.automaat === '%s'" % welke, 2000), 'C: de knop opent die automaat')
    pg.click('.gma-sluit')
    # naar het bos: eerst "in de buurt", dan de begroeide automaat
    start = (BEGROEID[0] - 220 * M, BEGROEID[1])
    t = loop(pg, (52.0120, 5.0040), start, t, stap=60)
    t = loop(pg, start, (BEGROEID[0] - 150 * M, BEGROEID[1]), t)
    info = pg.evaluate("() => document.querySelector('.gmw-info')?.textContent || ''")
    check('automaat ±' in info and not pg.evaluate("() => !!document.querySelector('.gmw-automaat')"), 'C: 150 m ervoor: "automaat ± ... m" (%s)' % info)
    t = loop(pg, (BEGROEID[0] - 150 * M, BEGROEID[1]), BEGROEID, t)
    check(wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.automaat === 'begroeid'", 3000), 'C: in het bos: 🌿 de begroeide automaat')
    check(pg.evaluate("() => document.querySelector('.gmw-automaat').dataset.winkel") == 'wild', 'C: hij staat er zomaar')
    # naar de stad: bij de rivier staat hij niet (te gevaarlijk), wel op de veilige plek
    t = loop(pg, BEGROEID, BIJ_RIVIER, t, stap=60)
    t = loop(pg, (BIJ_RIVIER[0] - 100 * M, BIJ_RIVIER[1]), BIJ_RIVIER, t)
    pg.wait_for_timeout(600)
    check(not pg.evaluate("() => !!document.querySelector('.gmw-automaat')"), 'C: vlak bij de rivier staat geen automaat (onveilig)')
    t = loop(pg, BIJ_RIVIER, ROESTIG, t, stap=40)
    t = loop(pg, (ROESTIG[0] - 100 * M, ROESTIG[1]), ROESTIG, t)
    check(wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.automaat === 'roestig'", 3000), 'C: in de stad: 🔩 de roestige automaat (%s)' % pg.evaluate("() => document.querySelector('.gmw-automaat')?.dataset.automaat"))
    pg.click('.gmw-automaat')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.automaat === 'roestig'", 2000), 'C: hij gaat open')
    pg.click('.gma-sluit')
    pg.context.close()

    # ── D ── in het Engels: de bordjes en Sluiten worden afgedekt met Engelse tekst
    pg = open_home(b, 'D', stand(munten=10), taal='en')
    open_automaat(pg, 'snack')
    check('Snack machine' in pg.evaluate("() => document.querySelector('.gma-kop').textContent")
          and pg.evaluate("() => getComputedStyle(document.querySelector('.gma-kop')).display") != 'none', 'D: Snack machine')
    check(pg.evaluate("() => document.querySelector('.gma-sluit').textContent") == 'Close'
          and pg.evaluate("() => getComputedStyle(document.querySelector('.gma-sluit')).color") != 'rgba(0, 0, 0, 0)', 'D: Close is te lezen')
    check('Balance: 10' in pg.evaluate("() => document.querySelector('.gma-tegoed').textContent") or '10' in pg.evaluate("() => document.querySelector('.gma-tegoed').textContent"), 'D: tegoed')
    check(pg.evaluate("() => document.querySelector('.gma-vak[data-item=snoepje] .gma-naam').textContent") == 'Sweet', 'D: Sweet')
    if FOTO: pg.wait_for_timeout(1200); pg.screenshot(path=os.path.join(FOTO, 'automaat-snack-en.png'))
    pg.click('.gma-sluit')
    pg.context.close()
    b.close()

klaar()
