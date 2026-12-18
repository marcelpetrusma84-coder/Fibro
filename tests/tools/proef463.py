# proef463 (18 dec 2026, Marcel): 📹 Camera per level in de builders ("samen rustig lopen", spelcamera.js).
#  A. In Sprongbot (🛠️ in het spel): onder ⚙️ Level een vinkje 📹 Camera; aanvinken = bewaard bij je eigen level
#     (camera: true in localStorage), en het blijft na opnieuw openen aangevinkt
#  B. In Stekky Studio (🧱 Bouwen): bij Sprongbot het vinkje in de ⚙️ Level-la; aanvinken zet 📹 achter het level in de
#     lijst, en het levelbestand heeft camera: true bij dat level (en het bestand klopt)
#  C. Runner & Gunner heeft het vinkje ook in Studio (in het spel: proef457 G)
#  (18 dec 2026) 📹 staat ook op de paarse balk (groep Level) en loopt gelijk met het vinkje
#  D. het sjabloon (geen samen spelen) heeft geen vinkje
# Op de oude versie mislukt A (geen vinkje).
# python3 -I proef463.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── Sprongbot, in het spel
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'sprongbot')
        start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
        wacht(q, "() => !document.querySelector('.spb-bord').hidden", 8000)
        q.click('.spb-maak')
        wacht(q, "() => document.querySelector('.lvm .lved')", 4000)
        q.click('.lved-tab[aria-label="Level"]')
        check(wacht(q, "() => { const c = document.querySelector('.lvm-camera'); return c && c.offsetParent && !c.checked }", 3000), 'A Sprongbot: onder ⚙️ Level het vinkje 📹 Camera (uit)')
        q.click('.lvm-camera')
        check(wacht(q, "() => JSON.parse(localStorage.getItem('fibro_sprongbot_eigen') || '[]').some(l => l.camera === true)", 3000), 'A aangevinkt = bewaard bij je level (camera: true)')
        q.click('.lved-klaar')
        wacht(q, "() => !document.querySelector('.lvm')", 3000)
        q.click('.spb-maak'); wacht(q, "() => document.querySelector('.lvm .lved')", 4000)
        q.click('.lved-tab[aria-label="Level"]')
        check(wacht(q, "() => document.querySelector('.lvm-camera').checked", 3000), 'A na opnieuw openen staat het vinkje er nog')
        check(q.evaluate("() => document.querySelector('.lvm .lved-camera').classList.contains('aan')"), 'A en 📹 op de paarse balk staat aan')
        q.click('.lvm .lved-camera')
        check(wacht(q, "() => !document.querySelector('.lvm-camera').checked && !JSON.parse(localStorage.getItem('fibro_sprongbot_eigen')).some(l => l.camera)", 3000), 'A 📹 op de balk uit = vinkje uit en bewaard')
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/camera-vinkje-spel.png')
        # ── D ── het sjabloon: geen samen spelen, dus geen vinkje
        q2 = lege_spelpagina(ctx, 'sjabloon')
        start_spel(q2, 'sjabloon-platform-ui.js?v=1', {'solo': 'record:7'})
        wacht(q2, "() => [...document.querySelectorAll('button')].some(k => k.textContent.includes('🛠'))", 8000)
        q2.evaluate("() => [...document.querySelectorAll('button')].find(k => k.textContent.includes('🛠')).click()")
        wacht(q2, "() => document.querySelector('.lvm .lved')", 4000)
        check(q2.evaluate("() => !document.querySelector('.lvm-camera') && !document.querySelector('.lved-camera')"), 'D het sjabloon (geen samen spelen): geen vinkje en geen 📹 op de balk')
        ctx.close()

        # ── B ── Studio
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = nieuwe_pagina(ctx, 'studio')
        q.goto(BASIS + 'studio.html')
        wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
        q.evaluate("() => { const d = document.getElementById('levelBlok'); d.open = true; d.scrollIntoView() }")
        wacht(q, "() => document.querySelectorAll('.lv-kies').length === 4 && !document.getElementById('lvBouw').disabled", 10000)
        q.click('#lvBouw'); wacht(q, "() => document.querySelector('.lvs-vol .lved')", 6000)
        q.click('.lvs-vol .lved-tab[aria-label="Level"]')
        check(wacht(q, "() => { const c = document.getElementById('lvVolCamera'); return c && c.offsetParent && !c.checked }", 3000), 'B Studio, Sprongbot: in de ⚙️ Level-la het vinkje 📹 Camera')
        q.click('#lvVolCamera')
        check(q.evaluate("() => document.querySelector('.lv-kies.gekozen').textContent.endsWith('📹')"), 'B aangevinkt: 📹 achter het level in de lijst')
        # (18 dec 2026) 📹 op de paarse balk: loopt gelijk met het vinkje
        check(q.evaluate("() => { const k = document.querySelector('.lvs-vol .lved-camera'); return k && k.closest('.lved-nav') && k.classList.contains('aan') && k.getAttribute('aria-pressed') === 'true' }"), 'B 📹 op de paarse balk staat ook aan')
        q.click('.lvs-vol .lved-camera')
        check(q.evaluate("() => !document.querySelector('.lvs-vol .lved-camera').classList.contains('aan') && !document.querySelector('.lv-kies.gekozen').textContent.endsWith('📹')"), 'B 📹 op de balk uit = het level zonder camera')
        q.click('.lvs-vol .lved-camera')
        check(q.evaluate("() => document.querySelector('.lv-kies.gekozen').textContent.endsWith('📹')"), 'B 📹 op de balk weer aan')
        check(q.evaluate("() => document.getElementById('lvVolCamera').checked"), 'B het vinkje loopt gelijk met de balk')
        q.click('#lvVolVolgende'); q.wait_for_timeout(200)
        check(q.evaluate("() => !document.querySelector('.lvs-vol .lved-camera').classList.contains('aan')"), 'B ander level: 📹 op de balk uit')
        check(q.evaluate("() => !document.getElementById('lvVolCamera').checked"), 'B het volgende level heeft het vinkje nog niet')
        q.click('.lvs-vol .lved-klaar'); wacht(q, "() => !document.querySelector('.lvs-vol')", 3000)
        with q.expect_download() as dl: q.click('#lvMaak')
        best = json.load(open(dl.value.path()))
        check(best['levels'][0].get('camera') is True and 'camera' not in best['levels'][1], 'B het levelbestand: camera: true bij level 1, niet bij level 2')
        check(q.evaluate("b => import('./levelbewerk.js?v=1').then(L => L.valideerLevelbestand(b).length === 0)", best), 'B het bestand klopt')
        # ── C ── Runner & Gunner
        q.select_option('#lvSpel', 'endlessrunner')
        wacht(q, "() => !document.getElementById('lvBouw').disabled && !document.getElementById('lvThema').parentElement.hidden", 10000)
        q.click('#lvBouw'); wacht(q, "() => document.querySelectorAll('.lvs-vol .lved-item').length === 11", 6000)
        q.click('.lvs-vol .lved-tab[aria-label="Level"]')
        check(wacht(q, "() => document.getElementById('lvVolCamera') && document.getElementById('lvVolCamera').offsetParent", 3000), 'C Runner & Gunner (Studio): het vinkje er ook')
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/camera-vinkje-studio.png')
        ctx.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
