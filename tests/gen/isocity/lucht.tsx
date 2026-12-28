// lucht.tsx - de lucht achter Stekstad (28 dec 2026, Marcel). De stad is een eiland dat in de wolken zweeft.
//
// Lucht    een eigen tekenlaag ACHTER de stad: verloop, zon of maan, sterren en drijvende wolken. Schuif je de stad, dan
//          schuiven de wolken langzamer mee: dat geeft diepte. De kleuren komen uit stadslucht.js (uur en weer).
//          Zuinig: 12 beelden per seconde, niets als er geen lucht te zien is of het scherm uit staat, en stilstaande
//          wolken bij "minder beweging" of de lichte stand (lichtestand.js).
// De rand van het eiland tekent de kaart zelf (eiland.ts), zodat die precies met de stad meeschuift.
import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { luchtNu, naarToe, luchtTeZien } from '../../../stadslucht.js'

const TEL = 1000 / 12, KB = 256, KH = 128
const rgb = (k: number[], a = 1) => `rgba(${k.map(Math.round).join(',')},${a})`
const gok = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const rond = (v: number, m: number) => ((v % m) + m) % m

// Waar de kaart staat; meteen vanaf het begin bijgehouden, want de lucht komt iets later dan de kaart.
let zicht: { offset: { x: number; y: number }; zoom: number } | null = null
window.addEventListener('stekky-zicht', e => { zicht = (e as CustomEvent).detail })

// Zes wolken van bolletjes, wit met een zachte schaduw onderaan; later krijgen ze de kleur van de lucht.
const VORM = [0, 1, 2, 3, 4, 5].map(n => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8, bol = Math.sin(Math.PI * (.12 + .76 * t))
  return [40 + t * 176, 92 - bol * (14 + 26 * gok(n * 20 + i)), 15 + bol * (15 + 11 * gok(n * 31 + i))]
}))
function maakWolk(vorm: number[][], kleur: number[]) {
  const c = document.createElement('canvas'); c.width = KB; c.height = KH; const x = c.getContext('2d')!
  const donker = kleur.map((v, i) => v * [.8, .85, .93][i])
  for (const [k, dy, f] of [[donker, 7, 1], [kleur, 0, .93]] as [number[], number, number][]) for (const [mx, my, r] of vorm) {
    const g = x.createRadialGradient(mx, my + dy, 0, mx, my + dy, r * f)
    g.addColorStop(0, rgb(k)); g.addColorStop(.72, rgb(k, .96)); g.addColorStop(1, rgb(k, 0))
    x.fillStyle = g; x.beginPath(); x.arc(mx, my + dy, r * f, 0, 7); x.fill()
  }
  return c
}

