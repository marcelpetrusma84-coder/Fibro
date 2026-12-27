// weer.ts - het weer van nu voor de rekenregels van Stekstad (27 dec 2026). weer.tsx zet het, simulation.ts leest het.
import { invloed } from '../../../stadsweer.js'
let nu = invloed('bewolkt'), wat = 'bewolkt', doel: { x: number; y: number } | null = null
export const zetInvloed = (soort: string | null) => { wat = soort || 'bewolkt'; nu = invloed(wat); if (!nu.bliksem) doel = null }
export const weerSoort = () => wat
export const weerNu = () => nu
export const weerBlij = (parken: number) => nu.blij + Math.min(nu.park, parken * 0.5)
/** De bliksem slaat hier straks in (weer.tsx kiest de plek, in echte minuten). */
export const zetInslag = (p: { x: number; y: number }) => { doel = p }
export const slaIn = (x: number, y: number) => { if (!doel || doel.x !== x || doel.y !== y) return false; doel = null; return true }
