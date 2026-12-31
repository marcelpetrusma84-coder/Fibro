# proef533 (30 dec 2026, Marcel): 🔗 een ander apparaat koppelen met een QR-code en 4 cijfers (koppelen.js, koppelregels.js,
# koppelwacht.js). Twee losse browservensters (telefoon en pc) met een nagemaakte server; de gegevens gaan echt over WebRTC.
#  A. de pc toont een QR-code; een verkeerde code op de telefoon koppelt niets; de 4 cijfers staan ALLEEN op de telefoon
#  B. een fout cijfer mag, daarna goed: Home, sleutel, foto's (ook als bestand) komen over; Geomon, slot en inlogpas niet
#  C. op de pc: balk, geen profielsync, Geomon zegt "op je telefoon"; stoppen wist alles van jou en niets van een ander
#  D. drie keer fout = opnieuw beginnen; een onderbroken of op de telefoon gestopte koppeling wordt gewist; Engels
# python3 -I proef533.py <map> [map voor schermfoto's]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
FOTO = sys.argv[2] if len(sys.argv) > 2 else None
UID = 'aaaaaaaa-0000-4000-8000-000000000533'; ANDER = 'bbbbbbbb-0000-4000-8000-000000000533'; VID = 'cccccccc-0000-4000-8000-000000000533'
TEL, PC = sessie(UID), sessie(UID)
PC['refresh_token'] = 'pc'; d = PC['access_token'].split('.')
PC['access_token'] = d[0] + '.' + d[1] + '.pc'
S = {}; gezien = []   # de nagemaakte server: één koppeling tegelijk; gezien = alles wat de pc voor de cijfers te horen kreeg

def server(wie):
    def f(route, u, b):
        def geef(x): route.fulfill(status=200, headers={'access-control-allow-origin': '*'}, json=x); return True
        if route.request.method == 'OPTIONS':
            route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}); return True
        if '/functions/v1/apparaat-koppelen' in u:
            S['pog'] += 1
            if S['status'] != 'code' or b['geheim'] != 'ab' * 32: return geef({'uitslag': 'verlopen'})
            if b['code'] == S['code']:
                S['status'] = 'klaar'; S['geldig'] = True
                return geef({'uitslag': 'goed', 'tot': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 43200)), 'telefoon': S['tel'], 'pas': {'access_token': PC['access_token'], 'refresh_token': 'pc'}})
            if S['pog'] >= 3: S['status'] = 'dicht'; return geef({'uitslag': 'op'})
            return geef({'uitslag': 'fout', 'over': 3 - S['pog']})
        if '/functions/' in u: return geef({})
        m = re.search(r'/rpc/(koppel_\w+)', u)
        if m:
            n = m[1]
            if n == 'koppel_nieuw':
                S.clear(); S.update(status='wacht', pub=b['p_publiek'], naam=b['p_naam'], pog=0, sein={}, code='0427', geldig=False)
                return geef({'id': VID, 'kort': 'ABCDEFGH', 'geheim': 'ab' * 32, 'seconden': 120})
            if n == 'koppel_stand': gezien.append(S['status']); return geef({'status': S['status'], 'seconden': 50})
            if n == 'koppel_bekijk': return geef({'id': VID, 'publiek': S['pub'], 'naam': S['naam']} if b['p_kort'] == 'ABCDEFGH' and S['status'] == 'wacht' else None)
            if n == 'koppel_akkoord': S.update(status='code', tel=b['p_publiek']); return geef({'code': S['code'], 'seconden': 60})
            if n == 'koppel_voortgang': return geef({'status': S['status']})
            if n == 'koppel_sein':
                if b.get('p_sein'): S['sein'][wie] = b['p_sein']
                return geef(S['sein'].get('pc' if wie == 'tel' else 'tel'))
            if n == 'koppel_lijst': return geef([{'id': VID, 'naam': S['naam'], 'gemaakt': '2026-12-30T10:00:00Z', 'tot': '2026-12-30T22:00:00Z'}] if S.get('geldig') else [])
            if n in ('koppel_stop', 'koppel_afbreken'): S['status'] = 'dicht'; S['geldig'] = False; return geef(True)
            if n == 'koppel_geldig': return geef(bool(S.get('geldig')))
        if '/auth/v1/user' in u: return geef(TEL['user'])
        if '/auth/v1/logout' in u: route.fulfill(status=204, headers={'access-control-allow-origin': '*'}); return True
        if '/profiles' in u:
            r = {'id': UID, 'username': 'Marcel', 'public_key': 'x' * 40, 'widgets': []}
            return geef(r if 'pgrst.object' in (route.request.headers.get('accept') or '') else [r])
    return f

