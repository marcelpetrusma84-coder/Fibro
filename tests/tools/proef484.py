# proef484 (22 dec 2026, Marcel: "de gum, ongedaan, opnieuw en het handje altijd beneden in het menu" en "als je het level
# test een knop in het menu om meteen terug te gaan en het level aan te passen"): leveleditor.js, verderbouwen.js, spelmenu.js.
#  A. telefoon (360 breed), staand en liggend: gum, hand, ongedaan, opnieuw en ▶ staan onderaan, helemaal in beeld, ook als de
#     balk boven opzij geschoven is en als een lade open is; ze zijn groot genoeg
#  B. gum en hand: nog een tik = weer tekenen; ongedaan en opnieuw werken
#  C. Sprongbot in spel.html: ▶ → 🛠️ naast ☰ → hetzelfde level weer open; en via ☰ → 🛠️ Verder bouwen, ook na pauze
#  D. in de gewone levels staat 🛠️ er niet (niet naast ☰ en niet in het menu)
#  E. een platformspel op de gedeelde basis: ook 🛠️, en terug in hetzelfde level
#  F. Studio (proefvenster): de knop heet 🛠️ Verder bouwen
# (Runner & Gunner: proef457.) Op de oude versie mislukken A, B, C, E en F.
# python3 -I proef484.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
ALTIJD = """() => { const v = document.querySelector('.lved-veld').getBoundingClientRect()
  return ['Gum', 'Schuiven', 'Ongedaan maken', 'Opnieuw'].map(n => document.querySelector('.lved-onder button[aria-label="' + n + '"]')).concat(document.querySelector('.lved-onder .lved-speel')).every(k => {
    if (!k) return false
    const r = k.getBoundingClientRect(), m = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return r.x >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.y >= v.bottom && r.bottom - v.bottom < 90 && r.width >= 44 && r.height >= 44 && k.scrollWidth <= k.clientWidth + 1 && (k === m || k.contains(m)) }) }"""
