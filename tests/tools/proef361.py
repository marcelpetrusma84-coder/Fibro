# proef361 (29 nov 2026, foutmelding): "ReferenceError: Can't find variable: geselecteerdeVriend" (chat.html, de 📞-knop).
#  A. op de vriendenlijst (nog geen gesprek open) staan de bel- en menuknoppen NIET in beeld
#  B. tikt iemand toch op 📞 voordat er een gesprek open is: geen paginafout, en je gaat niet naar bellen.html
#  C. open je een gesprek, dan staan de knoppen er wel, en 📞 gaat naar bellen.html met de vriend
# Op de oude versie mislukken A (de knoppen stonden er altijd: "display:none ... display:flex") en B (de ReferenceError).
# python3 -I proef361.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'


def supa(route, u, body):
    m = route.request.method
    vr = {"id": BRAM, "username": "Bram", "display_name": None, "avatar_url": "\U0001F438", "online_status": True,
          "laatst_gezien": time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), "public_key": None, "avatar_data": None}
    ik = {"id": MARCEL, "username": "Marcel", "display_name": None, "avatar_url": "\U0001F419"}
    if '/rest/v1/friendships' in u:
        return route.fulfill(status=200, json=[{"user_id": MARCEL, "friend_id": BRAM, "status": "accepted", "profiles": vr}])
    if '/rest/v1/profiles' in u and m == 'GET':
        if 'vnd.pgrst.object' in (route.request.headers.get('accept') or ''): return route.fulfill(status=200, json=vr if BRAM in u else ik)
        return route.fulfill(status=200, json=[vr] if ('in.' in u or BRAM in u) else [ik])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json={"id": MARCEL, "aud": "authenticated"})
    if '/functions/v1/' in u: return route.fulfill(status=200, json={})
    return None


ZICHTBAAR = "() => { const e = document.getElementById('belKnoppen'); return !!e && getComputedStyle(e).display !== 'none' && e.offsetWidth > 0 }"
BELKNOP = "document.querySelector('#belKnoppen button[title=\"Bellen\"], #belKnoppen button[title=\"Call\"]')"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b)
    nep_supabase(ctx, supa)
    ctx.route('**/bellen.html*', lambda r: r.fulfill(status=200, content_type='text/html', body='<p>bellen</p>'))
    inloggen(ctx, sessie(MARCEL))
    q = nieuwe_pagina(ctx, 'lijst')
    q.goto(BASIS + 'chat.html')
    wacht(q, "() => typeof window.openChat === 'function'", 15000)
    q.wait_for_timeout(1200)
    check(not q.evaluate(ZICHTBAAR), 'A. op de vriendenlijst staan de belknoppen niet in beeld')
    # B: de knop toch aanroepen (zoals een tik vlak na het laden)
    q.evaluate("() => " + BELKNOP + ".click()")
    q.wait_for_timeout(500)
    check('bellen.html' not in q.url, 'B. 📞 zonder open gesprek doet niets (blijft op chat.html)')
    check(not [f for f in fouten if 'geselecteerdeVriend' in f], 'B. geen ReferenceError over geselecteerdeVriend (%s)' % fouten[:2])

    q2 = nieuwe_pagina(ctx, 'gesprek')
    q2.goto(BASIS + 'chat.html?vriend=' + BRAM)
    check(wacht(q2, ZICHTBAAR, 15000), 'C. in een open gesprek staan de belknoppen wel in beeld')
    with q2.expect_navigation(url=re.compile(r'bellen\.html'), timeout=8000):
        q2.evaluate("() => " + BELKNOP + ".click()")
    check('vriend=' + BRAM in q2.url, 'C. 📞 gaat naar bellen.html met Bram (%s)' % q2.url[-80:])
    b.close()
klaar(paginafouten=False)
