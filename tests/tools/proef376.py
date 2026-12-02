# proef376 (2 dec 2026, Marcel): de speltijd-widget op Home (speltijdwidget.js), 15 minuten voor een afgesproken speltijd.
#  A. afspraak over 10 minuten: bovenaan Home "🎮 Draughts met Bram" en een klok die aftelt (10:00 of 9:5x, daarna lager)
#  B. de tijd is net voorbij: de knop 🎮 Nu spelen -> chat.html?vriend=<Bram>&speelNu=dammen
#  C. Bram nodigde je net uit: 👋 Meedoen -> chat.html?spelVriend=<Bram>&spelType=dammen&sessieId=<zijn sessie>&starterId=<Bram>
#  D. al meer dan een kwartier voorbij, of nog een uur weg: geen widget
#  E. de chat met speelNu: met een afspraak nodigt hij meteen uit (spelinvite:dammen:...); zonder afspraak niet; en de
#     parameter speelNu is daarna weg uit het adres (niet opnieuw bij herladen)
#  F. Engels
# Op de oude versie mislukt alles: er was geen widget en geen speelNu.
# python3 -I proef376.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
from datetime import datetime, timedelta, timezone

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'
AF = '11111111-0000-4000-8000-000000000001'
z = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S.000Z')
STAND = {'over': timedelta(minutes=10), 'invite': None, 'afspraak': True}
posts = []


def supa(route, u, body):
    m = route.request.method
    nu = datetime.now(timezone.utc)
    enkel = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    vr = {"id": BRAM, "username": "Bram", "display_name": None, "avatar_url": "\U0001F438", "online_status": True,
          "laatst_gezien": z(nu), "public_key": None, "avatar_data": None}
    ik = {"id": MARCEL, "username": "Marcel", "display_name": None, "avatar_url": "\U0001F419"}
    if '/rest/v1/spel_afspraken' in u:
        if not STAND['afspraak']: return route.fulfill(status=200, json=[])
        rij = {"id": AF, "spel": "dammen", "speler_a": BRAM, "speler_b": MARCEL, "tijd": z(nu + STAND['over']), "status": "bevestigd",
               "voorgesteld_door": BRAM}
        # de server filtert op tijd; hier zelf een beetje (zoals .gte/.lte)
        return route.fulfill(status=200, json=[rij])
    if '/rest/v1/messages' in u and m == 'GET' and 'spelinvite' in u:
        if not STAND['invite']: return route.fulfill(status=200, json=[])
        return route.fulfill(status=200, json=[{"content": "spelinvite:dammen:" + BRAM + ":sessie77", "created_at": z(nu - STAND['invite'])}])
    if '/rest/v1/messages' in u and m == 'POST':
        posts.append(body); return route.fulfill(status=201, json={"id": "m0000000-0000-4000-8000-000000000099"})
    if '/rest/v1/friendships' in u:
        return route.fulfill(status=200, json=[{"user_id": MARCEL, "friend_id": BRAM, "status": "accepted", "profiles": vr}])
    if '/rest/v1/profiles' in u and m == 'GET':
        if enkel: return route.fulfill(status=200, json=vr if BRAM in u else ik)
        return route.fulfill(status=200, json=[vr] if ('in.' in u or BRAM in u) else [ik])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json={"id": MARCEL, "aud": "authenticated"})
    if '/functions/v1/' in u: return route.fulfill(status=200, json={})
    return None


WIDGET = "document.querySelector('#speltijd-slot .speltijd-widget')"
naar = []


