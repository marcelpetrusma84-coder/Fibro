// test-groepstempel.mjs (31 dec 2026, lijst van dusty): in een groep kan niemand op naam van een ander spelen, tekenen of
// ongezien meeluisteren (groepstempel.js, groepspel.js, groepbord.js, groepbellen.js).
import assert from 'node:assert/strict'
const doos = new Map()
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k) }
const { genereerKeypair } = await import('../../crypto.js'), { maakStempel } = await import('../../groepstempel.js')
const { maakGroepSpel } = await import('../../groepspel.js'), { maakGroepBord } = await import('../../groepbord.js')
const wacht = ms => new Promise(r => setTimeout(r, ms))
const id = n => 'aaaaaaaa-0000-4000-8000-00000000000' + n, A = id(1), B = id(2), C = id(3)
const kp = { [A]: await genereerKeypair(), [B]: await genereerKeypair(), [C]: await genereerKeypair() }
const sleutel = ik => () => ({ mijnPriv: kp[ik].privateKeyB64, mijnPub: kp[ik].publicKeyB64, leden: Object.keys(kp).map(x => ({ id: x, public_key: kp[x].publicKeyB64 })), pubVan: x => kp[x]?.publicKeyB64 || null })
const st = (ik, groepId = 'g1', nu) => maakStempel({ ik, groepId, sleutel: sleutel(ik), ...(nu ? { nu } : {}) })

// ── De stempel ──
const a = st(A), b = st(B), c = st(C)
const pak = await a.pakIn({ e: 'g', p: { x: 1 } }, [A, B, C])
assert.deepEqual(Object.keys(pak.m).sort(), [B, C]); assert.deepEqual(await b.pakUit(pak), { e: 'g', p: { x: 1 }, van: A })
assert.equal(await b.pakUit(pak), null, 'hetzelfde bericht telt maar één keer')
assert.deepEqual((await c.pakUit(JSON.parse(JSON.stringify(pak)))).van, A)
const vers = async o => ({ ...(await a.pakIn({ e: 'g', van: 'iemand' }, [B])), ...o })
assert.equal((await b.pakUit(await vers({}))).van, A, 'van = wie de stempel zette, niet wat in het bericht staat')
for (const [o, wat] of [[{ van: C }, 'een andere naam'], [{ b: '{"e":"start"}' }, 'een andere tekst'], [{ t: 9e15 }, 'een ander nummer'], [{ m: {} }, 'geen stempel'], [{ m: { [B]: 'AAAA' } }, 'een halve stempel'], [{ b: 5 }, 'geen tekst'], [{ t: 'x' }, 'geen nummer']])
  assert.equal(await b.pakUit(await vers(o)), null, wat + ': weg ermee')
assert.equal(await st(B, 'g2').pakUit(await vers({})), null, 'uit een andere groep')
const nep = await c.pakIn({ e: 'start' }, [B]); assert.equal(await b.pakUit({ ...nep, van: A }), null, 'C doet zich voor als A')
for (const x of [null, {}, { van: A }, 'tekst', { van: B, b: '{}', t: 1, m: { [B]: 'x' } }]) assert.equal(await b.pakUit(x), null)

// ── Een groepsspel: de stand alleen van de gastheer, een zet alleen van wie op die stoel zit ──
const regels = { aanZet: s => s.aan, geldigeStand: s => !!s && Array.isArray(s.zetten), computerStap: () => 'c', doeStap: (s, z, stap) => (s.aan === z ? { zetten: [...s.zetten, z + ':' + stap], aan: z % 3 + 1 } : null) }
function speler(zetel) {
  const h = {}, uit = []
  const kanaal = { on(_, f, fn) { h[f.event] = fn; return kanaal }, send(x) { uit.push(x) } }
  const g = maakGroepSpel({ kanaal, zetel, spelers: [A, B, C].map((x, i) => ({ zetel: i + 1, naam: 'n' + i, id: x })), regels, beurtMs: 1e6 })
  return { g, uit, komt: (event, payload, van) => h[event]({ payload, ...(van ? { van } : {}) }) }
}
const gast = speler(2), S1 = { zetten: [], aan: 2 }
gast.komt('opnieuw', { staat: S1, nr: 0, spelId: 5 }, C); assert.equal(gast.g.staat(), null, 'C kan geen spel beginnen namens de gastheer')
gast.komt('opnieuw', { staat: S1, nr: 0, spelId: 5 }, A); assert.equal(gast.g.staat(), S1)
gast.komt('stand', { staat: { zetten: ['nep'], aan: 3 }, nr: 9, spelId: 5 }, C); assert.equal(gast.g.staat(), S1, 'en geen eigen stand opdringen')
const host = speler(1); host.g.start({ zetten: [], aan: 2 }); const sid = host.uit.at(-1).payload.spelId
host.komt('actie', { zetel: 2, spelId: sid, stap: 'x' }, C); assert.deepEqual(host.g.staat().zetten, [], 'C zet niet voor B')
host.komt('weg', { zetel: 2 }, C); assert.equal(host.g.computer(2), false, 'C stuurt B niet weg')
host.komt('actie', { zetel: 2, spelId: sid, stap: 'x' }, B); assert.deepEqual(host.g.staat().zetten, ['2:x'], 'B zelf wel')
const twee = speler(2); twee.komt('opnieuw', { staat: S1, nr: 0, spelId: 5 }); assert.equal(twee.g.staat(), S1, "met z'n tweeën in de chat (geen van): zoals altijd")
host.g.stop(); gast.g.stop(); twee.g.stop()

