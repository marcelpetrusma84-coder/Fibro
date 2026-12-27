// tijd.ts - het tijdperk voor het tekenwerk en de regels van IsoCity (27 dec 2026). tijd.tsx zet de stand; de rest leest.
// Elk tijdperk heeft een blad assets/tijd_<t>.png (tijdperk.py). Een gebouw in aanbouw of een leegstaand gebouw maken we
// daar zelf van: met een steiger, en grauw met dichte ramen. Zo is er geen extra blad nodig.
import { beginTijd, tijdOp, tekening, magBouwen, monumentOp, wisselt, NAMEN } from '../../../stadstijd.js'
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
  bezig.add(t); loadImage('assets/' + (t === 'm' ? 'tijd_m' : 'tijd_s') + '.png').catch(() => bezig.delete(t))
}
export const isTijdBlad = (bron: string) => bron.startsWith('assets/tijd_')

/** Het blad voor dit gebouw, of null = de gewone tekening. */
export function tijdBlad(soort: string, gebouw: any, x: number, y: number): { source: string; variantType: 'normal'; variant: null } | null {
  const t = tijdOp(tijd, x, y, soort, tik)
  if (t === 'n' || !tekening(t, soort)) return null
  const heel = getCachedImage(blad(t)) as any
  if (!heel) { laadTijd(t); return null }
  const p = gebouw.constructionProgress ?? 100, wat = p >= 40 && p < 100 ? '_bouw' : gebouw.abandoned ? '_leeg' : ''
  if (wat && !getCachedImage(blad(t, wat))) zetBeeld(blad(t, wat), maak(heel, wat))
  return { source: blad(t, wat), variantType: 'normal', variant: null }
}
/** Welk vakje van het blad: '@naam' gaat rechtstreeks naar die tekening (zie getSpriteCoords). */
export const tijdVak = (bron: string, soort: string) => isTijdBlad(bron) ? '@' + tekening(bron[12], soort) : soort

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

