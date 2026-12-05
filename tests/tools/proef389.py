# proef389 (3 dec 2026, Marcel): ☰ > Accountinstellingen > 🔐 Nieuwe herstelcode (herstel-herinnering.js v3).
# Herstelcode kwijt, maar je kunt je berichten op deze telefoon nog lezen? Dan maakt Stekky een nieuwe herstelcode met
# de sleutel op dit toestel. Nodig vóór de verhuizing naar stekky.online (Face ID-herstel hoort bij het oude adres).
#  A. het vel: uitleg (wachtwoord alleen is niet genoeg; de oude code werkt daarna niet meer) en twee knoppen
#  B. "Nieuwe herstelcode maken": de code (FIBRO-XXXX-XXXX-XXXX) staat in beeld, de kluis krijgt een nieuwe blob,
#     en met precies die code komt dezelfde sleutel weer uit de kluis; "Ik heb hem opgeschreven" sluit het vel
#  C. een sleutel die niet bij je account hoort: een melding en de kluis blijft zoals hij was
#  D. geen sleutel op dit toestel: een melding, niets naar de kluis
#  E. in het Engels; geen paginafouten
# Op de oude versie mislukt alles (openNieuweHerstelcode bestond niet).
# python3 -I proef389.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
UID = 'aaaaaaaa-0000-4000-8000-000000000389'

# Een nep-Supabase in de pagina zelf: het profiel (met de publieke sleutel) en de kluis
OPZET = """async ({ uid, passend, metSleutel, taal }) => {
  localStorage.clear(); localStorage.setItem('fibro_taal', taal)
  document.body.innerHTML = ''
  const laad = src => new Promise(r => { const s = document.createElement('script'); s.src = src; s.onload = r; document.head.append(s) })
  if (taal === 'en' && !window.FIBRO_EN) await laad('taal-en.js?v=185')
  if (!window.T) await laad('taal.js?v=185')
  const c = await import('./crypto.js?v=182')
  const ik = await c.genereerKeypair(), ander = await c.genereerKeypair()
  if (metSleutel) c.slaPrivateKeyOp(uid, ik.privateKeyB64)
  window.__ik = ik.privateKeyB64
  window.__kluis = []
  const sb = { from(tabel) { return {
    select() { return this }, eq() { return this },
    async single() { return { data: { public_key: passend ? ik.publicKeyB64 : ander.publicKeyB64 }, error: null } },
    async upsert(rij) { window.__kluis.push({ tabel, ...rij }); return { error: null } } } } }
  const h = await import('./herstel-herinnering.js?v=3')
  h.openNieuweHerstelcode(sb, uid)
  return !!document.getElementById('nieuweHerstelcode')
}"""
VEL = "() => (document.getElementById('nieuweHerstelcode') || {}).innerText || ''"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b)
        pg = nieuwe_pagina(ctx, 'herstel')
        pg.goto(BASIS + 'manifest.json')
        # ── A ──
        check(pg.evaluate(OPZET, {'uid': UID, 'passend': True, 'metSleutel': True, 'taal': 'nl'}), 'A het vel gaat open')
        t = pg.evaluate(VEL)
        check('Nieuwe herstelcode' in t and 'wachtwoord alleen is daar niet genoeg' in t and 'oude herstelcode werkt daarna niet meer' in t, 'A uitleg (%s)' % t[:160])
        check(pg.locator('#maakHerstelcode').is_visible() and pg.locator('#nieuweHerstelcode button', has_text='Annuleren').count() == 1, 'A knoppen maken en annuleren')
        # ── B ──
        pg.click('#maakHerstelcode')
        check(wacht(pg, "() => !!document.querySelector('#nieuweHerstelcode .herstelcode')", 6000), 'B de code staat in beeld')
        code = pg.evaluate("() => document.querySelector('#nieuweHerstelcode .herstelcode').textContent")
        check(re.fullmatch(r'FIBRO-(?:[ACDEFHJKMNPQRTVWXY3479]{4}-){3}[ACDEFHJKMNPQRTVWXY3479]{4}', code or '') is not None, 'B vier leesbare blokjes van vier tekens (%s)' % code)
        kluis = pg.evaluate("() => window.__kluis")
        check(len(kluis) == 1 and kluis[0]['tabel'] == 'sleutel_kluis' and kluis[0]['user_id'] == UID and len(kluis[0].get('blob') or '') > 40, 'B één nieuwe blob in de kluis (%d)' % len(kluis))
        terug = pg.evaluate("async c => { const m = await import('./crypto.js?v=182'); return (await m.ontsleutelPrivateKey(window.__kluis[0].blob, c)) === window.__ik }", code)
        check(terug, 'B met deze code komt dezelfde sleutel uit de kluis')
        check('Ik heb hem opgeschreven' in pg.evaluate(VEL) and 'Kopiëren' in pg.evaluate(VEL), 'B kopiëren en opgeschreven')
        pg.locator('#nieuweHerstelcode button', has_text='Ik heb hem opgeschreven').click()
        check(wacht(pg, "() => !document.getElementById('nieuweHerstelcode')", 2000), 'B daarna is het vel dicht')
        # ── C ──
        pg.evaluate(OPZET, {'uid': UID, 'passend': False, 'metSleutel': True, 'taal': 'nl'})
        pg.click('#maakHerstelcode')
        check(wacht(pg, "() => (document.getElementById('nieuweHerstelcode') || {}).innerText?.includes('hoort niet bij je account')", 5000), 'C sleutel past niet: melding')
        check(pg.evaluate("() => window.__kluis.length") == 0, 'C de kluis is niet veranderd')
        # ── D ──
        pg.evaluate(OPZET, {'uid': UID, 'passend': True, 'metSleutel': False, 'taal': 'nl'})
        pg.click('#maakHerstelcode')
        check(wacht(pg, "() => (document.getElementById('nieuweHerstelcode') || {}).innerText?.includes('staat niet op dit toestel')", 5000), 'D geen sleutel: melding')
        check(pg.evaluate("() => window.__kluis.length") == 0, 'D niets naar de kluis')
        # ── E ── (een nieuwe pagina: de taal kiest taal.js bij het laden)
        pg = nieuwe_pagina(ctx, 'herstel-en'); pg.goto(BASIS + 'manifest.json')
        pg.evaluate("() => localStorage.setItem('fibro_taal', 'en')")
        pg.evaluate(OPZET, {'uid': UID, 'passend': True, 'metSleutel': True, 'taal': 'en'})
        t = pg.evaluate(VEL)
        check('New recovery code' in t and 'password alone is not enough' in t and 'Create new recovery code' in t, 'E in het Engels (%s)' % t[:160])
        b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