VUL = """async uid => {
  const db = await new Promise(ok => { const r = indexedDB.open('FibroDB', 2); r.onupgradeneeded = e => { if (!e.target.result.objectStoreNames.contains('fotos')) e.target.result.createObjectStore('fotos', { keyPath: 'id' }) }; r.onsuccess = () => ok(r.result) })
  const groot = new Uint8Array(700000); for (let i = 0; i < groot.length; i++) groot[i] = i * 7
  const t = db.transaction('fotos', 'readwrite'), s = t.objectStore('fotos')
  s.put({ id: 'foto_1_' + uid, data: 'data:image/png;base64,' + 'A'.repeat(50000) })
  s.put({ id: 'muziek_' + uid, data: new Blob([groot], { type: 'audio/mpeg' }) })
  s.put({ id: 'chatfoto_' + uid + '_9', chatfoto: 1, bytes: groot.buffer.slice(0, 40000), type: 'image/webp', mijn: true })
  s.put({ id: 'foto_van_bbbbbbbb-0000-4000-8000-000000000533', data: 'van een ander account' })
  await new Promise(ok => { t.oncomplete = ok }); db.close() }"""
DB = """async () => { const db = await new Promise(ok => { const r = indexedDB.open('FibroDB', 2); r.onsuccess = () => ok(r.result) }); const st = db.transaction('fotos').objectStore('fotos')
  const a = await new Promise(ok => { const q = st.getAll(); q.onsuccess = () => ok(q.result) }); db.close(); const uit = {}
  for (const r of a) { let v = r.data ?? r.bytes, som = 0; if (v instanceof Blob) v = await v.arrayBuffer(); if (v instanceof ArrayBuffer) { const b = new Uint8Array(v); for (const x of b) som += x; uit[r.id] = [b.length, som, r.data?.type || r.type] } else uit[r.id] = String(v).length } return uit }"""
LS = "() => Object.fromEntries(Object.entries(localStorage))"

def foto(q, naam):
    if FOTO: q.screenshot(path=os.path.join(FOTO, 'proef533_%s.png' % naam))
def pc_open(b, taal='nl', extra=None):
    c = context(b, 1000, 800); nep_supabase(c, server('pc')); inloggen(c, None, taal, extra)
    q = nieuwe_pagina(c, 'pc'); q.goto(BASIS + 'login.html'); return c, q
def qr(q):
    q.wait_for_selector('#koppel-knop'); wacht(q, "() => !!document.getElementById('koppel-knop').onclick"); q.click('#koppel-knop'); q.wait_for_selector('#koppelQr', timeout=20000)
def tel_vel(q): q.evaluate("u => { document.getElementById('koppelScherm')?.remove(); return import('./koppelen.js?v=1').then(m => m.openKoppelen(u)) }", UID); q.wait_for_selector('#koppelScan')
def tel_typ(q, code):
    q.evaluate("() => { document.querySelector('#koppelScherm details').open = true }"); q.fill('#koppelTyp', code); q.click('#koppelTypVerder')
# de knop is echt te zien: een eigen achtergrond en genoeg verschil met de letters (op login.html bestaat --accent2 niet)
ZICHTBAAR = """s => { const k = document.querySelector(s), c = getComputedStyle(k), l = x => { const [r, g, b, a] = x.match(/[\\d.]+/g).map(Number); return a === 0 ? null : [r, g, b].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0) }
  const a = l(c.backgroundColor), b = l(c.color); return a !== null && (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5 }"""
