# proef468 (18 dec 2026, Marcel): de BEWEGENDE speler in het kale platformspel van Stekky Studio (studio-platform-ui.js,
# platformpakket.js BEWEGING, platformbeeld.js tekenSpeler).
#  A. een vel met 16 plaatjes (4 rijen van 4, en een los tekstje) inladen: de Studio knipt het los in lopen, rennen,
#     springen en ladder, alle plaatjes even groot
#  B. ▶ Uitproberen: de speler loopt met jouw loopplaatjes (rood), niet met de blauwdruk-robot
#  C. na opnieuw laden is het vel er nog; 📦 het pakket heeft de bewegende speler
#  D. ✕ Weghalen: weer de robot
# Op de oude versie mislukt A (er is geen plek om een vel in te laden).
# python3 -I proef468.py <map> [map voor schermafdrukken]
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
FIX = os.path.join(MAP, 'tests', 'fixtures')
def supa(route, u, body):
    if '/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=True)
    if '/rest/v1/profiles' in u:
        p = {"id": UID, "username": "marcel", "is_moderator": True}
        return route.fulfill(status=200, json=p if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    return None
C = "document.getElementById('kpStudio').kpConcept()"
# de meest voorkomende (niet doorzichtige) kleur van een data-url: 'rood', 'groen', 'blauw' of 'oranje'
KLEUR = "async (url) => { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const n = { rood: 0, groen: 0, blauw: 0, oranje: 0 }; for (let p = 0; p < d.length; p += 4) { if (d[p + 3] < 200) continue; const [r, gg, b] = [d[p], d[p + 1], d[p + 2]]; if (r > 200 && gg < 80 && b < 80) n.rood++; else if (gg > 140 && r < 80 && b < 100) n.groen++; else if (b > 180 && r < 80) n.blauw++; else if (r > 220 && gg > 110 && gg < 170 && b < 60) n.oranje++ } return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0] }"
TEL = "(cv, [r, g, b], t = 14) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.abs(d[i] - r) < t && Math.abs(d[i + 1] - g) < t && Math.abs(d[i + 2] - b) < t) n++; return n }"

def open_studio(ctx):
    q = nieuwe_pagina(ctx, 'studio')
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    q.evaluate("() => { const d = document.getElementById('platformBlok'); d.open = true; d.scrollIntoView() }")
    wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
    return q

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(ctx)
        # ── A ──
        check(q.evaluate("() => !!document.getElementById('kpBewegingVel') && document.getElementById('kpBewegingPrompt').value.includes('16 losse plaatjes')"), 'A er is een plek voor het vel, met de prompt voor Gemini')
        q.set_input_files('#kpBewegingVel', os.path.join(FIX, 'kaal-beweging.png'))
        check(wacht(q, "() => { const b = " + C + ".beweging; return b && ['lopen', 'rennen', 'springen', 'klimmen'].every(r => b[r] && b[r].length === 4) }", 8000), 'A het vel is losgeknipt: 4 rijen van 4')
        kleuren = q.evaluate("async () => { const b = " + C + ".beweging, k = " + KLEUR + "; return [await k(b.lopen[0]), await k(b.rennen[3]), await k(b.springen[1]), await k(b.klimmen[2])] }")
        check(kleuren == ['rood', 'groen', 'blauw', 'oranje'], 'A elke rij op zijn plek, het tekstje doet niet mee (%s)' % kleuren)
        maten = q.evaluate("async () => { const b = " + C + ".beweging, m = new Set(); for (const u of Object.values(b).flat()) { const i = new Image(); i.src = u; await i.decode(); m.add(i.naturalWidth + 'x' + i.naturalHeight) } return [...m] }")
        check(len(maten) == 1, 'A alle 16 plaatjes even groot (%s)' % maten)
        check(q.evaluate("() => document.querySelectorAll('#kpBeweging .kp-bwrij img').length") == 16, 'A je ziet de 16 plaatjes in 4 rijen')
        if len(sys.argv) > 2: q.locator('#kpBeweging').screenshot(path=sys.argv[2] + '/beweging-studio.png')
        # ── B ──
        q.click('#kpBouw')
        wacht(q, "() => !!document.querySelector('.kp-vol .lved-speel')", 5000)
        q.click('.kp-vol .lved-speel')
        sjp = "document.querySelector('.proefvenster .sjp')"
        check(wacht(q, "() => { const d = " + sjp + "; return d && d.sjpBeeld && d.sjpBeeld() && d.sjpBeeld().beweegt() }", 8000), 'B ▶ Uitproberen: het spel heeft je bewegende speler')
        q.wait_for_timeout(700)
        q.keyboard.press('Space'); q.wait_for_timeout(300)
        q.keyboard.down('ArrowRight'); q.wait_for_timeout(450)
        rood = q.evaluate("() => (" + TEL + ")(" + sjp + ".querySelector('canvas'), [220, 40, 40], 20)")
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/beweging-lopen.png')
        q.keyboard.up('ArrowRight')
        check(rood > 200, 'B de speler loopt met jouw rode loopplaatjes (%s rode pixels)' % rood)
        q.click('.proefvenster-dicht'); wacht(q, "() => !document.querySelector('.proefvenster')", 3000)
        q.click('.kp-vol .lved-klaar') if q.locator('.kp-vol .lved-klaar').count() else None
        # ── C ──
        q.wait_for_timeout(600)
        q2 = open_studio(ctx)
        check(wacht(q2, "() => { const b = " + C + ".beweging; return b && b.klimmen.length === 4 }", 5000), 'C na opnieuw laden is het vel er nog')
        q2.fill('#kpNaamNl', 'Rennertje'); q2.fill('#kpNaamEn', 'Little Runner')
        q2.fill('#kpUitlegNl', 'Ren en spring naar de deur.'); q2.fill('#kpUitlegEn', 'Run and jump to the door.')
        with q2.expect_download() as dl: q2.click('#kpMaak')
        pk = json.load(open(dl.value.path()))
        check(sorted(pk.get('beweging', {}).keys()) == ['klimmen', 'lopen', 'rennen', 'springen'], 'C 📦 het pakket heeft de bewegende speler')
        # ── D ──
        q2.click('#kpBewegingWeg')
        check(wacht(q2, "() => " + C + ".beweging === null && !document.querySelector('#kpBeweging .kp-bwrij')", 3000), 'D ✕ Weghalen: weer de blauwdruk-robot')
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
