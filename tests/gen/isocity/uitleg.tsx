// uitleg.tsx (30 dec 2026, Marcel: "een korte tutorial om nieuwe spelers op weg te helpen, maar je kan deze ook wegklikken en
// weer terughalen") - het kaartje met de uitleg in stappen. De regels staan in stadsuitleg.js. Het kaartje staat bij het menu
// (menu.tsx) en laat de goede knop oplichten. Een stap gaat vanzelf verder als het gelukt is.
//   van Stekky:  { stekky: 'uitleg', doe: 'verder' | 'opnieuw' | 'dicht' }    (het ☰-menu)
//   naar Stekky: { stad: 'uitleg', staat, open, stap, van }
import React, { useEffect, useRef, useState } from 'react'
import { STAPPEN, begin, schoon, voortgang, isGelukt, gereedschap, zakMee, volgende, staat } from '../../../stadsuitleg.js'
import { TOOL_INFO, type Tool } from '@/types/game'
import { tijdNaam } from './tijd'
import { GAST } from './opslag'
import { isNL, vertaal } from 'gt-next'

const L = (nl: string, en: string) => isNL ? nl : en
const KAST = 'stekky-uitleg'
const lees = () => { try { return schoon(JSON.parse(localStorage.getItem(KAST) || 'null')) } catch { return null } }
const naam = (t: string) => (tijdNaam(t as Tool, !isNL) || vertaal(TOOL_INFO[t as Tool].name as string))
function tekst(id: string, pc: boolean): [string, string] {
  return ({
    kijk: [L('Kijk eens rond', 'Look around'), pc ? L('Schuif over de kaart met W, A, S en D of de pijltjes. Zoom met het muiswiel.', 'Move across the map with W, A, S and D or the arrow keys. Zoom with the mouse wheel.') : L('Schuif met je vinger over de kaart. Zoom met twee vingers.', 'Move the map with your finger. Zoom with two fingers.')],
    weg: [L('Leg een weg aan', 'Build a road'), pc ? L('Klik op Weg en sleep met de muis over het gras.', 'Click Road and drag the mouse over the grass.') : L('Tik op Weg en sleep met je vinger over het gras.', 'Tap Road and drag your finger over the grass.')],
    wonen: [L('Hier komen je inwoners', 'Homes for your residents'), L(`Kies Bouwen en dan ${naam('zone_residential')}. Teken een vak langs de weg.`, `Choose Build and then ${naam('zone_residential')}. Draw an area along the road.`)],
    stroom: [L('Je stad heeft stroom nodig', 'Your city needs power'), L(`Zet er een ${naam('power_plant')} bij. Die staat bij Basis.`, `Add a ${naam('power_plant')}. You find it under Basics.`)],
    water: [L('En water', 'And water'), L(`Zet er een ${naam('water_tower')} bij, vlak bij je huizen.`, `Add a ${naam('water_tower')}, close to your homes.`)],
    werk: [L('Werk en winkels', 'Jobs and shops'), L(`Teken langs de weg ook ${naam('zone_commercial')} en ${naam('zone_industrial')}.`, `Also draw ${naam('zone_commercial')} and ${naam('zone_industrial')} along the road.`)],
    groei: [L('Nu komen er mensen', 'People are coming'), L('Wacht tot je 10 inwoners hebt. Met ▶▶ bovenin gaat de tijd sneller. Komt er niemand? Kijk of alles aan een weg ligt.', 'Wait until you have 10 residents. Use ▶▶ at the top to speed up time. Nobody coming? Check that everything is next to a road.')],
    klaar: [L('🎉 Je stad leeft!', '🎉 Your city is alive!'), L('Zet er nu parken, politie en brandweer bij, dan blijven je inwoners blij. Met 📦 handel je met andere steden. Deze uitleg vind je terug in het ☰-menu.', 'Now add parks, police and a fire station to keep your residents happy. With 📦 you trade with other cities. You can find this guide again in the ☰ menu.')],
  } as Record<string, [string, string]>)[id]
}

