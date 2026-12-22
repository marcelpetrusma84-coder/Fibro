# proef480 (22 dec 2026, Marcel): 🎯 Soort spel in Stekky Studio: van dezelfde knoppen verschillende platformspellen
# (platformsoorten.js, studio-platform-ui.js, sjabloon-platform-ui.js, platformmotor.js).
#  A. acht soorten; kiezen zet de knoppen en het doel klaar, en een leeg level wordt het voorbeeldlevel
#  B. elke soort start met ▶ Uitproberen, met zijn eigen knoppen (die passen) en zijn eigen regels
#  C. klimspel: de deur is op slot tot alle munten weg zijn; één knop: je loopt vanzelf
#  D. wat je al bouwde blijft staan als je van soort wisselt; ➕ Voorbeeldlevel zet er een bij
#  E. los veranderen, en "geen loopknoppen" zet vanzelf lopen aan (en andersom)
# Op de oude versie bestaat 🎯 Soort spel niet (A mislukt).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000001'
FOTO = os.environ.get('FOTO')
def supa(route, u, body):
    if '/rpc/ben_ik_moderator' in u: return route.fulfill(status=200, json=True)
    if '/rest/v1/profiles' in u:
        p = {"id": UID, "username": "marcel", "is_moderator": True}
        return route.fulfill(status=200, json=p if 'vnd.pgrst.object' in (route.request.headers.get('accept') or '') else [p])
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=sessie(UID)['user'])
    return None
C = "document.getElementById('kpStudio').kpConcept()"
W = "document.querySelector('.proefvenster .sjp').sjpStand().w"

def open_studio(q):
    q.goto(BASIS + 'studio.html')
    wacht(q, "() => !document.getElementById('inhoud').classList.contains('verborgen')", 15000)
    q.evaluate("() => { document.getElementById('platformBlok').open = true }")
    wacht(q, "() => document.getElementById('kpStudio').kpKlaar", 10000)
    return q
def speel(q):
    q.click('#kpBouw'); wacht(q, "() => document.querySelector('.kp-vol .lved')", 4000)
    q.click('.kp-vol .lved-speel')
    return wacht(q, "() => document.querySelector('.proefvenster .sjp')?.sjpStand && " + W, 8000)
def stop(q):
    q.click('.proefvenster-dicht'); q.wait_for_timeout(200); q.click('.kp-vol .lved-klaar'); q.wait_for_timeout(200)
# een vinger: soort = pointerdown / pointermove / pointerup, op het midden van een knop
VINGER = """([soort, id, knop, op]) => { const el = document.querySelector('.proefvenster .pk'), k = el.querySelector('[data-knop=' + knop + ']'), r = k.getBoundingClientRect()
  const x = r.left + r.width / 2 + (op ? op[0] : 0) * r.width / 2, y = r.top + r.height / 2 + (op ? op[1] : 0) * r.height / 2
  ;(soort === 'pointerdown' ? k : el).dispatchEvent(new PointerEvent(soort, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' })) }"""
def vinger(q, soort, id_, knop, op=None): q.evaluate(VINGER, [soort, id_, knop, op])
STAND = "() => { const s = " + W + ".speler; return { x: s.x, y: s.y, vx: s.vx, grond: s.opGrond } }"
PAST = """sel => { const d = document.querySelector(sel).getBoundingClientRect(), r = [...document.querySelectorAll(sel + ' .pk-knop')].map(k => k.getBoundingClientRect())
  const binnen = r.every(a => a.left >= d.left - 1 && a.right <= d.right + 1 && a.top >= d.top - 1 && a.bottom <= d.bottom + 1)
  const midden = r.map(a => [a.left + a.width / 2, a.top + a.height / 2, Math.min(a.width, a.height) / 2])
  const los = midden.every((a, i) => midden.every((b, j) => i >= j || Math.hypot(a[0] - b[0], a[1] - b[1]) > (a[2] + b[2]) * 0.9))
  return binnen && los }"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 360, 740, has_touch=True); nep_supabase(ctx, supa); inloggen(ctx, sessie(UID))
        q = open_studio(nieuwe_pagina(ctx, 'studio'))
        # ── A ──
        ids = q.evaluate("() => [...document.querySelectorAll('#kpSoorten [data-soort]')].map(k => k.dataset.soort)")
        check(len(ids) == 8, 'A acht soorten (%s)' % ids)
        q.click('[data-soort=klim]')
        check(q.evaluate("() => { const c = " + C + "; return c.stijl.doel === 'munten' && !c.stijl.dubbel && c.besturing.lopen === 'ladder' && c.levels.length === 1 && c.levels[0].kaart.some(r => r.includes('H')) }"), 'A klimspel: ladderknoppen, alle munten, en het voorbeeldlevel')
        check('alle munten' in q.input_value('#kpRegels') and 'dubbele sprong' not in q.input_value('#kpRegels'), 'A de spelregels kloppen mee')
        if FOTO: q.locator('#kpSoort').screenshot(path=FOTO + '/soort-studio.png')
        # ── B en C ──
        for s in ids:
            q.click('[data-soort=%s]' % s); q.click('#kpVoorbeeld')
            check(speel(q), 'B %s start' % s); q.wait_for_timeout(350)
            check(q.evaluate("() => { const w = " + W + ", c = " + C + "; return document.querySelectorAll('.proefvenster .pk-knop').length > 0 && w.doel === c.stijl.doel && w.auto === c.stijl.auto && w.snel === c.stijl.snel }") and q.evaluate(PAST, '.proefvenster'), 'B %s: eigen knoppen en regels' % s)
            if FOTO: q.screenshot(path=FOTO + '/soort-%s.png' % s)
            if s == 'klim':
                check(q.evaluate("() => !" + W + ".open && document.querySelector('.proefvenster .sjp-score').textContent.includes('🪙 3')"), 'C de deur zit op slot, nog 3 munten')
                q.evaluate("() => { for (const m of " + W + ".munten) m.weg = true }")
                check(wacht(q, "() => " + W + ".open", 1500), 'C alle munten weg: de deur is open')
            if s == 'eenknop': check(q.evaluate(STAND)['vx'] > 0, 'C één knop: je loopt vanzelf')
            stop(q)
        # ── D ──
        q.evaluate("() => { const l = " + C + ".levels; l.splice(1); }")
        q.click('.kp-level'); oud = q.evaluate("() => " + C + ".levels[0].kaart.join('/')")
        q.click('[data-soort=zwaard]')
        check(q.evaluate("() => " + C + ".levels[0].kaart.join('/')") == oud, 'D je eigen level blijft staan')
        q.click('#kpVoorbeeld')
        check(q.evaluate("() => " + C + ".levels.length === 2 && " + C + ".levels[1].naam[0] === 'Voorbeeld Zwaardheld'"), 'D ➕ Voorbeeldlevel erbij')
        # ── E ──
        q.select_option('#kpDoel', index=0); q.select_option('#kpSnel', index=2)
        check(q.evaluate("() => { const s = " + C + ".stijl; return s.doel === 'deur' && s.snel === 1.25 && s.soort === 'zwaard' }"), 'E los veranderen')
        q.click('[data-lopen=geen]'); check(q.evaluate("() => " + C + ".stijl.auto === true"), 'E geen loopknoppen = vanzelf lopen')
        q.select_option('#kpAuto', index=0); check(q.evaluate("() => " + C + ".besturing.lopen === 'rond'"), 'E niet vanzelf lopen = weer loopknoppen')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
klaar()
