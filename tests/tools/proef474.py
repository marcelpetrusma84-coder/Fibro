# proef474 (18 dec 2026, Marcel: "maak een 5e knop van de store" en Stijl heet voortaan Profiel):
# de balk onderin heeft vijf knoppen: Home, Vrienden, Chat, Store, Profiel.
#  A. op Home, Vrienden, Chat, Store, Profiel en een vriend-profiel: vijf knoppen in die volgorde, de goede licht op
#  B. de namen passen op een smalle telefoon (360 px): geen naam loopt over zijn knop heen
#  C. Store in de balk opent de Store; vanuit de Store opent Profiel de profielpagina
#  D. op de profielpagina: geen Store-vakje meer bij de onderdelen, het eerste vakje heet "Over mij", de kop "Mijn profiel"
#  E. in het Engels: Home, Friends, Chat, Store, Profile
#  F. geen paginafouten
# Op de oude versie mislukt A al (vier knoppen, de laatste heet Stijl).
# python3 -I proef474.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
VRIEND = 'bbbb0001-0000-4000-8000-000000000002'
PROFIEL = {'id': UID, 'username': 'marcel', 'geblokkeerd': False, 'public_key': 'x' * 20}

BALK = r"""() => [...document.querySelectorAll('.bottom-nav > .nav-item')].map(n => {
  const l = n.querySelector('.nav-label')
  return { naam: l.textContent.trim(), aan: n.classList.contains('active'), past: l.scrollWidth <= n.clientWidth }
})"""


def supa(route, url, body):
    een = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
    if '/rest/v1/profiles' in url and route.request.method == 'GET':
        p = dict(PROFIEL) if UID in url else {'id': VRIEND, 'username': 'lotte', 'geblokkeerd': False}
        route.fulfill(status=200, json=p if een else [p]); return True
    if '/auth/v1/' in url: route.fulfill(status=200, json={'id': UID}); return True
    if route.request.method in ('POST', 'PATCH'): route.fulfill(status=201, json=[]); return True
    if een: route.fulfill(status=200, json=None); return True
    return None


NAMEN = ['Home', 'Vrienden', 'Chat', 'Store', 'Profiel']
PAGINAS = [('index.html', 'Home'), ('vrienden.html', 'Vrienden'), ('chat.html', 'Chat'), ('store.html', 'Store'),
           ('profiel.html', 'Profiel'), ('vriend-profiel.html?id=' + VRIEND, None)]

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, 360, 780)
    nep_supabase(ctx, supa)
    inloggen(ctx, sessie(UID), extra={'fibro_profiel_' + UID: {'naam': 'Marcel'}, 'fibro_eigennaam_gevraagd_' + UID: '1'})
    pg = nieuwe_pagina(ctx, 'nl')
    for adres, aan in PAGINAS:
        pg.goto(BASIS + adres)
        ok = wacht(pg, "() => document.querySelectorAll('.bottom-nav > .nav-item').length >= 4", 15000)
        balk = pg.evaluate(BALK) if ok else []
        check([k['naam'] for k in balk] == NAMEN, 'A: %s: vijf knoppen in de goede volgorde (%s)' % (adres, [k['naam'] for k in balk]))
        if aan: check([k['naam'] for k in balk if k['aan']] == [aan], 'A: %s: %s licht op' % (adres, aan))
        check(balk and all(k['past'] for k in balk), 'B: %s: alle namen passen op 360 px' % adres)

    # C. van Home naar de Store, en van de Store naar Profiel
    pg.goto(BASIS + 'index.html'); wacht(pg, "() => document.querySelectorAll('.bottom-nav > .nav-item').length === 5")
    pg.locator('.bottom-nav > .nav-item', has_text='Store').click()  # (menuschuif.js zet er een lens voor: geen nth-child)
    check(wacht(pg, "() => location.pathname.endsWith('/store.html')"), 'C: Store in de balk opent de Store')
    wacht(pg, "() => document.querySelectorAll('.bottom-nav > .nav-item').length === 5")
    check(pg.locator('.top-bar .terug').count() == 0, 'C: geen terugknop meer bovenin de Store (de balk is er)')
    pg.locator('.bottom-nav > .nav-item', has_text='Profiel').click()
    check(wacht(pg, "() => location.pathname.endsWith('/profiel.html')"), 'C: vanuit de Store opent Profiel de profielpagina')

    # D. de profielpagina zelf
    wacht(pg, "() => !!document.getElementById('tab-profiel')")
    check(pg.locator('#tab-store').count() == 0, 'D: geen Store-vakje meer bij de onderdelen')
    check(pg.inner_text('#tab-profiel').strip() == 'Over mij', 'D: het eerste vakje heet Over mij (%s)' % pg.inner_text('#tab-profiel').strip())
    check(pg.inner_text('.top-title').strip() == 'Mijn profiel', 'D: de kop heet Mijn profiel')
    pg.close()

    # E. in het Engels
    ctx2 = context(b, 360, 780)
    nep_supabase(ctx2, supa)
    inloggen(ctx2, sessie(UID), taal='en', extra={'fibro_profiel_' + UID: {'naam': 'Marcel'}, 'fibro_eigennaam_gevraagd_' + UID: '1'})
    q = nieuwe_pagina(ctx2, 'en')
    for adres in ['index.html', 'store.html']:
        q.goto(BASIS + adres)
        ok = wacht(q, "() => [...document.querySelectorAll('.bottom-nav .nav-label')].some(l => l.textContent.trim() === 'Friends')", 15000)
        namen = [k['naam'] for k in q.evaluate(BALK)] if ok else []
        check(namen == ['Home', 'Friends', 'Chat', 'Store', 'Profile'], 'E: %s in het Engels (%s)' % (adres, namen))
    q.goto(BASIS + 'profiel.html'); wacht(q, "() => (document.getElementById('tab-profiel')?.textContent || '').trim() === 'About me'")
    check(q.inner_text('#tab-profiel').strip() == 'About me', 'E: Over mij heet About me')
    b.close()

klaar()
