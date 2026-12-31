// reservekopie.js (30 dec 2026, Marcel): 💾 een versleutelde reservekopie van wat je zelf maakte en spaarde, zonder scherm.
// Het scherm staat in reservekopie-ui.js; de opslagbak op de server in sql/reservekopie.sql.
//
// In gewone woorden:
//   - Wat gaat mee: je geomon, je Home (sinds 31 dec 2026), eigen levels, je stad in Citera, potjes en voortgang, en je
//     Studio-spellen (als dat past). Niet: foto's, muziek en video, en niet je sleutel of je inlogpas.
//   - Je Home: de indeling, je widgets met hun tekst, blokstijl, lettertype, je naam en bio (homekopie.js). Wie al een kopie
//     had, krijgt eerst een kaartje: Prima of Liever niet. Pas daarna (of de volgende dag) gaat hij mee.
//   - Gebruik je twee toestellen, dan maakt er één de kopieën. Het andere kijkt mee (tweedetoestel.js, 'volgt') en haalt je
//     nieuwe Home op uit de kopie (haalNieuweHome); dat toestel zet nooit zelf iets op de server.
//   - Het wordt ingepakt (gzip) en op je toestel versleuteld met een sleutel die uit je eigen geheime sleutel komt. Op een
//     nieuwe telefoon heb je dus eerst je herstelcode of Face ID-herstel nodig; daarna kun je de kopie openen.
//   - Op de server staan hoogstens twee kopieën: de nieuwste en die van daarvoor (samen hoogstens 1 MB).
//   - Standaard aan (Marcel, 30 dec 2026), maar eerlijk: op Home komt eerst een kaartje met Prima en Uitzetten. Pas als je
//     dat gezien hebt en het niet uitzet, gaat er iets naar de server; tik je op niets, dan vanaf de volgende dag.
//   - Hoogstens één keer per dag en alleen als er iets veranderd is. Mist er opeens
//     iets (bijv. al je geomon), of maakte een ander toestel een nieuwere kopie, dan doet hij niets en vraagt hij het jou:
//     zo schrijft een leeg toestel nooit over je goede kopie heen.
import { isGeleend, naarB64 } from './koppelregels.js?v=1'
import { haalPrivateKeyOp } from './crypto.js?v=183'
import { isHomeSleutel, telHome } from './homekopie.js?v=1'
import { deeltHome, heeftHome, isTweedeToestel, volgtHome } from './tweedetoestel.js?v=1'

export const BAK = 'reservekopie'
export const MAX_BYTES = 512 * 1024
const DAG = 20 * 3600 * 1000   // iets korter dan een dag: wie elke avond speelt, mist zo geen dag
const enc = new TextEncoder(), dec = new TextDecoder()
const STAND = uid => 'fibro_reservekopie_' + uid

// ── Wat gaat mee, per groep. De volgorde is ook wat het belangrijkst is: past het niet, dan valt de laatste groep af ──
export const GROEPEN = [
  { id: 'geomon', ls: (k, uid) => k === 'fibro_geomon_' + uid },
  { id: 'home', ls: isHomeSleutel },
  { id: 'levels', ls: k => /^fibro_(?:[a-z0-9]+_eigen|studio_levels_[\w-]+)$/.test(k) },
  { id: 'citera', db: 'stekky-isocity', bak: 'kv' },
  { id: 'voortgang', ls: k => k === 'fibro_parity' || /^fibro_[a-z0-9]+_(?:potje|niveau|decks|garage|winst|medailles|dag|stand|best|reeks|voortgang|sterren)$/.test(k) },
  { id: 'studio', db: 'fibro_studio_kaal', bak: 'c' }
]
const telt = { // is er echt iets? (een lege stand telt niet)
  geomon: d => { try { return JSON.parse(Object.values(d)[0]).geomon.length } catch (e) { return 0 } },
  home: telHome,
  levels: d => Object.entries(d).reduce((n, [k, w]) => { try { const x = JSON.parse(w); return n + (Array.isArray(x) ? x.length : (x.levels || []).length) } catch (e) { return n } }, 0),
  citera: d => (d['isocity-game-state'] ? 1 : 0),
  voortgang: d => Object.keys(d).length,
  studio: d => (Array.isArray(d.lijst) ? d.lijst.length : 0)
}

