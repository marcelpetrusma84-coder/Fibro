# proef548 (31 dec 2026, dusty van Tweakers): Pesten, Toepen en Black Jack met een vriend, zonder dat iemand de kaarten van de
# ander krijgt (delerkanaal.js). Twee echte schermen, en een derde pagina die alles op de lijn afluistert.
#  A. Pesten: allebei 7 eigen kaarten; van de deler staat er geen kaart leesbaar op de lijn; speler 2 stuurt nooit een stand
#  B. Pesten: speler 2 pakt een kaart van de stapel (die komt van de deler) en ziet zelf welke het is; de deler ziet de zet
#  C. Pesten: een trage lijn: speler 2 legt een kaart meteen neer, en er komt niets dubbel
#  D. Toepen: twee slagen; na de laatste slag deelt de deler en heeft speler 2 weer 4 nieuwe kaarten
#  E. Black Jack: pakken en blijven tot het eind; dan zien allebei dezelfde kaarten open; speler 2 tikt op Opnieuw en de deler deelt
#  F. een oude versie van Stekky aan de andere kant: een duidelijke zin bovenin (past op 360 px)
# Op de oude versie mislukken A, B, D, E en F: daar stond alles leesbaar in elk bericht.
#   python3 -I tests/tools/proef548.py [_site]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
HAND = "() => [...document.querySelectorAll('.kt-hand .kt-kaart')].map(k => k.dataset.id)"
KNOP = '.kt-knoppen button[data-naam="%s"]'
RUSTIG = "() => " + RUST
def kaarten(o): return set(re.findall(r'"((?:[hrks](?:10|[2-9]|[BVHA]))|J[12])"', json.dumps(o)))
def twee(ctx, bestand, kn):
    luis = lege_spelpagina(ctx, 'luis'); luis.evaluate("kn => { window.__m = []; new BroadcastChannel(kn).onmessage = e => window.__m.push(e.data) }", kn); uit = []
    for nr in (1, 2):
        q = lege_spelpagina(ctx, 'speler %d' % nr); start_spel(q, bestand, {'kanaal': [nr, kn], 'benIkSpeler1': nr == 1, 'vriendNaam': 'Tijn' if nr == 1 else 'Marcel'}); uit.append(q)
    return luis, uit[0], uit[1]
def berichten(luis, van): return [m for m in luis.evaluate("() => window.__m") if m['van'] == van]
def rust(*ps):
    for q in ps: q.wait_for_function(RUSTIG, timeout=15000); q.wait_for_timeout(250)
def leesbaar(luis):   # wat er van de deler leesbaar langskwam, zonder wat hij apart aan speler 2 gaf
    return kaarten([m['payload'].get('staat') for m in berichten(luis, 1)])
def dichte(luis): return all(set(m['payload']['staat']['stapel']) <= {'?'} for m in berichten(luis, 1) if m['payload'].get('staat'))
def speel(q, id):   # tik twee keer op een kaart in je hand
    for _ in range(2):
        x, y = q.eval_on_selector('.kt-hand .kt-kaart[data-id="%s"]' % id, """e => { const r = e.getBoundingClientRect()
            for (const fy of [0.5, 0.35, 0.2, 0.7]) for (let fx = 0.06; fx < 0.96; fx += 0.06) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (document.elementFromPoint(x, y)?.closest('.kt-kaart') === e) return [x, y] } return [r.left + 5, r.top + r.height / 2] }""")
        q.mouse.click(x, y); q.wait_for_timeout(120)
