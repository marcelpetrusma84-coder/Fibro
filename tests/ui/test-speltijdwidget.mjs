// test-speltijdwidget.mjs (2 dec 2026): de speltijd-widget op Home (speltijdwidget.js). In de browser: tests/tools/proef376.py.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
const W = await import('../../speltijdwidget.js')
const B = 'bbbbbbbb-0000-4000-8000-000000000002'
const T0 = Date.UTC(2026, 11, 2, 19, 0)
const a = { status: 'bevestigd', tijd: new Date(T0).toISOString() }
const min = 60 * 1000

// wanneer staat hij er, en wat laat hij zien
assert.equal(W.widgetStaat(a, T0 - 16 * min), null)
assert.equal(W.widgetStaat(a, T0 - 15 * min), 'aftellen')
assert.equal(W.widgetStaat(a, T0 - 1000), 'aftellen')
assert.equal(W.widgetStaat(a, T0), 'spelen')
assert.equal(W.widgetStaat(a, T0 + 14 * min), 'spelen')
assert.equal(W.widgetStaat(a, T0 + 15 * min), null)
assert.equal(W.widgetStaat({ ...a, status: 'voorgesteld' }, T0), null)
assert.equal(W.widgetStaat(null, T0), null)
// een verse uitnodiging van je vriend: meedoen (ook al tijdens het aftellen); een oude niet
assert.equal(W.widgetStaat(a, T0 + min, { t: T0 }), 'meedoen')
assert.equal(W.widgetStaat(a, T0 - 2 * min, { t: T0 - 3 * min }), 'meedoen')
assert.equal(W.widgetStaat(a, T0 + 5 * min, { t: T0 }), 'spelen')
assert.equal(W.widgetStaat(a, T0 + 20 * min, { t: T0 + 19 * min }), null)

// de klok
assert.equal(W.aftelTekst(14 * min + 32000), '14:32')
assert.equal(W.aftelTekst(5000), '0:05')
assert.equal(W.aftelTekst(1500), '0:02')
assert.equal(W.aftelTekst(-3000), '0:00')
assert.equal(W.aftelTekst(62 * min + 3000), '1:02:03')

// uitnodigingen lezen en de adressen
assert.deepEqual(W.leesUitnodiging('spelinvite:dammen:' + B + ':ab12'), { spel: 'dammen', van: B, sessie: 'ab12' })
for (const x of ['spelinvite:Dammen:' + B + ':s', 'spelinvite:dammen:x:s', 'spelinvite:dammen:' + B + ':<b>', 'e2e:x', null])
  assert.equal(W.leesUitnodiging(x), null, String(x))
assert.equal(W.nuSpelenAdres(B, 'dammen'), 'chat.html?vriend=' + B + '&speelNu=dammen')
assert.equal(W.belAdres(B, 'Bram'), 'bellen.html?vriend=' + B + '&naam=Bram') // 16 dec 2026: beltijd
assert.equal(W.meedoenAdres(B, { spel: 'dammen', sessie: 's1' }), 'chat.html?spelVriend=' + B + '&spelType=dammen&sessieId=s1&starterId=' + B)

// Home zet hem neer, de chat kent speelNu en doet mee als je vriend al uitnodigde; Engelse teksten
const idx = lees('index.html'), c = lees('chat.html'), en = lees('taal-en.js') + lees('speltijdwidget.js') /* 16 dec 2026: eigen Engels in de module */, m = lees('speltijdwidget.js')
assert.ok(idx.indexOf('<div id="speltijd-slot"></div>') < idx.indexOf('<div id="start-kaart-slot"></div>'))
// 16 dec 2026 (sneller opstarten): samen met het titelscherm (de namen van de spellen), als de pagina rustig is
assert.match(idx, /laadRustig\(\(\) => Promise\.all\(\[import\('\.\/speltijdwidget\.js\?v=\d+'\), laadTitelscherm\(\)\]\)\.then\(\(\[m, ts\]\) => m\.startSpeltijdWidget\(/)
assert.match(c, /const speelNu = urlParams\.get\('speelNu'\)/)
assert.match(c, /afspraakNu\(supabase, huidigeUser\.id, directVriend, speelNu\)/)
assert.match(c, /if \(u\) return window\.speelMee\(spel, u\.sessie, vriend\)/)
assert.match(c, /startSpel: spel => speelOfDoeMee\(spel\)/)
for (const [, zin] of m.matchAll(/T\('([^']+)'/g)) assert.ok(en.includes(JSON.stringify(zin) + ':') || en.includes("'" + zin + "':"), 'Engels voor: ' + zin)
console.log('speltijdwidget: ok')
