# proef545 (31 dec 2026, lijst van dusty van Tweakers, ronde 2): kleine fouten die je zag.
#  A. Vrienden: de chatknop opent de chat met die vriend
#  B. inloggen zonder internet: niet "ongeldig wachtwoord"; bij een fout wachtwoord nog wel
#  C. uitnodiging: lukt het vriend worden niet, dan staat er geen "Toegevoegd!"
#  D. Home: aan een schuifbalk trekken brengt je niet naar een andere pagina, de fotoknop blijft na Wijzigen, en op een vol
#     toestel komt er een antwoord (geen balk die blijft staan)
#  E. SharedNotes: je getypte tekst blijft bij jouw lijst als er iets nieuws is in een gedeelde lijst
#  F. radio: twee keer snel zoeken geeft alleen het laatste antwoord
#  G. camerafilter: het beeld loopt door als Stekky op de achtergrond staat
#  H. een ander account op hetzelfde toestel: eigen profielmuziek en blokstijl, en terug is alles er weer
# Op de oude versie gaat elk onderdeel mis. De rest van de ronde staat in tests/ui/test-zichtbare-fouten.mjs.
# python3 -I proef545.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000545'; BRAM = 'bbbbbbbb-0000-4000-8000-000000000545'
stand = {'vriend': False, 'auth': 'weg'}

