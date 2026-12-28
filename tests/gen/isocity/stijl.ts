// stijl.ts (26 dec 2026, Marcel) - de grond en de voertuigen van Stekstad met de tekeningen van Marcel.
//
// IsoCity schildert gras, water, wegen en stoepen in effen kleuren. verf(kleur) geeft voor zo'n kleur de tekening die
// erbij hoort (of de kleur zelf, zolang de plaatjes nog laden of als je ver uitgezoomd bent). De tekening ligt vast aan
// de wereld en herhaalt zich naadloos, dus alles sluit vanzelf aan. voertuig() tekent een auto uit het blad.
import { karRij, isStoom, tijdNu } from './tijd'
import { loadImage, getCachedImage } from '@/components/game/imageLoader'

const GROND = 'assets/stijl_grond.png', WAGENS = 'assets/stijl_voertuigen.png'
export function laadStijl() { for (const p of [GROND, WAGENS]) loadImage(p).catch(() => {}) }

const [GRAS, BLOEM, AARDE, ZAND, WATER, ASFALT, STOEP, GRIND, PLEIN] = [0, 1, 2, 3, 4, 5, 6, 7, 8]
// kleur van IsoCity -> [tekening, tint eroverheen, vakjes per tekening (deelbaar op 8)]
const VERF: Record<string, [number, string, number]> = {
  '#4a7c3f': [GRAS, '', 4],
  '#2d5a2d': [GRAS, 'rgba(20,110,50,.38)', 4], '#3d7c3f': [GRAS, 'rgba(20,110,50,.2)', 4],      // wonen
  '#2a4a6a': [GRAS, 'rgba(150,190,255,.34)', 4], '#3a5c7c': [GRAS, 'rgba(150,190,255,.2)', 4],   // winkels en kantoren
  '#6a4a2a': [GRAS, 'rgba(235,140,25,.42)', 4], '#7c5c3a': [GRAS, 'rgba(235,140,25,.25)', 4],   // fabrieken
  '#2563eb': [WATER, '', 4],
  '#4a4a4a': [ASFALT, '', 4], '#454545': [ASFALT, 'rgba(0,0,0,.08)', 4], '#3d3d3d': [ASFALT, 'rgba(0,0,0,.18)', 4],
  '#9ca3af': [STOEP, '', 2], '#6b7280': [PLEIN, '', 2],
  '#5B6345': [GRIND, 'rgba(40,40,30,.5)', 4], '#9B8365': [GRIND, 'rgba(225,200,160,.3)', 4],
  // oude wegen: zand in de middeleeuwen, keitjes in de tijd van stoom
  o4a: [AARDE, 'rgba(225,195,140,.3)', 4], o45: [AARDE, 'rgba(225,195,140,.3)', 4], o3d: [AARDE, 'rgba(225,195,140,.3)', 4], o9c: [GRAS, 'rgba(150,130,60,.2)', 4], o6b: [AARDE, 'rgba(200,185,120,.35)', 4],   // paadjes met gras ernaast
  m4a: [AARDE, 'rgba(235,205,150,.3)', 4], m45: [AARDE, 'rgba(235,205,150,.24)', 4], m3d: [AARDE, 'rgba(235,205,150,.16)', 4], m9c: [AARDE, 'rgba(120,140,70,.34)', 4],
  s4a: [STOEP, 'rgba(45,38,36,.5)', 2], s45: [STOEP, 'rgba(45,38,36,.55)', 2], s3d: [STOEP, 'rgba(45,38,36,.6)', 2], s9c: [STOEP, '', 2],
  '#d4a574': [ZAND, '', 4], '#a67c52': [AARDE, '', 4],
}
// Een stuk van 8 bij 8 vakjes past precies in een rechthoek van 512 bij 307,2 (een vakje is 64 bij 38,4).
const B = 512, H = 307.2, MATEN = [.625, 1.25, 2.5]
let schaal = 1
/** Hoe ver er ingezoomd is, in echte schermpunten. */
export function zetSchaal(s: number) { schaal = s }

let winter = false
/** Sneeuw op het gras (weer.tsx); true als er iets verandert, dan moet de kaart opnieuw getekend worden. */
export function zetSneeuw(aan: boolean) { if (winter === aan) return false; winter = aan; return true }
export const isWinter = () => winter
const WIT = 'rgba(240,246,255,.74)'

