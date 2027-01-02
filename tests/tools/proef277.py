# proef277 (10 nov 2026, groepschat stap 1): een groep maken en versleuteld kletsen (groep.html, groepsleutel.js,
# groepenlijst.js), met een nagebootste Supabase (de echte regels staan in sql/groepen.sql).
#  A. Chat: knop '+ Groep' en je groepen bovenaan de lijst (mijn_groepen), paars, met 2/50 leden
#  B. Nieuwe chat: Groepschat kiezen (voice en webcam kiesbaar), naam en Bram kiezen (teller), Groep maken
#     = maak_groep met de goede gegevens, en je staat in het gesprek
#  C. Marcel stuurt 'Hoi Bram 👋': op de server staat alleen 'g1:...' (niet leesbaar); bij Marcel staat het bericht
#  D. Bram opent de groep: hij leest 'Hoi Bram 👋' met de naam Marcel erboven
#  E. een sticker uit de stickerkeuze komt als plaatje binnen; 🎮 zegt dat samen spelen later komt (📷 en 🎤: proef279)
#  F. Instellingen openen de rangkeuze voor een bestaande groep; Marcel kan Lotte toevoegen
#  G. Engels; geen paginafouten
# python3 -I proef277.py <map>
import sys, os, time, json, socket, subprocess, tempfile, urllib.parse, uuid, functools, http.server, threading
from playwright.sync_api import sync_playwright
MAP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
fout = []
def check(ok, wat):
    print(('OK   ' if ok else 'FOUT ') + wat)
    if not ok: fout.append(wat)

MARCEL = 'aaaaaaaa-0000-4000-8000-000000000001'; BRAM = 'bbbb0001-0000-4000-8000-000000000002'; LOTTE = 'cccc0002-0000-4000-8000-000000000003'
NAAM = {MARCEL: 'Marcel', BRAM: 'Bram', LOTTE: 'Lotte'}
VRIENDEN = {MARCEL: [BRAM, LOTTE], BRAM: [MARCEL], LOTTE: [MARCEL]}
DB = {'sleutels': {}, 'groepen': [], 'leden': [], 'berichten': [], 'rpc': [], 'besloten': None, 'stemmen': {}, 'rangen': {}}
def token(uid): return json.dumps({"access_token": "tok-" + uid[:4], "refresh_token": "y", "token_type": "bearer", "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": {"id": uid}})
def nu(): return time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())

