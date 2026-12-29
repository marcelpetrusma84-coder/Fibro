# proef505 (25 dec 2026, Marcel): HexGL 🏁 de look "Neon nacht" (standaard), en Klassiek in Instellingen.
#  A. standaard Neon nacht: eigen plaatjes (baan, torens, startbord, startpoort, versnelling, motorvlam, jouw schip);
#     de lucht opnieuw getekend,
#     geen honingraat over het beeld, neonranden langs de baan
#  B. onze eigen meters: tijd, ronde, snelheid en schild lopen mee; die van HexGL zijn weg
#  C. de woorden van HexGL (Get ready, Go!) komen groot in het midden
#  D. effecten: het lichtspoor achter je schip, en bij een boost wordt het beeld wijder (snelheidsgevoel)
#  E. Instellingen: Look Klassiek: de baan wordt opnieuw geladen met de oude plaatjes en de oude meters; bewaard
#  F. Meters uit: ook onze meters weg
# Op de oude versie (alleen de oude look) mislukt alles.
# python3 -I proef505.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
IK = "window.__hexgl.hexGL().components.shipControls"
PLAATJES = """() => { const lib = window.__hexgl.hexGL().track.lib, t = k => lib.get('textures', k).image.tagName
    return [t('track.cityscape.diffuse'), t('track.cityscape.scrapers1.diffuse'), t('hex'), lib.get('texturesCube', 'skybox.dawnclouds').image[0].tagName] }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 640, 360, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => localStorage.removeItem('fibro_hexgl_instellingen')")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'de baan is geladen')
        # ── A ──
        check(q.evaluate("() => window.__hexgl.instellingen().look") == 'neon', 'A standaard: Neon nacht')
        check(q.evaluate(PLAATJES) == ['IMG', 'IMG', 'CANVAS', 'CANVAS'], 'A de lucht en het beeld opnieuw gekleurd')
        # 25 dec 2026: de baan, de torens en het startbord zijn eigen plaatjes (textures.neon/, gemaakt met Gemini)
        eigen = q.evaluate("() => { const lib = window.__hexgl.hexGL().track.lib; return ['track.cityscape.diffuse', 'track.cityscape.scrapers1.diffuse', 'track.cityscape.scrapers2.diffuse', 'track.cityscape.start.banner', 'track.cityscape.start.diffuse', 'bonus.base.diffuse', 'booster.diffuse'].map(k => { const i = lib.get('textures', k).image; return i.src.split('/').pop().split('?')[0] + ':' + i.naturalWidth }) }")
        check(eigen == ['baan.webp:1024', 'toren-1.webp:1024', 'toren-2.webp:1024', 'startbord.webp:1400', 'startpoort.webp:1024', 'versnelling.webp:1024', 'motorvlam.webp:1024'], 'A de eigen plaatjes: baan, torens, startbord, startpoort, versnelling, motorvlam (%s)' % eigen)
        # het schip: alleen jouw schip krijgt Marcels plaatje (de computer en het spook houden het origineel)
        schip = q.evaluate("() => { const h = window.__hexgl.hexGL(), m = h.components.shipControls.mesh.material, t = m.uniforms && m.uniforms.tDiffuse ? m.uniforms.tDiffuse.texture : m.map; return [t.image.src ? t.image.src.split('/').pop().split('?')[0] : t.image.tagName, h.track.lib.get('textures', 'ship.feisar.diffuse').image.src.split('/').pop().split('?')[0]] }")
        check(schip == ['schip.webp', 'diffuse.webp'], 'A jouw schip in Marcels plaatje, het origineel blijft voor de computer (%s)' % schip)
        check(q.evaluate("() => window.__hexgl.hexGL().neon === true"), 'A HexGL weet dat het Neon nacht is (de rand om het beeld)')
        randen = q.evaluate("() => { const r = window.__hexgl.neon().randen; return r.map(m => [m.geometry.vertices.length, m.parent === window.__hexgl.hexGL().manager.get('game').scene]) }")
        check(len(randen) == 2 and all(n > 1500 and inscene for n, inscene in randen), 'A neonranden langs de baan (%s)' % randen)
        # ── B en C ──
        knop(q, 'sprint'); hexgp_door(q)
        check(wacht(q, "() => getComputedStyle(document.querySelector('.hx-neon')).display === 'block'", 5000), 'B onze meters in beeld')
        check(q.evaluate("() => window.__hexgl.hexGL().hud.canvas.style.display") == 'none', 'B de meters van HexGL zijn weg')
        check(wacht(q, "() => document.querySelector('.hx-neon .bord').classList.contains('aan')", 10000), 'C een woord van HexGL groot in het midden (%s)' % q.evaluate("() => document.querySelector('.hx-neon .bord').textContent"))
        check(wacht(q, "() => %s.active" % IK, 20000), 'Go!')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(3000)
        hud = q.evaluate("() => ({ tijd: document.querySelector('.hx-neon .tijd').textContent, ronde: document.querySelector('.hx-neon .ronde').textContent, snel: +document.querySelector('.hx-neon .snel b').textContent, schild: document.querySelector('.hx-neon .balk.h i').style.width })")
        check(hud['tijd'].startswith('0:0') and hud['ronde'] == 'Ronde 1/1' and hud['snel'] > 20 and hud['schild'] == '100%', 'B tijd, ronde, snelheid en schild lopen mee (%s)' % hud)
        # ── D ──
        check(q.evaluate("() => window.__hexgl.neon().spoor.visible"), 'D het lichtspoor achter je schip')
        fov = q.evaluate("() => window.__hexgl.hexGL().components.cameraChase.camera.fov")
        q.evaluate("() => { %s.boost = %s.boosterSpeed }" % (IK, IK))
        q.wait_for_timeout(600)
        fov2 = q.evaluate("() => window.__hexgl.hexGL().components.cameraChase.camera.fov")
        check(fov2 > fov + 1 and q.evaluate("() => document.querySelector('.hx-neon .balk.s').classList.contains('boost')"), 'D boost: het beeld wordt wijder (%.1f -> %.1f)' % (fov, fov2))
        q.keyboard.up('ArrowUp')
        q.evaluate("() => window.__hexgl.naarMenu()")
        # ── E ──
        knop(q, 'instellingen')
        check('Neon nacht' in q.locator('.hx-laag button[data-keus=look]').text_content(), 'E Instellingen: Look Neon nacht')
        knop(q, 'look')
        check('Klassiek' in q.locator('.hx-laag button[data-keus=look]').text_content() and q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen')).look") == 'klassiek', 'E Klassiek gekozen en bewaard')
        check(wacht(q, "() => !window.__hexgl.klaar()", 3000) and wacht(q, "() => window.__hexgl.klaar()", 90000), 'E de baan wordt opnieuw geladen')
        check(q.evaluate(PLAATJES) == ['IMG', 'IMG', 'IMG', 'IMG'] and not q.evaluate("() => !!window.__hexgl.hexGL().neon") and q.evaluate("() => window.__hexgl.neon()") is None, 'E Klassiek: de oude plaatjes, geen neon')
        knop(q, 'terug'); knop(q, 'sprint'); hexgp_door(q)
        wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000)
        check(q.evaluate("() => [getComputedStyle(document.querySelector('.hx-neon')).display, window.__hexgl.hexGL().hud.canvas.style.display]") == ['none', ''], 'E de oude meters')
        q.evaluate("() => window.__hexgl.naarMenu()")
        # ── F ──
        knop(q, 'instellingen'); knop(q, 'look')
        wacht(q, "() => !window.__hexgl.klaar()", 3000); wacht(q, "() => window.__hexgl.klaar()", 90000)
        knop(q, 'meters')
        knop(q, 'terug'); knop(q, 'sprint'); hexgp_door(q)
        wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000)
        check(q.evaluate("() => [window.__hexgl.instellingen().look, getComputedStyle(document.querySelector('.hx-neon')).display]") == ['neon', 'none'], 'F Neon nacht, meters uit: geen meters')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
