# proef503 (25 dec 2026, Marcel): HexGL 🏁 de garage: meer schepen, lak en stickers, vrij te spelen.
#  A. op het startscherm 🚀 Garage (Feisar · Origineel); in de garage de Feisar ✓, de rest op slot met hoe je hem krijgt
#  B. een schip op slot kiezen kan niet (je ziet wel zijn eigenschappen)
#  C. lak en sticker: Rood en ⭐ zijn vrij; je schip krijgt meteen de nieuwe textuur (rood, met de ster); bewaard
#  D. met 3 medaillepunten is de Zwaluw vrij: kiezen (een eigen 3D-model), en in de race draait hij beter (18%)
#  E. tegen de computer: de computerschepen krijgen de klasse, niet jouw schip, en rijden een ander 3D-model
#  F. een nieuwe medaille speelt iets vrij: "🔓 Nieuw in de garage: Zwaluw"
#  G. een bewaard schip dat (nog) op slot zit: dan de Feisar
#  H. Engels
# Op de oude versie (zonder garage) mislukt alles.
# python3 -I proef503.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knoptekst(q, k):
    return q.locator('.hx-laag button[data-keus=%s]' % k).text_content()
def knop(q, k):
    q.locator('.hx-laag button[data-keus=%s]' % k).click()
