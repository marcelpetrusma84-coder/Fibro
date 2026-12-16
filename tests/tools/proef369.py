# proef369 (1 dec 2026, Marcel): de widget 🥚 Geomon op Home (geomonwidget.js, geomon.js).
#  A. nog geen geomon: Dr. Geo (15 dec 2026: geen eieren meer om uit te kiezen, zie proef443); met een kikker: in zijn verblijf (erin, met het voorstukje; geen knoppen)
#  B. 🌿 Vrij: tamagotchi-modus met Voeren, Borstelen en Spelen; Voeren vult de buik tot 100%; hij zit niet meer in zijn verblijf
#  C. 📡 Radar aan, en na opnieuw openen staat alles er nog (vrij, radar aan)
#  D. 40 uur niet gekeken terwijl hij vrij was: hij heeft honger (rode meter, 🍽️, trager)
#  E. in het Engels: Feed, Brush, Play
#  F. geen paginafouten
# Op de oude versie mislukt A (geen widget).
# python3 -I proef369.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000369'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    if '/rest/v1/profiles' in u: return route.fulfill(status=200, json=[{'id': UID, 'username': 'Marcel', 'public_key': 'x'}])
    if '/rest/v1/friendships' in u:
        return route.fulfill(status=200, json=[], headers={'content-range': '0-0/0', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range'})
    return None


def open_home(ctx, wie):
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    return pg


STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL
BREEDTE = "m => { const v = document.querySelector('.gmw-meter[data-meter=' + m + '] .gmw-vul'); return v ? v.style.width : '' }"


def wolkje(pg, actie):
    """10 dec 2026: de verzorging zit in het wolkje als je op je geomon tikt (geen knoppen meer onder de widget)"""
    if not pg.evaluate("() => !!document.querySelector('.gmw-menu')"): pg.click('.gmw-sprong', force=True)
    wacht(pg, "() => !!document.querySelector('.gmw-menu')", 3000)
    pg.click('.gmw-menuknop[data-actie=%s]' % actie)

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, has_touch=True, permissions=['geolocation'], geolocation={'latitude': 52.0, 'longitude': 5.0, 'accuracy': 10})   # 1 dec 2026: de radar zet echt de GPS aan
    nep_supabase(ctx, supabase)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS})

    # ── A ── nog geen geomon (15 dec 2026, Marcel): Dr. Geo vraagt je een ei te zoeken (geen eieren om uit te kiezen meer;
    # het vinden en uitbroeden zelf test proef443). Daarna: een kikker (zoals uit het ei)
    pg = open_home(ctx, 'A')
    check(wacht(pg, "() => !!document.querySelector('.gmw-begin-wolk')", 15000), 'A: de widget Geomon staat op Home: Dr. Geo')
    check('geomon-ei' in pg.evaluate("() => document.querySelector('.gmw-begin-wolk')?.innerText || ''") and not pg.evaluate("() => document.querySelectorAll('.gmw-ei').length"),
          'A: hij vraagt je een geomon-ei te zoeken (geen eieren meer om uit te kiezen)')
    pg.evaluate("k => localStorage.setItem(k, JSON.stringify({ versie: 1, geomon: [{ id: 'k1', soort: 'kikker', buik: 80, blij: 80, schoon: 80, sinds: Date.now(), bijgewerkt: Date.now() }], actief: 'k1', vrij: false, radar: false }))", SLEUTEL)
    pg.reload()
    check(wacht(pg, "() => !!document.querySelector('.gmw-mon') && document.querySelector('.gmw-mon').complete && document.querySelector('.gmw-mon').naturalWidth > 0", 6000),
          'A: de kikker staat er (plaatje geladen)')
    check(pg.evaluate("() => document.querySelector('.gmw-mon').src.includes('/geomon/kikker')"), 'A: het is de kikker')
    check(pg.evaluate("() => document.querySelector('.gmw').dataset.modus === 'verblijf' && !!document.querySelector('.gmw-thuis .gmw-voorstuk') && !document.querySelector('.gmw-knop')"),
          'A: hij woont in zijn verblijf (erin, met het voorstukje; nog geen verzorgknoppen)')   # 16 dec 2026: verblijven i.p.v. tralies
    st = pg.evaluate(STAND)
    check(st and st['geomon'][0]['soort'] == 'kikker' and st['vrij'] is False, 'A: bewaard op dit toestel (%s)' % (st and st.get('actief')))

    # ── B ── vrij laten en voeren
    pg.click('.gmw-wissel button[data-modus=vrij]')
    check(wacht(pg, "() => !document.querySelector('.gmw-knop') && !document.querySelector('.gmw-voorstuk')", 4000),
          'B: vrij: hij zit niet meer in zijn verblijf (en geen knoppen: die zitten in het wolkje)')
    voor = pg.evaluate(BREEDTE, 'buik')
    wolkje(pg, 'voeren')   # 1 dec 2026 (fase 4): voeren = eten uit je tas
    wacht(pg, "() => !!document.querySelector('.gmt-item[data-item=appel]')", 3000)
    pg.click('.gmt-item[data-item=appel]')
    pg.wait_for_timeout(300)
    na = pg.evaluate(BREEDTE, 'buik')
    check(voor == '80%' and na == '100%', 'B: Voeren vult de buik (%s -> %s)' % (voor, na))
    check(pg.evaluate("() => !!document.querySelector('.gmw-zweef')"), 'B: er zweeft een appeltje omhoog')

    # ── C ── radar aan, en alles onthouden
    pg.click('.gmw-radar')   # 10 dec 2026: één knop: de radar gaat aan en het radarscherm gaat meteen open
    check(wacht(pg, "() => document.querySelector('.gmw-radar')?.classList.contains('aan') && !!document.querySelector('.gmr')", 3000),
          'C: de radar staat aan en het radarscherm is open')
    pg.click('.gmr [data-knop=sluit]')
    pg.goto(BASIS + 'manifest.json')   # eerst weg: bij meteen sluiten raakt Chromium soms de laatste opslag kwijt
    pg.close()
    pg = open_home(ctx, 'C')
    check(wacht(pg, "() => document.querySelector('.gmw')?.dataset.modus === 'vrij' && document.querySelector('.gmw-radar')?.classList.contains('aan')", 15000),
          'C: na opnieuw openen: nog vrij en radar aan (%s)' % pg.evaluate("() => [document.querySelector('.gmw')?.dataset.modus, document.querySelector('.gmw-radar')?.className, document.querySelector('.gmw-melding')?.textContent]"))
    pg.close()

    # ── D ── 40 uur later: honger
    pg = nieuwe_pagina(ctx, 'D'); pg.goto(BASIS + 'manifest.json')
    pg.evaluate("([k]) => { const s = JSON.parse(localStorage.getItem(k)); s.geomon[0].bijgewerkt -= 40 * 3600000; localStorage.setItem(k, JSON.stringify(s)) }", [SLEUTEL])
    pg.close()
    pg = open_home(ctx, 'D')
    check(wacht(pg, "() => document.querySelector('.gmw')?.dataset.stemming === 'honger'", 15000), 'D: na 40 uur heeft hij honger (14 dec 2026: honger komt langzamer, was 20 uur)')
    # 14 dec 2026 (Marcel): bij honger geen tekeningetje meer bij zijn hoofd (alleen blij en moe, proef438); wel HONGER op het bord
    check(pg.evaluate("() => document.querySelector('.gmw-meter[data-meter=buik] .gmw-vul').classList.contains('laag') && document.querySelector('.gmw-statusstem').textContent.toUpperCase().includes('HONGER')"),
          'D: rode buikmeter en HONGER op het statusbord')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.gmw-mon')).animationDuration") == '3.6s', 'D: hij beweegt trager')
    pg.close()

    # ── E ── Engels
    ctx2 = context(b, has_touch=True)
    nep_supabase(ctx2, supabase)
    inloggen(ctx2, S, taal='en', extra={'fibro_widgets_profiel_' + UID: WIDGETS,
             SLEUTEL: {'versie': 1, 'geomon': [{'id': 'h1', 'soort': 'haan', 'buik': 50, 'blij': 50, 'schoon': 50}], 'actief': 'h1', 'vrij': True, 'radar': False}})
    pg = open_home(ctx2, 'E')
    check(wacht(pg, "() => document.querySelector('.gmw')?.dataset.modus === 'vrij'", 15000), 'E: de haan staat vrij op Home')
    pg.evaluate("() => document.querySelector('.gmw-sprong').click()"); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 3000)   # de haan zweeft
    knoppen = pg.evaluate("() => [...document.querySelectorAll('.gmw-menuknop')].map(k => k.textContent)")
    check(any('Feed' in k for k in knoppen) and any('Clean up' in k for k in knoppen) and any('Play' in k for k in knoppen) and any('Bag' in k for k in knoppen), 'E: Feed, Clean up, Play, Bag (%s)' % knoppen)
    check('Radar' in pg.evaluate("() => document.querySelector('.gmw-radar').textContent") and 'Tap' in pg.evaluate("() => document.querySelector('.gmw-radar').title"), 'E: Radar (Tap: ...)')
    pg.close()
    b.close()

klaar()
