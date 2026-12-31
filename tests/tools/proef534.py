# proef534.py (30 dec 2026) - een medespeler met een aangepaste app kan geen eigen code (HTML) in jouw chatpagina zetten.
#
# Gevonden door dusty van Tweakers. Elk spel krijgt hier een echte stand, maar met een stukje HTML op een plek waar een
# getal of kaart hoort. Voert de pagina het uit, dan staat de naam in window.__raak.
#   A. rechtstreeks aan het spel (zonder veiligbericht.js): het spel zelf moet het tegenhouden
#   B. via spelverbinding.js, zoals in de chat: het filter maakt het bericht schoon
#   C. gewone standen worden nog gewoon getekend
#   python3 -I tests/tools/proef534.py [_site]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

START = """async ([bestand, spelers]) => {
  await import('./taal.js').catch(() => {})
  window.__raak = []; const lui = window.__lui = {}
  window.X = n => '<img src=x onerror="window.__raak.push(\\'' + n + '\\')">'
  const k = { isSolo: false, on(_, f, fn) { (lui[f.event] = lui[f.event] || []).push(fn); return k }, send() { return Promise.resolve('ok') } }
  window.geef = (event, payload) => { for (const f of lui[event] || []) f({ type: 'broadcast', event, payload: JSON.parse(JSON.stringify(payload)) }) }
  window.wacht = ms => new Promise(r => setTimeout(r, ms))
  await (await import('./' + bestand)).start({ spelKanaal: k, benIkSpeler1: false, vriendNaam: 'Bram', ...(spelers ? { spelers: [{ zetel: 1, naam: 'Bram' }, { zetel: 2, naam: 'Ik' }], mijnZetel: 2 } : {}) })
}"""

