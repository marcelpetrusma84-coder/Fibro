# proef466 (18 dec 2026, Marcel): het KALE platformspel in Stekky Studio (studio-platform-ui.js, platformpakket.js,
# platformbeeld.js, leveleditor.js met 🌳 Decor, sjabloon-platform-ui.js).
#  A. het onderdeel opent met 14 gestippelde vakjes (plekhouders); Speler staat klaar om in te vullen
#  B. een plaat met stickers inladen: de Studio knipt hem los; vakje aantikken + stukje = het plaatje, en het volgende
#     lege vakje staat klaar
#  C. decor toevoegen (een boom, 3 tegels hoog, met plaatje; gras vóór de speler, nog zonder plaatje)
#  D. een achtergrond en muziek toevoegen
#  E. 🧱 Bouwen: de groep 🌳 Decor op de paarse balk; decor neerzetten, gummen (alleen het decor) en ongedaan maken;
#     onder ⚙️ Level de achtergrond en muziek kiezen
#  F. ▶ Uitproberen: het echte spel met je plaatjes, decor, achtergrond en muziek
#  G. alles is na opnieuw laden nog bewaard
#  H. 📦 het platformpakket klopt, en het installeerscript zet het spel neer
#  I. op een telefoon: de builder met 🌳 Decor
# Op de oude versie mislukt A (het onderdeel bestaat niet).
# python3 -I proef466.py <map>
import sys, os, json, subprocess, tempfile, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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
ED = "document.getElementById('kpStudio').kpEditor"

def open_studio(ctx):
    q = nieuwe_pagina(ctx, 'studio')
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    q.evaluate("() => { const d = document.getElementById('platformBlok'); d.open = true; d.scrollIntoView() }")
    wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
    return q

