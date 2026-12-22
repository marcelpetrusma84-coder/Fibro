# proef457 (17 dec 2026, Marcel): Runner & Gunner, levels bouwen en spelen (zoals Sprongbot).
#  A. op het startscherm staat 🏁 LEVELS; die laat de vaste levels zien en 🛠️ BOUW JE EIGEN LEVEL
#  B. een level kiezen en START: je speelt het level (niet de eindeloze baan), het speelveld is een "touchpad"
#  C. schuif met je vinger naar rechts = lopen; loslaten = stilstaan
#  D. tik (niet op je speler) = springen
#  E. tik op je speler = schieten, naar waar hij kijkt (ook naar links)
#  F. bij de finish: GEHAALD!; een level telt niet voor het scorebord
#  G. 🛠️ bouwen: de editor met de stenen van Runner & Gunner (11) en de 8 gebieden; tekenen; ▶ Spelen = je eigen level
#  H. samen (chat): de uitnodiger kiest een level; de vriend speelt precies hetzelfde level (zelfde gebied); alleen de
#     uitnodiger ziet LEVELS; bij de vriend staat GEHAALD! van de ander
#  I. geen paginafouten
# Op de oude versie mislukt alles (er waren geen levels).
# python3 -I proef457.py <map> [plaatjesmap]
import sys, os, time, socket, subprocess, tempfile
from playwright.sync_api import sync_playwright
MAP = os.path.abspath(sys.argv[1]); PLAAT = sys.argv[2] if len(sys.argv) > 2 else None
uitslag = []
def check(naam, ok, info=''):
    ok = bool(ok); uitslag.append(ok); print(('OK   ' if ok else 'MIS  ') + naam + ('  | ' + str(info)[:220] if info != '' else ''), flush=True)
HARNAS = r"""<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script src="taal.js"></script><title>RG proef</title>
<style>body{margin:0;background:#1a0a2e;color:#fff} #spelOverlay{position:fixed;inset:0;display:flex;flex-direction:column} #spelInhoud{flex:1;position:relative}</style></head>
<body><div id="spelOverlay"><div id="spelTitelBar"></div><div id="spelInhoud"></div></div>
<script type="module">
const q = new URLSearchParams(location.search), rol = q.get('rol')
window.__scores = []; window.fibroSoloScore = n => window.__scores.push(n)
let kanaal = null
if (rol !== 'solo') {
  const bc = new BroadcastChannel('rg451-' + (q.get('kamer') || '1'))
  const h = []
  kanaal = { topic: 'realtime:spel_rg_' + (q.get('kamer') || '1'), on(t, f, cb) { h.push([f && f.event, cb]); return kanaal },
    send(m) { bc.postMessage({ van: rol, m: JSON.parse(JSON.stringify(m)) }); return Promise.resolve('ok') },
    subscribe(fn) { if (fn) fn('SUBSCRIBED'); return kanaal } }
  bc.onmessage = e => { const d = e.data; if (d.van === rol) return
    h.filter(x => x[0] === d.m.event).forEach(x => x[1]({ type: 'broadcast', event: d.m.event, payload: d.m.payload })) }
}
const m = await import('./runner-gunner-ui.js?v=1')
window.__proef = await m.start({ spelKanaal: kanaal, benIkSpeler1: rol !== 'gast', vriendNaam: rol === 'gast' ? 'Marcel' : 'Bram', isActief: () => true })
window.__klaar = true
</script></body></html>"""
www = tempfile.mkdtemp(); d = www + '/Fibro'; os.makedirs(d)
for f in os.listdir(MAP):
    if f != 'rg451.html': os.symlink(os.path.join(MAP, f), os.path.join(d, f))
open(d + '/rg451.html', 'w', encoding='utf-8').write(HARNAS)
s0 = socket.socket(); s0.bind(('127.0.0.1', 0)); poort = s0.getsockname()[1]; s0.close()
srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(poort), '--bind', '127.0.0.1', '--directory', www], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
B = 'http://127.0.0.1:%d/Fibro/' % poort
SC = 'window.__proef._proef.scene()'
fouten = []
def wacht(pg, js, ms):
    try: pg.wait_for_function(js, timeout=ms); return True
    except Exception: return False
INIT = "try { localStorage.setItem('fibro_taal', 'nl'); localStorage.removeItem('rg-stand'); localStorage.setItem('rg-geluid', 'uit') } catch (e) {}"
# een vinger op het veld, in pixels van het veld (zonder draaien)
VINGER = """([soort, id, x, y]) => { const v = document.querySelector('.rg .veld'), r = v.getBoundingClientRect(), el = [...v.querySelectorAll('canvas')].find(c => !c.closest('.laag')) || v
  el.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: soort === 'pointerup' ? 0 : 1 })) }"""
