// bezoek.tsx - bij elkaar op bezoek en samen bouwen in Stekstad (26 dec 2026, Marcel). Draait in het venster van het spel;
// isocity-ui.js stuurt de berichten door naar de telefoon van je vriend (spelnet.js, rechtstreeks). De stad van de
// eigenaar is altijd de baas:
//   eigenaar  stuurt één keer de hele stad ('vol') en daarna elke 2 seconden alleen de vakjes die veranderd zijn
//   gast      rekent zelf niets uit en bewaart niets (?bezoek=1, zie GAST in opslag.ts): hij kijkt naar een kopie.
//             Bouwt hij iets, dan gaat dat als verzoek naar de eigenaar; die kijkt het na en bouwt het echt.
// Een gast kan nooit slopen, de grond veranderen of bij het geld en de instellingen, ook niet met een aangepaste app: dat
// kijkt de telefoon van de eigenaar na (magZet).
// Briefjes: een smiley op een plek in de stad (hoogstens 20), bewaard bij de stad van de eigenaar.
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { TOOL_INFO } from '@/types/game'
import { TILE_WIDTH, TILE_HEIGHT } from '@/components/game/types'
import { calculateServiceCoverage } from '@/lib/simulation'
import { GAST } from './opslag'

export const BRIEFJES = ['❤️', '👍', '😂', '😮', '🌳', '🚒', '🏠', '🎉']
const NIET = /^(select|bulldoze|zone_dezone|zone_water|zone_land|expand_city|shrink_city)$/
const heel = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max
export const magZet = (z: any, maat: number) => Array.isArray(z) && heel(z[0], maat) && heel(z[1], maat) && typeof z[2] === 'string' && !NIET.test(z[2]) && Object.prototype.hasOwnProperty.call(TOOL_INFO, z[2])
type Briefje = { x: number; y: number; e: string; van: string }
const LOS = ['stats', 'year', 'month', 'day', 'hour', 'tick', 'cityName', 'taxRate', 'effectiveTaxRate', 'budget', 'adjacentCities', 'waterBodies', 'tijd']

// waaraan je ziet of een vakje echt anders is: niet aan de leeftijd van een gebouw, en vervuiling telt per 10 (anders gaat
// elke 2 seconden bijna de hele stad opnieuw over de lijn)
const kenmerk = (t: any) => JSON.stringify({ ...t, pollution: Math.round((t.pollution || 0) / 10), building: { ...t.building, age: 0 } })

