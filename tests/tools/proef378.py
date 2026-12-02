# proef378 (2 dec 2026, Marcel): "Ik wil dat je de fruitautomaat dus de rollen die draaien die je hebt gemaakt in de skin
# plaatst" - de eerste afbeelding (Lucky Spin) als widget op Home, meteen speelbaar; de tweede (Liberty Bell) als spel
# en als wachtspelletje. (fruitautomaat-ui.js SKINS, fruitautomaatwidget.js, widgets.js, assets/fruitautomaat/)
#  A. 18+: spel.html?spel=fruitautomaat in de kast-skin: het plaatje laadt, de drie rollen staan in het rollenvenster
#     met Marcels symbolen (plaatjes, geen emoji), saldo 🪙 395 en de fiches; trekken aan de hendel draait (de server)
#  B. in het Engels: "Tap to Spin!", "Spin" en "Without tokens"
#  C. de widget Lucky Spin onder de 18: de mini-skin, niets over tokens, Draai werkt zonder server en een tik gaat
#     niet door naar de widget eronder
#  D. de widget 18+: saldo 🪙 395 en de vijf fiches op het groene laken
#  E. het wachtspelletje (kast-skin) past op het scherm (niet hoger dan ongeveer 62% van het scherm)
# Op de oude versie mislukt alles (er waren geen skins en geen widget Lucky Spin).
# python3 -I proef378.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000378'
ST = {'saldo': 395}; RPC = []
def supabase(route, u, body):
    if '/rpc/' in u:
        naam = u.split('/rpc/')[1].split('?')[0]; RPC.append(naam)
        if naam == 'casino_overzicht': return route.fulfill(status=200, json={'saldo': ST['saldo'], 'volgende': '2026-12-07T00:00:00+01:00', 'vrienden': [], 'laatste': []})
        if naam == 'fruitautomaat_draai':
            ST['saldo'] += 390; return route.fulfill(status=200, json={'rollen': ['bel', 'bel', 'bel'], 'inzet': 10, 'uitbetaling': 400, 'saldo': ST['saldo'], 'al': False})
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=s_oud['user'])
def met_jaar(j):
    s = sessie(UID); s['user']['user_metadata']['geboortejaar'] = j; return s