def home(ctx, taal='nl'):
    q = nieuwe_pagina(ctx, 'home-' + taal)
    q.goto(BASIS + 'index.html')
    return q


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b)
    nep_supabase(ctx, supa)
    ctx.route('**/chat.html*', lambda r: (naar.append(r.request.url), r.fulfill(status=200, content_type='text/html', body='<p>chat</p>')))
    inloggen(ctx, sessie(MARCEL))

    # A
    q = home(ctx)
    check(wacht(q, "() => !!" + WIDGET, 15000), 'A. widget staat bovenaan Home')
    t = q.evaluate("() => " + WIDGET + ".innerText")
    check('Draughts met Bram' in t and 'begint zo' in t, 'A. "Draughts met Bram" (%r)' % t)
    k1 = q.evaluate("() => document.querySelector('.speltijd-klok').textContent")
    q.wait_for_timeout(2100)
    k2 = q.evaluate("() => document.querySelector('.speltijd-klok').textContent")
    check((k1 == '10:00' or k1.startswith('9:5')) and k2 != k1, 'A. de klok telt af (%s -> %s)' % (k1, k2))
    q.close()

    # B
    STAND['over'] = timedelta(minutes=-2)
    q = home(ctx)
    check(wacht(q, "() => !!document.querySelector('.speltijd-knop')", 15000), 'B. knop Nu spelen')
    check('Nu spelen' in q.inner_text('.speltijd-knop'), 'B. tekst Nu spelen (%r)' % q.inner_text('.speltijd-knop'))
    q.click('.speltijd-knop', force=True); q.wait_for_timeout(800)
    check(naar and 'chat.html?vriend=' + BRAM + '&speelNu=dammen' in naar[-1], 'B. naar de chat met speelNu (%s)' % (naar[-1:] or ''))

    # C
    STAND['invite'] = timedelta(seconds=40)
    q = home(ctx)
    check(wacht(q, "() => (document.querySelector('.speltijd-knop')?.textContent || '').includes('Meedoen')", 15000), 'C. knop Meedoen als Bram net uitnodigde')
    check('Bram wacht op je' in q.inner_text('#speltijd-slot'), 'C. "Bram wacht op je!"')
    q.click('.speltijd-knop', force=True); q.wait_for_timeout(800)
    check(naar and ('spelVriend=' + BRAM) in naar[-1] and 'sessieId=sessie77' in naar[-1] and ('starterId=' + BRAM) in naar[-1], 'C. meedoen in zijn spel (%s)' % (naar[-1:] or ''))
    STAND['invite'] = None

    # D
    for over, wat in [(timedelta(minutes=-20), 'een kwartier voorbij'), (timedelta(minutes=60), 'nog een uur weg')]:
        STAND['over'] = over
        q = home(ctx); q.wait_for_timeout(3500)
        check(not q.evaluate("() => !!" + WIDGET), 'D. geen widget als het %s is' % wat)
        q.close()
    ctx.close()

    # E: de chat zelf (echte chat.html)
    for met in (True, False):
        STAND['afspraak'] = met; STAND['over'] = timedelta(minutes=-1); posts.clear()
        ctx = context(b); nep_supabase(ctx, supa); inloggen(ctx, sessie(MARCEL))
        q = nieuwe_pagina(ctx, 'chat')
        q.goto(BASIS + 'chat.html?vriend=' + BRAM + '&speelNu=dammen')
        wacht(q, "() => typeof window.startSpel === 'function' && !!window.geselecteerdeVriend", 15000)
        q.wait_for_timeout(3000)
        uit = [x for x in posts if str(x.get('content', '')).startswith('spelinvite:dammen:' + MARCEL + ':')]
        if met:
            check(len(uit) == 1, 'E. met afspraak: meteen een uitnodiging voor Draughts (%s)' % posts)
            check('speelNu' not in q.url, 'E. speelNu is weg uit het adres (%s)' % q.url[-60:])
        else:
            check(not uit, 'E. zonder afspraak: geen uitnodiging')
        ctx.close()
    STAND['afspraak'] = True

    # F
    STAND['over'] = timedelta(minutes=8)
    ctx = context(b, locale='en-GB'); nep_supabase(ctx, supa); inloggen(ctx, sessie(MARCEL), taal='en')
    q = home(ctx, 'en')
    check(wacht(q, "() => !!" + WIDGET, 15000) and 'Draughts with Bram' in q.inner_text('#speltijd-slot') and 'starts soon' in q.inner_text('#speltijd-slot'),
          'F. Engels (%r)' % (q.inner_text('#speltijd-slot') if q.evaluate("() => !!" + WIDGET) else ''))
    b.close()
klaar()
