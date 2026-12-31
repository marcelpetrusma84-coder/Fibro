# proef541 (30 dec 2026, Marcel): 💾 de versleutelde reservekopie (reservekopie.js, reservekopie-ui.js), met een nagemaakte opslag.
#  A. aanzetten via ☰ maakt meteen een kopie; op de server staat niets leesbaars; hoogstens twee kopieën
#  B. een nieuwe telefoon: aanzetten schrijft niet zomaar over de kopie heen; terugzetten geeft alles terug (geomon, levels,
#     Citera, potje) en je geomon krijgt geen honger van de tijd ertussen
#  C. vanzelf: elke dag, alleen bij verandering, en NIET als er opeens iets mist of een ander toestel een nieuwere maakte
#  D. geen of een andere sleutel; te groot; weggooien; Engels; knoppen te lezen; 360 px breed
#  F. het kaartje op Home: eerst uitleg, dan pas iets versturen; Uitzetten; Prima; nieuwe telefoon; bij je download
#  E. een gekoppeld apparaat maakt geen kopie, en een stad die daar gemaakt is, gaat bij het stoppen weg
# python3 -I proef541.py <map> [map voor schermfoto's]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
FOTO = sys.argv[2] if len(sys.argv) > 2 else None
UID = 'aaaaaaaa-0000-4000-8000-000000000541'; S_ = sessie(UID); BAK = {}; teller = [0]; KLUIS = [True]
H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}

def server(route, u, body):
    r = route.request
    kluis = KLUIS[0]
    def geef(x, st=200): route.fulfill(status=st, headers=H, json=x); return True
    if r.method == 'OPTIONS': route.fulfill(status=200, headers=H); return True
    if '/storage/v1/object/list/reservekopie' in u: return geef([{'name': k, 'id': k, 'updated_at': v[1], 'created_at': v[1], 'metadata': {'size': len(v[0])}} for k, v in BAK.items()])
    m = re.search(r'/storage/v1/object/(?:authenticated/)?reservekopie/' + UID + r'/([12])$', u.split('?')[0])
    if m and r.method in ('POST', 'PUT'):
        rauw = r.post_data_buffer; grens = re.search(r'boundary=(\S+)', r.headers['content-type'])[1].encode()
        deel = [d for d in rauw.split(b'--' + grens) if b'application/octet-stream' in d][0]
        teller[0] += 1; BAK[m[1]] = (deel.split(b'\r\n\r\n', 1)[1][:-2], '2026-12-30T10:00:%02dZ' % teller[0]); return geef({'Key': 'x', 'Id': 'x'})
    if m: route.fulfill(status=200, headers={**H, 'content-type': 'application/octet-stream'}, body=BAK[m[1]][0]); return True
    if '/storage/v1/object/reservekopie' in u and r.method == 'DELETE': BAK.clear(); return geef([])
    if '/auth/v1/user' in u: return geef(S_['user'])
    if '/sleutel_kluis' in u: return geef([{'user_id': UID}] if kluis else [])
    if '/profiles' in u:
        x = {'id': UID, 'username': 'Marcel', 'public_key': 'x' * 40}
        return geef(x if 'pgrst.object' in (r.headers.get('accept') or '') else [x])
    if '/rpc/mijn_gegevens' in u: return geef({'profiel': {'username': 'Marcel'}, 'berichten': []})
    if '/functions/' in u: return geef({})

NU = int(time.time() * 1000)
GEOMON = json.dumps({'v': 1, 'geomon': [{'id': 'g%d' % i, 'soort': 'SOORT', 'naam': 'Pietje%d' % i, 'buik': 80, 'blij': 80, 'schoon': 80, 'leven': 90, 'moe': 5, 'level': 7, 'xp': 3, 'sinds': NU - 9e8, 'bijgewerkt': NU} for i in range(3)], 'actief': 'g0'})
DB = """async ([naam, inhoud]) => { const db = await new Promise(ok => { const r = indexedDB.open(naam, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result) })
  const t = db.transaction('kv', 'readwrite'), s = t.objectStore('kv'); if (inhoud) for (const [k, w] of Object.entries(inhoud)) s.put(w, k)
  const uit = await new Promise(ok => { const r = s.get('isocity-game-state'); r.onsuccess = () => ok(r.result ?? null) }); db.close(); return uit }"""
