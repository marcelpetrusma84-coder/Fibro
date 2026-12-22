# proef448 (16 dec 2026, Marcel): 🛠️ Bouw je eigen level in Sprongbot (levelmaker.js, leveleditor.js, levelbewerk.js).
#  A. op het startscherm de knop 🛠️; die opent je eigen levels met de editor (een nieuw level staat al klaar)
#  B. een nieuw level klopt meteen: ✅ de deur is te halen
#  C. tekenen door met je vinger te slepen (muur), en ↶ maakt het ongedaan
#  D. met de gum de deur weg = een melding; ↶ zet hem terug
#  E. twee vingers tekenen niet (dan schuif en zoom je)
#  F. ↔ maakt het level breder, en de naam en het level worden vanzelf bewaard (op het toestel)
#  G. ▶ Uitproberen: je speelt je eigen level; bij de deur "Gehaald!", en het telt niet voor het scorebord
#  H. 🛠️ Verder bouwen opent hetzelfde level; ✕ Terug = het gewone startscherm, en Start = de gewone levels
#  I. op de computer: rechtermuisknop = gummen
#  J. (17 dec 2026) schermvullend, met de paarse balk bovenaan; een groep opent een lade met alleen zijn stenen, en een
#     steen kiezen sluit de lade
#  K. geen paginafouten
# Op de oude versie mislukt alles (er was geen leveleditor).
# python3 -I proef448.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

STAND = "document.querySelector('.spb').spbStand()"
KAART = "document.querySelector('.spb').spbMaker.editor.kaart()"
def tel(q, teken): return q.evaluate("() => " + KAART + ".join('').split(" + repr(teken) + ").length - 1")
def vinger(q, soort, id, x, y, knop=0, type_='touch'):
    q.evaluate("""([soort, id, x, y, knop, type]) => { const v = document.querySelector('.lved-veld'), r = v.getBoundingClientRect()
        v.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: type, button: knop, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: soort === 'pointerup' ? 0 : 1 })) }""", [soort, id, x, y, knop, type_])
