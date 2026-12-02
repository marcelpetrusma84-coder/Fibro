# proef384 (2 dec 2026, Marcel): pushmeldingen rustiger (☰ > Pushmeldingen op Home).
#  A. Android, nog nooit iets gekozen (geen rij op de server): "Vriend komt online" en "Likes" staan UIT, de rest AAN.
#     Geen iPhone-uitleg. (Ging mis op de oude versie: alles stond aan.)
#  B. iPhone (als app op het beginscherm): onder "Berichten en bellen: altijd aan" staat eerlijk dat de telefoon bij een
#     oproep niet overgaat.
#  C. Wie online zelf aanzette (rij op de server zonder 'online'): die schakelaar staat aan.
# python3 -I proef384.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000384'
STAND = {'rij': None}  # None = geen rij in chat_instellingen (nog nooit iets gekozen)

def antwoord(route, u, body):
    m = route.request.method
    een = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    if '/rest/v1/chat_instellingen' in u and m == 'GET':
        r = STAND['rij']
        if een: return route.fulfill(status=200 if r else 406, json=r if r else {'code': 'PGRST116'})
        return route.fulfill(status=200, json=[r] if r else [])
    if '/rest/v1/profiles' in u and m == 'GET' and ('id=eq.' + UID) in u:
        p = {'id': UID, 'username': 'marcel', 'is_moderator': False}
        return route.fulfill(status=200, json=p if een else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    if '/rest/v1/rpc/' in u: return route.fulfill(status=200, json=None)
    return None

IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'

def menu(b, ua, wie):
    ctx = context(b, user_agent=ua)
    nep_supabase(ctx, antwoord)
    inloggen(ctx, sessie(UID))
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html')
    wacht(pg, "() => window._profiel && window._profiel.id && typeof window.openMenu === 'function'", 20000)
    pg.evaluate("() => window.openMenu()")
    wacht(pg, "() => !!document.getElementById('menuPush-online')", 10000)
    pg.wait_for_timeout(600)  # de keuzes van de server (haalPushKeuzes)
    stand = pg.evaluate("""() => Object.fromEntries(['online', 'buzz', 'spel', 'vriend', 'gastenboek', 'like'].map(id => {
        const b = document.getElementById('menuPush-' + id); return [id, b ? b.getAttribute('aria-checked') : null] }))""")
    iphone = pg.evaluate("() => { const e = document.getElementById('menuPushIphone'); return e ? e.textContent : null }")
    ctx.close()
    return stand, iphone

with sync_playwright() as p:
    b = browser(p)
    stand, iphone = menu(b, ANDROID, 'android')
    check(stand['online'] == 'false' and stand['like'] == 'false', 'A. nog niets gekozen: online en likes staan uit (%s)' % stand)
    check(all(stand[k] == 'true' for k in ['buzz', 'spel', 'vriend', 'gastenboek']), 'A. buzz, spellen, vrienden en gastenboek staan aan (%s)' % stand)
    check(iphone is None, 'A. op Android geen iPhone-uitleg')

    stand, iphone = menu(b, IPHONE, 'iphone')
    check(bool(iphone) and 'niet over' in iphone, 'B. iPhone: uitleg dat de telefoon niet overgaat bij een oproep (%s)' % iphone)

    STAND['rij'] = {'push_uit': ['like']}
    stand, iphone = menu(b, ANDROID, 'online aan')
    check(stand['online'] == 'true' and stand['like'] == 'false', 'C. online zelf aangezet: aan; likes blijven uit (%s)' % stand)
    b.close()

klaar()