// ── De databanken van Citera en Studio (alleen openen als ze er al zijn, anders maken we een lege) ──
async function bestaat(naam) { try { return (await indexedDB.databases()).some(d => d.name === naam) } catch (e) { return true } }
function openBak(naam, bak) {
  return new Promise((ok, nee) => {
    const r = indexedDB.open(naam, 1)
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(bak)) r.result.createObjectStore(bak) }
    r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); r.onblocked = () => nee(new Error('geblokkeerd'))
  })
}
async function leesBak(naam, bak) {
  if (!(await bestaat(naam))) return {}
  const db = await openBak(naam, bak)
  try {
    const st = db.transaction(bak).objectStore(bak), uit = {}
    await new Promise((ok, nee) => { const c = st.openCursor(); c.onsuccess = () => { const r = c.result; if (!r) { ok(); return } uit[String(r.key)] = r.value; r.continue() }; c.onerror = () => nee(c.error) })
    return uit
  } finally { db.close() }
}
async function schrijfBak(naam, bak, inhoud) {
  const db = await openBak(naam, bak)
  try {
    await new Promise((ok, nee) => {
      const tx = db.transaction(bak, 'readwrite'), st = tx.objectStore(bak)
      st.clear(); for (const [k, w] of Object.entries(inhoud)) st.put(w, k)
      tx.oncomplete = ok; tx.onerror = tx.onabort = () => nee(tx.error)
    })
  } finally { db.close() }
}

// Wat staat er nu op dit toestel van een groep uit localStorage?
function leesLs(g, uid, ls) { const d = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (g.ls(k, uid)) d[k] = ls.getItem(k) } return d }
// home: false = je Home niet meenemen. Vanzelf alleen als dit het toestel is waar je Home echt staat.
export async function verzamel(uid, ls = localStorage, { home = deeltHome(ls, uid) } = {}) {
  const delen = {}, telling = {}, teGroot = []
  for (const g of GROEPEN) {
    if (g.id === 'home' && !home) continue
    const d = {}
    if (g.ls) Object.assign(d, leesLs(g, uid, ls)); else Object.assign(d, await leesBak(g.db, g.bak))
    const n = telt[g.id](d)
    // Studio-spellen met veel plaatjes passen toch niet: niet elke dag tientallen MB inpakken
    if (n && g.id === 'studio' && JSON.stringify(d).length > 6e6) { teGroot.push(g.id); continue }
    if (n) { delen[g.id] = d; telling[g.id] = n }
  }
  return { delen, telling, teGroot }
}

// ── Inpakken en versleutelen ──
async function sleutelVan(uid) {
  const prive = haalPrivateKeyOp(uid)
  if (!prive) throw new Error('geen-sleutel')
  const basis = await crypto.subtle.importKey('raw', enc.encode(prive), 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(uid), info: enc.encode('stekky-reservekopie-v1') }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
const door = async (bytes, stroom) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stroom)).arrayBuffer())
export async function pakIn(uid, inhoud) {
  const plat = enc.encode(JSON.stringify(inhoud)), kanGz = typeof CompressionStream === 'function'
  const klein = kanGz ? await door(plat, new CompressionStream('gzip')) : plat
  const iv = crypto.getRandomValues(new Uint8Array(12)), kop = new Uint8Array([1, kanGz ? 1 : 0])
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: kop }, await sleutelVan(uid), klein))
  const uit = new Uint8Array(14 + ct.length); uit.set(kop); uit.set(iv, 2); uit.set(ct, 14)
  return uit
}
export async function pakUit(uid, bytes) {
  if (bytes[0] !== 1) throw new Error('onbekend')
  const sleutel = await sleutelVan(uid)
  let klein
  try { klein = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(2, 14), additionalData: bytes.slice(0, 2) }, sleutel, bytes.slice(14))) } catch (e) { throw new Error('andere-sleutel') }
  const x = JSON.parse(dec.decode(bytes[1] ? await door(klein, new DecompressionStream('gzip')) : klein))
  if (!x || x.v !== 1 || !x.delen || typeof x.delen !== 'object') throw new Error('onbekend')
  return x
}

// ── Wat dit toestel onthoudt: { aan (true, false, of nog niet gekozen), gezien (het kaartje), tijd, som, telling, server, let } ──
export function leesStand(uid) { try { return JSON.parse(localStorage.getItem(STAND(uid)) || '{}') || {} } catch (e) { return {} } }
export function zetStand(uid, w) { const s = { ...leesStand(uid), ...w }; try { localStorage.setItem(STAND(uid), JSON.stringify(s)) } catch (e) {} return s }

// Mag er vanzelf iets naar de server?
export const magVanzelf = (s, nu = Date.now()) => s.aan === true || (s.aan === undefined && !!s.gezien && nu - s.gezien > DAG)
// En je Home? Die kwam er later bij: dezelfde regel, met een eigen kaartje (home: true, false of nog niet gekozen; homeGezien)
export const magHome = (s, nu = Date.now()) => s.home === true || (s.home === undefined && !!s.homeGezien && nu - s.homeGezien > DAG)

