// schermstand.js (v1, 15 dec 2026) - een spel liggend of rechtop laten zien, ook als de telefoon niet meedraait.
// Uit Runner & Gunner (knop SCHERM: vanzelf / liggend / rechtop). Voor elk spel dat liever liggend speelt, zoals een
// platformspel met een lange baan (BLAUWDRUK-PLATFORM.md).
//
// In gewone woorden:
//   draaiVoor(stand, breed, hoog)  hoeveel graden het spel gedraaid moet worden: 0, 90 (met de klok mee) of -90.
//                                  stand: 'vanzelf' (nooit draaien), 'liggend' of 'rechtop'.
//   zetDraai(el, draai, breed, hoog)  draait een element (het hele spel) een kwartslag binnen een vak van breed x hoog,
//                                  of zet het terug (draai 0).
//   inVeld(e, rect, draai)         een plek op het scherm (e.clientX/Y) omrekenen naar een plek in het gedraaide veld
//                                  (rect = veld.getBoundingClientRect()): { x, y, b } (b = de breedte van het veld).
//   STANDEN                        de drie standen, in de volgorde van de knop.
export const STANDEN = ['vanzelf', 'liggend', 'rechtop']
export const draaiVoor = (stand, breed, hoog) => (stand === 'liggend' && hoog > breed) ? 90 : (stand === 'rechtop' && breed > hoog) ? -90 : 0
export function zetDraai(el, draai, breed, hoog) {
  const st = el.style
  if (!draai) { st.inset = ''; st.top = st.left = st.width = st.height = st.transform = st.transformOrigin = ''; return }
  st.inset = 'auto'; st.width = hoog + 'px'; st.height = breed + 'px'; st.transformOrigin = '0 0'
  if (draai === 90) { st.top = '0'; st.left = breed + 'px'; st.transform = 'rotate(90deg)' }
  else { st.top = hoog + 'px'; st.left = '0'; st.transform = 'rotate(-90deg)' }
}
export function inVeld(e, r, draai) {
  if (draai === 90) return { x: e.clientY - r.top, y: r.right - e.clientX, b: r.height }
  if (draai === -90) return { x: r.bottom - e.clientY, y: e.clientX - r.left, b: r.height }
  return { x: e.clientX - r.left, y: e.clientY - r.top, b: r.width }
}
