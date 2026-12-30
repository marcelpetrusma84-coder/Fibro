# proef531 (30 dec 2026, Marcel): de uitleg in stappen van OpenDuelyst en Tanks of Freedom (stapuitleg.js, duelyst-les.js,
# tanks-les.js). Op de oude versie mislukt alles. Voor elk spel, op een telefoon van 360 px breed:
#  A. de knop 🎓 staat bovenaan het startscherm; wie steeds in de gele ring tikt (of op Verder), haalt het einde en wint
#  B. een verkeerde zet mag niet: het kaartje schudt en de stap blijft
#  C. wegklikken en verdergaan bij dezelfde stap, ook na het spel sluiten; in ⚙️ opnieuw beginnen en stoppen
#  D. je echte potje blijft bewaard, en de uitleg telt niet voor het scorebord
#  E. klaar: de knop staat onderaan als "Uitleg opnieuw"; Engels; niet online
# python3 -I proef531.py <map> [map voor schermfoto's]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
FOTO = sys.argv[2] if len(sys.argv) > 2 else None
SPELLEN = {
    'duelyst': dict(ui='duelyst-ui.js', laag='.du-laag', menu='.du-menu', einde='.du-einde', m=9, potje='fibro_duelyst_potje', les='fibro_duelyst_uitleg',
                    echt="() => { window.__duelyst.nieuw({ legers: [1, 2], niveau: 'makkelijk', computer: [false, true], zaad: 3 }) }"),
    'tanks': dict(ui='tanks-ui.js', laag='.tk-laag', menu='.tk-menu', einde='.tk-einde', m=11, potje='fibro_tanks_potje', les='fibro_tanks_uitleg',
                  echt="() => { window.__tanks.nieuw(0, 'makkelijk') }"),
}
NR = "() => { const k = document.querySelector('.su-kaart small'); return k ? +k.textContent.match(/\\d+/)[0] : 0 }"
RING = "() => { const r = document.querySelector('.su-ring'); if (!r || r.style.display !== 'block') return null; const b = r.getBoundingClientRect(), a = [b.left + b.width / 2, b.top + b.height / 2]; const v = window.__vorig || []; window.__vorig = a; return Math.hypot(a[0] - v[0], a[1] - v[1]) < 1 ? a : null }"
KLAAR = "() => window.__%s.uitleg.klaarVoorZet()"

def open_spel(ctx, n, taal='nl', **o):
    if taal == 'en':   # met Engels haalt taal.js de lege pagina weg; daarom via de echte spelpagina
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, n); q.goto(BASIS + 'spel.html?spel=%s&demo=1' % n); wacht(q, "() => !!document.getElementById('startKnop')"); q.click('#startKnop'); wacht(q, "() => !!window.__%s" % n, 15000); return q
    q = lege_spelpagina(ctx, n, taal); q.evaluate("() => { window.__duelystSnel = true; window.__uit = []; window.fibroSoloUitslag = (...a) => window.__uit.push(a) }")
    start_spel(q, SPELLEN[n]['ui'], o); wacht(q, "() => !!window.__%s" % n, 15000); return q
def laagtekst(q, n): return q.evaluate("s => { const l = document.querySelector(s); return getComputedStyle(l).display === 'none' ? '' : l.innerText }", SPELLEN[n]['laag'])
def ring(q):
    for _ in range(80):
        p = q.evaluate(RING)
        if p: return p
        q.wait_for_timeout(100)
def stap(q, n):
    """doe één stap zoals een speler: Verder, of steeds tikken waar de ring staat"""
    wacht(q, KLAAR % n, 20000); nr = q.evaluate(NR)
    if FOTO: ring(q) if nr > 1 else q.wait_for_timeout(900); q.screenshot(path='%s/%s-%02d.png' % (FOTO, n, nr))
    if q.locator('.su-verder').is_visible(): q.locator('.su-verder').click()
    else:
        for _ in range(3):
            if q.evaluate(NR) != nr or not q.evaluate(KLAAR % n): break
            p = ring(q)
            if not p: break
            q.mouse.click(*p); q.wait_for_timeout(120)
    return wacht(q, "() => (%s)() !== %d && (!document.querySelector('.su-kaart') || window.__%s.uitleg.klaarVoorZet())" % (NR, nr, n), 25000)