STAD = ''.join(chr(0x3000 + (i * 7919) % 20000) for i in range(60000))
ZICHTBAAR = """s => { const c = getComputedStyle(document.querySelector(s)), l = x => { const [r, g, b, a] = x.match(/[\\d.]+/g).map(Number); return a === 0 ? null : [r, g, b].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0) }
  const a = l(c.backgroundColor), b = l(c.color); return a !== null && (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5 }"""
TEKST = "() => document.getElementById('kopieScherm')?.innerText || ''"
def foto(q, n):
    if FOTO: q.screenshot(path=os.path.join(FOTO, 'proef541_%s.png' % n))
def telefoon(b, naam, extra, taal='nl'):
    c = context(b, 360, 780); nep_supabase(c, server); inloggen(c, S_, taal, extra); q = nieuwe_pagina(c, naam)
    q.goto(BASIS + 'index.html'); wacht(q, "() => !!window._uid && !!window._profiel", 20000); return c, q
def open_kopie(q, taal=None):
    q.evaluate("u => { document.getElementById('kopieScherm')?.remove(); return Promise.all([import('./reservekopie-ui.js?v=1'), import('./supabase.js?v=95')]).then(([m, s]) => m.openReservekopie(s.supabase, u)) }", UID)
    q.wait_for_selector('#kopieScherm'); wacht(q, "() => !/Even kijken|Checking/.test(document.getElementById('kopieScherm').innerText)")
def auto(q, stand=None):
    return q.evaluate("async ([u, s]) => { const K = await import('./reservekopie.js?v=1'), S = await import('./supabase.js?v=95'); K.zetStand(u, { tijd: 1, poging: 0, ...(s || {}) }); return K.vanzelf(S.supabase, u) }", [UID, stand])

