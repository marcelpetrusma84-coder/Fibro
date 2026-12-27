// tijd.ts - het tijdperk voor het tekenwerk en de regels van IsoCity (27 dec 2026). tijd.tsx zet de stand; de rest leest.
// Elk tijdperk heeft een blad assets/tijd_<t>.png (tijdperk.py). Een gebouw in aanbouw of een leegstaand gebouw maken we
// daar zelf van: met een steiger, en grauw met dichte ramen. Zo is er geen extra blad nodig.
import { beginTijd, tijdOp, tekening, bladVan, soortOp, magBouwen, monumentOp, wisselt, NAMEN } from '../../../stadstijd.js'
import { loadImage, getCachedImage, zetBeeld } from '@/components/game/imageLoader'

let tijd: any = beginTijd('n'), tik = 0
export const zetTijd = (t: any, k: number) => { tijd = t; tik = k }
export const tijdNu = (): string => tijd.nu
export const isNieuw = () => tijd.nu === 'n'
export const magNu = (tool: string) => magBouwen(tijd.nu, tool)
export const isMonument = (x: number, y: number) => tijd.mon.length > 0 && !!monumentOp(tijd, x, y)
export const monBlij = () => Math.min(5, tijd.mon.length)
export const tijdNaam = (soort: string, en: boolean): string | null => { const n = (NAMEN as any)[tijd.nu]?.[soort]; return n ? n[en ? 1 : 0] : null }
/** Verandert er elke tik iets? Dan moet de kaart opnieuw getekend worden. */
export const isAanHetWisselen = () => wisselt(tijd, tik)

const blad = (t: string, wat = '') => 'assets/tijd_' + t + wat + '.png'
const bezig = new Set<string>()
export function laadTijd(t: string) {
  if (t === 'n' || bezig.has(t)) return
  bezig.add(t); loadImage(blad(t)).catch(() => bezig.delete(t))
}
export const isTijdBlad = (bron: string) => bron.startsWith('assets/tijd_')

/** Het blad voor dit gebouw, of null = de gewone tekening. */
export function tijdBlad(soort: string, gebouw: any, x: number, y: number): { source: string; variantType: 'normal'; variant: null; vak: string } | null {
  const oud = tijdOp(tijd, x, y, soort, tik), t = bladVan(oud, soort)
  if (oud === 'n' || !tekening(oud, soort)) return null
  const heel = getCachedImage(blad(t)) as any
  if (!heel) { laadTijd(t); return null }
  const p = gebouw.constructionProgress ?? 100, wat = p >= 40 && p < 100 ? '_bouw' : gebouw.abandoned ? '_leeg' : ''
  if (wat && !getCachedImage(blad(t, wat))) zetBeeld(blad(t, wat), maak(heel, wat))
  return { source: blad(t, wat), variantType: 'normal', variant: null, vak: tekening(t, soortOp(soort, x, y)) || tekening(t, soort)! }
}
/** Welk vakje van het blad: '@naam' gaat rechtstreeks naar die tekening (zie getSpriteCoords). */
export const tijdVak = (bron: any, soort: string) => bron.vak ? '@' + bron.vak : soort

function maak(heel: HTMLImageElement, wat: string): HTMLCanvasElement {
  const M = 1024, c = document.createElement('canvas'); c.width = c.height = M
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'
  if (wat === '_leeg') {
    x.filter = 'grayscale(.75) brightness(.62) sepia(.18)'; x.drawImage(heel, 0, 0, M, M); x.filter = 'none'
    if (x.filter === undefined) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(45,42,40,.5)'; x.fillRect(0, 0, M, M) }   // oude Safari
    return c
  }
  // in aanbouw: alleen het onderste stuk staat er al, met een houten steiger eromheen
  const b = M / 5, h = M / 6
  x.drawImage(heel, 0, 0, M, M)
  for (let ry = 0; ry < 6; ry++) for (let kx = 0; kx < 5; kx++) {
    const L = kx * b, B = ry * h, d = x.getImageData(L, B, b, h), a = d.data, w = d.width, n = d.height
    let boven = n, links = w, rechts = 0
    for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) if (a[(j * w + i) * 4 + 3] > 180) { boven = Math.min(boven, j); if (j > n * .5) { links = Math.min(links, i); rechts = Math.max(rechts, i) } }
    if (boven >= n) continue
    const top = boven + (n - boven) * .42
    for (let i = 0; i < w; i++) { const rand = top + ((i * 7919) % 11); for (let j = 0; j < rand; j++) a[(Math.min(n - 1, j) * w + i) * 4 + 3] = 0 }
    x.putImageData(d, L, B)
    x.save(); x.beginPath(); x.rect(L, B, b, h); x.clip(); x.strokeStyle = '#8a5a2b'; x.lineWidth = 2.2; x.lineCap = 'round'
    const l = L + links + (rechts - links) * .16, r = L + links + (rechts - links) * .84, m = (l + r) / 2, o = B + n * .8, t = B + Math.max(3, top - n * .14)
    const lijn = (...p: number[]) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke() }
    for (const [px, dy] of [[l, 0], [(l + m) / 2, 6], [m, 13], [(m + r) / 2, 6], [r, 0]]) lijn(px, t + dy, px, o + dy)
    for (let q = t + 6; q < o; q += 15) lijn(l, q, m, q + 13, r, q)
    lijn(l, o, m, t + 13); lijn(m, o + 13, r, t)
    x.restore()
  }
  return c
}

// ---- karren, koetsen en stoomtreinen op de bladen van Marcel (stijl_voertuigen.py); stijl.ts tekent ze ----
const KAR: Record<string, { auto: number[]; bus: number; police: number; fire_truck: number }> = {
  o: { auto: [0, 2, 1, 0, 0, 3, 1], bus: 2, police: 3, fire_truck: 0 },   // op stijl_oer: drager, slee, ossenslee, jager
  m: { auto: [0, 1, 2, 0, 2], bus: 1, police: 3, fire_truck: 2 },   // blussen met vaten water
  s: { auto: [4, 6, 4, 5, 6], bus: 5, police: 4, fire_truck: 7 },
}
/** Welke rij van stijl_karren hoort bij deze auto? -1 = modern. */
export const karRij = (soort: 'auto' | 'bus' | 'police' | 'fire_truck', nr: number) => { const k = KAR[tijd.nu]; return !k ? -1 : soort === 'auto' ? k.auto[nr % k.auto.length] : k[soort] }
export const isStoom = () => tijd.nu === 's'
/** De volgorde om een trein te tekenen: achteraan beginnen. Stoom: om de andere wagon, want die van Marcel zijn langer. */
export function treinRij(trein: any): number[] {
  const n = trein.carriages.length, l: number[] = []
  if (!isStoom()) { for (let i = n - 1; i >= 0; i--) l.push(i); return l }
  for (let i = 0; i < n; i += 2) l.push(i)
  const diep = (i: number) => { const c = trein.carriages[i]; return c.tileX + c.tileY + (c.direction === 'south' || c.direction === 'west' ? c.progress : -c.progress) }
  return l.sort((a, b) => diep(a) - diep(b))
}
