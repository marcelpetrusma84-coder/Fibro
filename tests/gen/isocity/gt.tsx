// gt.tsx - de vertaling voor IsoCity in Stekky, in plaats van het pakket gt-next van de maker (26 dec 2026).
// De Engelse tekst is de sleutel; nl.json heeft de Nederlandse. De taal komt van de ouderpagina (?taal=nl of en).
import React from 'react'
import nl from './nl.json'
import { tijdNaam } from './tijd'
const taal = new URLSearchParams(location.search).get('taal') === 'en' ? 'en' : 'nl'
const NL = nl as Record<string, string>
export const isNL = taal === 'nl'
// een getal in de zin ("12 buildings lack power...") staat in nl.json als #
export function vertaal(s: string): string {
  if (s && s[0] === '@') { const n = tijdNaam(s.slice(1), !isNL); if (n) return '@' + n }   // in de middeleeuwen heet een energiecentrale een molen
  if (!isNL || !s) return s
  if (NL[s] != null) return NL[s]
  const getallen: string[] = []
  const sleutel = s.replace(/\d+/g, g => { getallen.push(g); return '#' })
  if (NL[sleutel] == null) return s
  let i = 0
  return NL[sleutel].replace(/#/g, () => getallen[i++] ?? '')
}
const vul = (s: string, v?: Record<string, unknown>) => v ? s.replace(/\{(\w+)\}/g, (m, k) => k in v ? String(v[k]) : m) : s
export const msg = (s: string) => s
type Fn = (s: any, v?: Record<string, unknown>) => any
const t: Fn = (s, v) => typeof s === 'string' ? vul(vertaal(s), v) : s
export const useGT = (): Fn => t
export const useMessages = (): Fn => t
// <T>…</T>: vertaal elk stukje tekst erin
function loop(k: React.ReactNode): React.ReactNode {
  if (typeof k === 'string') {
    const kaal = k.replace(/\s+/g, ' ').trim()
    if (!kaal) return k
    return (/^\s/.test(k) ? ' ' : '') + vertaal(kaal) + (/\s$/.test(k) ? ' ' : '')
  }
  if (Array.isArray(k)) return React.Children.map(k, loop)
  if (React.isValidElement(k)) {
    const e = k as React.ReactElement<{ children?: React.ReactNode }>
    if (e.type === Var || e.props.children == null) return e
    return React.cloneElement(e, {}, loop(e.props.children))
  }
  return k
}
export function T({ children }: { children?: React.ReactNode }) { return <>{loop(children)}</> }
export function Var({ children }: { children?: React.ReactNode }) { return <>{typeof children === 'string' ? vertaal(children) : children}</> }
export const Num = Var
export const LocaleSelector = () => null
