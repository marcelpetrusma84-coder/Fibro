# proef477 (18 dec 2026, Marcel): de nieuwe stenen ook in Sprongbot en Runner & Gunner, en echt gespeeld:
# ladder (pijltje omhoog = klimmen), trampoline, checkpoint, superster, extra leven, bewegend en wegvallend platform.
#  A. Sprongbot: ▶ uitproberen met een level vol nieuwe stenen; alles gebeurt (en geen paginafouten)
#  B. Runner & Gunner: hetzelfde in zijn eigen (Phaser-)levelspel
#  C. de paarse balk van beide bouwers: een eigen tab Platforms (bewegend en wegvallend), de ladder bij Objecten
# Op de oude versie mislukt A (Sprongbot kende de stenen niet: geen ladder, geen trampoline).
# python3 -I proef477.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


def level(b, h, extra):
    rij = [['.'] * b for _ in range(h)]
    for x in range(b): rij[h - 1][x] = rij[h - 2][x] = '#'
    for (x, y, c) in extra: rij[y][x] = c
    return [''.join(r) for r in rij]


def volg(q, js, sec):   # sec seconden lang de kleinste waarde van js bijhouden
    laagst = 1e9
    for _ in range(int(sec * 20)):
        laagst = min(laagst, q.evaluate(js)); q.wait_for_timeout(50)
    return laagst


