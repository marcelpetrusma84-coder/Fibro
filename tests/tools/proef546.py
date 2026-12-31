# proef546 (31 dec 2026, lijst van dusty van Tweakers, ronde 3): fouten in spellen.
#  A. Neo Paddle, Flapper en Space Invaders lopen op een scherm van 120 Hz even snel als op 60 Hz
#  B. Neo Paddle: na een potje één level omhoog (de gast telt niet mee)
#  C. Space Invaders: een kogel van een alien kost een leven, na drie ben je af; stilstaan stuurt geen berichten
#  D. Eenendertigen: verliest in een nieuw potje dezelfde speler dezelfde ronde, dan zie je het weer
#  E. Schaken met drie: ook wie alleen kijkt, krijgt de servers die helpen verbinden; camera uit = vak leeg, weer aan = beeld
# Op de oude versie gaat elk onderdeel mis.
# python3 -I proef546.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

# een eigen beeldscherm: __beeld(aantal, hz) laat zoveel beeldjes zien, zonder dat er echt tijd voorbijgaat; en een nagemaakt kanaal
SCHERM = """() => { let t = 5000, nr = 0, rij = new Map(); window.requestAnimationFrame = f => { rij.set(++nr, f); return nr }; window.cancelAnimationFrame = i => rij.delete(i)
    window.__beeld = (n, hz) => { for (let i = 0; i < n; i++) { t += 1000 / hz; const l = [...rij.values()]; rij.clear(); for (const f of l) f(t) } }
    const lui = {}; window.__uit = []; window.__geef = (e, p) => (lui[e] || []).forEach(f => f({ payload: p }))
    window.__kanaal = { on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return this }, send(m) { window.__uit.push([m.event, JSON.parse(JSON.stringify(m.payload || {}))]); return Promise.resolve('ok') } }
    const echt = window.setInterval; window.setInterval = (f, ms) => echt(f, ms === 1000 ? 30 : ms) }"""     # het aftellen (3, 2, 1) gaat snel

def spel(ctx, bestand, host):
    q = lege_spelpagina(ctx, bestand); q.evaluate(SCHERM)
    q.evaluate("async ([b, host]) => { await import('./taal.js').catch(() => {}); (await import('./' + b)).start({ spelKanaal: window.__kanaal, benIkSpeler1: host, vriendNaam: 'Bram', isActief: () => true }) }", [bestand, host])
    if bestand == 'pong-ui.js': q.wait_for_timeout(1000); q.evaluate("() => window.__geef('pong-klaar', { v: 1 })")
    q.wait_for_timeout(500); return q

tel = "e => window.__uit.filter(x => x[0] === e).length"

