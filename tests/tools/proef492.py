# proef492 (24 dec 2026, Marcel): Patience (patience-ui.js op de regels in patience.js).
#  A. het spel start via spel.html (demo): kies een niveau (makkelijk, normaal, moeilijk); normaal deelt 28 kaarten in
#     7 rijen en 24 op de stapel
#  B. past op 360 x 640 (onder het ☰-menu, 7 rijen naast elkaar, boven de knoppen) en op een breed scherm
#  C. tik op de stapel: 3 kaarten; tikken op een kaart doet niets (Marcel: geen "tik = naar de beste plek"); slepen:
#     een aas naar een eindstapel, de getrokken heer naar een lege rij
#  D. slepen: een rij open kaarten naar een andere rij; loslaten op een plek waar het niet mag: terug
#  E. ↶ maakt een zet ongedaan; 💡 licht een zet op
#  F. het potje blijft bewaard: opnieuw openen = "Verder spelen" met dezelfde kaarten
#  G. alles open: ✨ Afmaken legt alles weg, "Nieuw record", de punten één keer naar het scorebord
#  H. geen zetten meer: een melding
#  I. ❓ toont de spelregels met de maker; Engels; de maker in de Store; geen paginafouten
# python3 -I proef492.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.pa-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def kies(q, n):
    q.locator('.pa-laag .rij button').nth(n).click()
def tik_kaart(q, id):
    # op het zichtbare bovenste stukje van de kaart tikken
    r = q.evaluate("(id) => document.querySelector('.pa-kaart[data-id=\"' + id + '\"]').getBoundingClientRect().toJSON()", id)
    q.mouse.click(r['x'] + r['width'] / 2, r['y'] + 6)
    q.wait_for_timeout(300)
def sleep(q, id, naar_xy):
    r = q.evaluate("(id) => document.querySelector('.pa-kaart[data-id=\"' + id + '\"]').getBoundingClientRect().toJSON()", id)
    x, y = r['x'] + r['width'] / 2, r['y'] + 6
    q.mouse.move(x, y); q.mouse.down()
    for i in range(1, 9): q.mouse.move(x + (naar_xy[0] - x) * i / 8, y + (naar_xy[1] - y) * i / 8)
    q.mouse.up(); q.wait_for_timeout(350)
def plek(q, sleutel):
    return q.evaluate("(s) => { const d = [...document.querySelectorAll('.pa-plek.' + s.replace(/[0-9]/g, ''))][Number(s.replace(/[^0-9]/g, '') || 0)]; return d.getBoundingClientRect().toJSON() }", sleutel)
S = "() => { const s = window.__patience.spel(); return { stapel: s.stapel.length, open: s.open.slice(), eind: s.eind.map(e => e.slice()), rijen: s.rijen.map(r => r.map(k => (k.open ? '' : '#') + k.id)), punten: s.punten, zetten: s.zetten } }"
# een eigen spel: zo weet de test welke kaart waar ligt
OPZET = """() => { const P = window.__patience.P, s = P.nieuwSpel('normaal', () => 0.5)
  const o = id => ({ id, open: true }), d = id => ({ id, open: false })
  s.rijen = [[o('hA')], [d('k7'), o('s10')], [d('r3'), o('h9'), o('k8')], [o('rB')], [d('s5'), o('k4')], [], [o('h3')]]
  s.eind = [[], [], [], []]; s.stapel = ['s2', 'h5', 'hH', 'r7', 'k9']; s.open = []; s.zichtbaar = 0; s.punten = 0; s.zetten = 0
  window.__patience.zetSpel(s) }"""