export function Lucht({ game, soort, doos }: { game: any; soort: string | null; doos: Element | null }) {
  const doek = useRef<HTMLCanvasElement>(null), g = useRef(game), weer = useRef(soort)
  g.current = game; weer.current = soort
  useEffect(() => {
    const c = doek.current; if (!c || !doos) return
    const x = c.getContext('2d')!, test = (window as any).__stadTest
    let nu: any = null, drijf = 0, vorig = performance.now(), kleur = '', wolken: HTMLCanvasElement[] = [], beelden = 0
    const rustig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || !!(parent as any).stekkyLicht?.aan } catch { return false } }
    const teken = () => {
      const b = doos.clientWidth, h = doos.clientHeight; if (!b || !h || !nu) return
      const s = Math.min(1.5, window.devicePixelRatio || 1), W = Math.round(b * s), H = Math.round(h * s)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      if (zicht && !luchtTeZien({ ...zicht, breed: b, hoog: h, maat: g.current.state.gridSize })) return
      beelden++
      x.setTransform(s, 0, 0, s, 0, 0)
      const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, rgb(nu.boven)); v.addColorStop(.55, rgb(nu.midden)); v.addColorStop(1, rgb(nu.onder))
      x.fillStyle = v; x.fillRect(0, 0, b, h)
      const o = zicht?.offset || { x: 0, y: 0 }, tijd = performance.now() / 1000, stil = rustig()
      if (nu.sterren > .03) for (let i = 0; i < 90; i++) {
        const flonker = stil ? .8 : .65 + .35 * Math.sin(tijd * (.6 + gok(i) * 1.6) + i), r = .6 + gok(i + 300) * 1.1
        x.globalAlpha = nu.sterren * flonker; x.fillStyle = '#fffbe8'
        x.beginPath(); x.arc(rond(gok(i + 100) * b + o.x * .03, b), rond(gok(i + 200) * h + o.y * .03, h), r, 0, 7); x.fill()
      }
      // de zon overdag, de maan in de nacht: rechtsboven, bijna zo ver weg als de sterren
      const mx = b * .8 + rond(o.x * .04 + 40, 80) - 40, my = h * .2, R = Math.max(20, Math.min(34, b * .06))
      if (nu.zon > .05) {
        x.globalAlpha = nu.zon; const z = x.createRadialGradient(mx, my, R * .5, mx, my, R * 5)
        z.addColorStop(0, 'rgba(255,248,214,.95)'); z.addColorStop(.14, 'rgba(255,240,180,.5)'); z.addColorStop(1, 'rgba(255,236,170,0)')
        x.fillStyle = z; x.fillRect(mx - R * 5, my - R * 5, R * 10, R * 10); x.fillStyle = '#fff6cf'; x.beginPath(); x.arc(mx, my, R, 0, 7); x.fill()
      }
      if (nu.sterren > .2) {
        x.globalAlpha = Math.min(1, nu.sterren * 1.1); const z = x.createRadialGradient(mx, my, R * .8, mx, my, R * 3)
        z.addColorStop(0, 'rgba(225,230,255,.4)'); z.addColorStop(1, 'rgba(225,230,255,0)')
        x.fillStyle = z; x.fillRect(mx - R * 3, my - R * 3, R * 6, R * 6); x.fillStyle = '#f6f4e6'; x.beginPath(); x.arc(mx, my, R * .85, 0, 7); x.fill()
        x.fillStyle = 'rgba(190,190,205,.55)'; for (const [dx, dy, r] of [[-.3, -.2, .17], [.25, .1, .22], [-.1, .4, .12]]) { x.beginPath(); x.arc(mx + dx * R, my + dy * R, r * R, 0, 7); x.fill() }
      }
      const naam = nu.wolk.map((q: number) => Math.round(q / 6)).join()
      if (naam !== kleur) { kleur = naam; wolken = VORM.map(w => maakWolk(w, nu.wolk)) }
      const n = Math.ceil(nu.wolken)
      for (let i = 0; i < n; i++) {   // achteraan klein en traag, vooraan groot en sneller
        const diep = i / 20, maat = (.45 + diep * .85) * (.85 + .4 * gok(i + 50)), w = KB * maat, wh = KH * maat, mee = .06 + diep * .16
        const ruimteB = b + w, ruimteH = h + wh
        x.globalAlpha = (.6 + diep * .35) * Math.min(1, nu.wolken - i)
        x.drawImage(wolken[i % 6], rond(gok(i + 10) * ruimteB + drijf * (3 + diep * 9) + o.x * mee, ruimteB) - w, rond((i * .382 + .1 * gok(i)) * ruimteH + o.y * mee, ruimteH) - wh, w, wh)
      }
      x.globalAlpha = 1
    }
    const stap = () => {
      const t = performance.now(), dt = Math.min(1, (t - vorig) / 1000); vorig = t
      if (document.hidden) return
      const doel = luchtNu(g.current.visualHour, weer.current), eerst = !nu
      const klaar = nu && Math.max(...['boven', 'midden', 'onder', 'wolk'].flatMap(k => nu[k].map((q: number, i: number) => Math.abs(q - (doel as any)[k][i]))), Math.abs(nu.wolken - doel.wolken)) < .5
      nu = eerst ? doel : naarToe(nu, doel, 1 - Math.exp(-dt * 1.4))
      if (!rustig()) { drijf += dt * nu.wind; teken() } else if (!klaar || c.width !== Math.round(doos.clientWidth * Math.min(1.5, window.devicePixelRatio || 1))) teken()
    }
    const kijk = () => teken()
    window.addEventListener('stekky-zicht', kijk); stap(); const klok = setInterval(stap, TEL)
    if (test) (window as any).__lucht = { stand: () => ({ ...nu, beelden, drijf }) }
    return () => { window.removeEventListener('stekky-zicht', kijk); clearInterval(klok) }
  }, [doos])
  return doos ? createPortal(<canvas ref={doek} className="stad-lucht" aria-hidden="true" />, doos) : null
}
