# proef544 (31 dec 2026, lijst van dusty van Tweakers): een ander toestel kan minder bij jou.
#  A. Geomon Arena: zegt het toestel van de ander zomaar "er is geruild", dan houd je je eigen geomon (gewoon ruilen: proef373)
#  B. Block It: een aanval met een onzinnig getal laat Stekky niet vastlopen; een gewone aanval komt gewoon aan
#  C. bellen in de groep: wie niet in de lijst staat, krijgt geen geluid; komt hij er alsnog bij, dan lukt het gewoon
# Op de oude versie mislukken A, B en C.
# python3 -I proef544.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

B_ID = 'bbbbbbbb-0000-4000-8000-000000000544'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
STAND = {'versie': 1, 'geomon': [{'id': 'hB', 'soort': 'haan', 'naam': 'Kukel', 'level': 5, 'leven': 100}], 'actief': 'hB', 'munten': 4, 'tas': {}}
KIP = {'id': 'xA', 'soort': 'kikker', 'level': 1, 'leven': 1}
HAAN = {'id': 'hB', 'soort': 'haan', 'naam': 'Kukel', 'level': 5, 'leven': 100}

with sync_playwright() as p:
    b = browser(p); ctx = context(b, has_touch=True); nep_supabase(ctx, lambda route, u, body: None)

    # ── A ──
    q = lege_spelpagina(ctx, 'arena')
    q.evaluate("([k, v, t, s]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(t, JSON.stringify(s)) }", ['fibro_geomon_' + B_ID, STAND, TOKEN, sessie(B_ID, naam='Tijn')])
    q.evaluate("() => { window.__bc = new BroadcastChannel('arena544'); window.__stuur = (event, payload) => window.__bc.postMessage({ van: 1, event, payload }) }")
    start_spel(q, 'geomonarena-ui.js', {'kanaal': [2, 'arena544'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
    wacht(q, "() => !!document.querySelector('.gar [data-knop=ruil]')", 6000)
    q.evaluate("""([kip, haan]) => { const basis = { modus: 'ruil', mon: { 1: kip, 2: haan }, gekozen: { 1: false, 2: false }, ronde: 0 }
        window.__stuur('stand', { spelId: 9e14, nr: 5, staat: { ...basis, fase: 'ruilen', akkoord: { 1: true, 2: true }, ruilId: 'gnep1', spelId: 9e14 } }) }""", [KIP, HAAN])
    q.wait_for_timeout(700)
    mijn = q.evaluate("k => JSON.parse(localStorage.getItem(k)).geomon.map(g => g.soort)", 'fibro_geomon_' + B_ID)
    check(mijn == ['haan'], 'A zonder jouw Akkoord wordt er niet geruild (%s)' % mijn)
    check(wacht(q, "() => (document.querySelector('.gar')?.textContent || '').includes('jij hebt geen akkoord gegeven')", 2000), 'A en je leest waarom')
    q.close()

    # ── B ──
    q = lege_spelpagina(ctx, 'blokken')
    q.evaluate("() => { localStorage.setItem('fibro_blockit_geluid', 'uit'); localStorage.setItem('bi-uitleg', 'gezien') }")
    # een nagemaakt kanaal: ik ben de gastheer, de ander is er
    q.evaluate("""async () => { await import('./taal.js').catch(() => {}); const lui = {}; window.__geef = (e, p) => (lui[e] || []).forEach(f => f({ payload: p }))
        const k = { on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return k }, send() { return Promise.resolve('ok') } }
        ;(await import('./blockit-ui.js')).start({ spelKanaal: k, benIkSpeler1: true, vriendNaam: 'Bram', isActief: () => true }) }""")
    q.wait_for_timeout(800); q.evaluate("() => window.__geef('bi-hier', {})"); q.wait_for_timeout(400)
    knop = q.get_by_text(re.compile('Twee velden')).first; knop.click(); q.wait_for_timeout(4500)
    VAKJES = "() => { const c = [...document.querySelectorAll('#spelInhoud canvas')]; return c.length }"
    check(q.evaluate(VAKJES) > 0, 'B Block It met twee velden loopt')
    q.evaluate("() => { window.__voor = performance.now(); setTimeout(() => { window.__geef('bi-aanval', { rijen: 4e6 }); window.__duur = performance.now() - window.__voor }, 0) }")
    ok = wacht(q, "() => window.__duur !== undefined", 20000); duur = q.evaluate('() => window.__duur') if ok else None
    check(ok and duur < 400, 'B een aanval met een onzinnig getal houdt niets op (%s ms)' % (duur and round(duur)))
    q.close(run_before_unload=False)

    # ── C ── drie toestellen op één pagina, met een nagemaakt groepskanaal en echt geluid (een toon)
    q = lege_spelpagina(ctx, 'bellen')
    uit = q.evaluate("""async () => {
        const { genereerKeypair } = await import('./crypto.js'), { maakGroepGesprek } = await import('./groepbellen.js')
        const ac = new AudioContext(), toon = () => { const o = ac.createOscillator(), d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream }
        navigator.mediaDevices.getUserMedia = async () => toon()
        const id = n => n.repeat(8) + '-0000-4000-8000-000000000544', L = id('a'), M = id('b'), kp = { [L]: await genereerKeypair(), [M]: await genereerKeypair() }
        const zichtbaar = {}, leden = {}
        const staat = () => Object.fromEntries(Object.entries(zichtbaar).filter(([, v]) => v).map(([k, v]) => [k, [v]]))
        const meld = () => { for (const g of Object.values(leden)) g.presence(staat()) }
        const maak = (ik, stiekem) => { const g = maakGroepGesprek({ ik, groepId: 'g544', sleutel: () => ({ mijnPriv: kp[ik].privateKeyB64, mijnPub: kp[ik].publicKeyB64, pubVan: x => kp[x]?.publicKeyB64 }),
            kanaal: () => ({ send: async m => { for (const [w, x] of Object.entries(leden)) if (w !== ik) x.ontvangSein(m); return 'ok' }, track: async s => { if (!stiekem.aan) { zichtbaar[ik] = s.bel ? s : null; meld() } } }) }); return leden[ik] = g }
        const st = { aan: true }, luister = maak(L, st), marcel = maak(M, {})
        await marcel.doeMee(); luister.presence(staat()); await luister.doeMee()
        const rust = ms => new Promise(r => setTimeout(r, ms)), hoort = g => [...g.staat().stromen.keys()].length
        await rust(3500); const eerst = [hoort(luister), hoort(marcel)]
        st.aan = false; luister.track()
        for (let i = 0; i < 80 && !(hoort(luister) && hoort(marcel)); i++) await rust(250)
        const daarna = [hoort(luister), hoort(marcel)]; luister.verlaat(); marcel.verlaat(); return { eerst, daarna } }""")
    check(uit['eerst'] == [0, 0], 'C wie niet in de lijst staat, hoort niets (%s)' % uit['eerst'])
    check(uit['daarna'] == [1, 1], 'C en doet hij gewoon mee, dan hoor je elkaar (%s)' % uit['daarna'])
    b.close()
klaar()
