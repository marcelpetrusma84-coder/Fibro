# proef491 (24 dec 2026, Marcel): Elematter (elematter-ui.js op de regels in elematter.js).
#  A. het spel start via spel.html (demo, zonder account): een startscherm met ▶ Start; kop met 13 levens, 500 scherven, golf 0/20
#  B. het veld staat onder het ☰-menu en past op 360 x 640 (staand: een kwartslag gedraaid); op een breed scherm liggend
#  B. ook als de pagina pas na het starten zijn echte maat krijgt (iPhone)
#  C. tik op een vrij vakje: het bouwmenu; Vuur bouwen kost 250; tik op het pad: geen menu; tik op een toren: upgraden
#     (te duur = uit) en verkopen (75% terug)
#  D. toetsen: pijltjes + Enter opent het menu bij het vakje, 2 bouwt water, Esc sluit
#  E. ▶ start golf 1 en vijanden komen; ❚❚ zet alles stil; ×1 → ×2; "volgende golf nu" geeft een bonus en golf 2
#  F. alle levens kwijt: "Verloren"; winnen: "Nieuw record", de punten één keer naar het scorebord, ↻ Opnieuw = nieuw spel
#  G. ❓ toont de spelregels met de maker van het origineel; Engels; de maker in de Store; geen paginafouten
# python3 -I proef491.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.elw-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def paneel(q):
    return q.evaluate("() => { const p = document.querySelector('.elw-paneel'); return p && getComputedStyle(p).display !== 'none' ? p.textContent : '' }")
def kop(q):
    return q.evaluate("() => document.querySelector('.elw-kop').textContent")
def tik_vak(q, k, r):
    c = q.locator('.elw-veld canvas').bounding_box()
    p = q.evaluate("([k, r]) => window.__elematter.plek(k, r)", [k, r])
    q.mouse.click(c['x'] + p['x'], c['y'] + p['y'])
S = "() => { const s = window.__elematter.spel(); return { scherven: s.scherven, torens: s.torens.map(t => t.soort + t.level + '@' + t.k + ',' + t.r), golf: s.golf, bezig: s.bezig, tik: s.tik, vijanden: s.vijanden.length } }"

