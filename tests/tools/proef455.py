# proef455 (16 dec 2026, Marcel): na een gemiste (video)oproep een beltijd afspreken, net als na een gemiste
# spel-uitnodiging (spelafspraak.js, maakBelGemistKaart).
#  A. Bram belde Marcel, Marcel nam niet op: in de chat staat "Je hebt een oproep gemist!" met 📞 Terugbellen en
#     ⏰ Tijd instellen; bij een gemiste video-oproep "Je hebt een video-oproep gemist!". Een oude gemiste oproep (meer
#     dan een week) blijft een rode regel, en een oproep van Marcel zelf ("niet opgenomen") ook gewoon een regel.
#  B. ⏰ Tijd instellen: de tijdkiezer vraagt "Wanneer kun je bellen?", Morgen 20:00 -> spel_tijd_voorstellen(Bram,
#     'bellen', morgen 20:00); bij de video-oproep met 'videobellen'
#  C. Bram stelde een beltijd voor: "Bram wil met je bellen" met ✅ Bevestigen -> spel_tijd_bevestigen(id)
#  D. Een afgesproken videobeltijd die nu is: "Het is tijd!" en 📹 Nu bellen -> het belscherm met Bram
#  E. 📞 Terugbellen -> het belscherm met Bram
#  F. Engels
# Op de oude versie mislukt A t/m F: een gemiste oproep is daar alleen een rode regel, zonder knoppen.
# python3 -I proef455.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
from datetime import datetime, timedelta, timezone

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'
AF1 = '11111111-0000-4000-8000-000000000001'   # beltijd voorgesteld door Bram (Marcel moet bevestigen)
AF2 = '22222222-0000-4000-8000-000000000002'   # videobeltijd, bevestigd, nu
nu = datetime.now(timezone.utc)
z = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S.000Z')
rpc = []
bericht = lambda n, van, naar, inhoud, wanneer: {"id": "m0000000-0000-4000-8000-00000000000%d" % n, "sender_id": van,
                                                 "receiver_id": naar, "content": inhoud, "created_at": z(wanneer)}
BERICHTEN = [  # nieuwste eerst (zoals de app vraagt)
    bericht(6, BRAM, MARCEL, "spelafspraak:" + AF2, nu - timedelta(minutes=1)),
    bericht(5, BRAM, MARCEL, "spelafspraak:" + AF1, nu - timedelta(minutes=2)),
    bericht(4, MARCEL, BRAM, "oproep:gemist:a:0", nu - timedelta(minutes=3)),
    bericht(3, BRAM, MARCEL, "oproep:gemist:v:0", nu - timedelta(minutes=5)),
    bericht(2, BRAM, MARCEL, "oproep:gemist:a:0", nu - timedelta(minutes=8)),
    bericht(1, BRAM, MARCEL, "oproep:gemist:a:0", nu - timedelta(days=9)),
]
AFSPRAKEN = {
    AF1: {"id": AF1, "spel": "bellen", "speler_a": BRAM, "speler_b": MARCEL, "tijd": z(nu + timedelta(hours=3)), "voorgesteld_door": BRAM, "status": "voorgesteld"},
    AF2: {"id": AF2, "spel": "videobellen", "speler_a": BRAM, "speler_b": MARCEL, "tijd": z(nu + timedelta(minutes=2)), "voorgesteld_door": BRAM, "status": "bevestigd"},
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
    if '/rest/v1/friendships' in u:
        return route.fulfill(status=200, json=[{"user_id": MARCEL, "friend_id": BRAM, "status": "accepted", "profiles": vr}])
    if '/rest/v1/profiles' in u and m == 'GET':
        if enkel: return route.fulfill(status=200, json=vr if BRAM in u else ik)
        return route.fulfill(status=200, json=[vr] if ('in.' in u or BRAM in u) else [ik])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json={"id": MARCEL, "aud": "authenticated"})
    if '/functions/v1/' in u: return route.fulfill(status=200, json={})
    return None


KAARTEN = "[...document.querySelectorAll('#messages .spelkaart-belgemist')]"
AFSPRAAK = lambda id: "document.querySelector('#messages .spelkaart-rij[data-afspraak=\"" + id + "\"]')"


