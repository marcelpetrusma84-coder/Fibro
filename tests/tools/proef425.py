# proef425 (11 dec 2026, Marcel): 2 tegen 2 - aanvallen bewegen en wie verslagen is, komt niet terug in beeld
# (geomonwidget.js v54: dubbelSprong, dubbelAnim; geomonarena-ui.js v9).
#  A. in de widget: een eigen en een wilde geomon springen echt (de animatie gmd-sprong wint het van het ademen),
#     naar hun doelwit toe, en ademen daarna weer; een geraakte geomon schudt (gmd-raak)
#  B. Arena 2 tegen 2 tegen de computer: bij elke aanval springt de aanvaller (gmd-sprong), voor allebei de kanten
#  C. een verslagen tegenstander blijft weg: op elk later scherm is hij onzichtbaar (.uit) en speelt er geen
#     wegloop-animatie opnieuw; een uitgeputte eigen geomon vervaagt (.op) en blijft daarna weg (.uit)
#  D. geen paginafouten
# Op de oude versie mislukt A al (geen dubbelSprong; het ademen won).
# python3 -I proef425.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

A = 'aaaaaaaa-0000-4000-8000-000000000425'
TOKEN = 'sb-qmgatbphiplrfxrljtbe-auth-token'
def mon(id, soort, level): return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}
TWEE = {'versie': 1, 'geomon': [mon('kA', 'beer', 40), mon('kB', 'haan', 3)], 'actief': 'kA', 'munten': 10, 'tas': {}}
VERSIE = "(await (await fetch('./studio-spellen.js')).text()).match(/\"id\":\"geomonarena\".*?\"v\":\"?(\\w+)/)[1]"
START = """async () => { await import('./taal.js').catch(() => {})
    const v = %s
    const { maakSoloKanaal } = await import('./solo.js'); const { bot } = await import('./geomonarena.js?v=' + v)
    ;(await import('./geomonarena-ui.js?v=' + v)).start({ spelKanaal: maakSoloKanaal(bot, 'makkelijk'), benIkSpeler1: true, vriendNaam: '' }) }""" % VERSIE
# kijkt mee: elke sprong (welke animatie speelt echt) en elk scherm met een verslagen tegenstander die nog te zien is
KIJK = """() => { window.__sprong = []; window.__fout = []; window.__weg = 0
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'attributes' && m.target.classList.contains('gmd-sprong')) {
        const e = m.target; window.__sprong.push({ mijn: !!e.closest('.gmd-mijn'), naam: getComputedStyle(e).animationName, dx: e.style.getPropertyValue('--gmd-dx') })
      }
    }
    for (const k of document.querySelectorAll('.gar .gmd-tegen.klaar')) {
      if (!k.classList.contains('uit') || getComputedStyle(k).visibility !== 'hidden') window.__fout.push('tegen ' + k.dataset.i + ' te zien')
      if (k.querySelector('.weg')) window.__fout.push('tegen ' + k.dataset.i + ' loopt opnieuw weg')
    }
    if (document.querySelector('.gar .gmd-tegen.uit')) window.__weg++
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
}"""
KIEST = "() => !!document.querySelector('.gar .gmg-knop[data-aanval]:not(:disabled)') || !!document.querySelector('.gar [data-knop=opnieuw]')"

