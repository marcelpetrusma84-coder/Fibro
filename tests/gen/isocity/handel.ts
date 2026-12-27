// handel.ts - spullen in de rekenregels van IsoCity (27 dec 2026): een stadion kost ook bouwstenen. Het scherm is handel.tsx.
import { schoonHandel, heeftGenoeg, betaal, KOST } from '../../../stadshandel.js'
export const genoegSpullen = (s: any, tool: string) => !(KOST as any)[tool] || heeftGenoeg(schoonHandel(s.handel), tool)
export const betaalSpullen = (s: any, tool: string) => (KOST as any)[tool] ? { ...s, handel: betaal(schoonHandel(s.handel), tool) } : s
