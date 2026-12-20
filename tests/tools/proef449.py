# proef449 (16 dec 2026, Marcel): Stekky Studio, 🧱 Leveleditor voor platformspellen (studio-level-ui.js, leveleditor.js,
# levelproef.js, levelbewerk.js).
#  A. de Studio heeft "🧱 Leveleditor"; open = Sprongbot met zijn 4 levels, en de editor met Sprongbots plaatjes
#  B. het eerste level klopt: ✅ de deur is te halen
#  C. ➕ Nieuw level: een vijfde level, met een naam in het Nederlands en Engels
#  D. tekenen met de muis (linkerknop) en ↶; de stand blijft bewaard op deze computer (na opnieuw laden staat het er nog)
#  E. ▶ Uitproberen: het échte Sprongbot met jouw level (pijltje rechts = lopen, bij de deur Gehaald!), ✕ Terug = weer de editor
#  F. 🧱 Levelbestand maken: een goed bestand (valideerLevelbestand) met 5 levels, dat het installatiescript slikt
#  G. op een telefoon (390 breed): tekenen met je vinger werkt ook; geen paginafouten
#  H. (17 dec 2026) ook Runner & Gunner: zijn levels, zijn stenen (11), een gebied per level, geen ↕ (vaste hoogte),
#     en het levelbestand heeft het gebied erbij
#  I. (18 dec 2026) ▶ Uitproberen bij Runner & Gunner = het échte spel: zijn tegels, vijanden, bewegingen en achtergrond
#     (de level-stand van het spel zelf); ✕ Terug = weer de editor
# Op de oude versie mislukt A (geen Leveleditor).
# python3 -I proef449.py <map>
import sys, os, json, subprocess, tempfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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
ED = "document.getElementById('lvStudio').lvEditor"
def open_studio(ctx):
    q = nieuwe_pagina(ctx, 'studio')
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    q.evaluate("() => { const d = document.getElementById('levelBlok'); d.open = true; d.scrollIntoView() }")
    return q

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 1280, 900); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(ctx)
        def bouw(pg):   # 17 dec 2026: de builder over het hele scherm
            pg.click('#lvBouw')
            return wacht(pg, "() => document.querySelector('.lvs-vol .lved') && " + ED, 6000)
        def klaar_(pg):
            pg.click('.lvs-vol .lved-klaar'); return wacht(pg, "() => !document.querySelector('.lvs-vol')", 3000)
        # ── A ──
        check(wacht(q, "() => document.querySelector('#lvSpel option[value=sprongbot]') && document.querySelectorAll('.lv-kies').length === 4 && document.getElementById('lvVoorbeeld').width > 0", 10000), 'A Sprongbot met 4 levels en een voorbeeld van het level')
        check(q.text_content('.lv-kies') .find('Fabriekshal') >= 0 and q.input_value('#lvNaamEn') == 'Factory hall', 'A de namen van level 1')
        check(bouw(q), 'A 🧱 Bouwen opent de builder')
        check(q.evaluate("() => { const r = document.querySelector('.lvs-vol').getBoundingClientRect(), n = document.querySelector('.lvs-vol .lved-nav').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && n.top < 40 }"), 'A schermvullend, met de paarse balk bovenaan')
        check(wacht(q, "() => performance.getEntriesByType('resource').some(e => e.name.includes('assets/sprongbot/tegels.webp'))", 5000), 'A met Sprongbots plaatjes')
        # ── B ──
        check(wacht(q, "() => document.querySelector('.lvs-vol .lved').dataset.status === 'goed' && document.querySelector('.lvs-vol .lved-status').textContent.includes('✅')", 8000), 'B level 1 klopt')
        check(klaar_(q), 'B ✓ Klaar = terug naar de Studio')
        # ── C ──
        q.click('#lvNieuw')
        check(wacht(q, "() => document.querySelectorAll('.lv-kies').length === 5 && document.querySelectorAll('.lv-kies')[1].getAttribute('aria-pressed') === 'true'", 3000), 'C ➕ een nieuw level na het gekozen level')
        q.fill('#lvNaamNl', 'Proefhal'); q.fill('#lvNaamEn', 'Test hall')
        check(q.text_content('.lv-kies.gekozen').strip() == '2. Proefhal', 'C de naam staat in de lijst')
        # ── D ──
        bouw(q)
        q.click('.lvs-vol .lved-tab[data-groep="blokken"]'); q.click('.lvs-vol .lved-item[data-teken="#"]')
        muren = q.evaluate("() => " + ED + ".kaart().join('').split('#').length")
        r = q.evaluate("() => { const r = document.querySelector('.lvs-vol .lved-veld').getBoundingClientRect(), ed = " + ED + "; return [r.left, r.top, ed.plekVan(5, 5), ed.plekVan(20, 5)] }")
        q.mouse.move(r[0] + r[2]['x'], r[1] + r[2]['y']); q.mouse.down(); q.mouse.move(r[0] + r[3]['x'], r[1] + r[3]['y'], steps=25); q.mouse.up()
        nu = q.evaluate("() => " + ED + ".kaart().join('').split('#').length")
        check(nu == muren + 16, 'D slepen met de muis = 16 muren (%d -> %d)' % (muren, nu))
        q.click('.lvs-vol .lved-acties button[aria-label="Ongedaan maken"]'); q.click('.lvs-vol .lved-acties button[aria-label="Opnieuw"]')
        check(q.evaluate("() => " + ED + ".kaart().join('').split('#').length") == nu, 'D ↶ en ↷')
        q.click('.lvs-vol .lved-tab[aria-label="Level"]')
        check(q.input_value('#lvVolNl') == 'Proefhal' and 'Level 2 van 5' in q.text_content('#lvVolWelk'), 'D ⚙️ Level: welk level en de naam')
        q.click('#lvVolVorige')
        check(wacht(q, "() => " + ED + ".kaart()[0].length === 46 && document.getElementById('lvVolWelk').textContent.includes('Level 1 van 5')", 3000), 'D ‹ naar het vorige level, in de builder')
        q.click('#lvVolVolgende'); q.wait_for_timeout(300)
        q = open_studio(ctx)
        check(wacht(q, "() => document.querySelectorAll('.lv-kies').length === 5 && document.querySelector('.lv-kies.gekozen').textContent === '2. Proefhal'", 10000) and bouw(q) and q.evaluate("() => " + ED + ".kaart().join('').split('#').length") == nu,
              'D na opnieuw laden staat je werk er nog')
        # ── E ── (17 dec 2026) het échte Sprongbot, meteen in jouw level
        q.click('.lvs-vol .lved-speel')
        ST = "document.querySelector('.proefvenster .spb').spbStand()"
        check(wacht(q, "() => document.querySelector('.proefvenster .spb') && " + ST + ".eigen && " + ST + ".fase === 'speel' && document.querySelector('.proefvenster .spb-bord').hidden", 6000), 'E ▶ Uitproberen = het echte Sprongbot, meteen in het level')
        check(q.evaluate("() => " + ST + ".eigen.lv.b") == q.evaluate("() => " + ED + ".kaart()[0].length"), 'E precies het level uit de editor')
        q.wait_for_timeout(400)
        x0 = q.evaluate("() => " + ST + ".w.speler.x")
        q.keyboard.down('ArrowRight'); q.wait_for_timeout(500); q.keyboard.up('ArrowRight')
        check(q.evaluate("() => " + ST + ".w.speler.x") > x0 + 1, 'E je speelt: pijltje rechts = lopen')
        q.evaluate("() => { const w = " + ST + ".w; Object.assign(w.speler, { x: w.lv.deur.x, y: w.lv.deur.y }) }")
        check(wacht(q, "() => !document.querySelector('.proefvenster .spb-bord').hidden && document.querySelector('.proefvenster .spb-bord h2').textContent.includes('Gehaald') && document.querySelector('.proefvenster .spb-maak').hidden", 4000), 'E bij de deur: Gehaald! (en geen bouwknop in de proef)')
        q.click('.proefvenster-dicht')
        check(wacht(q, "() => !document.querySelector('.proefvenster') && !document.querySelector('.spb') && document.querySelector('.lvs-vol')", 3000), 'E ✕ Terug = weer de builder')
        klaar_(q)
        # ── F ──
        with q.expect_download() as dl: q.click('#lvMaak')
        pad = dl.value.path()
        best = json.load(open(pad))
        check(dl.value.suggested_filename == 'sprongbot.stekkylevels.json' and len(best['levels']) == 5 and best['levels'][1]['naam'] == ['Proefhal', 'Test hall'], 'F het levelbestand (%s, %d levels)' % (dl.value.suggested_filename, len(best['levels'])))
        check(q.evaluate("b => import('./levelbewerk.js?v=1').then(L => L.valideerLevelbestand(b).length === 0)", best), 'F het bestand klopt')
        tmp = tempfile.mkdtemp(prefix='proef449_')
        for n in os.listdir(MAP):
            if n not in ('.git', 'node_modules', 'sprongbot-levels.js'): os.symlink(os.path.join(MAP, n), os.path.join(tmp, n))
        open(os.path.join(tmp, 'sprongbot-levels.js'), 'w').write(open(os.path.join(MAP, 'sprongbot-levels.js')).read())
        uit = subprocess.run(['node', os.path.join(MAP, 'tests/tools/studio-level-installeer.mjs'), pad, '--map', tmp], capture_output=True, text=True)
        check(uit.returncode == 0 and '5 level(s)' in uit.stdout, 'F het installatiescript slikt het (%s)' % (uit.stdout + uit.stderr).strip()[:160])
        # ── G ── telefoon
        ctx2 = context(b, 390, 844, has_touch=True); nep_supabase(ctx2, supa); inloggen(ctx2, sessie(UID))
        q2 = open_studio(ctx2)
        wacht(q2, "() => document.querySelectorAll('.lv-kies').length === 4", 10000)
        bouw(q2)
        wacht(q2, "() => document.querySelector('.lvs-vol .lved').dataset.status === 'goed'", 10000)
        voor = q2.evaluate("() => " + ED + ".kaart().join('')")
        q2.evaluate("""() => { const v = document.querySelector('.lvs-vol .lved-veld'), r = v.getBoundingClientRect(), ed = """ + ED + """, a = ed.plekVan(3, 4), z = ed.plekVan(7, 4)
            const s = (t, x, y) => v.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: 1 }))
            s('pointerdown', a.x, a.y); for (let i = 1; i <= 8; i++) s('pointermove', a.x + (z.x - a.x) * i / 8, a.y); s('pointerup', z.x, z.y) }""")
        check(q2.evaluate("() => " + ED + ".kaart().join('')") != voor, 'G tekenen met je vinger op een telefoon')
        if len(sys.argv) > 2: q2.screenshot(path=sys.argv[2] + '/studio-builder-tel.png')
        # ── H ── Runner & Gunner
        q.select_option('#lvSpel', 'endlessrunner')
        check(wacht(q, "() => document.querySelectorAll('.lv-kies').length >= 2 && !document.getElementById('lvThema').parentElement.hidden", 10000) and bouw(q) and wacht(q, "() => document.querySelectorAll('.lvs-vol .lved-item').length === 19", 5000), 'H Runner & Gunner: zijn levels en zijn 19 stenen (18 dec 2026: met de nieuwe stenen)')
        check(q.evaluate("() => !document.getElementById('lvThema').parentElement.hidden && document.getElementById('lvThema').options.length === 8 && document.getElementById('lvThema').value === 'stad'"), 'H een gebied per level (8 gebieden)')
        check(q.evaluate("() => document.querySelectorAll('.lvs-vol .lved-maat')[1].style.display === 'none'"), 'H geen ↕: vaste hoogte')
        check(wacht(q, "() => document.querySelector('.lvs-vol .lved').dataset.status === 'goed'", 8000), 'H het eerste level klopt')
        q.click('.lvs-vol .lved-tab[aria-label="Level"]')
        check(q.evaluate("() => document.getElementById('lvVolThema').options.length") == 8, 'H ⚙️ Level: het gebied kiezen in de builder')
        # ── I ── uitproberen met het echte spel
        q.click('.lvs-vol .lved-speel')
        check(wacht(q, "() => { const r = document.querySelector('.proefvenster .rg'); return r && r.classList.contains('levels') && document.querySelector('.proefvenster .rg .laag').hidden && /EERSTE SPRINT/.test(document.querySelector('.proefvenster .rg .meters').textContent) }", 20000), 'I ▶ Uitproberen = het echte spel, meteen in het level')
        q.wait_for_timeout(1500)
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/studio-rg-proef.png')
        q.keyboard.press('Escape')
        check(wacht(q, "() => !document.querySelector('.proefvenster') && !document.querySelector('.rg')", 4000), 'I ✕ / Esc = weer de editor (het spel is opgeruimd)')
        q.click('.lvs-vol .lved-tab[aria-label="Level"]'); q.select_option('#lvVolThema', 'jungle')
        klaar_(q)
        with q.expect_download() as dl: q.click('#lvMaak')
        best = json.load(open(dl.value.path()))
        check(dl.value.suggested_filename == 'endlessrunner.stekkylevels.json' and best['levels'][0]['thema'] == 'jungle' and best['spel'] == 'endlessrunner', 'H het levelbestand met het gebied (%s)' % best['levels'][0].get('thema'))
        q.select_option('#lvSpel', 'sprongbot')
        check(wacht(q, "() => document.querySelectorAll('.lv-kies').length === 5 && document.getElementById('lvThema').parentElement.hidden", 8000) and bouw(q) and q.evaluate("() => document.querySelectorAll('.lvs-vol .lved-item').length") == 15, 'H terug naar Sprongbot: zijn eigen stenen (15, met de nieuwe), geen gebied')
        ctx.close(); ctx2.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
