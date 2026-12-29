// kantelsturen.js (29 dec 2026, Marcel) - sturen door je telefoon te kantelen, zoals een stuur. Voor het eerst in HexGP.
//
//   kantelHoek(beta, gamma, scherm)   hoeveel graden je telefoon scheef hangt: + = de rechterkant omlaag. Werkt staand en liggend,
//                                     en maakt niet uit of je hem rechtop of bijna plat houdt (scherm = 0, 90, 180 of 270)
//   kantelStuur(graden, vol, dood)    → -1 (links) … 1 (rechts); vol = bij hoeveel graden je helemaal stuurt
//   maakKantel({ vol, bij, opStand }) → { start(), stop(), aan() }
//     vol()         hoeveel graden = vol sturen
//     bij(waarde)   bij elke beweging: -1 … 1, of null als het kantelen uit staat
//     start()       altijd in een tik aanroepen (een iPhone vraagt dan toestemming) → 'aan', 'nee' (geen toestemming) of
//                   'geen' (deze telefoon of computer heeft geen kantelsensor)
const RAD = Math.PI / 180
export function kantelHoek(beta, gamma, scherm = 0) {
  const b = beta * RAD, g = gamma * RAD, s = scherm * RAD
  const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b)   // waar "boven" is, gezien vanuit de telefoon
  return Math.asin(Math.max(-1, Math.min(1, -(x * Math.cos(s) - y * Math.sin(s))))) / RAD
}
export function kantelStuur(graden, vol = 24, dood = 2) {
  const n = Math.min(1, Math.max(0, (Math.abs(graden) - dood) / (vol - dood)))
  return n === 0 ? 0 : Math.sign(graden) * n
}
export function maakKantel({ vol = () => 24, bij = () => {}, venster = window }) {
  let bezig = null, luistert = false, waarde = null, eerste = null
  const schermHoek = () => { const o = venster.screen && venster.screen.orientation; const h = o && typeof o.angle === 'number' ? o.angle : Number(venster.orientation) || 0; return (h + 360) % 360 }
  function beweeg(e) {
    if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return   // een computer stuurt één keer "niets"
    const doel = kantelStuur(kantelHoek(e.beta, e.gamma, schermHoek()), vol())
    waarde = waarde === null ? doel : waarde + (doel - waarde) * 0.45; if (Math.abs(waarde) < 0.01) waarde = 0   // een klein beetje gladstrijken
    if (eerste) { eerste('aan'); eerste = null }
    bij(waarde)
  }
  function stop() {
    if (luistert) venster.removeEventListener('deviceorientation', beweeg)
    luistert = false; bezig = null; waarde = null; if (eerste) { eerste('geen'); eerste = null }
    bij(null)
  }
  function start() {
    if (bezig) return bezig
    const D = venster.DeviceOrientationEvent; if (!D) return Promise.resolve('geen')
    let vraag; try { vraag = typeof D.requestPermission === 'function' ? D.requestPermission() : 'granted' } catch (e) { vraag = 'denied' }
    const mijn = bezig = Promise.resolve(vraag).catch(() => 'denied').then(antwoord => {
      if (bezig !== mijn) return 'geen'
      if (antwoord !== 'granted') { bezig = null; return 'nee' }
      luistert = true; venster.addEventListener('deviceorientation', beweeg)
      return new Promise(ok => { eerste = ok; setTimeout(() => { if (eerste === ok) stop() }, 2000) })
    })
    return mijn
  }
  return { start, stop, aan: () => waarde !== null }
}