SPELER = """() => { const s = window.__proef._proef.scene(), r = document.querySelector('.rg .veld').getBoundingClientRect(), k = r.width / s.scale.gameSize.width * 2
  return [(s.speler.x - s.camX) * k, s.speler.y * k] }"""
def tik(pg, x, y, id=7):
    pg.evaluate(VINGER, ['pointerdown', id, x, y]); pg.wait_for_timeout(40); pg.evaluate(VINGER, ['pointerup', id, x, y])
try:
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, bypass_csp=True)
            ctx.add_init_script(INIT)
            q = ctx.new_page(); q.on('pageerror', lambda e: fouten.append(str(e)))
            q.goto(B + 'rg451.html?rol=solo')
            wacht(q, 'window.__klaar === true', 15000)
            # ── A ──
            check('A 🏁 LEVELS op het startscherm', wacht(q, "() => { const k = document.querySelector('.rg .levelKnop'); return k && !k.hidden && k.offsetParent }", 6000))
            q.click('.rg .levelKnop')
            knoppen = q.evaluate("() => [...document.querySelectorAll('.rg .levelLijst button')].map(b => b.textContent)")
            check('A de vaste levels en BOUW', any('EERSTE SPRINT' in k for k in knoppen) and any('VATENFABRIEK' in k for k in knoppen) and any('BOUW' in k for k in knoppen), knoppen)
            # ── B ──
            q.click('.rg .levelLijst button:first-of-type')
            check('B het level staat klaar', 'EERSTE SPRINT' in q.text_content('.rg .levelKnop'))
            q.click('.rg .knop')
            check('B je speelt het level', wacht(q, "() => { const s = %s; return s && s.levelModus && s.speler && document.querySelector('.rg').classList.contains('levels') }" % SC, 15000))
            q.wait_for_timeout(1200)
            if PLAAT: q.screenshot(path=PLAAT + '/rg-level.png')
            # ── C ──
            x0 = q.evaluate(SC + '.speler.x')
            q.evaluate(VINGER, ['pointerdown', 1, 60, 60])
            for dx in (10, 20, 30, 40): q.evaluate(VINGER, ['pointermove', 1, 60 + dx, 60]); q.wait_for_timeout(16)
            q.wait_for_timeout(600)
            x1 = q.evaluate(SC + '.speler.x')
            check('C schuiven naar rechts = lopen', x1 > x0 + 20, (x0, x1))
            q.evaluate(VINGER, ['pointerup', 1, 100, 60]); q.wait_for_timeout(400)
            x2 = q.evaluate(SC + '.speler.x'); q.wait_for_timeout(300)
            check('C loslaten = stilstaan', abs(q.evaluate(SC + '.speler.x') - x2) < 1.5)
            # ── D ──
            q.wait_for_timeout(300)
            tik(q, 30, 30)
            check('D tik = springen', wacht(q, "() => %s.speler.body.velocity.y < -50" % SC, 1500))
            q.wait_for_timeout(900)
            # ── E ──
            sx, sy = q.evaluate(SPELER)
            n0 = q.evaluate(SC + '.kogels.countActive()')
            tik(q, sx, sy, 8)
            check('E tik op je speler = schieten', wacht(q, "() => %s.kogels.getChildren().some(k => k.active && k.body.velocity.x > 0)" % SC, 1000), (sx, sy, n0))
            q.evaluate(VINGER, ['pointerdown', 2, 200, 60])
            for dx in (10, 20, 30): q.evaluate(VINGER, ['pointermove', 2, 200 - dx, 60]); q.wait_for_timeout(16)
            q.wait_for_timeout(250); q.evaluate(VINGER, ['pointerup', 2, 170, 60]); q.wait_for_timeout(500)
            q.evaluate(SC + '.herlaad = 0')
            sx, sy = q.evaluate(SPELER)
            tik(q, sx, sy, 9)
            check('E na naar links lopen schiet hij naar links', wacht(q, "() => %s.kogels.getChildren().some(k => k.active && k.body.velocity.x < 0)" % SC, 1000))
            # ── F ──
            q.evaluate("() => { const s = %s; s.speler.setPosition(s.finish.x, s.finish.y - 14); s.speler.setVelocity(0, 0) }" % SC)
            check('F bij de finish: GEHAALD!', wacht(q, "() => !document.querySelector('.rg .laag').hidden && document.querySelector('.rg .laag h1').textContent.includes('GEHAALD')", 4000))
            check('F telt niet voor het scorebord', q.evaluate('window.__scores.length') == 0)
            # ── G ── bouwen
            q.click('.rg .levelKnop'); q.click('.rg .levelLijst button.bouw')
            check('G de editor met 19 stenen en objecten (18 dec 2026: met de nieuwe stenen), gum en ✋', wacht(q, "() => document.querySelectorAll('.lvm .lved-item').length === 19 && document.querySelector('.lvm .lved-tab[aria-label=Gum]')", 4000))
            check('G 8 gebieden om uit te kiezen', q.evaluate("() => document.querySelectorAll('.lvm-thema option').length") == 8)
            check('G (18 dec 2026) het vinkje 📹 Camera voor samen rustig lopen', q.evaluate("() => !!document.querySelector('.lvm-camera')"))
            check('G een nieuw level klopt', wacht(q, "() => document.querySelector('.lved').dataset.status === 'goed'", 6000), q.evaluate("() => document.querySelector('.lved-status').textContent"))
            check('G geen ↕ (vaste hoogte)', q.evaluate("() => document.querySelectorAll('.lved-maat')[1].style.display === 'none'"))
            q.click('.lved-tab[aria-label="Level"]'); q.select_option('.lvm-thema', 'ijs')
            q.evaluate("() => { const ed = document.querySelector('.rg').rgMaker.editor, k = ed.kaart(); k[8] = k[8].slice(0, 10) + 'oolbv' + k[8].slice(15); ed.zet(k) }")
            kaart = q.evaluate("() => document.querySelector('.rg').rgMaker.editor.kaart()")
            if PLAAT: q.wait_for_timeout(800); q.screenshot(path=PLAAT + '/rg-bouwen.png')
            q.wait_for_timeout(400)
            q.click('.lved-speel')
            check('G ▶ Spelen = je eigen level', wacht(q, "() => { const s = %s; return s && s.levelModus && !s.af && s.lv.thema === 'ijs' && s.speler }" % SC, 15000))
            check('G precies jouw level', q.evaluate(SC + '.lv.kaart') == kaart and q.evaluate(SC + '.vijanden.countActive()') == 1)
            # 22 dec 2026 (Marcel): tijdens het testen met één tik terug naar hetzelfde level
            q.wait_for_timeout(300); q.click('.verder-bouwen')
            check('G 🛠️ naast ☰ = hetzelfde level weer in de bouwer', wacht(q, "() => document.querySelector('.lvm .lved') && getComputedStyle(document.querySelector('.verder-bouwen')).display === 'none'", 4000)
                  and q.evaluate("() => document.querySelector('.rg').rgMaker.editor.kaart()") == kaart and not q.evaluate("() => !!" + SC))
            q.click('.lved-speel')
            check('G en weer spelen', wacht(q, "() => { const s = %s; return s && s.levelModus && !s.af && s.speler }" % SC, 15000) and q.evaluate(SC + '.lv.kaart') == kaart)
            ctx.close()
            # ── H ── samen
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, bypass_csp=True)
            ctx.add_init_script(INIT)
            h = ctx.new_page(); g = ctx.new_page()
            for pg in (h, g): pg.on('pageerror', lambda e: fouten.append(str(e)))
            h.goto(B + 'rg451.html?rol=host&kamer=b'); g.goto(B + 'rg451.html?rol=gast&kamer=b')
            wacht(h, 'window.__klaar === true', 15000) and wacht(g, 'window.__klaar === true', 15000)
            check('H alleen de uitnodiger ziet LEVELS', wacht(h, "() => !document.querySelector('.rg .levelKnop').hidden", 4000) and g.evaluate("() => document.querySelector('.rg .levelKnop').hidden"))
            wacht(h, "() => !document.querySelector('.rg .knop').disabled", 10000)
            h.click('.rg .levelKnop'); h.click('.rg .levelLijst button:nth-of-type(2)')
            h.click('.rg .knop')
            samen = wacht(h, "() => { const s = %s; return s && s.levelModus && s.speler }" % SC, 15000) and wacht(g, "() => { const s = %s; return s && s.levelModus && s.speler }" % SC, 15000)
            check('H allebei spelen het level', samen)
            check('H precies hetzelfde level en gebied', samen and g.evaluate(SC + '.lv.kaart') == h.evaluate(SC + '.lv.kaart') and g.evaluate(SC + '.lv.thema') == 'magma')
            h.wait_for_timeout(800)
            h.evaluate("() => { const s = %s; s.speler.setPosition(s.finish.x, s.finish.y - 14); s.speler.setVelocity(0, 0) }" % SC)
            check('H de vriend ziet: GEHAALD! van de ander', wacht(g, "() => document.querySelector('.rg .ander').textContent.includes('GEHAALD')", 6000), g.evaluate("() => document.querySelector('.rg .ander').textContent"))
            ctx.close()
        except Exception as e:
            check('proef afgebroken', False, str(e).split(chr(10))[0])
        br.close()
finally:
    srv.terminate()
check('geen paginafouten', not fouten, fouten[:3])
goed = sum(uitslag)
print('UITSLAG proef457: %d/%d %s' % (goed, len(uitslag), 'GOED' if goed == len(uitslag) else 'FOUT'))
