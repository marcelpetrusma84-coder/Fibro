# proef427 (11 dec 2026, Marcel): de startpagina klaar voor nieuwe bezoekers (login.html, startpagina.js/.css).
#  A. telefoon (390 px): onder de uitleg twee knoppen, nog vóór het inlogvak: "Stekky installeren" (21 dec 2026, in plaats van "Nu registreren"),
#     "Bekijk Stekky eerst" gaat naar de Profiel Showcase
#  B. de demo's: Dammen, Vier op een rij en Boter-kaas-en-eieren heten Nederlands (in het Engels: Draughts, Four in a Row,
#     Tic-Tac-Toe); onder de demo's de zin over speelgeld
#  C. onderaan: Privacy (privacy.html, de privacyverklaring, sinds 17 dec 2026) en Contact (over.html#contact)
#  D. de Profiel Showcase: bovenin elk telefoontje een donkere statusbalk over de Home heen
#  F. smalle telefoon (360 px): het tabblad Registreren breekt niet af
#  E. computer (1366 px): alleen Stekky installeren (het inlogvak staat er al naast)
# Op de oude versie mislukt A al (geen knoppen).
# python3 -I proef427.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


def open_start(b, breed=390, hoog=844, taal='nl'):
    ctx = context(b, breed=breed, hoog=hoog, has_touch=breed < 600)
    nep_supabase(ctx, lambda r, u, body: None)
    inloggen(ctx, None, taal=taal)
    pg = nieuwe_pagina(ctx, 'start427-%d-%s' % (breed, taal))
    pg.goto(BASIS + 'login.html')
    wacht(pg, "() => document.querySelectorAll('.l-menubalk span').length === 20", 8000)
    return pg


def demo_namen(pg):
    pg.evaluate("() => document.getElementById('demos').scrollIntoView()")
    wacht(pg, "() => document.querySelectorAll('.l-demo').length > 15", 12000)
    return pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('.l-demo')].map(k => [k.dataset.spel, k.querySelector('.l-demonaam').textContent]))")


with sync_playwright() as p:
    b = browser(p)

    # ── A ── telefoon: twee knoppen bovenaan
    pg = open_start(b)
    wacht(pg, "() => !document.getElementById('installeerVak').hidden", 4000)
    k = pg.evaluate("""() => [...document.querySelectorAll('.l-heldknop')].map(a => { const r = a.getBoundingClientRect()
      return [a.textContent.trim(), Math.round(r.top), Math.round(r.height), a.offsetParent !== null] })""")
    vak = pg.evaluate("() => Math.round(document.querySelector('.card').getBoundingClientRect().top)")
    check(len(k) == 2 and [x[0] for x in k] == ['📲 Stekky installeren', 'Bekijk Stekky eerst'], 'A: twee knoppen (%s)' % k)
    check(all(x[3] and x[2] >= 44 and x[1] < vak and x[1] + x[2] < 844 for x in k), 'A: groot, in beeld en boven het inlogvak (%s, vak %s)' % (k, vak))
    pg.click('.l-heldknop >> text=Bekijk Stekky eerst')
    check(wacht(pg, "() => Math.abs(document.getElementById('showcase').getBoundingClientRect().top) < 90", 4000), 'A: Bekijk Stekky eerst gaat naar de Profiel Showcase')
    pg.evaluate("() => scrollTo(0, 0)")
    check(all(vak - x[1] - x[2] >= 36 for x in k), 'A: genoeg ruimte tussen de knoppen en het inlogvak (%s, vak %s)' % (k, vak))
    pg.click('.tab >> text=Registreren')
    check(wacht(pg, "() => document.getElementById('panel-registreren').classList.contains('active')", 2000), 'A: het tabblad Registreren vlak onder de knoppen')

    # ── D ── statusbalk boven de Homes
    s = pg.evaluate("() => { const c = getComputedStyle(document.querySelector('.l-telefoons .l-toestel'), '::after'); return [c.content, c.zIndex, c.backgroundImage.slice(0, 15)] }")
    check(s[0] != 'none' and s[1] == '2' and s[2].startswith('linear-gradient'), 'D: donkere statusbalk bovenin de telefoontjes (%s)' % s)

    # ── B ── Nederlandse namen en speelgeld
    n = demo_namen(pg)
    check(n.get('dammen') == 'Dammen' and n.get('vieroprij') == 'Vier op een rij' and n.get('botkaaseiren') == 'Boter-kaas-en-eieren',
          'B: Nederlandse namen (%s)' % {k: n.get(k) for k in ('dammen', 'vieroprij', 'botkaaseiren')})
    t = pg.evaluate("() => document.querySelector('.l-speelgeld')?.textContent || ''")
    check('speelgeld' in t and 'geen echt geld' in t, 'B: de zin over speelgeld (%r)' % t[:60])

    # ── C ── Privacy en Contact onderaan
    l = pg.evaluate("() => [...document.querySelectorAll('.l-voet a')].map(a => [a.textContent, a.getAttribute('href')])")
    check(['Privacy', 'privacy.html'] in l and ['Contact', 'over.html#contact'] in l, 'C: Privacy en Contact onderaan (%s)' % l)
    pg.goto(BASIS + 'privacy.html')
    check(wacht(pg, "() => (document.querySelector('h2')?.textContent || '').includes('Privacy')", 4000), 'C: privacy.html is de privacyverklaring')
    pg.context.close()

    # ── B (Engels) ──
    pg = open_start(b, taal='en')
    n = demo_namen(pg)
    check(n.get('dammen') == 'Draughts' and n.get('vieroprij') == 'Four in a Row', 'B: in het Engels Engelse namen (%s)' % {k: n.get(k) for k in ('dammen', 'vieroprij')})
    check('play money' in pg.evaluate("() => document.querySelector('.l-speelgeld').textContent"), 'B: speelgeld in het Engels')
    check(pg.evaluate("() => document.querySelectorAll('.l-heldknop')[1].textContent.trim()") == 'Take a look first', 'A: de knop in het Engels')
    pg.context.close()

    # ── F ── smalle telefoon: "Registreren" op één regel
    pg = open_start(b, 360, 740)
    check(pg.evaluate("() => { const t = [...document.querySelectorAll('.tabs .tab')]; return t.every(k => k.scrollWidth <= k.clientWidth && k.getBoundingClientRect().height < 50) }"), 'F: de tabbladen passen op één regel op 360 breed')
    pg.context.close()

    # ── E ── computer
    pg = open_start(b, 1366, 860)
    check(pg.evaluate("() => document.querySelector('.l-eerst').offsetParent === null && !document.querySelector('.l-heldknoppen [data-naar-registreren]')"), 'E: op de computer alleen Stekky installeren')
    pg.context.close()
    b.close()

klaar()
