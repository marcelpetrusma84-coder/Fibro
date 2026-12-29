# proef498 (25 dec 2026, Marcel): HexGL 🏁, de 3D-race (hexgl-ui.js, hexgl.js en vendor/hexgl/).
#  A. via spel.html: het startscherm van Stekky (Sprint, Grand Prix, Instellingen, Spelregels); de baan laadt erachter
#  B. liggend op een telefoon: Sprint → aftellen en racen; gas (pijltje omhoog) maakt je schip snel, de klok loopt
#  C. duimen: rechts neerhouden = gas, links opzij schuiven = sturen (de zeshoek licht op)
#  D. pauze via het ☰-menu (fibro-spel-pauze): de klok van de race staat stil, en loopt daarna weer; Esc = eigen
#     pauze met Verder, Opnieuw en Menu
#  E. finish: tijd en punten (50 seconden voor 1 ronde = 10.000), één keer naar het scorebord, nieuw record; kapot:
#     geen punten; ↻ Nog een keer en de Grand Prix
#  F. instellingen: kwaliteit en klasse blijven bewaard, de baan wordt opnieuw klaargezet
#  G. spelregels met de makers; dicht = de race stopt; Engels; de makers in de Store
#  H. race tegen de computer (25 dec 2026): niveau en aantal kiezen, de computerschepen rijden zelf de baan rond, je
#     plaats linksboven, power-ups (blok oppakken, knop, raket, mijn, schild), de uitslag met plaatsen, winst per niveau
#     Bij de start staan de tegenstanders om je heen (ook naast je), met een naambordje (Marcel zag ze niet)
# Op de oude versie (zonder HexGL) mislukt alles.
# python3 -I proef498.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
KLOK = "() => { const g = window.__hexgl.hexGL().gameplay; return g ? g.timer.time.elapsed : -1 }"
SNELHEID = "() => window.__hexgl.hexGL().components.shipControls.speed"
PIJL = """([soort, x, id]) => document.querySelector('.hx-buhne').dispatchEvent(new PointerEvent(soort, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 200, bubbles: true }))"""
PIJL_W = """([soort, x, id]) => window.dispatchEvent(new PointerEvent(soort, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 200, bubbles: true }))"""

