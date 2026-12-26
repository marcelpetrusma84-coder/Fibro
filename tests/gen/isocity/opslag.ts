// opslag.ts - de steden bewaren in een eigen databank (IndexedDB "stekky-isocity") in plaats van localStorage.
// localStorage is klein (ongeveer 5 MB) en wordt gedeeld met heel Stekky: een grote stad zou er de rest uit duwen.
// Het bouwscript laat elke `localStorage` in IsoCity hierheen wijzen; daarom doet dit precies alsof (meteen antwoord):
// bij het starten lezen we alles in het geheugen (laadOpslag), schrijven gaat er meteen achteraan naar de databank.
const geheugen = new Map<string, string>()
let db: IDBDatabase | null = null
const open = () => new Promise<IDBDatabase | null>(klaar => {
  try {
    const v = indexedDB.open('stekky-isocity', 1)
    v.onupgradeneeded = () => { v.result.createObjectStore('kv') }
    v.onsuccess = () => klaar(v.result)
    v.onerror = v.onblocked = () => klaar(null)
  } catch { klaar(null) }
})
export async function laadOpslag() {
  db = await open()
  if (!db) return false
  await new Promise<void>(klaar => {
    const c = db!.transaction('kv').objectStore('kv').openCursor()
    c.onsuccess = () => { const r = c.result; if (r) { geheugen.set(String(r.key), r.value); r.continue() } else klaar() }
    c.onerror = () => klaar()
  })
  return true
}
const doe = (f: (s: IDBObjectStore) => void) => { try { if (db) f(db.transaction('kv', 'readwrite').objectStore('kv')) } catch (e) { console.warn('[isocity] bewaren', e) } }
export const stadOpslag = {
  getItem: (k: string) => geheugen.get(k) ?? null,
  setItem: (k: string, w: string) => { geheugen.set(k, String(w)); doe(s => s.put(String(w), k)) },
  removeItem: (k: string) => { geheugen.delete(k); doe(s => s.delete(k)) },
  key: (i: number) => [...geheugen.keys()][i] ?? null,
  clear: () => { geheugen.clear(); doe(s => s.clear()) },
  get length() { return geheugen.size },
}
