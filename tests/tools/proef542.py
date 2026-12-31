# proef542 (31 dec 2026, Marcel: 'mijn home op mijn pc is leeg'): je Home in de versleutelde reservekopie (homekopie.js).
#  A. wie al een kopie had, krijgt eerst een kaartje; pas na Prima gaat je Home mee, zonder foto's en zonder je weerstation
#  B. een lege pc: knop op Home, alleen je Home aangevinkt, 'ik gebruik ze allebei': je Home staat er, je spel op de pc
#     blijft, er gaat niets naar vrienden en de pc maakt zelf geen kopieën
#  C. verander je iets op je telefoon, dan zie je dat op de pc
#  D. een nieuwe telefoon ('alleen dit toestel'): alles terug, en dit is voortaan het toestel dat deelt en bewaart
#  E. een leeg toestel dat toch een kopie maakt, gooit je Home er niet uit; uitzetten; opeens weg = niet overschrijven
#  F. zonder sleutel, en zonder Home in de kopie: uitleg; Liever niet; Engels; 360 px breed; Profiel > Opslaan
# python3 -I proef542.py <map> [map voor schermfoto's]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
FOTO = sys.argv[2] if len(sys.argv) > 2 else None
UID = 'aaaaaaaa-0000-4000-8000-000000000542'; S_ = sessie(UID); BAK = {}; teller = [0]
H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}

def server(route, u, body):
    r = route.request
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
    if '/sleutel_kluis' in u: return geef([{'user_id': UID}])
    if '/profiles' in u:
        x = {'id': UID, 'username': 'Marcel', 'public_key': 'x' * 40}
        return geef(x if 'pgrst.object' in (r.headers.get('accept') or '') else [x])
    if '/functions/' in u: return geef({})

NU = int(time.time() * 1000)
W = lambda *ids: json.dumps([{'id': i, 'icon': '✍', 'titel': i, 'aan': True, 'volgorde': n, 'w': 4, 'h': 2} for n, i in enumerate(ids)])
GEO = lambda n: json.dumps({'v': 1, 'geomon': [{'id': 'g%d' % i, 'soort': 'haan', 'naam': 'Pietje%d' % i, 'buik': 80, 'blij': 80, 'schoon': 80, 'leven': 90, 'moe': 5, 'level': 7, 'xp': 3, 'sinds': NU - 9e8, 'bijgewerkt': NU} for i in range(n)], 'actief': 'g0'})
L, P, M = 'fibro_widgets_profiel_' + UID, 'fibro_profiel_' + UID, 'fibro_tweede_toestel_' + UID
SLEUTEL = {'fibro_privkey_' + UID: 'GEHEIMESLEUTEL'}
QUOTE = lambda t: json.dumps({'tekst': t, 'grootte': 16})
mijn = {**SLEUTEL, 'fibro_geomon_' + UID: GEO(2), 'fibro_sudoku_potje': '{"x":1}', L: W('quote', 'fotos_2x2', 'gastenboek'), 'quote_' + UID: QUOTE('Van mijn telefoon'),
        P: json.dumps({'naam': 'Marcel de Maker', 'bio': 'Ik bouw Stekky'}), 'pfoto_2x2_titel_' + UID: 'Zomer', 'fibro_blokstijl': '{"kleur":"#ff0000"}', 'fibro_weer_' + UID: '{"station":"6260","naam":"De Bilt"}',
        'fibro_reservekopie_' + UID: json.dumps({'aan': True, 'gezien': 1, 'telling': {'geomon': 2}})}
def foto(q, n):
    if FOTO: q.screenshot(path=os.path.join(FOTO, 'proef542_%s.png' % n))
def toestel(b, naam, extra, breed=360, taal='nl'):
    c = context(b, breed, 780); nep_supabase(c, server); inloggen(c, S_, taal, extra); q = nieuwe_pagina(c, naam); start(q); return c, q