const klaar = new Map<string, CanvasPattern | string>()
function plaat(b: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = b; c.height = h
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return [c, x]
}
function stukje(img: CanvasImageSource, i: number, maat: number) {
  const [c, x] = plaat(maat, maat); x.drawImage(img, i * 300, 0, 300, 300, 0, 0, maat, maat); return c
}
/** De tekening plat op de grond gelegd: vierkant wordt ruit. */
function leg(x: CanvasRenderingContext2D, img: CanvasImageSource, i: number, per: number, s: number) {
  const px = Math.max(16, Math.min(300, Math.round(per * 45 * s))), k = per / px, p = x.createPattern(stukje(img, i, px), 'repeat')!
  p.setTransform(new DOMMatrix([32 * k * s, 19.2 * k * s, -32 * k * s, 19.2 * k * s, 0, 0]))
  x.fillStyle = p; x.fillRect(0, 0, x.canvas.width, x.canvas.height)
}
function bak(kleur: string, img: CanvasImageSource, s: number): CanvasPattern {
  const [i, tint, per] = VERF[kleur], [c, x] = plaat(B * s, H * s)
  leg(x, img, i, per, s)
  if (i === GRAS) {   // hier en daar een plek met bloemen
    const [b, y] = plaat(c.width, c.height); leg(y, img, BLOEM, per, s); y.globalCompositeOperation = 'destination-in'
    const [m, z] = plaat(c.width, c.height)
    for (const [u, v, r] of [[90, 70, 52], [330, 40, 38], [410, 190, 60], [200, 230, 44]]) for (const du of [-B, 0, B]) for (const dv of [-H, 0, H]) {
      const mx = (u + du) * s, my = (v + dv) * s, g = z.createRadialGradient(0, 0, 0, 0, 0, r * s)
      g.addColorStop(0, '#000'); g.addColorStop(.5, '#000'); g.addColorStop(1, 'transparent')
      z.save(); z.translate(mx, my); z.scale(1, .6); z.fillStyle = g; z.fillRect(-r * s, -r * s, 2 * r * s, 2 * r * s); z.restore()
    }
    y.drawImage(m, 0, 0); x.drawImage(b, 0, 0)
  }
  if (tint) { x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height) }
  if (winter && i === GRAS) { x.fillStyle = WIT; x.fillRect(0, 0, c.width, c.height) }
  const p = x.createPattern(c, 'repeat')!
  p.setTransform(new DOMMatrix([1 / s, 0, 0, 1 / s, 32, 0]))   // het bovenste puntje van vakje 0,0 ligt op x = 32
  return p
}
function effen(kleur: string, img: CanvasImageSource): string {
  const [i, tint] = VERF[kleur], [, x] = plaat(1, 1); x.drawImage(stukje(stukje(img, i, 32), 0, 32), 0, 0, 32, 32, 0, 0, 1, 1)
  const [k, y] = plaat(32, 32); y.drawImage(stukje(img, i, 32), 0, 0); const d = y.getImageData(0, 0, k.width, 32).data, t = [0, 0, 0]
  for (let n = 0; n < d.length; n += 4) for (const j of [0, 1, 2]) t[j] += d[n + j] / 1024
  x.fillStyle = `rgb(${t.map(Math.round).join(',')})`; x.fillRect(0, 0, 1, 1); if (tint) { x.fillStyle = tint; x.fillRect(0, 0, 1, 1) }
  if (winter && i === GRAS) { x.fillStyle = WIT; x.fillRect(0, 0, 1, 1) }
  const q = x.getImageData(0, 0, 1, 1).data; return `rgb(${q[0]},${q[1]},${q[2]})`
}
/** De tekening die bij een kleur van IsoCity hoort. */
export function verf(kleur: string): string | CanvasPattern {
  if (!VERF[kleur]) return kleur
  if (tijdNu() !== 'n' && (/^#(4a4a4a|454545|3d3d3d|9ca3af)$/.test(kleur) || (tijdNu() === 'o' && kleur === '#6b7280'))) { const v = verf(tijdNu() + kleur.slice(1, 3)); return typeof v === 'string' && v.length < 5 ? kleur : v }
  const img = getCachedImage(GROND) as CanvasImageSource | undefined; if (!img) return kleur
  const s = schaal < .4 ? 0 : MATEN.find(m => m >= schaal * .8) || 2.5, naam = kleur + s + (winter ? 'w' : '')
  let v = klaar.get(naam); if (!v) { v = s ? bak(kleur, img, s) : effen(kleur, img); klaar.set(naam, v) }
  return v
}
/** Een vakje water; false zolang de tekening er nog niet is. */
export function waterRuit(ctx: CanvasRenderingContext2D, x: number, y: number): boolean {
  const v = verf('#2563eb'); if (v === '#2563eb') return false
  ctx.fillStyle = v; ctx.beginPath(); ctx.moveTo(x + 32, y - .4); ctx.lineTo(x + 64.6, y + 19.2); ctx.lineTo(x + 32, y + 38.8); ctx.lineTo(x - .6, y + 19.2); ctx.closePath(); ctx.fill()
  return true
}

// ---- voertuigen: 10 rijen (rood, blauw, taxi, politie, bus, vrachtwagen, brandweer, ambulance, groen, paars) van 2:
// links rijdt naar rechtsonder, rechts naar rechtsboven; de andere twee kanten zijn het spiegelbeeld.
const CEL = 256, AUTO = [0, 1, 8, 0, 1, 9, 2, 8, 1, 5, 0, 9, 2, 1, 8, 0, 5, 1, 7, 9]
const KARREN = 'assets/stijl_karren.png', HANDEL = 'assets/stijl_handel.png', OER = 'assets/stijl_oer.png'   // laden pas als een stad ze nodig heeft
const bladen = new Map<string, HTMLCanvasElement[]>(), gevraagd = new Set<string>()
/** Eén voertuig uit een blad (rijen van 2 cellen), M breed. False zolang het blad er nog niet is. */
function uitBlad(ctx: CanvasRenderingContext2D, pad: string, rij: number, richting: string, M: number): boolean {
  const img = getCachedImage(pad) as HTMLImageElement | undefined
  if (!img) { if (!gevraagd.has(pad)) { gevraagd.add(pad); loadImage(pad).catch(() => gevraagd.delete(pad)) } return false }
  let klein = bladen.get(pad)
  if (!klein) {   // kleinere kopieën, zodat een auto ook klein netjes blijft
    klein = []; let van: CanvasImageSource = img
    for (const m of [128, 64, 32]) { const [c, x] = plaat(m * 2, m * Math.round((img.naturalHeight || img.height) / CEL)); x.drawImage(van, 0, 0, c.width, c.height); klein.push(c); van = c }
    bladen.set(pad, klein)
  }
  const achter = richting === 'east' || richting === 'north', spiegel = richting === 'west' || richting === 'north'
  const nodig = M * schaal, bron: CanvasImageSource = nodig > 140 ? img : nodig > 70 ? klein[0] : nodig > 35 ? klein[1] : klein[2]
  const cel = nodig > 140 ? CEL : nodig > 70 ? 128 : nodig > 35 ? 64 : 32
  ctx.save(); ctx.imageSmoothingEnabled = true; if (spiegel) ctx.scale(-1, 1)
  ctx.drawImage(bron, achter ? cel : 0, rij * cel, cel, cel, -M / 2, -M / 2 - 2, M, M); ctx.restore(); return true
}
/** Een wagon van een stoomtrein, op de plek en met de hoek van IsoCity; false = een gewone trein. */
export function stoomtrein(ctx: CanvasRenderingContext2D, soort: string, hoek: number): boolean {
  if (!isStoom()) return false
  const RECHT = Math.atan2(19.2, 32), kant = (['south', 'west', 'east', 'north'] as const)
  // de vier rechte kanten op het scherm; in een bocht de dichtstbijzijnde, een beetje meegedraaid
  let beste = 0, rest = 9; [RECHT, Math.PI - RECHT, -RECHT, RECHT - Math.PI].forEach((h, i) => { const d = Math.atan2(Math.sin(hoek - h), Math.cos(hoek - h)); if (Math.abs(d) < Math.abs(rest)) { rest = d; beste = i } })
  ctx.save(); ctx.rotate(rest * .6); uitBlad(ctx, HANDEL, soort === 'locomotive' ? 4 : 5, kant[beste], soort === 'locomotive' ? 31 : 25); ctx.restore(); return true
}
/** De boten op het water zijn de schepen van Marcel, bij het tijdperk. */
export function schip(ctx: CanvasRenderingContext2D, hoek: number, nr: number): boolean {
  const t = tijdNu(); if (t === 'n') return false   // modern: de plezierbootjes van IsoCity
  const neer = Math.sin(hoek) >= 0, rechts = Math.cos(hoek) >= 0
  uitBlad(ctx, t === 'o' ? OER : HANDEL, t === 'o' ? 4 + nr % 2 : t === 'm' ? 0 : nr % 2 ? 2 : 1, neer ? (rechts ? 'south' : 'west') : (rechts ? 'east' : 'north'), 46); return true
}
export function voertuig(ctx: CanvasRenderingContext2D, soort: 'auto' | 'bus' | 'fire_truck' | 'police', richting: string, nr = 0, zwaai?: number): boolean {
  const kar = karRij(soort, nr); if (kar >= 0) { uitBlad(ctx, tijdNu() === 'o' ? OER : KARREN, kar, richting, 38); return true }
  if (!uitBlad(ctx, WAGENS, soort === 'auto' ? AUTO[nr % AUTO.length] : soort === 'bus' ? 4 : soort === 'police' ? 3 : 6, richting, 38)) return false
  ctx.save()
  if (zwaai !== undefined) {   // zwaailicht op het dak
    const aan = Math.sin(zwaai) > 0, g = ctx.createRadialGradient(0, -6, 0, 0, -6, 7), k = aan ? '255,40,40' : '40,110,255'
    g.addColorStop(0, `rgba(${k},.85)`); g.addColorStop(1, `rgba(${k},0)`); ctx.fillStyle = g; ctx.fillRect(-7, -13, 14, 14)
  }
  ctx.restore(); return true
}