with sync_playwright() as p:
    b = browser(p)
    # een bestaande soort geomon opzoeken
    c0 = context(b); q0 = lege_spelpagina(c0); soort = q0.evaluate("async () => { const G = await import('./geomon.js?v=27'); return (G.SOORTEN || []).map(s => s.id).find(i => i !== 'ei') }"); c0.close()
    GEO = GEOMON.replace('SOORT', soort or 'haan'); LEVELS = json.dumps([{'id': 'l1', 'naam': 'Mijn level', 'kaart': ['....', '####']}])
    mijn = {'fibro_privkey_' + UID: 'GEHEIMESLEUTEL', 'fibro_geomon_' + UID: GEO, 'fibro_sprongbot_eigen': LEVELS, 'fibro_sudoku_potje': '{"x":1}', 'fibro_lettertype': 'Lora'}
    # ── A ──
    ca, tel = telefoon(b, 'telefoon', mijn); tel.evaluate(DB, ['stekky-isocity', {'isocity-game-state': STAD}])
    tel.evaluate("() => document.getElementById('menuBtn').click()"); wacht(tel, "() => !!document.getElementById('menuReservekopie')")
    tel.evaluate("() => document.getElementById('menuReservekopie').click()"); check(wacht(tel, "() => !!document.getElementById('kopieScherm')"), 'A knop in ☰ > Accountinstellingen')
    open_kopie(tel); foto(tel, 'begin')
    check('Aan' in tel.inner_text('#kopieWissel') and 'Nog geen kopie' in tel.evaluate(TEKST) and not BAK, 'A staat standaard aan, maar er is nog niets verstuurd')
    tel.click('#kopieWissel'); check('Uit' in tel.inner_text('#kopieWissel') and auto(tel) is None and not BAK, 'A uitzetten: er gaat niets naar de server')
    tel.click('#kopieWissel'); check(wacht(tel, "() => /✓ Kopie gemaakt/.test(document.getElementById('kopieScherm').innerText) && /Aan/.test(document.getElementById('kopieWissel').textContent)"), 'A aanzetten maakt meteen een kopie'); foto(tel, 'aan')
    rauw = b''.join(v[0] for v in BAK.values())
    check(len(BAK) == 1 and b'Pietje' not in rauw and b'geomon' not in rauw and b'GEHEIM' not in rauw, 'A op de server staat niets leesbaars (%d kB)' % (len(rauw) // 1024))
    check(len(rauw) < 512 * 1024, 'A binnen de grens')
    check(tel.evaluate("() => document.documentElement.scrollWidth <= 360") and tel.evaluate(ZICHTBAAR, '#kopieNu'), 'A past op 360 px, knop goed te lezen')
    for _ in range(2): tel.click('#kopieNu'); tel.wait_for_timeout(700)
    check(len(BAK) == 2 and teller[0] == 3, 'A nooit meer dan twee kopieën')
    # ── C ──
    check(auto(tel)['uitslag'] == 'zelfde' and teller[0] == 3, 'C niets veranderd: geen nieuwe kopie')
    tel.evaluate("() => localStorage.setItem('fibro_sudoku_potje', '{\"x\":2}')"); check(auto(tel)['uitslag'] == 'klaar' and teller[0] == 4, 'C iets veranderd: vanzelf een kopie')
    check(tel.evaluate("async u => { const K = await import('./reservekopie.js?v=1'), S = await import('./supabase.js?v=95'); return K.vanzelf(S.supabase, u) }", UID) is None, 'C hoogstens één keer per dag')
    bewaard = dict(BAK)
    tel.evaluate("u => { window.__g = localStorage.getItem('fibro_geomon_' + u); localStorage.setItem('fibro_geomon_' + u, '{\"geomon\":[]}') }", UID)
    check(auto(tel)['uitslag'] == 'mist' and BAK == bewaard, 'C opeens geen geomon meer: de goede kopie blijft staan'); open_kopie(tel); check('mist opeens iets' in tel.evaluate(TEKST), 'C en je krijgt het te horen'); foto(tel, 'mist')
    tel.evaluate("u => localStorage.setItem('fibro_geomon_' + u, window.__g)", UID)
    tel.evaluate("() => localStorage.setItem('fibro_sudoku_potje', '{\"x\":3}')")
    check(auto(tel, {'server': 'iets anders'})['uitslag'] == 'ander-toestel' and BAK == bewaard, 'C een ander toestel maakte een nieuwere: niets overschreven')
    # ── B ──
    cb, nieuw = telefoon(b, 'nieuwe telefoon', {'fibro_privkey_' + UID: 'GEHEIMESLEUTEL', 'fibro_sprongbot_eigen': '[]'}); open_kopie(nieuw)
    nieuw.evaluate("() => { window.confirm = t => { window.__vraag = t; return false } }"); nieuw.click('#kopieWissel'); nieuw.click('#kopieWissel'); nieuw.wait_for_timeout(500)
    check('al een kopie' in (nieuw.evaluate("() => window.__vraag") or '') and BAK == bewaard and 'Uit' in nieuw.inner_text('#kopieWissel'), 'B nieuwe telefoon: vraagt eerst, schrijft niets over')
    nieuw.locator('.kopie-rij button').first.click(); nieuw.wait_for_selector('#kopieTerugzetten'); inhoud = nieuw.inner_text('#kopieInhoud'); foto(nieuw, 'bekijk')
    check('3 geomon' in inhoud and 'eigen levels: 1' in inhoud and 'Citera' in inhoud and 'potjes' in inhoud, 'B je ziet wat erin zit')
    nieuw.evaluate("() => { window.__oud = 1 }"); nieuw.click('#kopieTerugzetten'); check(wacht(nieuw, "() => !window.__oud && !!window._uid", 20000), 'B daarna gaat Stekky opnieuw open')
    ls = nieuw.evaluate("() => ({ ...localStorage })"); g = json.loads(ls['fibro_geomon_' + UID])
    check([x['naam'] for x in g['geomon']] == ['Pietje0', 'Pietje1', 'Pietje2'] and ls['fibro_sprongbot_eigen'] == LEVELS and ls['fibro_sudoku_potje'] == '{"x":2}', 'B geomon, levels en potje zijn terug')
    check(nieuw.evaluate(DB, ['stekky-isocity', None]) == STAD, 'B je stad is precies hetzelfde'); check(ls.get('fibro_lettertype') != 'Lora', 'B alleen deze onderdelen, geen instellingen')
    r = nieuw.evaluate("async t => { const K = await import('./reservekopie.js?v=1'), G = await import('./geomon.js?v=27'); const nu = Date.now(), oud = nu - 30 * 864e5, st = JSON.parse(t); for (const g of st.geomon) g.bijgewerkt = oud; const z = G.laad({ getItem: () => K.schuifGeomon(JSON.stringify(st), oud, nu) }, 'x', nu); return z.geomon.map(g => g.buik) }", GEO)
    check(len(r) == 3 and all(x > 75 for x in r), 'B een kopie van een maand oud: je geomon leven nog en hebben geen honger (%s)' % r)
    # ── F: het kaartje op Home ──
    KAART = "(u, h) => Promise.all([import('./reservekopie-ui.js?v=1'), import('./supabase.js?v=95')]).then(([m, s]) => { document.querySelectorAll('#meldkaart,#herstelkaart,#kopiekaart').forEach(k => k.remove()); return m.toonKopieKaart(document.getElementById('beginschermTip'), s.supabase, u) }).then(k => !!k)"
    KAART = KAART.replace('(u, h)', 'u'); oud_bak = dict(BAK); BAK.clear(); KLUIS[0] = False
    cf, home = telefoon(b, 'kaartje', mijn); check(home.evaluate(KAART, UID) and 'Versleuteld' in home.inner_text('#kopiekaart') and not BAK, 'F kaartje met uitleg, er is nog niets verstuurd'); foto(home, 'kaart')
    check(all(home.evaluate(ZICHTBAAR, '#' + k) for k in ('kaartPrima',)) and home.evaluate("() => document.documentElement.scrollWidth <= 360"), 'F goed te lezen')
    gezien = "async ([u, s]) => { const K = await import('./reservekopie.js?v=1'), S = await import('./supabase.js?v=95'); K.zetStand(u, s); return K.vanzelf(S.supabase, u) }"
    check(home.evaluate(gezien, [UID, {}]) is None and not BAK, 'F niets getikt: vandaag nog niets')
    r = home.evaluate(gezien, [UID, {'gezien': NU - 25 * 3600000}]); check(r and r['uitslag'] == 'klaar' and len(BAK) == 1, 'F de volgende dag wel'); BAK.clear()
    home.evaluate("u => localStorage.removeItem('fibro_reservekopie_' + u)", UID); home.evaluate(KAART, UID); home.click('#kaartUit'); home.wait_for_timeout(300)
    check(home.evaluate(gezien, [UID, {'gezien': 1}]) is None and not BAK and not home.evaluate(KAART, UID), 'F Uitzetten: er gaat nooit iets weg, en het kaartje komt niet terug')
    home.evaluate("u => localStorage.removeItem('fibro_reservekopie_' + u)", UID); home.evaluate(KAART, UID); home.click('#kaartPrima')
    tip = wacht(home, "() => !!document.getElementById('kaartHerstel')")
    for _ in range(50): # de tip kan er net eerder staan dan de kopie (31 dec 2026: de test keek soms te snel)
        if BAK: break
        home.wait_for_timeout(100)
    check(tip and len(BAK) == 1, 'F Prima: kopie gemaakt, en zonder herstelcode krijg je de tip'); foto(home, 'kaart_herstel')
    cg, leeg = telefoon(b, 'leeg toestel', {'fibro_privkey_' + UID: 'GEHEIMESLEUTEL'}); check(leeg.evaluate(KAART, UID) and 'klaar' in leeg.inner_text('#kopiekaart'), 'F nieuwe telefoon: er staat een kopie voor je klaar')
    r = home.evaluate("async u => { window.fetch0 = window.fetch; const a = await import('./account.js?v=7'); a.openGegevens(u); return 1 }", UID)
    home.evaluate("() => { URL.createObjectURL = (o => b => { b.text().then(t => window.__bestand = t); return o(b) })(URL.createObjectURL.bind(URL)) }")
    home.evaluate("() => document.querySelector('#gegevensScherm button').click()"); wacht(home, "() => /✓ Klaar/.test(document.getElementById('gegevensScherm').innerText)"); home.evaluate("() => [...document.querySelectorAll('#gegevensScherm button')].find(k => /Bestand bewaren/.test(k.textContent)).click()")
    check(wacht(home, "() => (window.__bestand || '').includes('Pietje0')"), 'F Mijn gegevens downloaden: ook je reservekopie, leesbaar')
    BAK.clear(); BAK.update(oud_bak); KLUIS[0] = True
    # ── D ──
    cd, dief = telefoon(b, 'andere sleutel', {'fibro_privkey_' + UID: 'ANDERESLEUTEL'}); open_kopie(dief); dief.locator('.kopie-rij button').first.click()
    check(wacht(dief, "() => /andere sleutel/.test(document.getElementById('kopieScherm').innerText)"), 'D andere sleutel: kan niet open, met uitleg')
    dief.evaluate("u => localStorage.removeItem('fibro_privkey_' + u)", UID); open_kopie(dief); check('herstelcode' in dief.evaluate(TEKST) and dief.locator('#kopieNu').count() == 0, 'D zonder sleutel: eerst herstellen')
    r = tel.evaluate("async u => { const K = await import('./reservekopie.js?v=1'), S = await import('./supabase.js?v=95'); let s = ''; const w = new Uint32Array(16000); while (s.length < 900000) { crypto.getRandomValues(w); s += [...w].map(x => x.toString(36)).join('') } localStorage.setItem('fibro_tanks_potje', s); const r = await K.maakKopie(S.supabase, u); localStorage.removeItem('fibro_tanks_potje'); return r }", UID)
    check(r['uitslag'] == 'klaar' and r['niet'] == ['voortgang'] and r['maat'] <= 524288, 'D te groot: het minst belangrijke valt af, geomon en levels blijven (%s)' % r)
    open_kopie(tel); tel.evaluate("() => { window.confirm = () => true }"); tel.click('#kopieWeg'); check(wacht(tel, "() => /kopieën zijn weg/.test(document.getElementById('kopieScherm').innerText)") and not BAK and 'Uit' in tel.inner_text('#kopieWissel'), 'D weggooien')
    ce, en = telefoon(b, 'engels', mijn, 'en'); open_kopie(en); t = en.evaluate(TEKST); check('Backup' in t and 'Make a copy now' in t and 'kopie' not in t.lower(), 'D Engels')
    # ── E ──
    vlag = lambda dbs: {'id': 'x', 'uid': UID, 'tot': NU + 10**7, 'bezig': True, 'blijft': [], 'blijftDb': [], 'blijftDbs': dbs}
    for dbs, weg in (([], True), (['stekky-isocity'], False)):
        cx = context(b); nep_supabase(cx, server); inloggen(cx, None); x = nieuwe_pagina(cx, 'geleend'); x.goto(BASIS + 'over.html'); x.evaluate(DB, ['stekky-isocity', {'isocity-game-state': 'STAD'}])
        x.evaluate("v => localStorage.setItem('fibro_gekoppeld', JSON.stringify(v))", vlag(dbs))
        check(x.evaluate("async u => (await (await import('./reservekopie.js?v=1')).maakKopie(null, u)).uitslag", UID) == 'geleend', 'E gekoppeld apparaat: geen kopie')
        x.goto(BASIS + 'login.html'); wacht(x, "() => !localStorage.getItem('fibro_gekoppeld') && /gestopt/.test(document.getElementById('login-msg')?.textContent || '')"); x.wait_for_timeout(500)
        namen = x.evaluate("async () => (await indexedDB.databases()).map(d => d.name)")
        check(('stekky-isocity' not in namen) == weg, 'E stad %s' % ('hier gemaakt: gewist' if weg else 'die er al stond: blijft'))
    b.close()
klaar()
