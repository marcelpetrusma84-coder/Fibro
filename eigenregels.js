// eigenregels.js (31 dec 2026, Marcel: 'op hetzelfde wifi-netwerk dat de data gesynct wordt'): de regels van je eigen pc.
//
// In gewone woorden: met 🔗 Apparaat koppelen (koppelen.js) kies je op je telefoon 'mijn eigen apparaat'. Dan stopt de
// koppeling niet na 12 uur, en werkt je telefoon die pc vanzelf bij als Stekky op allebei open staat (eigentoestel.js).
// Je telefoon is de baas: wat daar veranderde of wegging, verandert of verdwijnt ook op de pc. Andersom gaat er niets.
//   - leesToestellen / bewaarToestel / haalToestelWeg   op je TELEFOON: welke eigen apparaten, elk met een geheim (de band)
//   - maakBand, dicht, open, lijnSleutels               met de band herkennen ze elkaar; de server kan niet meelezen
//   - vinger(waarde)                                    een kort kenmerk van een stukje, om te zien of het veranderd is
//   - verschil(...)                                     wat moet de pc halen, en wat moet er weg?
//   - publiekeIps, zelfdeNet, kandidaten, zonderKandidaten   zitten ze op dezelfde wifi? Anders alleen adressen binnen huis
import { naarB64, vanB64, magMeeLs, magMeeDb } from './koppelregels.js?v=1'
const enc = new TextEncoder(), dec = new TextDecoder()
const LIJST = uid => 'fibro_eigen_toestellen_' + uid
export const heeftToestellen = (ls = globalThis.localStorage) => { try { for (let i = 0; i < ls.length; i++) if (ls.key(i).startsWith(LIJST(''))) return true } catch (e) {} return false }

export function leesToestellen(ls, uid) { try { const l = JSON.parse(ls.getItem(LIJST(uid)) || '{}'); return l && typeof l === 'object' && !Array.isArray(l) ? l : {} } catch (e) { return {} } }
function zet(ls, uid, l) { if (Object.keys(l).length) ls.setItem(LIJST(uid), JSON.stringify(l)); else ls.removeItem(LIJST(uid)) }
export const bewaarToestel = (ls, uid, id, t) => zet(ls, uid, { ...leesToestellen(ls, uid), [id]: t })
export function haalToestelWeg(ls, uid, id) { const l = leesToestellen(ls, uid); delete l[id]; zet(ls, uid, l) }
// Alleen de apparaten houden die de server nog kent (rijen van koppel_lijst)
export function ruimToestellenOp(ls, uid, ids) { const l = leesToestellen(ls, uid); for (const id of Object.keys(l)) if (!ids.includes(id)) delete l[id]; zet(ls, uid, l) }

// ── De band: 32 willekeurige bytes die alleen deze twee toestellen kennen ──
export const maakBand = () => naarB64(crypto.getRandomValues(new Uint8Array(32)))
async function sleutel(band, zout, info) {
  const basis = await crypto.subtle.importKey('raw', vanB64(band), 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(zout), info: enc.encode('stekky-eigen-v1|' + info) }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
// Een seintje over het kanaal (elkaar vinden): dicht voor de server en voor andere apparaten
export async function dicht(band, id, o) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sleutel(band, id, 'sein'), enc.encode(JSON.stringify(o))))
  const b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); return naarB64(b)
}
export async function open(band, id, tekst) {
  try { const b = vanB64(tekst); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await sleutel(band, id, 'sein'), b.subarray(12)))) } catch (e) { return null }
}
// Voor elke keer bijwerken nieuwe sleutels, één per richting. n1 en n2: van elk toestel een willekeurig getal.
export const willekeurig = () => naarB64(crypto.getRandomValues(new Uint8Array(16)))
export async function lijnSleutels(band, id, n1, n2) {
  const zout = [id, n1, n2].join('|')
  return { heen: await sleutel(band, zout, 'telefoon-pc'), terug: await sleutel(band, zout, 'pc-telefoon') }
}

