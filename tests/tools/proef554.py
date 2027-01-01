# proef554 (1 jan 2027, Marcel: "alleen in de Stekky Store"): TimberTopple 🪵 (timbertopple-ui.js, vendor/timbertopple/).
#  A. telefoon van 360 breed: laden, twee werelden, de knoppen passen en het menu zit niet onder het ☰ van Stekky
#  B. Bouwen: een blok plaatsen en terugdraaien, bewaren onder fibro_..., pauze via ☰ zet alles stil, geluid uit via ☰
#  C. dicht en weer open: je bouwwerk staat er nog
#  D. Omvallen: alles kan vallen, een plek ontdekken en een eindbaas verslaan geven punten voor het scorebord, opnieuw beginnen en "Toch niet"
#  E. Engels: geen Nederlandse tekst meer op het scherm (alle tabbladen, kist, kaart, uitleg, meldingen); liggend
#  G. effecten: het beeld wordt nabewerkt, hapert het dan gaan ze stap voor stap uit, helpt dat niet dan alles terug; ramen branden
#     's nachts, een getal bij een klap, een feestje bij een eindbaas, en bij "minder beweging" geen stof en geen opverend blok
#  F. in de Store, en geen fouten of bestanden van buiten
# python3 -I proef554.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

KLAAR = "() => window.__timbertopple && window.__timbertopple.klaar()"
venster = lambda q: [f for f in q.frames if 'vendor/timbertopple' in f.url][0]
buiten = []

def open_(ctx, taal='nl', record=0):
    q = lege_spelpagina(ctx, 'tt' + taal, taal); q.on('request', lambda r: buiten.append(r.url) if not r.url.startswith((BASIS, 'data:', 'blob:')) else None)
    if taal == 'en':   # taal.js schrijft in het Engels de woordenlijst in de pagina (document.write): eerst laden, dan het vak terugzetten
        doc = q.evaluate("async () => { const h = document.body.innerHTML; await import('./taal.js'); return h }")
        q.evaluate("() => document.close()"); wacht(q, "() => !!document.body && document.readyState === 'complete'", 10000); q.evaluate("h => { document.body.innerHTML = h }", doc)
    start_spel(q, 'timbertopple-ui.js', {'solo': 'record:%d' % record})
    check(wacht(q, KLAAR, 120000), 'geladen (%s)' % taal)
    return q, venster(q)

