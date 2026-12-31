# proef552 (31 dec 2026, Marcel: 'je pc koppelen: dat mislukte soms als de computer het erg druk had'): 🔗 koppelen met trage
# apparaten (koppelen.js, koppelregels.js). Twee vensters met een nagemaakte server; de gegevens gaan echt over WebRTC.
#  A. een trage telefoon: hij zegt '✓ Gekoppeld', de koppeling blijft staan en de pc wordt niet gewist
#  B. dezelfde trage telefoon, en de pc hangt te vroeg op (zoals een oudere versie): nog steeds goed
#  C. het internet hapert even bij het verbinden: het gaat gewoon door
#  D. een trage pc: alles is al binnen, maar het opslaan duurt langer dan de wachttijd
#  E. de lijn is net open en zegt heel even weer 'connecting' (dat doet Chrome soms als het druk is)
#  F. de pc valt echt weg: dan zegt je telefoon wel dat het mislukt is
# python3 -I proef552.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000552'; VID = 'cccccccc-0000-4000-8000-000000000552'
TEL, PC = sessie(UID), sessie(UID)
PC['refresh_token'] = 'pc'; d = PC['access_token'].split('.'); PC['access_token'] = d[0] + '.' + d[1] + '.pc'
S = {}; hapert = {'tel': 0, 'pc': 0}

def server(wie):
    def f(route, u, b):
        def geef(x): route.fulfill(status=200, headers={'access-control-allow-origin': '*'}, json=x); return True
        if route.request.method == 'OPTIONS':
            route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}); return True
        if '/functions/v1/apparaat-koppelen' in u:
            S.update(status='klaar', geldig=True)
            return geef({'uitslag': 'goed', 'tot': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 43200)), 'telefoon': S['tel'], 'pas': {'access_token': PC['access_token'], 'refresh_token': 'pc'}})
        if '/functions/' in u: return geef({})
        m = re.search(r'/rpc/(koppel_\w+)', u)
        if m:
            n = m[1]
            if n == 'koppel_nieuw':
                S.clear(); S.update(status='wacht', pub=b['p_publiek'], naam=b['p_naam'], sein={}, geldig=False, gestopt=0)
                return geef({'id': VID, 'kort': 'ABCDEFGH', 'geheim': 'ab' * 32, 'seconden': 120})
            if n in ('koppel_stand', 'koppel_voortgang'): return geef({'status': S['status'], 'seconden': 50})
            if n == 'koppel_bekijk': return geef({'id': VID, 'publiek': S['pub'], 'naam': S['naam']})
            if n == 'koppel_akkoord': S.update(status='code', tel=b['p_publiek']); return geef({'code': '0427', 'seconden': 60})
            if n == 'koppel_sein':
                if hapert[wie] > 0: hapert[wie] -= 1; route.abort('connectionreset'); return True
                if b.get('p_sein'): S['sein'][wie] = b['p_sein']
                return geef(S['sein'].get('pc' if wie == 'tel' else 'tel'))
            if n == 'koppel_lijst': return geef([{'id': VID, 'naam': S['naam'], 'gemaakt': '2026-12-31T10:00:00Z', 'tot': '2099-12-31T22:00:00Z'}] if S.get('geldig') else [])
            if n in ('koppel_stop', 'koppel_afbreken'): S.update(status='dicht', geldig=False, gestopt=S['gestopt'] + 1); return geef(True)
            if n == 'koppel_geldig': return geef(bool(S.get('geldig')))
        if '/auth/v1/user' in u: return geef(TEL['user'])
        if '/auth/v1/logout' in u: route.fulfill(status=204, headers={'access-control-allow-origin': '*'}); return True
        if '/profiles' in u:
            r = {'id': UID, 'username': 'Marcel', 'public_key': 'x' * 40, 'widgets': []}
            return geef(r if 'pgrst.object' in (route.request.headers.get('accept') or '') else [r])
    return f

# elk ontvangen pakketje kost extra tijd, of een wachttijd in de app is veel korter
TRAAG = lambda ms: "(() => { const e = SubtleCrypto.prototype.decrypt; SubtleCrypto.prototype.decrypt = async function (...a) { const r = await e.apply(this, a); await new Promise(k => setTimeout(k, window.__traag ?? %d)); return r } })()" % ms
KORT = lambda van, tot: "(() => { const e = window.setTimeout; window.setTimeout = (f, ms, ...a) => e(f, ms === %d ? %d : ms, ...a) })()" % (van, tot)
WIEBEL = """(() => { const O = window.RTCPeerConnection; window.RTCPeerConnection = class extends O { constructor(...a) { super(...a); this.addEventListener('datachannel', e => {
  if (!window.__wiebel) return; const d = e.channel, echt = Object.getOwnPropertyDescriptor(RTCDataChannel.prototype, 'readyState').get, stuur = d.send; let tot = 0
  Object.defineProperty(d, 'readyState', { get() { if (!tot) { tot = Date.now() + 400; return 'open' } return Date.now() < tot ? 'connecting' : echt.call(d) } })
  d.send = b => { if (d.readyState !== 'open') throw new Error('nog niet open'); window.__wiebel++; return stuur.call(d, b) } }) } } })()"""