def tik(q, tx, ty):
    r = q.evaluate("([x, y]) => { const v = document.querySelector('.kp-vol .lved-veld').getBoundingClientRect(), p = " + ED + ".plekVan(x, y); return [v.left + p.x, v.top + p.y] }", [tx, ty])
    q.mouse.click(r[0], r[1])

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(ctx)
        # ── A ──
        check(q.evaluate("() => document.querySelectorAll('#kpVakjes .kp-vak[data-vakje]').length") == 14, 'A 14 vakjes (Speler, Vijand, Muur, ... en de nieuwe stenen: platforms, ladder, trampoline, ster, hartje, checkpoint)')
        check(q.evaluate("() => Object.keys(" + C + ".plaatjes).length === 0 && document.querySelectorAll('.kp-vak.doel').length === 1 && document.querySelector('.kp-vak.doel').dataset.vakje === 'speler'"), 'A nog geen plaatjes; Speler staat klaar')
        check(q.evaluate("() => " + C + ".levels.length === 1"), 'A je begint met één level')
        # ── B ──
        q.fill('#kpNaamNl', 'Kikkersprong'); q.fill('#kpNaamEn', 'Frog Jump'); q.fill('#kpIcoon', '🐸')
        q.fill('#kpUitlegNl', 'Spring als kikker over de stenen.'); q.fill('#kpUitlegEn', 'Jump over the stones as a frog.')
        q.set_input_files('#kpPlaat', os.path.join(FIX, 'kaal-plaat.png'))
        check(wacht(q, "() => document.querySelectorAll('#kpStukken .kp-stuk').length === 9", 8000), 'B de plaat is losgeknipt: 9 stukjes (%s)' % q.evaluate("() => document.querySelectorAll('#kpStukken .kp-stuk').length"))
        q.click('#kpStukken .kp-stuk[data-stuk="0"]')
        check(wacht(q, "() => (" + C + ".plaatjes.speler || '').startsWith('data:image/') && document.querySelector('.kp-vak.doel').dataset.vakje === 'vijand'", 3000), 'B stukje 1 = de speler; nu staat Vijand klaar')
        q.click('#kpStukken .kp-stuk[data-stuk="1"]')
        q.click('.kp-vak[data-vakje="deur"]'); q.click('#kpStukken .kp-stuk[data-stuk="6"]')
        check(q.evaluate("() => Object.keys(" + C + ".plaatjes).sort().join()") == 'deur,speler,vijand', 'B vakje aantikken + stukje: de deur ook')
        check(q.evaluate("() => !!document.querySelector('.kp-vak[data-vakje=speler] .kp-weg')"), 'B met ✕ kun je een plaatje weer weghalen')
        # ── C ──
        q.click('#kpDecorNieuw')
        check(wacht(q, "() => " + C + ".decor.length === 1 && document.querySelector('.kp-vak.doel').dataset.decor === 'd1'", 2000), 'C + Decor: het nieuwe decor staat klaar')
        q.fill('.kp-vak[data-decor=d1] .kp-decornaam', 'Boom'); q.select_option('.kp-vak[data-decor=d1] .kp-decormaat', '3')
        q.click('#kpStukken .kp-stuk[data-stuk="8"]')
        q.click('#kpDecorNieuw')
        q.fill('.kp-vak[data-decor=d2] .kp-decornaam', 'Gras'); q.select_option('.kp-vak[data-decor=d2] .kp-decorplek', 'voor')
        check(q.evaluate("() => { const d = " + C + ".decor; return d[0].naam === 'Boom' && d[0].maat === 3 && d[0].plaatje.startsWith('data:image/') && d[1].naam === 'Gras' && d[1].voor === true && !d[1].plaatje }"), 'C een boom (3 hoog, met plaatje) en gras vóór de speler (nog plekhouder)')
        check(q.evaluate("() => document.getElementById('kpPrompt').value.includes('Boom: decor, 3 keer zo hoog')"), 'C de prompt voor Gemini noemt het decor')
        # ── D ──
        q.set_input_files('#kpAchtergrondBestand', os.path.join(FIX, 'kaal-achtergrond.png'))
        check(wacht(q, "() => document.querySelector('.kp-rij[data-achtergrond=a1] img')", 4000), 'D een achtergrond toegevoegd')
        q.set_input_files('#kpMuziekBestand', os.path.join(FIX, 'kaal-muziek.mp3'))
        wacht(q, "() => document.querySelector('.kp-rij[data-muziek=m1]')", 4000)
        q.fill('.kp-rij[data-muziek=m1] .kp-bron', 'zelf gemaakt'); q.select_option('.kp-rij[data-muziek=m1] .kp-licentie', 'zelf')
        check(q.evaluate("() => { const m = " + C + ".muziek[0]; return m.mp3.startsWith('data:audio/mpeg;base64,') && m.bron === 'zelf gemaakt' && m.licentie === 'zelf' }"), 'D muziek toegevoegd, met bron en licentie')
        # ── E ──
        q.click('#kpBouw')
        check(wacht(q, "() => document.querySelector('.kp-vol .lved') && " + ED, 4000), 'E 🧱 Bouwen: de builder over het hele scherm')
        q.click('.kp-vol .lved-decortab')
        check(q.evaluate("() => [...document.querySelectorAll('.kp-vol .lved-item.lved-decor')].filter(k => !k.hidden).length") == 2, 'E 🌳 Decor op de paarse balk: de boom en het gras')
        q.click('.kp-vol .lved-item[data-decor=d1]')
        kaart = q.evaluate("() => " + ED + ".kaart().join('/')")
        tik(q, 5, 9); tik(q, 9, 9)
        q.click('.kp-vol .lved-decortab'); q.click('.kp-vol .lved-item[data-decor=d2]'); tik(q, 12, 9)
        check(q.evaluate("() => JSON.stringify(" + ED + ".decor())") == json.dumps([{"d": "d1", "x": 5, "y": 9}, {"d": "d1", "x": 9, "y": 9}, {"d": "d2", "x": 12, "y": 9}], separators=(',', ':')), 'E decor neergezet: %s' % q.evaluate("() => JSON.stringify(" + ED + ".decor())"))
        check(q.evaluate("() => " + ED + ".kaart().join('/')") == kaart, 'E de stenen blijven zoals ze waren')
        q.click('.kp-vol .lved-tab[aria-label="Gum"]'); tik(q, 9, 9)
        check(q.evaluate("() => " + ED + ".decor().length") == 2 and q.evaluate("() => " + ED + ".kaart().join('/')") == kaart, 'E de gum haalt alleen het decor weg')
        q.click('.kp-vol button[aria-label="Ongedaan maken"]')
        check(q.evaluate("() => " + ED + ".decor().length") == 3, 'E ↶ ongedaan: het decor is terug')
        check(wacht(q, "() => " + C + ".levels[0].decor.length === 3", 2000), 'E het decor is bewaard bij het level')
        # (18 dec 2026) de nieuwe stenen op de paarse balk: neerzetten met de echte knoppen
        q.click('.kp-vol .lved-tab[data-groep="platforms"]')
        check(q.evaluate("() => ['m', 'M', 'w'].every(t => { const k = document.querySelector('.kp-vol .lved-item[data-teken=\"' + t + '\"]'); return k && !k.hidden }) && [...document.querySelectorAll('.kp-vol .lved-item')].filter(k => !k.hidden).length === 3"), 'E Platforms (een eigen plek): bewegende platforms en wegvallend platform')
        q.click('.kp-vol .lved-tab[data-groep="objecten"]')
        check(q.evaluate("() => ['H', 'T', 'p', 'h'].every(t => { const k = document.querySelector('.kp-vol .lved-item[data-teken=\"' + t + '\"]'); return k && !k.hidden })"), 'E Objecten: ladder, trampoline, superster en hartje')
        q.click('.kp-vol .lved-item[data-teken="H"]'); tik(q, 15, 9); tik(q, 15, 8)
        q.click('.kp-vol .lved-tab[data-groep="objecten"]')
        q.click('.kp-vol .lved-item[data-teken="T"]'); tik(q, 18, 9)
        q.click('.kp-vol .lved-tab[data-groep="objecten"]'); q.click('.kp-vol .lved-item[data-teken="p"]'); tik(q, 20, 8)
        q.click('.kp-vol .lved-tab[data-groep="doel"]')
        check(q.evaluate("() => { const k = document.querySelector('.kp-vol .lved-item[data-teken=\"C\"]'); return k && !k.hidden }"), 'E Start/Finish: het checkpoint')
        q.click('.kp-vol .lved-item[data-teken="C"]'); tik(q, 22, 9)
        q.click('.kp-vol .lved-tab[data-groep="platforms"]'); q.click('.kp-vol .lved-item[data-teken="m"]'); tik(q, 10, 6); tik(q, 11, 6)
        rij8, rij9, rij6 = q.evaluate("() => [" + ED + ".kaart()[8], " + ED + ".kaart()[9], " + ED + ".kaart()[6]]")
        check(rij9[15] == 'H' and rij8[15] == 'H' and rij9[18] == 'T' and rij8[20] == 'p' and rij9[22] == 'C' and rij6[10:12] == 'mm', 'E de nieuwe stenen staan in het level (%s / %s / %s)' % (rij6, rij8, rij9))
        check(wacht(q, "() => document.querySelector('.kp-vol .lved').dataset.status === 'goed'", 5000), 'E het level klopt nog (de deur is te halen)')
        kaart = q.evaluate("() => " + ED + ".kaart().join('/')")
        q.click('.kp-vol .lved-tab[aria-label="Level"]')
        q.select_option('#kpVolAchtergrond', 'a1'); q.select_option('#kpVolMuziek', 'm1')
        check(q.evaluate("() => { const l = " + C + ".levels[0]; return l.achtergrond === 'a1' && l.muziek === 'm1' }"), 'E ⚙️ Level: achtergrond en muziek gekozen')
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/kaal-builder.png')
        # ── F ──
        q.click('.kp-vol .lved-speel')
        check(wacht(q, "() => { const d = document.querySelector('.proefvenster .sjp'); return d && d.sjpInfo && d.sjpInfo() && d.sjpInfo().decor.length === 3 }", 8000), 'F ▶ Uitproberen: het echte spel, met jouw decor')
        check(q.evaluate("() => { const d = document.querySelector('.proefvenster .sjp'), i = d.sjpInfo(); return i.achtergrond.startsWith('data:image/') && d.sjpBeeld().heeft('speler') && d.sjpBeeld().heeft('deur') && !d.sjpBeeld().heeft('munt') }"), 'F met de achtergrond en je plaatjes (de munt blijft een plekhouder)')
        check(q.evaluate("() => { const w = document.querySelector('.proefvenster .sjp').sjpStand().w; return w.platforms.length === 1 && w.items.length === 1 && w.lv.checkpoints.length === 1 && w.lv.rijen[9][15] === 'H' && w.lv.rijen[9][18] === 'T' }"), 'F de nieuwe stenen doen mee in het spel')
        check(wacht(q, "() => (document.querySelector('.proefvenster .sjp').sjpMuziek() || '').startsWith('data:audio/mpeg')", 5000), 'F de muziek speelt')
        q.wait_for_timeout(600)
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/kaal-proef.png')
        q.click('.proefvenster-dicht')
        check(wacht(q, "() => !document.querySelector('.proefvenster') && document.querySelector('.kp-vol')", 3000), 'F ✕ = terug in de builder')
        q.click('.kp-vol .lved-klaar')
        check(wacht(q, "() => !document.querySelector('.kp-vol') && ['🖼️', '🎵', '🌳'].every(t => document.querySelector('.kp-level.gekozen').textContent.includes(t))", 3000), 'F ✓ Klaar: in de lijst 🖼️ 🎵 🌳')
        # ── G ──
        q.wait_for_timeout(700)
        q = open_studio(ctx)
        check(q.evaluate("() => { const c = " + C + "; return c.naam[0] === 'Kikkersprong' && Object.keys(c.plaatjes).length === 3 && c.decor.length === 2 && c.levels[0].decor.length === 3 && c.levels[0].muziek === 'm1' }"), 'G na opnieuw laden is alles er nog')
        check(q.input_value('#kpNaamNl') == 'Kikkersprong' and q.evaluate("() => !!document.querySelector('.kp-vak[data-vakje=deur] .kp-weg')"), 'G ook op het scherm')
        # ── H ──
        with q.expect_download() as dl: q.click('#kpMaak')
        pad = dl.value.path(); best = json.load(open(pad))
        check(dl.value.suggested_filename == 'kikkersprong.stekkyplatform.json', 'H het platformpakket (%s)' % dl.value.suggested_filename)
        check(q.evaluate("b => import('./platformpakket.js?v=1').then(P => P.valideerPakket(b))", best) == [], 'H het pakket klopt')
        check(best['levels'][0].get('achtergrond') == 'a1' and len(best['levels'][0]['decor']) == 3 and sorted(best['plaatjes']) == ['deur', 'speler', 'vijand'], 'H met plaatjes, decor, achtergrond en muziek')
        check('munt' in q.text_content('#kpMelding').lower(), 'H de melding noemt de vakjes die nog een plekhouder zijn')
        tmp = tempfile.mkdtemp(prefix='proef466_')
        try:
            for n in os.listdir(MAP):
                if n not in ('.git', 'node_modules', 'studio-spellen.js', 'spelicoon', 'spellen', 'assets'): os.symlink(os.path.join(MAP, n), os.path.join(tmp, n))
            shutil.copy(os.path.join(MAP, 'studio-spellen.js'), tmp)
            for m in ('spelicoon', 'spellen', 'assets'): os.mkdir(os.path.join(tmp, m))
            uit = subprocess.run(['node', os.path.join(MAP, 'tests/tools/studio-platform-installeer.mjs'), pad, '--map', tmp], capture_output=True, text=True)
            check(uit.returncode == 0 and 'kikkersprong' in uit.stdout and os.path.exists(os.path.join(tmp, 'assets/kikkersprong/muziek-m1.mp3')), 'H het installeerscript zet het spel neer (%s)' % (uit.stdout + uit.stderr).strip()[-200:])
        finally: shutil.rmtree(tmp, ignore_errors=True)
        ctx.close()
        # ── I ── telefoon
        ctx2 = context(b, 390, 844, has_touch=True); nep_supabase(ctx2, supa); inloggen(ctx2, sessie(UID))
        q2 = open_studio(ctx2)
        q2.click('#kpDecorNieuw'); q2.click('#kpBouw')
        wacht(q2, "() => document.querySelector('.kp-vol .lved')", 4000)
        q2.evaluate("() => document.querySelector('.kp-vol .lved-decortab').scrollIntoView()")
        q2.click('.kp-vol .lved-decortab')
        check(q2.evaluate("() => { const r = document.querySelector('.kp-vol').getBoundingClientRect(); return r.width === innerWidth && [...document.querySelectorAll('.kp-vol .lved-item.lved-decor')].some(k => !k.hidden) }"), 'I op de telefoon: schermvullend, met 🌳 Decor')
        if len(sys.argv) > 2: q2.screenshot(path=sys.argv[2] + '/kaal-telefoon.png')
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