def foto(q, naam):
    if os.environ.get('PROEF_FOTO'): q.screenshot(path=os.path.join(os.environ['PROEF_FOTO'], naam + '.png'))

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ──
        ctx = context(b); luis, m, t = twee(ctx, 'pesten-ui.js', 'p548')
        for q in (m, t): q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 7", timeout=20000)
        rust(m, t); hm, ht = set(m.evaluate(HAND)), set(t.evaluate(HAND)); lees = leesbaar(luis)
        check(len(hm | ht) == 14, 'A allebei 7 eigen kaarten'); check(len(lees) == 1 and not lees & (hm | ht) and dichte(luis), 'A op de lijn staat alleen de open kaart leesbaar (%d)' % len(lees))
        check(ht <= kaarten(berichten(luis, 1)) and not hm & kaarten(berichten(luis, 1)), 'A speler 2 krijgt zijn eigen kaarten, en geen enkele van de deler')
        # ── B ──
        m.click('.kt-stapel'); m.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 8", timeout=8000); rust(m, t); nieuw_m = set(m.evaluate(HAND)) - hm
        if m.locator(KNOP % 'pas').count(): m.click(KNOP % 'pas')
        check(not nieuw_m & kaarten(berichten(luis, 1)), 'B wat de deler pakt, staat niet op de lijn'); t.wait_for_function("() => /stapel|Jouw beurt/.test(document.querySelector('.kt-status').textContent)", timeout=15000); rust(m, t)
        t.click('.kt-stapel'); ok = wacht(t, "() => document.querySelectorAll('.kt-hand .kt-kaart').length === 8", 8000); rust(m, t); erbij = set(t.evaluate(HAND)) - ht
        check(ok and len(erbij) == 1 and kaarten(list(erbij)), 'B speler 2 pakt een kaart en ziet welke (%s)' % erbij); check(not erbij & leesbaar(luis), 'B die kaart staat niet leesbaar in de stand')
        soorten = {x['event'] for x in berichten(luis, 2)}; check(soorten <= {'actie', 'vraag-stand'} and not kaarten([x for x in berichten(luis, 2) if x['event'] != 'actie']), 'B speler 2 stuurt alleen wat hij wil doen (%s)' % sorted(soorten)); foto(t, 'b-pesten')
        # ── C ── vast geschud: speler 2 begint, en kan zeker leggen
        ctx.close(); ctx = context(b); q = lege_spelpagina(ctx, 'traag')
        r = q.evaluate("""async () => { await import('./taal.js').catch(() => {}); const P = await import('./pesten.js'), wacht = ms => new Promise(r => setTimeout(r, ms)), lui = {}, acties = []
          let s; do s = P.nieuwSpel({ begint: 2 }); while (!P.speelbaar(s, 2).some(k => !'2J78AB'.includes(k.slice(1)[0])))
          const id = Date.now(), kaart = P.speelbaar(s, 2).find(k => !'2J78AB'.includes(k.slice(1)[0])); let nr = 0
          const geef = (e, extra) => { for (const f of lui[e] || []) f({ payload: JSON.parse(JSON.stringify({ staat: P.geheim.verberg(s), eigen: P.geheim.eigen(s, 2), nr, spelId: id, ...extra })) }) }
          const k = { isSolo: false, on(_, f, fn) { (lui[f.event] ||= []).push(fn); return k }, send(m) { if (m.event === 'actie') { acties.push(m.payload)   // de lijn doet er 2,6 seconden over: de actie komt dus twee keer
            setTimeout(() => { if (m.payload.nr === nr) { s = P.doeStap(s, 2, m.payload.stap); nr++; geef('zet') } else geef('stand') }, 2600) } return Promise.resolve('ok') } }
          await (await import('./pesten-ui.js')).start({ spelKanaal: k, benIkSpeler1: false, vriendNaam: 'Marcel' }); geef('opnieuw'); await wacht(3200)
          window.__na = { kaart, acties, hand: () => document.querySelectorAll('.kt-hand .kt-kaart').length, status: () => document.querySelector('.kt-status').textContent }; return kaart }""")
        q.wait_for_function(RUSTIG, timeout=10000); speel(q, r); q.wait_for_timeout(1100); check(q.evaluate("() => window.__na.hand()") == 6, 'C een trage lijn: de kaart ligt er meteen'); q.wait_for_timeout(5200)
        u = q.evaluate("() => ({ n: window.__na.acties.length, gelijk: new Set(window.__na.acties.map(a => a.nr + JSON.stringify(a.stap))).size, hand: window.__na.hand(), status: window.__na.status() })")
        check(u['n'] >= 2 and u['gelijk'] == 1 and u['hand'] == 6 and 'Wachten op Marcel' in u['status'], 'C hij vraagt het nog eens, en er gebeurt niets dubbel (%s)' % u); ctx.close()
        # ── D ──
        ctx = context(b); luis, m, t = twee(ctx, 'toepen-ui.js', 't548')
        for q in (m, t): q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length === 4", timeout=20000)
        rust(m, t); hm = set(m.evaluate(HAND)); gelegd = set(); SPEELBAAR = "() => [...document.querySelectorAll('.kt-hand .kt-kaart')].filter(k => !k.classList.contains('kt-dof') && !k.classList.contains('kt-uit')).map(k => k.dataset.id)"
        check(not leesbaar(luis) and not hm & kaarten(berichten(luis, 1)), 'D Toepen: niets van de deler of de stapel op de lijn'); eerste = set(t.evaluate(HAND)); ronde2 = False
        for _ in range(60):
            for q in (m, t):
                h = q.evaluate(HAND)
                if re.search(r'veeg|Beken|speel wat|Laatste slag', q.inner_text('.kt-status')) and q.evaluate(RUSTIG):
                    for id in h:
                        n = len(q.evaluate(HAND)); speel(q, id); q.wait_for_timeout(500)
                        if q.evaluate(HAND) != h: gelegd.add(id); break
            if len(gelegd) >= 8 and all(len(q.evaluate(HAND)) == 4 for q in (m, t)): ronde2 = True; break
            m.wait_for_timeout(300)
        rust(m, t); nu = set(t.evaluate(HAND)); check(ronde2 and nu != eerste and len(nu) == 4, 'D na de laatste slag deelt de deler: speler 2 heeft 4 nieuwe kaarten (%s)' % sorted(nu))
        check(leesbaar(luis) <= gelegd, 'D alleen gelegde kaarten zijn leesbaar geweest (%s)' % sorted(leesbaar(luis) - gelegd)); foto(t, 'd-toepen'); ctx.close()
        # ── E ──
        ctx = context(b); luis, m, t = twee(ctx, 'eenentwintigen-ui.js', 'b548'); EINDE = "() => !!document.querySelector('.kt-einde')"
        for q in (m, t): q.wait_for_function("() => document.querySelectorAll('.kt-hand .kt-kaart').length >= 2", timeout=20000)
        staten = lambda: [x['payload']['staat'] for x in berichten(luis, 1) if x['payload'].get('staat')]; hm = set(m.evaluate(HAND)); pakte = False
        if not staten()[-1]['klaar']: check(not leesbaar(luis) and not hm & kaarten(berichten(luis, 1)), 'E Black Jack: tijdens het spel is er niets leesbaar')
        for _ in range(80):
            if all(q.evaluate(EINDE) for q in (m, t)): break
            for q in (m, t):
                kn = q.locator(KNOP % 'blijf')
                if kn.count() and kn.is_enabled() and q.evaluate(RUSTIG):
                    if q is t and not pakte: n = len(t.evaluate(HAND)); t.click('.kt-stapel'); pakte = wacht(t, "() => document.querySelectorAll('.kt-hand .kt-kaart').length > %d" % n, 6000)
                    else:
                        try: kn.click(timeout=1500)
                        except Exception: pass
            m.wait_for_timeout(300)
        ok = all(q.evaluate(EINDE) for q in (m, t)); e = staten()[-1]; check(ok and e['klaar'] and '?' not in e['handen']['1'] + e['handen']['2'], 'E aan het eind gaan de kaarten open')
        check(set(t.evaluate(HAND)) == set(e['handen']['2']) and set(m.evaluate(HAND)) == set(e['handen']['1']), 'E en het zijn de kaarten die ze hadden'); foto(t, 'e-blackjack')
        id1 = berichten(luis, 1)[-1]['payload']['spelId']; t.locator('.kt-einde button').last.click(); ok = wacht(t, "() => !document.querySelector('.kt-einde') && document.querySelectorAll('.kt-hand .kt-kaart').length >= 2", 12000)
        nieuwe = [x for x in berichten(luis, 1) if x['event'] == 'opnieuw']; check(ok and len(nieuwe) == 2 and any(x['event'] == 'nieuw' for x in berichten(luis, 2)), 'E speler 2 tikt op Opnieuw: de deler deelt, één keer (%d)' % len(nieuwe)); ctx.close()
        # ── F ──
        for bestand in ('pesten-ui.js', 'toepen-ui.js', 'eenentwintigen-ui.js'):
            ctx = context(b, breed=360, hoog=700); q = lege_spelpagina(ctx, 'deler'); start_spel(q, bestand, {'kanaal': [1, 'o548'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'}); q.wait_for_selector('.kt-hand .kt-kaart', timeout=20000)
            o = lege_spelpagina(ctx, 'oud'); o.evaluate("() => new BroadcastChannel('o548').postMessage({ van: 2, event: 'vraag-stand', payload: { spelId: -1, nr: 0 } })"); wacht(q, "() => !!document.querySelector('.kt-melding')", 5000)
            r = q.evaluate("() => { const e = document.querySelector('.kt-melding'); if (!e) return null; const r = e.getBoundingClientRect(); return [e.textContent, r.left >= 0 && r.right <= innerWidth && r.top >= 0] }")
            check(r and r[1] and 'Tijn heeft nog een oude versie van Stekky' in r[0], 'F %s: een oude versie staat er in gewone woorden (%s)' % (bestand, r)); foto(q, 'f-' + bestand[:4]); ctx.close()
        b.close()
except Exception as e:
    check(False, 'proef afgebroken: %s' % str(e)[:400])
klaar()
