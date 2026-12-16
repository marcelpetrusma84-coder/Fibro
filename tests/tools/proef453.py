# proef453 (16 dec 2026, Marcel: "Zijn er dingen die ik lichter of efficiënter kan maken?"): Home en de chat starten sneller.
#  A. Home: het titelscherm van de spellen (plaatjes, ~115 kB) zit niet in het eerste laden; de muziek wel
#     (die zet bij je tik het geluid aan)
#  B. Home: als de pagina rustig is, komt het titelscherm alsnog binnen
#  C. Home: tik op Four in a Row: het titelscherm komt gewoon (ook als je tikt voordat het binnen was)
#  D. de chat: Mollen meppen en het gokje van de wachtkamer zitten niet in het eerste laden
#  E. geen paginafouten
# Op de oude versie mislukt A (het titelscherm werd meteen geladen).
# python3 -I proef453.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000453'
S = sessie(UID)
WIDGETS = [{'id': 'spel_vieroprij', 'icon': '🔴', 'titel': 'Four in a Row', 'w': 2, 'h': 1, 'volgorde': 0, 'aan': True}]


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def nieuw_ctx(b):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, 'fibro_eigennaam_gevraagd_' + UID: '1'})
    return ctx



with sync_playwright() as p:
    b = browser(p)
    # ── A en B ── Home
    ctx = nieuw_ctx(b)
    pg = nieuwe_pagina(ctx, 'A')
    namen = []
    pg.on('request', lambda r: namen.append(r.url.split('?')[0].rsplit('/', 1)[-1]))
    # het rustig-moment even tegenhouden, zodat we zien wat er in het eerste laden zit
    pg.add_init_script("window.__rustig = []; window.requestIdleCallback = (f) => { window.__rustig.push(f); return 1 }")
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.widget-blok')", 12000)
    pg.wait_for_timeout(1500)
    check('titelmuziek.js' in namen, 'A: de muziek is er meteen (geluid aan bij je tik)')
    check('titelscenes.js' not in namen and 'titelscherm.js' not in namen, 'A: het titelscherm zit niet in het eerste laden')
    check('titelstijl.js' not in namen, 'A: de plaatjes van de spellen ook niet')
    pg.evaluate("() => { for (const f of window.__rustig.splice(0)) try { f({ timeRemaining: () => 50, didTimeout: false }) } catch (e) {} }")
    check(wacht(pg, "() => performance.getEntriesByType('resource').some(e => e.name.includes('titelscenes.js'))", 5000), 'B: als het rustig is: het titelscherm komt binnen')
    # ── C ── tik op het spel
    pg.locator('.widget-blok[role=button]').first.click()
    check(wacht(pg, "() => !!document.querySelector('.fibro-titelscherm')", 6000), 'C: tik op Four in a Row: het titelscherm')
    pg.close()
    # C2: tikken voordat het titelscherm er is (rustig-moment komt nooit): wacht er even op, dan gewoon het titelscherm
    pg = nieuwe_pagina(ctx, 'C2')
    pg.add_init_script("window.requestIdleCallback = () => 1")
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.widget-blok[role=button]')", 12000)
    pg.locator('.widget-blok[role=button]').first.click()
    check(wacht(pg, "() => !!document.querySelector('.fibro-titelscherm')", 6000), 'C: ook bij een vroege tik komt het titelscherm')
    pg.close(); ctx.close()
    # ── D ── de chat
    ctx = nieuw_ctx(b)
    pg = nieuwe_pagina(ctx, 'D')
    namen = []
    pg.on('request', lambda r: namen.append(r.url.split('?')[0].rsplit('/', 1)[-1]))
    pg.add_init_script("window.requestIdleCallback = () => 1")   # het rustig-moment tegenhouden (dan komen ze alsnog)
    pg.goto(BASIS + 'chat.html')
    pg.wait_for_timeout(3000)
    check('mollenmeppen.js' not in namen and 'wachtspellen.js' not in namen and 'casino.js' not in namen,
          'D: Mollen meppen en het gokje zitten niet in het eerste laden van de chat')
    pg.close(); ctx.close()
    b.close()
klaar()