// De kopieën op de server, nieuwste eerst: [{ plek: '1' | '2', tijd, maat }]
export async function haalLijst(supabase, uid) {
  const { data, error } = await supabase.storage.from(BAK).list(uid, { limit: 10 })
  if (error) throw error
  return (data || []).filter(b => b.name === '1' || b.name === '2')
    .map(b => ({ plek: b.name, tijd: b.updated_at || b.created_at, maat: b.metadata?.size || 0 })).sort((a, b) => (a.tijd < b.tijd ? 1 : -1))
}

// Welke groepen zijn er opeens helemaal niet meer?
export const verdwenen = (eerst, nu) => Object.keys(eerst || {}).filter(id => id !== 'voortgang' && !nu[id])

// Een kopie maken. vanzelf: true = voorzichtig (zie boven). Geeft { uitslag, ... }:
//   'klaar' | 'zelfde' | 'leeg' | 'mist' (weg: [groepen]) | 'ander-toestel' | 'te-groot' | 'geleend'
export async function maakKopie(supabase, uid, { vanzelf = false } = {}) {
  if (isGeleend()) return { uitslag: 'geleend' }
  const stand = leesStand(uid)
  // Zelf op de knop: je Home gaat mee, tenzij je dat uitzette (het staat erbij op het scherm)
  const metHome = deeltHome(localStorage, uid) && (vanzelf ? magHome(stand) : stand.home !== false)
  const { delen, telling, teGroot } = await verzamel(uid, localStorage, { home: metHome })
  if (!Object.keys(delen).length) return { uitslag: 'leeg' }
  const som = naarB64(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify(delen))))
  if (vanzelf && som === stand.som) return { uitslag: 'zelfde' }
  // Je Home mist alleen als hij hier stond en de hele indeling opeens weg is (zelf alles uitzetten mag)
  const homeMist = stand.home !== false && !heeftHome(localStorage, uid) && !isTweedeToestel(localStorage, uid)
  const weg = verdwenen(stand.telling, telling).filter(id => !teGroot.includes(id) && (id !== 'home' || homeMist))
  if (vanzelf && weg.length) return { uitslag: 'mist', weg }
  const lijst = await haalLijst(supabase, uid)
  if (vanzelf && lijst.length && lijst[0].tijd !== stand.server) return { uitslag: 'ander-toestel' }
  // Staat je Home op een ander toestel, dan blijft hij in de kopie zoals hij was: anders was hij na twee kopieën weg
  if (!metHome && stand.home !== false && lijst.length) {
    let oud = null
    try { oud = await haalKopie(supabase, uid, lijst[0].plek) } catch (e) { if (!/andere-sleutel|onbekend/.test(String(e?.message))) throw e }
    if (oud?.delen.home) { delen.home = oud.delen.home; telling.home = oud.telling?.home || 1 }
  }
  // Past het niet, dan valt de minst belangrijke groep af (GROEPEN, van achteren)
  const niet = [...teGroot]
  let bytes = await pakIn(uid, { v: 1, tijd: Date.now(), telling, delen })
  for (const g of [...GROEPEN].reverse()) {
    if (bytes.length <= MAX_BYTES) break
    if (!delen[g.id]) continue
    delete delen[g.id]; delete telling[g.id]; niet.push(g.id)
    bytes = await pakIn(uid, { v: 1, tijd: Date.now(), telling, delen })
  }
  if (!Object.keys(delen).length || bytes.length > MAX_BYTES) return { uitslag: 'te-groot', niet }
  // De oudste van de twee plekken wordt vervangen; de vorige kopie blijft dus staan
  const plek = lijst.length < 2 ? (lijst[0]?.plek === '1' ? '2' : '1') : lijst[1].plek
  const { error } = await supabase.storage.from(BAK).upload(uid + '/' + plek, new Blob([bytes], { type: 'application/octet-stream' }), { upsert: true, contentType: 'application/octet-stream', cacheControl: '0' })
  if (error) throw error
  const na = await haalLijst(supabase, uid)
  zetStand(uid, { tijd: Date.now(), som, telling, server: na[0]?.tijd || null, let: null, niet, maat: bytes.length })
  return { uitslag: 'klaar', maat: bytes.length, telling, niet }
}

// Op Home, een poosje na het openen (index.html)
export async function vanzelf(supabase, uid) {
  const s = leesStand(uid)
  if (!magVanzelf(s) || isGeleend() || volgtHome(localStorage, uid) || navigator.onLine === false || Date.now() - (s.tijd || 0) < DAG || Date.now() - (s.poging || 0) < (s.let ? DAG : 3600000)) return null
  zetStand(uid, { poging: Date.now() })
  const r = await maakKopie(supabase, uid, { vanzelf: true })
  if (r.uitslag === 'mist' || r.uitslag === 'ander-toestel' || r.uitslag === 'te-groot') zetStand(uid, { let: r.uitslag })
  if (r.uitslag === 'zelfde') zetStand(uid, { tijd: Date.now() })
  return r
}