// ── Het kenmerk ── Van iets groots alleen de lengte en vijf stukjes: anders moet je telefoon steeds alle foto's doorlezen.
const STUKJE = 1024
const plekken = n => (n <= 5 * STUKJE ? [[0, n]] : [0, 0.25, 0.5, 0.75, 1].map(d => { const b = Math.floor((n - STUKJE) * d); return [b, b + STUKJE] }))
export async function vinger(waarde) {
  const loop = async w => {
    if (typeof w === 'string') return ['s', w.length, plekken(w.length).map(([a, b]) => w.slice(a, b))]
    const blob = typeof Blob !== 'undefined' && w instanceof Blob
    if (blob || w instanceof ArrayBuffer || ArrayBuffer.isView(w)) {
      const n = blob ? w.size : w.byteLength, uit = []
      const b = blob ? null : w instanceof ArrayBuffer ? new Uint8Array(w) : new Uint8Array(w.buffer, w.byteOffset, w.byteLength)
      for (const [a, z] of plekken(n)) uit.push(naarB64(blob ? await w.slice(a, z).arrayBuffer() : b.slice(a, z)))
      return ['b', blob ? w.type : '', n, uit]
    }
    if (Array.isArray(w)) { const uit = []; for (const x of w) uit.push(await loop(x)); return ['l', uit] }
    if (w && typeof w === 'object') { const uit = []; for (const k of Object.keys(w).sort()) if (w[k] !== undefined) uit.push([k, await loop(w[k])]); return ['o', uit] }
    return w === undefined ? null : w
  }
  return naarB64(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify(await loop(waarde))))).slice(0, 16)
}

// ── Wat moet er gebeuren? ── lijst = de kenmerken van je telefoon nu, mijn = die van de vorige keer (op de pc).
// Namen: 'l:' + naam (localStorage) of 'd:' + naam (foto's en andere bestanden).
export const magMee = (naam, uid) => (naam.startsWith('l:') ? magMeeLs(naam.slice(2), uid) : naam.startsWith('d:') && magMeeDb(naam.slice(2), uid))
const GESPREK = /^l:fibro_chatlog/ // je pc haalt zijn berichten zelf op: die van je telefoon alleen als er hier nog niets is
export function verschil({ lijst, mijn, uid, blijft = [], blijftDb = [], heeft = () => false }) {
  if (!lijst || !lijst['l:fibro_privkey_' + uid]) throw new Error('lijst') // dan klopt er iets niet op je telefoon
  const vast = new Set([...blijft.map(k => 'l:' + k), ...blijftDb.map(k => 'd:' + k)])
  const mag = k => magMee(k, uid) && !vast.has(k)
  const geef = Object.keys(lijst).filter(k => mag(k) && lijst[k] !== mijn[k] && !(GESPREK.test(k) && heeft(k)))
  // Heeft je telefoon opeens geen enkele foto meer, dan is daar iets mis: hier niets weggooien
  const nogFotos = Object.keys(lijst).some(k => k.startsWith('d:'))
  const weg = Object.keys(mijn).filter(k => !(k in lijst) && mag(k) && (k.startsWith('l:') || nogFotos) && !GESPREK.test(k))
  return { geef, weg }
}

// ── Dezelfde wifi? ── Op dezelfde wifi zie je er van buiten hetzelfde uit (één internetadres). Zo niet, dan proberen ze
// elkaar alleen binnen huis te vinden: buiten je wifi lukt dat niet, en dan gaat er ook geen mobiele data aan op.
export const kandidaten = sdp => String(sdp || '').split(/\r?\n/).filter(r => r.startsWith('a=candidate:')).map(r => r.slice(2))
export const zonderKandidaten = sdp => String(sdp || '').split(/\r?\n/).filter(r => !/^a=(candidate:|end-of-candidates)/.test(r)).join('\r\n')
const soort = k => (/ typ (\w+)/.exec(k) || [])[1]
export const publiekeIps = sdp => [...new Set(kandidaten(sdp).filter(k => soort(k) === 'srflx').map(k => k.split(' ')[4]))]
export const zelfdeNet = (a, b) => publiekeIps(a).some(ip => publiekeIps(b).includes(ip))
export const bruikbaar = (sdp, zelfde) => kandidaten(sdp).filter(k => zelfde ? soort(k) !== 'relay' : soort(k) === 'host')
