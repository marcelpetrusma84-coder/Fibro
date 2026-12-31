# proef547 (31 dec 2026, lijst van dusty van Tweakers): in een kaartspel met anderen krijgt elke telefoon alleen de kaarten die
# hij mag zien. Vier groepsleden (Marcel, Tijn en Bram spelen, Lotte kijkt alleen mee op het kanaal) met de echte groepkaartspel.js.
#  A. Eenendertigen: iedereen heeft zijn eigen 3 kaarten, en die van een ander staan nergens in de berichten: niet leesbaar voor
#     Lotte, en ook niet in wat de telefoon van Tijn uitpakt. De stapel ook niet
#  B. ruilen, en Tijn speelt via Marcel: het spel werkt gewoon, en er lekt nog steeds niets
#  C. Poker met z'n drieën tot de kaarten open gaan: dan ziet iedereen precies de handen die de anderen hadden
#  D. met z'n tweeën in de chat: de ander krijgt zijn eigen kaarten en verder niets
#  E. iemand met een oude versie van Stekky: de gastheer ziet bovenin een duidelijke zin (past op 360 px)
# Op de oude versie mislukken A, B, D en E: daar stonden alle kaarten in elk bericht.
#   python3 -I tests/tools/proef547.py [_site]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

IDS = {n: 'aaaaaaaa-0000-4000-8000-00000000000%d' % (i + 1) for i, n in enumerate(['Marcel', 'Tijn', 'Bram', 'Lotte'])}
HAND = "() => [...document.querySelectorAll('.kt-hand .kt-kaart')].map(k => k.dataset.id)"
TAFEL = "() => [...document.querySelectorAll('.eed-tk')].map(k => k.dataset.id)"
MIJN = "() => !!document.querySelector('.kt-knoppen button[data-naam=pas]') && !document.querySelector('.kt-laag .kt-vlieg')"
KNOP = '.kt-knoppen button[data-naam="%s"]'
def vast_schudden(route):   # elke ronde met zaad 1: dan heeft niemand meteen 31 (zoals proef340)
    r = route.fetch(); js = r.text().replace('rng = Math.random } = {})', 'rng = __vast() } = {})').replace('volgendeRonde(oud, rng = Math.random)', 'volgendeRonde(oud, rng = __vast())')
    route.fulfill(response=r, body='const __vast = () => { let z = 1; return () => (z = (z * 16807) % 2147483647) / 2147483647 }\n' + js)
def lid(ctx, naam, kanaal):
    q = lege_spelpagina(ctx, naam)
    q.evaluate("""async ([ik, ids, kn]) => {
        document.body.innerHTML = ''; await import('./taal.js').catch(() => {})
        const { maakGroepKaartspel } = await import('./groepkaartspel.js'), { maakStempel } = await import('./groepstempel.js')
        const kp = await (await import('./crypto.js')).genereerKeypair(); localStorage.setItem('proef_pub_' + ids[ik], kp.publicKeyB64)
        const bc = new BroadcastChannel(kn), leden = Object.entries(ids).map(([username, id]) => ({ id, username })), sleutel = () => ({ mijnPriv: kp.privateKeyB64, pubVan: id => localStorage.getItem('proef_pub_' + id) })
        const gk = maakGroepKaartspel({ ik: ids[ik], groepId: 'g1', sleutel, kanaal: () => ({ send(b) { bc.postMessage(b); return Promise.resolve('ok') } }), leden: () => leden, naamVan: l => l.username })
        window.__ruw = []; window.__gk = gk
        bc.onmessage = e => { if (e.data?.event === 'gs') { window.__ruw.push(e.data.payload); gk.ontvang(e.data.payload) } }
        // alles wat deze telefoon kan lezen: de standen, uitgepakt met de sleutel van deze telefoon
        window.__lees = async () => { const s = maakStempel({ ik: ids[ik], groepId: 'g1', sleutel }), uit = []
          for (const p of window.__ruw) { const o = await s.pakUit(JSON.parse(JSON.stringify(p))); if (o?.p?.staat) uit.push({ staat: o.p.staat, eigen: o.geheim || null }) } return uit }
    }""", [naam, IDS, kanaal])
    return q