def server(route, url, body):
    m = route.request.method; een = 'pgrst.object' in (route.request.headers.get('accept') or '')
    def geef(d, st=200): route.fulfill(status=st, json=d, headers={'access-control-allow-origin': '*'}); return True
    if '/auth/v1/token' in url:
        if stand['auth'] == 'weg': route.abort(); return True
        return geef({'code': 'invalid_credentials', 'message': 'Invalid login credentials'}, 400)
    if '/rest/v1/friendships' in url and m == 'GET':
        if 'friend_id=eq.' in url and 'select=id' in url: return geef([])   # invite.html: zijn we al vrienden?
        return geef([{'user_id': UID, 'friend_id': BRAM, 'status': 'accepted', 'profiles': {'id': BRAM, 'username': 'bram', 'avatar_url': '🐸', 'public_key': 'x'}}])
    if '/rest/v1/profiles' in url and m == 'GET':
        p = {'id': UID, 'username': 'marcel', 'avatar_url': '🌿', 'public_key': 'x'}; return geef(p if een else [p])
    if 'rpc/valideer_invite' in url: return geef([{'created_by': BRAM, 'token': 'abc123', 'is_used': False}])
    if 'rpc/uitnodiger_van_invite' in url: return geef([{'id': BRAM, 'created_by': BRAM, 'username': 'bram', 'avatar_url': '🦊'}])
    if 'rpc/maak_vriendschap_via_invite' in url: return geef(stand['vriend'])
    return None

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, has_touch=True); nep_supabase(ctx, server)
    WID = [{'id': 'quote', 'icon': '💬', 'titel': 'Quote', 'w': 4, 'h': 3, 'volgorde': 0, 'aan': True}]
    inloggen(ctx, sessie(UID, 'marcel'), 'nl', {'fibro_opslagtip_later': str(int(time.time() * 1000)), 'fibro_widgets_profiel_' + UID: WID, 'fibro_privkey_' + UID: 'x',
             'quote_' + UID: {'tekst': 'Hallo', 'grootte': 18, 'font': 'Inter', 'kleur': '#ffffff'}})

    # ── A ──
    q = nieuwe_pagina(ctx, 'vrienden'); heen = []
    ctx.route('**/chat.html*', lambda r: (heen.append(r.request.url), r.fulfill(status=200, body='<title>chat</title>', content_type='text/html')))
    q.goto(BASIS + 'vrienden.html'); wacht(q, "() => !!document.querySelector('.chat-knop')", 15000)
    q.evaluate("() => document.querySelector('.chat-knop').click()"); wacht(q, "() => document.title === 'chat'", 8000)
    check(heen and ('vriend=' + BRAM) in heen[-1], 'A de chatknop geeft de vriend mee (%s)' % (heen[-1].split('/')[-1][:60] if heen else '-')); q.close()

    # ── C ──
    q = nieuwe_pagina(ctx, 'uitnodiging'); q.goto(BASIS + 'invite.html?token=abc123')
    ok = wacht(q, "() => { const k = document.getElementById('toevoegBtn'); return !!k && k.offsetParent !== null }", 15000)
    q.evaluate("() => document.getElementById('toevoegBtn').click()"); q.wait_for_timeout(1500)
    t = q.evaluate("() => { const k = document.getElementById('toevoegBtn'); return k ? [k.textContent, k.disabled, document.getElementById('toevoegFout')?.textContent || ''] : null }")
    check(ok and t and 'Toegevoegd' not in t[0] and not t[1] and 'lukte niet' in t[2], 'C niet gelukt: dat staat er, en je kunt het nog eens proberen (%s)' % t)
    stand['vriend'] = True
    q.evaluate("() => document.getElementById('toevoegBtn')?.click()")
    check(wacht(q, "() => document.title === 'chat'", 6000), 'C daarna wel gelukt: naar de chat'); q.close()

    # ── D ──
    q = nieuwe_pagina(ctx, 'home'); q.goto(BASIS + 'index.html'); wacht(q, "() => !!document.getElementById('qwij') && !!document.querySelector('.wbg-knop')", 20000)
    q.evaluate("() => document.getElementById('qwij').click()"); q.wait_for_timeout(300)
    check(q.evaluate("() => !!document.getElementById('qi') && !!document.querySelector('.wbg-knop')"), 'D na Wijzigen staat de fotoknop van de widget er nog')
    q.evaluate("""() => { const e = document.getElementById('qg'), t = x => new Touch({ identifier: 1, target: e, clientX: x, clientY: 200 }), stuur = (soort, x) => e.dispatchEvent(new TouchEvent(soort, { bubbles: true, cancelable: true, touches: [t(x)], changedTouches: [t(x)] }))
        stuur('touchstart', 250); for (let x = 240; x > 100; x -= 20) stuur('touchmove', x) }""")
    q.wait_for_timeout(1200); check(q.url.split('/')[-1].startswith('index.html'), 'D trekken aan de schuifbalk van de tekstgrootte: je blijft op Home (%s)' % q.url.split('/')[-1][:30])
    if not q.url.split('/')[-1].startswith('index.html'): q.goto(BASIS + 'index.html'); wacht(q, "() => typeof slaFotoOp === 'function' && !!window._uid", 15000)
    vol = q.evaluate("""async () => { const echt = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { const r = echt.apply(this, a); queueMicrotask(() => { try { this.transaction.abort() } catch (e) {} }); return r }
        window.alert = () => {}; const klok = ms => new Promise(r => setTimeout(() => r('geen antwoord'), ms))
        const een = await Promise.race([slaFotoOp('proef_x', 'x'), klok(3000)]); IDBObjectStore.prototype.put = echt; return een === null ? 'niet bewaard' : String(een) }""")
    check(vol == 'niet bewaard', 'D op een vol toestel krijgt de pagina antwoord (%s)' % vol); q.close()

    # ── E, F, G, H op een lege pagina ──
    q = lege_spelpagina(ctx, 'los')
    r = q.evaluate("""async () => { await import('./taal.js').catch(() => {})
        const L = (id, naam, t, wie) => ({ id, titel: naam, versie: 1, thema: 'supermarkt', regels: [], verzoeken: [], eigenaar: 'ik', deelnemers: wie, bijgewerkt: new Date(t).toISOString() })
        const ik = { id: 'ik', naam: 'Marcel' }, bram = { id: 'bram', naam: 'Bram' }; let lijsten = [L('l1', 'Van mij', 1000, [ik]), L('l2', 'Samen', 1000, [ik, bram])]
        const client = { laad: async () => structuredClone(lijsten), vrienden: async () => [], heeftOnzekereWijziging: () => false, wijzig: async () => null, maak: async () => null, opnieuw: async () => null }
        const vak = document.createElement('div'); document.body.append(vak); const klokken = []; const echt = window.setInterval; window.setInterval = (f, ms) => { if (ms >= 4000 && ms <= 6000) klokken.push(f); return echt(f, ms) }
        const m = await import('./sharednotes.js'); m.tekenSharedNotesWidget(vak, { uid: 'ik', client }); await new Promise(r => setTimeout(r, 600))
        const welke = () => (vak.querySelector('select')?.selectedOptions[0]?.textContent || vak.innerText.split('\\n').find(x => /Van mij|Samen/.test(x)) || '').trim()
        const veld = vak.querySelector('[data-sn-focus=concept]'); if (!veld) return { fout: vak.innerText.slice(0, 200) }
        const voor = welke(); veld.focus(); veld.value = 'melk'; veld.dispatchEvent(new Event('input', { bubbles: true }))
        lijsten = [lijsten[0], L('l2', 'Samen', Date.now(), [ik, bram])]; for (const f of klokken) f(); await new Promise(r => setTimeout(r, 500)); window.setInterval = echt
        return { voor, na: welke(), tekst: vak.querySelector('[data-sn-focus=concept]').value, klokken: klokken.length } }""")
    check(r.get('voor') and r.get('voor') == r.get('na') and r.get('tekst') == 'melk', 'E terwijl je typt blijft jouw lijst open (%s)' % r)

    r = q.evaluate("""async () => { const c = document.createElement('div'); document.body.append(c); const m = await import('./radio.js')
        const zoek = v => new Promise(r => setTimeout(() => r([{ naam: 'Zender ' + (v.naam || 'x'), url: 'https://x.nl/' + v.naam, land: 'NL', codec: 'MP3', bitrate: 128 }]), v.naam === 'een' ? 600 : 200))
        m.tekenRadioWidget(c, { cfg: null, eigen: true, bewaar() {}, zoek }); await new Promise(r => setTimeout(r, 200))
        if (!c.querySelector('.rd-zoekveld')) [...c.querySelectorAll('button')].find(b => /zender|kies|instel|⚙|✏/i.test(b.textContent + b.title))?.click()
        const veld = c.querySelector('.rd-zoekveld'), knop = c.querySelector('.rd-zoek'); if (!veld) return [c.innerText]
        veld.value = 'een'; knop.click(); await new Promise(r => setTimeout(r, 50)); veld.value = 'twee'; knop.click(); await new Promise(r => setTimeout(r, 1000))
        return [...c.querySelectorAll('.rd-uitkomst .rd-in')].map(x => x.textContent.replace(/^\\S+ /, '')) }""")
    check(r == ['Zender twee'], 'F alleen het antwoord op je laatste zoekopdracht (%s)' % r)

    r = q.evaluate("""async () => { const m = await import('./camerafilters.js'), f = m.maakCameraFilter(), bron = document.createElement('canvas'); bron.width = 160; bron.height = 120
        const g = bron.getContext('2d'); let kleur = '#ff0000'; const verf = setInterval(() => { g.fillStyle = kleur; g.fillRect(0, 0, 160, 120) }, 40)
        f.zetBron(bron.captureStream(20).getVideoTracks()[0]); f.kies('oudefilm'); f.uitTrack(); await new Promise(r => setTimeout(r, 900))
        const som = () => { const d = f.canvas.getContext('2d').getImageData(20, 20, 20, 20).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / 1200 }
        const vooraf = som(); const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0      // zo doet de browser het op de achtergrond
        Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 200))
        let tel = 0; const c2 = f.canvas.getContext('2d'), echt = c2.drawImage; c2.drawImage = function (...a) { tel++; return echt.apply(this, a) }; await new Promise(r => setTimeout(r, 1000)); c2.drawImage = echt
        delete document.hidden; window.requestAnimationFrame = raf; document.dispatchEvent(new Event('visibilitychange')); clearInterval(verf); f.stop && f.stop(); return { vooraf, tel } }""")
    check(r['tel'] >= 5, 'G op de achtergrond tekent het filter door (%s beelden in een seconde)' % r['tel'])

    r = q.evaluate("""async ([a, b]) => { const db = await new Promise(r => { const o = indexedDB.open('FibroDB', 2); o.onupgradeneeded = () => o.result.createObjectStore('fotos', { keyPath: 'id' }); o.onsuccess = () => r(o.result) })
        const zet = (id, data) => new Promise(r => { const t = db.transaction('fotos', 'readwrite'); t.objectStore('fotos').put({ id, data }); t.oncomplete = r }), lees = id => new Promise(r => { const q = db.transaction('fotos').objectStore('fotos').get(id); q.onsuccess = () => r(q.result ? q.result.data : null) })
        localStorage.removeItem('fibro_toestel_van'); await zet('muziek_track', 'NUMMER-A'); await zet('muziek_titel', 'Titel A'); localStorage.setItem('fibro_blokstijl', 'STIJL-A')
        let m; try { m = await import('./toesteleigenaar.js') } catch (e) { return ['de vorige versie kent dit niet'] }
        const nu = async () => [await lees('muziek_track'), await lees('muziek_titel'), localStorage.getItem('fibro_blokstijl')]
        await m.zorgEigenaar(a); const eerst = await nu(); await m.zorgEigenaar(b); const ander = await nu(); await zet('muziek_track', 'NUMMER-B'); await m.zorgEigenaar(a); const terug = await nu(); await m.zorgEigenaar(b); const bTerug = await nu(); db.close(); return [eerst, ander, terug, bTerug] }""", [UID, BRAM])
    check(r == [['NUMMER-A', 'Titel A', 'STIJL-A'], [None, None, None], ['NUMMER-A', 'Titel A', 'STIJL-A'], ['NUMMER-B', None, None]], 'H elk account zijn eigen muziek en stijl (%s)' % r)
    q.close(); ctx.close()

    # ── B ──
    ctx = context(b); nep_supabase(ctx, server); inloggen(ctx, None, 'nl')
    q = nieuwe_pagina(ctx, 'login'); q.goto(BASIS + 'login.html'); wacht(q, "() => typeof window.inloggen === 'function'", 10000)
    teksten = []
    for soort in ('weg', 'fout'):
        stand['auth'] = soort; q.fill('#login-username', 'marcel'); q.fill('#login-wachtwoord', 'geheim-123'); q.evaluate("() => { document.getElementById('login-msg').textContent = '' }"); q.click('#login-btn')
        wacht(q, "() => (document.getElementById('login-msg')?.innerText || '').length > 5", 15000); teksten.append(q.evaluate("() => document.getElementById('login-msg').innerText"))
    check('Geen verbinding' in teksten[0], 'B zonder internet: ' + teksten[0][:60]); check('Ongeldige gebruikersnaam' in teksten[1], 'B een fout wachtwoord: ' + teksten[1][:60])
    ctx.close(); b.close()
klaar()
