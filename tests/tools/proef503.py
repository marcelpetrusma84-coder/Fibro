# proef503 (25 dec 2026, Marcel; 29 dec 2026 omgebouwd): HexGP 🏁 je voertuig kiezen in de hangar (hexgl-hangar.js).
#  A. eerst de spelsoort, dan de hangar (stap 2 van 3): de Feisar draait vanzelf rond; pijlen, naam, tekst en bolletjes
#  B. alle 12 voertuigen zijn meteen te kiezen, ook zonder medailles; elk model staat echt op het platform
#  C. lak en sticker: Rood en ⭐ zijn vrij en meteen te zien, de draak zit nog op slot (met hoe je hem krijgt); bewaard
#  D. dan de baan (stap 3 van 3), en in de race rijdt de Zwaluw met zijn eigen model en eigenschappen; ↩ gaat steeds één stap terug
#  E. tegen de computer: de computerschepen krijgen de klasse, niet jouw schip, en rijden een ander 3D-model
#  F. een nieuwe medaille speelt een lak vrij: "🔓 Nieuw in de hangar: Nacht"
#  G. een bewaard schip blijft (niets op slot), een lak die op slot zit niet; toetsen: pijltjes, Enter, Escape
#  H. op 360 breed en liggend valt niets buiten beeld; Engels
# Op de oude versie (de garage met sloten) mislukt alles.
# python3 -I proef503.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
def h(q, k):
    q.locator('.hh [data-keus=%s]' % k).click()
def naam(q): return q.locator('.hh-naam h2').text_content()
def staat(q, wat): return wacht(q, "w => window.__hexgl.hangar() && (window.__hexgl.hangar().staat || '').startsWith(w)".replace('w =>', '() =>').replace('(w)', "('%s')" % wat), 30000)
def bol(q): return q.evaluate("() => [...document.querySelectorAll('.hh-cijfer')].map(c => Number(c.dataset.n))")
def zet(q, sleutel, waarde):
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [sleutel, waarde])
# hoeveel punten van het 3D-doek niet doorzichtig zijn (meteen na het tekenen)
VOL = """() => new Promise(ok => requestAnimationFrame(() => { const c = window.__hexgl.hangar().doek, d = document.createElement('canvas'); d.width = 120; d.height = 80; const g = d.getContext('2d'); g.drawImage(c, 0, 0, 120, 80); const p = g.getImageData(0, 0, 120, 80).data; let n = 0; for (let i = 3; i < p.length; i += 4) if (p[i] > 60) n++; ok(n) }))"""
TEXTUUR = """() => { const m = window.__hexgl.hexGL().components.shipControls.mesh.material, t = m.uniforms && m.uniforms.tDiffuse ? m.uniforms.tDiffuse.texture : m.map
    if (!t || t.image.tagName !== 'CANVAS') return null
    const g = t.image.getContext('2d'), w = t.image.width, p = (x, y) => Array.from(g.getImageData(Math.round(x * w), Math.round(y * w), 1, 1).data).slice(0, 3)
    return { hoofd: p(240 / 512, 430 / 512), sticker: p(498.5 / 512, 249 / 512) } }"""


