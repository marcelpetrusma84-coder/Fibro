# proef396 (5 dec 2026, Marcel): Geomon - het geluid op de iPhone (geluidmaker.js v2).
# Een iPhone zet het geluid alleen aan tijdens een tik, zet het op 'interrupted' na een telefoontje of melding, en
# is stil als het schuifje op stil staat. Dat doen we hier na met een nep-AudioContext en een nep-audioSession.
#  A. de geluiden staan al klaar als de widget er staat (niet pas na het eerste geluidje)
#  B. bij de tik op Vechten gaat al het geluid open ('running'), en het gevecht vraagt 'afspelen' (ook op stil)
#  C. na een onderbreking ('interrupted') gaat het geluid bij de volgende tik weer aan
#  D. na het gevecht weer gewoon ('auto')
# Op de oude versie mislukt B (het geluid van de gevechten bleef 'interrupted').
# python3 -I proef396.py <map>
NEP_IPHONE = """(() => {
  const Echt = window.AudioContext || window.webkitAudioContext
  if (!Echt) return
  window.__ac = []
  class Nep extends Echt {
    constructor(...a) { super(...a); this.__st = 'interrupted'; window.__ac.push(this) }
    get state() { return this.__st }
    resume() { if (navigator.userActivation && navigator.userActivation.isActive) this.__st = 'running'; return Promise.resolve() }
  }
  window.AudioContext = Nep; window.webkitAudioContext = Nep
  const sessie = { _t: 'auto', get type() { return this._t }, set type(v) { this._t = v; (window.__sessie ||= []).push(v) } }
  Object.defineProperty(Navigator.prototype, 'audioSession', { configurable: true, get() { return sessie } })
})()"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000396'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def stand(tas=None):
    return {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 12, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 90, 'schoon': 90}],
            'actief': 'k1', 'vrij': False, 'radar': True, 'tas': tas or {}}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, st, taal='nl'):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    ctx.add_init_script(NEP_IPHONE)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    return pg


def ontmoet(pg, toeval):
    pg.evaluate('r => { Math.random = () => r }', toeval)
    pg.click('.gmw-test')
    return wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000)


KLAAR_VOOR_BEURT = "() => { const b = document.querySelector('.gmg-knop[data-aanval]'); return !!document.querySelector('.gmo')?.dataset.uitslag || (b && !b.disabled) }"


def vecht_tot_einde(pg, aanval, max_beurten=30):
    for _ in range(max_beurten):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        wacht(pg, KLAAR_VOOR_BEURT, 8000)
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        pg.click('.gmg-knop[data-aanval=%s]' % aanval)
    wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag", 8000)
    return pg.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag || ''")



STATEN = "() => (window.__ac || []).map(a => a.state)"
ALLES_AAN = "() => (window.__ac || []).length > 0 && window.__ac.every(a => a.state === 'running')"
SESSIE = "() => navigator.audioSession.type"

with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b, 'A', stand())

    # ── A ── alvast geladen
    check(wacht(pg, "() => performance.getEntriesByType('resource').some(r => r.name.includes('kaartspel-hulp.js')) && performance.getEntriesByType('resource').some(r => r.name.includes('koningsjacht-geluid.js'))", 8000),
          'A: de geluiden van Geomon staan al klaar als de widget er staat')

    # ── B ── een wilde geomon, dan Vechten
    ontmoet(pg, 0.5)
    pg.wait_for_timeout(600)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 6000)
    pg.click('.gmg-knop[data-aanval]', force=True)
    pg.wait_for_timeout(400)
    check(wacht(pg, ALLES_AAN, 3000), 'B: na de tik staat al het geluid open (%s)' % pg.evaluate(STATEN))
    check(pg.evaluate(SESSIE) == 'playback', 'B: het gevecht vraagt "afspelen", ook als de iPhone op stil staat (%s)' % pg.evaluate(SESSIE))

    # ── C ── een telefoontje: alles 'interrupted'
    pg.evaluate("() => window.__ac.forEach(a => { a.__st = 'interrupted' })")
    wacht(pg, KLAAR_VOOR_BEURT, 8000)
    if not pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"):
        pg.click('.gmg-knop[data-aanval]', force=True)
    else:
        pg.click('.gmg-knop[data-knop=klaar]')
    check(wacht(pg, ALLES_AAN, 3000), 'C: na een onderbreking gaat het geluid bij de volgende tik weer aan (%s)' % pg.evaluate(STATEN))

    # ── D ── klaar: weer gewoon
    vecht_tot_einde(pg, 'waterstraal')
    if pg.evaluate("() => !!document.querySelector('.gmg-knop[data-knop=klaar]')"): pg.click('.gmg-knop[data-knop=klaar]')
    wacht(pg, "() => !document.querySelector('.gmo')", 3000)
    pg.click('.gmw-veld', force=True)
    check(wacht(pg, "() => navigator.audioSession.type === 'auto'", 2000), 'D: na het gevecht weer gewoon (%s)' % pg.evaluate(SESSIE))
    pg.context.close()
    b.close()
klaar()
