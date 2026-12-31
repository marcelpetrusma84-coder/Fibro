// koppelregels.js (30 dec 2026, Marcel: "een ander apparaat tijdelijk koppelen met een QR-code en 4 cijfers")
// De regels van 🔗 Apparaat koppelen, zonder scherm: de code in de QR, wat er mee gaat, en het versleutelde vervoer.
//   koppelen.js      de schermen op je telefoon en op het andere apparaat
//   koppelwacht.js   op het gekoppelde apparaat: is de koppeling nog geldig? Zo niet, alles wissen
//
// Waarom de server niet mee kan lezen: het andere apparaat maakt zelf een sleutelpaar. In de QR-code staat een
// vingerafdruk van zijn publieke sleutel. Je telefoon controleert die, en versleutelt daarna alles voor precies dat
// apparaat (ECDH P-256 + HKDF + AES-GCM), bovenop de versleuteling van de rechtstreekse verbinding.
export const VLAG = 'fibro_gekoppeld' // staat alleen op een gekoppeld (geleend) apparaat
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
const TEKENS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // zonder I, L, O, 0 en 1
const QR = 'stekky-koppel:1:'
const enc = new TextEncoder(), dec = new TextDecoder()

export function leesVlag(ls = globalThis.localStorage) {
  try { const v = JSON.parse(ls.getItem(VLAG) || 'null'); return v && v.id && v.uid ? v : null } catch (e) { return null }
}
export const isGeleend = (ls = globalThis.localStorage) => !!leesVlag(ls)
// 31 dec 2026: je eigen pc (vlag.blijvend en vlag.band): stopt niet na 12 uur, en je telefoon werkt hem bij (eigentoestel.js)
export const isEigen = (ls = globalThis.localStorage) => { const v = leesVlag(ls); return !!(v && v.blijvend && v.band) }

// ── Sleutels ──
export const naarB64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s) }
export const vanB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0))
export async function maakPaar() {
  const p = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
  return { prive: p.privateKey, publiek: naarB64(await crypto.subtle.exportKey('raw', p.publicKey)) }
}
// Twee sleutels: één voor elke richting, zodat een teller nooit twee keer met dezelfde sleutel voorkomt
export async function maakSleutels(prive, publiekAnder, id) {
  const ander = await crypto.subtle.importKey('raw', vanB64(publiekAnder), { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const basis = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'ECDH', public: ander }, prive, 256), 'HKDF', false, ['deriveKey'])
  const maak = info => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(id), info: enc.encode('stekky-koppel-v1|' + info) },
    basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { heen: await maak('telefoon-apparaat'), terug: await maak('apparaat-telefoon') }
}

// ── De code: 8 tekens om de aanvraag te vinden, en een vingerafdruk van de sleutel ──
export async function vingerafdruk(publiek) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('stekky-koppel|' + publiek)))
  let kort = ''
  for (let i = 0; i < 8; i++) kort += TEKENS[(h[i * 2] * 256 + h[i * 2 + 1]) % TEKENS.length]
  return { heel: naarB64(h).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), kort }
}
export const qrTekst = (kort, heel) => QR + kort + ':' + heel
export const typCode = (kort, afdruk) => (kort + afdruk).match(/.{4}/g).join('-')
// Wat er gescand of getypt is: { kort, afdruk } of null
export function leesCode(tekst) {
  const t = String(tekst || '').trim()
  if (t.startsWith(QR)) {
    const m = /^([A-Z2-9]{8}):([\w-]{43})$/.exec(t.slice(QR.length))
    return m ? { kort: m[1], afdruk: m[2] } : null
  }
  const s = t.toUpperCase().replace(/[\s-]/g, '')
  return /^[A-Z2-9]{16}$/.test(s) ? { kort: s.slice(0, 8), afdruk: s.slice(8) } : null
}
export async function pastBij(code, publiek) {
  const v = await vingerafdruk(publiek)
  return code.afdruk === v.heel || code.afdruk === v.kort
}

