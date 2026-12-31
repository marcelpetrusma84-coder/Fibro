# proef543 (31 dec 2026, Marcel: 'op hetzelfde wifi-netwerk dat de data gesynct wordt'): 💻 je eigen pc, één keer koppelen en
# daarna werkt je telefoon hem bij (eigentoestel.js, eigenregels.js, koppelen.js, koppelwacht.js). Twee vensters met een
# nagemaakte server en Realtime; de gegevens gaan echt over WebRTC.
#  A. op je telefoon kies je 'Mijn eigen apparaat: altijd'; de pc krijgt alles en geen balk; het geheim gaat nooit naar de server
#  B. iets nieuws op je telefoon komt op de pc: tekst, een foto, een foto weg; Geomon niet; wat je op de pc speelde blijft
#  C. niets nieuws; je telefoon niet gevonden; je telefoon komt later
#  D. de pc uitgelogd (nieuw wachtwoord): niets gewist, uitleg op de inlogpagina; zelf inloggen = gewoon toestel
#  E. op je telefoon losgekoppeld: de pc wist alles; 12 uur koppelen werkt zoals altijd; de keuzes op de pc; Engels
# python3 -I proef543.py <map> [map voor schermfoto's]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from proefhulp import _b64
from proeftwee import Conn, rt
from playwright.sync_api import sync_playwright
FOTO = sys.argv[2] if len(sys.argv) > 2 else None
UID = 'aaaaaaaa-0000-4000-8000-000000000543'; VID = 'cccccccc-0000-4000-8000-000000000543'
def pas(sid):
    s = sessie(UID); d = s['access_token'].split('.')
    s['access_token'] = d[0] + '.' + _b64({'sub': UID, 'role': 'authenticated', 'exp': int(time.time()) + 7200, 'aud': 'authenticated', 'session_id': sid}) + '.' + sid; s['refresh_token'] = sid
    return s
S = {}; vragen = []; live = []

def server(wie):
    def f(route, u, b):
        def geef(x, status=200): route.fulfill(status=status, headers={'access-control-allow-origin': '*'}, json=x); return True
        if route.request.method == 'OPTIONS':
            route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}); return True
        vragen.append((wie, u, route.request.post_data or ''))
        if '/functions/v1/apparaat-koppelen' in u:
            S['status'] = 'klaar'; S['toestand'] = 'goed'; p = pas('pc'); dagen = 365 if S['blijvend'] else 0.5
            return geef({'uitslag': 'goed', 'tot': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 86400 * dagen)), 'telefoon': S['tel'], 'pas': {'access_token': p['access_token'], 'refresh_token': 'pc'}})
        if '/functions/' in u: return geef({})
        m = re.search(r'/rpc/(koppel_\w+)', u)
        if m:
            n = m[1]; pc_pas = (route.request.headers.get('authorization') or '').endswith('.pc')
            if n == 'koppel_nieuw': S.clear(); S.update(status='wacht', pub=b['p_publiek'], naam=b['p_naam'], sein={}, toestand='weg', blijvend=False); return geef({'id': VID, 'kort': 'ABCDEFGH', 'geheim': 'ab' * 32, 'seconden': 120})
            if n == 'koppel_stand': return geef({'status': S['status'], 'seconden': 50})
            if n == 'koppel_bekijk': return geef({'id': VID, 'publiek': S['pub'], 'naam': S['naam']})
            if n == 'koppel_akkoord': S.update(status='code', tel=b['p_publiek'], blijvend=b.get('p_blijvend') is True); return geef({'code': '0427', 'seconden': 60})
            if n == 'koppel_voortgang': return geef({'status': S['status']})
            if n == 'koppel_sein':
                if b.get('p_sein'): S['sein'][wie] = b['p_sein']
                return geef(S['sein'].get('pc' if wie == 'tel' else 'tel'))
            if n == 'koppel_lijst': return geef([{'id': VID, 'naam': S['naam'], 'gemaakt': '2026-12-31T08:00:00Z', 'tot': '2027-12-31T08:00:00Z', 'blijvend': S['blijvend'], 'ingelogd': S['toestand'] == 'goed'}] if S.get('toestand', 'weg') != 'weg' else [])
            if n in ('koppel_stop', 'koppel_afbreken'): S['toestand'] = 'weg'; return geef(True)
            if n == 'koppel_geldig': return geef(S.get('toestand') == 'goed' and pc_pas)
            if n == 'koppel_toestand': return geef(S.get('toestand', 'weg'))
        if '/auth/v1/token' in u and 'password' in u: return geef(pas('zelf'))
        if '/auth/v1/token' in u: return geef(pas('pc' if wie == 'pc' else 'tel'))
        if '/auth/v1/user' in u: return geef(sessie(UID)['user'])
        if '/auth/v1/logout' in u:
            if wie == 'pc' and S.get('toestand') == 'goed': S['toestand'] = 'uitgelogd'
            route.fulfill(status=204, headers={'access-control-allow-origin': '*'}); return True
        if '/profiles' in u:
            r = {'id': UID, 'username': 'Marcel', 'public_key': 'x' * 40, 'widgets': []}
            return geef(r if 'pgrst.object' in (route.request.headers.get('accept') or '') else [r])
    return f
