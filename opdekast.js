// opdekast.js (v1, 24 dec 2026, Marcel: "Stekky op de kast") - de regels en de verbinding van de widget 🖼️ Op de kast.
//
// In gewone woorden: een oude tablet staat bij iemand op de kast met Stekky open. Vrienden die dat mogen, zetten er
// vanuit de chat een foto of een kort berichtje op. Een tik op het hart, en de afzender ziet dat het mooi gevonden is.
//   opdekastwidget.js   wat je op Home en op het grote scherm ziet
//   opdekaststuren.js   de knop in de chat om iets te sturen, en het hartje dat terugkomt
//
// Privacy: de server ziet of bewaart niets.
//   - Foto en tekst gaan rechtstreeks van toestel naar toestel (p2pfoto.js, een eigen lijn). De kast moet dus aanstaan.
//   - Over het afgeschermde kanaal van jullie twee (paren.js) gaan alleen seintjes zonder inhoud:
//       kast-vraag {vraag}         heb jij een kast waar ik iets op mag zetten?
//       kast-ja {vraag, pagina, groot}   ja (alleen als je op zijn lijst staat; anders komt er geen antwoord)
//       kast-binnen {ref, ok}      het is aangekomen
//       kast-hart {ref} / kast-hart-ok {ref}   het hartje, en: gezien
//   - Alles staat alleen op het toestel zelf (FibroDB, de bak 'fotos', net als chatfotos.js). De naam begint met
//     vriend_<vriend-id>_, dus ontvrienden (opruimen.js) en account verwijderen (account.js) gooien het weg.
import { maakFotoLijn } from './p2pfoto.js?v=149'
import { startParen, opBericht, stuurNaar, opOnline, opNieuwePagina, isOnline } from './paren.js?v=2'

export const MAX_TEKST = 140
export const MAX_ITEMS = 10
export const MAX_BYTES = 3 * 1024 * 1024
const SOORTEN = /^image\/(jpeg|png|webp)$/
const GELDIG_ID = /^[0-9a-f-]{36}$/i
const REF = /^[a-z0-9]{8,24}$/
const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

// ── De instellingen van je kast (op dit toestel) ──
const SLEUTEL = uid => 'fibro_opdekast_' + uid
export function leesKast(uid, ls = globalThis.localStorage) {
  let k = null
  try { k = JSON.parse(ls.getItem(SLEUTEL(uid)) || 'null') } catch (e) {}
  return { mag: Array.isArray(k?.mag) ? k.mag.filter(id => GELDIG_ID.test(String(id))) : [], groot: k?.groot === true }
}
export function bewaarKast(uid, deel, ls = globalThis.localStorage) {
  const k = { ...leesKast(uid, ls), ...deel }
  try { ls.setItem(SLEUTEL(uid), JSON.stringify(k)) } catch (e) {}
  return k
}
export const nacht = (d = new Date()) => d.getHours() >= 22 || d.getHours() < 7

// Klopt wat er binnenkomt? Geeft { ref, tekst, foto } of null.
export function controleer(blob, meta) {
  if (!meta || meta.wat !== 'kast' || !REF.test(String(meta.ref || ''))) return null
  const tekst = typeof meta.tekst === 'string' ? meta.tekst.trim().slice(0, MAX_TEKST) : ''
  if (blob && SOORTEN.test(blob.type || '')) return blob.size > 0 && blob.size <= MAX_BYTES ? { ref: meta.ref, tekst, foto: true } : null
  return meta.alleenTekst === true && tekst ? { ref: meta.ref, tekst, foto: false } : null
}

// ── Bewaren op dit toestel ──
function openDB() {
  return new Promise((ok, nee) => {
    const r = indexedDB.open('FibroDB', 2)
    r.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('fotos')) d.createObjectStore('fotos', { keyPath: 'id' }) }
    r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); r.onblocked = () => nee(new Error('geblokkeerd'))
  })
}
async function metBak(soort, doe) {
  const db = await openDB()
  try {
    return await new Promise((ok, nee) => {
      const tx = db.transaction('fotos', soort); let uit
      doe(tx.objectStore('fotos'), v => { uit = v })
      tx.oncomplete = () => ok(uit); tx.onerror = tx.onabort = () => nee(tx.error)
    })
  } finally { db.close() }
}
const itemNaam = (uid, van, tijd, ref) => 'vriend_' + van + '_kast_' + uid + '_' + tijd + '_' + ref
const isVan = (id, uid) => /^vriend_[0-9a-f-]{36}_kast_/i.test(id) && id.includes('_kast_' + uid + '_')

