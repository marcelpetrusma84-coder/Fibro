// test-sleutelbewaren.mjs (30 dec 2026) - de chatsleutel en de herstelcode raken niet kwijt als het internet hapert.
// Met de echte versleuteling (crypto.js) en een nagemaakte server.   node tests/security/test-sleutelbewaren.mjs
import assert from 'node:assert/strict'
const kast = new Map()
globalThis.localStorage = { getItem: k => kast.has(k) ? kast.get(k) : null, setItem: (k, v) => { kast.set(k, String(v)) }, removeItem: k => kast.delete(k) }
console.warn = console.error = () => {}
const { zorgVoorSleutel, maakEnBewaarHerstelcode } = await import('../../sleutelbewaren.js')
const C = await import('../../crypto.js')
const UID = 'u1', SLEUTEL = 'fibro_privkey_u1', wacht = [1, 1]
const oud = await C.genereerKeypair(), ander = await C.genereerKeypair()

// Een nagemaakte server. rij = het profiel (null: geen rij te zien). lees/schrijf: fouten die eerst komen.
function server({ rij, leesFout = 0, schrijfFout = 0, kluisFout = 0, tussendoor = null, antwoordWeg = false }) {
  const s = { rij, kluis: null, gelezen: 0, geschreven: 0 }
  s.client = { from(tabel) {
    const v = {}
    const q = {
      select() { if (!v.actie) v.actie = 'lees'; return q }, eq() { return q }, is(k, w) { v.leeg = k; return q },
      update(w) { v.actie = 'update'; v.w = w; return q }, upsert(w) { v.actie = 'upsert'; v.w = w; return q },
      maybeSingle() { return q },
      async doe() {
        if (v.actie === 'lees') { s.gelezen++; if (leesFout-- > 0) return { data: null, error: { message: 'weg' } }; return { data: s.rij && { ...s.rij }, error: null } }
        if (v.actie === 'update') {
          s.geschreven++
          if (tussendoor) { tussendoor(s); tussendoor = null }
          if (schrijfFout-- > 0) return { data: null, error: { message: 'weg' } }
          if (!s.rij || (v.leeg && s.rij[v.leeg] != null)) return { data: [], error: null }
          Object.assign(s.rij, v.w)
          if (antwoordWeg) { antwoordWeg = false; return { data: null, error: { message: 'antwoord kwijt' } } }
          return { data: [{ id: UID }], error: null }
        }
        assert.equal(tabel, 'sleutel_kluis')
        if (kluisFout-- > 0) return { data: null, error: { message: 'weg' } }
        s.kluis = v.w; return { data: null, error: null }
      },
      then(a, b) { return q.doe().then(a, b) },
    }
    return q
  } }
  return s
}
const zet = k => { kast.clear(); if (k) kast.set(SLEUTEL, k) }

// ── 1. lezen lukt niet: de sleutel op dit toestel blijft, en de server verandert niet ──
{
  zet(oud.privateKeyB64)
  const s = server({ rij: { public_key: oud.publicKeyB64 }, leesFout: 99 })
  assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'onbekend')
  assert.equal(kast.get(SLEUTEL), oud.privateKeyB64, 'de oude sleutel staat er nog'); assert.equal(s.rij.public_key, oud.publicKeyB64); assert.equal(s.geschreven, 0)
  assert.equal(s.gelezen, 3, 'hij probeert het drie keer')
}
// ── 2. geen sleutel op dit toestel en lezen lukt niet: geen nieuwe maken ──
{ zet(null); const s = server({ rij: { public_key: oud.publicKeyB64 }, leesFout: 99 })
  assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'onbekend'); assert.equal(kast.size, 0); assert.equal(s.geschreven, 0) }
// ── 3. geen rij te zien (verlopen inlog): ook niets doen ──
{ zet(oud.privateKeyB64); const s = server({ rij: null }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'onbekend'); assert.equal(kast.get(SLEUTEL), oud.privateKeyB64); assert.equal(s.geschreven, 0) }
// ── 4. één keer haperen: daarna gewoon goed ──
{ zet(oud.privateKeyB64); const s = server({ rij: { public_key: oud.publicKeyB64 }, leesFout: 1 }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'compleet'); assert.equal(s.geschreven, 0) }
// ── 5. wel op de server, niet hier: 'mist', niets maken ──
{ zet(null); const s = server({ rij: { public_key: oud.publicKeyB64 } }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'mist'); assert.equal(kast.size, 0); assert.equal(s.geschreven, 0) }
// ── 6. wel hier, niet op de server: het openbare deel van DEZE sleutel erop zetten ──
{ zet(oud.privateKeyB64); const s = server({ rij: { public_key: null } }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'aangevuld')
  assert.equal(kast.get(SLEUTEL), oud.privateKeyB64); assert.equal(s.rij.public_key, oud.publicKeyB64, 'het hoort bij de sleutel op dit toestel') }
// ── 7. nergens een sleutel: een nieuwe, en de twee helften horen bij elkaar ──
{ zet(null); const s = server({ rij: { public_key: null } }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'nieuw')
  assert.equal(await C.eigenPubliekeSleutel(kast.get(SLEUTEL)), s.rij.public_key) }
// ── 8. bewaard, maar het antwoord raakte kwijt: de tweede poging ziet dat het de eigen sleutel is ──
{ zet(null); const s = server({ rij: { public_key: null }, antwoordWeg: true }); assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'nieuw')
  assert.equal(await C.eigenPubliekeSleutel(kast.get(SLEUTEL)), s.rij.public_key) }
// ── 9. een ander toestel was net eerder: die sleutel blijft staan, de onze gaat weg ──
{ zet(null); const s = server({ rij: { public_key: null }, tussendoor: x => { x.rij.public_key = ander.publicKeyB64 } })
  assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'mist'); assert.equal(s.rij.public_key, ander.publicKeyB64); assert.equal(kast.size, 0) }
// ── 10. het toestel is vol: dan ook niets naar de server ──
{ zet(null); const s = server({ rij: { public_key: null } }), echt = localStorage.setItem; localStorage.setItem = () => { throw new Error('vol') }
  assert.equal(await zorgVoorSleutel(s.client, UID, { wacht }), 'onbekend'); localStorage.setItem = echt; assert.equal(s.rij.public_key, null) }

// ── de herstelcode ──
{ const s = server({ rij: null, kluisFout: 99 }); await assert.rejects(maakEnBewaarHerstelcode(s.client, UID, oud.privateKeyB64, { wacht }), e => e.code === 'niet-bewaard'); assert.equal(s.kluis, null) }
{ const s = server({ rij: null, kluisFout: 1 }), code = await maakEnBewaarHerstelcode(s.client, UID, oud.privateKeyB64, { wacht })
  assert.equal(s.kluis.user_id, UID); assert.equal(await C.ontsleutelPrivateKey(s.kluis.blob, code), oud.privateKeyB64, 'met de getoonde code krijg je je sleutel terug') }

console.log('ok: sleutelbewaren')
process.exit(0)