class Lijn(Conn):
    def bericht(s, m):
        live.append(m if isinstance(m, str) else bytes(m).decode('latin1')); return super().bericht(m)

ZET = """async ([uid, wat]) => { const db = await new Promise(ok => { const r = indexedDB.open('FibroDB', 2); r.onupgradeneeded = e => { if (!e.target.result.objectStoreNames.contains('fotos')) e.target.result.createObjectStore('fotos', { keyPath: 'id' }) }; r.onsuccess = () => ok(r.result) })
  const t = db.transaction('fotos', 'readwrite'), s = t.objectStore('fotos')
  for (const [naam, maat] of wat) { if (!maat) { s.delete(naam + uid); continue } const g = new Uint8Array(maat); for (let i = 0; i < maat; i++) g[i] = i * 7 + maat; s.put(maat > 60000 ? { id: naam + uid, data: new Blob([g], { type: 'image/webp' }) } : { id: naam + uid, bytes: g.buffer }) }
  await new Promise(ok => { t.oncomplete = ok }); db.close() }"""
DB = """async () => { const db = await new Promise(ok => { const r = indexedDB.open('FibroDB', 2); r.onsuccess = () => ok(r.result) }); const a = await new Promise(ok => { const q = db.transaction('fotos').objectStore('fotos').getAll(); q.onsuccess = () => ok(q.result) }); db.close(); const uit = {}
  for (const r of a) { let v = r.data ?? r.bytes; if (v instanceof Blob) v = await v.arrayBuffer(); if (v instanceof ArrayBuffer) { let som = 0; for (const x of new Uint8Array(v)) som += x; uit[r.id] = [v.byteLength, som, r.data?.type || ''] } else uit[r.id] = 1 } return uit }"""
LS = "() => ({ ...localStorage })"
W = lambda *ids: json.dumps([{'id': i, 'icon': '✍', 'titel': i, 'aan': True, 'volgorde': n, 'w': 4, 'h': 2} for n, i in enumerate(ids)])
QUOTE = lambda t: json.dumps({'tekst': t, 'grootte': 16})
def foto(q, naam):
    if FOTO: q.screenshot(path=os.path.join(FOTO, 'proef543_%s.png' % naam))
def toestel(b, wie, s, extra, breed, taal='nl'):
    c = context(b, breed, 780); nep_supabase(c, server(wie)); c.route_web_socket('**/realtime/v1/websocket**', lambda w: rt['conns'].append(Lijn(w, UID))); inloggen(c, s, taal, extra)
    q = nieuwe_pagina(c, wie); return c, q
