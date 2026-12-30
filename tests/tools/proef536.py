# proef536.py (31 dec 2026) - inloggen op een leeg tweede toestel (Marcel: 'mijn home op mijn pc is helemaal leeg').
#   A. Bram krijgt de Home van Marcel van zijn telefoon (indeling, quote)
#   B. daarna logt Marcel in op een lege pc: ze maken verbinding, de pc krijgt het profiel van Bram, maar bij Bram blijft
#      alles van Marcel staan (vroeger verdwenen de indeling en de quote)
#   C. ook met een spel uit de Store op de pc blijft het bij Bram heel
#   D. Home op de pc legt uit dat je Home op je andere toestel staat, met een knop naar de QR-code; ook in het Engels
#   E. Profiel > Opslaan vraagt eerst; nee = niets veranderd, ja = dit is je nieuwe Home
#   python3 -I tests/tools/proef536.py [_site]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from proeftwee import *
from playwright.sync_api import sync_playwright
W = lambda *ids: json.dumps([{'id': i, 'icon': '✍', 'titel': i, 'aan': True, 'volgorde': n, 'w': 4, 'h': 1} for n, i in enumerate(ids)])
L = 'fibro_widgets_profiel_'
LEES = """async van => { const db = await new Promise(ok => { const r = indexedDB.open('FibroDB', 2); r.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('fotos')) d.createObjectStore('fotos', { keyPath: 'id' }) }; r.onsuccess = () => ok(r.result) })
  const get = id => new Promise(k => { const q = db.transaction('fotos').objectStore('fotos').get(id); q.onsuccess = () => k(q.result || null); q.onerror = () => k(null) })
  const l = await get('vriend_' + van + '_layout'), w = await get('vriend_' + van + '_quote'); db.close()
  return { indeling: l ? JSON.parse(l.data).map(x => x.id) : null, quote: w ? JSON.parse(w.data).tekst : null } }"""
def tot(q, fn, sec):
    t = time.time()
    while time.time() - t < sec:
        r = fn()
        if r: return r
        q.wait_for_timeout(500)
    return fn()
def open_opnieuw(b_, adres):
    # Bram opnieuw: de rust van 10 minuten na een sync overslaan
    b_.evaluate("() => { for (const k of Object.keys(localStorage)) if (/klaar|postbus_klok|rust|slot/.test(k) && k.startsWith('fibro_')) localStorage.removeItem(k) }")
    b_.goto(BASIS + adres)