def sleep(q, id, x0, x1, y):
    vinger(q, 'pointerdown', id, x0, y)
    for x in range(x0, x1 + 1, 8): vinger(q, 'pointermove', id, x, y)
    vinger(q, 'pointerup', id, x1, y)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 360, 740, has_touch=True)
        q = lege_spelpagina(ctx, 'sprongbot')
        start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
        # ── A ──
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-maak').textContent.includes('🛠')", 8000), 'A startscherm met 🛠️')
        q.click('.spb-maak')
        check(wacht(q, "() => document.querySelector('.lvm') && document.querySelectorAll('.lved-item').length === 15 && document.querySelectorAll('.lved .lved-tab').length >= 13 && document.querySelectorAll('.lved-onder .lved-tab').length === 4 && document.querySelectorAll('.lvm-lijst option').length === 1", 3000),
              'A de builder: de paarse balk, 15 stenen en objecten (18 dec 2026: met de nieuwe stenen), en een nieuw level')
        # ── J ──
        check(q.evaluate("() => { const r = document.querySelector('.lvm').getBoundingClientRect(), n = document.querySelector('.lved-nav').getBoundingClientRect(); return r.top <= 1 && r.left <= 1 && r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && n.top < 40 }"), 'J schermvullend, de paarse balk bovenaan')
        q.click('.lved-tab[data-groep="vijanden"]')
        check(q.evaluate("() => !document.querySelector('.lved-la').hidden && [...document.querySelectorAll('.lved-item')].filter(k => !k.hidden).map(k => k.dataset.teken).join() === 'x'"), 'J Vijanden: alleen de vijand in de lade')
        q.click('.lved-item[data-teken="x"]')
        check(q.evaluate("() => document.querySelector('.lved-la').hidden && document.querySelector('.lved-keuze span').textContent.length > 0"), 'J kiezen sluit de lade, en onderin staat wat je tekent')
        # ── B ──
        check(wacht(q, "() => document.querySelector('.lved').dataset.status === 'goed' && document.querySelector('.lved-status').textContent.includes('✅')", 5000), 'B een nieuw level klopt meteen')
        # ── C ──
        muren = tel(q, '#')
        q.click('.lved-tab[data-groep="blokken"]'); q.click('.lved-item[data-teken="#"]')
        h = q.evaluate("() => document.querySelector('.lved-veld').getBoundingClientRect().height")
        sleep(q, 1, 40, 300, int(h * 0.45))
        nu = tel(q, '#')
        check(nu >= muren + 5, 'C slepen = een rij muur (%d -> %d)' % (muren, nu))
        q.click('.lved-acties button[aria-label="Ongedaan maken"]')
        check(tel(q, '#') == muren, 'C ↶ maakt de hele streek in één keer ongedaan')
        # ── D ── het begin weggummen (dat staat links, dus in beeld)
        q.click('.lved-tab[aria-label="Gum"]')
        pl = q.evaluate("() => { const k = " + KAART + ", y = k.findIndex(r => r.includes('S')); return document.querySelector('.spb').spbMaker.editor.plekVan(k[y].indexOf('S'), y) }")
        vinger(q, 'pointerdown', 2, pl['x'], pl['y']); vinger(q, 'pointerup', 2, pl['x'], pl['y'])
        check(wacht(q, "() => document.querySelector('.lved').dataset.status === 'fout' && " + KAART + ".join('').indexOf('S') < 0", 3000), 'D zonder begin: een melding (%s)' % q.evaluate("() => document.querySelector('.lved-status').textContent"))
        q.click('.lved-acties button[aria-label="Ongedaan maken"]')
        check(tel(q, 'S') == 1 and wacht(q, "() => document.querySelector('.lved').dataset.status === 'goed'", 4000), 'D ↶ zet het begin terug')
        # ── E ──
        q.click('.lved-tab[data-groep="blokken"]'); q.click('.lved-item[data-teken="#"]')
        voor = q.evaluate("() => " + KAART + ".join('')")
        vinger(q, 'pointerdown', 5, 100, 200); vinger(q, 'pointerdown', 6, 200, 260)
        for d in range(0, 60, 10): vinger(q, 'pointermove', 5, 100 - d, 200); vinger(q, 'pointermove', 6, 200 + d, 260 + d)
        vinger(q, 'pointerup', 5, 40, 200); vinger(q, 'pointerup', 6, 260, 320)
        check(q.evaluate("() => " + KAART + ".join('')") == voor, 'E twee vingers tekenen niet')
        # ── F ──
        b0 = q.evaluate("() => " + KAART + "[0].length")
        q.click('.lved-tab[aria-label="Level"]')
        q.click('.lved-acties button[aria-label="Breedte +"]')
        check(q.evaluate("() => " + KAART + "[0].length") == b0 + 5 and q.text_content('.lved-maat span').strip() == '↔ %d' % (b0 + 5), 'F ↔ + = 5 breder')
        q.fill('.lvm-naam', 'Proefbaan')
        check(wacht(q, "() => { try { const l = JSON.parse(localStorage.getItem('fibro_sprongbot_eigen')); return l.length === 1 && l[0].naam === 'Proefbaan' && l[0].kaart[0].length === " + str(b0 + 5) + " } catch (e) { return false } }", 3000),
              'F naam en level vanzelf bewaard')
        # ── G ──
        q.click('.lved-speel')
        check(wacht(q, "() => !document.querySelector('.lvm') && " + STAND + ".eigen && document.querySelector('.spb-bord').hidden && document.querySelector('.spb-level').textContent.includes('Proefbaan')", 3000), 'G ▶ Uitproberen: je eigen level')
        q.wait_for_timeout(300)
        q.evaluate("() => { const s = " + STAND + "; Object.assign(s.w.speler, { x: s.w.lv.deur.x, y: s.w.lv.deur.y }) }")
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-bord h2').textContent.includes('Gehaald') && document.querySelector('.spb-start').textContent.includes('Nog een keer')", 4000), 'G bij de deur: Gehaald!')
        check(q.evaluate("() => (window.__scores || []).length") == 0, 'G telt niet voor het scorebord')
        # ── H ──
        check(q.text_content('.spb-maak').find('Verder bouwen') >= 0, 'H knop Verder bouwen')
        q.click('.spb-maak')
        check(wacht(q, "() => document.querySelector('.lvm-naam') && document.querySelector('.lvm-naam').value === 'Proefbaan'", 3000), 'H hetzelfde level weer open')
        q.click('.lvm-dicht')
        check(wacht(q, "() => !document.querySelector('.lvm') && !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-start').textContent.includes('Start')", 3000), 'H ✕ Terug = het gewone startscherm')
        q.click('.spb-start')
        check(wacht(q, "() => " + STAND + ".fase === 'speel' && !" + STAND + ".eigen && document.querySelector('.spb-bord').hidden", 3000), 'H Start = de gewone levels')
        # ── I ── pc
        ctx2 = context(b, 1280, 800)
        q2 = lege_spelpagina(ctx2, 'pc')
        start_spel(q2, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
        wacht(q2, "() => !document.querySelector('.spb-bord').hidden", 6000); q2.click('.spb-maak')
        wacht(q2, "() => document.querySelector('.lved').dataset.status === 'goed'", 5000)
        muren = tel(q2, '#')
        r = q2.evaluate("() => { const r = document.querySelector('.lved-veld').getBoundingClientRect(), ed = document.querySelector('.spb').spbMaker.editor, k = ed.kaart(); return [r.left, r.top, ed.plekVan(4, k.length - 1), ed.plekVan(12, k.length - 1)] }")
        q2.mouse.move(r[0] + r[2]['x'], r[1] + r[2]['y']); q2.mouse.down(button='right')
        q2.mouse.move(r[0] + r[3]['x'], r[1] + r[3]['y'], steps=20); q2.mouse.up(button='right')
        check(tel(q2, '#') < muren, 'I rechtermuisknop = gummen (%d -> %d)' % (muren, tel(q2, '#')))
        ctx.close(); ctx2.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