VEL = "document.getElementById('koppelScherm').innerText"

def pc_open(b, *scripts):
    c = context(b, 1000, 800); nep_supabase(c, server('pc')); inloggen(c, None, 'nl')
    for s in scripts: c.add_init_script(s)
    q = nieuwe_pagina(c, 'pc'); q.goto(BASIS + 'login.html'); return c, q
def begin(tel, pc):
    pc.wait_for_selector('#koppel-knop'); wacht(pc, "() => !!document.getElementById('koppel-knop').onclick"); pc.click('#koppel-knop'); pc.wait_for_selector('#koppelLang', timeout=20000)
    tel.evaluate("u => { document.getElementById('koppelScherm')?.remove(); return import('./koppelen.js?v=1').then(m => m.openKoppelen(u)) }", UID); tel.wait_for_selector('#koppelScan')
    tel.evaluate("() => { document.querySelector('#koppelScherm details').open = true }"); tel.fill('#koppelTyp', pc.inner_text('#koppelLang')); tel.click('#koppelTypVerder')
    tel.wait_for_selector('#koppelJa'); tel.click('#koppelJa'); tel.wait_for_selector('#koppelCode'); pc.wait_for_selector('#koppelCijfers', timeout=20000); pc.fill('#koppelCijfers', '0427')
def goed(tel, pc, wat):
    wacht(tel, "() => /✓ Gekoppeld|niet vinden|lukte niet/.test(%s)" % VEL, 45000)
    check('✓ Gekoppeld' in tel.evaluate('() => ' + VEL), wat + ': je telefoon zegt dat het gelukt is')
    check(wacht(pc, "() => location.pathname.endsWith('index.html') && !!document.getElementById('koppelBalk')", 40000), wat + ': Stekky gaat open op de pc')
    pc.wait_for_timeout(1000)
    check(S['geldig'] and S['gestopt'] == 0 and pc.evaluate("u => localStorage.getItem('fibro_privkey_' + u)", UID) == 'GEHEIM', wat + ': de koppeling blijft staan en er is niets gewist')

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-proxy-server', '--disable-features=WebRtcHideLocalIpsWithMdns'])
    ct = context(b, 360, 780); nep_supabase(ct, server('tel'))
    inloggen(ct, TEL, 'nl', {'fibro_privkey_' + UID: 'GEHEIM', 'fibro_widgets_profiel_' + UID: '[{"id":"klok"}]', **{'fibro_proef_%d' % i: 'x' for i in range(8)}})
    ct.add_init_script(TRAAG(1500)); ct.add_init_script(WIEBEL); tel = nieuwe_pagina(ct, 'telefoon'); tel.goto(BASIS + 'over.html')
    c, pc = pc_open(b); begin(tel, pc); goed(tel, pc, 'A trage telefoon'); c.close()
    c, pc = pc_open(b, KORT(8000, 300)); begin(tel, pc); goed(tel, pc, 'B de pc hangt vroeg op'); c.close()
    tel.evaluate("() => { window.__traag = 0 }")
    hapert.update(tel=2, pc=2); c, pc = pc_open(b); begin(tel, pc); goed(tel, pc, 'C het internet hapert'); check(hapert == {'tel': 0, 'pc': 0}, 'C het haperde echt'); c.close()
    c, pc = pc_open(b, TRAAG(350), KORT(60000, 2500)); begin(tel, pc); goed(tel, pc, 'D trage pc'); c.close()
    tel.evaluate("() => { window.__wiebel = 1 }"); c, pc = pc_open(b); begin(tel, pc); goed(tel, pc, 'E net open'); check(tel.evaluate('() => window.__wiebel') > 1, 'E hij wiebelde echt'); tel.evaluate("() => { window.__wiebel = 0 }"); c.close()
    c, pc = pc_open(b, TRAAG(3000)); begin(tel, pc); pc.wait_for_selector('#koppelDit progress'); wacht(tel, "() => /\\d+ van \\d+/.test(%s)" % VEL, 30000); c.close()
    check(wacht(tel, "() => /niet vinden/.test(%s)" % VEL, 45000) and S['gestopt'] > 0, 'F de pc is echt weg: niet gekoppeld, met uitleg')
    b.close()
klaar()
