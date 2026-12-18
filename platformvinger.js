// platformvinger.js (v1, 15 dec 2026) - besturen met je vinger in een platformspel (BLAUWDRUK-PLATFORM.md).
// Uit Sprongbot (soort 'schuif') en Runner & Gunner (soort 'helften'). Los van het scherm, dus te testen in Node.
//
// In gewone woorden:
//   soort 'schuif' (Sprongbot, je loopt zelf):
//     * schuif je vinger naar links of rechts = lopen (zolang je vasthoudt; terug naar het midden = stilstaan; een klein
//       stukje terug na ver schuiven = meteen omdraaien);
//     * tik = springen (een korte sprong van TIK_SPRONG seconden "ingedrukt"); loop je al, dan springt een tweede vinger
//       meteen; snel omhoog vegen = ook springen; nog een tik in de lucht = dubbel springen (de motor ziet een nieuwe
//       druk);
//     * in de bouwstand zijn tikken plekken (tikken()), geen sprongen.
//     * ladders (18 dec 2026): vasthouden en omhoog of omlaag schuiven (meer dan LADDER pixels) = omhoog / omlaag
//       klimmen (zolang je vasthoudt). Snel omhoog vegen is nog steeds springen; bij een ladder klimt de motor dan.
//   soort 'helften' (Runner & Gunner, de baan loopt vanzelf):
//     * linkerhelft vasthouden = springen (zolang je vasthoudt, dus lang = hoger); daar snel omlaag vegen = glijden
//       (glij, één keer);
//     * rechterhelft tikken = actie (schieten, één keer).
//   Geef de pointer-gebeurtenissen door: neer(id, x, y), beweeg(id, x, y), op(id), weg(id), allesLos().
//   Lees elk beeld invoer(): { links, rechts, spring, omhoog, omlaag, actie, glij }.
// Hoe ver je vinger moet schuiven voordat hij gaat lopen, en wat nog een tik is
export const SCHUIF = 16, TIK_AFSTAND = 14, TIK_TIJD = 320, VEEG_OP = 42, TIK_SPRONG = 0.3, VEEG_OMLAAG = 52, LADDER = 24

export function maakVingers({ nu = () => performance.now(), soort = 'schuif', breed = () => (typeof innerWidth === 'number' ? innerWidth : 400) } = {}) {
  const vingers = new Map()   // id -> { x0, y0, x, y, t0, loopt, sprong }
  let loopId = null, richting = 0, springTot = 0, springNu = false, loslaten = false
  const tikLijst = []
  let actie = false, glij = false   // soort 'helften': één keer schieten / glijden
  // een nieuwe tik terwijl de vorige sprong nog 'ingedrukt' is: eerst één keer loslaten, zodat de motor een nieuwe
  // druk ziet (zo werkt dubbel springen met twee tikken)
  const springen = () => { if (nu() < springTot) loslaten = true; springTot = nu() + TIK_SPRONG * 1000; springNu = true }
  return {
    neer(id, x, y, { bouwen = false } = {}) {
      if (soort === 'helften') {
        const links = x < breed() / 2
        vingers.set(id, { x0: x, y0: y, x, y, t0: nu(), links, geveegd: false })
        if (links) springNu = true; else actie = true
        return
      }
      vingers.set(id, { x0: x, y0: y, yBegin: y, x, y, t0: nu(), loopt: false, sprong: false, bouwen })
      // loop je al met een andere vinger, dan springt een tweede vinger meteen
      if (!bouwen && loopId !== null && loopId !== id) springen()
    },
    beweeg(id, x, y, { bouwen = false } = {}) {
      const v = vingers.get(id); if (!v) return
      v.x = x; v.y = y
      if (soort === 'helften') {   // links snel omlaag vegen = glijden
        if (v.links && !v.geveegd && y - v.y0 > VEEG_OMLAAG && nu() - v.t0 < 420) { v.geveegd = true; glij = true }
        return
      }
      if (bouwen) return
      const dx = x - v.x0, dy = y - v.y0
      if (!v.loopt && Math.abs(dx) > SCHUIF && (loopId === null || loopId === id)) { v.loopt = true; loopId = id }
      if (v.loopt && loopId === id) {
        richting = dx > SCHUIF ? 1 : dx < -SCHUIF ? -1 : 0
        // verder schuiven dan nodig: het midden schuift mee, zodat een klein stukje terug meteen omdraaien is
        if (Math.abs(dx) > SCHUIF + 1) v.x0 = x - Math.sign(dx) * (SCHUIF + 1)
      }
      // snel omhoog vegen = springen (één keer, tot je weer omlaag gaat)
      if (!v.sprong && dy < -VEEG_OP) { v.sprong = true; v.y0 = y; springen() }
      else if (v.sprong && dy > 0) { v.sprong = false; v.y0 = y }
    },
    op(id, { bouwen = false } = {}) {
      const v = vingers.get(id); if (!v) return
      vingers.delete(id)
      if (soort === 'helften') return
      const tik = !v.loopt && !v.sprong && Math.hypot(v.x - v.x0, v.y - v.y0) < TIK_AFSTAND && nu() - v.t0 < TIK_TIJD
      if (loopId === id) { loopId = null; richting = 0 }
      if (!tik) return
      if (bouwen) tikLijst.push({ x: v.x, y: v.y })
      else if (!(loopId !== null)) springen()   // (met een tweede vinger sprong je al bij het neerzetten)
    },
    weg(id) { vingers.delete(id); if (loopId === id) { loopId = null; richting = 0 } },
    allesLos() { vingers.clear(); loopId = null; richting = 0; springTot = 0; springNu = false; loslaten = false; actie = glij = false },
    invoer() {
      if (soort === 'helften') {
        const vast = [...vingers.values()].some(v => v.links)
        const uit = { links: false, rechts: false, spring: springNu || vast, actie, glij }
        springNu = false; actie = glij = false
        return uit
      }
      let spring = springNu || nu() < springTot
      if (loslaten) { loslaten = false; spring = false } else springNu = false
      // ladders: een vinger die je vasthoudt en omhoog of omlaag schuift
      let omhoog = false, omlaag = false
      for (const v of vingers.values()) { if (v.bouwen) continue; const dy = v.y - v.yBegin; if (dy < -LADDER) omhoog = true; else if (dy > LADDER) omlaag = true }
      return { links: richting < 0, rechts: richting > 0, spring, omhoog, omlaag, actie: false, glij: false }
    },
    tikken() { return tikLijst.splice(0) },
    get richting() { return richting },
  }
}