PASSEN = """(ids) => ids.map(i => [i, document.querySelector(i).getBoundingClientRect()]).filter(([, r]) => !(r.width >= 40 && r.height >= 36 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5)).map(([i, r]) => [i, r.left, r.top, r.right, r.bottom])"""
ZET = """() => { const T = __tt, V = T.THREE.Vector3; T.tas.zet('vorm:kubus'); const n = T.blokken.lijst.length, d = T.bouwen.plek({ p: new V(-3, 0, 5), n: new V(0, 1, 0), blok: null }, 'kubus')
    T.blokken.voegToe('kubus', 'rood', d.p, d.q); T.ververs(true); return [d.ok, T.blokken.lijst.length - n] }"""

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 360, 640, has_touch=True)
        q, f = open_(ctx, record=70)
        check(f.locator('#kiesbouw').is_visible() and f.locator('#kiesval').is_visible(), 'A twee werelden om te kiezen')
        check(wacht(f, "() => /70/.test(document.getElementById('record').textContent)", 5000), 'A je beste avontuur staat op het startscherm')
        f.locator('#kiesbouw').tap(); f.wait_for_timeout(800)
        check(f.evaluate(PASSEN, ['#menu', '#terug', '#test', '#spring', '#tasknop', '#stok']) == [], 'A de knoppen passen op 360 breed')
        check(f.evaluate("() => document.getElementById('menu').getBoundingClientRect().right <= innerWidth - 54"), 'A het menu zit naast het ☰ van Stekky')

        # ── B ──
        check(f.evaluate(ZET) == [True, 1], 'B een blok geplaatst')
        n = f.evaluate("() => __tt.blokken.lijst.length")
        f.evaluate("() => __tt.bewaarNu()")
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_timbertopple_stand')).blokken.length") == n, 'B bewaard onder een naam die meegaat in de reservekopie')
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))")
        check(wacht(f, "() => __tt.pauze()", 5000), 'B pauze via ☰')
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        check(wacht(f, "() => !__tt.pauze()", 5000), 'B en weer verder')

        # ── C ──
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }"); q.wait_for_timeout(300)
        check(q.evaluate("() => !document.querySelector('iframe')"), 'C het spel is dicht'); q.close()
        q, f = open_(ctx); check(f.evaluate("() => __tt.blokken.lijst.length") == n, 'C je bouwwerk staat er nog')

        # ── D ──
        f.locator('#kiesval').tap(); f.wait_for_timeout(600)
        check(f.evaluate("() => [__tt.staat.modus, __tt.staat.los, __tt.blokken.lijst.length]") == ['omvallen', True, 0], 'D Omvallen is een eigen wereld met zwaartekracht')
        f.evaluate("() => { const T = __tt; T.vijanden.T.verslagen = { '0,0': 99 }; T.lopen.naar(105.5, 110, 'het kasteel') }")
        check(wacht(f, "() => __tt.vijanden.T.tel.plek === 1", 20000), 'D een kasteel ontdekt')
        f.evaluate("() => { const T = __tt, v = T.vijanden.nieuw('reus', 105.5, 0, 118, { kasteel: { id: 'x' }, groot: 1, wacht: 0 }); T.vijanden.tref(v, 99, T.lopen.ik().p) }")
        check(wacht(q, "() => window.__scores.length && window.__scores.at(-1) === 250", 8000), 'D ontdekken en een eindbaas: 250 punten naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        f.evaluate("() => { __tt.tas.geef('beuken', 9); document.getElementById('nieuw').click() }"); f.wait_for_timeout(500)
        check(f.evaluate("() => [__tt.tas.aantal('beuken'), __tt.vijanden.T.tel.plek || 0, Math.round(__tt.lopen.ik().p.x)]") == [0, 0, -1], 'D opnieuw beginnen: alles weg en weer thuis')
        f.evaluate("() => document.querySelector('#melding button').click()"); f.wait_for_timeout(500)
        check(f.evaluate("() => [__tt.tas.aantal('beuken'), __tt.vijanden.T.tel.plek]") == [9, 1], 'D "Toch niet" zet alles terug')
        q.evaluate("() => { window.__woorden = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.className === 'fst-woord' && window.__woorden.push(n.textContent)))).observe(document.querySelector('.tt'), { childList: true }) }")
        f.evaluate("() => { const T = __tt, p = T.lopen.ik().p, v = T.vijanden.nieuw('draak', p.x, p.y - .8, p.z + 6, { kasteel: { id: 'y' }, groot: 1, wacht: 0 }); T.vijanden.tref(v, 1, p); window.__klap = document.querySelectorAll('.klap').length; T.vijanden.tref(v, 99, p) }")
        check(wacht(q, "() => window.__woorden.includes('Draak verslagen!')", 5000), 'G een feestje als je een eindbaas verslaat')
        TRAP = "(dt) => { const T = __tt; T.zetBeeld('mooi'); const uit = []; for (let i = 0; i < 2500; i++) { T.meetTempo(typeof dt === 'number' ? dt : dt[Math.min(dt.length - 1, T.trap())]); if (uit.at(-1) !== T.trap()) uit.push(T.trap()) } return [uit, T.nabeeld.aan, T.nabeeld.hoekjes] }"
        check(f.evaluate(TRAP, 0.016) == [[0], True, True], 'G loopt het soepel, dan blijven alle effecten aan')
        check(f.evaluate(TRAP, [0.03, 0.022, 0.016]) == [[0, 1, 2], False, False], 'G hapert het, dan gaan eerst de hoekjes en dan de gloed uit')
        check(f.evaluate(TRAP, 0.033) [0][-1] == 0 and f.evaluate("() => __tt.nabeeld.aan"), 'G helpt het niets (spaarstand), dan komt alles terug')
        f.evaluate("() => { __tt.zetBeeld('snel') }"); f.wait_for_timeout(300); check(f.evaluate("() => !__tt.nabeeld.aan"), 'G op Snel geen nabewerking')
        f.evaluate("() => { __tt.zetBeeld('normaal'); __tt.vijanden.T.uur = .8 }"); check(wacht(f, "() => __tt.nabeeld.nacht > .9 && __tt.nabeeld.kan()", 8000), 'G nacht: de ramen branden en het beeld wordt nabewerkt')
        q.close(); ctx.close()
        ctx = context(b, 360, 640, has_touch=True, reduced_motion='reduce'); q, f = open_(ctx); f.evaluate("() => { __tt.begin('bouwen'); __tt.sfeer.lijst.length = 0 }"); f.evaluate(ZET); f.wait_for_timeout(200)
        check(f.evaluate("() => [__tt.sfeer.lijst.length, __tt.blokken.verend?.size || 0]") == [0, 0], 'G minder beweging: geen stof en geen opverend blok'); q.close(); ctx.close()

        # ── E ──
        ctx = context(b, 740, 360, has_touch=True); q, f = open_(ctx, 'en')
        check('Build' in f.locator('#kiesbouw').inner_text() and 'Topple' in f.locator('#kiesval').inner_text(), 'E Engels op het startscherm')
        for modus, tabs in (('bouwen', ['blokken', 'kleuren', 'kant', 'spullen', 'ritten', 'dieren']), ('omvallen', ['blokken', 'kleuren', 'spullen', 'ritten', 'maken'])):
            f.evaluate("m => __tt.begin(m)", modus); f.wait_for_timeout(300)
            check(f.evaluate(PASSEN, ['#menu', '#spring', '#tasknop', '#stok']) == [], 'E liggend: de knoppen passen (%s)' % modus)
            for t in tabs: f.evaluate("t => __tt.tas.toon(t)", t); f.wait_for_timeout(60)
            f.evaluate("() => { const T = __tt; T.tas.openKist({ inhoud: { munt: 2, wiel: 1, appel: 1 }, anders() { } }); document.getElementById('kistvenster').close(); T.kaart.toon(); document.getElementById('kaartdicht').click(); T.zetStand(true); T.zetStand(false); for (const d of T.beesten.lijst.slice(0, 20)) T.beesten.tik(d); T.lopen.vanPaard(true); T.lopen.wissel(); T.tas.dicht() }"); f.wait_for_timeout(200)
        f.evaluate("() => document.getElementById('uitleg').click()"); f.wait_for_timeout(200)
        check(f.evaluate("() => __tt.mist.size") == 0, 'E geen Nederlandse tekst meer (%s)' % f.evaluate("() => [...__tt.mist]"))
        q.close()

        # ── F ──
        check(buiten == [], 'F niets van buiten Stekky (%s)' % buiten[:3])
        ctx.close(); ctx = context(b, 390, 844, has_touch=True); wie = sessie('aaaaaaaa-0000-4000-8000-000000000554')
        nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=wie['user']) if '/auth/v1/user' in u else None); inloggen(ctx, wie)
        s = nieuwe_pagina(ctx, 'store'); s.goto(BASIS + 'store.html')
        check(wacht(s, "() => !!document.querySelector('.item[data-id=timbertopple]')", 20000), 'F in de Stekky Store')
        b.close()
except Exception as e:
    check(False, 'de proef liep vast: ' + str(e)[:400])
klaar()
