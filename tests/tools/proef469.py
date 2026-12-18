# proef469 (18 dec 2026, Marcel): in de 🧱 Leveleditor van Stekky Studio kun je altijd ➕ Nieuw spel kiezen
# (studio-level-ui.js, studio-platform-ui.js: meer eigen spellen).
#  A. een oud kaal spel (van vóór vandaag, één spel onder 'concept') blijft er: het wordt het eerste eigen spel
#  B. de keuzelijst Spel: de spellen met levels, je eigen spellen en altijd ➕ Nieuw spel…
#  C. ➕ Nieuw spel: naam geven, Maken: meteen de bouwer over het hele scherm met de blauwdruk-plaatjes
#  D. ✓ Klaar: je nieuwe spel staat in de keuzelijst; nog een nieuw spel = een tweede (het eerste blijft)
#  E. een eigen spel kiezen in de Leveleditor: je bouwt verder aan dát spel
#  F. na opnieuw laden zijn ze er allemaal nog
# Op de oude versie mislukt B (geen ➕ Nieuw spel).
# python3 -I proef469.py <map> [map voor schermafdrukken]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
def supa(route, u, body):
    if '/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=True)
    if '/rest/v1/profiles' in u:
        p = {"id": UID, "username": "marcel", "is_moderator": True}
        return route.fulfill(status=200, json=p if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    return None
C = "document.getElementById('kpStudio').kpConcept()"
OPTIES = "() => [...document.querySelectorAll('#lvSpel option')].map(o => o.value)"
# een oud spel (zoals het tot vandaag bewaard werd): één concept onder de sleutel 'concept'
OUD = """async () => { const d = await new Promise(ok => { const r = indexedDB.open('fibro_studio_kaal', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result) });
  await new Promise(ok => { const t = d.transaction('c', 'readwrite'); t.objectStore('c').put({ naam: ['Oud spel', 'Old game'], icoon: '🐸', uitleg: ['', ''], plaatjes: {}, decor: [], achtergronden: [], muziek: [],
    levels: [{ naam: ['Level 1', 'Level 1'], kaart: ['########', '#S....D#', '########'], decor: [] }] }, 'concept'); t.oncomplete = ok }); d.close() }"""

def open_studio(ctx):
    q = nieuwe_pagina(ctx, 'studio')
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
    q.evaluate("() => { const d = document.getElementById('levelBlok'); d.open = true; d.scrollIntoView() }")
    wacht(q, "() => document.querySelector('#lvSpel option[value=nieuw]') && document.querySelectorAll('.lv-kies').length > 0", 10000)
    return q
def klaar_(q):
    q.evaluate("() => document.querySelector('.kp-vol .lved-klaar').click()")
    return wacht(q, "() => !document.querySelector('.kp-vol')", 3000)
def nieuw(q, naam):
    q.select_option('#lvSpel', 'nieuw')
    wacht(q, "() => document.getElementById('lvNieuwSpel').offsetHeight > 0", 2000)
    q.fill('#lvNieuwNaam', naam); q.click('#lvNieuwMaak')
    return wacht(q, "() => !!document.querySelector('.kp-vol .lved-veld canvas') && " + C + ".naam[0] === " + repr(naam), 6000)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        # ── A ── eerst een oud spel klaarzetten (vóór de Studio het opent)
        q0 = nieuwe_pagina(ctx, 'leeg'); q0.goto(BASIS + 'over.html'); q0.evaluate(OUD); q0.close()
        q = open_studio(ctx)
        check(wacht(q, "() => " + C + ".naam[0] === 'Oud spel' && " + C + ".levels[0].kaart[1] === '#S....D#'", 5000), 'A je oude kale spel is er nog')
        # ── B ──
        check(q.evaluate("() => document.getElementById('lvNieuwSpel').offsetHeight === 0"), 'B het naamvak is dicht tot je ➕ Nieuw spel kiest')
        opties = q.evaluate(OPTIES)
        check(opties[0] == 'sprongbot' and 'endlessrunner' in opties and 'eigen:k1' in opties and opties[-1] == 'nieuw', 'B de keuzelijst: spellen met levels, je eigen spel en als laatste ➕ Nieuw spel (%s)' % opties)
        # ── C ──
        check(nieuw(q, 'Kikkersprong'), 'C ➕ Nieuw spel "Kikkersprong": meteen de bouwer over het hele scherm')
        check(q.evaluate("() => { const r = document.querySelector('.kp-vol').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 }"), 'C schermvullend')
        q.wait_for_timeout(600)
        paars = q.evaluate("() => { const cv = document.querySelector('.kp-vol .lved-veld canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0, blauw = 0; for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - 0x6a) < 6 && Math.abs(d[i + 1] - 0x2b) < 6 && Math.abs(d[i + 2] - 0xab) < 6) n++; if (d[i + 2] > d[i] + 40 && d[i + 1] > d[i] + 20) blauw++ } return [n, blauw] }")
        check(paars[0] < 50 and paars[1] > 500, 'C met de blauwdruk-plaatjes (geen paarse blokken) %s' % paars)
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/nieuw-spel-bouwer.png')
        check(q.evaluate("() => " + C + ".levels.length === 1 && Object.keys(" + C + ".plaatjes).length === 0"), 'C een nieuw, leeg spel met één level')
        # ── D ──
        check(klaar_(q), 'D ✓ Klaar sluit de bouwer')
        check(q.evaluate("() => document.getElementById('lvNieuwSpel').offsetHeight === 0"), 'D het naamvak is weer dicht')
        check(wacht(q, "() => [...document.querySelectorAll('#lvSpel option')].some(o => o.value === 'eigen:k2' && o.textContent.includes('Kikkersprong'))", 3000), 'D Kikkersprong staat in de keuzelijst')
        check(q.evaluate("() => document.getElementById('kpSpelKies').selectedOptions[0].textContent") == 'Kikkersprong', 'D en bij Kaal platformspel werk je nu aan Kikkersprong')
        if len(sys.argv) > 2: q.locator('#lvStudio').screenshot(path=sys.argv[2] + '/nieuw-spel-keuze.png')
        check(nieuw(q, 'Tweede spel'), 'D nog een nieuw spel')
        klaar_(q)
        check(wacht(q, "() => { const o = [...document.querySelectorAll('#lvSpel option')].map(o => o.textContent); return o.some(t => t.includes('Oud spel')) && o.some(t => t.includes('Kikkersprong')) && o.some(t => t.includes('Tweede spel')) }", 3000), 'D alle drie de eigen spellen staan erin')
        # ── E ──
        q.select_option('#lvSpel', 'eigen:k1')
        check(wacht(q, "() => !!document.querySelector('.kp-vol') && " + C + ".naam[0] === 'Oud spel' && " + C + ".levels[0].kaart[1] === '#S....D#'", 5000), 'E een eigen spel kiezen: je bouwt verder aan dat spel')
        klaar_(q)
        check(q.evaluate("() => document.getElementById('lvSpel').value") == 'sprongbot', 'E de Leveleditor blijft bij de levels van Sprongbot')
        # ── F ──
        q.evaluate("() => document.getElementById('kpStudio').kpBewaard()"); q.wait_for_timeout(300)
        q2 = open_studio(ctx)
        check(wacht(q2, "() => " + C + ".naam[0] === 'Oud spel' && ['eigen:k1', 'eigen:k2', 'eigen:k3'].every(v => document.querySelector('#lvSpel option[value=\"' + v + '\"]'))", 5000), 'F na opnieuw laden zijn alle eigen spellen er nog')
        q2.evaluate("() => { document.getElementById('platformBlok').open = true }")
        q2.select_option('#kpSpelKies', 'k2')
        check(wacht(q2, "() => " + C + ".naam[0] === 'Kikkersprong' && !document.querySelector('.kp-vol')", 3000), 'F bij Kaal platformspel kies je ook welk spel (zonder de bouwer te openen)')
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
