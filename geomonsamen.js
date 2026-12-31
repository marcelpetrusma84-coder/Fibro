// geomonsamen.js (v1, 10 dec 2026, Marcel) - Geomon: samen lopen met een vriend.
//
// In gewone woorden:
//   - Zet je "👥 Samen lopen" aan (en je radar), dan merkt Stekky het als een vriend die ook Geomon speelt bij je is
//     (ongeveer 25 meter). Dan lopen jullie samen: dezelfde signalen op de radar, en een wilde geomon bevechten jullie
//     samen: ieder met zijn eigen geomon, tegen twee wilde of een wilde met een kist (geomondubbel.js).
//   - Je plek gaat nergens heen. De wereld is verdeeld in vakjes van 25 bij 25 meter. v2 (31 dec 2026, dusty van Tweakers):
//     eerst stuurde je telefoon een vingerafdruk van je vakje, en die kon een vriend terugrekenen door alle vakjes van
//     Nederland te proberen. Nu gaat er alleen een vraag en een antwoord heen en weer, allebei op slot:
//       vraag:     mijn vakje, op slot met een geheim getal dat alleen ik heb (elke keer een ander)
//       antwoord:  die vraag, en jouw vakje met de 8 eromheen (door elkaar gehusseld), op slot met JOUW geheime getal
//     Ik doe mijn slot er ook op, en kijk of er twee gelijk zijn. Zo ja: je bent bij me. Zo nee: ik weet verder niets, en er
//     valt niets terug te rekenen (rekenen met punten op de kromme P-256, zoals bij de chatsleutels). Elk antwoord is dus
//     goed voor één gok, en er zijn er hoogstens 50 per 10 minuten. Alles staat vast op wie vraagt en wie antwoordt: een
//     antwoord terugkaatsen werkt niet. Het gaat via het afgeschermde kanaal van jullie twee (paren.js).
//   - Weinig data: een vraag is 100 bytes en een antwoord 600, alleen als je een stukje loopt (of elke 15 seconden).
//   - Bij elkaar = in de laatste 75 seconden een passend antwoord gehad. Wie het kleinste id heeft, is de "baas" (host):
//     zijn telefoon bewaart de signalen en rekent het gevecht uit; de ander krijgt het te zien.
// Geen DOM. Te testen in Node (tests/ui/test-geomon-samen.mjs) met een nep-verbinding.
//
//   vakVan(lat, lon) -> { x, y }          vakPunt(x, y, vraagt, antwoordt) -> Promise<punt op de kromme>
//   const s = maakSamen({ ikId, verbinding: { stuurNaar, opBericht, onlineVrienden }, nu, opWijziging })
//   s.positie(pos)  s.metgezel() (vriend-id of null)  s.ikBaas(vriend)  s.stuur(vriend, soort, data)  s.op(soort, fn)  s.stop()

export const VAK = 25                  // meter
export const BIJ_GELDIG = 75e3         // zo lang telt een passend antwoord
export const STUUR_ELKE = 15e3         // hooguit zo vaak als je stilstaat
export const MIN_STAP = 8              // meter: bij een stap van zoveel meter meteen opnieuw
export const VRAAG_MIN = 8e3           // aan dezelfde vriend nooit vaker dan dit
export const ANTWOORD_MIN = 6e3, ANTWOORD_MAX = 50, ANTWOORD_TIJD = 600e3 // hoogstens zoveel antwoorden per vriend
export const SAMEN_VECHT = 100         // meter: verder weg vecht je niet samen (de afspraak van Marcel)
const M_PER_GRAAD = 111320

export function vakVan(lat, lon) {
  const cos = Math.cos(Math.round(lat) * Math.PI / 180)       // afgerond: bij twee vrienden vlak bij elkaar hetzelfde
  return { x: Math.floor(lon * M_PER_GRAAD * cos / VAK), y: Math.floor(lat * M_PER_GRAAD / VAK) }
}