def server(uid):
    def supa(route):
        r = route.request; u = r.url; m = r.method
        obj = 'vnd.pgrst.object' in (r.headers.get('accept') or '')
        q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query)
        eq = lambda k: (q.get(k, [''])[0][3:] if q.get(k, [''])[0].startswith('eq.') else None)
        body = json.loads(r.post_data or '{}') if m in ('POST', 'PATCH') else {}
        lid = lambda g: any(l['groep_id'] == g and l['user_id'] == uid for l in DB['leden'])
        if '/rest/v1/rpc/' in u:
            naam = u.split('/rpc/')[1].split('?')[0]; DB['rpc'].append((uid, naam, body))
            owner = any(l['groep_id'] == body.get('p_groep') and l['user_id'] == uid and l['rol'] == 'beheerder' for l in DB['leden'])
            if naam == 'groep_verwijderen':
                if not owner: return route.fulfill(status=403,json={'code':'42501','message':'alleen owner'})
                if DB.get('verwijder_fout'): return route.fulfill(status=503,json={'code':'NETWORK','message':'offline'})
                for table in ('groepen','leden','berichten'):
                    DB[table] = [row for row in DB[table] if row.get('groep_id',row.get('id')) != body['p_groep']]
                return route.fulfill(status=200,json=True)
            if naam == 'groep_instellingen_status':
                g = next(g for g in DB['groepen'] if g['id'] == body['p_groep'])
                return route.fulfill(status=200, json={'versie':2,'rollen_beschikbaar':True,'besloten_beschikbaar':True,
                    'rangen_aan':g.get('rangen_aan',False),'rangen_alleen_beheerder':g.get('rangen_alleen_beheerder',False),
                    'rangen':[{'user_id':u,'rang':rang} for u,rang in DB['rangen'].items()] if owner or not g.get('rangen_alleen_beheerder') else []})
            if naam in ('groep_rang_instellen','groep_rangen_aanzetten','groep_rangen_zichtbaarheid'):
                if not owner: return route.fulfill(status=403,json={'code':'42501','message':'alleen owner'})
                g = next(g for g in DB['groepen'] if g['id'] == body['p_groep'])
                if naam == 'groep_rang_instellen':
                    if body['p_rang']: DB['rangen'][body['p_lid']] = body['p_rang']
                    else: DB['rangen'].pop(body['p_lid'],None)
                elif naam == 'groep_rangen_aanzetten': g['rangen_aan'] = body['p_aan']
                else: g['rangen_alleen_beheerder'] = body['p_alleen_beheerder']
                return route.fulfill(status=204,body='')
            if naam == 'groep_lid_rol_instellen':
                if not owner or body['p_lid'] == uid: return route.fulfill(status=403,json={'code':'42501','message':'alleen owner'})
                for l in DB['leden']:
                    if l['groep_id'] == body['p_groep'] and l['user_id'] == body['p_lid']: l['rol'] = body['p_rol']
                return route.fulfill(status=204, body='')
            if naam.startswith('groep_besloten_'):
                if naam == 'groep_besloten_start': DB['besloten'] = {'actief': True, 'besloten': False, 'gestart_op': nu(), 'ronde_id':str(uuid.uuid4())}; DB['stemmen'] = {}
                if naam in ('groep_besloten_stem_ronde','groep_besloten_finaliseer_ronde') and body['p_ronde'] != DB['besloten']['ronde_id']:
                    return route.fulfill(status=400,json={'code':'22023','message':'oude ronde'})
                if naam == 'groep_besloten_stem_ronde': DB['stemmen'][uid] = body['p_akkoord']
                if naam == 'groep_besloten_finaliseer_ronde':
                    if not owner or not all(DB['stemmen'].get(l['user_id']) is True for l in DB['leden'] if l['groep_id'] == body['p_groep']):
                        return route.fulfill(status=403,json={'code':'42501','message':'iedereen akkoord vereist'})
                    DB['besloten']['besloten'] = True; DB['besloten']['actief'] = False
                staat = dict(DB['besloten'] or {'actief':False,'besloten':False})
                staat['stemmen'] = [{'user_id':u,'akkoord':ja} for u,ja in DB['stemmen'].items()]
                staat['leden_ids'] = [l['user_id'] for l in DB['leden'] if l['groep_id'] == body['p_groep']]
                staat['aantal'] = len(staat['leden_ids'])
                return route.fulfill(status=200, json=staat)
            if naam == 'mijn_groepen':
                rij = [{'id': g['id'], 'naam': g['naam'], 'soort': g['soort'], 'leden': sum(1 for l in DB['leden'] if l['groep_id'] == g['id']), 'laatste': g['created_at']} for g in DB['groepen'] if lid(g['id'])]
                return route.fulfill(status=200, json=rij)
            if naam == 'maak_groep':
                if any(x not in VRIENDEN[uid] for x in body['p_leden']): return route.fulfill(status=403, json={'message': 'alleen vrienden'})
                g = {'id': str(uuid.uuid4()), 'naam': body['p_naam'], 'soort': body['p_soort'], 'maker': uid, 'created_at': nu()}
                DB['groepen'].append(g)
                DB['leden'].append({'groep_id': g['id'], 'user_id': uid, 'rol': 'beheerder'})
                for x in body['p_leden']: DB['leden'].append({'groep_id': g['id'], 'user_id': x, 'rol': 'lid'})
                return route.fulfill(status=200, json=g['id'])
            if naam == 'groep_leden_info':
                g = body['p_groep']
                if not lid(g): return route.fulfill(status=200, json=[])
                return route.fulfill(status=200, json=[{'id': l['user_id'], 'username': NAAM[l['user_id']], 'avatar_url': None, 'public_key': DB['sleutels'].get(l['user_id']), 'rol': l['rol']} for l in DB['leden'] if l['groep_id'] == g])
            if naam == 'groep_lid_toevoegen':
                DB['leden'].append({'groep_id': body['p_groep'], 'user_id': body['p_lid'], 'rol': 'lid'}); return route.fulfill(status=204, body='')
            return route.fulfill(status=200, json=None)
        if '/rest/v1/friendships' in u:
            return route.fulfill(status=200, json=[{'friend_id': v, 'profiles': {'id': v, 'username': NAAM[v], 'avatar_url': None, 'public_key': DB['sleutels'].get(v)}} for v in VRIENDEN[uid]])
        if '/rest/v1/groepen' in u:
            g = [x for x in DB['groepen'] if x['id'] == eq('id') and lid(x['id'])]
            return route.fulfill(status=200, json=(g[0] if g else None) if obj else g)
        if '/rest/v1/groep_berichten' in u:
            if m == 'POST':
                if not lid(body['groep_id']) or body['sender_id'] != uid: return route.fulfill(status=403, json={'message': 'rls'})
                b = dict(body, id=str(uuid.uuid4()), created_at=nu()); DB['berichten'].append(b)
                return route.fulfill(status=201, json=b if obj else [b])
            g = eq('groep_id')
            rij = sorted([b for b in DB['berichten'] if b['groep_id'] == g and lid(g)], key=lambda b: b['created_at'], reverse=True)
            return route.fulfill(status=200, json=rij)
        if '/rest/v1/profiles' in u:
            rij = {'id': uid, 'username': NAAM[uid], 'public_key': DB['sleutels'].get(uid)}
            return route.fulfill(status=200, json=rij if obj else [rij])
        if '/auth/v1/user' in u: return route.fulfill(status=200, json={'id': uid})
        return route.fulfill(status=200, json=[])
    return supa

