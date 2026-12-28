// weer.tsx - het weer in het venster van Stekstad (27 dec 2026, Marcel): kiest het weer van nu, tekent het over de stad
// (geomonweer.js), legt sneeuw op het gras (stijl.ts) en laat linksboven een knopje met het weer zien.
//   gewone snelheid  het echte weer, van isocity-ui.js: { stekky: 'weer', aan, echt: { soort, t } | null }
//   doorspoelen      het weer van het spel (spelWeer); ook als er geen echt weer is
//   op bezoek        het weer van je vriend: { stekky: 'weer', vast: { soort, t, echt } }
// Naar Stekky: { stad: 'weer', soort, t, echt } als het verandert, 'weer-tik' (het knopje), 'donder' (gerommel).
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { spelWeer, schoonWeer, BEELD } from '../../../stadsweer.js'
import { zetWeer, WEER_CSS } from '../../../geomonweer.js'
import { zetInvloed, zetInslag, weerNu } from './weer'
import { zetSneeuw } from './stijl'
import { GAST } from './opslag'
import { isNL } from 'gt-next'
import { Lucht } from './lucht.tsx'
import { Klank } from './klank.tsx'

type W = { soort: string; t: number | null; echt: boolean }
const INSLAG_MS = 8 * 60e3   // hooguit één inslag per 8 echte minuten, ook als je doorspoelt
const TINT: Record<string, string> = { regen: 'rgba(20,35,70,.24)', onweer: 'rgba(15,15,50,.36)', storm: 'rgba(40,45,70,.24)', bewolkt: 'rgba(40,50,80,.1)', mist: 'rgba(220,226,235,.24)', sneeuw: 'rgba(225,235,255,.1)', hitte: 'rgba(255,150,40,.1)' }

export function Weer({ game, naar }: { game: any; naar: (b: object) => void }) {
  const s = game.state, g = useRef(game); g.current = game
  const [van, zetVan] = useState<{ aan: boolean; echt: W | null; vast: W | null; kies?: boolean }>({ aan: true, echt: null, vast: null })
  const [doos, zetDoos] = useState<Element | null>(null), laag = useRef<HTMLDivElement>(null)
  const snel = useRef(false); if (s.speed > 0) snel.current = s.speed > 1
  useEffect(() => {
    const luister = (e: MessageEvent) => {
      if (e.source !== parent || e.origin !== location.origin || !e.data || e.data.stekky !== 'weer') return
      const b = e.data
      if (GAST) zetVan({ aan: !!b.vast, echt: null, vast: schoonWeer(b.vast) })
      else zetVan({ aan: b.aan !== false, echt: schoonWeer(b.echt && { ...b.echt, echt: true }), vast: null, kies: !!b.kies })
    }
    window.addEventListener('message', luister)
    const klok = setInterval(() => { const d = document.querySelector('.touch-none.overflow-hidden'); zetDoos(o => o === d ? o : d) }, 400)
    return () => { window.removeEventListener('message', luister); clearInterval(klok) }
  }, [])

  const spel = spelWeer(s.year, s.month, s.day)
  const w: W | null = !van.aan ? null : GAST ? van.vast : !snel.current && van.echt ? van.echt : { ...spel, echt: false }
  const soort = w ? w.soort : null, t = w ? w.t : null, echt = !!w && w.echt
  if ((window as any).__stadTest) (window as any).__weer = { nu: () => w, invloed: weerNu, zetInslag }

  useEffect(() => {
    zetInvloed(GAST ? null : soort)
    if (zetSneeuw(soort === 'sneeuw')) window.dispatchEvent(new Event('stekky-verf'))
    naar({ stad: 'weer', soort, t, echt })
  }, [soort, t, echt, naar])
  useEffect(() => {
    if (!laag.current) return
    const beeld = soort === 'storm' ? 'regen' : soort === 'hitte' || !soort ? 'zon' : soort
    zetWeer(laag.current, { gebied: 'stad', weer: beeld, nacht: 0, geluid: false, opDonder: () => naar({ stad: 'donder' }) })
  }, [soort, doos, naar])

  // onweer: heel soms slaat de bliksem in. Alleen in een stad met 100 inwoners, en liefst waar de brandweer in de buurt is.
  useEffect(() => {
    if (soort !== 'onweer' || GAST) return
    const klok = setInterval(() => {
      const st = g.current.latestStateRef.current
      if (!st.speed || !st.disastersEnabled || st.stats.population < 100 || Date.now() - laatste < INSLAG_MS) return
      const plek: { x: number; y: number }[] = [], veilig: typeof plek = []
      st.grid.forEach((r: any[], y: number) => r.forEach((v, x) => {
        if (/^(grass|water|road|tree|empty|bridge|rail)$/.test(v.building.type) || v.building.onFire || v.building.constructionProgress < 100) return
        plek.push({ x, y }); if ((st.services?.fire?.[y]?.[x] || 0) > 30) veilig.push({ x, y })
      }))
      const l = veilig.length ? veilig : plek
      if (!l.length) return
      laatste = Date.now(); zetInslag(l[Math.floor(Math.random() * l.length)]); naar({ stad: 'inslag' })
    }, 5000)
    return () => clearInterval(klok)
  }, [soort, naar])

  if (!doos) return null
  return <><Lucht game={game} soort={soort} doos={doos} /><Klank game={game} soort={soort} doos={doos} naar={naar} />{createPortal(<>
    <style>{WEER_CSS}</style>
    <div ref={laag} className="stad-weer" data-soort={soort || ''} style={{ background: (soort && TINT[soort]) || 'none' }} />
    {w && <button type="button" className="stad-weerknop" aria-label={isNL ? 'Het weer in deze stad' : 'The weather in this city'} onClick={() => naar({ stad: 'weer-tik' })}
      onTouchStart={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()}>{BEELD[w.soort]}{w.t != null && <b>{w.t}°</b>}{van.kies && <i>📍</i>}</button>}
  </>, doos)}</>
}
let laatste = Date.now() - INSLAG_MS + 60e3   // de eerste minuut nooit