UID = 'aaaaaaaa-0000-4000-8000-000000000498'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html
        ctx = context(b, 844, 390, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__hexgl", 10000), 'A spel.html start HexGL')
        check(keuzes(q) == ['snel', 'computer', 'dag', 'meer', 'instellingen', 'regels'] and 'HexGP' in laag(q) and 'HexGL' not in laag(q), 'A het startscherm: %s' % keuzes(q))
        LOGO = "() => { const l = document.querySelector('.hx-laag'), h = l.querySelector('h2'), r = h.getBoundingClientRect(); return l.classList.contains('logo') && getComputedStyle(h).backgroundImage.includes('logo-hexgp') && r.width > 150 && r.height > 80 && r.top >= 0 }"
        check(wacht(q, LOGO, 10000), 'A het logo HexGP boven het startscherm')
        q.locator('.hx-laag button[data-keus=instellingen]').click()
        check(not q.evaluate("() => document.querySelector('.hx-laag').classList.contains('logo')") and 'Instellingen' in laag(q), 'A op de andere schermen een gewone kop')
        q.locator('.hx-laag button[data-keus=terug]').click()
        check(q.evaluate(LOGO), 'A terug: het logo is er weer')
        check(wacht(q, "() => window.__hexgl.klaar()", 60000), 'A de baan is geladen (achter het startscherm)')
        ctx.close()

        # ── B t/m F ── op een liggende telefoon
        ctx = context(b, 844, 390, has_touch=True)
        q = lege_spelpagina(ctx, 'race')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:100'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 60000), 'B geladen')
        # 29 dec 2026: ▶ Snel racen staat bovenaan en rijdt meteen, met je laatste voertuig en baan
        check('Komeet · 🌃 Neonstad · 1 ronde' in q.locator('.hx-laag button[data-keus=snel]').text_content(), 'B Snel racen noemt je voertuig en baan')
        q.locator('.hx-laag button[data-keus=snel]').click()
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race' and laag(q) == '', 'B Snel racen: de race begint meteen (geen laadscherm)')
        check(wacht(q, "() => window.__hexgl.hexGL().gameplay && window.__hexgl.hexGL().components.shipControls.active", 15000), 'B na het aftellen (3, 2, 1, Go!) mag je rijden')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(2500)
        v = q.evaluate(SNELHEID); q.keyboard.up('ArrowUp')
        check(v > 1 and q.evaluate(KLOK) > 2000, 'B gas: het schip gaat vooruit (snelheid %.2f), de klok loopt' % v)
        check(q.evaluate("() => document.querySelectorAll('.hx-main canvas, .hx-overlay canvas').length") == 2, 'B het 3D-beeld en de meters')
        # ── C ── duimen
        q.evaluate(PIJL, ['pointerdown', 700, 11])
        check(q.evaluate("() => bkcore.touch.gas") and q.evaluate("() => document.querySelector('.hx-gas').classList.contains('on')"), 'C rechts neerhouden = gas')
        q.evaluate(PIJL, ['pointerdown', 120, 12]); q.evaluate(PIJL_W, ['pointermove', 160, 12])
        st = q.evaluate("() => [bkcore.touch.steer, document.querySelector('.hx-stuur').classList.contains('on')]")
        check(st[0] > 0.5 and st[1], 'C links opzij = sturen (%s)' % st)
        q.evaluate(PIJL_W, ['pointerup', 160, 12]); q.evaluate(PIJL_W, ['pointerup', 700, 11])
        check(q.evaluate("() => !bkcore.touch.gas && bkcore.touch.steer === 0"), 'C loslaten')
        q.wait_for_timeout(400)
        check(q.evaluate("() => getComputedStyle(document.querySelector('.hx-gas')).opacity") == '1', 'C de zeshoeken staan in beeld als je met je vinger speelt')
        # ── D ── pauze
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))")
        t1 = q.evaluate(KLOK); q.wait_for_timeout(1200); t2 = q.evaluate(KLOK)
        check(q.evaluate("() => window.__hexgl.pauze().hexgl") and abs(t2 - t1) < 50, 'D ☰ pauze: de klok staat stil (%d → %d)' % (t1, t2))
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        q.wait_for_timeout(800)
        check(q.evaluate(KLOK) > t2 + 300 and not q.evaluate("() => window.__hexgl.pauze().hexgl"), 'D Verder: de klok loopt weer')
        q.keyboard.press('Escape')
        check('Pauze' in laag(q) and keuzes(q) == ['verder', 'opnieuw', 'menu'], 'D Esc: eigen pauze (%s)' % keuzes(q))
        q.locator('.hx-laag button[data-keus=verder]').click()
        check(laag(q) == '' and not q.evaluate("() => window.__hexgl.pauze().hexgl"), 'D Verder')
        # ── E ── finish
        q.evaluate("() => window.__hexgl.einde(50000, true, 1)")
        check(('Gefinisht' in laag(q) or 'Nieuw record' in laag(q)) and 'Tijd 0:50,00' in laag(q) and '10.000 punten' in laag(q), 'E finish: %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [10000], 'E de punten één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        check(keuzes(q) == ['nogeens', 'wissel', 'menu'], 'E knoppen: %s' % keuzes(q))
        q.locator('.hx-laag button[data-keus=nogeens]').click()
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race' and laag(q) == '', 'E ↻ Nog een keer')
        q.evaluate("() => window.__hexgl.einde(0, false, 1)")
        check('Schip kapot' in laag(q) and q.evaluate("() => window.__scores.length") == 1, 'E kapot: geen punten (%s)' % laag(q))
        q.locator('.hx-laag button[data-keus=wissel]').click()
        check(q.evaluate("() => [window.__hexgl.toestand(), window.__hexgl.rondes(), window.__hexgl.hexGL().gameplay.maxLaps]") == ['race', 3, 3], 'E de Grand Prix: 3 rondes')
        q.evaluate("() => window.__hexgl.einde(120000, true, 3)")
        check('12.500 punten' in laag(q), 'E Grand Prix in 2 minuten = 12.500 punten (%s)' % laag(q))
        q.locator('.hx-laag button[data-keus=menu]').click()
        check(keuzes(q) == ['snel', 'computer', 'dag', 'meer', 'instellingen', 'regels'] and 'Record 100' in laag(q), 'E Menu: het startscherm met je record (%s)' % laag(q))
        # ── F ── instellingen
        q.locator('.hx-laag button[data-keus=instellingen]').click()
        oud = q.evaluate("() => window.__hexgl.instellingen()")
        q.locator('.hx-laag button[data-keus=klasse]').click(); q.locator('.hx-laag button[data-keus=kwaliteit]').click()
        nieuw = q.evaluate("() => window.__hexgl.instellingen()")
        check(nieuw['klasse'] == 1 - oud['klasse'] and nieuw['kwaliteit'] == (oud['kwaliteit'] + 1) % 4 and 'Snel' in q.locator('.hx-laag button[data-keus=klasse]').text_content(), 'F klasse en kwaliteit veranderd (%s → %s)' % (oud, nieuw))
        bewaard = q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen'))")
        check(bewaard['klasse'] == nieuw['klasse'] and bewaard['kwaliteit'] == nieuw['kwaliteit'], 'F bewaard (%s)' % bewaard)
        check(wacht(q, "() => !window.__hexgl.klaar()", 3000) and wacht(q, "() => window.__hexgl.klaar()", 60000), 'F de baan wordt opnieuw klaargezet in de nieuwe kwaliteit')
        check(q.evaluate("() => window.__hexgl.hexGL().quality") == nieuw['kwaliteit'], 'F met de nieuwe kwaliteit')
        q.locator('.hx-laag button[data-keus=terug]').click()
        # ── G ── spelregels, dicht
        q.locator('.hx-laag button[data-keus=regels]').click()
        check('Thibaut Despoulain' in laag(q) and 'Marat Arguinbaev' in laag(q) and 'Charnel' in laag(q) and 'Nobiax' in laag(q), 'G spelregels met de makers')
        q.locator('.hx-laag button[data-keus=terug]').click()
        hexgp_meer(q); q.locator('.hx-laag button[data-keus=sprint]').click(); hexgp_door(q)
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race', 'G nog een race')
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        check(wacht(q, "() => !window.__hexgl.hexGL().active", 8000), 'G spel dicht: de race stopt')
        ctx.close()

        # ── H ── race tegen de computer (klein venster: de test tekent langzaam; versnel = meer stappen per beeld)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'computer')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 60000), 'H geladen')
        q.locator('.hx-laag button[data-keus=computer]').click()
        check(keuzes(q) == ['makkelijk', 'normaal', 'moeilijk', 'terug'] and 'Gewonnen: 0× makkelijk' in laag(q), 'H niveau kiezen (%s)' % keuzes(q))
        q.locator('.hx-laag button[data-keus=moeilijk]').click()
        check(keuzes(q) == ['aantal-1', 'aantal-3', 'aantal-5', 'terug'], 'H tegen hoeveel schepen')
        q.locator('.hx-laag button[data-keus=aantal-3]').click(); hexgp_door(q)
        r = q.evaluate("() => { const r = window.__hexgl.race(); return r && [r.schepen.length, r.projectielen().blokken, window.__hexgl.rondes()] }")
        check(r and r[0] == 4 and r[1] > 10 and r[2] == 3, 'H 3 computerschepen, blokken op de baan, 3 rondes (%s)' % r)
        check(wacht(q, "() => document.querySelector('.hx-plaats').textContent.endsWith('/4')", 3000) and q.locator('.hx-plaats').is_visible(), 'H je plaats linksboven: %s' % q.locator('.hx-plaats').text_content())
        # 25 dec 2026 (Marcel zag geen tegenstanders): bij de start staan ze om je heen, met een naambordje erboven
        rooster = q.evaluate("() => { const r = window.__hexgl.race(), ik = window.__hexgl.hexGL().components.shipControls.dummy.position; return r.schepen.filter(s => !s.ik).map(s => [Math.round(s.ctrl.dummy.position.z - ik.z), Boolean(s.bord && s.bord.visible), s.bord && s.bord.parent === s.mesh]) }")
        check(any(z == 0 for z, _, _ in rooster) and all(b and p for _, b, p in rooster), 'H bij de start: een tegenstander naast je, allemaal met een naambordje (%s)' % rooster)
        # 25 dec 2026 (op Marcels iPhone waren de schepen onzichtbaar): hetzelfde soort materiaal als jouw schip, een eigen lak en een motorvlam
        mat = q.evaluate("() => window.__hexgl.race().schepen.filter(s => !s.ik).map(s => [s.mesh.material instanceof THREE.MeshBasicMaterial, s.mesh.material.map.image.tagName, s.mesh.children.length >= 2])")
        check(all(m == [True, 'CANVAS', True] for m in mat), 'H de tegenstanders: zichtbaar materiaal, eigen lak, motorvlam (%s)' % mat)
        q.evaluate("() => { const h = window.__hexgl.hexGL(); h.versnel = 3; h.maxLaps = 1; window.__hexgl.race().automaat(true) }")
        check(wacht(q, "() => window.__hexgl.hexGL().gameplay && window.__hexgl.hexGL().components.shipControls.active", 20000) and wacht(q, "() => window.__hexgl.hexGL().gameplay", 100), 'H aftellen klaar')
        q.evaluate("() => { window.__hexgl.hexGL().gameplay.maxLaps = 1 }")
        check(wacht(q, "() => window.__hexgl.race().schepen.filter(s => !s.ik).every(s => s.index > 60 && s.index < 700 && s.ronde === 0)", 60000), 'H de computerschepen rijden zelf de baan op')
        # 26 dec 2026: de computers houden een schild vast, dan pakken ze de blokken niet weg (anders reed je soms, door toeval,
        # een hele ronde achter een schip dat elk blok net vóór je pakte)
        check(wacht(q, "() => { for (const s of window.__hexgl.race().schepen) if (!s.ik) s.item = 'schild'; return document.querySelector('.hx-item').classList.contains('vol') }", 60000), 'H door een blok: een power-up op de knop (%s)' % q.locator('.hx-item').text_content())
        q.locator('.hx-item').click()
        check(not q.evaluate("() => document.querySelector('.hx-item').classList.contains('vol')") and q.evaluate("() => window.__hexgl.race().item()") is None, 'H knop: power-up gebruikt')
        q.evaluate("() => window.__hexgl.race().geefItem('mijn')"); q.keyboard.press('Space')
        check(q.evaluate("() => window.__hexgl.race().projectielen().mijnen") >= 1, 'H spatie: een mijn achter je op de baan')
        q.evaluate("() => window.__hexgl.race().geefItem('raket')"); q.keyboard.press('Space')
        check(q.evaluate("() => window.__hexgl.race().projectielen().afgevuurd") >= 1, 'H een raket vliegt weg')   # 25 dec: afgevuurd, want een raket die meteen raakt is al weg
        q.evaluate("() => window.__hexgl.race().geefItem('schild')"); q.keyboard.press('Space')
        schepen = q.evaluate("() => window.__hexgl.race().schepen.map(s => [s.id, s.ronde, s.index, s.kapot])")
        check(wacht(q, "() => window.__hexgl.toestand() === 'einde'", 180000), 'H na 1 ronde: de finish (%s)' % schepen)
        t = laag(q)
        check(('Gewonnen' in t or 'plaats' in t) and '1. ' in t and '4. ' in t and 'Jij' in t, 'H de uitslag met plaatsen: %s' % t.replace('\n', ' / '))
        check(q.evaluate("() => window.__scores") == [], 'H tegen de computer: geen punten op het scorebord (dat is de tijdrit)')
        w = q.evaluate("() => [window.__hexgl.winst().moeilijk, JSON.parse(localStorage.getItem('fibro_hexgl_winst') || 'null')]")
        check(('Gewonnen' in t) == (w[0] == 1) and (w[0] == 0 or w[1]['moeilijk'] == 1), 'H gewonnen telt mee per niveau (%s)' % w)
        check(keuzes(q) == ['nogeens', 'wissel', 'menu'], 'H knoppen na de race')
        q.locator('.hx-laag button[data-keus=menu]').click()
        check(q.evaluate("() => window.__hexgl.race() === null") and not q.locator('.hx-plaats').is_visible(), 'H Menu: de computerschepen zijn weg')
        ctx.close()

        ctx = context(b, 844, 390, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl", 10000)
        check('Quick race' in q.locator('.hx-laag button[data-keus=snel]').text_content() and '1 lap' in q.locator('.hx-laag button[data-keus=snel]').text_content(), 'G Engels: Quick race')
        hexgp_meer(q)
        check(keuzes(q) == ['sprint', 'grandprix', 'spook', 'modi', 'terug'], 'G Meer races: %s' % keuzes(q))
        check('Sprint · 1 lap' in q.locator('.hx-laag button[data-keus=sprint]').text_content() and 'Step 1 of 3: pick a mode' in laag(q), 'G Engels: %s' % laag(q)[:60])
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=hexgl] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=hexgl] .item-bron'); return e && [e.textContent, e.querySelector('a').href] }")
        check(bron and 'Gebaseerd op HexGL van Thibaut Despoulain en Marat Arguinbaev (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/marginsystems/HexGL', 'G Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
