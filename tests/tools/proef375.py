# proef375 (2 dec 2026, Marcel): gemiste spel-uitnodiging en een speltijd afspreken in de chat (spelafspraak.js).
#  A. Bram nodigde Marcel uit voor Draughts, Marcel was er niet: in de chat staat de kaart "Je hebt een spel-uitnodiging
#     gemist!" met 👤 Invite en ⏰ Tijd instellen (zonder het label "niet versleuteld")
#  B. ⏰ Tijd instellen: de tijdkiezer, "Morgen 20:00", ⏰ Voorstellen -> spel_tijd_voorstellen(Bram, dammen, morgen 20:00)
#  C. Bram stelde een tijd voor: de nieuwste kaart van die afspraak heeft ✅ Bevestigen en ⏰ Andere tijd; een oudere
#     kaart van dezelfde afspraak is een korte regel. ✅ Bevestigen -> spel_tijd_bevestigen(id)
#  D. ⏰ Andere tijd -> spel_tijd_voorstellen met het id van de afspraak
#  E. een bevestigde afspraak: "Afgesproken!"; een afspraak die er niet meer is: "voorbij"
#  F. 👤 Invite stuurt meteen een nieuwe uitnodiging (spelinvite:dammen:...)
#  G. Engels: de kaart in het Engels
# Op de oude versie mislukt alles: de kaarten bestaan niet (dan staat er "spelgemist:..." als onversleutelde tekst).
# python3 -I proef375.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
from datetime import datetime, timedelta, timezone

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'
AF1 = '11111111-0000-4000-8000-000000000001'   # voorgesteld door Bram (Marcel moet bevestigen)
AF2 = '22222222-0000-4000-8000-000000000002'   # bevestigd
AF3 = '33333333-0000-4000-8000-000000000003'   # bestaat niet meer
nu = datetime.now(timezone.utc)
z = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S.000Z')
rpc = []

BERICHTEN = [  # nieuwste eerst (zoals de app vraagt)
    {"id": "m0000000-0000-4000-8000-000000000006", "sender_id": BRAM, "receiver_id": MARCEL, "content": "spelafspraak:" + AF3, "created_at": z(nu - timedelta(minutes=1))},
    {"id": "m0000000-0000-4000-8000-000000000005", "sender_id": BRAM, "receiver_id": MARCEL, "content": "spelafspraak:" + AF2, "created_at": z(nu - timedelta(minutes=2))},
    {"id": "m0000000-0000-4000-8000-000000000004", "sender_id": BRAM, "receiver_id": MARCEL, "content": "spelafspraak:" + AF1, "created_at": z(nu - timedelta(minutes=3))},
    {"id": "m0000000-0000-4000-8000-000000000003", "sender_id": MARCEL, "receiver_id": BRAM, "content": "spelafspraak:" + AF1, "created_at": z(nu - timedelta(minutes=4))},
    {"id": "m0000000-0000-4000-8000-000000000002", "sender_id": BRAM, "receiver_id": MARCEL, "content": "spelgemist:dammen:" + BRAM, "created_at": z(nu - timedelta(minutes=5))},
    {"id": "m0000000-0000-4000-8000-000000000001", "sender_id": BRAM, "receiver_id": MARCEL, "content": "spelinvite:dammen:" + BRAM + ":s1", "created_at": z(nu - timedelta(minutes=8))},
]
AFSPRAKEN = {
    AF1: {"id": AF1, "spel": "dammen", "speler_a": MARCEL, "speler_b": BRAM, "tijd": z(nu + timedelta(hours=3)), "voorgesteld_door": BRAM, "status": "voorgesteld"},
    AF2: {"id": AF2, "spel": "schaken", "speler_a": BRAM, "speler_b": MARCEL, "tijd": z(nu + timedelta(days=2)), "voorgesteld_door": BRAM, "status": "bevestigd"},
}


def supa(route, u, body):
    m = route.request.method
    vr = {"id": BRAM, "username": "Bram", "display_name": None, "avatar_url": "\U0001F438", "online_status": True,
          "laatst_gezien": z(nu), "public_key": None, "avatar_data": None}
    ik = {"id": MARCEL, "username": "Marcel", "display_name": None, "avatar_url": "\U0001F419"}
    enkel = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    if '/rest/v1/rpc/spel_tijd_' in u:
        rpc.append([u.split('/rpc/')[1].split('?')[0], body]); return route.fulfill(status=200, json=AF1)
    if '/rest/v1/spel_afspraken' in u:
        rij = next((a for k, a in AFSPRAKEN.items() if k in u), None)
        return route.fulfill(status=200, json=rij) if rij or not enkel else route.fulfill(status=406, json={"code": "PGRST116", "message": "0 rows"})
    if '/rest/v1/messages' in u and m == 'GET' and 'or=' in u:
        return route.fulfill(status=200, json=BERICHTEN)
    if '/rest/v1/messages' in u and m == 'POST':
        rpc.append(['messages', body]); return route.fulfill(status=201, json={"id": "m0000000-0000-4000-8000-000000000099"})
    if '/rest/v1/friendships' in u:
        return route.fulfill(status=200, json=[{"user_id": MARCEL, "friend_id": BRAM, "status": "accepted", "profiles": vr}])
    if '/rest/v1/profiles' in u and m == 'GET':
        if enkel: return route.fulfill(status=200, json=vr if BRAM in u else ik)
        return route.fulfill(status=200, json=[vr] if ('in.' in u or BRAM in u) else [ik])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json={"id": MARCEL, "aud": "authenticated"})
    if '/functions/v1/' in u: return route.fulfill(status=200, json={})
    return None


