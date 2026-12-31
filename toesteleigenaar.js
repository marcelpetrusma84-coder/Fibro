// toesteleigenaar.js (31 dec 2026, lijst van dusty van Tweakers) - je profielmuziek en de stijl van je blokken staan op dit
// toestel zonder naam erbij. Logde een ander op hetzelfde toestel in, dan kreeg die jouw nummer en stijl, en deelde hij ze
// met zijn vrienden. Nu gaat het van de vorige apart (met zijn id erachter) en komt dat van de nieuwe terug.
//   zorgEigenaar(uid) -> true als er gewisseld is. Meestal is het hetzelfde account: dan gebeurt er niets.
// login.html doet het meteen na het inloggen, sync.js nog een keer voordat er iets naar vrienden gaat.
const VAN = 'fibro_toestel_van', LOS = ['fibro_blokstijl', 'muziek_track'], DB = ['muziek_track', 'muziek_titel']

// welke waarde hoort waar? (zonder opslag, ook voor de tests) nu: de waarde van nu, terug: wat van de nieuwe bewaard was
export function wissel(sleutels, lees, zet, wis, oud, nieuw) {
  for (const k of sleutels) {
    const nu = lees(k), terug = lees(k + '_' + nieuw)
    if (nu != null) zet(k + '_' + oud, nu)
    if (terug != null) { zet(k, terug); wis(k + '_' + nieuw) } else if (nu != null) wis(k)
  }
}
function openDb() {
  return new Promise((ok, mis) => {
    const r = indexedDB.open('FibroDB', 2)
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('fotos')) r.result.createObjectStore('fotos', { keyPath: 'id' }) }
    r.onsuccess = () => ok(r.result); r.onerror = () => mis(r.error); r.onblocked = () => mis(new Error('blocked'))
  })
}
async function wisselDb(oud, nieuw) {
  const db = await openDb()
  try {
    const ids = DB.flatMap(k => [k, k + '_' + nieuw])
    await new Promise((ok, mis) => {
      const tx = db.transaction('fotos', 'readwrite'), st = tx.objectStore('fotos'), er = new Map()
      tx.oncomplete = () => ok(); tx.onabort = () => mis(tx.error)
      let nog = ids.length
      for (const id of ids) st.get(id).onsuccess = e => {
        if (e.target.result) er.set(id, e.target.result.data)
        if (!--nog) wissel(DB, k => er.get(k), (id, data) => st.put({ id, data }), k => st.delete(k), oud, nieuw)
      }
    })
  } finally { db.close() }
}

let bezig = null
export function zorgEigenaar(uid, storage = globalThis.localStorage) {
  if (!uid) return Promise.resolve(false)
  let oud = null
  try { oud = storage.getItem(VAN) } catch (e) { return Promise.resolve(false) }
  if (oud === uid) return bezig || Promise.resolve(false)
  if (!oud) { try { storage.setItem(VAN, uid) } catch (e) {} return Promise.resolve(false) }
  if (!bezig) bezig = (async () => {
    await wisselDb(oud, uid)
    wissel(LOS, k => storage.getItem(k), (k, v) => storage.setItem(k, v), k => storage.removeItem(k), oud, uid)
    storage.setItem(VAN, uid)
    return true
  })().catch(e => { console.warn('[eigenaar] wisselen mislukt', e); return false }).finally(() => { bezig = null })
  return bezig
}
