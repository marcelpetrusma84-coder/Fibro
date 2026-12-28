// klank.tsx (28 dec 2026, Marcel) - vertelt Stekky wat er in Stekstad in beeld is, zodat je dat hoort, en het knopje 🎵.
// Het geluid zelf speelt de pagina eromheen (stadsklank.js), want daar zit de geluidskaart die na een tik open mag.
//   naar Stekky: { stad: 'klank', m } (elke anderhalve seconde; m: zie mengKlank) en { stad: 'klank-tik' } (het knopje)
//   van Stekky:  { stekky: 'klank', aan }
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { schoonTijd } from '../../../stadstijd.js'
import { zichtNu } from './lucht.tsx'
import { isNL } from 'gt-next'

const SOORT: [RegExp, string][] = [
  [/^grass$/, 'groen'], [/^tree$/, 'boom'], [/^water$/, 'water'], [/^(road|bridge)$/, 'weg'], [/^(rail|rail_station)$/, 'spoor'],
  [/^(house_|mansion|apartment_|cabin_house)/, 'woon'], [/^(shop_|mall|office_)/, 'winkel'], [/^(factory_|warehouse|power_plant)/, 'fabriek'],
  [/^(animal_pens_farm|community_garden|greenhouse_garden)/, 'boer'], [/^(city_hall|museum|university|school|hospital)/, 'dienst'],
  [/^(park|pond_park|campground|mountain_|playground_|tennis|marina_|pier_)/, 'park'],
]
const kast = new Map<string, string>()
const soortVan = (t: string) => { let s = kast.get(t); if (s === undefined) { s = (SOORT.find(([re]) => re.test(t)) || [0, ''])[1] as string; kast.set(t, s) } return s }

export function Klank({ game, soort, doos, naar }: { game: any; soort: string | null; doos: Element | null; naar: (b: object) => void }) {
  const g = useRef(game), weer = useRef(soort), [aan, zetAan] = useState(true); g.current = game; weer.current = soort
  useEffect(() => {
    const luister = (e: MessageEvent) => { if (e.source === parent && e.origin === location.origin && e.data && e.data.stekky === 'klank') zetAan(!!e.data.aan) }
    window.addEventListener('message', luister); return () => window.removeEventListener('message', luister)
  }, [])
  useEffect(() => {
    if (!doos) return
    const meet = () => {
      if (document.hidden) return
      const s = g.current.state, z = zichtNu(), b = doos.clientWidth, h = doos.clientHeight, tel: Record<string, number> = {}; let n = 0, vlieg = false
      if (!z || !b) return
      const X = 32 * z.zoom, Y = 19.2 * z.zoom
      for (let y = 0; y < s.gridSize; y++) for (let x = 0; x < s.gridSize; x++) {
        const v = s.grid[y][x].building; if (v.type === 'airport') vlieg = true
        const sx = (x - y) * X + z.offset.x, sy = (x + y) * Y + z.offset.y
        if (sx < -X || sy < -Y || sx > b || sy > h) continue
        n++; if (v.abandoned) continue
        const k = soortVan(v.type); if (!k) continue
        tel[k] = (tel[k] || 0) + 1
        if (v.constructionProgress < 100 && !/^(groen|boom|water|weg)$/.test(k)) tel.bouw = (tel.bouw || 0) + 1
      }
      naar({ stad: 'klank', m: { tijd: schoonTijd(s.tijd).nu, uur: g.current.visualHour, weer: weer.current, zoom: z.zoom, inw: s.stats.population, stil: s.speed === 0, naam: s.cityName, n: Math.max(n, 30), tel, vlieg } })
    }
    meet(); const klok = setInterval(meet, 1500); return () => clearInterval(klok)
  }, [doos, naar])
  if (!doos) return null
  return createPortal(<button type="button" className={'stad-klankknop' + (schoonTijd(game.state.tijd).nu === 'n' ? ' hoog' : '')} aria-label={isNL ? 'Muziek en geluid' : 'Music and sound'}
    onTouchStart={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()} onClick={() => naar({ stad: 'klank-tik' })}>{aan ? '🎵' : '🔇'}</button>, doos)
}