def start(q): q.goto(BASIS + 'index.html'); wacht(q, "() => !!window._uid && !!window._profiel", 20000)
MOD = "const K = await import('./reservekopie.js?v=1'), S = (await import('./supabase.js?v=95')).supabase, TT = await import('./tweedetoestel.js?v=1');"
def doe(q, js, arg=None): return q.evaluate("async ([u, a]) => { " + MOD + js + " }", [UID, arg])
def auto(q, stand=None): return doe(q, "K.zetStand(u, { tijd: 1, poging: 0, ...(a || {}) }); return K.vanzelf(S, u)", stand)
def inkopie(q): return doe(q, "const l = await K.haalLijst(S, u); return (await K.haalKopie(S, u, l[0].plek)).delen")
def ls(q): return q.evaluate("() => ({ ...localStorage })")
def kaart(q): return q.evaluate("u => Promise.all([import('./reservekopie-ui.js?v=1'), import('./supabase.js?v=95')]).then(([m, s]) => { document.querySelectorAll('#meldkaart,#herstelkaart,#kopiekaart').forEach(k => k.remove()); return m.toonKopieKaart(document.getElementById('beginschermTip'), s.supabase, u) }).then(k => !!k)", UID)
def scherm(q):
    q.evaluate("u => { document.getElementById('kopieScherm')?.remove(); return Promise.all([import('./reservekopie-ui.js?v=1'), import('./supabase.js?v=95')]).then(([m, s]) => m.openReservekopie(s.supabase, u)) }", UID)
    q.wait_for_selector('#kopieScherm'); wacht(q, "() => !/Even kijken|Checking/.test(document.getElementById('kopieScherm').innerText)")
def opnieuw(q, knop, tekst): # tikken, en wachten tot Stekky opnieuw open is met deze tekst op Home
    q.evaluate("() => { window.__oud = 1 }"); q.click(knop)
    return wacht(q, "() => !window.__oud && !!window._uid && !!window._profiel && !!document.body && document.body.innerText.includes(%s)" % json.dumps(tekst), 20000)
VINK = "() => [...document.querySelectorAll('#kopieInhoud input')].map(v => [v.value, v.checked])"
SMAL = "() => document.documentElement.scrollWidth <= innerWidth"