# per spel: (bestand, met spelers, JavaScript dat een stand geeft; g(naam) = het stukje HTML, of null voor een gewone stand)
SPELLEN = [
 ('toepen-ui.js', False, """async g => { const P = await import('./toepen.js'); const s = P.nieuwSpel({ begint: 2 })
   if (g) s.slagNr = g('slagNr'); geef('opnieuw', { staat: s, eigen: P.geheim.eigen(s, 2), nr: 0, spelId: Date.now() }); await wacht(3000) }"""),
 ('toepen-ui.js', False, """async g => { const P = await import('./toepen.js'); const s = P.nieuwSpel({ begint: 1 }), id = Date.now()
   geef('opnieuw', { staat: s, eigen: P.geheim.eigen(s, 2), nr: 0, spelId: id }); await wacht(3000)
   const n = P.speel(s, 1, s.handen[1][0]); if (g) n.laatste.kaart = 'h' + g('kaart'); geef('zet', { staat: n, eigen: P.geheim.eigen(n, 2), nr: 1, spelId: id }); await wacht(2500) }"""),
 ('pesten-ui.js', False, """async g => { const P = await import('./pesten.js'); const s = P.nieuwSpel({ begint: 1 }), id = Date.now()
   geef('opnieuw', { staat: s, eigen: P.geheim.eigen(s, 2), nr: 0, spelId: id }); await wacht(3500)
   const n = JSON.parse(JSON.stringify(s)); n.beurt++; n.laatste = { soort: 'speel', wie: 1, kaarten: [g ? 'h' + g('kaart') : s.aflegstapel[0]], n: 1 }
   geef('zet', { staat: n, eigen: P.geheim.eigen(n, 2), nr: 1, spelId: id }); await wacht(2500) }"""),
 ('pokertexasholdem-ui.js', True, """async g => { const P = await import('./pokertexasholdem.js'); const s = P.nieuwSpel({ spelers: 2, n: 2 })
   if (g) s.blinds = [g('blinds'), 20]; geef('opnieuw', { staat: s, nr: 0, spelId: Date.now() }); await wacht(3000) }"""),
 ('koningsjacht-ui.js', False, """async g => { const K = await import('./koningsjacht.js'); const s = K.nieuwSpel({ samen: true })
   if (g) { s.narren = g('narren'); s.schild = g('schild'); s.verslagen = 1 }
   geef('opnieuw', { modus: 'samen', niveau: s.niveau, staat: s, nr: 0, spelId: Date.now() }); await wacht(600)
   document.querySelector('.kj-mode-popup-start')?.click(); await wacht(4500) }"""),
 ('swarm-ui.js', False, """async g => { const v = g ? g('score') : 12, h = [50, 3, -1, 0, 0, 0, 0, v, 0, 0, 0]
   geef('sw-st', { lv: 0, st: 'over', stT: 0, mode: 'verhaal', gm: 'e', rd: [null, null], ew: g ? g('golf') : 2, dk: 0, sl: 0, h: [h, h], b: [], B: null, o: [], s: [], i: [], c: [], ev: [] }); await wacht(1500) }"""),
 ('duelyst-ui.js', False, """async g => { const S = await import('./duelyst.js'); const s = S.nieuwSpel({ computer: [false, false] }); s.arena = 0; s.omgeruild = [true, true]; s.fase = 'spel'
   const L = await import('./duelyst-lijn.js'); if (g) s.spelers[0].mana = g('mana'); geef('zet', { staat: L.geheim.verberg(s), eigen: L.geheim.eigen(s, 2), nr: 1, spelId: Date.now() }); await wacht(4000) }"""),
 ('tanks-ui.js', False, """async g => { const S = await import('./tanks.js'); const s = S.nieuwSpel({ computer: [false, false] }); s.blauw = 1; s.speler = 0; s.gebeurd = []
   if (g) for (const e of s.eenheden) e.leven = g('leven'); const L = await import('./tanks-lijn.js'); geef('zet', { staat: L.geheim.verberg(s), eigen: 1, nr: 1, spelId: Date.now() }); await wacht(3500)
   document.querySelector('.tk-volgende')?.click(); await wacht(600) }"""),
]

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, reduced_motion='reduce')
    nep_supabase(ctx, lambda route, url, body: None)
    for i, (bestand, spelers, stand) in enumerate(SPELLEN):
        naam = bestand.replace('-ui.js', '') + (' (kaart)' if i == 1 else '')
        for soort, g in (('A', '(' + stand + ')(X)'), ('C', '(' + stand + ')(null)')):
            q = lege_spelpagina(ctx, naam)
            q.evaluate(START, [bestand, spelers])
            q.evaluate('async () => { const X = window.X; await ' + g + ' }')
            raak = q.evaluate('() => window.__raak')
            tekst = q.evaluate("() => document.getElementById('spelOverlay').innerText.length + document.querySelectorAll('#spelOverlay svg, #spelOverlay canvas').length")
            if soort == 'A': check(raak == [], 'A %s: geen code van de ander uitgevoerd %s' % (naam, raak or ''))
            else:
                hand = naam.split()[0].split('-')[0] not in ('toepen', 'pesten', 'duelyst') or q.locator('.kt-hand .kt-kaart, .du-hand .du-kaart canvas').count() >= 3   # 31 dec 2026: met de eigen kaarten (delerkanaal.js)
                if naam == 'tanks': hand = q.evaluate("() => !!window.__tanks.spel()")
                check(raak == [] and tekst > 10 and hand, 'C %s: een gewone stand wordt getekend' % naam)
            q.close()

    # B. het echte spelkanaal van de chat
    q = lege_spelpagina(ctx, 'spelverbinding')
    r = q.evaluate("""async () => {
      const m = await import('./spelverbinding.js'); let cb, zet, klaar
      const k = { on(_, f, fn) { cb = fn; return k }, subscribe(fn) { klaar = fn; setTimeout(() => fn('SUBSCRIBED')); return k }, send() { return Promise.resolve('ok') } }
      const v = m.maakSpelVerbinding({ client: { channel: () => k, getChannels: () => [], removeChannel: async () => {} }, naam: 'proef' })
      v.on('broadcast', { event: 'zet' }, x => { zet = x.payload }); v.subscribe(); await new Promise(r => setTimeout(r, 200))
      cb({ type: 'broadcast', event: 'zet', payload: { nr: 3, staat: { a: '<img src=x onerror=1>', b: [1, true, null, 'gewoon & "tekst"'] } } })
      v.stop(); return zet }""")
    check(r == {'nr': 3, 'staat': {'a': '‹img src=x onerror=1>', 'b': [1, True, None, 'gewoon & "tekst"']}}, 'B het filter in de chat maakt alleen < onschadelijk %s' % r)
    q.close()

    # en een spel in de groep (groepkaartspel.js): ik doe mee met Poker en de gastheer stuurt HTML
    q = lege_spelpagina(ctx, 'groep')
    tekst = q.evaluate("""async () => {
      window.__raak = []; await import('./taal.js').catch(() => {})
      const m = await import('./groepkaartspel.js'), P = await import('./pokertexasholdem.js')
      const ik = 'aaaaaaaa-0000-4000-8000-000000000001', host = 'bbbbbbbb-0000-4000-8000-000000000002', sessie = 'proef534abc'
      const { genereerKeypair } = await import('./crypto.js'), { maakStempel } = await import('./groepstempel.js'), a = await genereerKeypair(), b = await genereerKeypair() // 31 dec 2026: met de echte stempel van de gastheer
      const vanHost = maakStempel({ ik: host, groepId: 'g', sleutel: () => ({ mijnPriv: b.privateKeyB64, pubVan: () => a.publicKeyB64 }) })
      const g = m.maakGroepKaartspel({ ik, sleutel: () => ({ mijnPriv: a.privateKeyB64, pubVan: () => b.publicKeyB64 }), groepId: 'g', kanaal: () => ({ send: () => Promise.resolve('ok') }), leden: () => [{ id: ik }, { id: host }], naamVan: id => id === ik ? 'Ik' : 'Bram', toast() {}, bel: null, meldPush() {} })
      const geef = async p => g.ontvang(await vanHost.pakIn({ sessie, ...p }, [ik])), wacht = ms => new Promise(r => setTimeout(r, ms))
      await geef({ e: 'open', spel: 'pokertexasholdem' }); document.querySelector('.gk-mee').click()
      await geef({ e: 'start', rooster: [{ id: host }, { id: ik }] }); await wacht(2500)
      const s = P.nieuwSpel({ spelers: 2, n: 2 }); s.blinds = ['<img src=x onerror="window.__raak.push(1)">', 20]
      await geef({ e: 'g', ev: 'opnieuw', p: { staat: s, nr: 0, spelId: Date.now() } }); await wacht(3000)
      return document.querySelector('.pk-pillen')?.innerText || '' }""")
    check('‹img' in tekst and q.evaluate('() => window.__raak') == [], 'B ook in de groep is het bericht al schoon voor het spel het krijgt (%s)' % tekst[:60].replace(chr(10), ' '))
    b.close()
klaar()
