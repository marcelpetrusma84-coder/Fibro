// eiland.ts (28 dec 2026) - de rand van het eiland onder Stekstad: aarde en rots onder de twee voorste randen van de kaart.
// De kaart roept dit aan vóór hij de grond tekent, in de maten van de wereld (een vakje is 64 bij 38,4).
import { isWinter } from './stijl'

const gok = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s) }
let bewaard: { maat: number; vlak: [Path2D, Path2D, Path2D][] } | null = null

function maak(maat: number) {
  const r = maat * 32, d = maat * 19.2, vlak: [Path2D, Path2D, Path2D][] = []
  for (const kant of [-1, 1]) {   // van de punt opzij naar de punt vooraan
    const rots = new Path2D(), aarde = new Path2D(), rand = new Path2D(), n = maat * 2
    const op = (i: number, diep: number): [number, number] => [32 + kant * r * (1 - i / n), d + d * i / n + diep]
    for (const [pad, diepte] of [
      [rots, (i: number) => (i === 0 ? 0 : 46 + 150 * Math.sin(Math.PI / 2 * i / n) + 34 * Math.sin(i * .37) + 26 * gok(i + (i === n ? 0 : kant * 500)))],
      [aarde, (i: number) => (i === 0 ? 0 : 30 + 7 * Math.sin(i * .6) + 9 * gok(i + (i === n ? 0 : kant * 900)))],
      [rand, (i: number) => (i === 0 ? 0 : 6 + 6 * gok(i + (i === n ? 0 : kant * 1300)))]] as [Path2D, (i: number) => number][]) {
      pad.moveTo(...op(0, -1)); pad.lineTo(...op(n, -1)); for (let i = n; i >= 0; i--) pad.lineTo(...op(i, diepte(i))); pad.closePath()
    }
    vlak.push([rots, aarde, rand])
  }
  return { maat, vlak }
}

export function eiland(ctx: CanvasRenderingContext2D, maat: number) {
  if (bewaard?.maat !== maat) bewaard = maak(maat)
  const wit = isWinter(), kleuren = [['#6b5f63', '#7d5636', wit ? '#e6eef8' : '#4f8f3c'], ['#554a50', '#66442b', wit ? '#cfdbea' : '#3f7831']]
  bewaard.vlak.forEach((v, i) => v.forEach((pad, j) => { ctx.fillStyle = kleuren[i][j]; ctx.fill(pad) }))
}