// Wat hoort er op Home te gebeuren? 'uitleg' (het kaartje), 'terugzetten' (leeg toestel, en er staat een kopie),
// 'home' (je had al een kopie; voortaan gaat je Home ook mee), of null
export async function watOpHome(supabase, uid) {
  const s = leesStand(uid)
  if (isGeleend() || s.aan === false || !haalPrivateKeyOp(uid)) return null
  const { telling } = await verzamel(uid)
  const leeg = !telling.geomon && !telling.levels && !telling.citera
  if (leeg && !s.server && Date.now() - (s.gekeken || 0) > DAG && navigator.onLine !== false) {
    zetStand(uid, { gekeken: Date.now() })
    try { if ((await haalLijst(supabase, uid)).length) return 'terugzetten' } catch (e) { return null }
  }
  if (s.aan === undefined && !s.gezien) return Object.keys(telling).length ? 'uitleg' : null
  return telling.home && s.home === undefined && !s.homeGezien ? 'home' : null
}

export async function haalKopie(supabase, uid, plek) {
  const { data, error } = await supabase.storage.from(BAK).download(uid + '/' + plek)
  if (error) throw error
  return pakUit(uid, new Uint8Array(await data.arrayBuffer()))
}

// Een oude stand mag je geomon niet laten verhongeren: voor hen begint de tijd weer te lopen op het moment van terugzetten
export function schuifGeomon(tekst, tijd, nu = Date.now()) {
  const st = JSON.parse(tekst), er = Math.max(0, nu - tijd)
  for (const g of st.geomon || []) {
    if (Number.isFinite(g.bijgewerkt)) g.bijgewerkt = Math.min(nu, g.bijgewerkt + er)
    if (Number.isFinite(g.leegSinds)) g.leegSinds = Math.min(nu, g.leegSinds + er)
  }
  return JSON.stringify(st)
}

// Terugzetten: vervangt per groep wat er op dit toestel staat. Wat niet in de kopie zit, blijft zoals het is.
// alleen: ['home', ...] = alleen deze groepen
export async function zetTerug(uid, kopie, { alleen = null, nu = Date.now() } = {}) {
  for (const g of GROEPEN) {
    const d = kopie.delen[g.id]
    if (!d || (alleen && !alleen.includes(g.id))) continue
    if (g.db) { await schrijfBak(g.db, g.bak, d); continue }
    const goed = Object.entries(d).filter(([k, w]) => g.ls(k, uid) && typeof w === 'string')
    for (const k of Object.keys(leesLs(g, uid, localStorage))) if (!goed.some(([x]) => x === k)) localStorage.removeItem(k)
    for (const [k, w] of goed) localStorage.setItem(k, g.id === 'geomon' ? schuifGeomon(w, kopie.tijd, nu) : w)
  }
  // som leeg: de volgende keer maakt hij gewoon weer een kopie van wat er nu staat
  zetStand(uid, { som: null, telling: kopie.telling || {}, let: null })
}

// Kijkt dit toestel mee met je andere toestel? Dan de Home uit de nieuwste kopie halen. true = er is iets veranderd.
export async function haalNieuweHome(supabase, uid, nu = Date.now()) {
  if (!volgtHome(localStorage, uid) || isGeleend() || !haalPrivateKeyOp(uid) || navigator.onLine === false) return false
  const s = leesStand(uid)
  if (nu - (s.homeGekeken || 0) < 600000) return false
  zetStand(uid, { homeGekeken: nu })
  const lijst = await haalLijst(supabase, uid)
  if (!lijst.length || lijst[0].tijd === s.homeVan) return false
  const kopie = await haalKopie(supabase, uid, lijst[0].plek), nieuw = kopie.delen.home
  const plat = d => JSON.stringify(Object.entries(d).sort(([a], [b]) => (a < b ? -1 : 1)))
  const anders = !!nieuw && plat(nieuw) !== plat(leesLs(GROEPEN.find(g => g.id === 'home'), uid, localStorage))
  if (anders) await zetTerug(uid, kopie, { alleen: ['home'] })
  zetStand(uid, { homeVan: lijst[0].tijd, server: lijst[0].tijd, telling: kopie.telling || {} })
  return anders
}

export async function gooiWeg(supabase, uid) {
  const { error } = await supabase.storage.from(BAK).remove([uid + '/1', uid + '/2'])
  if (error && !/not found|404/i.test(String(error.message) + (error.statusCode || ''))) throw error
}
