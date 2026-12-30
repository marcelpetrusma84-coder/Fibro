// main.tsx - het begin van IsoCity in Stekky (26 dec 2026, Marcel). In plaats van de website van de maker (Next.js) start
// dit alleen het spel, en praat het met isocity-ui.js (de pagina eromheen) via berichten:
//   van Stekky: { stekky: 'start' | 'pauze' | 'verder' | 'nieuw' (naam, tijd) | 'bewaar' }
//   (samen: 'deel', 'vol', 'zet', 'brug', 'pak', 'mag', 'cadeau', 'kies', 'plak', 'briefjes'; zie bezoek.tsx)
//   naar Stekky: { stad: 'klaar' (heeft, naam, bevolking) | 'stand' (naam, bevolking, geld, jaar, tevreden) | 'bouw' (soort) }
//   (het weer: zie weer.tsx; muziek en geluid: zie klank.tsx; de tijdperken: zie tijd.tsx; handelen: zie handel.tsx; de uitleg: zie uitleg.tsx)
import React, { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { GameProvider, useGame } from '@/context/GameContext'
import Game from '@/components/Game'
import { laadOpslag, begonnen, GAST } from './opslag'
import { Bezoek } from './bezoek'
import { Weer } from './weer.tsx'
import { Tijd } from './tijd.tsx'
import { Handel } from './handel.tsx'

const naar = (b: object) => { try { parent.postMessage(b, location.origin) } catch { /* los geopend */ } }
window.addEventListener('stekky-bouw', e => naar({ stad: 'bouw', soort: (e as CustomEvent).detail }))

const TEST = new URLSearchParams(location.search).has('test')
;(window as any).__stadTest = TEST

function Brug() {
  const spel = useGame() as any
  const { state, setSpeed, newGame, isStateReady, hasExistingGame } = spel
  const nu = useRef(state); nu.current = state
  const oud = useRef<number | null>(null), gemeld = useRef(false)
  useEffect(() => {
    const pauze = () => { if (oud.current === null) { oud.current = nu.current.speed || 1; setSpeed(0) } window.dispatchEvent(new Event('stekky-bewaar')) }
    const verder = () => { if (oud.current !== null) { setSpeed(oud.current); oud.current = null } }
    const luister = (e: MessageEvent) => {
      if (e.source !== parent || e.origin !== location.origin || !e.data) return
      const b = e.data
      if (b.stekky === 'pauze') pauze()
      else if (b.stekky === 'verder' || b.stekky === 'start') verder()
      else if (b.stekky === 'nieuw') { begonnen.aan = true; oud.current = null; newGame(String(b.naam || 'Citera').slice(0, 24), undefined, b.tijd); window.dispatchEvent(new Event('stekky-nieuw')) }
      else if (b.stekky === 'balk') document.body.classList.toggle('samen', !!b.aan)   // samen staat er een eigen balk boven, met het ☰-menu
      else if (b.stekky === 'bewaar') window.dispatchEvent(new Event('stekky-bewaar'))
    }
    window.addEventListener('message', luister)
    const weg = () => { if (document.hidden) window.dispatchEvent(new Event('stekky-bewaar')) }
    document.addEventListener('visibilitychange', weg); window.addEventListener('pagehide', weg)
    return () => { window.removeEventListener('message', luister); document.removeEventListener('visibilitychange', weg); window.removeEventListener('pagehide', weg) }
  }, [setSpeed, newGame])
  useEffect(() => {
    if (!isStateReady || gemeld.current) return
    gemeld.current = true
    if (parent !== window && !GAST) { oud.current = nu.current.speed || 1; setSpeed(0) }   // stil tot Stekky zegt: start
    setTimeout(() => naar({ stad: 'klaar', heeft: HAD, naam: nu.current.cityName, bevolking: nu.current.stats.population }), 50)
  }, [isStateReady, hasExistingGame, setSpeed])
  const s = state.stats
  useEffect(() => { if (gemeld.current) naar({ stad: 'stand', naam: state.cityName, bevolking: s.population, geld: s.money, jaar: state.year, tevreden: Math.round(s.happiness) }) },
    [state.cityName, s.population, state.year])
  if (TEST) (window as any).__stad = { stand: () => nu.current, game: useGameRef }
  useGameRef.current = spel
  return <><Tijd game={spel} naar={naar} /><Bezoek game={spel} naar={naar} /><Weer game={spel} naar={naar} /><Handel game={spel} naar={naar} /></>
}
const useGameRef: { current: any } = { current: null }
let HAD = false

laadOpslag().then(() => {
  HAD = !!localStorage.getItem('isocity-game-state')
  begonnen.aan = HAD || parent === window
  createRoot(document.getElementById('stad')!).render(
    <GameProvider><Brug /><main className="stad-doos"><Game /></main></GameProvider>)
})