def home(q): q.goto(BASIS + 'index.html'); wacht(q, "() => !!window._uid && !!window._profiel", 20000)
def ls_zet(q, k, w): q.evaluate("([k, w]) => w === null ? localStorage.removeItem(k) : localStorage.setItem(k, w)", [k, w])
def koppel(tel, pc, knop, wis=False):
    pc.goto(BASIS + 'login.html'); pc.wait_for_selector('#koppel-knop'); wacht(pc, "() => !!document.getElementById('koppel-knop').onclick"); pc.click('#koppel-knop'); pc.wait_for_selector('#koppelLang', timeout=20000)
    tel.evaluate("u => { document.getElementById('koppelScherm')?.remove(); return import('./koppelen.js?v=1').then(m => m.openKoppelen(u)) }", UID); tel.wait_for_selector('#koppelScan')
    tel.evaluate("() => { document.querySelector('#koppelScherm details').open = true }"); tel.fill('#koppelTyp', pc.inner_text('#koppelLang')); tel.click('#koppelTypVerder'); tel.wait_for_selector('#koppelEigen')
    if knop == '#koppelEigen' and not wis: foto(tel, 'keuze'); check(tel.evaluate("() => document.documentElement.scrollWidth <= innerWidth") and 'alleen voor je eigen computer' in tel.inner_text('#koppelScherm'), 'A de keuze op je telefoon, met uitleg')
    tel.click(knop); tel.wait_for_selector('#koppelCode'); pc.wait_for_selector('#koppelCijfers', timeout=20000); pc.fill('#koppelCijfers', '0427')
    if wis: pc.wait_for_selector('#koppelVervang', timeout=15000); pc.click('#koppelVervang')
    ok = wacht(pc, "() => location.pathname.endsWith('index.html') && !!window._uid", 40000); wacht(tel, "() => /✓ Gekoppeld/.test(document.getElementById('koppelScherm').innerText)"); return ok
