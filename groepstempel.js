// groepstempel.js (31 dec 2026, dusty van Tweakers): is dit bericht in de groep echt van wie erop staat?
//
// In gewone woorden: over het live-kanaal van een groep kan elk lid van alles sturen en er een andere naam op zetten. Voor
// een spel is dat niet goed: dan kan een ander doen alsof hij de gastheer is. Daarom krijgt elk bericht een stempel per lid
// voor wie het is. Die stempel kunnen alleen de afzender en dat ene lid maken (met de sleutels van de groepschat). Klopt hij
// niet, of komt een oud bericht nog een keer langs, dan doet het bericht niets.
//   const s = maakStempel({ ik, groepId, sleutel })     sleutel() -> { mijnPriv, pubVan(id) } of null
//   await s.pakIn(bericht, voorWie)  -> { van, b, t, m }      b = het bericht als tekst (de server zet de volgorde soms anders)
//   await s.pakUit(pak)              -> { ...bericht, van } of null
// Iets geheims erbij (31 dec 2026), bijvoorbeeld ieders eigen kaarten: pakIn(bericht, voorWie, { <id>: iets }). Alleen die
// ene persoon kan zijn stukje lezen (op slot met de sleutel van jullie twee); pakUit geeft het als 'geheim'. Elk stukje
// wordt opgevuld tot een vaste maat, zodat je aan de lengte niets ziet.
import { stempelSleutel, geheimSleutel } from './groepsleutel.js?v=2'
const enc = new TextEncoder()
const naarB64 = b => btoa(String.fromCharCode(...new Uint8Array(b)))
const vanB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0))
const LANG = 16, MAX_TEKST = 200000, VAKJE = 256
const vulOp = t => t.padEnd(Math.ceil(t.length / VAKJE) * VAKJE, ' ')

export function maakStempel({ ik, groepId, sleutel, nu = () => Date.now() }) {
  let laatst = 0
  const gezien = new Map() // van -> het hoogste nummer dat ik van hem zag
  const wat = (van, naar, t, b) => enc.encode(['stekky-stempel-1', groepId, van, naar, t, b].join('|'))
  const slot = (van, naar, t) => enc.encode(['stekky-geheim-1', groepId, van, naar, t].join('|'))
  async function opSlot(s, naar, t, iets) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: slot(ik, naar, t) }, await geheimSleutel(s.mijnPriv, s.pubVan(naar), groepId), enc.encode(vulOp(JSON.stringify(iets)))))
    const uit = new Uint8Array(12 + d.length); uit.set(iv); uit.set(d, 12)
    return naarB64(uit)
  }
  async function vanSlot(s, van, t, dicht) {
    const d = vanB64(dicht)
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: slot(van, ik, t) }, await geheimSleutel(s.mijnPriv, s.pubVan(van), groepId), d.slice(12))))
  }
  return {
    async pakIn(bericht, voorWie, geheim = null) {
      const s = sleutel()
      if (!s?.mijnPriv) return null
      const t = laatst = Math.max(nu(), laatst + 1), m = {}
      if (geheim) {
        const g = {}
        for (const naar of Object.keys(geheim)) if (naar !== ik && s.pubVan(naar)) { try { g[naar] = await opSlot(s, naar, t, geheim[naar]) } catch (e) {} }
        bericht = { ...bericht, g }
      }
      const b = JSON.stringify(bericht)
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
        const dicht = o.g?.[ik]
        delete o.g; delete o.geheim
        if (typeof dicht === 'string') { try { o.geheim = await vanSlot(s, van, pak.t, dicht) } catch (e) {} }
        return { ...o, van }
      } catch (e) { return null }
    },
  }
}
