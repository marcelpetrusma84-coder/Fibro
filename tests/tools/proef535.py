# proef535.py (30 dec 2026) - niets kwijtraken door haperend internet (gevonden door dusty van Tweakers).
#   A. Profiel: op Opslaan tikken terwijl het profiel nog laadt, of als het laden mislukte, verandert niets op dit toestel
#      en niets op de server; daarna (geladen) werkt Opslaan gewoon, met je eigen naam en zonder je foto te wissen
#   B. Inloggen terwijl het profiel niet te lezen is: je chatsleutel blijft staan en de server krijgt geen nieuwe
#   C. Een nieuw account: de herstelcode komt pas in beeld als hij in de kluis staat (login.html en invite.html)
#   python3 -I tests/tools/proef535.py [_site]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000001'
FOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
LOKAAL = {'naam': 'Marcel', 'bio': 'Mijn bio', 'mood': '😎 Blij', 'avatar': '', 'accentKleur': '#ff8800', 'accentKleur2': '#00aaff', 'widgets': ['mood']}
staat = {}

def server(route, url, body):
    m = route.request.method; kop = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    def geef(x, status=200): route.fulfill(status=status, json=x, headers=kop); return True
    if m == 'OPTIONS': return geef({})
    if '/auth/v1/' in url:
        if 'signup' in url or 'token' in url: return geef(sessie(UID, 'marcel'))
        if '/user' in url: return geef(sessie(UID, 'marcel')['user'])
        return geef({})
    if '/rest/v1/profiles' in url:
        if m in ('POST', 'PATCH'):
            d = json.loads(route.request.post_data or '{}'); staat['geschreven'].append(d)
            return geef([{'id': UID}])
        if 'id=eq.' + UID in url:
            staat['gelezen'] += 1
            if staat['wacht']: time.sleep(staat['wacht'])
            if staat['kapot']: return geef({'message': 'even weg'}, 500)
            p = {'id': UID, 'username': 'marcel', 'avatar_data': FOTO, 'avatar_url': '🌿', 'mood': '😎 Blij', 'toon_online': True, 'public_key': staat['publiek'], 'updated_at': '2026-12-01T00:00:00Z'}
            return geef(p if 'pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/rest/v1/sleutel_kluis' in url and m == 'POST':
        staat['kluis'] += 1
        if staat['kluisKapot']: return geef({'message': 'even weg'}, 500)
        staat['bewaard'] = json.loads(route.request.post_data or '{}'); return geef([])
    if 'rpc/registratie_stand' in url: return geef('open')
    if 'rpc/valideer_invite' in url: return geef([{'created_by': 'bbbbbbbb-0000-4000-8000-000000000002', 'token': 'abc123', 'is_used': False}])
    if 'rpc/uitnodiger_van_invite' in url: return geef([{'id': 'bbbbbbbb-0000-4000-8000-000000000002', 'created_by': 'bbbbbbbb-0000-4000-8000-000000000002', 'username': 'bram', 'avatar_url': '🦊'}])
    return None

def begin(**k):
    staat.clear(); staat.update(dict(wacht=0, kapot=False, publiek='PUB', geschreven=[], gelezen=0, kluis=0, kluisKapot=False, bewaard=None)); staat.update(k)

def tekst(q, sel): return q.evaluate("s => { const e = document.querySelector(s); return e && e.offsetParent !== null ? e.innerText : '' }", sel)
# alleen wat Opslaan schrijft (de hartslag schrijft ook in profiles: online_status en laatst_gezien)
def opgeslagen(): return [d for d in staat['geschreven'] if 'accent_kleur' in d]

with sync_playwright() as p:
    b = browser(p)

    # ── A. Profiel ──
    def profiel(taal='nl'):
        ctx = context(b); nep_supabase(ctx, server)
        inloggen(ctx, sessie(UID, 'marcel'), taal, {'fibro_profiel_' + UID: LOKAAL, 'fibro_widgets_profiel_' + UID: [{'id': 'mood', 'icon': '😊', 'titel': 'Mood', 'w': 4, 'h': 1, 'volgorde': 0, 'aan': True}]})
        q = nieuwe_pagina(ctx, 'profiel'); q.goto(BASIS + 'profiel.html', wait_until='commit')
        wacht(q, "() => typeof window.slaAllesOp === 'function' && !!document.getElementById('statusMsg')", 15000)
        return ctx, q
    lok = "u => JSON.parse(localStorage.getItem('fibro_profiel_' + u))"
    begin(wacht=3)
    ctx, q = profiel()
    melding = q.evaluate("() => { window.slaAllesOp(); return document.getElementById('statusMsg').innerText }"); q.wait_for_timeout(300)
    check(opgeslagen() == [] and q.evaluate(lok, UID) == LOKAAL, 'A1 opslaan tijdens het laden: niets veranderd (server %d keer)' % len(opgeslagen()))
    check('wordt nog geladen' in melding, 'A1 met een duidelijke melding: ' + melding[:60])
    wacht(q, "() => document.getElementById('editNaam').value === 'Marcel' && !document.querySelector('#statusMsg.error') && !!document.querySelector('#avatarEmoji img')", 20000)
    check(tekst(q, '#statusMsg') == '', 'A2 is het geladen, dan gaat de melding weg')
    q.fill('#editBio', 'Nieuwe bio'); q.evaluate('() => window.slaAllesOp()')
    wacht(q, "() => !!document.querySelector('#statusMsg.success')", 8000)
    d = opgeslagen()
    check(len(d) == 1 and d[0]['username'] == 'marcel' and d[0]['accent_kleur'] == '#ff8800', 'A2 daarna werkt Opslaan, met je eigen naam en kleur')
    check(d and d[0].get('avatar_data', FOTO) == FOTO, 'A2 en je foto blijft staan')
    check(q.evaluate(lok, UID)['bio'] == 'Nieuwe bio', 'A2 de nieuwe bio staat op dit toestel')
    ctx.close()

    begin(kapot=True)
    ctx, q = profiel()
    wacht(q, "() => !!document.getElementById('profielOpnieuw')", 15000)
    check('kon niet laden' in tekst(q, '#statusMsg') and staat['gelezen'] >= 3, 'A3 laden mislukt: na drie pogingen een melding met Opnieuw laden')
    q.evaluate('() => window.slaAllesOp()'); q.wait_for_timeout(500)
    check(opgeslagen() == [] and q.evaluate(lok, UID) == LOKAAL, 'A3 opslaan verandert dan niets')
    staat['kapot'] = False
    q.click('#profielOpnieuw'); q.wait_for_timeout(500)
    check(wacht(q, "() => document.getElementById('editNaam')?.value === 'Marcel' && !!document.querySelector('#avatarEmoji img') && !document.getElementById('profielOpnieuw')", 15000), 'A3 Opnieuw laden: het profiel is er weer')
    ctx.close()

    begin(kapot=True)
    ctx, q = profiel('en')
    wacht(q, "() => !!document.getElementById('profielOpnieuw')", 15000)
    check('could not load' in tekst(q, '#statusMsg') and 'Reload' in tekst(q, '#statusMsg'), 'A4 Engels: ' + tekst(q, '#statusMsg')[:50])
    ctx.close()

    # ── B. Inloggen ──
    def login(sleutel, **k):
        begin(**k); ctx = context(b); nep_supabase(ctx, server); inloggen(ctx, None, 'nl', {'fibro_privkey_' + UID: sleutel} if sleutel else {})
        ctx.route('**/index.html*', lambda r: r.fulfill(status=200, body='<title>home</title>', content_type='text/html'))
        q = nieuwe_pagina(ctx, 'login'); q.goto(BASIS + 'login.html'); wacht(q, "() => typeof window.inloggen === 'function' || !!document.getElementById('login-btn')", 10000)
        q.fill('#login-username', 'marcel'); q.fill('#login-wachtwoord', 'geheim-123'); q.click('#login-btn')
        wacht(q, "() => /Ingelogd/.test(document.getElementById('login-msg')?.innerText || '') || document.title === 'home'", 20000); q.wait_for_timeout(300)
        r = q.evaluate("u => localStorage.getItem('fibro_privkey_' + u)", UID); ctx.close(); return r
    r = login('MIJN-OUDE-SLEUTEL', kapot=True)
    nieuw = [d for d in staat['geschreven'] if 'public_key' in d]
    check(r == 'MIJN-OUDE-SLEUTEL' and nieuw == [], 'B1 profiel niet te lezen: je chatsleutel blijft staan, geen nieuwe op de server')
    r = login(None, kapot=True)
    check(r is None and not [d for d in staat['geschreven'] if 'public_key' in d], 'B2 geen sleutel op dit toestel en niet te lezen: ook geen nieuwe')
    r = login(None, publiek=None)
    check(bool(r) and len([d for d in staat['geschreven'] if d.get('public_key')]) == 1, 'B3 echt nog nergens een sleutel: dan wel een nieuwe')

    # ── C. Een nieuw account ──
    GEENFACE = "() => { try { delete window.PublicKeyCredential } catch (e) {} ; Object.defineProperty(window, 'PublicKeyCredential', { value: undefined, configurable: true }) }"
    for bladzij, veld, code, na in (('login.html#registreren', 'reg-', '#reg-form', 'Verder met setup'), ('invite.html?token=abc123', '', '#herstelCode', 'Naar inloggen')):
        naam = bladzij.split('.')[0]
        begin(kluisKapot=True); ctx = context(b); nep_supabase(ctx, server); ctx.add_init_script('(' + GEENFACE + ')()'); inloggen(ctx, None)
        q = nieuwe_pagina(ctx, naam); q.goto(BASIS + bladzij); q.wait_for_timeout(1500)
        q.evaluate("""v => { const zet = (id, w) => { const e = document.getElementById(id); if (!e) throw new Error('geen veld ' + id); if (e.type === 'checkbox') e.checked = w; else e.value = w }
          zet(v + 'eigennaam', 'Marcel'); zet(v ? 'reg-username' : 'gebruikersnaam', 'marcel-proef'); zet(v + 'wachtwoord', 'geheim-123'); zet(v ? 'reg-jaar' : 'geboortejaar', '1984'); zet(v ? 'reg-akkoord' : 'akkoord', true) }""", veld)
        q.evaluate("() => { window.registreren() }")
        ok = wacht(q, "() => !!document.getElementById('herstelcodeMislukt')", 15000)
        patroon = r'(?:FIBRO-)?[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}'
        zicht = q.evaluate('() => document.body.innerText')
        check(ok and staat['kluis'] >= 3 and not re.search(patroon, zicht), 'C1 %s: niet bewaard, dus geen herstelcode in beeld maar een melding (%d pogingen)' % (naam, staat['kluis']))
        staat['kluisKapot'] = False
        q.evaluate("() => [...document.querySelectorAll('#herstelcodeMislukt button')][0].click()")
        ok = wacht(q, "() => /[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.test(document.body.innerText)", 10000)
        zicht = q.evaluate('() => document.body.innerText')
        check(ok and staat['bewaard'] and staat['bewaard']['user_id'] == UID and na in zicht, 'C2 %s: Opnieuw proberen lukt, de code staat in beeld en je kunt verder' % naam)
        m = re.search(patroon, zicht)
        goed = m and q.evaluate("""async ([blob, code, u]) => (await (await import('./crypto.js')).ontsleutelPrivateKey(blob, code)) === localStorage.getItem('fibro_privkey_' + u)""", [staat['bewaard']['blob'], m.group(0), UID])
        check(bool(goed), 'C3 %s: met de getoonde code krijg je echt je sleutel terug' % naam)
        ctx.close()
    b.close()
klaar()