with sync_playwright() as p:
    b = browser(p); ctx = context(b, has_touch=True); nep_supabase(ctx, lambda route, u, body: None)

    # ── A ──
    def snelheid(bestand, hz):
        q = spel(ctx, bestand, True); q.evaluate("() => { Math.random = () => 0.5; window.__uit.length = 0 }")
        q.evaluate("hz => window.__beeld(hz * 2, hz)", hz)            # twee seconden
        if bestand == 'pong-ui.js':
            u = q.evaluate("() => window.__uit.filter(x => x[0] === 'balstaat').map(x => x[1].bal.y)"); r = sum(abs(y - x) for x, y in zip(u, u[1:]))   # hoe ver de bal ging
        else: r = q.evaluate(tel, 'fb-sync' if bestand == 'flappy-ui.js' else 'si-sync')
        q.close(); return r
    for bestand, naam in (('pong-ui.js', 'Neo Paddle'), ('flappy-ui.js', 'Flapper'), ('invaders-ui.js', 'Space Invaders')):
        a, c = snelheid(bestand, 60), snelheid(bestand, 120)
        check(a > 0 and abs(a - c) <= max(1, a * 0.12), 'A %s: 60 Hz en 120 Hz even snel (%s en %s)' % (naam, round(a, 1), round(c, 1)))

    # ── B ──
    q = spel(ctx, 'pong-ui.js', False)
    q.evaluate("() => { window.__geef('balstaat', { bal: { x: 50, y: 50, vx: 1, vy: 1 }, mijnScore: 6, vriendScore: 3 }); window.__geef('level-update', { level: 2 }); window.__geef('balstaat', { bal: { x: 50, y: 50, vx: 1, vy: 1 }, mijnScore: 7, vriendScore: 3 }) }")
    n = q.evaluate(tel, 'level-update'); check(n == 0, 'B de gast stuurt geen level terug (%d keer)' % n); q.close()

    # ── C ──
    q = spel(ctx, 'invaders-ui.js', False); q.evaluate("() => window.__beeld(20, 60)"); q.evaluate("() => { window.__uit.length = 0; window.__beeld(120, 60) }")
    n = q.evaluate(tel, 'si-schip'); check(n <= 1, 'C twee seconden stilstaan: geen berichten (%d)' % n)
    KOGEL = "() => { window.__geef('si-alien-kogel', { x: 187, y: 330 }); window.__beeld(150, 60) }"
    q.evaluate(KOGEL); een = q.evaluate("() => [window.__uit.filter(x => x[0] === 'si-leven').map(x => x[1].levens), document.getElementById('si-harten-mij')?.textContent || '']")
    check(een[0] == [2] and een[1].count('❤') == 2, 'C geraakt door een alien: een leven minder (%s)' % een)
    q.evaluate(KOGEL); q.evaluate(KOGEL); af = q.evaluate("() => [window.__uit.filter(x => x[0] === 'si-leven').map(x => x[1].levens), document.getElementById('si-status').textContent]")
    check(af[0] == [2, 1, 0] and 'af' in af[1], 'C drie keer geraakt: je bent af, je vriend speelt door (%s)' % af)
    q.evaluate("() => { window.__geef('si-leven', { levens: 0 }); window.__beeld(5, 60) }")
    q.wait_for_timeout(1000)   # (wachten op de pagina zelf kan niet: het beeldscherm is hier nagemaakt)
    check(q.evaluate("() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('Opnieuw'))"), 'C allebei af: het spel is klaar, met Opnieuw')
    q.evaluate("() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Opnieuw'))?.click()")
    check(q.evaluate("() => (document.getElementById('si-harten-mij')?.textContent || '').split('❤').length - 1") == 3, 'C Opnieuw: weer drie levens'); q.close()

    # ── D ──
    q = lege_spelpagina(ctx, 'eenendertigen')
    r = q.evaluate("""async () => { await import('./taal.js').catch(() => {}); const lui = {}, k = { on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return k }, send() { return Promise.resolve('ok') } }
        const geef = (e, p) => (lui[e] || []).forEach(f => f({ payload: p })), rust = ms => new Promise(r => setTimeout(r, ms)), P = await import('./eenendertigen.js')
        ;(await import('./eenendertigen-ui.js')).start({ spelKanaal: k, benIkSpeler1: false, vriendNaam: 'Bram', isActief: () => true })
        let gezien = 0, stond = false; const kijk = setInterval(() => { const er = document.getElementById('spelInhoud').innerText.includes('Jij verliest een leven'); if (er && !stond) gezien++; stond = er }, 40)
        for (let potje = 1; potje <= 2; potje++) {
            let s = P.nieuwSpel({ begint: 1, spelers: 2 }); s.handen = { 1: ['hA', 'hH', 'h9'], 2: ['r7', 'k8', 's9'] }; s.tafel = ['r8', 'k7', 's7']; { const weg = [...s.handen[1], ...s.handen[2], ...s.tafel]; s.stapel = P.maakDeck().filter(k => !weg.includes(k)) }
            s.fase = 'spel'; s.uitslag = null; s.levens = { 1: 3, 2: 3 }
            geef('opnieuw', { staat: s, nr: 0, spelId: 1000 * potje }); await rust(2600)
            let nr = 0; for (const [z, stap] of [[1, 'pas'], [2, 'pas'], [1, 'klop'], [2, 'pas']]) { const n = P.doeStap(s, z, { soort: stap }); if (!n) continue; s = n; geef('stand', { staat: s, nr: ++nr, spelId: 1000 * potje }); await rust(1300) }
            if (s.fase === 'spel') return 'nog bezig ' + JSON.stringify(s).slice(0, 300)
            await rust(3500) }
        clearInterval(kijk); return gezien }""")
    check(r == 2, 'D in allebei de potjes zie je wie een leven verliest (%s keer)' % r); q.close()

    # ── E ── drie toestellen op één pagina: A heeft een camera, B kijkt alleen
    q = lege_spelpagina(ctx, 'schaken met drie')
    r = q.evaluate("""async () => { await import('./taal.js').catch(() => {}); const echtPC = window.RTCPeerConnection; window.__ice = []
        window.RTCPeerConnection = class extends echtPC { constructor(c) { window.__ice.push((c?.iceServers || []).length); super({ iceServers: [] }) } }
        const doek = document.createElement('canvas'); doek.width = 64; doek.height = 48; const g = doek.getContext('2d'); setInterval(() => { g.fillStyle = 'hsl(' + Date.now() % 360 + ' 90% 50%)'; g.fillRect(0, 0, 64, 48) }, 50)
        navigator.mediaDevices.getUserMedia = async () => doek.captureStream(15)
        const kanalen = [], maak = () => { const lui = {}, k = { on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return k }, send(m) { const b = JSON.parse(JSON.stringify(m)); setTimeout(() => kanalen.forEach(x => x !== k && x.lui[b.event]?.forEach(f => f({ payload: b.payload }))), 5); return Promise.resolve('ok') }, lui }; kanalen.push(k); return k }
        const m = await import('./schaken-drie-ui.js'), spelers = ['a1', 'b2', 'c3'].map((id, i) => ({ id, username: 'Speler ' + (i + 1) })), wortel = {}
        for (const id of ['b2', 'a1']) { const oud = document.getElementById('spelInhoud'); if (wortel.b2) { oud.removeAttribute('id'); const nieuw = document.createElement('div'); nieuw.id = 'spelInhoud'; document.getElementById('spelOverlay').append(nieuw) }
            m.start({ gameChannel: maak(), players: spelers, userId: id }); wortel[id] = document.getElementById('spelInhoud') }
        const rust = ms => new Promise(r => setTimeout(r, ms)), vak = () => wortel.b2.querySelector('.chess3-camera[data-player="0"]'), knop = () => wortel.a1.querySelector('.chess3-camera[data-player="0"] button')
        const beeld = () => vak().classList.contains('has-video') && !!vak().querySelector('video').srcObject, tot = async f => { for (let i = 0; i < 60 && !f(); i++) await rust(200); return f() }
        window.__ice.length = 0; knop().click(); const aan = await tot(beeld); await rust(500); const ijs = window.__ice.slice()
        knop().click(); const uit = await tot(() => !beeld()); await rust(300); knop().click(); const weer = await tot(beeld); return { aan, uit, weer, ijs } }""")
    check(r['aan'] and len(r['ijs']) >= 2 and all(n > 0 for n in r['ijs']), 'E wie alleen kijkt, gebruikt ook de servers die helpen verbinden (%s)' % r['ijs'])
    check(r['uit'], 'E camera uit: het vak is leeg'); check(r['uit'] and r['weer'], 'E camera weer aan: het beeld komt terug'); q.close()
    b.close()
klaar()