with sync_playwright() as p:
    br = browser(p); sl = {}
    cm, m = toestel(br, MARCEL, sl, {L + MARCEL: W('quote', 'gastenboek'), 'quote_' + MARCEL: json.dumps({'tekst': 'Van mijn telefoon', 'grootte': 16})})
    cb, b = toestel(br, BRAM, sl, {L + BRAM: W('mood')})
    m.goto(BASIS + 'vrienden.html'); b.goto(BASIS + 'vrienden.html')
    r = tot(b, lambda: (lambda x: x if x['indeling'] and x['quote'] else None)(b.evaluate(LEES, MARCEL)), 45)
    GOED = {'indeling': ['quote', 'gastenboek'], 'quote': 'Van mijn telefoon'}
    check(r == GOED, 'A Bram heeft de Home van Marcel, van zijn telefoon (%s)' % r)
    m.wait_for_timeout(1500); cm.close()

    # ── B: een lege pc, zonder sleutel ──
    def pc(extra=None, taal='nl'):
        ctx, q = toestel(br, MARCEL, dict(sl), extra, viewport={'width': 1200, 'height': 800})
        q.evaluate("([u, t]) => { localStorage.removeItem('fibro_privkey_' + u); localStorage.setItem('fibro_taal', t) }", [MARCEL, taal]); return ctx, q
    def samen(q, sec=45):
        open_opnieuw(b, 'vrienden.html'); q.goto(BASIS + 'vrienden.html')
        ok = tot(q, lambda: (q.evaluate(LEES, BRAM)['indeling'] or None), sec); q.wait_for_timeout(5000); return ok
    cp, q = pc()
    ok = samen(q)
    check(ok == ['mood'], 'B de lege pc maakt verbinding en krijgt het profiel van Bram (%s)' % ok)
    r = b.evaluate(LEES, MARCEL)
    check(r == GOED, 'B bij Bram blijft de Home van Marcel staan (%s)' % r)

    # ── C: een spel uit de Store erbij ──
    q.evaluate("([k, w]) => localStorage.setItem(k, w)", [L + MARCEL, W('spel_pesten')])
    q.evaluate("u => { for (const k of Object.keys(localStorage)) if (/klaar|rust|slot/.test(k) && k.startsWith('fibro_')) localStorage.removeItem(k) }", MARCEL)
    open_opnieuw(b, 'vrienden.html'); q.goto(BASIS + 'vrienden.html'); q.wait_for_timeout(14000)
    r = b.evaluate(LEES, MARCEL)
    check(r == GOED, 'C ook met een spel op de pc blijft het bij Bram heel (%s)' % r)
    cp.close(); cb.close()

    # ── D: wat je op Home ziet ──
    cp, q = pc(); q.goto(BASIS + 'index.html')
    ok = wacht(q, "() => !!document.getElementById('leegHome')", 15000)
    t = q.evaluate("() => document.getElementById('leegHome')?.innerText || ''")
    check(ok and 'andere toestel' in t and 'niets weg' in t and 'Geen widgets actief' not in q.evaluate('() => document.body.innerText'), 'D uitleg op een lege Home')
    q.wait_for_timeout(2500); check('Hoe heet je' not in q.evaluate('() => document.body.innerText'), 'D geen vraag naar je naam eroverheen')
    check(q.evaluate("() => { const b = document.getElementById('leegKoppelen'); return !!b && b.getBoundingClientRect().height >= 44 && document.documentElement.scrollWidth <= innerWidth }"), 'D knop om te koppelen, groot genoeg')
    q.click('#leegKoppelen')
    ok = wacht(q, "() => /login\\.html/.test(location.href) && !!document.getElementById('koppelDit')", 15000)
    check(ok, 'D de knop gaat naar de inlogpagina, meteen met de QR-code')
    cp.close()
    cp, q = pc(taal='en'); q.goto(BASIS + 'index.html'); wacht(q, "() => !!document.getElementById('leegHome')", 15000)
    t = q.evaluate("() => document.getElementById('leegHome')?.innerText || ''")
    check('Your Home is on your other device' in t and 'toestel' not in t, 'D Engels'); cp.close()

    # ── E: Opslaan op Profiel vraagt eerst ──
    cp, _ = pc(); q = cp.new_page(); vragen = []
    antwoord = {'ja': False}
    q.on('pageerror', lambda e: fouten.append('profiel: ' + str(e)[:200]))
    q.on('dialog', lambda d: (vragen.append(d.message), d.accept() if antwoord['ja'] else d.dismiss()))
    q.goto(BASIS + 'profiel.html'); wacht(q, "() => /marcel/i.test(document.getElementById('usernameWeergave')?.textContent || '')", 15000); q.wait_for_timeout(2500)
    q.evaluate('() => window.slaAllesOp()'); q.wait_for_timeout(800)
    check(len(vragen) == 1 and 'andere toestel' in vragen[0] and q.evaluate("k => localStorage.getItem(k)", L + MARCEL) is None, 'E nee: niets opgeslagen')
    antwoord['ja'] = True; q.evaluate('() => window.slaAllesOp()'); q.wait_for_timeout(2000)
    check(bool(q.evaluate("k => localStorage.getItem(k)", L + MARCEL)) and q.evaluate("u => localStorage.getItem('fibro_tweede_toestel_' + u)", MARCEL) is None, 'E ja: dit is nu je Home')
    q.evaluate('() => window.slaAllesOp()'); q.wait_for_timeout(800)
    check(len(vragen) == 2, 'E daarna vraagt hij het niet meer')
    cp.close(); br.close()
klaar()