// ── De sloten: P-256, alleen de x van een punt (de y rekenen we uit; welke van de twee maakt voor de uitkomst niets uit) ──
const PRIEM = 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n
const B_KROMME = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn
const naarGetal = b => { let h = '0x'; for (const x of b) h += x.toString(16).padStart(2, '0'); return BigInt(h) }
const naarBytes = g => { const h = g.toString(16).padStart(64, '0'); return Uint8Array.from({ length: 32 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16)) }
const macht = (g, e) => { let r = 1n; g %= PRIEM; for (; e; e >>= 1n) { if (e & 1n) r = r * g % PRIEM; g = g * g % PRIEM } return r }
export const naarB64 = b => btoa(String.fromCharCode(...b))
export const vanB64 = t => { try { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)); return b.length === 32 ? b : null } catch (e) { return null } }
// x -> het hele punt (65 bytes), of null als er op de kromme geen punt met deze x is
export function puntVan(b) {
  const x = naarGetal(b)
  if (x >= PRIEM) return null
  const kwadraat = (x * x * x + (PRIEM - 3n) * x + B_KROMME) % PRIEM, y = macht(kwadraat, (PRIEM + 1n) / 4n)
  if (y * y % PRIEM !== kwadraat) return null
  const uit = new Uint8Array(65); uit[0] = 4; uit.set(b, 1); uit.set(naarBytes(y), 33); return uit
}
// Een vakje -> een punt. Wie vraagt en wie antwoordt hoort erbij: zo is een antwoord nergens anders voor te gebruiken.
export async function vakPunt(x, y, vraagt, antwoordt) {
  for (let i = 0; ; i++) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(['geomon-samen-2', vraagt, antwoordt, x, y, i].join('|'))))
    const p = puntVan(h); if (p) return p
  }
}
const nieuwSlot = async () => (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])).privateKey
async function opSlot(slot, punt) {
  const pub = await crypto.subtle.importKey('raw', punt, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, slot, 256))
}
// De vraag, het antwoord, en: is hij bij mij?
export async function maakVraag(pos, ik, vriend) {
  const { x, y } = vakVan(pos.lat, pos.lon), slot = await nieuwSlot()
  return { slot, x: naarB64(await opSlot(slot, await vakPunt(x, y, ik, vriend))) }
}
export async function maakAntwoord(pos, vraagX, ik, vriend) {
  const b = typeof vraagX === 'string' && vanB64(vraagX), punt = b && puntVan(b)
  if (!punt) return null
  const { x, y } = vakVan(pos.lat, pos.lon), slot = await nieuwSlot(), l = []
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) l.push(naarB64(await opSlot(slot, await vakPunt(x + dx, y + dy, vriend, ik))))
  for (let i = l.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [l[i], l[j]] = [l[j], l[i]] } // anders zie je aan de plek in de rij aan welke kant hij is
  return { z: naarB64(await opSlot(slot, punt)), l }
}
export async function isPassend(slot, antwoord) {
  if (!antwoord || typeof antwoord.z !== 'string' || !vanB64(antwoord.z) || !Array.isArray(antwoord.l) || antwoord.l.length !== 9) return false
  for (const t of antwoord.l) {
    const b = typeof t === 'string' && vanB64(t), punt = b && puntVan(b)
    if (punt && naarB64(await opSlot(slot, punt)) === antwoord.z) return true
  }
  return false
}

const afstand = (a, b) => {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r
  return Math.sqrt(x * x + y * y) * 6371000
}

export function maakSamen({ ikId, verbinding, nu = () => Date.now(), opWijziging = () => {} }) {
  let pos = null, laatst = null, gestopt = false
  const bij = new Map()                      // vriend-id -> tijd van het laatste passende antwoord
  const open = new Map()                     // vriend-id -> { n, slot, t }: mijn laatste vraag aan hem
  const gaf = new Map()                      // vriend-id -> tijden van de antwoorden die ik gaf
  const af = []
  async function vraag(v) {
    const t = nu(), was = open.get(v)
    if (!pos || gestopt || (was && t - was.t < VRAAG_MIN)) return
    const n = naarB64(crypto.getRandomValues(new Uint8Array(9))), mijn = { n, slot: null, t }
    open.set(v, mijn)
    try { const q = await maakVraag(pos, ikId, v); mijn.slot = q.slot; if (!gestopt) verbinding.stuurNaar(v, 'geomon-vraag', { n, x: q.x }) } catch (e) {}
  }
  const vraagRond = () => { for (const v of verbinding.onlineVrienden?.() || []) vraag(v) }
  af.push(verbinding.opBericht('geomon-vraag', async (data, van) => {
    if (!pos || gestopt || !data || typeof data.n !== 'string' || data.n.length > 20) return
    const t = nu(), eerder = (gaf.get(van) || []).filter(x => t - x < ANTWOORD_TIJD)
    if (eerder.length >= ANTWOORD_MAX || t - (eerder.at(-1) ?? -1e12) < ANTWOORD_MIN) return
    gaf.set(van, [...eerder, t])
    const a = await maakAntwoord(pos, data.x, ikId, van)
    if (!a || gestopt) return
    try { verbinding.stuurNaar(van, 'geomon-antwoord', { n: data.n, ...a }) } catch (e) {}
    if (!isBij(van)) vraag(van)               // hij speelt ook: kijk meteen zelf (zijn woord is niet genoeg)
  }))
  af.push(verbinding.opBericht('geomon-antwoord', async (data, van) => {
    const mijn = open.get(van)
    if (gestopt || !data || !mijn?.slot || data.n !== mijn.n || nu() - mijn.t > 20e3) return
    const slot = mijn.slot; mijn.slot = null   // een vraag telt voor één antwoord
    if (!(await isPassend(slot, data)) || gestopt) return
    const nieuw = !isBij(van)
    bij.set(van, nu())
    if (nieuw) opWijziging()
  }))
  const isBij = v => bij.has(v) && nu() - bij.get(v) < BIJ_GELDIG
  return {
    positie(p) {
      if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return
      const was = this.metgezel()
      pos = { lat: p.lat, lon: p.lon }
      const t = nu()
      if (!laatst || t - laatst.t >= STUUR_ELKE || afstand(laatst.pos, pos) >= MIN_STAP) { laatst = { t, pos }; vraagRond() }
      if (was && !this.metgezel()) opWijziging()           // je vriend is uit beeld
    },
    metgezel() { for (const [v] of [...bij].sort((a, b) => b[1] - a[1])) if (isBij(v)) return v; return null },
    bijIs: isBij,
    ikBaas: v => ikId < v,
    stuur(v, soort, data) { try { return verbinding.stuurNaar(v, soort, data) } catch (e) { return 'fout' } },
    op(soort, fn) { const a = verbinding.opBericht(soort, fn); af.push(a); return a },
    stop() { gestopt = true; for (const a of af) { try { a?.() } catch (e) {} } bij.clear(); open.clear() },
  }
}