// ---- paard en wagen: getekend met blokjes, tot Marcel er zelf een blad voor maakt ----
const karren = new Map<string, HTMLCanvasElement>()
/** Een kar op de weg; false = modern, dan een gewone auto. */
export function kar(ctx: CanvasRenderingContext2D, soort: string, richting: string, nr = 0): boolean {
  if (tijd.nu === 'n') return false
  const achter = richting === 'east' || richting === 'north', spiegel = richting === 'west' || richting === 'north'
  const lading = soort === 'auto' ? nr % 4 : soort, naam = [tijd.nu, lading, achter].join()
  let c = karren.get(naam); if (!c) { c = tekenKar(tijd.nu, lading, achter); karren.set(naam, c) }
  ctx.save(); ctx.imageSmoothingEnabled = true; if (spiegel) ctx.scale(-1, 1); ctx.drawImage(c, -17, -20, 34, 34); ctx.restore()
  return true
}
function tekenKar(t: string, lading: string | number, achter: boolean): HTMLCanvasElement {
  const S = 6, c = document.createElement('canvas'); c.width = c.height = 34 * S
  const x = c.getContext('2d')!; x.scale(S, S); x.translate(17, 20)
  const F = achter ? [.86, -.5] : [.86, .5], Z = achter ? [.86, .5] : [-.86, .5]   // vooruit en opzij
  const P = (f: number, s: number, z: number) => [f * F[0] + s * Z[0], f * F[1] + s * Z[1] - z]
  const donker = (k: string, d: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(k.slice(i, i + 2), 16) * d).toString(16).padStart(2, '0')).join('')
  const vlak = (k: string, ...p: number[][]) => { x.fillStyle = k; x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); x.fill(); x.strokeStyle = donker(k, .6); x.lineWidth = .25; x.stroke() }
  const blok = (f0: number, f1: number, s0: number, s1: number, z0: number, z1: number, k: string) => {
    const f = F[1] > 0 ? f1 : f0, s = s1
    vlak(donker(k, .72), P(f, s0, z0), P(f, s1, z0), P(f, s1, z1), P(f, s0, z1)); vlak(donker(k, .86), P(f0, s, z0), P(f1, s, z0), P(f1, s, z1), P(f0, s, z1))
    vlak(k, P(f0, s0, z1), P(f1, s0, z1), P(f1, s1, z1), P(f0, s1, z1))
  }
  const wiel = (f: number, s: number) => { const [a, b] = P(f, s, 1.6); x.save(); x.translate(a, b); x.transform(F[0], F[1], 0, 1, 0, 0); x.strokeStyle = '#3f2a18'; x.fillStyle = '#7a5230'; x.lineWidth = .6; x.beginPath(); x.arc(0, 0, 1.7, 0, 7); x.fill(); x.stroke(); x.restore() }
  const [sx, sy] = P(0, 0, 0); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(sx, sy + 1, 9, 4.4, achter ? -.45 : .45, 0, 7); x.fill()
  const paard = () => {
    const k = lading === 1 ? '#3b2a20' : lading === 2 ? '#c9b8a0' : '#7b4a26'
    for (const f of [2.6, 6.2]) for (const s of [-.7, .7]) blok(f - .3, f + .3, s - .3, s + .3, 0, 2.6, donker(k, .7))
    blok(2, 6.8, -1.1, 1.1, 2.5, 4.9, k); blok(6.2, 7.4, -.6, .6, 4.3, 7.1, k); blok(6.6, 8.8, -.55, .55, 6.2, 7.4, k); blok(5.8, 6.5, -.3, .3, 4.9, 7.4, donker(k, .45))
    if (lading === 'police') { blok(3.4, 5, -.9, .9, 4.9, 7.6, t === 'm' ? '#8f1d2c' : '#1f3a78'); blok(3.7, 4.7, -.5, .5, 7.6, 8.9, '#e0b48c'); blok(3.6, 4.8, -.6, .6, 8.8, 9.5, t === 'm' ? '#9aa3ad' : '#16213d') }
  }
  const wagen = () => {
    if (lading === 'police') return
    wiel(-5.6, -1.9); wiel(-1.6, -1.9)
    const koets = t === 's' && lading !== 'fire_truck' && lading !== 3
    if (koets) {
      const k = ['#1f2a24', '#4a1620', '#1b2440'][Number(lading) % 3] || '#1f2a24'
      blok(-6.8, -.6, -1.7, 1.7, 1.6, 6.6, k); blok(-7.1, -.3, -1.9, 1.9, 6.6, 7.1, donker(k, .75)); vlak('#f5d98a', P(-5.4, 1.75, 4), P(-2.2, 1.75, 4), P(-2.2, 1.75, 6), P(-5.4, 1.75, 6)); blok(-.4, .8, -1, 1, 2, 3.4, '#5a3b22')
    } else {
      blok(-6.8, -.4, -1.8, 1.8, 1.6, 3.2, lading === 'fire_truck' ? '#b3261e' : '#8a5a30')
      if (lading === 'fire_truck') { blok(-5.8, -1.4, -1.3, 1.3, 3.2, 6, t === 's' ? '#c9a24a' : '#6f4a2a') }
      else if (lading === 1 || lading === 'bus') { blok(-6.6, -.6, -1.7, 1.7, 3.2, 6.4, '#e6dcc4'); blok(-6.2, -1, -1.1, 1.1, 6.4, 7.4, '#f1e9d6') }
      else if (lading === 2) for (const f of [-5.6, -3.6, -1.6]) blok(f - .8, f + .8, -1, 1, 3.2, 5.6, '#7a4b25')
      else if (lading === 3 && t === 's') blok(-6.2, -1, -1.4, 1.4, 3.2, 4.6, '#2a2a2e')
      else { blok(-6.4, -.8, -1.5, 1.5, 3.2, 5, '#d9b44a'); blok(-5.6, -1.6, -1, 1, 5, 6.2, '#e6c65f') }
    }
    wiel(-5.6, 1.9); wiel(-1.6, 1.9)
  }
  if (achter) { paard(); wagen() } else { wagen(); paard() }
  return c
}