SB = "document.querySelector('.spb').spbStand()"
KNOP = "!!(document.querySelector('.verder-bouwen') && document.querySelector('.verder-bouwen').offsetParent !== null || (document.querySelector('.verder-bouwen') && getComputedStyle(document.querySelector('.verder-bouwen')).display !== 'none'))"
MENU = "(() => { const b = document.querySelector('#spelMenuLijst [data-menu=bouwen]'); return !!b && !b.hidden })()"
GOED = "() => document.querySelector('.lvm') && document.querySelector('.lved').dataset.status === 'goed'"
klik = lambda q, naam: q.click('.lved-onder button[aria-label="%s"]' % naam)

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── C, D ── spel.html met het echte ☰-menu
        ctx = context(b, 360, 740, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel.html')
        q.goto(BASIS + 'spel.html?spel=sprongbot&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => document.querySelector('.spb-maak') && !document.querySelector('.spb-maak').hidden", 10000)
        q.click('.spb-start'); wacht(q, "() => " + SB + ".fase === 'speel'", 4000)
        q.click('#spelMenuKnop')
        check(not q.evaluate(KNOP) and not q.evaluate(MENU), 'D gewone levels: geen 🛠️ naast ☰ en niet in het menu')
        q.click('#spelMenuKnop')
        # ── A, B ── de bouwer
        q.reload(); wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => document.querySelector('.spb-maak') && !document.querySelector('.spb-maak').hidden", 10000); q.click('.spb-maak')
        wacht(q, GOED, 6000)
        check(q.evaluate(ALTIJD), 'A gum, hand, ongedaan, opnieuw en ▶ onderaan in beeld (360 breed)')
        q.evaluate("() => { document.querySelector('.lved-tabs').scrollLeft = 9999 }"); q.click('.lved-tab[aria-label="Level"]'); q.wait_for_timeout(400)
        check(q.evaluate(ALTIJD), 'A ook als de balk boven opzij staat en een lade open is')
        q.fill('.lvm-naam', 'Terugbaan')
        if PLAAT: q.screenshot(path=PLAAT + '/484-lade.png')
        q.click('.lved-tab[aria-label="Level"]'); q.wait_for_timeout(200)
        if PLAAT: q.screenshot(path=PLAAT + '/484-bouwer.png')
        q.set_viewport_size({'width': 740, 'height': 360}); q.wait_for_timeout(300)
        check(q.evaluate(ALTIJD) and q.evaluate("() => document.querySelector('.lved-veld').clientHeight") >= 150, 'A liggend ook, en er blijft veld over')
        if PLAAT: q.screenshot(path=PLAAT + '/484-liggend.png')
        q.set_viewport_size({'width': 360, 'height': 740}); q.wait_for_timeout(300)
        KAART = "document.querySelector('.spb').spbMaker.editor.kaart()"
        def tik(tx, ty):
            q.evaluate("([x, y]) => { const e = document.querySelector('.spb').spbMaker.editor, p = e.plekVan(x, y), v = document.querySelector('.lved-veld'), r = v.getBoundingClientRect(); for (const s of ['pointerdown', 'pointerup']) v.dispatchEvent(new PointerEvent(s, { pointerId: 3, pointerType: 'touch', clientX: r.left + p.x, clientY: r.top + p.y, bubbles: true, cancelable: true })) }", [tx, ty])
        vak = lambda tx, ty: q.evaluate("([x, y]) => " + KAART + "[y][x]", [tx, ty])
        tik(5, 6); zet1 = vak(5, 6)
        klik(q, 'Gum'); tik(5, 6); gum = vak(5, 6)
        klik(q, 'Gum'); tik(6, 6); weer = vak(6, 6)
        check(zet1 == '#' and gum == '.' and weer == '#', 'B gum gumt, nog een tik op gum = weer tekenen (%s %s %s)' % (zet1, gum, weer))
        klik(q, 'Schuiven'); tik(7, 6); hand = vak(7, 6); klik(q, 'Schuiven'); tik(7, 6)
        check(hand == '.' and vak(7, 6) == '#', 'B hand tekent niet, nog een tik = weer tekenen')
        klik(q, 'Ongedaan maken'); weg = vak(7, 6); klik(q, 'Opnieuw')
        check(weg == '.' and vak(7, 6) == '#', 'B ongedaan en opnieuw')
        kaart = q.evaluate(KAART)
        # ── C ──
        def speel():
            q.click('.lved-speel')
            return wacht(q, "() => !document.querySelector('.lvm') && " + SB + ".eigen && " + SB + ".fase === 'speel'", 4000)
        zelfde = lambda: wacht(q, "() => document.querySelector('.lvm-naam') && document.querySelector('.lvm-naam').value === 'Terugbaan'", 3000) and q.evaluate(KAART) == kaart
        check(speel() and q.evaluate(KNOP), 'C tijdens het testen: 🛠️ naast ☰')
        check(q.evaluate("() => { const a = document.querySelector('.verder-bouwen').getBoundingClientRect(), m = document.querySelector('#spelMenuKnop').getBoundingClientRect(), t = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2); return a.right <= m.left && t && t.className === 'verder-bouwen' }"), 'C hij staat vrij, naast het menu')
        q.wait_for_timeout(1800)
        if PLAAT: q.screenshot(path=PLAAT + '/484-testen.png')
        q.click('.verder-bouwen')
        check(zelfde() and not q.evaluate(KNOP), 'C één tik: hetzelfde level weer open in de bouwer')
        speel(); q.click('#spelMenuKnop')
        check(q.evaluate(MENU) and 'Verder bouwen' in q.text_content('#spelMenuLijst [data-menu=bouwen]'), 'C in het ☰-menu: 🛠️ Verder bouwen')
        if PLAAT: q.screenshot(path=PLAAT + '/484-menu.png')
        q.click('#spelMenuLijst [data-menu=pauze]'); q.wait_for_timeout(300)
        q.click('#spelMenuKnop'); q.click('#spelMenuLijst [data-menu=bouwen]')
        check(zelfde() and not q.evaluate("() => document.getElementById('spelPauzeLaag').classList.contains('open')"), 'C ook vanuit de pauze: terug in de bouwer, de pauze is weg')
        check(speel(), 'C en daarna weer testen')
        q.wait_for_timeout(300)
        t0 = q.evaluate("() => " + SB + ".w.speler.x"); q.keyboard.down('ArrowRight'); q.wait_for_timeout(500); q.keyboard.up('ArrowRight')
        check(q.evaluate("() => " + SB + ".w.speler.x") > t0 + 0.5, 'C het spel loopt gewoon')
        q.evaluate("() => { const s = " + SB + "; Object.assign(s.w.speler, { x: s.w.lv.deur.x, y: s.w.lv.deur.y }) }")
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden", 4000) and 'Verder bouwen' in q.text_content('.spb-maak'), 'C na afloop staat Verder bouwen nog op het bord')
        ctx.close()
        # ── E ── de gedeelde basis
        ctx = context(b, 360, 740, has_touch=True)
        q = lege_spelpagina(ctx, 'sjabloon')
        start_spel(q, 'sjabloon-platform-ui.js?v=1', {'solo': 'record:7'})
        ST = "document.querySelector('.sjp').sjpStand()"
        wacht(q, "() => document.querySelector('.sjp-maak')", 6000); q.click('.sjp-maak'); wacht(q, GOED, 6000)
        q.click('.lved-tab[aria-label="Level"]'); q.fill('.lvm-naam', 'Basisbaan'); q.wait_for_timeout(400)
        q.click('.lved-speel'); wacht(q, "() => !document.querySelector('.lvm') && " + ST + ".fase === 'speel'", 4000)
        aan = q.evaluate(KNOP)
        if aan: q.click('.verder-bouwen')
        check(aan and wacht(q, "() => document.querySelector('.lvm-naam') && document.querySelector('.lvm-naam').value === 'Basisbaan'", 3000), 'E platformspel op de gedeelde basis: 🛠️ = hetzelfde level weer open')
        q.click('.lvm-dicht'); q.wait_for_timeout(200); q.click('.sjp-start'); q.wait_for_timeout(300)
        check(not q.evaluate(KNOP), 'E in de gewone levels geen 🛠️')
        # ── F ── Studio
        q = lege_spelpagina(ctx, 'studio')
        q.evaluate("() => Promise.all([import('./sjabloon-platform-ui.js?v=1'), import('./levelbewerk.js?v=1')]).then(([m, L]) => { m.speelLevelProef(document.body, { naam: 'Proef', kaart: L.leegLevel(24, 10) }) })")
        wacht(q, "() => document.querySelector('.proefvenster .sjp')", 5000); q.wait_for_timeout(300)
        check('Verder bouwen' in q.text_content('.proefvenster-dicht') and not q.evaluate(KNOP), 'F in Studio: één knop 🛠️ Verder bouwen boven het spel')
        q.click('.proefvenster-dicht')
        check(wacht(q, "() => !document.querySelector('.proefvenster')", 3000), 'F en die brengt je terug')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