def open_chat(ctx, taal='nl'):
    inloggen(ctx, sessie(MARCEL), taal=taal)
    q = nieuwe_pagina(ctx, 'chat-' + taal)
    q.goto(BASIS + 'chat.html?vriend=' + BRAM)
    wacht(q, "() => " + KAARTEN + ".length >= 2 && document.querySelectorAll('#messages .spelkaart').length >= 4", 15000)
    return q


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b)
    nep_supabase(ctx, supa)
    q = open_chat(ctx)

    # A
    k = q.evaluate("() => " + KAARTEN + ".map(r => r.innerText)")
    check(len(k) == 2, 'A. twee kaarten voor de twee gemiste oproepen van deze week (%d)' % len(k))
    check(len(k) == 2 and 'Je hebt een oproep gemist!' in k[0] and 'Bram' in k[0] and 'Terugbellen' in k[0] and 'Tijd instellen' in k[0],
          'A. kaart "oproep gemist" met Terugbellen en Tijd instellen (%r)' % (k[0][:120] if k else ''))
    check(len(k) == 2 and 'Je hebt een video-oproep gemist!' in k[1], 'A. kaart "video-oproep gemist" (%r)' % (k[1][:80] if len(k) > 1 else ''))
    regels = q.evaluate("() => [...document.querySelectorAll('#messages .belregel')].map(r => [r.className, r.innerText])")
    check(any('gemist' in c and 'Gemiste oproep' in t for c, t in regels), 'A. een oude gemiste oproep blijft een rode regel (%s)' % regels)
    check(any('niet opgenomen' in t for c, t in regels), 'A. mijn eigen oproep blijft een regel "niet opgenomen"')
    check(not q.evaluate("() => document.getElementById('messages').innerText.includes('oproep:')"), 'A. geen code in de chat')

    # B
    q.click('.spelkaart-belgemist >> nth=0 >> .spelkaart-tijdknop')
    check(wacht(q, "() => !!document.getElementById('speltijdKiezer')", 4000), 'B. tijdkiezer open')
    titel = q.evaluate("() => document.querySelector('#speltijdKiezer h3').innerText")
    check('Wanneer kun je bellen?' in titel, 'B. de kiezer vraagt naar bellen (%r)' % titel)
    q.click("#speltijdKiezer .speltijd-snel button:has-text('Morgen 20:00')")
    q.click('#speltijdKiezer .speltijd-ok')
    wacht(q, "() => !document.getElementById('speltijdKiezer')", 4000)
    q.wait_for_timeout(500)
    v = [r for r in rpc if r[0] == 'spel_tijd_voorstellen']
    verwacht = q.evaluate("() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(20, 0, 0, 0); return d.toISOString() }")
    check(v and v[-1][1].get('p_vriend') == BRAM and v[-1][1].get('p_spel') == 'bellen' and v[-1][1].get('p_tijd') == verwacht and v[-1][1].get('p_afspraak') is None,
          'B. spel_tijd_voorstellen(Bram, bellen, morgen 20:00) (%s)' % (v[-1] if v else None))
    q.click('.spelkaart-belgemist >> nth=1 >> .spelkaart-tijdknop')
    wacht(q, "() => !!document.getElementById('speltijdKiezer')", 4000)
    q.click('#speltijdKiezer .speltijd-ok')
    q.wait_for_timeout(500)
    v = [r for r in rpc if r[0] == 'spel_tijd_voorstellen']
    check(len(v) == 2 and v[-1][1].get('p_spel') == 'videobellen', 'B. bij een video-oproep: videobellen (%s)' % (v[-1] if v else None))

    # C
    t = q.evaluate("() => " + AFSPRAAK(AF1) + ".innerText")
    check('Bram wil met je bellen' in t and 'Bevestigen' in t and 'Andere tijd' in t, 'C. "Bram wil met je bellen" met Bevestigen (%r)' % t[:120])
    q.click('.spelkaart-rij[data-afspraak="%s"] .spelkaart-bevestig' % AF1)
    q.wait_for_timeout(500)
    check(['spel_tijd_bevestigen', {'p_afspraak': AF1}] in rpc, 'C. Bevestigen -> spel_tijd_bevestigen(id)')

    # D
    t = q.evaluate("() => " + AFSPRAAK(AF2) + ".innerText")
    check('Het is tijd!' in t and 'Nu bellen' in t and 'Videobellen' in t, 'D. videobeltijd nu: Het is tijd! en Nu bellen (%r)' % t[:120])
    q.click('.spelkaart-rij[data-afspraak="%s"] .spelkaart-nu' % AF2)
    try: q.wait_for_url('**/bellen.html?vriend=' + BRAM + '*', timeout=6000); ok = True
    except Exception: ok = False
    check(ok, 'D. Nu bellen -> het belscherm met Bram (%s)' % q.url)

    # E
    q.goto(BASIS + 'chat.html?vriend=' + BRAM)
    wacht(q, "() => " + KAARTEN + ".length >= 2", 15000)
    q.click('.spelkaart-belgemist >> nth=0 >> .spelkaart-terugbel')
    try: q.wait_for_url('**/bellen.html?vriend=' + BRAM + '*', timeout=6000); ok = True
    except Exception: ok = False
    check(ok, 'E. Terugbellen -> het belscherm met Bram (%s)' % q.url)
    ctx.close()

    # F
    ctx = context(b, locale='en-GB')
    nep_supabase(ctx, supa)
    q = open_chat(ctx, 'en')
    k = q.evaluate("() => " + KAARTEN + ".map(r => r.innerText)")
    check(k and 'You missed a call!' in k[0] and 'Call back' in k[0] and 'Set a time' in k[0], 'F. Engels (%r)' % (k[0][:80] if k else ''))
    t = q.evaluate("() => " + AFSPRAAK(AF1) + ".innerText")
    check('Bram wants to call you' in t, 'F. Engels: beltijd (%r)' % t[:80])
    b.close()
klaar()