// ── Het tekenbord ──
const net = []; const bord = ik => maakGroepBord({ ik, groepId: 'g1', sleutel: sleutel(ik), kanaal: () => ({ send: async m => { net.push(m.payload); return 'ok' } }), opVerander() {} })
const lever = async (naar, filter = () => true) => { await wacht(30); for (const m of net.splice(0)) if (filter(m)) await naar.ontvang(m) }
const bA = bord(A), bB = bord(B); const lijn = x => ({ kleur: '#8b3fd1', dikte: 3, p: [[x, 0.1], [x, 0.2]] })
await bA.teken(lijn(0.1)); await lever(bB); assert.equal(bB.lijnen().length, 1); const vanA = bB.lijnen()[0]
// C stuurt B een 'staat' waarin de lijn van A weg is, met een lijn op naam van B
doos.set('fibro_bord_g1_' + C, JSON.stringify({ lijnen: [{ id: 'nepnepnep1', van: B, kleur: '#8b3fd1', dikte: 3, p: [[0.5, 0.5]], tijd: Date.now() }, { id: 'vancvancc1', van: C, kleur: '#8b3fd1', dikte: 3, p: [[0.6, 0.6]], tijd: Date.now() }], weg: [vanA.id], wis: 0 }))
const bC = bord(C); await bC.ontvang({ soort: 'vraag', van: B }); await lever(bB)
assert.deepEqual(bB.lijnen().map(l => l.van).sort(), [A, C], 'de lijn van A blijft, die van C komt erbij, niets op naam van B')
await bA.ontvang; { const { versleutelGroepsBytes } = await import('../../groepsleutel.js'); const s = sleutel(A)()
  const zend = async (soort, o) => { const p = await versleutelGroepsBytes(new TextEncoder().encode(JSON.stringify(o)), { groepId: 'g1', van: A, mijnPriv: s.mijnPriv, leden: s.leden }); await bB.ontvang({ soort, van: A, t: p.t, d: btoa(Array.from(p.d, x => String.fromCharCode(x)).join('')), k: p.k }) }
  await zend('weg', { id: vanA.id }); assert.deepEqual(bB.lijnen().map(l => l.van), [C], 'A zelf mag zijn eigen lijn weghalen')
  // de klok van A loopt een uur voor en hij wist het bord: nieuwe lijnen komen gewoon
  const straks = Date.now() + 3600e3; await zend('wis', { tijd: straks }); assert.equal(bB.lijnen().length, 0)
  await wacht(5); await bB.teken(lijn(0.3)); assert.equal(bB.lijnen().length, 1, 'na een wis met een verkeerde klok kun je gewoon tekenen')
  await zend('wis', { tijd: straks }); assert.equal(bB.lijnen().length, 1, 'dezelfde wis telt niet nog een keer') }

// ── Bellen in de groep: alleen wie zichtbaar meedoet ──
const peers = []
globalThis.RTCPeerConnection = class { constructor() { this.signalingState = 'stable'; peers.push(this) } addTrack() {} addTransceiver() {} getSenders() { return [] } async setRemoteDescription(d) { this.remoteDescription = d } async createAnswer() { return { type: 'answer', sdp: 'a' } } async createOffer() { return { type: 'offer', sdp: 'o' } } async setLocalDescription() {} async addIceCandidate(x) { (this.ice ||= []).push(x) } close() { this.dicht = true } }
globalThis.window = globalThis.window || {}; Object.defineProperty(globalThis, 'navigator', { value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [], getVideoTracks: () => [], getAudioTracks: () => [] }) } }, configurable: true })
const bron = (await import('node:fs')).readFileSync(new URL('../../groepbellen.js', import.meta.url), 'utf8')
assert.match(bron, /if \(!magErbij\(van\)\) \{ laatWachten\(van, sein\); return \}/, 'een aanbod van wie niet in de lijst staat, wacht'); assert.match(bron, /peers\.size < max - 1/, 'en nooit meer dan het maximum')
console.log('test-groepstempel: stempel, spel, tekenbord en bellen kloppen')
process.exit(0)