async function alles(uid) {
  const l = await metBak('readonly', (bak, geef) => {
    const uit = []
    // alleen de sleutels langslopen: de foto's van anderen hoeven niet in het geheugen
    bak.openKeyCursor(IDBKeyRange.bound('vriend_', 'vriend_\uffff')).onsuccess = e => {
      const c = e.target.result
      if (!c) return geef(uit)
      if (isVan(String(c.key), uid)) bak.get(c.key).onsuccess = g => { if (g.target.result) uit.push(g.target.result) }
      c.continue()
    }
  })
  return (l || []).sort((a, b) => b.tijd - a.tijd)
}
// Wat er op de kast staat, nieuwste eerst. Van wie niet (meer) mag, zie je niets.
export async function haalItems(uid) {
  const mag = new Set(leesKast(uid).mag)
  try { return (await alles(uid)).filter(i => mag.has(i.van)).slice(0, MAX_ITEMS) } catch (e) { console.warn('[opdekast] lezen mislukt', e); return [] }
}
export const gooiWeg = id => metBak('readwrite', bak => { bak.delete(id) }).catch(() => {})

async function bewaar(uid, van, blob, goed) {
  const oud = await alles(uid)
  if (oud.some(i => i.van === van && i.ref === goed.ref)) return false // had ik al
  const tijd = Date.now()
  const bytes = goed.foto ? await blob.arrayBuffer() : null
  const teVeel = oud.slice(MAX_ITEMS - 1).map(i => i.id)
  await metBak('readwrite', bak => {
    bak.put({ id: itemNaam(uid, van, tijd, goed.ref), kast: 1, van, ref: goed.ref, tekst: goed.tekst, bytes, type: goed.foto ? blob.type : '', tijd, hart: false, hartGezien: false })
    for (const id of teVeel) bak.delete(id)
  })
  return true
}

// ── De kast zelf: ontvangen en hartjes geven. Eén keer per pagina. ──
let kast = null
export function startKast(uid) {
  if (kast?.uid === uid) return kast
  const pagina = nieuwId(), luisteraars = new Set()
  const meld = soort => { for (const f of [...luisteraars]) { try { f(soort) } catch (e) { console.warn('[opdekast]', e) } } }
  const mag = id => leesKast(uid).mag.includes(id)
  const lijn = maakFotoLijn({ kenmerk: null, signaal: 'kast-signaal', adres: pagina })
  lijn.initP2pFoto(uid, { onFotoOntvangen: async (van, blob, meta) => {
    const ref = REF.test(String(meta?.ref || '')) ? meta.ref : null
    const goed = mag(van) ? controleer(blob, meta) : null
    let ok = false
    if (goed) try { if (await bewaar(uid, van, blob, goed)) meld('nieuw'); ok = true } catch (e) { console.warn('[opdekast] bewaren mislukt', e) }
    if (ref) stuurNaar(van, 'kast-binnen', { ref, ok })
  } })
  opBericht('kast-vraag', (d, van) => {
    if (mag(van) && REF.test(String(d?.vraag || ''))) stuurNaar(van, 'kast-ja', { vraag: d.vraag, pagina, groot: leesKast(uid).groot })
  })
  opBericht('kast-hart-ok', async (d, van) => {
    const item = (await alles(uid).catch(() => [])).find(i => i.van === van && i.ref === d?.ref)
    if (item && item.hart && !item.hartGezien) metBak('readwrite', bak => { bak.put({ ...item, hartGezien: true }) }).catch(() => {})
  })
  // Een hartje voor iemand die er nu niet is, gaat mee zodra hij weer in Stekky komt.
  const hartjes = async van => {
    for (const i of await alles(uid).catch(() => [])) if (i.hart && !i.hartGezien && (!van || i.van === van) && isOnline(i.van)) stuurNaar(i.van, 'kast-hart', { ref: i.ref })
  }
  opOnline(({ id, online, gelijk }) => { if (id && online && !gelijk) setTimeout(() => hartjes(id), 1500) })
  opNieuwePagina(id => setTimeout(() => hartjes(id), 1500))
  kast = {
    uid, pagina,
    opVerandering(f) { luisteraars.add(f); return () => luisteraars.delete(f) },
    async geefHart(item) {
      if (item.hart) return
      item.hart = true
      await metBak('readwrite', bak => { bak.put({ ...item, hart: true }) }).catch(() => {})
      hartjes(item.van); meld('hart')
    },
    async weg(item) { await gooiWeg(item.id); meld('weg') },
    zetMag(lijst) { bewaarKast(uid, { mag: lijst }); meld('mag') },
  }
  return kast
}