export function Bezoek({ game, naar }: { game: any; naar: (b: object) => void }) {
  const g = useRef(game); g.current = game
  const [briefjes, zetBriefjes] = useState<Briefje[]>([])
  const lijst = useRef(briefjes); lijst.current = briefjes
  const [kies, zetKies] = useState<string | null>(null), [open, zetOpen] = useState(-1)
  const [zicht, zetZicht] = useState<{ offset: { x: number; y: number }; zoom: number } | null>(null)
  const deel = useRef<{ klok: any; nr: number; maat: number; oud: any[]; tekst: string[]; dwing: Set<number> } | null>(null)
  const nr = useRef(-1)

  useEffect(() => {
    const st = () => g.current.latestStateRef.current
    const bewaar = (l: Briefje[]) => {
      zetBriefjes(l); lijst.current = l
      if (!GAST) { localStorage.setItem('stekky-briefjes', JSON.stringify(l)); if (deel.current) naar({ stad: 'briefjes', l }) }
    }
    if (!GAST) try { zetBriefjes(JSON.parse(localStorage.getItem('stekky-briefjes') || '[]')) } catch { /* niets bewaard */ }

    // ——— eigenaar: de stad versturen ———
    const vol = () => {
      const d = deel.current; if (!d) return
      const s = st()
      d.nr = 0; d.maat = s.gridSize; d.oud = s.grid.flat(); d.tekst = d.oud.map(kenmerk); d.dwing.clear()
      naar({ stad: 'pak', vol: 1, nr: 0, data: compressToEncodedURIComponent(JSON.stringify({ ...s, handel: null, services: null, notifications: [], advisorMessages: [], history: [], activePanel: 'none', selectedTool: 'select' })) })
      naar({ stad: 'briefjes', l: lijst.current })
    }
    const verschil = () => {
      const d = deel.current; if (!d || !d.oud.length) return
      const s = st()
      if (s.gridSize !== d.maat) return vol()
      const v: [number, any][] = []
      for (let y = 0, i = 0; y < d.maat; y++) for (let x = 0; x < d.maat; x++, i++) {
        const t = s.grid[y][x], moet = d.dwing.has(i)
        if (t === d.oud[i] && !moet) continue
        d.oud[i] = t
        const w = kenmerk(t)
        if (w !== d.tekst[i] || moet) { d.tekst[i] = w; v.push([i, t]) }
      }
      d.dwing.clear()
      naar({ stad: 'pak', nr: ++d.nr, data: compressToEncodedURIComponent(JSON.stringify({ v, l: Object.fromEntries(LOS.map(k => [k, s[k]])) })) })
    }
    const bouwVoorGast = (l: any) => {
      if (!deel.current || !Array.isArray(l)) return
      const maat = st().gridSize
      for (const z of l.slice(0, 400)) {
        if (!magZet(z, maat)) continue
        g.current.placeAtTile(z[0], z[1], true, z[2])
        for (let y = z[1] - 1; y < z[1] + 5; y++) for (let x = z[0] - 1; x < z[0] + 5; x++) if (x >= 0 && y >= 0 && x < maat && y < maat) deel.current.dwing.add(y * maat + x)
      }
    }
    const brugVoorGast = (p: any, soort: any) => {
      if (!deel.current || !Array.isArray(p) || (soort !== 'road' && soort !== 'rail')) return
      const maat = st().gridSize, goed = p.slice(0, 400).filter((t: any) => t && heel(t.x, maat) && heel(t.y, maat)).map((t: any) => ({ x: t.x, y: t.y }))
      g.current.finishTrackDrag(goed, soort, true)
      for (const t of goed) deel.current.dwing.add(t.y * maat + t.x)
    }

    // ——— gast: de stad ontvangen ———
    const ontvang = (b: any) => {
      let p: any = null
      try { p = JSON.parse(decompressFromEncodedURIComponent(String(b.data)) || 'null') } catch { /* kapot */ }
      if (!p) return naar({ stad: 'opnieuw' })
      if (b.vol) {
        if (!Array.isArray(p.grid) || !heel(p.gridSize, 400) || p.grid.length !== p.gridSize) return naar({ stad: 'opnieuw' })
        p.services = calculateServiceCoverage(p.grid, p.gridSize); p.speed = 1; p.disastersEnabled = false
        if (g.current.loadState(JSON.stringify(p))) { nr.current = 0; naar({ stad: 'binnen', naam: p.cityName }) }
        return
      }
      if (nr.current < 0) return
      if (b.nr !== nr.current + 1) { nr.current = -1; return naar({ stad: 'opnieuw' }) }   // er mist iets: vraag de hele stad opnieuw
      nr.current = b.nr
      window.dispatchEvent(new CustomEvent('stekky-stand', { detail: (prev: any) => {
        const grid = prev.grid.slice(), maat = prev.gridSize, nieuw = new Set<number>()
        for (const [i, t] of p.v || []) {
          if (!heel(i, maat * maat) || !t || !t.building) continue
          const y = Math.floor(i / maat); if (!nieuw.has(y)) { grid[y] = grid[y].slice(); nieuw.add(y) }
          grid[y][i % maat] = t
        }
        const los: any = {}; for (const k of LOS) if (p.l && k in p.l) los[k] = p.l[k]
        return { ...prev, ...los, grid, services: nieuw.size ? calculateServiceCoverage(grid, maat) : prev.services }
      } }))
    }

    const luister = (e: MessageEvent) => {
      if (e.source !== parent || e.origin !== location.origin || !e.data) return
      const b = e.data
      if (b.stekky === 'deel' && !GAST) {
        if (deel.current) { clearInterval(deel.current.klok); deel.current = null }
        if (b.aan) deel.current = { klok: setInterval(verschil, b.traag ? 8000 : 2000), nr: 0, maat: 0, oud: [], tekst: [], dwing: new Set() }
      } else if (b.stekky === 'vol') vol()
      else if (b.stekky === 'zet' && !GAST) bouwVoorGast(b.l)
      else if (b.stekky === 'brug' && !GAST) brugVoorGast(b.p, b.s)
      else if (b.stekky === 'pak' && GAST) ontvang(b)
      else if (b.stekky === 'mag' && GAST) { (window as any).__stadMag = !!b.aan; document.body.classList.toggle('gast-kijkt', !b.aan); if (!b.aan) g.current.setTool('select') }
      else if (b.stekky === 'cadeau' && !GAST) g.current.addMoney(2500)
      else if (b.stekky === 'kies') zetKies(BRIEFJES.includes(b.e) ? b.e : null)
      else if (b.stekky === 'briefjes' && GAST && Array.isArray(b.l)) zetBriefjes(b.l.slice(0, 20).filter((n: any) => n && BRIEFJES.includes(n.e)))
      else if (b.stekky === 'plak' && !GAST) {
        const maat = st().gridSize
        if (heel(b.x, maat) && heel(b.y, maat) && BRIEFJES.includes(b.e)) bewaar([...lijst.current.filter(n => n.x !== b.x || n.y !== b.y), { x: b.x, y: b.y, e: b.e, van: String(b.van || '').slice(0, 30) }].slice(-20))
      } else if (b.stekky === 'nieuw') bewaar([])
      else if (b.stekky === 'briefje-weg') bewaar(lijst.current.filter((_, i) => i !== b.i))
    }
    window.addEventListener('message', luister)
    const kijk = (e: Event) => zetZicht((e as CustomEvent).detail)
    window.addEventListener('stekky-zicht', kijk)

    // ——— gast: wat je bouwt, gaat als verzoek naar de eigenaar ———
    let bak: [number, number, string][] = [], klok: any = 0
    const leeg = () => { klok = 0; if (bak.length) naar({ stad: 'zet', l: bak }); bak = [] }
    if (GAST) {
      document.body.classList.add('gast', 'gast-kijkt')
      g.current.setPlaceCallback(({ x, y, tool }: any) => { bak.push([x, y, tool]); if (bak.length >= 100) { clearTimeout(klok); leeg() } else if (!klok) klok = setTimeout(leeg, 100) })
      g.current.setBridgeCallback(({ pathTiles, trackType }: any) => { clearTimeout(klok); leeg(); naar({ stad: 'brug', p: pathTiles, s: trackType }) })
    }
    if ((window as any).__stadTest) (window as any).__bezoek = { briefjes: () => lijst.current, magZet, stuurZet: (l: any) => naar({ stad: 'zet', l }) }
    return () => { window.removeEventListener('message', luister); window.removeEventListener('stekky-zicht', kijk); if (deel.current) clearInterval(deel.current.klok) }
  }, [naar])

  const doos = zicht ? document.querySelector('.touch-none.overflow-hidden') : null
  if (!doos || !zicht || (!briefjes.length && !kies)) return null
  const plek = (x: number, y: number) => ({ left: ((x - y) * TILE_WIDTH / 2 + TILE_WIDTH / 2) * zicht.zoom + zicht.offset.x, top: ((x + y) * TILE_HEIGHT / 2 + TILE_HEIGHT / 2) * zicht.zoom + zicht.offset.y })
  return createPortal(<>
    {briefjes.map((n, i) => <button key={n.x + ',' + n.y} type="button" className="stad-briefje" style={plek(n.x, n.y)} onClick={e => { e.stopPropagation(); zetOpen(open === i ? -1 : i) }}>
      <span>{n.e}</span>{open === i && <b>{n.van}{!GAST && <i onClick={e => { e.stopPropagation(); zetOpen(-1); naar({ stad: 'briefje-weg', i }) }}>✕</i>}</b>}
    </button>)}
    {kies && <div className="stad-plak" onClick={e => {
      const r = doos.getBoundingClientRect(), a = (e.clientX - r.left - zicht.offset.x) / zicht.zoom - TILE_WIDTH / 2, b = (e.clientY - r.top - zicht.offset.y) / zicht.zoom - TILE_HEIGHT / 2
      const x = Math.round((a / (TILE_WIDTH / 2) + b / (TILE_HEIGHT / 2)) / 2), y = Math.round((b / (TILE_HEIGHT / 2) - a / (TILE_WIDTH / 2)) / 2), maat = g.current.state.gridSize
      if (heel(x, maat) && heel(y, maat)) { naar({ stad: 'plak', x, y, e: kies }); zetKies(null) }
    }} />}
  </>, doos)
}