try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 900, 600)
        # ── A. Sprongbot ──
        g = 8   # de vloer (rij 8 en 9); je staat op y = 8
        kaart = level(34, 10, [(2, 7, 'S'), (6, 4, 'H'), (6, 5, 'H'), (6, 6, 'H'), (6, 7, 'H'), (12, 7, 'T'), (16, 7, 'C'), (20, 7, 'p'), (22, 7, 'h'),
                               (9, 5, 'w'), (10, 5, 'w'), (25, 4, 'm'), (26, 4, 'm'), (31, 7, 'D')])
        q = lege_spelpagina(ctx, 'sprongbot')
        q.evaluate("k => import('./sprongbot-ui.js?v=1').then(m => m.speelLevelProef(document.body, { naam: 'Proef', kaart: k }))", kaart)
        ST = "document.querySelector('.proefvenster .spb').spbStand()"
        check(wacht(q, "() => document.querySelector('.proefvenster .spb') && " + ST + ".fase === 'speel'", 8000), 'A Sprongbot speelt het level met de nieuwe stenen')
        W = ST + ".w"
        check(q.evaluate("() => { const w = " + W + "; return w.platforms.length === 1 && w.items.length === 2 && w.lv.checkpoints.length === 1 }"), 'A de stenen zitten in het spel')
        x0 = q.evaluate("() => " + W + ".platforms[0].x"); q.wait_for_timeout(500)
        check(q.evaluate("() => " + W + ".platforms[0].x") != x0, 'A het platform beweegt')
        # ladder: onderaan de ladder, pijltje omhoog vasthouden
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 6.5, y: 8, vx: 0, vy: 0 })")
        q.keyboard.down('ArrowUp'); wacht(q, "() => " + W + ".speler.y <= 4.05", 10000); q.keyboard.up('ArrowUp'); q.wait_for_timeout(200)   # 30 dec 2026: wachten tot hij boven is, geen vaste tijd
        check(q.evaluate("() => " + W + ".speler.y") <= 4.05, 'A pijltje omhoog bij de ladder = klimmen (y=%.2f)' % q.evaluate("() => " + W + ".speler.y"))
        # trampoline
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 12.5, y: 6, vx: 0, vy: 0, opGrond: false, klimt: false })")
        laag = volg(q, "() => " + W + ".speler.y", 1.0)
        check(laag < 3, 'A de trampoline gooit je hoog op (tot y=%.1f)' % laag)
        # checkpoint, ster, hartje
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 16.5, y: 8, vx: 0, vy: 0, opGrond: true })"); q.wait_for_timeout(300)
        check(q.evaluate("() => JSON.stringify(" + ST + ".checkpoint)") == '{"x":16.5,"y":8}', 'A de vlag = checkpoint')
        lv0 = q.evaluate("() => " + ST + ".levens")
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 20.5, y: 8 })"); q.wait_for_timeout(250)
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 22.5, y: 8 })"); q.wait_for_timeout(250)
        check(q.evaluate("() => " + W + ".speler.ster") > 0 and q.evaluate("() => " + ST + ".levens") == lv0 + 1, 'A superster en een extra leven')
        if len(sys.argv) > 2: q.screenshot(path=sys.argv[2] + '/stenen-sprongbot.png')
        # wegvallend platform
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 10, y: 4.8, vx: 0, vy: 0, opGrond: false })")
        check(wacht(q, "() => " + W + ".weg.size > 0", 3000), 'A het wegvallende platform valt weg als je erop staat')
        # na een val bij de vlag
        q.evaluate("() => Object.assign(" + W + ".speler, { x: 16.5, y: 30 })")
        check(wacht(q, "() => " + ST + ".fase === 'speel' && Math.abs(" + W + ".speler.x - 16.5) < 0.6 && " + W + ".speler.y <= 8.01", 5000), 'A na een val begin je bij de vlag')

        # ── B. Runner & Gunner ──
        rg = level(40, 11, [(2, 8, 'S'), (6, 5, 'H'), (6, 6, 'H'), (6, 7, 'H'), (6, 8, 'H'), (12, 8, 'T'), (16, 8, 'C'), (20, 8, 'p'), (22, 8, 'h'),
                            (9, 6, 'w'), (10, 6, 'w'), (26, 6, 'm'), (27, 6, 'm'), (36, 8, 'D')])
        q2 = lege_spelpagina(ctx, 'runner')
        q2.evaluate("k => import('./runner-gunner-ui.js?v=1').then(m => m.speelLevelProef(document.body, { naam: 'Proef', kaart: k, thema: 'stad' }))", rg)
        SC = "document.querySelector('.proefvenster .rg').rgScene()"
        check(wacht(q2, "() => { const r = document.querySelector('.proefvenster .rg'); return r && r.rgScene && " + SC + " && " + SC + ".levelModus && " + SC + ".speler }", 25000), 'B Runner & Gunner speelt het level met de nieuwe stenen')
        q2.wait_for_timeout(1500)
        check(q2.evaluate("() => { const s = " + SC + "; return s.bewegers.length === 1 && s.itemGroep.countActive() === 2 && s.checkpoints.length === 1 && s.wankelGroep.getLength() === 2 && s.veerGroep.getLength() === 1 }"), 'B de stenen zitten in het spel')
        bx = q2.evaluate("() => " + SC + ".bewegers[0].tegels[0].x"); q2.wait_for_timeout(500)
        check(abs(q2.evaluate("() => " + SC + ".bewegers[0].tegels[0].x") - bx) > 4, 'B het platform beweegt')
        # ladder
        q2.evaluate("() => { const s = " + SC + "; s.speler.setPosition(6 * 16 + 8, 8 * 16 + 2); s.speler.setVelocity(0, 0) }"); q2.wait_for_timeout(300)
        y0 = q2.evaluate("() => " + SC + ".speler.y")
        # 30 dec 2026: niet kijken na een vaste tijd (op een trage computer is hij dan nog niet ver genoeg), maar wachten tot hij klimt
        q2.keyboard.down('ArrowUp')
        klimt = wacht(q2, "() => " + SC + ".klimt && " + SC + ".speler.y < %f" % (y0 - 30), 10000); y1 = q2.evaluate("() => " + SC + ".speler.y")
        q2.keyboard.up('ArrowUp')
        check(klimt, 'B pijltje omhoog bij de ladder = klimmen (%d -> %d)' % (y0, y1))
        q2.wait_for_timeout(1200)
        # trampoline
        q2.evaluate("() => { const s = " + SC + "; if (s.klimt) { s.klimt = false; s.speler.body.setAllowGravity(true) } s.speler.setPosition(12 * 16 + 8, 6 * 16); s.speler.setVelocity(0, 0) }")
        laag = volg(q2, "() => " + SC + ".speler.y", 1.0)
        check(laag < 3 * 16, 'B de trampoline gooit je hoog op (tot y=%d)' % laag)
        # checkpoint, ster, hartje
        q2.evaluate("() => { const s = " + SC + "; s.speler.setPosition(16 * 16 + 8, 8 * 16 + 2); s.speler.setVelocity(0, 0) }"); q2.wait_for_timeout(300)
        check(q2.evaluate("() => " + SC + ".start.x") == 16 * 16 + 8, 'B de vlag = checkpoint')
        lv0 = q2.evaluate("() => " + SC + ".levens")
        q2.evaluate("() => { const s = " + SC + "; s.speler.setPosition(20 * 16 + 8, 8 * 16 + 4) }"); q2.wait_for_timeout(200)
        q2.evaluate("() => { const s = " + SC + "; s.speler.setPosition(22 * 16 + 8, 8 * 16 + 4) }"); q2.wait_for_timeout(200)
        check(q2.evaluate("() => " + SC + ".ster") > 0 and q2.evaluate("() => " + SC + ".levens") == lv0 + 1, 'B superster en een extra leven')
        if len(sys.argv) > 2: q2.screenshot(path=sys.argv[2] + '/stenen-rg.png')
        # wegvallend platform
        q2.evaluate("() => { const s = " + SC + "; s.speler.setPosition(10 * 16, 5 * 16); s.speler.setVelocity(0, 0) }")
        check(wacht(q2, "() => " + SC + ".wankelGroep.getChildren().some(t => t.weg)", 3000), 'B het wegvallende platform valt weg als je erop staat')

        # ── C. de paarse balk ──
        for wat, bestand in [('Sprongbot', 'sprongbot-ui.js?v=1'), ('Runner & Gunner', 'runner-gunner-ui.js?v=1')]:
            q3 = lege_spelpagina(ctx, 'balk')
            q3.evaluate("""b => import('./' + b).then(m => import('./leveleditor.js?v=1').then(E => {
                const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;display:flex'; document.body.append(h)
                window.__ed = E.maakLevelEditor(h, { palet: m.EDITOR_PALET, tekenTegel: m.editorTegel }) }))""", bestand)
            wacht(q3, "() => window.__ed", 4000)
            q3.click('.lved-tab[data-groep="platforms"]')
            plat = q3.evaluate("() => [...document.querySelectorAll('.lved-item')].filter(k => !k.hidden).map(k => k.dataset.teken).join('')")
            q3.click('.lved-tab[data-groep="objecten"]')
            obj = q3.evaluate("() => [...document.querySelectorAll('.lved-item')].filter(k => !k.hidden).map(k => k.dataset.teken).join('')")
            check(plat == 'mMw' and 'H' in obj and 'T' in obj, 'C %s: Platforms (%s) en de ladder bij Objecten (%s)' % (wat, plat, obj))
            q3.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