// ── De andere kant: iets op de kast van een vriend zetten ──
let zender = null
function maakZender(uid) {
  if (zender?.uid === uid) return zender
  const lijn = maakFotoLijn({ kenmerk: null, signaal: 'kast-signaal' })
  lijn.initP2pFoto(uid)
  zender = { uid, lijn }
  return zender
}
// Heeft deze vriend een kast aanstaan waar ik iets op mag zetten? Geeft { pagina, groot } of null.
export function zoekKast(uid, vriendId, ms = 1500) {
  startParen(uid)
  const vraag = nieuwId()
  return new Promise(klaar => {
    let beste = null, af = () => {}
    const stop = () => { clearTimeout(t); af(); klaar(beste) }
    const t = setTimeout(stop, ms)
    af = opBericht('kast-ja', (d, van) => {
      if (van !== vriendId || d?.vraag !== vraag || !REF.test(String(d.pagina || ''))) return
      const eerste = !beste
      if (eerste || d.groot === true) beste = { pagina: d.pagina, groot: d.groot === true }
      if (beste.groot) stop()                       // het grote scherm gaat voor
      else if (eerste) { clearTimeout(t); setTimeout(stop, 300) } // even kijken of er nog een groot scherm antwoordt
    })
    stuurNaar(vriendId, 'kast-vraag', { vraag }).then(r => { if (r !== 'ok') stop() })
  })
}
const VERSTUURD = uid => 'fibro_opdekast_verstuurd_' + uid
function leesVerstuurd(uid) { try { const l = JSON.parse(localStorage.getItem(VERSTUURD(uid)) || '[]'); return Array.isArray(l) ? l : [] } catch (e) { return [] } }
function zetVerstuurd(uid, l) { try { localStorage.setItem(VERSTUURD(uid), JSON.stringify(l.slice(-50))) } catch (e) {} }

// foto: een Blob (jpeg/png/webp) of null. Geeft 'ok', 'uit' (kast staat uit) of 'mislukt'.
export async function zetOpKast(uid, vriendId, { foto = null, tekst = '' } = {}) {
  tekst = String(tekst).trim().slice(0, MAX_TEKST)
  if (!foto && !tekst) return 'mislukt'
  const doos = await zoekKast(uid, vriendId, 2500)
  if (!doos) return 'uit'
  const { lijn } = maakZender(uid), ref = nieuwId()
  const blob = foto || new Blob(['-'], { type: 'text/plain' })
  // onthouden vóór het sturen: het hartje kan er sneller zijn dan het antwoord
  zetVerstuurd(uid, [...leesVerstuurd(uid), { ref, naar: vriendId }])
  for (let keer = 0; keer < 2; keer++) {
    let af = () => {}, klok
    const binnen = new Promise(r => {
      af = opBericht('kast-binnen', (d, van) => { if (van === vriendId && d?.ref === ref) r(d.ok === true ? 'ok' : 'mislukt') })
      klok = setTimeout(() => r(null), 25000)
    })
    try {
      lijn.richt(vriendId, doos.pagina)
      await lijn.stuurFotoP2P(vriendId, blob, { wat: 'kast', ref, tekst, ...(foto ? {} : { alleenTekst: true }) })
      const uit = await binnen
      if (uit === 'ok') return 'ok'
      if (uit === 'mislukt') break
    } catch (e) { console.warn('[opdekast] sturen mislukt', e) } finally { af(); clearTimeout(klok) }
    lijn.sluitP2pVerbinding(vriendId) // een oude verbinding kan dood zijn: nog één keer met een verse
  }
  zetVerstuurd(uid, leesVerstuurd(uid).filter(v => v.ref !== ref))
  return 'mislukt'
}
// toon(vriendId): iemand vond iets van jou mooi. Alleen voor iets dat jij echt aan hem stuurde, en één keer.
export function luisterHartjes(uid, toon) {
  startParen(uid)
  return opBericht('kast-hart', (d, van) => {
    const l = leesVerstuurd(uid), v = l.find(x => x.ref === d?.ref && x.naar === van)
    if (REF.test(String(d?.ref || ''))) stuurNaar(van, 'kast-hart-ok', { ref: d.ref })
    if (!v || v.hart) return
    v.hart = 1; zetVerstuurd(uid, l); toon(van)
  })
}
