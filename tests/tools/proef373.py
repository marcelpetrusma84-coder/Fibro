# proef373 (1 dec 2026, Marcel): Geomon Arena (geomonarena-ui.js, geomonarena.js) - fase 5 van Geomon.
# Twee spelers in één browser (een nagemaakt spelkanaal), elk met een eigen account en eigen geomon:
#  A. allebei het keuzescherm: Vechten of Ruilen
#  B. ruilen: Marcel biedt zijn beer, Tijn zijn haan; akkoord van allebei -> de beer staat bij Tijn, de haan bij Marcel
#     (en nergens dubbel); beiden zien "Geruild!"
#  C. ↻ Opnieuw en vechten: elke ronde kiezen ze allebei een aanval; aan het eind wint er één (bij de ander verliest
#     hij), de winnaar krijgt munten maar geen ervaring (13 dec 2026: in de Arena kun je niet levelen), het echte
#     leven van de geomon blijft gelijk
#  D. tegen de computer: Ruilen kan niet, de computer kiest een geomon en vecht terug; het scorebord hoort de uitslag;
#     ook hier geen ervaring
#  E. geen geomon: uitleg dat je eerst de widget nodig hebt; geen paginafouten
# Op de oude versie (het sjabloon "Stokjes") mislukt alles.
# python3 -I proef373.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'aaaaaaaa-0000-4000-8000-000000000373'
B = 'bbbbbbbb-0000-4000-8000-000000000373'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
STAND_A = {'versie': 1, 'geomon': [{'id': 'kA', 'soort': 'kikker', 'level': 5, 'leven': 70}, {'id': 'bA', 'soort': 'beer', 'level': 6, 'leven': 90}],
           'actief': 'kA', 'munten': 10, 'tas': {'appel': 3}}
STAND_B = {'versie': 1, 'geomon': [{'id': 'hB', 'soort': 'haan', 'naam': 'Kukel', 'level': 5, 'leven': 100}], 'actief': 'hB', 'munten': 4, 'tas': {}}


def zet(q, sleutel, waarde): q.evaluate("([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))", [sleutel, waarde])
def lees(q, uid): return q.evaluate("k => JSON.parse(localStorage.getItem(k))", 'fibro_geomon_' + uid)


def wie(uid): return sessie(uid, naam='Marcel' if uid == A else 'Tijn')


KLAAR = "() => !!document.querySelector('.gar [data-knop=opnieuw]') && (document.querySelector('.gar .gmg-tekst')?.textContent || '').includes('wint!')"


def tot_einde(spelers, max_rondes=40):
    """laat beide spelers steeds een aanval kiezen tot het gevecht klaar is"""
    for _ in range(max_rondes):
        if all(q.evaluate(KLAAR) for q in spelers): return True
        for q in spelers:
            q.evaluate("() => { const b = document.querySelector('.gar .gmg-knop[data-aanval]:not(:disabled)'); if (b) b.click() }")
        spelers[0].wait_for_timeout(700)
    for q in spelers: wacht(q, KLAAR, 8000)
    return all(q.evaluate(KLAAR) for q in spelers)