fouten = []
with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: None)
    q = lege_spelpagina(ctx, 'arena')
    q.on('pageerror', lambda e: fouten.append(str(e)))
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", ['fibro_geomon_' + A, TWEE])
    q.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [TOKEN, sessie(A)])
    q.evaluate(START)

    # ── A ── de sprong zelf, met de stijl van de widget
    a = q.evaluate("""async () => {
      const W = await import('./geomonwidget.js?v=' + (await (await fetch('./geomonarena-ui.js?v=' + %s)).text()).match(/geomonwidget\\.js\\?v=(\\w+)/)[1])
      W.geomonStijl()
      const veld = document.createElement('div'); veld.className = 'gmo-veld gmg-arena gmv-diepte gmd-veld'; veld.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:300px'
      veld.innerHTML = '<div class="gmd-mijn" data-i="0"><img class="gmd-plaatje"></div><button class="gmd-tegen" data-i="1"><img class="gmd-plaatje wild"></button>'
      document.body.append(veld)
      const m = veld.querySelector('.gmd-mijn img'), t = veld.querySelector('.gmd-tegen img')
      W.dubbelSprong(m, t); const naamM = getComputedStyle(m).animationName, dx = parseFloat(m.style.getPropertyValue('--gmd-dx')), dy = parseFloat(m.style.getPropertyValue('--gmd-dy'))
      W.dubbelSprong(t, m); const naamT = getComputedStyle(t).animationName, dyT = parseFloat(t.style.getPropertyValue('--gmd-dy'))
      W.dubbelAnim(t, 'gmd-raak'); const raak = getComputedStyle(t).animationName
      await new Promise(z => setTimeout(z, 900))
      const na = [getComputedStyle(m).animationName, getComputedStyle(t).animationName]
      veld.remove()
      return { naamM, naamT, dx, dy, dyT, raak, na }
    }""" % VERSIE)
    check(a['naamM'] == 'gmd-sprong' and a['naamT'] == 'gmd-sprong', 'A: eigen en wilde geomon springen echt (%s, %s)' % (a['naamM'], a['naamT']))
    check(a['dx'] > 0 and a['dy'] < 0 and a['dyT'] > 0, 'A: naar het doelwit toe (jij rechtsboven, hij naar beneden) (%s)' % a)
    check(a['raak'] == 'gmg-geraakt', 'A: geraakt = schudden (%s)' % a['raak'])
    check(a['na'][0] == 'gmw-adem' and a['na'][1] == 'gmw-adem', 'A: daarna ademen ze weer (%s)' % a['na'])

    # ── B en C ── Arena 2 tegen 2
    wacht(q, "() => !!document.querySelector('.gar [data-knop=vecht]')", 6000)
    q.click('.gar [data-knop=vecht]'); wacht(q, "() => !!document.querySelector('.gar [data-knop=twee]')", 4000)
    q.click('.gar [data-knop=twee]'); wacht(q, "() => document.querySelectorAll('.gar-mon').length === 2", 4000)
    q.click('.gar-mon[data-mon=kA]'); q.click('.gar-mon[data-mon=kB]'); q.click('.gar [data-knop=klaar2]')
    wacht(q, "() => document.querySelectorAll('.gar .gmd-tegen').length === 2", 6000)
    q.evaluate(KIJK)
    wacht(q, KIEST, 6000); q.click('.gar .gmd-tegen[data-i="1"]')   # eerst de zwakke (zo lang als de haan van level 3)
    for _ in range(60):
        if q.evaluate("() => !!document.querySelector('.gar [data-knop=opnieuw]')"): break
        if not wacht(q, KIEST, 15000): break
        b2 = q.query_selector('.gar .gmg-knop[data-aanval]:not(:disabled)')
        if b2: b2.click()
        q.wait_for_timeout(150)
    r = q.evaluate("() => ({ sprong: __sprong, fout: [...new Set(__fout)], weg: __weg, klaar: !!document.querySelector('.gar [data-knop=opnieuw]'), mijnUit: document.querySelectorAll('.gar .gmd-mijn.uit').length, tegenUit: document.querySelectorAll('.gar .gmd-tegen.uit').length })")
    check(r['klaar'], 'B: het gevecht is uitgespeeld')
    check(any(s['mijn'] for s in r['sprong']) and any(not s['mijn'] for s in r['sprong']), 'B: allebei de kanten springen bij een aanval (%d sprongen)' % len(r['sprong']))
    check(all(s['naam'] == 'gmd-sprong' for s in r['sprong']), 'B: de sprong speelt echt (%s)' % sorted({s['naam'] for s in r['sprong']}))
    check(r['weg'] > 0 and not r['fout'], 'C: een verslagen tegenstander komt niet terug in beeld (%s)' % r['fout'][:3])
    check(r['mijnUit'] + r['tegenUit'] >= 1, 'C: na afloop zijn de verslagen geomon weg (%d eigen, %d tegen)' % (r['mijnUit'], r['tegenUit']))
    check(not fouten, 'D: geen paginafouten (%s)' % fouten[:3])
    b.close()
klaar()
