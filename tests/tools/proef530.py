# proef530 (30 dec 2026, Marcel): OpenDuelyst online mag nooit vastlopen (duelyst-ui.js, beurtnet.js). Op de oude versie mislukken A tot E.
#  A. je geeft op terwijl de ander aan zet is, en het bericht raakt zoek: de ander wint toch
#  B. opgeven en een zet kruisen elkaar: de ander wint, en blijft niet eeuwig wachten
#  C. de klok van de ene telefoon loopt 2 minuten voor: zijn beurt wordt niet overgeslagen
#  D. het spel opnieuw openen: je speelt gewoon verder waar je was (speler 1 en 2, en ook tijdens het omruilen)
#  E. een fout in een animatie: het spel gaat verder, met de goede stand
#  F. opnieuw openen na een potje dat klaar is: gewoon een deck kiezen
# python3 -I proef530.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
STAND = "() => { const t = window.__duelyst, s = t.spel(); return s && [s.fase, s.aan, s.beurt, s.winnaar, t.online.nr(), s.eenheden.map(e => [e.kaart, e.speler, e.x, e.y, t.S.leven(s, e)]).sort()] }"
KOP = "() => { const l = document.querySelector('.du-laag'); return getComputedStyle(l).display === 'none' ? '' : l.querySelector('h2').textContent }"
kop = lambda q, t, ms=20000: wacht(q, "() => (%s)().includes('%s')" % (KOP, t), ms)
AANZET = lambda n: "() => { const t = window.__duelyst, s = t.spel(); return !!s && s.fase === 'spel' && s.aan === %d && !t.bezig() }" % n
def speler(ctx, kanaal, n):
    q = lege_spelpagina(ctx, 'speler%d' % n); q.evaluate("() => { window.__duelystSnel = true }")
    start_spel(q, 'duelyst-ui.js', {'kanaal': [n, kanaal], 'benIkSpeler1': n == 1, 'vriendNaam': 'Tijn' if n == 1 else 'Marcel'}); wacht(q, "() => !!window.__duelyst"); return q
def ruil(q): wacht(q, "() => document.querySelectorAll('.du-om .du-kaart').length === 5", 15000); q.locator('.du-laag button[data-keus=houden]').click()
def paar(b, kanaal, tot='spel'):
    ctx = context(b, 390, 844, has_touch=True); q1, q2 = speler(ctx, kanaal, 1), speler(ctx, kanaal, 2)
    q2.locator('.du-laag button[data-keus=leger-6]').click(); wacht(q1, "() => document.querySelector('.du-laag').textContent.includes('heeft een deck gekozen')"); q1.locator('.du-laag button[data-keus=leger-1]').click()
    ruil(q1)
    if tot == 'spel':
        ruil(q2)
        for q in (q1, q2): wacht(q, AANZET(0), 20000)
    return ctx, q1, q2
def geef_op(q): q.locator('.du-menu').click(); q.locator('.du-laag button', has_text='Opgeven').click(); q.locator('.du-laag button', has_text='Ja, opgeven').click()
def beurt(q): q.evaluate("() => { window.__duelyst.eindeBeurt() }")

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ──
        ctx, q1, q2 = paar(b, 'a530'); beurt(q1); wacht(q2, AANZET(1)); q2.evaluate("() => window.__duelyst.online.mis(1)")
        geef_op(q1); check(kop(q1, 'Verloren'), 'A opgegeven: verloren'); check(kop(q2, 'Gewonnen'), 'A de ander wint, ook als het bericht zoek raakte')
        # ── F ──
        q2.close(); q3 = speler(ctx, 'a530', 2); q3.wait_for_timeout(4500); check('Kies je deck' in q3.evaluate(KOP), 'F opnieuw open na een potje dat klaar is: een deck kiezen (%s)' % q3.evaluate(KOP)); ctx.close()
        # ── B ──
        ctx, q1, q2 = paar(b, 'b530'); beurt(q1); wacht(q2, AANZET(1))
        for q in (q1, q2): q.evaluate("() => window.__duelyst.online.mis(1)")
        beurt(q2); geef_op(q1); check(kop(q1, 'Verloren') and kop(q2, 'Gewonnen'), 'B opgeven en een zet kruisen elkaar: allebei klaar'); ctx.close()
        # ── C ──
        ctx, q1, q2 = paar(b, 'c530'); q2.evaluate("() => { const o = Date.now; Date.now = () => o() + 120000 }"); beurt(q1); wacht(q2, AANZET(1)); q2.wait_for_timeout(3500)
        t = q2.locator('.du-sp1').text_content(); check(q2.evaluate(AANZET(1)) and q1.evaluate(AANZET(1)), 'C de klok loopt 2 minuten voor: speler 2 is nog steeds aan zet'); check(any('⏱%d' % n in t for n in range(75, 91)), 'C en heeft gewoon zijn 90 seconden (%s)' % t); ctx.close()
        # ── D ──
        ctx, q1, q2 = paar(b, 'd530'); beurt(q1); wacht(q2, AANZET(1)); stand = q1.evaluate(STAND); q2.close(); q2 = speler(ctx, 'd530', 2)
        check(wacht(q2, AANZET(1)) and q2.evaluate(STAND) == stand and q2.evaluate(KOP) == '', 'D speler 2 opent het opnieuw en speelt verder')
        beurt(q2); check(wacht(q1, AANZET(0)), 'D zijn beurt komt aan bij speler 1'); stand = q2.evaluate(STAND); q1.close(); q1 = speler(ctx, 'd530', 1)
        check(wacht(q1, AANZET(0)) and q1.evaluate(STAND) == stand, 'D speler 1 ook'); beurt(q1); check(wacht(q2, AANZET(1)), 'D en het spel loopt door'); ctx.close()
        ctx, q1, q2 = paar(b, 'e530', 'omruilen'); wacht(q2, "() => document.querySelectorAll('.du-om .du-kaart').length === 5"); q2.close(); q2 = speler(ctx, 'e530', 2)
        ruil(q2); check(wacht(q1, AANZET(0)) and wacht(q2, AANZET(0)), 'D ook als je het tijdens het omruilen opnieuw opent')
        # ── E ── een zet met onzin in de animatie, maar met een goede stand
        q1.evaluate("""async () => { const L = await import('./duelyst-lijn.js'), t = window.__duelyst, s = JSON.parse(JSON.stringify(t.spel())), e = s.eenheden.find(e => e.speler === 0); e.y = e.y ? e.y - 1 : 1
            s.gebeurd = [{ soort: 'loop', eenheid: e.id }, { soort: 'loop', eenheid: e.id, pad: 7 }]   // 31 dec 2026: zoals delerkanaal.js het stuurt
            const bc = new BroadcastChannel('e530'); bc.postMessage({ van: 1, event: 'zet', payload: { staat: L.geheim.verberg(s), eigen: L.geheim.eigen(s, 2), nr: t.online.nr() + 1, spelId: t.online.spelId() } }); window.__y = e.y }""")
        y = q1.evaluate("() => window.__y"); check(wacht(q2, "() => { const t = window.__duelyst; return !t.bezig() && t.spel().eenheden.find(e => e.speler === 0).y === %d }" % y, 8000), 'E een fout in een animatie: het spel hangt niet, en de stand klopt'); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