with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: None)
    q1 = lege_spelpagina(ctx, 'Marcel'); q2 = lege_spelpagina(ctx, 'Tijn')
    zet(q1, 'fibro_geomon_' + A, STAND_A); zet(q1, 'fibro_geomon_' + B, STAND_B)
    zet(q1, TOKEN, wie(A))
    start_spel(q1, 'geomonarena-ui.js', {'kanaal': [1, 'arena373'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
    q1.wait_for_timeout(300)
    zet(q2, TOKEN, wie(B))    # de tweede speler leest zijn account bij het starten
    start_spel(q2, 'geomonarena-ui.js', {'kanaal': [2, 'arena373'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})

    # ── A ──
    ok = all(wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]') && !!document.querySelector('.gar [data-knop=ruil]')", 6000) for q in (q1, q2))
    check(ok, 'A: allebei het keuzescherm: Vechten of Ruilen')

    # ── B ── ruilen
    q2.click('.gar [data-knop=ruil]')
    check(all(wacht(q, "() => !!document.querySelector('.gar-ruil')", 6000) for q in (q1, q2)), 'B: Tijn kiest Ruilen: allebei het ruilscherm')
    q1.click('.gar-mon[data-mon=bA]')
    q2.click('.gar-mon[data-mon=hB]')
    check(wacht(q1, "() => document.querySelector('.gar-ruilkaart[data-wie=ander]')?.textContent.includes('Kukel')", 6000)
          and wacht(q2, "() => document.querySelector('.gar-ruilkaart[data-wie=ander]')?.textContent.includes('Beer')", 6000),
          'B: ieder ziet wat de ander aanbiedt (Kukel de haan, de beer)')
    q1.click('.gar [data-knop=akkoord]')
    check(wacht(q2, "() => (document.querySelector('.gar-status')?.textContent || '').includes('is akkoord')", 6000), 'B: Tijn ziet dat Marcel akkoord is')
    q2.click('.gar [data-knop=akkoord]')
    check(all(wacht(q, "() => (document.querySelector('.gar-status')?.textContent || '').includes('Geruild!')", 9000) for q in (q1, q2)), 'B: allebei "Geruild!"')
    sa, sb = lees(q1, A), lees(q1, B)
    soorten_a = sorted(g['soort'] for g in sa['geomon']); soorten_b = sorted(g['soort'] for g in sb['geomon'])
    check(soorten_a == ['haan', 'kikker'] and soorten_b == ['beer'], 'B: Marcel heeft nu kikker + haan, Tijn de beer (%s / %s)' % (soorten_a, soorten_b))
    haan = next(g for g in sa['geomon'] if g['soort'] == 'haan'); beer = sb['geomon'][0]
    check(haan['naam'] == 'Kukel' and haan['level'] == 5 and beer['level'] == 6 and beer['leven'] == 90, 'B: met hun naam, level en leven')
    check(len(sa['ruilen']) == 1 and sa['ruilen'] == sb['ruilen'], 'B: allebei dezelfde ruil onthouden (nooit dubbel)')
    q1.wait_for_timeout(3500)   # speler 1 stuurt de stand nog eens: er mag niets dubbel gebeuren
    check(len(lees(q1, B)['geomon']) == 1 and len(lees(q1, A)['geomon']) == 2, 'B: na een herhaald bericht nog steeds niets dubbel')

    # ── C ── opnieuw, en vechten
    q1.click('.gar [data-knop=opnieuw]')
    check(all(wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 6000) for q in (q1, q2)), 'C: ↻ Opnieuw: weer het keuzescherm')
    q1.click('.gar [data-knop=vecht]')
    wacht(q1, "() => !!document.querySelector('.gar [data-knop=een]')", 5000); q1.click('.gar [data-knop=een]')   # 10 dec 2026: 1 tegen 1
    wacht(q1, "() => !!document.querySelector('.gar-mon')", 5000); wacht(q2, "() => !!document.querySelector('.gar-mon')", 5000)
    q1.click('.gar-mon[data-mon=kA]')
    q2.click('.gar-mon')
    check(all(wacht(q, "() => document.querySelectorAll('.gar .gmg-knop[data-aanval]').length === 3", 6000) for q in (q1, q2)), 'C: het gevecht begint bij allebei')
    namen2 = q2.evaluate("() => [...document.querySelectorAll('.gar .gmg-knop[data-aanval]')].map(b => b.textContent)")
    check(namen2 == ['Klauw', 'Berenknuffel', 'Brullen'], 'C: Tijn vecht met zijn (nieuwe) beer (%s)' % namen2)
    check(tot_einde([q1, q2]), 'C: het gevecht is klaar bij allebei')
    t1 = q1.evaluate("() => document.querySelector('.gar .gmg-tekst').textContent"); t2 = q2.evaluate("() => document.querySelector('.gar .gmg-tekst').textContent")
    winnaar_a = 'Jij wint' in t1
    check(('Jij wint' in t1) != ('Jij wint' in t2) and ('wint!' in t1 and 'wint!' in t2), 'C: één winnaar (%s / %s)' % (t1.split('\n')[0], t2.split('\n')[0]))
    sa, sb = lees(q1, A), lees(q1, B)
    check((sa['munten'] == 13 and sb['munten'] == 4) if winnaar_a else (sb['munten'] == 7 and sa['munten'] == 10), 'C: de winnaar krijgt 3 munten (%s / %s)' % (sa['munten'], sb['munten']))
    kikker = next(g for g in sa['geomon'] if g['id'] == 'kA')
    check(kikker.get('xp', 0) == 0 and kikker['level'] == 5 and round(kikker['leven']) == 70, 'C: geen ervaring, level 5, het echte leven blijft 70 (%s)' % {k: kikker.get(k) for k in ('xp', 'level', 'leven')})
    check(all('ervaring' not in t for t in (t1, t2)), 'C: geen "+ ervaring" in de uitslag (%s / %s)' % (t1.replace('\n', ' | '), t2.replace('\n', ' | ')))
    q1.close(); q2.close()

    # ── D ── tegen de computer
    q = lege_spelpagina(ctx, 'solo')
    zet(q, TOKEN, wie(A))
    q.evaluate("""async () => { await import('./taal.js').catch(() => {})
        window.__uitslag = []; window.fibroSoloUitslag = u => window.__uitslag.push(u)
        const { maakSoloKanaal } = await import('./solo.js'); const { bot } = await import('./geomonarena.js')
        const kanaal = maakSoloKanaal(bot, 'makkelijk')
        ;(await import('./geomonarena-ui.js')).start({ spelKanaal: kanaal, benIkSpeler1: true, vriendNaam: '' }) }""")
    check(wacht(q, "() => document.querySelector('.gar [data-knop=ruil]')?.disabled === true", 6000), 'D: tegen de computer kan Ruilen niet')
    q.click('.gar [data-knop=vecht]')
    wacht(q, "() => !!document.querySelector('.gar [data-knop=een]')", 4000); q.click('.gar [data-knop=een]')   # 10 dec 2026: 1 tegen 1
    wacht(q, "() => !!document.querySelector('.gar-mon')", 4000)
    q.click('.gar-mon[data-mon=kA]')
    check(wacht(q, "() => document.querySelectorAll('.gar .gmg-knop[data-aanval]').length === 3", 6000), 'D: de computer kiest een geomon en het gevecht begint')
    check(tot_einde([q]), 'D: de computer vecht terug tot het einde')
    check(q.evaluate("() => window.__uitslag.length") == 1, 'D: het scorebord hoort de uitslag (%s)' % q.evaluate("() => window.__uitslag"))
    kikker = next(g for g in lees(q, A)['geomon'] if g['id'] == 'kA')
    check(kikker.get('xp', 0) == 0 and kikker['level'] == 5, 'D: ook tegen de computer geen ervaring (%s)' % {k: kikker.get(k) for k in ('xp', 'level')})
    q.close()

    # ── E ── geen geomon
    q = lege_spelpagina(ctx, 'leeg')
    zet(q, TOKEN, sessie('cccccccc-0000-4000-8000-000000000373'))
    start_spel(q, 'geomonarena-ui.js', {'kanaal': [1, 'arena373-leeg'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
    check(wacht(q, "() => (document.querySelector('.gar-status')?.textContent || '').includes('widget Geomon')", 5000), 'E: geen geomon: uitleg over de widget')
    q.close()
    b.close()

klaar()