def tot_cijfers(tel, pc):
    qr(pc); tel_vel(tel); tel_typ(tel, pc.inner_text('#koppelLang')); tel.wait_for_selector('#koppelJa'); tel.click('#koppelJa'); tel.wait_for_selector('#koppelCode'); pc.wait_for_selector('#koppelCijfers', timeout=20000)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-proxy-server', '--disable-features=WebRtcHideLocalIpsWithMdns'])
    ct = context(b, 360, 780); nep_supabase(ct, server('tel'))
    inloggen(ct, TEL, 'nl', {'fibro_privkey_' + UID: 'GEHEIM', 'fibro_widgets_profiel_' + UID: '[{"id":"klok"}]', 'fibro_lettertype': 'Lora', 'fibro_geomon_' + UID: '{"mijn":1}', 'fibro_appslot': '{"aan":true}',
                             'vriend_cache_' + ANDER: '{"naam":"Sanne"}', 'fibro_privkey_' + ANDER: 'VAN EEN ANDER'})
    tel = nieuwe_pagina(ct, 'telefoon'); tel.goto(BASIS + 'over.html'); tel.evaluate(VUL, UID)
    # ── A ──
    cp, pc = pc_open(b, extra={'fibro_privkey_' + ANDER: 'BLIJFT', 'fibro_lettertype': 'Eigen'})
    pc.evaluate(VUL.replace("s.put({ id: 'foto_1_' + uid", "if (0) s.put({ id: ''").replace("s.put({ id: 'muziek_'", "if (0) s.put({ id: ''").replace("s.put({ id: 'chatfoto_'", "if (0) s.put({ id: ''"), UID)
    qr(pc); foto(pc, 'pc_qr')
    tekst = pc.get_attribute('#koppelQr', 'data-tekst'); lang = pc.inner_text('#koppelLang')
    check(tekst.startswith('stekky-koppel:1:ABCDEFGH:') and re.match(r'^ABCD-EFGH-[A-Z2-9]{4}-[A-Z2-9]{4}$', lang), 'pc: QR-code en een lange code (%s)' % lang)
    leesbaar = pc.evaluate("""async () => { const { laadScript } = await import('./qrscan.js?v=1'); await laadScript('vendor/jsqr/jsQR.js?v=1'); const c = document.querySelector('#koppelQr canvas'), d = document.createElement('canvas'); d.width = d.height = c.width + 40
        const x = d.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 999, 999); x.drawImage(c, 20, 20); const i = x.getImageData(0, 0, d.width, d.height); return jsQR(i.data, d.width, d.height)?.data }""")
    check(leesbaar == tekst, 'de getekende QR-code is echt te scannen')
    tel_vel(tel); foto(tel, 'tel_begin'); tel_typ(tel, 'ABCD-EFGH-AAAA-AAAA')
    check(wacht(tel, "() => /past niet/.test(document.getElementById('koppelScherm').innerText)") and S['status'] == 'wacht', 'een andere vingerafdruk: niets gekoppeld')
    tel_typ(tel, lang.lower()); tel.wait_for_selector('#koppelJa'); foto(tel, 'tel_vraag')
    check('Chrome' in tel.inner_text('#koppelNaam') and 'voor je hebt' in tel.inner_text('#koppelScherm') and S['status'] == 'wacht', 'telefoon vraagt eerst, met de naam van het apparaat en de waarschuwing')
    tel.click('#koppelJa'); tel.wait_for_selector('#koppelCode'); foto(tel, 'tel_code')
    check(tel.inner_text('#koppelCode') == '0427' and 'aan niemand' in tel.inner_text('#koppelScherm'), 'de 4 cijfers staan op de telefoon')
    pc.wait_for_selector('#koppelCijfers'); foto(pc, 'pc_cijfers')
    check('0427' not in pc.content(), 'de pc laat de 4 cijfers niet zien')
    check(tel.evaluate("() => document.documentElement.scrollWidth <= 360"), 'past op 360 px breed')
    # ── B ──
    pc.fill('#koppelCijfers', '1111'); check(wacht(pc, "() => /nog 2 keer/.test(document.getElementById('koppelDit').innerText)"), 'fout: nog 2 keer')
    pc.fill('#koppelCijfers', '0427')
    check(wacht(pc, "() => location.pathname.endsWith('index.html')", 40000), 'goed: Stekky gaat open op de pc')
    check(wacht(tel, "() => /✓ Gekoppeld/.test(document.getElementById('koppelScherm').innerText)"), 'telefoon: gekoppeld'); foto(tel, 'tel_klaar')
    pc.wait_for_selector('#koppelBalk', timeout=15000); ls = pc.evaluate(LS); db = pc.evaluate(DB); van = tel.evaluate(DB)
    check(ls.get('fibro_privkey_' + UID) == 'GEHEIM' and 'klok' in ls.get('fibro_widgets_profiel_' + UID, '') and 'vriend_cache_' + ANDER in ls, 'sleutel, Home en vrienden zijn over')
    mijn = ['foto_1_' + UID, 'muziek_' + UID, 'chatfoto_' + UID + '_9']
    check(all(db.get(k) == van[k] for k in mijn), "foto's en bestanden zijn precies hetzelfde (%s)" % [db.get(k) for k in mijn])
    check('fibro_geomon_' + UID not in ls and 'fibro_appslot' not in ls and 'pc' in ls.get('sb-qmgatbphiplrfxrljtbe-auth-token', ''), 'Geomon en het slot niet mee; de pc heeft een eigen inlogpas')
    check(ls['fibro_privkey_' + ANDER] == 'BLIJFT' and ls['fibro_lettertype'] == 'Eigen', 'wat van een ander was, is niet aangeraakt')
    check(tel.locator('.koppel-rij').count() == 1, 'telefoon: het apparaat staat in de lijst')
    # ── C ──
    foto(pc, 'pc_home')
    r = pc.evaluate("""async uid => { const w = await import('./geomonwidget.js?v=73'); const d = document.createElement('div'); w.tekenGeomonWidget(d, { uid }); return d.innerText || d.textContent }""", UID)
    check('op je telefoon' in r, 'Geomon-widget: op je telefoon')
    pc.wait_for_timeout(2500); check(pc.locator('#eigenNaamVraag').count() == 0, 'geen vraag naar je naam over de knop Stoppen heen')
    pc.evaluate("() => { window.confirm = () => true }"); pc.click('#koppelStop')
    check(wacht(pc, "() => location.pathname.endsWith('login.html') && !localStorage.getItem('fibro_gekoppeld') && /gestopt/.test(document.getElementById('login-msg')?.textContent || '')", 20000), 'stoppen: terug naar inloggen')
    pc.wait_for_timeout(500); ls = pc.evaluate(LS); db = pc.evaluate(DB)
    check(not [k for k in ls if UID in k or k.startswith('sb-') or k.startswith('vriend_') or 'gekoppeld' in k], 'alles van jou is gewist (%s)' % list(ls))
    check(not [k for k in db if UID in k] and 'foto_van_' + ANDER in db and ls.get('fibro_privkey_' + ANDER) == 'BLIJFT', "foto's gewist, die van een ander niet")
    check(not S['geldig'], 'de server weet dat het gestopt is')
    check(tel.evaluate(LS).get('fibro_privkey_' + UID) == 'GEHEIM', 'op je telefoon staat alles nog')
    # ── D ──
    tot_cijfers(tel, pc)
    for c in ('1111', '2222', '3333'):
        pc.wait_for_selector('#koppelCijfers:enabled'); pc.fill('#koppelCijfers', c); pc.wait_for_timeout(500)
    check(wacht(pc, "() => /3 keer fout/.test(document.getElementById('koppelDit').innerText) && !!document.getElementById('koppelNieuw')"), 'pc: 3 keer fout = nieuwe QR-code')
    check(pc.evaluate(ZICHTBAAR, '#koppelNieuw'), 'de knop Nieuwe QR-code is te zien')
    check(wacht(tel, "() => /3 keer fout/.test(document.getElementById('koppelScherm').innerText)"), 'telefoon hoort het ook')
    pc.reload(); tot_cijfers(tel, pc); pc.fill('#koppelCijfers', '0427'); check(wacht(pc, "() => location.pathname.endsWith('index.html') && !!document.getElementById('koppelBalk')", 40000), 'daarna lukt het gewoon weer')
    S['geldig'] = False; pc.reload()
    check(wacht(pc, "() => location.pathname.endsWith('login.html') && !localStorage.getItem('fibro_gekoppeld') && !Object.keys(localStorage).some(k => k.includes('%s'))" % UID, 20000), 'op je telefoon gestopt: de pc wist zichzelf'); wacht(pc, "() => /gestopt/.test(document.getElementById('login-msg')?.textContent || '')"); pc.wait_for_timeout(1500)
    pc.evaluate("u => { localStorage.setItem('fibro_privkey_' + u, 'half'); localStorage.setItem('fibro_gekoppeld', JSON.stringify({ id: 'x', uid: u, tot: Date.now() + 1e7, bezig: true, blijft: [], blijftDb: [] })) }", UID); pc.goto(BASIS + 'login.html')
    check(wacht(pc, "() => !localStorage.getItem('fibro_gekoppeld') && !Object.keys(localStorage).some(k => k.includes('%s'))" % UID), 'halverwege afgebroken: gewist')
    # E. op de pc stond al iets van jouw account: eerst vragen, met een zichtbare knop
    pc.wait_for_timeout(1500); pc.evaluate("u => localStorage.setItem('fibro_profiel_' + u, 'OUD')", UID); pc.reload(); tot_cijfers(tel, pc); pc.fill('#koppelCijfers', '0427')
    pc.wait_for_selector('#koppelVervang', timeout=15000); foto(pc, 'pc_vervang')
    check(pc.evaluate(ZICHTBAAR, '#koppelVervang'), 'de knop Vervangen en doorgaan is te zien')
    check(wacht(tel, "() => /andere apparaat: misschien/.test(document.getElementById('koppelScherm').innerText)"), 'de telefoon zegt dat je ook op de pc moet kijken')
    pc.click('#koppelVervang'); check(wacht(pc, "() => location.pathname.endsWith('index.html') && localStorage.getItem('fibro_privkey_%s') === 'GEHEIM'" % UID, 40000), 'daarna komt alles over')
    ce, en = pc_open(b, 'en'); check(en.inner_text('#koppel-knop').strip() == '🔗 Link with your phone', 'Engels: de knop'); qr(en)
    check('Account settings' in en.inner_text('#koppelDit') and 'scan this code' in en.inner_text('#koppelDit'), 'Engels: de uitleg')
    b.close()
klaar()
