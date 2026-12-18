// platformplekhouder.js (v1, 18 dec 2026, Marcel) - de PLEKHOUDERS van het kale platformspel uit Stekky Studio: Marcels
// blauwdruktekeningen (een robot met een helm, een bakstenen muur, een deur, ...) voor elk vakje dat nog geen eigen
// plaatje heeft. Gebruikt door platformbeeld.js (het spel en ▶ Uitproberen) en studio-platform-ui.js (de bouwer).
//
// In gewone woorden:
//   - Alles staat in één plaatje: assets/platform-plekhouder/atlas.webp, gemaakt door tests/gen/platform_plekhouder.py
//     uit de twee tekeningen in tests/gen/platform-plekhouder-bronnen/ (de plekken: platformplekhouder-plekken.js).
//   - teken(ctx, naam, x, y, b, h, spiegel): het plaatje van een vakje (speler, vijand, muur, plank, stekels, munt, deur,
//     bewegend, wankel, ladder, veer, ster, hart, checkpoint) in het vak x, y, b, h, zoals het spel het tekent:
//       tegels (muur, plank, ...) vullen het vak precies; de speler en de vijand staan onderaan in het midden en zijn
//       iets hoger dan hun vak (de helm steekt erboven uit); de deur en de vlag staan onderaan; munt, ster en hart in het
//       midden. Geeft false zolang het plaatje nog laadt (dan tekent het spel zelf iets).
//   - tekenPas(ctx, naam, x, y, b, h): het hele plaatje zo groot mogelijk in het vak (voor de kaartjes in Studio).
//   - tekenSpeler(ctx, x, y, b, h, s, spiegel): de speler BEWEEGT: lopen, rennen (met de superster), springen
//     (afzet, zweven, vallen) en de ladder op en neer. s = de speler uit platformmotor.js. Stil staan = het gewone plaatje.
//   - frameVan(s) -> { rij, nr } of null (stil): welk frame (los te testen in Node).
//   - klaar(), wanneerKlaar() (een belofte die afgaat als het plaatje er is).
import { PLEKKEN, SOORTEN, ROBOT } from './platformplekhouder-plekken.js?v=1'

export const NAMEN = Object.keys(SOORTEN).filter(n => SOORTEN[n] !== 'frame')
const GROEI = { speler: 1.15, vijand: 1.35 }   // zo veel hoger dan hun vak (de figuur is smaller dan het vak)
const ONDER = { speler: 1, vijand: 1, deur: 1, checkpoint: 1 }   // deze staan op de grond; de rest in het midden

let img = null, belofte = null
function plaatje() {
  if (!img && typeof Image !== 'undefined') {
    img = new Image(); img.decoding = 'async'
    belofte = new Promise(ok => { img.onload = () => ok(true); img.onerror = () => ok(false) })
    img.src = new URL('assets/platform-plekhouder/atlas.webp?v=1', import.meta.url).href
  }
  return img
}
export const klaar = () => { const i = plaatje(); return !!(i && i.complete && i.naturalWidth > 0) }
export const wanneerKlaar = () => { plaatje(); return belofte || Promise.resolve(false) }

function stuk(ctx, naam, x, y, b, h, spiegel) {
  const p = PLEKKEN[naam]
  if (spiegel) { ctx.save(); ctx.translate(x + b, y); ctx.scale(-1, 1); ctx.drawImage(img, p[0], p[1], p[2], p[3], 0, 0, b, h); ctx.restore() }
  else ctx.drawImage(img, p[0], p[1], p[2], p[3], x, y, b, h)
}

export function teken(ctx, naam, x, y, b, h, spiegel = false) {
  const p = PLEKKEN[naam]
  if (!p || SOORTEN[naam] === 'frame' || !klaar()) return false
  if (SOORTEN[naam] === 'vul') { stuk(ctx, naam, x, y, b, h, spiegel); return true }
  let s = Math.min(b / p[2], h / p[3])
  if (GROEI[naam]) s = (h * GROEI[naam]) / p[3]
  const bb = p[2] * s, hh = p[3] * s
  stuk(ctx, naam, x + (b - bb) / 2, ONDER[naam] ? y + h - hh : y + (h - hh) / 2, bb, hh, spiegel)
  return true
}

export function tekenPas(ctx, naam, x, y, b, h) {
  const p = PLEKKEN[naam]
  if (!p || !klaar()) return false
  const s = Math.min(b / p[2], h / p[3]), bb = p[2] * s, hh = p[3] * s
  stuk(ctx, naam, x + (b - bb) / 2, y + (h - hh) / 2, bb, hh, false)
  return true
}

// welk frame van de speler (null = stil staan: het gewone plaatje)
export function frameVan(s) {
  if (!s) return null
  const vx = Math.abs(s.vx || 0), vy = s.vy || 0
  if (s.klimt) return { rij: 'klimmen', nr: ((Math.floor(Math.abs(s.y || 0) * 3) % 4) + 4) % 4 }
  if (!s.opGrond) return { rij: 'springen', nr: vy < -7 ? 1 : vy < 5 ? 2 : 3 }
  if (vx < 0.4) return null
  const rennen = (s.ster || 0) > 0
  return { rij: rennen ? 'rennen' : 'lopen', nr: ((Math.floor(Math.abs(s.x || 0) * (rennen ? 1.6 : 2.4)) % 4) + 4) % 4 }
}

export function tekenSpeler(ctx, x, y, b, h, s, spiegel = false) {
  const f = frameVan(s)
  if (!f) return teken(ctx, 'speler', x, y, b, h, spiegel)
  const naam = f.rij + f.nr, p = PLEKKEN[naam]
  if (!p || !klaar()) return false
  const sc = (h * GROEI.speler) / ROBOT.hoog, bb = p[2] * sc, hh = p[3] * sc
  stuk(ctx, naam, x + (b - bb) / 2, y + h - hh + ROBOT.onder * sc, bb, hh, spiegel)
  return true
}