GEMIST = "document.querySelector('#messages .spelkaart-rij:not([data-afspraak])')"
AFSPRAAK = lambda id: "[...document.querySelectorAll('#messages .spelkaart-rij[data-afspraak=\"" + id + "\"]')]"


def open_chat(ctx, taal='nl'):
    inloggen(ctx, sessie(MARCEL), taal=taal)
    q = nieuwe_pagina(ctx, 'chat-' + taal)
    q.goto(BASIS + 'chat.html?vriend=' + BRAM)
    wacht(q, "() => !!" + GEMIST + " && document.querySelectorAll('#messages .spelkaart').length >= 3", 15000)
    return q


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b)
    nep_supabase(ctx, supa)
    q = open_chat(ctx)

    # A
    t = q.evaluate("() => { const k = " + GEMIST + "; return k ? k.innerText : '' }")
    check('Je hebt een spel-uitnodiging gemist!' in t and 'Draughts' in t, 'A. kaart "gemist" met het spel (%r)' % t[:120])
    check('Invite' in t and 'Tijd instellen' in t, 'A. knoppen Invite en Tijd instellen')
    check(not q.evaluate("() => [...document.querySelectorAll('#messages')].some(m => m.innerText.includes('spelgemist:') || m.innerText.includes('spelafspraak:'))"),
          'A. geen code van de kaart in de chat')
    check(not q.evaluate("() => { const r = " + GEMIST + ".closest('[data-mid]'); return r.innerText.includes('niet versleuteld') }"), 'A. geen label "niet versleuteld"')

    # B
    q.click('.spelkaart-tijdknop')
    check(wacht(q, "() => !!document.getElementById('speltijdKiezer')", 4000), 'B. tijdkiezer open')
    q.click("#speltijdKiezer .speltijd-snel button:has-text('Morgen 20:00')")
    q.click('#speltijdKiezer .speltijd-ok')
    wacht(q, "() => !document.getElementById('speltijdKiezer')", 4000)
    q.wait_for_timeout(500)
    v = [r for r in rpc if r[0] == 'spel_tijd_voorstellen']
    verwacht = q.evaluate("() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(20, 0, 0, 0); return d.toISOString() }")
    check(v and v[-1][1].get('p_vriend') == BRAM and v[-1][1].get('p_spel') == 'dammen' and v[-1][1].get('p_tijd') == verwacht and v[-1][1].get('p_afspraak') is None,
          'B. spel_tijd_voorstellen(Bram, dammen, morgen 20:00) (%s)' % (v[-1] if v else None))

    # C
    kaarten = q.evaluate("() => " + AFSPRAAK(AF1) + ".map(r => ({ knoppen: r.querySelectorAll('button').length, tekst: r.innerText }))")
    check(len(kaarten) == 2 and kaarten[0]['knoppen'] == 0 and 'aangepast' in kaarten[0]['tekst'], 'C. oudere kaart van de afspraak is een korte regel (%s)' % kaarten[:1])
    check(len(kaarten) == 2 and 'Bram wil Draughts spelen' in kaarten[1]['tekst'] and 'Bevestigen' in kaarten[1]['tekst'] and 'Andere tijd' in kaarten[1]['tekst'],
          'C. nieuwste kaart: Bram wil Draughts spelen, Bevestigen, Andere tijd (%r)' % (kaarten[1]['tekst'][:120] if len(kaarten) > 1 else ''))
    q.click('.spelkaart-rij[data-afspraak="%s"] .spelkaart-bevestig' % AF1)
    q.wait_for_timeout(500)
    check(['spel_tijd_bevestigen', {'p_afspraak': AF1}] in rpc, 'C. Bevestigen -> spel_tijd_bevestigen(id)')

    # D
    q.click('.spelkaart-rij[data-afspraak="%s"] .spelkaart-andere' % AF1)
    wacht(q, "() => !!document.getElementById('speltijdKiezer')", 4000)
    q.click('#speltijdKiezer .speltijd-ok')
    q.wait_for_timeout(500)
    v = [r for r in rpc if r[0] == 'spel_tijd_voorstellen']
    check(len(v) == 2 and v[-1][1].get('p_afspraak') == AF1, 'D. Andere tijd -> spel_tijd_voorstellen met het id (%s)' % (v[-1] if v else None))

    # E
    t2 = q.evaluate("() => " + AFSPRAAK(AF2) + "[0].innerText")
    check('Afgesproken!' in t2 and 'Schaken' in t2 and 'Andere tijd' in t2, 'E. bevestigde afspraak: Afgesproken! (%r)' % t2[:100])
    t3 = q.evaluate("() => " + AFSPRAAK(AF3) + "[0].innerText")
    check('voorbij' in t3, 'E. afspraak die er niet meer is: voorbij (%r)' % t3)

    # F
    q.click('.spelkaart-invite')
    q.wait_for_timeout(1500)
    check(any(r[0] == 'messages' and str(r[1].get('content', '')).startswith('spelinvite:dammen:' + MARCEL + ':') for r in rpc), 'F. Invite stuurt meteen een nieuwe uitnodiging')
    ctx.close()

    # G
    ctx = context(b, locale='en-GB')
    nep_supabase(ctx, supa)
    q = open_chat(ctx, 'en')
    t = q.evaluate("() => { const k = " + GEMIST + "; return k ? k.innerText : '' }")
    check('You missed a game invite!' in t and 'Set a time' in t, 'G. Engels (%r)' % t[:80])
    t2 = q.evaluate("() => " + AFSPRAAK(AF2) + "[0].innerText")
    check("It's a date!" in t2, 'G. Engels: afgesproken (%r)' % t2[:80])
    b.close()
klaar()