UID = 'aaaaaaaa-0000-4000-8000-000000000491'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html
        ctx = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=elematter&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__elematter", 10000), 'A het spel is er')
        check('Elematter' in laag(q) and q.locator('.elw-laag .rij button').text_content().endswith('Start'), 'A startscherm met ▶ Start (%s)' % laag(q)[:60])
        check('13' in kop(q) and '500' in kop(q) and 'Golf 0/20' in kop(q), 'A de kop: %s' % kop(q))
        ctx.close()

        # ── B ── maat
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'klein')
        start_spel(q, 'elematter-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__elematter", 10000)
        r = q.locator('.elw-veld canvas').bounding_box()
        k = q.locator('.elw-kop').bounding_box()
        knoppen = q.locator('.elw-balk').bounding_box()
        check(k['y'] >= 56 and r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= knoppen['y'] + 0.5 and knoppen['y'] + knoppen['height'] <= 640.5, 'B alles past op 360 x 640 (%s, %s)' % (r, knoppen))
        check(q.evaluate("() => window.__elematter.staand()") and r['height'] > r['width'] and q.evaluate("() => window.__elematter.vak()") >= 18, 'B staand: het veld is gedraaid, vakjes van %s px' % q.evaluate("() => window.__elematter.vak()"))
        check(q.locator('.elw-balk button').first.bounding_box()['height'] >= 48, 'B grote knoppen')
        ctx.close()
        ctx = context(b, 1280, 800)
        q = lege_spelpagina(ctx, 'breed')
        start_spel(q, 'elematter-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__elematter", 10000)
        r = q.locator('.elw-veld canvas').bounding_box()
        check(not q.evaluate("() => window.__elematter.staand()") and r['width'] > r['height'] and r['y'] >= 56, 'B breed: liggend (%s)' % r)
        ctx.close()
        # iPhone (24 dec 2026): de pagina is bij het starten soms nog klein en wordt pas later groot
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'iphone')
        q.evaluate("() => { const i = document.getElementById('spelInhoud'); i.style.height = '160px'; i.style.position = 'relative' }")
        start_spel(q, 'elematter-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__elematter", 10000)
        q.evaluate("() => { document.getElementById('spelInhoud').style.height = '844px' }")
        check(wacht(q, "() => document.querySelector('.elw-veld canvas').getBoundingClientRect().height > 450", 3000), 'B iPhone: het veld groeit mee als de pagina later groot wordt (%s)' % q.locator('.elw-veld canvas').bounding_box())
        ctx.close()

        # ── C, D, E, F ──
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'spel')
        start_spel(q, 'elematter-ui.js', {'solo': 'record:100'})
        wacht(q, "() => !!window.__elematter", 10000)
        tik_vak(q, 2, 1)
        check(paneel(q) == '' and q.evaluate(S)['torens'] == [], 'C zolang het startscherm er staat: geen menu')
        q.locator('.elw-laag .rij button').click()
        tik_vak(q, 2, 1)
        check('Bouw een toren' in paneel(q) and 'Vuur' in paneel(q) and q.locator('.elw-keus button[data-element=w]').is_enabled(), 'C tik op een vrij vakje: het bouwmenu (%s)' % paneel(q)[:50])
        q.locator('.elw-keus button[data-element=f]').click()
        s = q.evaluate(S)
        check(s['torens'] == ['f0@2,1'] and s['scherven'] == 250 and paneel(q) == '', 'C Vuur gebouwd: 250 scherven over (%s)' % s)
        check(wacht(q, "() => document.querySelector('.elw-kop').textContent.includes('250')", 2000), 'C de kop telt mee')
        tik_vak(q, 2, 2)
        check(paneel(q) == '', 'C tik op het pad: geen menu')
        tik_vak(q, 2, 1)
        check('Vuur' in paneel(q) and 'Level 1' in paneel(q) and q.locator('.elw-upgrade').is_disabled() and 'Verkopen +188' in paneel(q), 'C tik op de toren: upgraden (te duur) en verkopen (%s)' % paneel(q))
        q.locator('.elw-verkoop').click()
        s = q.evaluate(S)
        check(s['torens'] == [] and s['scherven'] == 438 and paneel(q) == '', 'C verkocht: 75%% terug (%s)' % s['scherven'])
        tik_vak(q, 2, 1)
        q.locator('.elw-keus button[data-element=e]').click()
        q.evaluate("() => { window.__elematter.spel().scherven = 500 }")
        tik_vak(q, 2, 1)
        q.locator('.elw-upgrade').click()
        check(q.evaluate(S)['torens'] == ['e1@2,1'] and q.evaluate(S)['scherven'] == 250, 'C upgraden naar level 2 (%s)' % q.evaluate(S))
        q.locator('.elw-paneel h3 button').click()
        check(paneel(q) == '', 'C ✕ sluit het menu')
        # D: toetsen (de cursor begint op 3,3; staand is het veld gedraaid)
        q.evaluate("() => { window.__elematter.open(3, 0); document.querySelector('.elw-paneel h3 button').click() }")
        q.keyboard.press('ArrowRight' if not q.evaluate("() => window.__elematter.staand()") else 'ArrowDown')
        q.keyboard.press('Enter')
        check(q.evaluate("() => { const k = window.__elematter.keuze(); return k && k.bouwen && k.k === 4 && k.r === 0 }"), 'D pijltje + Enter: het bouwmenu bij vakje 4,0 (%s)' % q.evaluate("() => window.__elematter.keuze()"))
        q.keyboard.press('Escape')
        check(paneel(q) == '', 'D Esc sluit het menu')
        q.keyboard.press('Enter'); q.keyboard.press('2')
        check(q.evaluate(S)['torens'] == ['e1@2,1'], 'D 2 = water, maar te duur: niets gebouwd (%s)' % q.evaluate(S))
        q.evaluate("() => { window.__elematter.spel().scherven += 1000 }")
        q.keyboard.press('2')
        check('w0@4,0' in q.evaluate(S)['torens'], 'D 2 bouwt water (%s)' % q.evaluate(S)['torens'])
        # E: spelen
        check(q.evaluate("() => document.querySelector('.elw-speel').classList.contains('pols')"), 'E de ▶-knop knippert (er staan torens)')
        q.locator('.elw-speel').click()
        check(wacht(q, "() => window.__elematter.spel().vijanden.length > 0", 5000) and q.evaluate(S)['golf'] == 1, 'E ▶: golf 1, de vijanden komen')
        check(wacht(q, "() => document.querySelector('.elw-kop').textContent.includes('Golf 1/20')", 2000), 'E de kop: golf 1/20')
        q.locator('.elw-speel').click()
        t = q.evaluate(S)['tik']; q.wait_for_timeout(400)
        check(q.evaluate(S)['tik'] == t and not q.evaluate(S)['bezig'], 'E ❚❚: alles staat stil')
        q.locator('.elw-speel').click()
        q.locator('.elw-snel').click()
        check(q.locator('.elw-snel').text_content() == '×2', 'E ×1 → ×2')
        t = q.evaluate(S)['tik']; q.wait_for_timeout(500)
        check(q.evaluate(S)['tik'] - t > 35, 'E ×2 gaat sneller (%s tikken in 0,5 s)' % (q.evaluate(S)['tik'] - t))
        voor = q.evaluate(S)['scherven']
        check('Volgende golf nu +' in q.locator('.elw-vroeg').text_content(), 'E de knop toont de bonus (%s)' % q.locator('.elw-vroeg').text_content())
        q.locator('.elw-vroeg').click()
        s = q.evaluate(S)
        check(s['golf'] == 2 and s['scherven'] > voor + 40, 'E volgende golf nu: golf 2 en een bonus (%s → %s)' % (voor, s['scherven']))
        # F: winnen (de laatste golven overslaan), punten één keer naar het scorebord
        q.evaluate("() => { const s = window.__elematter.spel(); s.wachtend = []; s.actief = []; s.vijanden = []; s.kogels = []; s.levens = 9; s.scherven = 321 }")
        check(wacht(q, "() => window.__elematter.voorbij()", 3000), 'F alle golven op: gewonnen')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.elw-laag')).display !== 'none'", 4000) and 'Nieuw record: 3221' in laag(q) and '20 van de 20' in laag(q), 'F %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [3221], 'F de punten één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        tik_vak(q, 0, 0)
        q.locator('.elw-laag .rij button').click()
        s = q.evaluate(S)
        check(s['torens'] == [] and s['golf'] == 0 and s['scherven'] == 500 and laag(q) == '' and not q.evaluate("() => window.__elematter.voorbij()"), 'F ↻ Opnieuw: een nieuw spel (%s)' % s)
        # verloren
        q.evaluate("() => { const s = window.__elematter.spel(); s.levens = 1 }")
        q.locator('.elw-speel').click()
        q.evaluate("() => window.__elematter.vooruit(20000)")
        check(wacht(q, "() => window.__elematter.voorbij()", 3000) and wacht(q, "() => getComputedStyle(document.querySelector('.elw-laag')).display !== 'none'", 4000) and 'Verloren' in laag(q) and '0 van de 20' in laag(q), 'F alle levens kwijt: %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [3221], 'F 0 punten gaan niet naar het scorebord')
        q.locator('.elw-laag .rij button').click()
        q.click('.elw-hulp')
        check('Jack Rugile' in laag(q) and '13 levens' in laag(q) and 'Hartkristal' in laag(q), 'G ❓ toont de spelregels met de maker')
        q.keyboard.press('Escape')
        check(laag(q) == '', 'G Esc: terug naar het spel')
        ctx.close()

        # ── G ── Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=elematter&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__elematter", 10000)
        check('Heart Crystal' in laag(q) and 'Wave 0/20' in kop(q), 'G Engels: %s' % laag(q)[:60])
        q.locator('.elw-laag .rij button').click()
        tik_vak(q, 0, 0)
        check('Build a tower' in paneel(q) and 'Fire' in paneel(q), 'G Engels: het bouwmenu')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=elematter] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=elematter] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op Elematter van Jack Rugile (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/js13kGames/elematter', 'G Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