// ── Hoe heet dit apparaat ──
export function apparaatNaam(nav = globalThis.navigator) {
  const u = String(nav?.userAgent || '')
  const browser = /Edg/.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox|FxiOS/.test(u) ? 'Firefox'
    : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Browser'
  const op = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && Number(nav?.maxTouchPoints) > 1) ? 'iPad' : /Android/.test(u) ? 'Android'
    : /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : ''
  return op ? browser + ' (' + op + ')' : browser
}

// ── Wat gaat er mee ──
// Niet: je inlogpas, het slot en de meldingen van dit toestel, de verbindingspasjes, en Geomon (dat speel je op één plek,
// anders raak je iets kwijt of krijg je iets dubbel).
const NIET = /^(sb-|fibro_(gekoppeld|eigen_toestellen|tweede_toestel|reservekopie|geomon|appslot|turn_|toestel_geteld|bewust_uitloggen|opdekast_|sync_slot|sync_klaar|foutmelder|push_|online_melding|apk_|in_app|db_herladen|herlaad_|nieuweversie|opslagtip|tip_beginscherm|faceid_|herstelkaart|uitnodiging))/
export function magMeeLs(k, uid) {
  if (!k || NIET.test(k)) return false
  return k.includes(uid) || k.startsWith('vriend_') || (k.startsWith('fibro_') && !UUID.test(k))
}
export function magMeeDb(k, uid) {
  return typeof k === 'string' && !/geomon|opdekast|_kast_|^eigentoestel_/i.test(k) && (k.includes(uid) || k.startsWith('vriend_') || k.startsWith('groep_') || !UUID.test(k))
}

// ── Inpakken: een waarde uit de opslag wordt een lijstje bytes (tekst, foto's en andere bestanden) ──
const isBin = w => (typeof Blob !== 'undefined' && w instanceof Blob) || w instanceof ArrayBuffer || ArrayBuffer.isView(w)
export async function pakIn(waarde) {
  const stukken = []
  const loop = w => {
    if (isBin(w)) {
      const b = typeof Blob !== 'undefined' && w instanceof Blob
      stukken.push(w)
      return { $bin: stukken.length, $soort: b ? 'blob' : w instanceof ArrayBuffer ? 'buffer' : 'bytes', $mime: b ? w.type : '' }
    }
    if (Array.isArray(w)) return w.map(loop)
    if (w && typeof w === 'object') {
      const pr = Object.getPrototypeOf(w)
      if (pr !== Object.prototype && pr !== null) throw new Error('kan niet mee')
      return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, loop(v)]))
    }
    return w
  }
  const kop = loop(waarde)
  const uit = [enc.encode(JSON.stringify(kop))]
  for (const s of stukken) uit.push(s instanceof ArrayBuffer ? new Uint8Array(s) : ArrayBuffer.isView(s) ? new Uint8Array(s.buffer, s.byteOffset, s.byteLength) : new Uint8Array(await s.arrayBuffer()))
  return uit
}
export function pakUit(delen) {
  const loop = w => {
    if (Array.isArray(w)) return w.map(loop)
    if (w && typeof w === 'object') {
      if (Number.isInteger(w.$bin)) {
        const b = delen[w.$bin]
        return w.$soort === 'blob' ? new Blob([b], { type: String(w.$mime || '') }) : w.$soort === 'buffer' ? b.slice().buffer : b.slice()
      }
      return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, loop(v)]))
    }
    return w
  }
  return loop(JSON.parse(dec.decode(delen[0])))
}

// ── Over de lijn (DataChannel) ── luister: ook wat er al binnen was. maakStuur: wachten tot er weer ruimte is.
const slaap = ms => new Promise(r => setTimeout(r, ms))
export function luister(dc, fn) {
  const eerder = dc.wachtrij.splice(0)
  dc.onmessage = e => fn(e.data)
  eerder.forEach(fn)
}
export function maakStuur(dc) {
  dc.bufferedAmountLowThreshold = 256 * 1024
  return async b => {
    // 31 dec 2026: is het erg druk, dan zegt Chrome bij een lijn die net open is soms heel even weer 'connecting'. Dat is
    // niet dicht: even wachten. Eerder stopte het koppelen daar meteen mee (ongeveer 1 op de 150 keer).
    for (let i = 0; dc.readyState === 'connecting' && i < 500; i++) await slaap(20)
    while (dc.readyState === 'open' && dc.bufferedAmount > 1024 * 1024) {
      await Promise.race([new Promise(r => dc.addEventListener('bufferedamountlow', r, { once: true })), slaap(500)])
    }
    if (dc.readyState !== 'open') throw new Error('verbinding')
    dc.send(b)
  }
}

