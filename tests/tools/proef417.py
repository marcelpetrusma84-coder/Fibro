# proef417 (10 dec 2026, Marcel): Geomon - samen lopen met een vriend (geomonsamen.js, geomonwidget.js v49, geomondubbel.js v3).
# Twee telefoons (A en B) met elk hun eigen Geomon; de verbinding tussen de twee (paren.js) is nagemaakt: deze test geeft
# de berichten door. De GPS is nagemaakt; de gebiedskaart is het kleine testkaartje.
#  A. 👥 aan bij allebei, vlak bij elkaar (± 9 m): allebei zien ze "… is bij je"; over de lijn gaat geen plek
#  B. dezelfde signalen: B ziet de signalen van A (A is de baas: het kleinste id)
#  C. B loopt naar een wilde geomon: A krijgt het samen-gevecht, B krijgt de uitnodiging; Doe mee = samen vechten
#  D. ieder kiest voor zijn eigen geomon; de ronde wordt bij allebei hetzelfde gespeeld; tot het einde: dezelfde uitslag
#  E. 👥 uit: geen "bij je" meer; geen paginafouten
# Op de oude versie mislukt A al (geen samen lopen).
# python3 -I proef417.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UA = 'aaaaaaaa-0000-4000-8000-000000000417'
UB = 'bbbbbbbb-0000-4000-8000-000000000417'
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
def mon(id, soort, level): return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}
STAND_A = {'versie': 1, 'geomon': [mon('a1', 'beer', 25)], 'actief': 'a1', 'vrij': False, 'radar': True, 'samen': True}
STAND_B = {'versie': 1, 'geomon': [mon('b1', 'beer', 25)], 'actief': 'b1', 'vrij': False, 'radar': True, 'samen': True}
NEP = """
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; return id },
  clearWatch(id) { delete kanalen[id] }, getCurrentPosition() {} } })
window.__gps = (lat, lon, nauw, tijd) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: nauw }, timestamp: tijd }) }
window.__uitbak = []; const lui = {}
window.__geomonSamenVerbinding = {
  onlineVrienden: () => [localStorage.getItem('test_vriend')],
  stuurNaar: (naar, soort, data) => { __uitbak.push({ soort, data: JSON.parse(JSON.stringify(data ?? null)) }); return 'ok' },
  opBericht: (soort, fn) => { (lui[soort] ||= new Set()).add(fn); return () => lui[soort].delete(fn) } }
window.__bezorg = (van, soort, data) => { for (const f of [...(lui[soort] || [])]) f(data, van) }
"""
M = 1 / 111194.9
P = (52.0010, 5.0050)
alle = []


def open_telefoon(b, uid, vriend, stand, naam_vriend):
    S = sessie(uid)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    geomon_testkaart(ctx)
    ctx.add_init_script(NEP)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + uid: WIDGETS, 'fibro_geomon_' + uid: stand,
                            'vriend_cache_' + vriend: {'naam': naam_vriend}})
    pg = nieuwe_pagina(ctx, uid[:1])
    pg.add_init_script("localStorage.setItem('test_vriend', '%s')" % vriend)
    pg.goto(BASIS + 'index.html')
    pg.evaluate("v => localStorage.setItem('test_vriend', v)", vriend)
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-info')", 15000)
    return pg


def pomp(a, b, n=3):
    for _ in range(n):
        for (van, naar, vid) in ((a, b, UA), (b, a, UB)):
            for m in van.evaluate("() => __uitbak.splice(0)"):
                alle.append(m)
                naar.evaluate("([v, s, d]) => __bezorg(v, s, d)", [vid, m['soort'], m['data']])
        a.wait_for_timeout(60)