export function useUitleg(state: any) {
  const [u, zetU] = useState<any>(() => GAST ? null : lees()), nu = useRef(state), gekeken = useRef(0), [, teken] = useState(0)
  nu.current = state
  const zet = (n: any) => { zetU(n); try { localStorage.setItem(KAST, JSON.stringify(n)) } catch { /* vol */ } }
  const doe = useRef({ u, zet }); doe.current = { u, zet }
  useEffect(() => {
    if (GAST) return
    const luister = (e: MessageEvent) => {
      if (e.source !== parent || e.origin !== location.origin || !e.data || e.data.stekky !== 'uitleg') return
      const { u, zet } = doe.current; gekeken.current = 0
      if (e.data.doe === 'dicht') { if (u) zet({ ...u, open: false }) } else if (e.data.doe === 'verder' && u && !u.klaar) zet({ ...zakMee(u, nu.current), open: true }); else zet(begin(nu.current))
    }
    // een nieuwe stad: de eerste keer komt de uitleg vanzelf; stond hij nog open, dan begint hij opnieuw
    const nieuw = () => setTimeout(() => { const { u, zet } = doe.current; gekeken.current = 0; if (!u || u.open) zet(begin(nu.current)); else if (!u.klaar) zet({ ...begin(nu.current), open: false }) }, 60)
    let vorig = ''
    const zicht = (e: Event) => { const z = (e as CustomEvent).detail, k = Math.round(z.offset.x / 40) + ' ' + Math.round(z.offset.y / 40) + ' ' + z.zoom.toFixed(2); if (vorig && k !== vorig && performance.now() - start > 1200) { gekeken.current++; teken(n => n + 1) } vorig = k }
    let start = performance.now(); const opnieuw = () => { start = performance.now(); nieuw() }
    window.addEventListener('message', luister); window.addEventListener('stekky-nieuw', opnieuw); window.addEventListener('stekky-zicht', zicht)
    return () => { window.removeEventListener('message', luister); window.removeEventListener('stekky-nieuw', opnieuw); window.removeEventListener('stekky-zicht', zicht) }
  }, [])
  const bezig = !!u && u.open && !GAST, stap = u ? STAPPEN[u.stap] : null
  const gelukt = bezig && isGelukt(u, state, gekeken.current)
  useEffect(() => { if (!gelukt) return; const t = setTimeout(() => { gekeken.current = 0; doe.current.zet(volgende(doe.current.u, nu.current)) }, 900); return () => clearTimeout(t) }, [gelukt])
  useEffect(() => { if (parent !== window && !GAST) parent.postMessage({ stad: 'uitleg', staat: staat(u), open: !!u && u.open, stap: u ? u.stap + 1 : 0, van: STAPPEN.length }, location.origin) }, [u])
  return { bezig, u, stap, gelukt, gereed: bezig && !gelukt ? gereedschap(u, state) : null, voort: bezig ? voortgang(u, state, gekeken.current) : null,
    dicht: () => zet({ ...u, open: false }), verder: () => { gekeken.current = 0; zet(volgende(u, state)) } }
}

export function UitlegKaart({ g, pc, bouwt = false }: { g: ReturnType<typeof useUitleg>; pc: boolean; bouwt?: boolean }) {
  if (!g.bezig) return null
  const [kop, zin] = tekst(g.stap!.id, pc), laatste = g.stap!.id === 'klaar', { nu, nodig } = g.voort!
  return <div className={'su' + (g.gelukt ? ' goed' : '') + (bouwt ? ' bezig' : '')} role="status" data-stap={g.stap!.id}>
    <div className="su-kop"><small>🎓 {L('Stap', 'Step')} {g.u.stap + 1} {L('van', 'of')} {STAPPEN.length}</small><b>{g.gelukt ? '✅ ' + L('Goed zo!', 'Well done!') : kop}</b>
      <button type="button" className="su-dicht" aria-label={L('Uitleg wegklikken', 'Close the guide')} onClick={g.dicht}>✕</button></div>
    <p>{zin}</p>
    <div className="su-voet"><span className="su-streep" aria-hidden="true">{nodig > 1 && <i style={{ width: Math.round(nu / nodig * 100) + '%' }} />}</span>{nodig > 1 && <em>{nu}/{nodig}</em>}
      <button type="button" data-uitleg-verder onClick={g.verder}>{laatste ? L('Klaar', 'Done') : L('Overslaan', 'Skip')}</button></div>
  </div>
}
