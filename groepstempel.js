// groepstempel.js (31 dec 2026, dusty van Tweakers): is dit bericht in de groep echt van wie erop staat?
//
// In gewone woorden: over het live-kanaal van een groep kan elk lid van alles sturen en er een andere naam op zetten. Voor
// een spel is dat niet goed: dan kan een ander doen alsof hij de gastheer is. Daarom krijgt elk bericht een stempel per lid
// voor wie het is. Die stempel kunnen alleen de afzender en dat ene lid maken (met de sleutels van de groepschat). Klopt hij
// niet, of komt een oud bericht nog een keer langs, dan doet het bericht niets.
//   const s = maakStempel({ ik, groepId, sleutel })     sleutel() -> { mijnPriv, pubVan(id) } of null
//   await s.pakIn(bericht, voorWie)  -> { van, b, t, m }      b = het bericht als tekst (de server zet de volgorde soms anders)
//   await s.pakUit(pak)              -> { ...bericht, van } of null
import { stempelSleutel } from './groepsleutel.js?v=2'
const enc = new TextEncoder()
const naarB64 = b => btoa(String.fromCharCode(...new Uint8Array(b)))
const vanB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0))
const LANG = 16, MAX_TEKST = 200000

export function maakStempel({ ik, groepId, sleutel, nu = () => Date.now() }) {
  let laatst = 0
  const gezien = new Map() // van -> het hoogste nummer dat ik van hem zag
  const wat = (van, naar, t, b) => enc.encode(['stekky-stempel-1', groepId, van, naar, t, b].join('|'))
  return {
    async pakIn(bericht, voorWie) {
      const s = sleutel()
      if (!s?.mijnPriv) return null
      const b = JSON.stringify(bericht), t = laatst = Math.max(nu(), laatst + 1), m = {}
      await Promise.all([...new Set(voorWie)].filter(id => id !== ik && s.pubVan(id)).map(async id => {
        try { m[id] = naarB64((await crypto.subtle.sign('HMAC', await stempelSleutel(s.mijnPriv, s.pubVan(id), groepId), wat(ik, id, t, b))).slice(0, LANG)) } catch (e) {}
      }))
      return { van: ik, b, t, m }
    },
    async pakUit(pak) {
      const s = sleutel(), van = pak?.van, st = pak?.m?.[ik]
      if (!s?.mijnPriv || typeof van !== 'string' || van === ik || typeof pak.b !== 'string' || pak.b.length > MAX_TEKST || !Number.isSafeInteger(pak.t) || typeof st !== 'string' || !s.pubVan(van)) return null
      if (pak.t <= (gezien.get(van) || 0)) return null
      try {
        // Uitrekenen en vergelijken; een verschil van een letter is al genoeg om te weigeren
        const mijn = new Uint8Array(await crypto.subtle.sign('HMAC', await stempelSleutel(s.mijnPriv, s.pubVan(van), groepId), wat(van, ik, pak.t, pak.b))).slice(0, LANG), zijn = vanB64(st)
        let anders = mijn.length ^ zijn.length
        for (let i = 0; i < LANG; i++) anders |= mijn[i] ^ zijn[i]
        if (anders || pak.t <= (gezien.get(van) || 0)) return null
        const o = JSON.parse(pak.b)
        if (!o || typeof o !== 'object' || Array.isArray(o)) return null
        gezien.set(van, pak.t)
        return { ...o, van }
      } catch (e) { return null }
    },
  }
}