def zet(q, sleutel, waarde):
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [sleutel, waarde])
TEXTUUR = """() => { const m = window.__hexgl.hexGL().components.shipControls.mesh.material, t = m.uniforms && m.uniforms.tDiffuse ? m.uniforms.tDiffuse.texture : m.map
    if (!t || t.image.tagName !== 'CANVAS') return null
    const g = t.image.getContext('2d'), w = t.image.width, p = (x, y) => Array.from(g.getImageData(Math.round(x * w), Math.round(y * w), 1, 1).data).slice(0, 3)
    return { hoofd: p(240 / 512, 430 / 512), sticker: p(498.5 / 512, 249 / 512) } }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        for k in ['fibro_hexgl_medailles', 'fibro_hexgl_winst', 'fibro_hexgl_dag', 'fibro_hexgl_garage']: q.evaluate("k => localStorage.removeItem(k)", k)
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        # ── A ──
        check(wacht(q, "() => window.__hexgl", 10000) and 'garage' in keuzes(q) and 'Feisar · Origineel' in knoptekst(q, 'garage'), 'A 🚀 Garage op het startscherm (%s)' % knoptekst(q, 'garage'))
        knop(q, 'garage')
        k = keuzes(q)
        check(k == ['schip-feisar', 'schip-bolwerk', 'schip-mug', 'schip-zwaluw', 'schip-schotel', 'schip-rebel', 'schip-pijl', 'schip-havik', 'schip-donder', 'schip-schaduw', 'schip-zenit', 'schip-schaar', 'lak', 'sticker', 'terug'], 'A de garage: 12 schepen (%s)' % k)
        check('Feisar ✓' in knoptekst(q, 'schip-feisar') and '🔒 Bolwerk' in knoptekst(q, 'schip-bolwerk') and 'Win een race tegen de computer' in knoptekst(q, 'schip-bolwerk')
              and 'Haal 3 medaillepunten' in knoptekst(q, 'schip-zwaluw') and 'Haal 7 dagelijkse uitdagingen' in knoptekst(q, 'schip-zenit'), 'A op slot, met hoe je hem krijgt')
        check('Snelheid ●●●○○' in laag(q) and 'Medaillepunten: 0' in laag(q), 'A de eigenschappen van de Feisar (%s)' % laag(q).replace('\n', ' / '))
        # ── B ──
        knop(q, 'schip-pijl')
        check('Pijl 🔒' in laag(q) and 'Snelheid ●●●●●' in laag(q) and q.evaluate("() => window.__hexgl.garage().schip") == 'feisar', 'B de Pijl op slot: je ziet hem, maar je houdt de Feisar')
        check(wacht(q, "() => window.__hexgl.klaar()", 90000), 'B de baan is geladen')
        # ── C ──
        knop(q, 'lak')
        check(keuzes(q)[:4] == ['lak-origineel', 'lak-rood', 'lak-groen', 'lak-geel'] and '🔒' in knoptekst(q, 'lak-goud'), 'C de lakken: %s' % keuzes(q))
        knop(q, 'lak-rood')
        tex = q.evaluate(TEXTUUR)
        check(tex and tex['hoofd'][0] > 150 and tex['hoofd'][2] < 120, 'C je schip is rood (%s)' % tex)
        knop(q, 'terug'); knop(q, 'sticker'); knop(q, 'sticker-ster')
        tex = q.evaluate(TEXTUUR)
        check(tex and min(tex['sticker']) > 220 and q.evaluate("() => window.__hexgl.garage()") == {'schip': 'feisar', 'lak': 'rood', 'sticker': 'ster'}, 'C ⭐ op je schip (%s)' % tex)
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_garage'))") == {'schip': 'feisar', 'lak': 'rood', 'sticker': 'ster'}, 'C bewaard')
        knop(q, 'sticker-draak')
        check(q.evaluate("() => window.__hexgl.garage().sticker") == 'ster', 'C de draak zit op slot')
        q.close()
        # ── D ──
        q = lege_spelpagina(ctx, 'b')
        zet(q, 'fibro_hexgl_medailles', {'1-0': 'zilver', '1-1': 'brons'})
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl", 10000); knop(q, 'garage')
        check('🔒' not in knoptekst(q, 'schip-zwaluw') and 'Medaillepunten: 3' in laag(q), 'D 3 punten: de Zwaluw is vrij')
        knop(q, 'schip-zwaluw')
        check(q.evaluate("() => window.__hexgl.garage().schip") == 'zwaluw' and 'Zwaluw ✓' in laag(q) and 'Bochten ●●●●●' in laag(q), 'D de Zwaluw gekozen')
        # 25 dec 2026: de Zwaluw is een eigen 3D-model (striker van Quaternius); de Feisar is dan onzichtbaar
        check(wacht(q, "() => { const m = window.__hexgl.hexGL().components.shipControls.mesh; return !!m.__model && m.__model.geometry.vertices.length > 1000 && m.material.opacity === 0 }", 15000), 'D de Zwaluw heeft een eigen model')
        knop(q, 'schip-feisar')
        check(wacht(q, "() => { const m = window.__hexgl.hexGL().components.shipControls.mesh; return !m.__model && m.material.opacity !== 0 }", 3000), 'D terug naar de Feisar: het model weg, de Feisar weer zichtbaar')
        knop(q, 'schip-zwaluw')
        wacht(q, "() => window.__hexgl.klaar()", 90000)
        knop(q, 'terug'); knop(q, 'sprint')
        wacht(q, "() => window.__hexgl.toestand() === 'race'", 8000)
        v = q.evaluate("() => { const h = window.__hexgl.hexGL(), c = h.components.shipControls; return [c.angularSpeed / h.basisSchip.angularSpeed, c.maxSpeed / h.basisSchip.maxSpeed, h.basisSchip.angularSpeed] }")
        check(abs(v[0] - 1.18) < 1e-6 and abs(v[1] - 0.98) < 1e-6 and abs(v[2] - 0.0125) < 1e-9, 'D in de race: bochten ×1,18, topsnelheid ×0,98 (%s)' % v)
        # ── E ──
        q.evaluate("() => window.__hexgl.naarMenu()")
        knop(q, 'computer'); knop(q, 'normaal'); knop(q, 'aantal-1')
        wacht(q, "() => window.__hexgl.toestand() === 'race' && window.__hexgl.race()", 8000)
        a = q.evaluate("() => { const r = window.__hexgl.race(), c = r.schepen.find(s => !s.ik).ctrl, ik = window.__hexgl.hexGL().components.shipControls; return [c.angularSpeed, ik.angularSpeed] }")
        tegen = q.evaluate("() => window.__hexgl.race().schepen.filter(s => !s.ik).map(s => s.mesh.geometry.vertices.length)")
        check(all(n != 832 for n in tegen), 'E de computer rijdt een ander model dan de Feisar (%s)' % tegen)
        check(abs(a[0] - 0.0125) < 1e-9 and abs(a[1] - 0.0125 * 1.18) < 1e-9, 'E de computer draait als de klasse, jij als de Zwaluw (%s)' % a)
        q.close()
        # ── F ──
        q = lege_spelpagina(ctx, 'c')
        zet(q, 'fibro_hexgl_medailles', {'1-0': 'zilver'}); q.evaluate("() => localStorage.removeItem('fibro_hexgl_garage')")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000)
        knop(q, 'sprint'); wacht(q, "() => window.__hexgl.toestand() === 'race'", 8000)
        q.evaluate("() => window.__hexgl.einde(67000, true, 1)")
        check('🔓 Nieuw in de garage: Zwaluw' in laag(q), 'F goud: %s' % laag(q).replace('\n', ' / '))
        q.evaluate("() => window.__hexgl.einde(66000, true, 1)")
        check('🔓' not in laag(q), 'F daarna niet nog eens')
        q.close()
        # ── G ──
        q = lege_spelpagina(ctx, 'd')
        zet(q, 'fibro_hexgl_medailles', {}); zet(q, 'fibro_hexgl_garage', {'schip': 'zenit', 'lak': 'goud', 'sticker': 'eenhoorn'})
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl", 10000)
        check(q.evaluate("() => window.__hexgl.garage()") == {'schip': 'feisar', 'lak': 'origineel', 'sticker': 'geen'}, 'G op slot: de Feisar, origineel')
        q.close()
        # ── H ──
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag button[data-keus=garage]')", 10000)
        knop(q, 'garage')
        check('Speed' in laag(q) and 'Earn 6 medal points' in knoptekst(q, 'schip-pijl') and 'Paint' in knoptekst(q, 'lak'), 'H Engels: %s' % laag(q).replace('\n', ' / '))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