s_oud, s_jong = met_jaar(1984), met_jaar(2011)
SKIN_OK = """async () => {
  const k = document.querySelector('.fa-kast'); if (!k) return false
  const url = getComputedStyle(k).backgroundImage.replace(/^url\\("?|"?\\)$/g, '')
  const img = new Image(); img.src = url; await img.decode().catch(() => {})
  const r = k.getBoundingClientRect(), rr = document.querySelector('.fa-rollen').getBoundingClientRect()
  const rollen = [...document.querySelectorAll('.fa-rol img')]
  await Promise.all(rollen.map(i => i.decode().catch(() => {})))
  return { breed: img.naturalWidth, skin: url, binnen: rr.left >= r.left && rr.right <= r.right && rr.top >= r.top && rr.bottom <= r.bottom && rr.height > 60,
    plaatjes: rollen.length === 3 && rollen.every(i => i.naturalWidth > 50 && i.src.includes('/assets/fruitautomaat/')), tekst: [...document.querySelectorAll('.fa-rol')].map(r => r.textContent).join('') }
}"""
def peil(pg, js, ms=12000):   # met evaluate (spel.html houdt eval tegen)
    for _ in range(ms // 150):
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(150)
    return False
def widget(pg):
    pg.evaluate("() => { document.body.innerHTML = '<div id=blok style=\"width:362px;height:340px\"><div id=v style=\"width:100%;height:100%\"></div></div>'; window.doorgetikt = 0; document.getElementById('blok').onclick = () => window.doorgetikt++ }")
    pg.evaluate("""async () => { const m = await import('./widgets.js?v=' + Date.now()); const { supabase } = await import('./supabase.js?v=95')
      window.widgetGetekend = await m.tekenLijstWidget('luckyspin', document.getElementById('v'), { supabase }) }""")
try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ──
        ctx = context(b); nep_supabase(ctx, supabase); inloggen(ctx, s_oud)
        pg = nieuwe_pagina(ctx, 'spel'); pg.goto(BASIS + 'spel.html?spel=fruitautomaat&titel=1')
        check(peil(pg, "(document.querySelector('.fa-saldo')?.textContent || '').includes('395')"), 'A saldo 🪙 395')
        r = pg.evaluate(SKIN_OK)
        check(r and r['breed'] == 704 and 'kast.webp' in r['skin'], 'A de Liberty Bell-kast laadt (%s)' % (r and r['skin']))
        check(r and r['binnen'] and r['plaatjes'] and r['tekst'] == '', 'A drie rollen met Marcels symbolen in het venster (%s)' % r)
        check(pg.locator('.fa-skin-kast .fa-fiche').count() == 5, 'A de vijf fiches')
        check(pg.inner_text('.fa-melding') == 'Tik op Draai!' and pg.inner_text('.fa-draai-tekst') == 'Draai', 'A "Tik op Draai!" en "Draai" (de app zet de tekst op het plaatje)')
        pg.click('.fa-hendel', force=True)
        check(peil(pg, "(document.querySelector('.fa-melding')?.textContent || '').includes('+390')", 8000) and 'fruitautomaat_draai' in RPC, 'A de hendel draait: drie bellen, +390')
        check(pg.evaluate("[...document.querySelectorAll('.fa-rol')].map(r => r.dataset.s).join()") == 'bel,bel,bel', 'A de rollen van de server')
        pg.close()
        # ── B ──
        ctx2 = context(b); nep_supabase(ctx2, supabase); inloggen(ctx2, s_oud, 'en'); ST['saldo'] = 395
        pg = nieuwe_pagina(ctx2, 'en'); pg.goto(BASIS + 'spel.html?spel=fruitautomaat&titel=1')
        check(peil(pg, "(document.querySelector('.fa-wissel')?.textContent || '') === 'Without tokens'"), 'B "Without tokens"')
        check(pg.inner_text('.fa-melding') == 'Tap to Spin!' and pg.inner_text('.fa-draai-tekst') == 'Spin', 'B "Tap to Spin!" en "Spin" (%s / %s)' % (pg.inner_text('.fa-melding'), pg.inner_text('.fa-draai-tekst')))
        pg.close(); ctx2.close()
        # ── C ── de widget onder de 18
        ctx3 = context(b); nep_supabase(ctx3, supabase); inloggen(ctx3, s_jong); RPC.clear()
        pg = lege_spelpagina(ctx3, 'widget-jong'); widget(pg)
        check(peil(pg, "window.widgetGetekend === true && !!document.querySelector('.fa-skin-mini .fa-kast')"), 'C de widget Lucky Spin staat er (mini-skin)')
        r = pg.evaluate(SKIN_OK)
        check(r and r['breed'] == 816 and 'mini.webp' in r['skin'] and r['binnen'] and r['plaatjes'], 'C de Lucky Spin-kast met de rollen erin (%s)' % r)
        pg.wait_for_timeout(600)
        check(pg.inner_text('.fa-saldo') == '' and not pg.locator('.fa-fiches').is_visible() and not pg.locator('.fa-wissel').is_visible(), 'C onder de 18: niets over tokens')
        pg.click('.fa-knop[data-naam=draai]')
        check(peil(pg, "!document.querySelector('.fa-knop[data-naam=draai]').disabled && document.querySelector('.fa-melding').textContent !== 'Tik op Draai!'", 8000), 'C Draai werkt: %s' % pg.inner_text('.fa-melding'))
        check('fruitautomaat_draai' not in RPC and pg.evaluate('window.doorgetikt') == 0, 'C zonder server, en de tik gaat niet door naar de widget eronder')
        pg.close(); ctx3.close()
        # ── D ── de widget 18+
        ST['saldo'] = 395
        pg = lege_spelpagina(ctx, 'widget-oud'); widget(pg)
        check(peil(pg, "(document.querySelector('.fa-skin-mini .fa-saldo')?.textContent || '').includes('395')"), 'D 18+: saldo 🪙 395 in de widget')
        check(pg.locator('.fa-skin-mini .fa-fiche').count() == 5, 'D de vijf fiches')
        pg.close()
        # ── E ── het wachtspelletje
        pg = lege_spelpagina(ctx, 'wacht')
        pg.evaluate("async () => { document.body.innerHTML = '<div id=w style=\"width:356px\"></div>'; const m = await import('./fruitautomaat-ui.js?v=' + Date.now()); m.maakFruitautomaat(document.getElementById('w'), {}) }")
        check(peil(pg, "!!document.querySelector('.fa-skin-kast .fa-rol img')"), 'E het wachtspelletje in de kast-skin')
        h = pg.evaluate("document.querySelector('.fa-kast').getBoundingClientRect().height")
        check(200 < h <= 844 * 0.63, 'E past op het scherm (%d px hoog)' % h)
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
