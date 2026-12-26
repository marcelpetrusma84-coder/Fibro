// isocity.js - de rekenregels van Stekstad 🏙️ buiten het spel om (26 dec 2026, Marcel): de mijlpalen. De regels van de
// stad zelf zitten in vendor/isocity/isocity.js (IsoCity van Andrew Milich, MIT).
export const MIJLPALEN = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000]
// de hoogste mijlpaal die je passeert als je van 'van' naar 'naar' inwoners gaat, of 0
export function mijlpaal(van, naar) {
  let m = 0
  for (const n of MIJLPALEN) if (van < n && naar >= n) m = n
  return m
}