# de kaarten die leesbaar in een stuk tekst staan
def kaarten(tekst): return set(re.findall(r'"([hrks](?:10|[2-9]|[BVHA]))"', tekst.replace('\\"', '"')))
def standen(q): return [r for r in q.evaluate("() => window.__ruw.map(p => p.b)") if '"staat"' in r]
def starten(m, anderen, spel):
    m.evaluate("s => window.__gk.open(s)", spel)
    for q in anderen: q.wait_for_selector('.gk-balk .gk-mee', timeout=8000); q.click('.gk-balk .gk-mee')
    m.wait_for_function("n => document.querySelectorAll('.gk-spelers li').length === n", arg=len(anderen) + 1, timeout=8000); m.click('.gk-start')
def foto(q, naam):
    if os.environ.get('PROEF_FOTO'): q.screenshot(path=os.path.join(os.environ['PROEF_FOTO'], naam + '.png'))

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, breed=390, hoog=844); ctx.route('**/eenendertigen.js*', vast_schudden)
        # ── A ──
        wie = {n: lid(ctx, n, 'g547') for n in IDS}; marcel, tijn, bram, lotte = wie.values(); spelers = (marcel, tijn, bram)
        starten(marcel, (tijn, bram), 'eenendertigen')
        for q in spelers: q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 3 && document.querySelectorAll('.eed-tk').length === 3 && " + RUST, timeout=20000)
        handen = [set(q.evaluate(HAND)) for q in spelers]; tafel = set(marcel.evaluate(TAFEL))
        check(len(set().union(*handen)) == 9 and len(tafel) == 3 and all(set(q.evaluate(TAFEL)) == tafel for q in spelers), 'A iedereen 3 eigen kaarten, en dezelfde 3 op tafel')
        lijn = standen(lotte); check(len(lijn) > 0, 'A (proef) Lotte hoort de standen langskomen (%d)' % len(lijn))
        check(kaarten(' '.join(lijn)) <= tafel, 'A over de lijn staan alleen de tafelkaarten leesbaar (%s)' % sorted(kaarten(' '.join(lijn)) - tafel)[:6])
        def tijn_kent(): return tijn.evaluate("async () => JSON.stringify(await window.__lees())")
        kent = kaarten(tijn_kent()); check(handen[1] <= kent and not (kent & (handen[0] | handen[2])), 'A de telefoon van Tijn kent zijn eigen kaarten, niet die van Marcel en Bram')
        check(kent <= handen[1] | tafel, 'A en ook niet wat er in de stapel zit'); foto(tijn, 'a-tijn')
        # ── B ──
        openbaar = set(tafel)
        for q, naam in ((marcel, 'Marcel'), (tijn, 'Tijn'), (bram, 'Bram')):
            ok = wacht(q, MIJN, 15000); q.click(KNOP % 'alles'); openbaar |= set(q.evaluate(HAND)); q.wait_for_function("() => !document.querySelector('.kt-knoppen button[data-naam=pas]')", timeout=8000)
            q.wait_for_timeout(900); nu = set(marcel.evaluate(TAFEL)); openbaar |= nu; check(ok and all(set(x.evaluate(TAFEL)) == nu for x in spelers), 'B %s ruilt alles, iedereen ziet de nieuwe tafel' % naam)
        lijn = kaarten(' '.join(standen(lotte))); check(lijn <= openbaar, 'B er staat nog steeds niets anders leesbaar dan wat op tafel lag (%s)' % sorted(lijn - openbaar)[:6]); ctx.close()
        # ── C ──
        ctx = context(b, breed=390, hoog=844); wie = {n: lid(ctx, n, 'p547') for n in IDS}; marcel, tijn, bram, lotte = wie.values(); spelers = (marcel, tijn, bram)
        starten(marcel, (tijn, bram), 'pokertexasholdem')
        for q in spelers: q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 2 && " + RUST, timeout=20000)
        handen = [q.evaluate(HAND) for q in spelers]; lijn = kaarten(' '.join(standen(lotte))); check(not lijn & set(sum(handen, [])), 'C Poker: geen hand leesbaar over de lijn (%s)' % sorted(lijn)[:6])
        KLAAR = "() => document.querySelectorAll('.pk-uitslag .pk-rij').length === 3"
        for _ in range(400):
            if all(q.evaluate(KLAAR) for q in spelers): break
            for q in spelers:
                for k in ('check', 'call'):
                    if q.locator(KNOP % k).count():
                        try: q.click(KNOP % k, timeout=500)
                        except Exception: pass
                        break
            marcel.wait_for_timeout(120)
        RIJEN = "() => Object.fromEntries([...document.querySelectorAll('.pk-uitslag .pk-rij')].map(r => [r.querySelector('.pk-naam').textContent.split(' · ')[0], r.querySelectorAll('.pk-mini svg, .pk-mini img').length]))"
        ok = all(q.evaluate(KLAAR) for q in spelers); check(ok, 'C na de river gaan alle drie de handen open')
        r = tijn.evaluate(RIJEN); check(sorted(r) == ['Bram', 'Jij', 'Marcel'] and all(v >= 2 for v in r.values()), 'C Tijn ziet ze van iedereen (%s)' % r); foto(tijn, 'c-uitslag')
        laatste = [json.loads(t) for t in standen(lotte)]; open_ = [s['p']['staat'] for s in laatste if s['p']['staat']['uitslag']]
        check(bool(open_) and [sorted(open_[0]['handen'][str(i)]) for i in (1, 2, 3)] == [sorted(h) for h in handen], 'C en het zijn echt de kaarten die ze hadden'); ctx.close()
        # ── D ──
        ctx = context(b, breed=390, hoog=844); luis = lege_spelpagina(ctx, 'luis'); luis.evaluate("() => { window.__m = []; new BroadcastChannel('t547').onmessage = e => window.__m.push(e.data) }")
        paar = []
        for nr in (1, 2):
            q = lege_spelpagina(ctx, 'speler %d' % nr); start_spel(q, 'eenendertigen-ui.js', {'kanaal': [nr, 't547'], 'benIkSpeler1': nr == 1, 'vriendNaam': 'Tijn' if nr == 1 else 'Marcel', 'mijnZetel': nr}); paar.append(q)
        for q in paar: q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 3 && document.querySelectorAll('.eed-tk').length === 3 && " + RUST, timeout=20000)
        van1 = json.dumps(luis.evaluate("() => window.__m.filter(m => m.van === 1)")); h1, h2, t = [set(x) for x in (paar[0].evaluate(HAND), paar[1].evaluate(HAND), paar[0].evaluate(TAFEL))]
        check(h2 <= kaarten(van1) and kaarten(van1) <= h2 | t, "D met z'n tweeën: speler 2 krijgt zijn eigen kaarten en de tafel, meer niet (%d kaarten)" % len(kaarten(van1))); ctx.close()
        # ── E ──
        ctx = context(b, breed=360, hoog=700); q = lege_spelpagina(ctx, 'gastheer'); start_spel(q, 'eenendertigen-ui.js', {'kanaal': [1, 'o547'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn', 'mijnZetel': 1}); q.wait_for_selector('.eed-tk', timeout=20000)
        o = lege_spelpagina(ctx, 'oud'); STUUR = "p => new BroadcastChannel('o547').postMessage({ van: 2, event: 'vraag-stand', payload: p })"
        o.evaluate(STUUR, {'spelId': -1, 'nr': 0, 'v': 3}); q.wait_for_timeout(500); check(q.locator('.kt-melding').count() == 0, 'E een nieuwe versie: geen melding')
        o.evaluate(STUUR, {'spelId': -1, 'nr': 0}); ok = wacht(q, "() => !!document.querySelector('.kt-melding')", 5000)
        m = q.evaluate("() => { const e = document.querySelector('.kt-melding'); if (!e) return null; const r = e.getBoundingClientRect(); return [e.textContent, r.left >= 0 && r.right <= innerWidth && r.top >= 0] }")
        check(ok and m and 'Tijn heeft nog een oude versie van Stekky' in m[0] and m[1], 'E een oude versie: dat staat er in gewone woorden (%s)' % m); foto(q, 'e-oud')
        b.close()
except Exception as e:
    check(False, 'proef afgebroken: %s' % str(e)[:400])
klaar()