SCHEPEN = ['feisar', 'bolwerk', 'mug', 'zwaluw', 'schotel', 'rebel', 'pijl', 'havik', 'donder', 'schaduw', 'zenit', 'schaar']
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        for k in ['fibro_hexgl_medailles', 'fibro_hexgl_winst', 'fibro_hexgl_dag', 'fibro_hexgl_garage']: q.evaluate("k => localStorage.removeItem(k)", k)
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        # ── A ──
        check(wacht(q, "() => window.__hexgl", 10000) and hexgp_meer(q) is None and 'Stap 1 van 3' in laag(q) and 'garage' not in keuzes(q) and 'baan' not in keuzes(q), 'A eerst de spelsoort (%s)' % keuzes(q))
        knop(q, 'sprint')
        check(laag(q) == '' and naam(q) == 'Komeet' and 'Stap 2 van 3' in q.locator('.hh-kop').text_content() and bol(q) == [3, 3, 3, 3], 'A de hangar met de Feisar (%s)' % bol(q))
        check(staat(q, 'feisar:'), 'A de Feisar staat op het platform')
        h0 = q.evaluate("() => window.__hexgl.hangar().hoek"); wacht(q, "() => window.__hexgl.hangar().hoek > %s + 0.2" % h0, 15000)
        check(q.evaluate("() => window.__hexgl.hangar().hoek") > h0 + 0.2, 'A en draait vanzelf rond')
        # ── B ──
        vol = []
        for s in SCHEPEN[1:]:
            h(q, 'hangar-volgende'); goed = staat(q, s + ':'); wacht(q, "() => { const n = window.__hexgl.hangar().beelden; return new Promise(ok => setTimeout(() => ok(window.__hexgl.hangar().beelden > n), 700)) }", 8000); vol.append(q.evaluate(VOL) if goed else 0)
        check(all(n > 250 for n in vol), 'B elk voertuig staat er echt (%s)' % vol)
        check('🔒' not in q.locator('.hh').text_content() and bol(q)[0] == 5, 'B geen slotjes')
        h(q, 'hangar-volgende'); check(naam(q) == 'Komeet', 'B na de laatste weer de eerste')
        # ── C ──
        h(q, 'hangar-lak'); h(q, 'lak-rood')
        tex = q.evaluate(TEXTUUR)
        check(tex and tex['hoofd'][0] > 150 and tex['hoofd'][2] < 120 and staat(q, 'feisar:rood'), 'C je schip is rood (%s)' % tex)
        h(q, 'hangar-sticker'); h(q, 'sticker-ster')
        tex = q.evaluate(TEXTUUR)
        check(tex and min(tex['sticker']) > 220 and staat(q, 'feisar:rood:ster'), 'C ⭐ op je schip (%s)' % tex)
        h(q, 'sticker-draak')
        check(q.evaluate("() => window.__hexgl.garage()") == {'schip': 'feisar', 'lak': 'rood', 'sticker': 'ster'} and 'uitdaging' in q.locator('.hh-uitleg').text_content(), 'C de draak zit op slot: %s' % q.locator('.hh-uitleg').text_content())
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_garage'))") == {'schip': 'feisar', 'lak': 'rood', 'sticker': 'ster'}, 'C bewaard')
        # ── D ──
        h(q, 'hangar-terug'); check('sprint' in keuzes(q) and not q.evaluate("() => window.__hexgl.hangar()"), 'D ↩: terug naar de spelsoorten')
        knop(q, 'sprint')
        for i in range(3): h(q, 'hangar-volgende')
        h(q, 'hangar-kies')
        check('Kies een baan' in laag(q) and 'Stap 3 van 3' in laag(q) and q.evaluate("() => window.__hexgl.garage().schip") == 'zwaluw' and q.evaluate("() => !document.querySelector('.hh-doek')"), 'D dan de baan; het 3D-doek is weg')
        knop(q, 'terug'); check(naam(q) == 'Zwaluw', 'D Terug: weer in de hangar'); h(q, 'hangar-kies'); knop(q, 'baan-stad')
        check(wacht(q, "() => window.__hexgl.toestand() === 'race'", 90000), 'D en dan rijden')
        check(wacht(q, "() => { const m = window.__hexgl.hexGL().components.shipControls.mesh; return !!m.__model && m.__model.geometry.vertices.length > 1000 && m.material.opacity === 0 }", 15000), 'D de Zwaluw heeft een eigen model')
        v = q.evaluate("() => { const h = window.__hexgl.hexGL(), c = h.components.shipControls; return [c.angularSpeed / h.basisSchip.angularSpeed, c.maxSpeed / h.basisSchip.maxSpeed, h.basisSchip.angularSpeed] }")
        check(abs(v[0] - 1.18) < 1e-6 and abs(v[1] - 0.98) < 1e-6 and abs(v[2] - 0.0125) < 1e-9, 'D in de race: bochten ×1,18, topsnelheid ×0,98 (%s)' % v)
        # ── E ──
        q.evaluate("() => window.__hexgl.naarMenu()")
        knop(q, 'computer'); knop(q, 'normaal'); knop(q, 'aantal-1'); hexgp_door(q)
        wacht(q, "() => window.__hexgl.toestand() === 'race' && window.__hexgl.race()", 8000)
        a = q.evaluate("() => { const r = window.__hexgl.race(), c = r.schepen.find(s => !s.ik).ctrl, ik = window.__hexgl.hexGL().components.shipControls; return [c.angularSpeed, ik.angularSpeed] }")
        tegen = q.evaluate("() => window.__hexgl.race().schepen.filter(s => !s.ik).map(s => s.mesh.geometry.vertices.length)")
        check(all(n != 832 for n in tegen), 'E de computer rijdt een ander model dan de Feisar (%s)' % tegen)
        check(abs(a[0] - 0.0125) < 1e-9 and abs(a[1] - 0.0125 * 1.18) < 1e-9, 'E de computer draait als de klasse, jij als de Zwaluw (%s)' % a)
        q.close()
        # ── F ──
        q = lege_spelpagina(ctx, 'c')
        zet(q, 'fibro_hexgl_medailles', {'1-0': 'zilver', '1-1': 'zilver'}); q.evaluate("() => localStorage.removeItem('fibro_hexgl_garage')")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000)
        knop(q, 'sprint'); hexgp_door(q); wacht(q, "() => window.__hexgl.toestand() === 'race'", 8000)
        q.evaluate("() => window.__hexgl.einde(67000, true, 1)")
        check('🔓 Nieuw in de hangar: Nacht' in laag(q), 'F goud: %s' % laag(q).replace('\n', ' / '))
        q.evaluate("() => window.__hexgl.einde(66000, true, 1)")
        check('🔓' not in laag(q), 'F daarna niet nog eens')
        q.close()
        # ── G ──
        q = lege_spelpagina(ctx, 'd')
        zet(q, 'fibro_hexgl_medailles', {}); zet(q, 'fibro_hexgl_garage', {'schip': 'zenit', 'lak': 'goud', 'sticker': 'eenhoorn'})
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl", 10000)
        check(q.evaluate("() => window.__hexgl.garage()") == {'schip': 'zenit', 'lak': 'origineel', 'sticker': 'geen'}, 'G je schip blijft, een lak op slot niet')
        q.evaluate("() => document.activeElement && document.activeElement.blur()"); q.keyboard.press('Enter'); check(naam(q) == 'Zenit', 'G Enter: naar de hangar')
        q.keyboard.press('ArrowRight'); a = naam(q); q.keyboard.press('ArrowLeft'); q.keyboard.press('ArrowLeft'); check([a, naam(q)] == ['Schaar', 'Schaduw'], 'G pijltjes'); q.keyboard.press('Escape'); check('Stap 1 van 3' in laag(q), 'G Escape: terug')
        q.close(); ctx.close()
        # ── H ──
        for br, ho in ((360, 640), (740, 360)):
            ctx = context(b, br, ho, has_touch=True)
            ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
            q = nieuwe_pagina(ctx, 'en')
            q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
            wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
            wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag button[data-keus=meer]')", 10000)
            knop(q, 'sprint'); h(q, 'hangar-volgende')
            t = q.locator('.hh').inner_text()
            check(all(w in t.lower() for w in ('vehicle selection', 'step 2 of 3', 'speed', 'sturdy', 'select vehicle', 'paint')), 'H Engels: %s' % t.replace('\n', ' / '))
            r = q.evaluate("""() => { const H = document.querySelector('.hh').getBoundingClientRect(), d = ['.hh-terug', '.hh-naam', '.hh-vak', '.hh-rij', '.hh-pijl.links', '.hh-pijl.rechts'].map(s => document.querySelector(s).getBoundingClientRect()); const m = document.getElementById('spelMenuKnop'), mr = m && m.getBoundingClientRect(), n = document.querySelector('.hh-naam h2').getBoundingClientRect()
              return { erin: d.every(x => x.left >= H.left - 1 && x.right <= H.right + 1 && x.top >= H.top - 1 && x.bottom <= H.bottom + 1), pijlVrij: d[4].bottom <= d[2].top + 1, naamVrij: d[1].top >= d[0].bottom || d[1].left >= d[0].right, breed: document.querySelector('.hh-vak').scrollWidth <= document.querySelector('.hh-vak').clientWidth + 1 } }""")
            check(all(r.values()), 'H op %s bij %s past alles (%s)' % (br, ho, r))
            ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
