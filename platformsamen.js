// platformsamen.js (v1, 15 dec 2026) - samen een platformspel spelen: de ander vloeiend laten zien ("de geest") en de
// stand van een speler klein versturen. Uit Sprongbot en Runner & Gunner (BLAUWDRUK-PLATFORM.md, "Samen").
//
// In gewone woorden:
//   - Berichten komen een paar keer per seconde binnen, niet elk beeld. maakGeest() schuift de figuur van de ander
//     vloeiend naar zijn laatste plek (en springt meteen als het verschil groot is: een nieuw level, opnieuw beginnen).
//   - spelerStand(speler, extra) maakt van een speler een klein bericht (afgerond); leesSpelerStand(m, { b, h }) kijkt een
//     binnengekomen bericht na (geen rare getallen, binnen het level) en geeft null als het niet klopt.
//   maakGeest({ sprong, volg, vooruit }) -> { zet(stand), wis(), stap(dt), plek() }
//     sprong   vanaf hoeveel tegels verschil hij meteen verspringt (3)
//     volg     hoe snel hij bijtrekt (14 = in ongeveer 0,1 s)
//     vooruit  hoeveel seconden hij vooruit kijkt met de snelheid (0,04), zodat hij niet achterloopt
//     plek()   de stand met de vloeiende x en y (en t: hoe lang al, voor de loopbeweging), of null
export function maakGeest({ sprong = 3, volg = 14, vooruit = 0.04 } = {}) {
  let doel = null, plek = null
  return {
    zet(stand) {
      doel = stand
      if (!plek || Math.hypot(stand.x - plek.x, stand.y - plek.y) > sprong) plek = { x: stand.x, y: stand.y, t: plek ? plek.t : 0 }
    },
    wis() { doel = null; plek = null },
    stap(dt) {
      if (!doel || !plek) return
      const f = Math.min(1, Math.max(0, dt) * volg)
      plek.x += (doel.x + (doel.vx || 0) * vooruit - plek.x) * f
      plek.y += (doel.y - plek.y) * f
      plek.t += dt
    },
    plek() { return doel && plek ? { ...doel, x: plek.x, y: plek.y, t: plek.t } : null },
  }
}

const getal = (n, min, max) => Number.isFinite(Number(n)) && Number(n) >= min && Number(n) <= max
const r2 = n => Math.round(n * 100) / 100
export function spelerStand(s, extra = {}) {
  return { x: r2(s.x), y: r2(s.y), vx: r2(s.vx || 0), vy: r2(s.vy || 0), k: (s.kijk || 1) < 0 ? -1 : 1, g: s.opGrond ? 1 : 0, ...extra }
}
export function leesSpelerStand(m, { b = 1000, h = 1000 } = {}) {
  if (!m || typeof m !== 'object' || !getal(m.x, -5, b + 5) || !getal(m.y, -50, h + 50)) return null
  return { x: +m.x, y: +m.y, vx: getal(m.vx, -100, 100) ? +m.vx : 0, vy: getal(m.vy, -100, 100) ? +m.vy : 0,
    kijk: m.k < 0 ? -1 : 1, opGrond: !!m.g }
}
