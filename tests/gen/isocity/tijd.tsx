// tijd.tsx - de tijdperken in het venster van Stekstad (27 dec 2026, Marcel): houdt de stand bij (state.tijd), en laat een
// knopje zien met hoe ver je bent. Kies je een oud gebouw, dan staat er een knop om er een monument van te maken.
// Naar Stekky: { stad: 'tijd-tik', tijd, inwoners, mag, mon } (het knopje), { stad: 'tijd', nu } (nieuw tijdperk).
// Van Stekky: { stekky: 'tijd-verder' }.
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { TIJDEN, schoonTijd, magVerder, gaVerder, tikVan, tijdOp, monumentOp, zetMonument, ruimOp, wisselt, tekening, MONUMENTEN } from '../../../stadstijd.js'
import { zetTijd, laadTijd } from './tijd'
import { GAST } from './opslag'
import { isNL } from 'gt-next'

const L = (nl: string, en: string) => isNL ? nl : en
const verfOpnieuw = () => window.dispatchEvent(new Event('stekky-verf'))

export function Tijd({ game, naar }: { game: any; naar: (b: object) => void }) {
  const s = game.state, g = useRef(game); g.current = game
  const tijd = schoonTijd(s.tijd), tik = tikVan(s)
  zetTijd(tijd, tik)   // al tijdens het tekenen: de kaart komt hierna aan de beurt
  const [doos, zetDoos] = useState<Element | null>(null), [kies, zetKies] = useState<{ x: number; y: number } | null>(null)
  const zet = (f: (t: any, st: any) => any) => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: (p: any) => { const t = f(schoonTijd(p.tijd), p); return t ? { ...p, tijd: t } : p } }))

  useEffect(() => { laadTijd(tijd.nu); if (tijd.van) laadTijd(tijd.van); for (const m of tijd.mon) laadTijd(m.t) }, [tijd.nu, tijd.van, tijd.mon.length])
  useEffect(() => { verfOpnieuw(); naar({ stad: 'tijd', nu: tijd.nu }) }, [tijd.nu, naar])
  const bezig = wisselt(tijd, tik); useEffect(() => { if (bezig) verfOpnieuw() }, [bezig, Math.floor(tik / 2)])
  useEffect(() => { if (!GAST && tijd.mon.length) zet((t, p) => { const n = ruimOp(t, (x: number, y: number) => p.grid[y]?.[x]?.building.type); return n === t ? null : n }) }, [s.day])
  useEffect(() => {
    const luister = (e: MessageEvent) => {
      if (e.source !== parent || e.origin !== location.origin || !e.data || GAST) return
      if (e.data.stekky === 'tijd-verder') zet((t, p) => magVerder(t, p.stats.population) ? gaVerder(t, tikVan(p)) : null)
    }
    const kiest = (e: Event) => zetKies((e as CustomEvent).detail)
    window.addEventListener('message', luister); window.addEventListener('stekky-kies', kiest)
    const klok = setInterval(() => { const d = document.querySelector('.touch-none.overflow-hidden'); zetDoos(o => o === d ? o : d) }, 400)
    return () => { window.removeEventListener('message', luister); window.removeEventListener('stekky-kies', kiest); clearInterval(klok) }
  }, [])
  if ((window as any).__stadTest) (window as any).__tijd = { nu: () => schoonTijd(g.current.state.tijd), zet, tijdOp: (x: number, y: number) => { const p = g.current.state; return tijdOp(schoonTijd(p.tijd), x, y, p.grid[y][x].building.type, tikVan(p)) } }

  if (!doos) return null
  const T = (TIJDEN as any)[tijd.nu], inw = s.stats.population, mag = magVerder(tijd, inw)
  const geb = kies && s.selectedTool === 'select' ? s.grid[kies.y]?.[kies.x]?.building : null
  const oud = geb && !GAST ? tijdOp(tijd, kies!.x, kies!.y, geb.type, tik) : 'n', is = !!kies && !!monumentOp(tijd, kies.x, kies.y)
  const aantal = tijd.mon.filter((m: any) => m.t === oud).length, kan = is || (oud !== 'n' && !!tekening(oud, geb.type) && geb.constructionProgress >= 100 && !geb.abandoned)
  const stop = { onTouchStart: (e: any) => e.stopPropagation(), onMouseDown: (e: any) => e.stopPropagation() }
  return createPortal(<>
    {tijd.nu !== 'n' && !GAST && <button type="button" className={'stad-tijdknop' + (mag ? ' klaar' : '')} aria-label={L('Het tijdperk van je stad', 'The age of your city')} {...stop}
      onClick={() => naar({ stad: 'tijd-tik', tijd: tijd.nu, inwoners: inw, mag, mon: tijd.mon.length })}>
      {T.teken}<b>{mag ? '➜ ' + (TIJDEN as any)[T.volgende].teken : Math.min(99, Math.floor(inw / T.vanaf * 100)) + '%'}</b></button>}
    {kan && <button type="button" className={'stad-monument' + (is ? ' aan' : '')} disabled={!is && aantal >= MONUMENTEN} {...stop}
      onClick={() => zet((t, p) => zetMonument(t, kies!.x, kies!.y, p.grid[kies!.y][kies!.x].building.type, tikVan(p)))}>
      🏛️ {is ? L('Monument ✓ (tik om te stoppen)', 'Monument ✓ (tap to stop)') : aantal >= MONUMENTEN ? L('Je hebt al 5 monumenten uit deze tijd', 'You already have 5 monuments from this age') : L('Bewaar als monument', 'Keep as a monument') + ` (${aantal}/${MONUMENTEN})`}</button>}
  </>, doos)
}
