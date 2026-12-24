// test-opdekast.mjs (24 dec 2026, Marcel): de regels van 🖼️ Op de kast (opdekast.js), zonder browser.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
// alleen de regels: zonder de verbinding (paren.js en p2pfoto.js praten met de server)
const bron = lees('opdekast.js').replace(/^import .*$/gm, '')
const K = await import('data:text/javascript,' + encodeURIComponent(bron))
const opslag = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }
const A = 'aaaaaaaa-0000-4000-8000-000000000001'

// in het begin mag niemand iets op je kast zetten
const ls = opslag()
assert.deepEqual(K.leesKast('u', ls), { mag: [], groot: false })
K.bewaarKast('u', { mag: [A, '<script>'] }, ls); K.bewaarKast('u', { groot: true }, ls)
assert.deepEqual(K.leesKast('u', ls), { mag: [A], groot: true }, 'alleen echte ids, en de rest blijft staan')
ls.setItem('fibro_opdekast_u', 'kapot'); assert.deepEqual(K.leesKast('u', ls), { mag: [], groot: false })

// wat er binnenkomt wordt nagekeken
const foto = (n, type = 'image/jpeg') => ({ size: n, type }), ref = 'abcdef123456'
assert.deepEqual(K.controleer(foto(10), { wat: 'kast', ref, tekst: ' Hoi ' }), { ref, tekst: 'Hoi', foto: true })
assert.equal(K.controleer(foto(K.MAX_BYTES + 1), { wat: 'kast', ref }), null, 'te groot')
assert.equal(K.controleer(foto(10, 'image/svg+xml'), { wat: 'kast', ref }), null, 'geen svg')
assert.equal(K.controleer(foto(10), { ref }), null, 'een gewone chatfoto hoort niet op de kast')
assert.equal(K.controleer(foto(10), { wat: 'kast', ref: '../x' }), null)
assert.equal(K.controleer(foto(1, 'text/plain'), { wat: 'kast', ref, alleenTekst: true, tekst: '  ' }), null, 'leeg berichtje')
assert.equal(K.controleer(foto(1, 'text/plain'), { wat: 'kast', ref, alleenTekst: true, tekst: 'x'.repeat(500) }).tekst.length, K.MAX_TEKST)

// 's nachts donker, van 22:00 tot 7:00
for (const [u, donker] of [[21, false], [22, true], [3, true], [6, true], [7, false]]) assert.equal(K.nacht(new Date(2026, 11, 24, u)), donker, u + ' uur')

// foto en tekst gaan nooit in een seintje over de server
for (const [, inhoud] of lees('opdekast.js').matchAll(/stuurNaar\([^,]+, '[^']+', (\{[^}]*\})/g)) assert.doesNotMatch(inhoud, /tekst|blob|foto/, inhoud)
console.log('test-opdekast: alles goed')
