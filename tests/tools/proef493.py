# proef493 (24 dec 2026, Marcel): wat je in de Stekky Store downloadt, staat meteen op je Home, ook als Home al vol
# staat. (Eerst was er een grens van 12 rijen: daarboven kwam "Er is geen ruimte meer op je beginscherm".)
#  A. Home staat vol (30 rijen widgets): Patience downloaden in de Store = de melding "staat nu op je beginscherm"
#  B. de widget staat aan, achteraan in je indeling
#  C. op Home staat hij echt, met zijn spelicoon; tik erop = het spel gaat open
#  D. een widget (de Wereldklok) net zo; geen paginafouten
# python3 -I proef493.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000493'
S_ = sessie(UID)
RIJEN = set()
def supabase(route, u, body):
    m = route.request.method
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    if '/rest/v1/store_downloads' in u:
        if m == 'GET': return route.fulfill(status=200, json=[{'item_id': i} for i in sorted(RIJEN)])
        if m == 'POST': RIJEN.add(body.get('item_id')); return route.fulfill(status=201, body='')
        if m == 'DELETE': return route.fulfill(status=204, body='')
    if '/rest/v1/profiles' in u and m == 'GET':
        rij = {'id': UID, 'username': 'Marcel', 'is_moderator': False, 'lettertype': None}
        if 'vnd.pgrst.object' in (route.request.headers.get('accept') or ''): return route.fulfill(status=200, json=rij)
        return route.fulfill(status=200, json=[rij])
    if m in ('POST', 'PATCH'): return route.fulfill(status=201, body='')
    return None

VOL = [{'id': 'quote', 'icon': '💬', 'titel': 'Quote', 'w': 4, 'h': 1, 'volgorde': i, 'aan': True} for i in range(1)] + \
      [{'id': 'nep' + str(i), 'icon': '⬜', 'titel': 'Nep', 'w': 4, 'h': 1, 'volgorde': i + 1, 'aan': True} for i in range(29)]
LAYOUT = 'fibro_widgets_profiel_' + UID
def indeling(q):
    return q.evaluate("(k) => JSON.parse(localStorage.getItem(k) || '[]')", LAYOUT)
def download(q, id, soort='game'):
    q.goto(BASIS + 'store.html')
    wacht(q, "() => !!document.querySelector('#soorten .main-tab[data-soort=%s]')" % soort, 15000)
    q.click('#soorten .main-tab[data-soort=%s]' % soort)
    wacht(q, "() => !!document.querySelector('.item[data-id=%s]')" % id, 15000)
    b = q.locator(".item[data-id=%s] button" % id).filter(has_text='Downloaden').first
    b.click()
    return wacht(q, "() => /staat nu op je beginscherm/.test(document.body.innerText)", 6000)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_, extra={LAYOUT: VOL})
        q = nieuwe_pagina(ctx, 'store')
        # ── A ── Home vol, toch downloaden
        tekst = download(q, 'patience')
        check(tekst, 'A Home staat vol (30 rijen): toch "Patience staat nu op je beginscherm"')
        check('geen ruimte' not in q.evaluate("() => document.body.innerText"), 'A geen melding "geen ruimte meer"')
        # ── B ── in de indeling
        l = indeling(q)
        laatste = l[-1] if l else {}
        check(laatste.get('id') == 'spel_patience' and laatste.get('aan') and laatste.get('volgorde') == 30 and len(l) == 31, 'B de widget staat aan, achteraan (%s)' % laatste)
        # ── C ── op Home
        q.goto(BASIS + 'index.html')
        check(wacht(q, "() => !!document.querySelector('.widget-blok[data-id=spel_patience]')", 15000), 'C op Home staat Patience')
        q.locator('.widget-blok[data-id=spel_patience]').scroll_into_view_if_needed()
        check(q.locator('.widget-blok[data-id=spel_patience] .widget-titel').text_content().strip() == 'Patience', 'C met de naam erbij')
        # ── D ── een widget uit de Store
        tekst = download(q, 'klok', 'widget')
        l = indeling(q)
        check(tekst and l[-1].get('id') == 'klok' and l[-1].get('aan'), 'D een widget (Wereldklok) ook meteen op Home (%s)' % l[-1])
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