with sync_playwright() as p:
    b = browser(p)
    # ── A ──
    ca, tel = toestel(b, 'telefoon', mijn)
    r = auto(tel, {'server': None}); check(r and r['uitslag'] == 'klaar' and sorted(inkopie(tel)) == ['geomon', 'voortgang'], 'A zonder het kaartje gezien te hebben gaat je Home niet mee (%s)' % r)
    check(kaart(tel) and 'Je Home gaat voortaan ook mee' in tel.inner_text('#kopiekaart') and tel.evaluate(SMAL), 'A kaartje met uitleg'); foto(tel, 'kaart')
    check(auto(tel)['uitslag'] == 'zelfde', 'A niets getikt: vandaag nog niet')
    tel.click('#kaartPrima'); check(wacht(tel, "() => /Gelukt/.test(document.getElementById('kopiekaart')?.innerText || '')"), 'A Prima'); tel.wait_for_timeout(800)
    d = inkopie(tel); h = d.get('home') or {}
    check(set(h) == {L, P, 'quote_' + UID, 'pfoto_2x2_titel_' + UID, 'fibro_blokstijl'}, 'A Prima: meteen een kopie met je Home, zonder je weerstation (%s)' % sorted(h))
    rauw = b''.join(v[0] for v in BAK.values()); check(not any(x in rauw for x in (b'telefoon', b'Maker', b'quote')), 'A op de server staat niets leesbaars')
    check(not kaart(tel), 'A het kaartje komt niet terug')
    # ── B ──
    pcls = {**SLEUTEL, M: '1', 'fibro_sudoku_potje': '{"pc":1}'}
    cb, pc = toestel(b, 'pc', pcls, 1200)
    check(wacht(pc, "() => !!document.getElementById('leegTerug')", 15000) and pc.locator('#leegKoppelen').count() == 1, 'B lege Home: knop om hem uit je reservekopie te halen, en de QR-code'); foto(pc, 'leeg_pc')
    pc.click('#leegTerug'); pc.wait_for_selector('#kopieTerugzetten')
    v = dict(pc.evaluate(VINK)); check(v == {'geomon': True, 'home': True, 'voortgang': False}, 'B je Home is aangevinkt, en wat hier al staat niet (%s)' % v); foto(pc, 'vinkjes')
    for i in ('geomon', 'home'): pc.uncheck('#kopieInhoud input[value=%s]' % i)
    check(pc.is_disabled('#kopieTerugzetten'), 'B niets aangevinkt: knop uit')
    for i in ('geomon', 'home'): pc.check('#kopieInhoud input[value=%s]' % i)
    pc.click('#kopieTerugzetten'); check(wacht(pc, "() => !!document.getElementById('kopieBeide')") and 'andere toestel ook nog' in pc.inner_text('#kopieScherm') and L not in ls(pc), 'B eerst de vraag of je je andere toestel nog gebruikt'); foto(pc, 'vraag')
    check(opnieuw(pc, '#kopieBeide', 'Van mijn telefoon'), 'B Stekky gaat opnieuw open met je widgets')
    t = pc.evaluate("() => document.body.innerText"); o = ls(pc)
    check('Van mijn telefoon' in t and 'Marcel de Maker' in t and 'Ik bouw Stekky' in t, 'B je quote, naam en bio staan er'); check(wacht(pc, "() => /kopie van de Home van je andere toestel/.test(document.getElementById('meekijkRegel')?.innerText || '')"), 'B met een regel eronder'); foto(pc, 'home_pc')
    check(o['fibro_sudoku_potje'] == '{"pc":1}' and 'fibro_geomon_' + UID not in o, 'B je spel op de pc is niet veranderd, en je geomon blijven op je telefoon')
    check(o.get(M) == 'volgt' and doe(pc, "return TT.deeltHome(localStorage, u)") is False, 'B er gaat niets van je Home naar vrienden')
    n = teller[0]; check(auto(pc, {'aan': True}) is None and teller[0] == n, 'B de pc maakt zelf geen kopieën')
    scherm(pc); check('andere toestel maakt de reservekopie' in pc.inner_text('#kopieScherm') and pc.locator('#kopieNu').count() == 0, 'B en dat staat ook bij Reservekopie'); foto(pc, 'scherm_pc')
    # ── C ──
    check(doe(pc, "K.zetStand(u, { homeGekeken: 0 }); return K.haalNieuweHome(S, u)") is False, 'C niets nieuws: er gebeurt niets')
    tel.evaluate("([k, w]) => localStorage.setItem(k, w)", ['quote_' + UID, QUOTE('Nieuwe spreuk')]); check(auto(tel)['uitslag'] == 'klaar', 'C de telefoon maakt een nieuwe kopie')
    pc.evaluate("u => { const k = 'fibro_reservekopie_' + u, s = JSON.parse(localStorage.getItem(k)); s.homeGekeken = 0; localStorage.setItem(k, JSON.stringify(s)) }", UID); start(pc)
    check(wacht(pc, "() => !!document.getElementById('meekijkToon')", 15000) and 'Van mijn telefoon' in pc.evaluate("() => document.body.innerText"), 'C de pc zegt dat je Home veranderd is'); foto(pc, 'veranderd')
    check(opnieuw(pc, '#meekijkToon', 'Nieuwe spreuk'), 'C Laat zien: de nieuwe quote'); check(ls(pc).get(M) == 'volgt', 'C de pc blijft meekijken')
    # toch alleen nog dit toestel
    pc.evaluate("() => { window.confirm = t => { window.__vraag = t; return true } }"); scherm(pc); pc.click('#kopieEnige'); check(wacht(pc, "() => !!document.getElementById('kopieNu')") and 'foto' in pc.evaluate("() => window.__vraag") and doe(pc, "return TT.deeltHome(localStorage, u)") is True, 'C ik gebruik nu alleen dit toestel: dan deelt en bewaart hij weer zelf'); cb.close()
    # ── D ──
    cd, nieuw = toestel(b, 'nieuwe telefoon', {**SLEUTEL, M: '1'}); wacht(nieuw, "() => !!document.getElementById('leegTerug')", 15000); check(nieuw.evaluate(SMAL), 'D past op 360 px'); foto(nieuw, 'leeg_telefoon')
    nieuw.click('#leegTerug'); nieuw.wait_for_selector('#kopieTerugzetten'); check(all(x[1] for x in nieuw.evaluate(VINK)), 'D leeg toestel: alles aangevinkt'); nieuw.click('#kopieTerugzetten'); nieuw.wait_for_selector('#kopieAlleen'); foto(nieuw, 'vraag_telefoon')
    check(opnieuw(nieuw, '#kopieAlleen', 'Nieuwe spreuk'), 'D je Home staat op je nieuwe telefoon')
    o = ls(nieuw); check(M not in o and len(json.loads(o['fibro_geomon_' + UID])['geomon']) == 2 and doe(nieuw, "return TT.deeltHome(localStorage, u)") is True, 'D met je geomon, en dit is voortaan je toestel')
    nieuw.evaluate("() => localStorage.setItem('fibro_sudoku_potje', '{\"x\":5}')"); r = auto(nieuw, {'aan': True, 'home': True}); check(r and r['uitslag'] == 'klaar' and 'home' in inkopie(nieuw), 'D en hij maakt de volgende kopie (%s)' % r); cd.close()
    # ── E ──
    ce, leeg = toestel(b, 'leeg toestel', {**SLEUTEL, M: '1', 'fibro_geomon_' + UID: GEO(1)})
    for i in range(2): check(doe(leeg, "return (await K.maakKopie(S, u)).uitslag") == 'klaar' and 'quote_' + UID in (inkopie(leeg).get('home') or {}), 'E kopie %d van een leeg toestel: je Home blijft erin' % (i + 1))
    ce.close()
    doe(tel, "K.zetStand(u, { server: (await K.haalLijst(S, u))[0].tijd })")
    scherm(tel); check('Aan' in tel.inner_text('#kopieHome') and tel.evaluate("() => document.getElementById('kopieHome').getBoundingClientRect().height >= 44"), 'E schakelaar voor je Home'); foto(tel, 'scherm')
    tel.click('#kopieHome'); check('niet meer mee' in tel.inner_text('#kopieScherm'), 'E uitzetten'); r = auto(tel); check(r['uitslag'] == 'klaar' and 'home' not in inkopie(tel), 'E dan zit je Home niet meer in de volgende kopie (%s)' % r)
    tel.click('#kopieHome'); check(auto(tel)['uitslag'] == 'klaar' and 'home' in inkopie(tel), 'E en weer aan')
    n = teller[0]; tel.evaluate("k => { window.__l = localStorage.getItem(k); localStorage.removeItem(k) }", L); r = auto(tel); check(r['uitslag'] == 'mist' and r['weg'] == ['home'] and teller[0] == n, 'E opeens geen indeling meer: de goede kopie blijft staan (%s)' % r)
    tel.evaluate("k => localStorage.setItem(k, '[]')", L); check(auto(tel)['uitslag'] == 'klaar', 'E zelf alles uitgezet: dat mag gewoon'); ca.close()
    # ── F ──
    cf, x = toestel(b, 'zonder sleutel', {M: '1'}); check(wacht(x, "() => !!document.getElementById('leegSleutel')", 15000), 'F zonder sleutel: eerst je sleutel terugzetten'); foto(x, 'geen_sleutel'); x.click('#leegSleutel'); x.wait_for_url('**/login.html*#herstellen'); cf.close()
    cf, x = toestel(b, 'geen Home in de kopie', {**SLEUTEL, M: '1'}); check(wacht(x, "() => /Open Stekky dan eerst op je andere toestel/.test(document.getElementById('leegKopie')?.innerText || '')", 15000) and x.locator('#leegTerug').count() == 0, 'F geen Home in de kopie: uitleg'); cf.close()
    BAK.clear(); cf, x = toestel(b, 'liever niet', mijn); kaart(x); x.click('#kaartUit'); x.wait_for_timeout(300); r = auto(x); check(r['uitslag'] == 'klaar' and 'home' not in inkopie(x) and not kaart(x), 'F Liever niet: de rest gaat gewoon door, je Home niet'); cf.close()
    cf, x = toestel(b, 'eerste keer', {k: w for k, w in mijn.items() if 'reservekopie' not in k}); BAK.clear(); check(kaart(x) and 'je Home' in x.inner_text('#kopiekaart') and 'naam en bio' in x.inner_text('#kopiekaart'), 'F eerste keer: één kaartje voor alles'); x.click('#kaartPrima'); x.wait_for_timeout(1200); check('home' in inkopie(x) and not kaart(x), 'F Prima geldt dan ook voor je Home'); cf.close()
    cf, x = toestel(b, 'engels', {**SLEUTEL, M: '1'}, taal='en'); wacht(x, "() => !!document.getElementById('leegTerug')", 15000); t = x.inner_text('#leegHome'); x.click('#leegTerug'); x.wait_for_selector('#kopieTerugzetten'); t += x.inner_text('#kopieScherm'); x.click('#kopieTerugzetten'); x.wait_for_selector('#kopieBeide'); t += x.inner_text('#kopieScherm')
    check('Get Home from your backup' in t and 'Do you still use your other device?' in t and not re.search(r'\b(je|toestel|Terug|onderdelen)\b', t), 'F Engels'); x.evaluate("() => { window.__oud = 1 }"); x.click('#kopieBeide'); wacht(x, "() => !window.__oud && !!document.getElementById('meekijkRegel')", 20000); check('This is a copy of the Home' in x.inner_text('#meekijkRegel'), 'F Engels, meekijken')
    vragen = []; q = cf.new_page(); q.on('dialog', lambda d: (vragen.append(d.message), d.dismiss())); q.goto(BASIS + 'profiel.html'); wacht(q, "() => /marcel/i.test(document.getElementById('usernameWeergave')?.textContent || '')", 15000); q.wait_for_timeout(1500)
    check(q.input_value('#editNaam') == 'Marcel de Maker', 'F je naam staat ook op Profiel'); q.evaluate('() => window.slaAllesOp()'); q.wait_for_timeout(500); check(len(vragen) == 1 and 'other device' in vragen[0] and ls(q).get(M) == 'volgt', 'F Opslaan op Profiel vraagt eerst'); cf.close()
    b.close()
klaar()