SLEUTEL = """async (uid) => { const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey'])
  const b = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
  localStorage.setItem('fibro_privkey_' + uid, b(await crypto.subtle.exportKey('pkcs8', k.privateKey)))
  return b(await crypto.subtle.exportKey('spki', k.publicKey)) }"""

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import check as proefcheck, klaar
class _StaticHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p): return super().translate_path(p.removeprefix('/Fibro'))
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_StaticHandler, directory=MAP))
threading.Thread(target=srv.serve_forever, daemon=False).start()
BASIS = 'http://127.0.0.1:%d/Fibro/' % srv.server_port
toestellen = {}
def toestel(b, uid, taal='nl'):
    ctx = b.new_context(service_workers='block', locale='nl-NL', viewport={'width': 390, 'height': 844}, bypass_csp=True)  # wait_for_function gebruikt eval
    ctx.route('**/*supabase.co/**', server(uid))
    pg = ctx.new_page(); fouten = []
    pg.on('pageerror', lambda e: fouten.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto(BASIS + 'login.html')
    pg.evaluate("([t, en]) => { localStorage.setItem('sb-qmgatbphiplrfxrljtbe-auth-token', t); localStorage.setItem('fibro_opslagtip_later', String(Date.now())); if (en) localStorage.setItem('fibro_taal', 'en') }", [token(uid), taal == 'en'])
    DB['sleutels'][uid] = pg.evaluate(SLEUTEL, uid)
    return ctx, pg, fouten
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        mc, m, mf = toestel(b, MARCEL)
        bc, bp, bf = toestel(b, BRAM)
        # B
        m.goto(BASIS + 'groep.html'); m.wait_for_selector('#kiezen:not([hidden])')
        check(not m.is_disabled('.keuze[data-soort=voice]') and not m.is_disabled('.keuze[data-soort=webcam]') and not m.is_disabled('.keuze[data-soort=chat]'), 'B: groepschat kiesbaar, voice en webcam ook')
        m.click('.keuze[data-soort=chat]'); m.wait_for_selector('#vriendenLijst .vriend')
        check(m.locator('#vriendenLijst .vriend').count() == 2, 'B: twee vrienden om te kiezen')
        check(m.is_disabled('#maakKnop'), 'B: zonder naam en vrienden geen Groep maken')
        m.fill('#groepNaam', 'Zaterdag-gamers')
        m.click('#vriendenLijst .vriend[data-id="%s"] input' % BRAM)
        check(m.inner_text('#teller') == '2 van 50', 'B: teller 2 van 50 (%r)' % m.inner_text('#teller'))
        if os.environ.get('SHOT'): m.screenshot(path=os.environ['SHOT'] + '/kies.png')
        m.click('#maakKnop'); m.wait_for_selector('#gesprek:not([hidden])')
        mk = [x for x in DB['rpc'] if x[1] == 'maak_groep']
        check(len(mk) == 1 and mk[0][2] == {'p_naam': 'Zaterdag-gamers', 'p_soort': 'chat', 'p_leden': [BRAM]}, 'B: maak_groep met naam, soort en Bram (%s)' % mk)
        gid = DB['groepen'][0]['id']
        check(('groep.html?id=' + gid) in m.url, 'B: het adres is de groep')
        m.wait_for_function("document.getElementById('groepSub').textContent.includes('2')")
        check(m.inner_text('#groepTitel') == 'Zaterdag-gamers' and m.inner_text('#groepSub') == '2 leden', 'B: kop met naam en 2 leden')
        # C
        m.fill('#bericht', 'Hoi Bram 👋'); m.click('#verstuur')
        m.wait_for_selector('.b-rij.mijn .bubbel')
        check(len(DB['berichten']) == 1 and DB['berichten'][0]['content'].startswith('g1:') and 'Hoi' not in DB['berichten'][0]['content'], 'C: op de server alleen versleuteld')
        check(m.inner_text('.b-rij.mijn .bubbel') == 'Hoi Bram 👋', 'C: Marcel ziet zijn bericht')
        # E (sticker en spel)
        m.click('#stickerKnop'); m.wait_for_selector('#stickerRaster .sk-sticker')
        m.click('#stickerRaster .sk-sticker >> nth=0'); m.wait_for_function("document.querySelectorAll('.b-rij.mijn').length === 2")
        m.wait_for_timeout(300)
        check(m.locator('.b-rij.mijn img.b-sticker').count() == 1, 'E: sticker als plaatje bij Marcel')
        m.click('#spelKnop')   # 25 nov 2026: kaartspellen met de groep (groepkaartspel.js, proef340)
        check(m.wait_for_selector('.gk-spel[data-spel=eenendertigen]', timeout=5000) is not None, 'E: spel = kies een kaartspel voor de groep')
        m.click('.gk-annuleer')
        # D
        bp.goto(BASIS + 'groep.html?id=' + gid); bp.wait_for_selector('.b-rij .bubbel')
        bp.wait_for_function("document.querySelectorAll('.b-rij').length === 2")
        check(bp.inner_text('.b-rij .bubbel') == 'Hoi Bram 👋' and bp.inner_text('.b-rij .b-naam') == 'Marcel', 'D: Bram leest het bericht van Marcel (%r)' % bp.inner_text('.b-rij'))
        check(bp.locator('.b-rij img.b-sticker').count() == 1, 'E: Bram ziet de sticker')
        if os.environ.get('SHOT'): bp.screenshot(path=os.environ['SHOT'] + '/bram.png')
        check(bp.locator('.b-rij.mijn').count() == 0, 'D: bij Bram staan ze links (van een ander)')
        # A
        # chat.html loads many optional external media/fonts; the group UI is ready at DOMContentLoaded.
        m.goto(BASIS + 'chat.html', wait_until='domcontentloaded'); m.wait_for_selector('#groepenLijst .groep-item')
        check(m.inner_text('#groepenLijst .groep-item .vriend-naam') == 'Zaterdag-gamers' and m.get_attribute('#groepenLijst .groep-item', 'href') == 'groep.html?id=' + gid, 'A: groep bovenaan de chatlijst')
        check(m.inner_text('#groepenLijst .groep-item .groep-teller') == 'Groepschat · 2/50 leden', 'A: leden en maximum (%r)' % m.inner_text('#groepenLijst .groep-item .groep-teller'))
        achter = m.evaluate("getComputedStyle(document.querySelector('#groepenLijst .groep-item')).backgroundImage")
        check('gradient' in achter and '124, 58, 237' in achter, 'A: groep heeft een paarse balk (%s)' % achter[:80])
        if os.environ.get('SHOT'): m.screenshot(path=os.environ['SHOT'] + '/chat.png')
        check(m.get_attribute('#nieuweGroep', 'href') == 'groep.html', 'A: knop + Groep')
        # F
        m.goto(BASIS + 'groep.html?id=' + gid); m.wait_for_selector('.b-rij')
        m.set_viewport_size({'width':1280,'height':900})
        check(m.locator('#instellingenKnop').is_visible(), 'F: instellingen-tandwiel is zichtbaar op pc')
        m.click('#instellingenKnop'); m.wait_for_selector('#instellingenStart:not([hidden])')
        check(m.locator('#openRangInstellingen').is_visible() and m.locator('#openBeslotenInstellingen').is_visible() and m.locator('#openRolInstellingen').is_visible(), 'F: echte instellingen tonen rangen, besloten groep en rollen')
        m.click('#openRangInstellingen'); m.wait_for_selector('#rangInstelling:not([hidden])')
        check('Owner' in m.inner_text('#ledenLijst'), 'F: Marcel is Owner')
        check(m.locator('#ledenLijst input[type=range]').count() == 2,
              'F: Instellingen opent de rangschuiven voor deze bestaande groep')
        m.click('#paneelDicht')
        m.click('#ledenKnop'); m.wait_for_selector('#toevoegenLijst .klein-knop')
        if os.environ.get('SHOT'): m.screenshot(path=os.environ['SHOT'] + '/leden.png')
        m.click('#toevoegenLijst .klein-knop'); m.wait_for_timeout(600)
        check(any(x[1] == 'groep_lid_toevoegen' and x[2] == {'p_groep': gid, 'p_lid': LOTTE} for x in DB['rpc']), 'F: Lotte toegevoegd')
        check(m.locator('#ledenLijst .lid').count() == 3, 'F: nu drie leden')
        m.click('#paneelDicht'); m.click('#instellingenKnop'); m.click('#openRolInstellingen')
        m.select_option('#ledenLijst .lid[data-lid="%s"] select' % BRAM,'lezer')
        m.wait_for_function("() => document.querySelector('#ledenLijst .lid[data-lid=\"%s\"] .lid-rol').textContent === 'Reader'" % BRAM)
        bp.reload(); bp.wait_for_selector('#alleenLezenMelding:not([hidden])')
        check(bp.is_disabled('#bericht') and bp.is_disabled('#verstuur') and bp.is_disabled('#fotoKnop'), 'F: Reader ziet de berichten en kan niet schrijven of media plaatsen')
        bp.wait_for_function("() => document.querySelectorAll('.b-rij').length === 2")
        check(bp.locator('.b-rij').count() == 2, 'F: Reader kan de bestaande versleutelde berichten lezen')
        check(bp.locator('#instellingenKnop').is_visible(), 'F: Reader kan instellingen bekijken op mobiel')
        bp.click('#instellingenKnop');bp.click('#openRolInstellingen')
        check(bp.locator('#ledenLijst .rol-keuze').count()==0 and bp.locator('#instellingenLezen').is_visible(), 'F: Reader ziet rollen maar kan ze niet beheren')
        bp.click('#paneelDicht')
        m.click('#instellingenTerug'); m.click('#openBeslotenInstellingen'); m.click('#beslotenStart')
        m.wait_for_selector('#beslotenPrompt:not([hidden])'); m.click('#beslotenPromptAkkoord')
        m.wait_for_selector('#beslotenPrompt', state='hidden')
        check(m.is_disabled('#beslotenFinalize'), 'F: Owner kan niet vastzetten met alleen eigen akkoord')
        bp.reload(); bp.wait_for_selector('#beslotenPrompt:not([hidden])'); bp.click('#beslotenPromptAkkoord')
        bp.wait_for_selector('#beslotenPrompt', state='hidden')
        lc, lp, lf = toestel(b, LOTTE); lp.goto(BASIS + 'groep.html?id=' + gid)
        lp.wait_for_selector('#beslotenPrompt:not([hidden])'); lp.click('#beslotenPromptAkkoord')
        lp.wait_for_selector('#beslotenPrompt', state='hidden')
        m.click('#instellingenTerug'); m.click('#openBeslotenInstellingen')
        m.wait_for_function("() => !document.getElementById('beslotenFinalize').disabled")
        check(m.locator('#beslotenRad .besloten-deel.akkoord').count() == 3, 'F: alle drie de partjes zijn groen')
        m.click('#beslotenFinalize'); m.wait_for_selector('#beslotenFrame:not([hidden])')
        check('definitief besloten' in m.inner_text('#beslotenStatus'), 'F: finaliseren toont het echte kader')
        check(not lf, 'F: geen paginafouten bij derde deelnemer (%s)' % lf[:3]); lc.close()
        # H: hold the actual purple row, using mouse on PC and pointer events on mobile.
        m.goto(BASIS + 'chat.html', wait_until='domcontentloaded'); m.wait_for_selector('#groepenLijst .groep-item')
        rij = m.locator('#groepenLijst .groep-item'); box = rij.bounding_box()
        def houd(pg, seconds=3.15):
            r = pg.locator('#groepenLijst .groep-item').bounding_box()
            pg.mouse.move(r['x']+60,r['y']+20);pg.mouse.down();pg.wait_for_timeout(seconds*1000);pg.mouse.up()
        m.mouse.move(box['x']+60,box['y']+20);m.mouse.down();m.wait_for_timeout(2200)
        check(m.locator('.groep-verwijder-dialoog').count()==0,'H: geen vraag voor drie seconden')
        m.mouse.move(box['x']+100,box['y']+20);m.mouse.up();m.wait_for_timeout(1100)
        check(m.locator('.groep-verwijder-dialoog').count()==0,'H: bewegen breekt vasthouden af')
        houd(m);m.wait_for_selector('.groep-verwijder-dialoog[open]')
        check('Wilt u de groep verwijderen?' in m.inner_text('.groep-verwijder-dialoog'),'H: Owner krijgt de exacte Ja/Nee-vraag op pc')
        m.click('[data-nee]')
        check(len(DB['groepen'])==1 and not any(x[1]=='groep_verwijderen' for x in DB['rpc']),'H: Nee verwijdert niets en verstuurt geen write')
        bp.goto(BASIS + 'chat.html',wait_until='domcontentloaded');bp.wait_for_selector('#groepenLijst .groep-item')
        bp.locator('#groepenLijst .groep-item').dispatch_event('pointerdown',{'isPrimary':True,'pointerId':7,'pointerType':'touch','button':0,'clientX':60,'clientY':100})
        bp.wait_for_timeout(3300);bp.locator('#groepenLijst .groep-item').dispatch_event('pointerup',{'pointerId':7})
        check(bp.locator('.groep-verwijder-dialoog').count()==0,'H: Reader krijgt geen verwijdervraag op mobiel')
        DB['verwijder_fout']=True;houd(m);m.wait_for_selector('.groep-verwijder-dialoog[open]');m.click('[data-ja]')
        m.wait_for_selector('.groep-verwijder-dialoog [role=alert]:not([hidden])')
        check(m.locator('#groepenLijst .groep-item').count()==1 and len([x for x in DB['rpc'] if x[1]=='groep_verwijderen'])==1,'H: fout behoudt groep, write wordt niet automatisch herhaald')
        DB['verwijder_fout']=False;m.click('[data-ja]');m.wait_for_selector('.groep-verwijder-dialoog',state='detached')
        check(not DB['groepen'] and not DB['leden'] and not DB['berichten'] and m.locator('#groepenLijst .groep-item').count()==0,'H: Ja verwijdert de hele groep en de paarse kaart')
        check(not mf and not bf, 'G: geen paginafouten (%s %s)' % (mf[:2], bf[:2]))
        mc.close(); bc.close()
        # G Engels
        ec, e, ef = toestel(b, MARCEL, 'en')
        e.goto(BASIS + 'groep.html'); e.wait_for_selector('#kiezen:not([hidden])'); e.wait_for_timeout(300)
        t = e.inner_text('#kiezen')
        check('What kind of chat do you want to make?' in t and 'Group chat' in t and 'up to 4' in t and 'up to 8' in t, 'G: Engels (%r)' % t[:120])
        ec.close()
        b.close()
finally:
    if srv: srv.shutdown(); srv.server_close()
    if 'mf' in globals() and mf: print('Paginafouten Marcel:', mf[:8])
    if 'bf' in globals() and bf: print('Paginafouten Bram:', bf[:8])
for issue in fout: proefcheck(False, issue)
klaar(paginafouten=False)