UID = 'aaaaaaaa-0000-4000-8000-000000000492'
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
        q.goto(BASIS + 'spel.html?spel=patience&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__patience", 10000), 'A het spel is er')
        knoppen = q.locator('.pa-laag .rij button').all_text_contents()
        check('Kies een niveau' in laag(q) and len(knoppen) == 3 and 'Makkelijk' in knoppen[0] and '1 kaart' in knoppen[0] and 'Moeilijk' in knoppen[2], 'A kies een niveau (%s)' % knoppen)
        kies(q, 1)
        s = q.evaluate(S)
        check(laag(q) == '' and s['stapel'] == 24 and [len(r) for r in s['rijen']] == [1, 2, 3, 4, 5, 6, 7] and q.locator('.pa-kaart').count() == 52, 'A normaal: 28 kaarten in 7 rijen, 24 op de stapel')
        check(q.evaluate("() => window.__patience.spel().trek") == 3, 'A normaal: 3 kaarten trekken')
        ctx.close()

        # ── B ── maat
        for (w, h) in [(360, 640), (1280, 800)]:
            ctx = context(b, w, h, has_touch=(w < 500))
            q = lege_spelpagina(ctx, 'maat')
            start_spel(q, 'patience-ui.js', {'solo': 'record:0'})
            wacht(q, "() => !!window.__patience", 10000)
            kies(q, 1)
            kaarten = q.evaluate("() => [...document.querySelectorAll('.pa-kaart')].map(e => e.getBoundingClientRect().toJSON())")
            balk = q.locator('.pa-balk').bounding_box()
            ok = all(k['x'] >= 0 and k['x'] + k['width'] <= w + 0.5 and k['y'] >= 56 and k['y'] + k['height'] <= balk['y'] + 0.5 for k in kaarten)
            check(ok and balk['y'] + balk['height'] <= h + 0.5, 'B alle kaarten passen op %s x %s (breedte %s)' % (w, h, kaarten[0]['width']))
            check(q.locator('.pa-balk button').first.bounding_box()['height'] >= 48, 'B grote knoppen')
            ctx.close()

        # ── C t/m H ──
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'spel')
        start_spel(q, 'patience-ui.js', {'solo': 'record:500'})
        wacht(q, "() => !!window.__patience", 10000)
        kies(q, 1)
        q.evaluate(OPZET); q.wait_for_timeout(300)
        # C: trekken
        st = plek(q, 'stapel'); q.mouse.click(st['x'] + st['width'] / 2, st['y'] + st['height'] / 2); q.wait_for_timeout(300)
        s = q.evaluate(S)
        check(s['open'] == ['k9', 'r7', 'hH'] and s['stapel'] == 2, 'C tik op de stapel: 3 kaarten getrokken (%s)' % s['open'])
        # C: tikken op een kaart doet niets, slepen wel
        voor = q.evaluate(S)
        tik_kaart(q, 'hA'); tik_kaart(q, 'hH')
        check(q.evaluate(S) == voor, 'C tikken op een kaart doet niets (geen "naar de beste plek")')
        e0 = plek(q, 'eind0')
        sleep(q, 'hA', (e0['x'] + e0['width'] / 2, e0['y'] + e0['height'] / 2))
        check(q.evaluate(S)['eind'][0] == ['hA'], 'C de aas naar een eindstapel gesleept (%s)' % q.evaluate(S)['eind'])
        r0 = plek(q, 'rij0')
        sleep(q, 'hH', (r0['x'] + r0['width'] / 2, r0['y'] + r0['height'] / 2))
        check(q.evaluate(S)['rijen'][0] == ['hH'], 'C de getrokken heer naar de lege rij gesleept (%s)' % q.evaluate(S)['rijen'][0])
        s = q.evaluate(S)
        check(s['punten'] == 15, 'C de punten: +10 eindstapel, +5 van de stapel naar een rij (%s)' % s['punten'])
        # D: slepen (de rode 9 met de zwarte 8 eronder naar de zwarte 10)
        doel = q.evaluate("() => document.querySelector('.pa-kaart[data-id=s10]').getBoundingClientRect().toJSON()")
        sleep(q, 'h9', (doel['x'] + doel['width'] / 2, doel['y'] + doel['height'] * 0.6))
        s = q.evaluate(S)
        check(s['rijen'][1] == ['#k7', 's10', 'h9', 'k8'] and s['rijen'][2] == ['r3'], 'D slepen: rode 9 + zwarte 8 op de zwarte 10, de 3 eronder gaat om (%s)' % s['rijen'][:3])
        check(q.evaluate("() => !document.querySelector('.pa-kaart[data-id=r3]').classList.contains('dicht')"), 'D de omgedraaide kaart is open getekend')
        voor = q.evaluate(S)
        ver = plek(q, 'eind3')
        sleep(q, 'rB', (ver['x'] + ver['width'] / 2, ver['y'] + ver['height'] / 2))
        check(q.evaluate(S) == voor, 'D loslaten waar het niet mag: de kaart gaat terug')
        r = q.evaluate("() => { const e = document.querySelector('.pa-kaart[data-id=rB]'); return [e.style.transform, e.classList.contains('sleep')] }")
        check(not r[1], 'D na het slepen ligt de kaart weer gewoon (%s)' % r)
        # E: ongedaan en hint
        q.locator('.pa-ongedaan').click(); q.wait_for_timeout(200)
        s = q.evaluate(S)
        check(s['rijen'][2] == ['#r3', 'h9', 'k8'] and s['rijen'][1] == ['#k7', 's10'], 'E ↶: de laatste zet is terug (de 3 weer dicht)')
        q.locator('.pa-hint').click()
        check(q.locator('.pa-kaart.hint, .pa-plek.hint').count() >= 2, 'E 💡 licht een zet op (%s)' % q.locator('.pa-kaart.hint, .pa-plek.hint').count())
        # F: bewaard
        bewaard = q.evaluate(S)
        q.evaluate("() => window.__patience.bewaar()")
        ctx.add_init_script("")
        q2 = lege_spelpagina(ctx, 'weer')
        start_spel(q2, 'patience-ui.js', {'solo': 'record:500'})
        wacht(q2, "() => !!window.__patience", 10000)
        check('Verder spelen' in q2.locator('.pa-laag .rij button').first.text_content(), 'F opnieuw openen: "Verder spelen"')
        kies(q2, 0)
        check(q2.evaluate(S) == bewaard and laag(q2) == '', 'F dezelfde kaarten als voor het dichtdoen')
        q2.close()
        # G: afmaken en winnen
        q.evaluate("""() => { const P = window.__patience.P, s = P.nieuwSpel('normaal', () => 0.3), o = id => ({ id, open: true })
          const w = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'V', 'H']
          s.eind = ['h', 'r', 'k', 's'].map(c => w.slice(0, 10).map(x => c + x)); s.stapel = []; s.open = []
          s.rijen = [[o('kH'), o('rV'), o('sB')], [o('sH'), o('hV'), o('kB')], [o('hH'), o('kV'), o('rB')], [o('rH'), o('sV'), o('hB')], [], [], []]
          s.punten = 400; s.tijd = 100; s.zetten = 50; window.__patience.zetSpel(s) }""")
        check(q.locator('.pa-afmaken').is_visible() and not q.locator('.pa-hint').is_visible(), 'G alles open: de knop ✨ Afmaken is er')
        q.locator('.pa-afmaken').click()
        check(wacht(q, "() => window.__patience.voorbij()", 6000), 'G afmaken: alle kaarten weg, gewonnen')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.pa-laag')).display !== 'none'", 8000), 'G het eindscherm')
        tijd = q.evaluate("() => window.__patience.spel().tijd")
        bonus = q.evaluate("(t) => window.__patience.P.tijdBonus(t)", tijd)
        punten = 400 + 12 * 10 + bonus
        check(bonus > 6000 and ('Nieuw record: %d' % punten) in laag(q) and ('tijdbonus %d' % bonus) in laag(q), 'G 12 kaarten × 10 en de tijdbonus: %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [punten], 'G de punten één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        # H: geen zetten
        kies(q, 0)
        check('Kies een niveau' in laag(q), 'G ↻ Nieuw spel: kies een niveau')
        kies(q, 2)
        q.evaluate("""() => { const P = window.__patience.P, s = P.nieuwSpel('moeilijk', () => 0.3), o = id => ({ id, open: true })
          s.eind = [[], [], [], []]; s.stapel = ['k4', 'k2']; s.open = []; s.rond = 2
          s.rijen = [[o('h5')], [o('r9')], [], [], [], [], []]; window.__patience.zetSpel(s) }""")
        st = plek(q, 'stapel'); q.mouse.click(st['x'] + st['width'] / 2, st['y'] + st['height'] / 2); q.wait_for_timeout(200)
        h5 = q.evaluate("() => document.querySelector('.pa-kaart[data-id=h5]').getBoundingClientRect().toJSON()")
        sleep(q, 'k4', (h5['x'] + h5['width'] / 2, h5['y'] + h5['height'] * 0.6))
        check(wacht(q, "() => getComputedStyle(document.querySelector('.pa-melding')).display !== 'none' && document.querySelector('.pa-melding').textContent.includes('Geen zetten meer')", 3000), 'H geen zetten meer: een melding')
        # I: regels
        q.locator('.pa-hulp').click()
        check('Radovan Janjic' in laag(q) and 'heer' in laag(q), 'I ❓ toont de spelregels met de maker')
        check('Sleep een kaart' in laag(q) and 'beste plek' not in laag(q), 'I de regels zeggen: slepen')
        kies(q, 0)
        check(laag(q) == '', 'I terug naar het spel')
        ctx.close()

        # ── I ── Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=patience&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__patience", 10000)
        check('Choose a level' in laag(q) and 'Easy' in q.locator('.pa-laag .rij button').first.text_content(), 'I Engels: %s' % laag(q)[:60])
        kies(q, 0)
        check('Undo' in q.locator('.pa-ongedaan').text_content(), 'I Engels: de knoppen')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=patience] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=patience] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op js-solitaire van Radovan Janjic (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/rjanjic/js-solitaire', 'I Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
