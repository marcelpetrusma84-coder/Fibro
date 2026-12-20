# proef475 (19 dec 2026): inloggen blijft niet meer hangen op "Encryptie controleren...".
# Na het wachtwoord wachtte login.html op de service worker (komt nooit als die niet mag of niet lukt) en op de vraag
# "Meldingen toestaan?" (blijft open tot je tikt). Nu vraagt login.html niet meer om meldingen (dat doet de kaart op
# Home) en wacht hij hooguit 5 seconden op het bijwerken van een abonnement als meldingen al aan stonden.
#  A. service worker geblokkeerd, meldingen nog niet gevraagd: je komt op Home
#  B. de vraag om meldingen zou nooit antwoorden: login.html stelt hem niet eens, je komt op Home
#  C. meldingen staan al aan, maar de service worker komt niet: na hooguit 5 s toch naar Home
# python3 -I proef475.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-0000-0000-000000000475'
S = sessie(UID, 'Bram')

def antwoord(route, u, body):
    if '/auth/v1/token' in u: route.fulfill(status=200, json=S); return 1
    if '/auth/v1/user' in u: route.fulfill(status=200, json=S['user']); return 1
    if '/auth/v1/logout' in u: route.fulfill(status=204, body=''); return 1
    if '/rest/v1/profiles' in u: route.fulfill(status=200, json={'id': UID, 'username': 'Bram', 'public_key': 'PUB'}); return 1
    return None

NOOIT = """(() => { window.__gevraagd = 0
  const nooit = () => { window.__gevraagd++; return new Promise(() => {}) }
  try { Object.defineProperty(Notification, 'requestPermission', { value: nooit, configurable: true }) } catch (e) {} })()"""

def log_in(ctx, wie, extra_js=None):
    nep_supabase(ctx, antwoord)
    if extra_js: ctx.add_init_script(extra_js)
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'login.html', wait_until='domcontentloaded')
    wacht(pg, "typeof window.inloggen === 'function'", 15000)
    pg.fill('#login-username', 'Bram'); pg.fill('#login-wachtwoord', 'geheim123')
    t0 = time.time()
    pg.evaluate("void window.inloggen()")
    try: pg.wait_for_url(re.compile(r'.*/(index|setup)\.html.*'), timeout=12000); weg = True
    except Exception: weg = False
    return pg, weg, time.time() - t0

with sync_playwright() as p:
    b = browser(p)

    ctx = context(b)   # service workers geblokkeerd, zoals in de cloudbrowser waar het hing
    pg, weg, duur = log_in(ctx, 'A')
    check(weg, 'A: zonder service worker kom je na het inloggen op Home (%.1f s)' % duur)
    ctx.close()

    ctx = context(b)
    pg, weg, duur = log_in(ctx, 'B', NOOIT)
    check(weg, 'B: een meldingenvraag die nooit antwoordt houdt het inloggen niet tegen (%.1f s)' % duur)
    check(pg.evaluate('window.__gevraagd || 0') == 0, 'B: login.html vraagt zelf niet om meldingen (dat doet Home)')
    ctx.close()

    ctx = context(b, permissions=['notifications'])
    pg, weg, duur = log_in(ctx, 'C')
    check(weg and duur < 11, 'C: meldingen al aan maar geen service worker: na hooguit ~5 s toch naar Home (%.1f s)' % duur)
    ctx.close()

    b.close()

html = open(os.path.join(MAP, 'login.html'), encoding='utf-8').read()
check('Notification.requestPermission' not in html, 'login.html vraagt nergens zelf om meldingen')
klaar()