def tot(a, b, uitdr, wie, ms=8000):
    for _ in range(ms // 200):
        pomp(a, b, 1)
        if wie.evaluate(uitdr): return True
        wie.wait_for_timeout(120)
    return False


tijd = [3_000_000]
def gps(pg, lat, lon):
    tijd[0] += 2000
    pg.evaluate('a => __gps(...a)', [lat, lon, 8, tijd[0]])


with sync_playwright() as p:
    br = browser(p)
    a = open_telefoon(br, UA, UB, STAND_A, 'Tijn')
    b = open_telefoon(br, UB, UA, STAND_B, 'Marcel')
    for pg in (a, b): pg.evaluate('() => { Math.random = () => 0.5 }')

    # ── A ──
    for i in range(6):
        gps(a, *P); gps(b, P[0] + 9 * M, P[1]); pomp(a, b)
        if a.evaluate("() => !!document.querySelector('.gmw-samenbij')") and b.evaluate("() => !!document.querySelector('.gmw-samenbij')"): break
        a.wait_for_timeout(300)
    check(tot(a, b, "() => (document.querySelector('.gmw-samenbij')?.textContent || '').includes('Tijn is bij je')", a), 'A: bij A: "Tijn is bij je"')
    check(tot(a, b, "() => (document.querySelector('.gmw-samenbij')?.textContent || '').includes('Marcel is bij je')", b), 'B: bij B: "Marcel is bij je"')
    vak = [m for m in alle if m['soort'] in ('geomon-vraag', 'geomon-antwoord')]   # 31 dec 2026: vraag en antwoord op slot (geomonsamen.js v2)
    check(vak and all(set(m['data'].keys()) <= {'n', 'x', 'z', 'l'} and '52.0' not in json.dumps(m['data']) for m in vak) and not [m for m in alle if m['soort'] == 'geomon-vak'], 'A: over de lijn alleen dingen op slot, geen plek (%d berichten)' % len(vak))

    # ── B ──
    for i in range(4): gps(a, *P); gps(b, P[0] + 9 * M, P[1]); pomp(a, b)
    sa = a.evaluate("() => document.querySelector('.gmw-info')?.dataset.aantal")
    check(tot(a, b, "() => document.querySelector('.gmw-info')?.dataset.aantal === '%s'" % sa, b) and int(sa or 0) > 0, 'B: B ziet dezelfde signalen als A (%s)' % sa)
    sig = [m for m in alle if m['soort'] == 'geomon-sig'][-1]['data']['lijst']
    doel = next((s for s in sig if s['soort'] == 'geomon'), None)
    check(doel is not None, 'B: er is een wilde geomon bij (%s)' % [s['soort'] for s in sig])

    # ── C ──
    van = (P[0] + 9 * M, P[1]); n = 12
    for i in range(1, n + 1):
        gps(b, van[0] + (doel['lat'] - van[0]) * i / n, van[1] + (doel['lon'] - van[1]) * i / n)
        gps(a, *P); pomp(a, b)
        if a.evaluate("() => !!document.querySelector('.gmo[data-samen-uitnodiging=baas]')"): break
    check(tot(a, b, "() => !!document.querySelector('.gmo[data-samen-uitnodiging=baas]')", a), 'C: A nodigt uit ("Samen vechten met Tijn!")')
    check(tot(a, b, "() => !!document.querySelector('.gmo[data-samen-uitnodiging=gast] [data-knop=doemee]')", b), 'C: B krijgt de uitnodiging')
    b.click('.gmo [data-knop=doemee]')
    check(tot(a, b, "() => document.querySelector('.gmo')?.dataset.samen === 'baas' && document.querySelectorAll('.gmd-tegen').length === 2", a), 'C: A vecht samen (baas)')
    check(tot(a, b, "() => document.querySelector('.gmo')?.dataset.samen === 'gast' && document.querySelectorAll('.gmd-tegen').length === 2", b), 'C: B vecht samen (gast)')

    # ── D ──
    KAN = "() => !!document.querySelector('.gmg-aanvallen [data-aanval]:not(:disabled)')"
    tot(a, b, KAN, a); tot(a, b, KAN, b)
    check(a.evaluate("() => document.querySelectorAll('.gmg-aanvallen [data-aanval]').length") == 3, 'D: A kiest alleen voor zijn eigen geomon')
    a.click('.gmg-aanvallen [data-aanval]')
    check(tot(a, b, "() => (document.querySelector('.gmg-tekst')?.textContent || '').includes('Wachten op Tijn')", a), 'D: A wacht op Tijn')
    b.click('.gmg-aanvallen [data-aanval]')
    check(tot(a, b, "() => [...document.querySelectorAll('.gmd-balk.tegen .gmg-getal')].some(e => { const [x, y] = e.textContent.split('/').map(Number); return x < y })", b, 15000), 'D: de ronde is gespeeld (ook bij B)')
    for _ in range(300):
        if a.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag") and b.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        for pg in (a, b):
            if pg.evaluate(KAN): pg.click('.gmg-aanvallen [data-aanval]')
        pomp(a, b); a.wait_for_timeout(200)
    ua = a.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag"); ub = b.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag")
    check(ua and ua == ub, 'D: dezelfde uitslag bij allebei (%s / %s)' % (ua, ub))
    sa_, sb_ = a.evaluate("() => JSON.parse(localStorage.getItem('fibro_geomon_%s'))" % UA), b.evaluate("() => JSON.parse(localStorage.getItem('fibro_geomon_%s'))" % UB)
    check(sa_['geomon'][0].get('xp', 0) + sa_['geomon'][0]['level'] * 1000 > 25000 and sb_['geomon'][0].get('xp', 0) + sb_['geomon'][0]['level'] * 1000 > 25000,
          'D: allebei ervaring voor hun eigen geomon')
    for pg in (a, b): pg.click('.gmo [data-knop=klaar]')

    # ── E ──
    b.click('.gmw-samenknop')
    check(wacht(b, "() => !document.querySelector('.gmw-samenbij') && document.querySelector('.gmw-samenknop').getAttribute('aria-pressed') === 'false'", 3000), 'E: 👥 uit: niet meer samen')
    br.close()

klaar()
