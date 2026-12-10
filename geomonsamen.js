// geomonsamen.js (v1, 10 dec 2026, Marcel) - Geomon: samen lopen met een vriend.
//
// In gewone woorden:
//   - Zet je "👥 Samen lopen" aan (en je radar), dan merkt Stekky het als een vriend die ook Geomon speelt bij je is
//     (ongeveer 25 meter). Dan lopen jullie samen: dezelfde signalen op de radar, en een wilde geomon bevechten jullie
//     samen: ieder met zijn eigen geomon, tegen twee wilde of een wilde met een kist (geomondubbel.js).
//   - Je plek gaat nergens heen. De wereld is verdeeld in vakjes van 25 bij 25 meter. Je telefoon stuurt je vriend alleen
//     een geheime code van jouw vakje (een vingerafdruk, SHA-256, die elke 5 minuten verandert en per vriendenpaar anders
//     is). Zijn telefoon kijkt of die code bij zijn eigen vakje of een vakje ernaast hoort. Zo weet hij alleen: "is bij
//     me" of niet. Het gaat via het afgeschermde kanaal van jullie twee (paren.js): niemand anders kan het zien.
//   - Weinig data: een code is een paar honderd bytes, en hij gaat alleen als je een stukje loopt (of elke 15 seconden).
//   - Bij elkaar = in de laatste 75 seconden een passende code gezien. Wie het kleinste id heeft, is de "baas" (host):
//     zijn telefoon bewaart de signalen en rekent het gevecht uit; de ander krijgt het te zien.
// Geen DOM. Te testen in Node (tests/ui/test-geomon-samen.mjs) met een nep-verbinding.
//
//   vakVan(lat, lon) -> { x, y }          vakCode(x, y, tijdvak, paar) -> Promise<string>
//   const s = maakSamen({ ikId, verbinding: { stuurNaar, opBericht, onlineVrienden }, nu, opWijziging })
//   s.positie(pos)  s.metgezel() (vriend-id of null)  s.ikBaas(vriend)  s.stuur(vriend, soort, data)  s.op(soort, fn)  s.stop()

export const VAK = 25                  // meter
export const TIJDVAK = 5 * 60e3        // de code verandert elke 5 minuten
export const BIJ_GELDIG = 75e3         // zo lang telt een passende code
export const STUUR_ELKE = 15e3         // hooguit zo vaak als je stilstaat
export const MIN_STAP = 8              // meter: bij een stap van zoveel meter meteen opnieuw
export const SAMEN_VECHT = 100         // meter: verder weg vecht je niet samen (de afspraak van Marcel)
const M_PER_GRAAD = 111320

export function vakVan(lat, lon) {
  const cos = Math.cos(Math.round(lat) * Math.PI / 180)       // afgerond: bij twee vrienden vlak bij elkaar hetzelfde
  return { x: Math.floor(lon * M_PER_GRAAD * cos / VAK), y: Math.floor(lat * M_PER_GRAAD / VAK) }
}
export const tijdvakVan = t => Math.floor(t / TIJDVAK)
export const paarVan = (a, b) => [a, b].sort().join('|')

export async function vakCode(x, y, tijdvak, paar) {
  const data = new TextEncoder().encode('geomon-samen|' + paar + '|' + tijdvak + '|' + x + '|' + y)
  const h = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', data))
  return Array.from(h.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('')
}

// De codes van jouw vakje en de 8 vakjes eromheen, nu en in het vorige tijdvak (dan mist een wissel niets)
export async function buurCodes(pos, t, paar) {
  const { x, y } = vakVan(pos.lat, pos.lon), uit = new Set()
  for (const tv of [tijdvakVan(t), tijdvakVan(t) - 1]) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) uit.add(await vakCode(x + dx, y + dy, tv, paar))
  }
  return uit
}

const afstand = (a, b) => {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r
  return Math.sqrt(x * x + y * y) * 6371000
}

export function maakSamen({ ikId, verbinding, nu = () => Date.now(), opWijziging = () => {} }) {
  let pos = null, laatst = null, gestopt = false
  const bij = new Map()                      // vriend-id -> tijd van de laatste passende code
  const af = []
  async function stuurCodes(alleen = null) {
    if (!pos || gestopt) return
    const t = nu(), { x, y } = vakVan(pos.lat, pos.lon)
    const naar = alleen ? [alleen] : (verbinding.onlineVrienden?.() || [])
    for (const v of naar) {
      try { verbinding.stuurNaar(v, 'geomon-vak', { c: await vakCode(x, y, tijdvakVan(t), paarVan(ikId, v)) }) } catch (e) {}
    }
  }
  af.push(verbinding.opBericht('geomon-vak', async (data, van) => {
    if (!pos || gestopt || !data || typeof data.c !== 'string') return
    const codes = await buurCodes(pos, nu(), paarVan(ikId, van))
    if (!codes.has(data.c)) return
    const nieuw = !isBij(van)
    bij.set(van, nu())
    if (nieuw) { stuurCodes(van); opWijziging() }          // meteen terug, dan weet hij het ook
  }))
  const isBij = v => bij.has(v) && nu() - bij.get(v) < BIJ_GELDIG
  return {
    positie(p) {
      if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return
      const was = this.metgezel()
      pos = { lat: p.lat, lon: p.lon }
      const t = nu()
      if (!laatst || t - laatst.t >= STUUR_ELKE || afstand(laatst.pos, pos) >= MIN_STAP) { laatst = { t, pos }; stuurCodes() }
      if (was && !this.metgezel()) opWijziging()           // je vriend is uit beeld
    },
    metgezel() { for (const [v] of [...bij].sort((a, b) => b[1] - a[1])) if (isBij(v)) return v; return null },
    bijIs: isBij,
    ikBaas: v => ikId < v,
    stuur(v, soort, data) { try { return verbinding.stuurNaar(v, soort, data) } catch (e) { return 'fout' } },
    op(soort, fn) { const a = verbinding.opBericht(soort, fn); af.push(a); return a },
    stop() { gestopt = true; for (const a of af) { try { a?.() } catch (e) {} } bij.clear() },
  }
}
