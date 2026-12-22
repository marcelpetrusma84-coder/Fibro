// platformblauwdruk.js (v1, 22 dec 2026, Marcel) - de BLAUWDRUK-ACHTERGROND van een kaal platformspel: Marcels rooster, waarin
// elke tegel precies in een groot vakje past. Je ziet hem in de bouwer en in het spel zolang een level geen eigen
// achtergrond heeft. Hij schuift even hard mee als het level (een gewone achtergrond schuift langzamer).
//   tekenBlauwdruk(ctx, x, y, P, vak = [0, 0, b, h])   x, y = waar de linkerbovenhoek van tegel (0,0) op het canvas ligt,
//     P = hoe groot een tegel is in pixels, vak = het stuk canvas dat gevuld wordt. Geeft false zolang het plaatje laadt.
//   wanneerKlaar()   een belofte die afgaat als het plaatje er is.
// Het plaatje: assets/platform-plekhouder/blauwdruk.webp (3 x 3 vakjes, naadloos), van tests/gen/platform_blauwdruk.py.
const VAKJES = 3
let img = null, belofte = null, klein = null, kleinMaat = 0
function plaatje() {
  if (!img && typeof Image !== 'undefined') {
    img = new Image(); img.decoding = 'async'
    belofte = new Promise(ok => { img.onload = () => ok(true); img.onerror = () => ok(false) })
    img.src = new URL('assets/platform-plekhouder/blauwdruk.webp?v=1', import.meta.url).href
  }
  return img
}
export const wanneerKlaar = () => { plaatje(); return belofte || Promise.resolve(false) }

export function tekenBlauwdruk(ctx, x, y, P, [vx, vy, b, h]) {
  const i = plaatje(); if (!i || !i.complete || !i.naturalWidth || !(P > 1)) return false
  // eerst één keer op maat gemaakt (scherpe lijnen, en snel op een trage telefoon), daarna herhaald
  const m = Math.max(3, Math.round(P * VAKJES))
  if (m !== kleinMaat) {
    klein = document.createElement('canvas'); klein.width = klein.height = m; kleinMaat = m
    const g = klein.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, m, m)
  }
  const patroon = ctx.createPattern(klein, 'repeat'), s = P * VAKJES / m
  patroon.setTransform(new DOMMatrix([s, 0, 0, s, x, y]))
  ctx.fillStyle = patroon; ctx.fillRect(vx, vy, b, h)
  return true
}