// ── Het vervoer: kleine versleutelde pakketjes, op volgorde (de teller is het volgnummer) ──
const STUK = 15 * 1024
const iv = n => { const b = new Uint8Array(12); new DataView(b.buffer).setUint32(8, n); return b }
export function maakZender(stuur, sleutel) { // stuur(Uint8Array) mag een belofte teruggeven (wachten tot er ruimte is)
  let n = 0, rij = Promise.resolve()
  const pakket = (soort, bytes) => {
    const b = new Uint8Array(1 + bytes.length); b[0] = soort; b.set(bytes, 1)
    // één voor één: ook als er twee tegelijk iets sturen (hartslag), komt alles op volgorde aan
    const klaar = rij.then(async () => stuur(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv(n++) }, sleutel, b))))
    rij = klaar.catch(() => {})
    return klaar
  }
  return {
    bericht: o => pakket(0, enc.encode(JSON.stringify(o))),
    async item(soort, naam, waarde) {
      const delen = await pakIn(waarde)
      await pakket(0, enc.encode(JSON.stringify({ s: 'item', soort, naam, maten: delen.map(d => d.length) })))
      for (const d of delen) for (let i = 0; i < d.length; i += STUK) await pakket(1, d.subarray(i, i + STUK))
    }
  }
}
// Een teken van leven: zolang er iets opschiet (stap), hoort het andere apparaat elke 10 seconden dat je nog bezig bent
export function hartslag(zender, ms = 10000) {
  let stap = 0, was = 0
  const t = setInterval(() => { if (stap !== was) { was = stap; zender.bericht({ s: 'bezig' }).catch(() => {}) } }, ms)
  return { stap: () => { stap++ }, stop: () => clearInterval(t) }
}
// opBericht(o) en opItem(soort, naam, waarde); geeft een functie voor elk binnengekomen pakketje.
// opStap: bij elk pakketje dat aan de beurt is. .af(): wacht tot alles wat al binnen was, ook verwerkt is.
export function maakOntvanger(sleutel, opBericht, opItem, opFout, opStap) {
  let n = 0, rij = Promise.resolve(), bezig = null, stuk = false
  const klaarItem = async () => {
    const { kop, bytes } = bezig; bezig = null
    let i = 0
    const delen = kop.maten.map(m => { const d = bytes.subarray(i, i + m); i += m; return d })
    let w; try { w = pakUit(delen) } catch (e) { return }
    await opItem(kop.soort, kop.naam, w)
  }
  const neem = data => {
    const nr = n++
    rij = rij.then(async () => {
      if (stuk) return
      opStap?.()
      const b = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv(nr) }, sleutel, data))
      if (b[0] === 1) {
        if (!bezig || bezig.op + b.length - 1 > bezig.bytes.length) throw new Error('volgorde')
        bezig.bytes.set(b.subarray(1), bezig.op); bezig.op += b.length - 1
        if (bezig.op === bezig.bytes.length) await klaarItem()
        return
      }
      const o = JSON.parse(dec.decode(b.subarray(1)))
      if (o.s !== 'item') { await opBericht(o); return }
      const totaal = o.maten.reduce((a, m) => a + m, 0)
      if (bezig || !(totaal > 0 && totaal <= 400 * 1048576)) throw new Error('maat')
      bezig = { kop: o, bytes: new Uint8Array(totaal), op: 0 }
    }).catch(e => { if (!stuk) { stuk = true; opFout(e) } })
  }
  neem.af = () => rij
  return neem
}