STAND = "() => document.getElementById('eigenStand')?.innerText || ''"
def bij(pc): # Nu bijwerken, en wachten tot het klaar is
    pc.wait_for_selector('#eigenNu:enabled', timeout=20000); pc.click('#eigenNu')
    return wacht(pc, "() => /Alles is bijgewerkt|lukte niet|niet gevonden|up to date/.test(document.getElementById('eigenStand').innerText)", 45000) and pc.evaluate(STAND)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-proxy-server', '--disable-features=WebRtcHideLocalIpsWithMdns'])
    ct, tel = toestel(b, 'tel', pas('tel'), {'fibro_privkey_' + UID: 'GEHEIM', 'fibro_widgets_profiel_' + UID: W('quote', 'mood'), 'quote_' + UID: QUOTE('Eerste spreuk'), 'fibro_profiel_' + UID: json.dumps({'naam': 'Marcel', 'bio': ''}),
                      'fibro_geomon_' + UID: '{"mijn":1}', 'fibro_sudoku_potje': '{"tel":1}'}, 360)
    tel.goto(BASIS + 'manifest.json'); tel.evaluate(ZET, [UID, [['foto_1_', 30000], ['foto_2_', 40000], ['groot_', 300000]]]); home(tel)
    # ── A ──
    cp, pc = toestel(b, 'pc', None, {}, 1000)
    check(koppel(tel, pc, '#koppelEigen') and S['blijvend'], 'A gekoppeld als eigen apparaat')
    o, t = pc.evaluate(LS), tel.evaluate(LS); vlag = json.loads(o['fibro_gekoppeld']); toest = json.loads(t['fibro_eigen_toestellen_' + UID])
    check(vlag['blijvend'] and vlag['band'] == toest[VID]['band'] and len(vlag['band']) == 44, 'A ze delen een geheim')
    check(not any(vlag['band'] in x[2] or vlag['band'] in x[1] for x in vragen), 'A dat geheim ging nooit naar de server')
    check('fibro_eigen_toestellen_' + UID not in o and 'fibro_geomon_' + UID not in o and pc.evaluate(DB)['groot_' + UID] == tel.evaluate(DB)['groot_' + UID], 'A alles is over, behalve Geomon en de lijst met apparaten')
    check(wacht(pc, "() => !!document.getElementById('eigenRegel')", 15000) and pc.locator('#koppelBalk').count() == 0 and 'Eerste spreuk' in pc.evaluate("() => document.body.innerText"), 'A op de pc staat je Home, met een regel onderaan'); foto(pc, 'pc')
    check(tel.inner_text('.koppel-rij span').endswith('blijft gekoppeld'), 'A op je telefoon staat hij in de lijst'); foto(tel, 'lijst')
    # ── B ──
    tel.goto(BASIS + 'manifest.json'); ls_zet(tel, 'quote_' + UID, QUOTE('Nieuwe spreuk')); ls_zet(tel, 'fibro_lettertype', 'Lora'); ls_zet(tel, 'fibro_geomon_' + UID, '{"mijn":2}')
    tel.evaluate(ZET, [UID, [['foto_1_', 0], ['foto_2_', 40001], ['nieuw_', 250000]]]); ls_zet(pc, 'fibro_sudoku_potje', '{"pc":5}'); ls_zet(pc, 'fibro_schaak_potje', '{"alleen":"pc"}')
    live.clear(); vragen.clear(); home(tel); tel.wait_for_timeout(3500); r = bij(pc); check('Alles is bijgewerkt' in str(r), 'B Nu bijwerken lukt (%s)' % r)
    o, dp, dt = pc.evaluate(LS), pc.evaluate(DB), tel.evaluate(DB)
    check('Nieuwe spreuk' in o['quote_' + UID] and o.get('fibro_lettertype') == 'Lora', 'B nieuwe tekst en lettertype zijn er')
    check(dp.get('nieuw_' + UID) == dt['nieuw_' + UID] and dp['foto_2_' + UID] == dt['foto_2_' + UID] and 'foto_1_' + UID not in dp and 'groot_' + UID in dp, 'B nieuwe foto erbij, veranderde foto anders, weggegooide foto weg')
    check('fibro_geomon_' + UID not in o and o['fibro_sudoku_potje'] == '{"pc":5}' and 'fibro_schaak_potje' in o, 'B geen Geomon, en je spellen op de pc blijven')
    seintjes = [x for x in live if 'toestellen-' in x]; check(len(seintjes) > 3 and not any('candidate' in x or 'spreuk' in x or 'ufrag' in x for x in seintjes), 'B wat over het kanaal gaat, is niet te lezen (%d)' % len(seintjes))
    check(not any('spreuk' in x[2] for x in vragen), 'B er gaat niets van je Home via de server')
    check(pc.locator('#eigenNieuw').count() == 1, 'B kaartje: er is iets nieuws'); foto(pc, 'nieuw')
    pc.evaluate("() => { window.__oud = 1 }"); pc.click('#eigenToon'); check(wacht(pc, "() => !window.__oud && !!window._uid && !!document.body && document.body.innerText.includes('Nieuwe spreuk')", 20000), 'B Laat zien'); check('Laatst bijgewerkt' in (wacht(pc, "() => /Laatst/.test(document.getElementById('eigenStand')?.innerText || '')") and pc.evaluate(STAND) or ''), 'B met de tijd erbij')
    # ── C ──
    r = bij(pc); check('Alles is bijgewerkt' in str(r) and pc.locator('#eigenNieuw').count() == 0, 'C niets nieuws: geen kaartje (%s)' % r)
    tel.goto(BASIS + 'manifest.json'); [c.sluit() for c in rt['conns'] if not c.dicht and len(c.topics) == 0]; r = bij(pc); check('niet gevonden' in str(r), 'C telefoon dicht: uitleg (%s)' % r)
    ls_zet(tel, 'quote_' + UID, QUOTE('Vanzelf gekomen'))
    pc.goto(BASIS + 'manifest.json'); pc.evaluate("async u => { const m = await import('./eigentoestel.js?v=1'), s = await m.leesStaat(u); await m.bewaarStaat(u, { ...s, tijd: 1 }) }", UID); home(pc); pc.wait_for_timeout(1500); home(tel)
    check(wacht(pc, "() => /Vanzelf gekomen/.test(localStorage.getItem('quote_%s'))" % UID, 45000), 'C je telefoon gaat later open: het gaat vanzelf')
    check(wacht(pc, "() => !!document.getElementById('eigenNieuw')"), 'C en je ziet dat er iets nieuws is')
    # ── D ──
    S['toestand'] = 'uitgelogd'; pc.goto(BASIS + 'index.html'); check(wacht(pc, "() => location.pathname.endsWith('login.html') && /uitgelogd/.test(document.getElementById('login-msg')?.textContent || '') && document.getElementById('login-msg').offsetHeight > 20", 25000), 'D nieuw wachtwoord op je telefoon: de pc zegt dat hij is uitgelogd'); foto(pc, 'uitgelogd')
    o = pc.evaluate(LS); check('fibro_privkey_' + UID in o and 'nieuw_' + UID in pc.evaluate(DB) and 'fibro_gekoppeld' in o, 'D er is niets gewist')
    check(koppel(tel, pc, '#koppelEigen', wis=True) and json.loads(pc.evaluate(LS)['fibro_gekoppeld'])['band'] != vlag['band'], 'D opnieuw koppelen kan gewoon')
    pc.wait_for_selector('#eigenRegel', timeout=15000); pc.evaluate("() => { import('./koppelwacht.js?v=1').then(m => m.vraagStoppen()) }"); pc.wait_for_selector('#eigenHoofd'); foto(pc, 'stoppen'); pc.click('#eigenHoofd')
    check(wacht(pc, "() => location.pathname.endsWith('login.html') && /hoofdtoestel/.test(document.getElementById('login-msg')?.textContent || '') && document.getElementById('login-msg').offsetHeight > 20", 20000) and 'fibro_privkey_' + UID in pc.evaluate(LS), 'D telefoon kwijt: inloggen, en niets gewist')
    pc.evaluate("s => localStorage.setItem('sb-qmgatbphiplrfxrljtbe-auth-token', JSON.stringify(s))", pas('zelf')); pc.goto(BASIS + 'index.html')
    check(wacht(pc, "() => !localStorage.getItem('fibro_gekoppeld') && !!window._uid && location.pathname.endsWith('index.html')", 25000), 'D met je eigen wachtwoord ingelogd: een gewoon toestel')
    # 31 dec 2026: koppelwacht.js haalt de vlag weg en ververst dan de pagina; wacht tot die verversing klaar is (ging soms mis op GitHub)
    pc.wait_for_timeout(1500); pc.wait_for_load_state('load'); wacht(pc, "() => !!window._uid && location.pathname.endsWith('index.html')", 25000)
    o = pc.evaluate(LS); check('Vanzelf gekomen' in o['quote_' + UID] and 'nieuw_' + UID in pc.evaluate(DB) and S['toestand'] == 'weg', 'D met alles erop en eraan'); cp.close()
    # ── E ──
    cp, pc = toestel(b, 'pc', None, {}, 1000); koppel(tel, pc, '#koppelEigen'); tel.evaluate("() => { window.confirm = t => { window.__v = t; return true } }")
    tel.click('.koppel-rij button'); check(wacht(tel, "() => !document.querySelector('.koppel-rij')") and 'gewist' in tel.evaluate("() => window.__v") and 'fibro_eigen_toestellen_' + UID not in tel.evaluate(LS), 'E loskoppelen op je telefoon')
    pc.goto(BASIS + 'index.html'); check(wacht(pc, "() => location.pathname.endsWith('login.html') && !Object.keys(localStorage).some(k => k.includes('%s') || k === 'fibro_gekoppeld')" % UID, 25000), 'E de pc wist alles'); pc.wait_for_timeout(600); check(not [k for k in pc.evaluate(DB) if UID in k], "E ook de foto's"); cp.close()
    cp, pc = toestel(b, 'pc', None, {}, 1000); check(koppel(tel, pc, '#koppelJa') and not S['blijvend'] and wacht(pc, "() => !!document.getElementById('koppelBalk')", 15000) and 'band' not in json.loads(pc.evaluate(LS)['fibro_gekoppeld']) and 'fibro_eigen_toestellen_' + UID not in tel.evaluate(LS), 'E voor 12 uur: zoals altijd, zonder bijwerken'); cp.close()
    cp, pc = toestel(b, 'pc', None, {}, 1000, 'en'); koppel(tel, pc, '#koppelEigen'); pc.wait_for_selector('#eigenRegel', timeout=15000); t = pc.inner_text('#eigenRegel'); check('Your own device' in t and 'Update now' in t, 'E Engels (%s)' % t.replace('\n', ' | ')[:120])
    b.close()
klaar()