try:
    with sync_playwright() as p:
        b = browser(p)
        for n, s in SPELLEN.items():
            ctx = context(b, 360, 640, has_touch=True); q = open_spel(ctx, n)
            # ── D ── eerst een echt potje
            q.evaluate(s['echt'])
            if n == 'duelyst': q.locator('.du-laag button[data-keus=houden]').click()
            wacht(q, "() => !!localStorage.getItem('%s')" % s['potje']); echt = q.evaluate("k => localStorage.getItem(k)", s['potje']); q.close(); q = open_spel(ctx, n)
            # ── A ──
            knoppen = q.locator(s['laag'] + ' .rij button'); check(knoppen.first.get_attribute('data-keus') == 'uitleg' and 'Leer het spel' in knoppen.first.inner_text(), 'A %s: Leer het spel staat bovenaan' % n)
            knoppen.first.click(); check(wacht(q, KLAAR % n, 20000) and q.evaluate(NR) == 1, 'A %s: stap 1' % n)
            check(stap(q, n) and q.evaluate(NR) == 2, 'A %s: Verder gaat naar stap 2' % n)
            # ── B ──
            q.locator(s['einde']).click(); q.wait_for_timeout(100)
            check(q.evaluate(NR) == 2 and q.evaluate("() => document.querySelector('.su-kaart').classList.contains('nee')"), 'B %s: een andere zet mag nu niet, het kaartje schudt' % n)
            check(stap(q, n) and stap(q, n) and q.evaluate(NR) == 4, 'A %s: twee zetten waar de ring staat' % n)
            # ── C ──
            stand = q.evaluate("n => JSON.stringify(window['__' + n].spel().eenheden.map(e => [e.id, e.x, e.y]))", n)
            q.locator('.su-x').click(); check('ga verder' in laagtekst(q, n) and 'Stap 4 van %d' % s['m'] in laagtekst(q, n), 'C %s: weggeklikt, het startscherm weet stap 4' % n)
            q.close(); q = open_spel(ctx, n); q.locator(s['laag'] + ' [data-keus=uitleg]').click(); wacht(q, KLAAR % n, 20000)
            check(q.evaluate(NR) == 4 and q.evaluate("n => JSON.stringify(window['__' + n].spel().eenheden.map(e => [e.id, e.x, e.y]))", n) == stand, 'C %s: verder bij stap 4, met dezelfde stand' % n)
            q.locator(s['menu']).click(); q.locator(s['laag'] + ' [data-keus=opnieuw]').click(); wacht(q, KLAAR % n, 20000); check(q.evaluate(NR) == 1, 'C %s: ⚙️ > opnieuw begint bij stap 1' % n)
            q.locator(s['menu']).click(); q.locator(s['laag'] + ' [data-keus=stop]').click(); check(q.locator('.su-kaart').count() == 0 and 'Uitleg' in laagtekst(q, n), 'C %s: ⚙️ > stoppen' % n)
            q.locator(s['laag'] + ' [data-keus=uitleg]').click()
            # ── A ── helemaal tot het eind
            gedaan = 0
            for _ in range(s['m']):
                if not stap(q, n): break
                gedaan += 1
            check(gedaan == s['m'] and wacht(q, "() => document.querySelector('%s').innerText.includes('Uitleg klaar!')" % s['laag'], 8000), 'A %s: de hele uitleg gehaald (%d van %d stappen)' % (n, gedaan, s['m']))
            if FOTO: q.screenshot(path='%s/%s-99.png' % (FOTO, n))
            check(q.evaluate("n => window['__' + n].spel().winnaar", n) == 0 and q.evaluate("() => window.__uit.length") == 0, 'D %s: gewonnen, maar niet op het scorebord' % n)
            check(q.evaluate("k => localStorage.getItem(k)", s['potje']) == echt, 'D %s: je echte potje is niet veranderd' % n)
            # ── E ──
            q.locator(s['laag'] + ' [data-keus=echt]').click(); k = q.locator(s['laag'] + ' .rij button').last
            check('Uitleg opnieuw' in k.inner_text() and q.locator(s['laag'] + ' [data-keus=verder]').count() == 1, 'E %s: daarna staat hij onderaan, en Verder spelen kan nog' % n)
            q.locator(s['laag'] + ' [data-keus=verder]').click(); check(wacht(q, "() => window.__%s.spel() && !window.__%s.spel().les" % (n, n)) and q.locator('.su-kaart').count() == 0, 'E %s: je echte potje speelt gewoon verder' % n); q.close()
            q = open_spel(ctx, n, kanaal=[1, 'k531' + n], benIkSpeler1=True, vriendNaam='Tijn'); check(q.locator('[data-keus=uitleg]').count() == 0, 'E %s: niet in een online potje' % n); q.close()
            q = open_spel(ctx, n, 'en'); q.locator(s['laag'] + ' [data-keus=uitleg]').click(); wacht(q, KLAAR % n, 20000)
            t = ''
            for _ in range(3): t += q.locator('.su-kaart').inner_text(); stap(q, n)
            check('Step 1 of' in t and 'Next' in t and not any(w in t for w in (' je ', 'Tik ', 'Jij')), 'E %s: Engels' % n); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
