// menu.tsx (27 dec 2026, Marcel) - het menu van Citera op de telefoon, in plaats van MobileToolbar van IsoCity.
//
// Onderin vijf knoppen met een naam: Kijken, Bouwen, Weg, Slopen en Mijn stad. Bouwen is een lage strook met tabbladen en
// kaartjes (de tekening uit het spel, de naam en de prijs); hij blijft open terwijl je bouwt, zodat je je stad ziet.
// Mijn stad heeft de cijfers, de kaartlagen en de grootte van de stad. Nieuw gebouw erbij? Zet het in TABS.
// 30 dec 2026 (Marcel): op de computer hetzelfde menu (pc), in plaats van de zijbalk van IsoCity. Daar staat de strook met
// kaartjes meteen open, staan Zoeken, Begroting, Cijfers, Adviseurs en Instellingen rechts in de balk, en zijn er
// sneltoetsen: 1 tot 7 = de tabbladen, Q kijken, E bouwen, R weg, X slopen (W, A, S en D schuiven al over de kaart).
import React, { useEffect, useRef, useState } from 'react'
import { useGame } from '@/context/GameContext'
import { TOOL_INFO, type Tool } from '@/types/game'
import { openCommandMenu } from '@/components/ui/CommandMenu'
import { selectSpriteSource, calculateSpriteCoords } from '@/components/game/buildingSprite'
import { getCachedImage, onImageLoaded } from '@/components/game/imageLoader'
import { isNL, vertaal } from 'gt-next'
import { tijdNu, tijdNaam, magNu } from './tijd'
import { genoegSpullen } from './handel'
import { useUitleg, UitlegKaart } from './uitleg.tsx'
import { KOST, GOED } from '../../../stadshandel.js'

const L = (nl: string, en: string) => isNL ? nl : en
const TABS: { id: string; teken: string; naam: string; bouw: Tool[]; beheer?: boolean }[] = [
  { id: 'basis', teken: '🏠', naam: L('Basis', 'Basics'), bouw: ['zone_residential', 'zone_commercial', 'zone_industrial', 'power_plant', 'water_tower', 'tree'] },
  { id: 'diensten', teken: '🚒', naam: L('Diensten', 'Services'), bouw: ['fire_station', 'police_station', 'school', 'hospital', 'university'] },
  { id: 'vervoer', teken: '🚆', naam: L('Vervoer', 'Transport'), bouw: ['rail', 'rail_station', 'subway', 'subway_station', 'pier_large', 'marina_docks_small', 'airport'] },
  { id: 'parken', teken: '🌳', naam: L('Parken', 'Parks'), bouw: ['park', 'park_gate', 'playground_small', 'community_garden', 'campground', 'cabin_house', 'playground_large', 'pond_park', 'mountain_trailhead', 'park_large', 'mini_golf_course', 'greenhouse_garden', 'go_kart_track', 'amphitheater', 'mountain_lodge', 'roller_coaster_small'] },
  { id: 'sport', teken: '⚽', naam: L('Sport', 'Sports'), bouw: ['tennis', 'basketball_courts', 'skate_park', 'bleachers_field', 'soccer_field_small', 'swimming_pool', 'baseball_field_small', 'football_field', 'baseball_stadium'] },
  { id: 'bijzonder', teken: '⭐', naam: L('Bijzonder', 'Special'), bouw: ['animal_pens_farm', 'community_center', 'office_building_small', 'museum', 'stadium', 'city_hall', 'amusement_park', 'space_program'] },
  { id: 'grond', teken: '⛰️', naam: L('Grond', 'Land'), bouw: ['zone_dezone', 'zone_land', 'zone_water'], beheer: true },
]
const LAGEN = [['none', '🏙️', L('Gewoon', 'Normal')], ['power', '⚡', L('Stroom', 'Power')], ['water', '💧', 'Water'], ['fire', '🔥', L('Brandweer', 'Fire')], ['police', '👮', L('Politie', 'Police')],
  ['health', '🩺', L('Zorg', 'Health')], ['education', '🎓', L('Onderwijs', 'Education')], ['subway', '🚇', 'Metro']] as const
const SCHERMEN = [['budget', '💰', L('Begroting', 'Budget')], ['statistics', '📈', L('Cijfers', 'Statistics')], ['advisors', '💬', L('Adviseurs', 'Advisors')], ['settings', '⚙️', L('Instellingen', 'Settings')]] as const
// lange woorden mogen op een nette plek afbreken (Energie-centrale)
const naamVan = (t: Tool) => (tijdNaam(t, !isNL) || vertaal(TOOL_INFO[t].name as string)).replace(/([a-z]{4})(centrale|kazerne|boerderij|station|stadion|programma|theater|gebouw|speeltuin|park|veld|tuin|baan|poort|huis)/g, '$1\u00ad$2')
const spullen = (t: Tool) => Object.entries((KOST as any)[t] || {}).map(([g, n]) => n + (GOED as any)[g].teken).join(' ')
const geld = (n: number) => '$' + Math.ceil(n).toLocaleString(isNL ? 'nl-NL' : 'en-US')

// ---- de plaatjes op de kaartjes, uit de bladen van het spel ----
const B = 112, H = 88
const LETTER: Partial<Record<Tool, [string, string, string]>> = { zone_residential: ['house_small', L('W', 'R'), '#16a34a'], zone_commercial: ['shop_small', L('K', 'C'), '#2563eb'], zone_industrial: ['factory_small', L('F', 'I'), '#d97706'] }
const GROND: Partial<Record<Tool, number>> = { road: 5, rail: 7, subway: 2, zone_dezone: 0, zone_land: 0, zone_water: 4 }   // het vakje in stijl_grond (zie stijl.ts)
const doek = (b: number, h: number) => { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; return [c, x] as const }
const klaar = new Map<string, HTMLCanvasElement>()

function grond(tool: Tool, i: number): HTMLCanvasElement | null {
  const img = getCachedImage('assets/stijl_grond.png'); if (!img) return null
  const [c, x] = doek(B, H), ruit = () => { x.beginPath(); x.moveTo(56, 14); x.lineTo(108, 44); x.lineTo(56, 74); x.lineTo(4, 44); x.closePath() }
  x.save(); x.translate(0, 5); ruit(); x.fillStyle = '#5b3f2a'; x.fill(); x.restore()
  x.save(); ruit(); x.clip(); x.transform(52 / 100, 30 / 100, -52 / 100, 30 / 100, 56, 14); x.drawImage(img, i * 300, 0, 300, 300, 0, 0, 100, 100)
  if (tool === 'road') { x.strokeStyle = '#facc15'; x.lineWidth = 5; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(0, 50); x.lineTo(100, 50); x.stroke() }
  if (tool === 'rail') {
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 7; for (let p = 8; p < 100; p += 17) { x.beginPath(); x.moveTo(p, 26); x.lineTo(p, 74); x.stroke() }
    x.strokeStyle = '#e5e7eb'; x.lineWidth = 5; for (const p of [36, 64]) { x.beginPath(); x.moveTo(0, p); x.lineTo(100, p); x.stroke() }
  }
  x.restore()
  const teken = tool === 'subway' ? ['M', '#2563eb'] : tool === 'zone_dezone' ? ['✕', '#dc2626'] : null
  if (teken) { x.fillStyle = teken[1]; x.beginPath(); x.arc(56, 42, 19, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '800 24px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teken[0], 56, 43) }
  return c
}
function gebouw(soort: string): HTMLCanvasElement | null {
  const bron = selectSpriteSource(soort as any, { type: soort, level: 1, constructionProgress: 100, abandoned: false } as any, 0, 0)
  const img = getCachedImage(bron.source, true) || getCachedImage(bron.source); if (!img) return null
  const v = calculateSpriteCoords(soort as any, bron, img.naturalWidth || img.width, img.naturalHeight || img.height); if (!v) return null
  const b = 150, h = Math.round(b * v.sh / v.sw), [k, x] = doek(b, h); x.drawImage(img, v.sx, v.sy, v.sw, v.sh, 0, 0, b, h)
  // van de buren op het blad steekt soms een puntje in beeld: houd alleen het grootste stuk over
  const d = x.getImageData(0, 0, b, h), a = d.data, bij = new Int32Array(b * h); let beste = 0, meest = 0, nr = 0
  for (let s = 0; s < b * h; s++) if (!bij[s] && a[s * 4 + 3] > 40) {
    const rij = [s]; bij[s] = ++nr; let n = 0
    while (rij.length) { const p = rij.pop()!, px = p % b; n++; for (const q of [px ? p - 1 : -1, px < b - 1 ? p + 1 : -1, p - b, p + b]) if (q >= 0 && q < b * h && !bij[q] && a[q * 4 + 3] > 40) { bij[q] = nr; rij.push(q) } }
    if (n > meest) { meest = n; beste = nr }
  }
  let x0 = b, y0 = h, x1 = 0, y1 = 0
  for (let p = 0; p < b * h; p++) if (bij[p] === beste) { const px = p % b, py = (p / b) | 0; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py) } else a[p * 4 + 3] = 0
  if (!meest) return null
  x.putImageData(d, 0, 0)
  const [c, y] = doek(B, H), s = Math.min(B / (x1 - x0 + 1), H / (y1 - y0 + 1)), nb = (x1 - x0 + 1) * s, nh = (y1 - y0 + 1) * s
  y.drawImage(k, x0, y0, x1 - x0 + 1, y1 - y0 + 1, (B - nb) / 2, H - nh, nb, nh); return c
}
function Plaatje({ tool }: { tool: Tool }) {
  const ref = useRef<HTMLCanvasElement>(null), letter = LETTER[tool], tijd = tijdNu()
  useEffect(() => {
    const teken = () => {
      let c = klaar.get(tijd + tool)
      if (!c) { c = (GROND[tool] != null ? grond(tool, GROND[tool]!) : gebouw(letter ? letter[0] : tool)) || undefined; if (c && (tijd === 'n' || getCachedImage('assets/tijd_' + tijd + '.png'))) klaar.set(tijd + tool, c) }
      if (!c || !ref.current) return false
      const x = ref.current.getContext('2d')!; x.clearRect(0, 0, B, H); x.drawImage(c, 0, 0); ref.current.dataset.klaar = '1'; return true
    }
    if (teken()) return
    const stop = onImageLoaded(() => setTimeout(() => { if (teken()) stop() }, 60)); return stop
  }, [tool, letter, tijd])
  return <span className="sm-plaat"><canvas ref={ref} width={B} height={H} aria-hidden="true" />{letter && <i style={{ background: letter[2] }}>{letter[1]}</i>}</span>
}

const T = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const TEKEN = {
  select: 'M5 4l14 8-6.5 1.8L9.5 20z', bouw: 'M14.5 6.5l3-3 3 3-3 3M16 8L5 19l-2 2M10 4l6 6-3 3-6-6z', road: 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',
  bulldoze: 'M4 7h16M6 7v12a2 2 0 002 2h8a2 2 0 002-2V7M9 7V4h6v3M10 11v6M14 11v6', stad: 'M3 21h18M5 21V9l6-4v16M11 21V11h8v10M8 11v.01M8 14v.01M8 17v.01M15 14v.01M15 17v.01',
}
type Laag = typeof LAGEN[number][0]
type Scherm = typeof SCHERMEN[number][0]

export function MobileToolbar({ onOpenPanel, overlayMode = 'none', setOverlayMode, pc = false }: { pc?: boolean; onOpenPanel: (p: Scherm) => void; overlayMode?: Laag; setOverlayMode?: (m: Laag) => void }) {
  const { state, setTool, expandCity, shrinkCity } = useGame() as any
  const gekozen = state.selectedTool as Tool, kas = state.stats.money as number
  const [open, setOpen] = useState<'bouw' | 'stad' | null>(pc ? 'bouw' : null), [tab, setTab] = useState('basis'), [tekort, setTekort] = useState(''), [zeker, setZeker] = useState(false)
  const rij = useRef<HTMLDivElement>(null), gids = useUitleg(state), wijs = gids.gereed
  useEffect(() => { if (!tekort) return; const t = setTimeout(() => setTekort(''), 2600); return () => clearTimeout(t) }, [tekort])
  useEffect(() => { if (open !== 'stad') setZeker(false) }, [open])
  useEffect(() => { if (rij.current) rij.current.scrollLeft = 0 }, [tab])

  const kies = (t: Tool) => {
    const i = TOOL_INFO[t]
    if (gekozen !== t && !genoegSpullen(state, t)) { setTekort((tijdNaam(t, !isNL) || vertaal(i.name as string)) + ': ' + L('daar heb je ook ', 'you also need ') + spullen(t) + L(' voor nodig (zie Handel)', ' (see Trade)')); return }
    if (gekozen !== t && i.cost > kas) { setTekort(vertaal(i.name as string) + ': ' + L('je hebt nog ' + geld(i.cost - kas) + ' nodig', 'you need ' + geld(i.cost - kas) + ' more')); return }
    setTekort(''); setTool(gekozen === t ? 'select' : t)
  }
  // de computer: de strook neemt ruimte in (hij ligt niet over de stad), dus de kaart moet dan zijn nieuwe maat weten
  const strook = !pc && !!state.activePanel && state.activePanel !== 'none' ? false : open === 'bouw'
  useEffect(() => { if (pc) window.dispatchEvent(new Event('resize')) }, [pc, strook])
  const toets = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => { toets.current = e => {
    const d = e.target as HTMLElement
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA)$/.test(d.tagName) || d.isContentEditable || document.querySelector('[role=dialog]')) return
    const k = e.key.toLowerCase(), groepen = TABS.filter(g => g.bouw.some(magNu))
    if (k >= '1' && k <= '9' && groepen[+k - 1]) { setTab(groepen[+k - 1].id); setOpen('bouw') }
    else if (k === 'q') setTool('select')
    else if (k === 'e') setOpen(open === 'bouw' ? null : 'bouw')
    else if (k === 'r') kies('road')
    else if (k === 'x') kies('bulldoze')
  } })
  useEffect(() => {
    if (!pc) return
    const f = (e: KeyboardEvent) => toets.current(e)
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  }, [pc])
  const letter = (l: string) => pc ? { 'data-toets': l, title: L('Toets ', 'Key ') + l } : {}
  const knop = (id: keyof typeof TEKEN, naam: string, aan: boolean, doe: () => void, meer: object = {}) =>
    <button type="button" className={'sm-knop' + (aan ? ' aan' : '') + bij('menu-' + id)} aria-pressed={aan} data-menu={id} onClick={doe} {...meer}><T d={TEKEN[id]} /><span>{naam}</span></button>
  const sluit = () => setOpen(pc ? 'bouw' : null)
  const info = TOOL_INFO[gekozen], bezig = gekozen !== 'select', laag = LAGEN.find(l => l[0] === overlayMode), dezeTab = TABS.find(t => t.id === tab)!
  const scherm = !!state.activePanel && state.activePanel !== 'none'   // Cijfers, Begroting … open: dan geen strook eroverheen
  // de uitleg (uitleg.tsx) laat zien waar je moet tikken: de kaart, of eerst het tabblad of de knop Bouwen
  const tabVan = wijs && TABS.find(t => t.bouw.includes(wijs as Tool)), licht = !wijs || gekozen === wijs ? '' : !tabVan ? 'menu-' + wijs : open !== 'bouw' ? 'menu-bouw' : tab !== tabVan.id ? 'tab-' + tabVan.id : 'gereed-' + wijs
  const bij = (id: string) => licht === id ? ' wijs' : ''
  const buiten = open !== 'stad' && bezig && gekozen !== 'road' && gekozen !== 'bulldoze'

  return <>
    {open === 'stad' && <div className="sm-achter" onClick={() => sluit()}>
      <div className="sm-stad" role="dialog" aria-label={L('Mijn stad', 'My city')} onClick={e => e.stopPropagation()}>
        <div className="sm-kop"><b>{state.cityName}</b><button type="button" className="sm-dicht" aria-label={L('Sluiten', 'Close')} onClick={() => sluit()}>✕</button></div>
        {!pc && <><div className="sm-vier" data-beheer>{SCHERMEN.map(([id, t, n]) => <button type="button" key={id} data-scherm={id} onClick={() => { onOpenPanel(id); sluit() }}><i>{t}</i>{n}</button>)}</div>
        <button type="button" className="sm-handel" data-beheer data-handel onClick={() => { sluit(); window.dispatchEvent(new Event('stekky-handel')) }}>📦 {L('Handel: spullen en voertuigen', 'Trade: goods and vehicles')}</button></>}
        {setOverlayMode && <><h3>{L('Wat wil je op de kaart zien?', 'What do you want to see on the map?')}</h3>
          <div className="sm-vier">{LAGEN.map(([id, t, n]) => <button type="button" key={id} data-laag={id} className={overlayMode === id ? 'aan' : ''} aria-pressed={overlayMode === id} onClick={() => { setOverlayMode(id); sluit() }}><i>{t}</i>{n}</button>)}</div></>}
        <div data-beheer><h3>{L('Grootte van je stad', 'Size of your city')}</h3>
          <div className="sm-twee"><button type="button" onClick={() => { expandCity(); sluit() }}>➕ {L('Groter', 'Bigger')}</button>
            <button type="button" className={zeker ? 'pas-op' : ''} onClick={() => { if (!zeker) { setZeker(true); return } shrinkCity(); sluit() }}>{zeker ? L('Zeker? De rand verdwijnt', 'Sure? The edge is removed') : '➖ ' + L('Kleiner', 'Smaller')}</button></div></div>
      </div></div>}

    <div className={pc ? 'sm-onder sm-pc' : 'fixed bottom-0 left-0 right-0 z-50 safe-area-bottom sm-onder'}>
      {pc && open !== 'stad' && <UitlegKaart g={gids} pc />}
      {!scherm && open !== 'stad' && ((!pc && gids.bezig) || tekort || bezig || (laag && laag[0] !== 'none')) && <div className="sm-regels">
        {!pc && <UitlegKaart g={gids} pc={false} bouwt={bezig && gekozen === wijs} />}
        {!bezig && laag && laag[0] !== 'none' && <div className="sm-regel"><span>{laag[1]} {L('Je ziet', 'Showing')}: <b>{laag[2]}</b></span><button type="button" data-uit="laag" onClick={() => setOverlayMode?.('none')}>{L('Uit', 'Off')}</button></div>}
        {tekort ? <div className="sm-regel tekort" role="status"><span>{tekort}</span></div>
          : bezig && (pc || gekozen !== wijs) && <div className="sm-regel"><span><b>{tijdNaam(gekozen, !isNL) || vertaal(info.name as string)}</b>{info.cost > 0 && <em>{geld(info.cost)}</em>}<small>{vertaal(info.description as string)}</small></span><button type="button" data-uit="bouw" onClick={() => setTool('select')}>{L('Klaar', 'Done')}</button></div>}
      </div>}
      {strook && <div className="sm-bouw">
        <div className="sm-tabs" role="tablist">{TABS.filter(t => t.bouw.some(magNu)).map((t, nr) => <button type="button" key={t.id} role="tab" aria-selected={tab === t.id} data-tab={t.id} className={bij('tab-' + t.id).trim() || undefined} {...(t.beheer ? { 'data-beheer': '' } : {})} {...letter(String(nr + 1))} onClick={() => setTab(t.id)}><i>{t.teken}</i>{t.naam}</button>)}</div>
        <div className="sm-rij" ref={rij} onWheel={e => { if (rij.current && !e.deltaX) rij.current.scrollLeft += e.deltaY }}>{dezeTab.bouw.filter(magNu).map(t => {
          const i = TOOL_INFO[t], duur = i.cost > kas || !genoegSpullen(state, t)
          return <button type="button" key={t} data-gereed={t} className={'sm-kaart' + (gekozen === t ? ' aan' : '') + (duur ? ' duur' : '') + bij('gereed-' + t)} aria-pressed={gekozen === t} title={pc ? vertaal(i.description as string) : undefined} onClick={() => kies(t)}>
            <Plaatje tool={t} /><span className="sm-naam"><span>{naamVan(t)}</span></span><span className="sm-prijs">{i.cost ? geld(i.cost) : L('gratis', 'free')}</span>{spullen(t) && <span className="sm-spullen">{spullen(t)}</span>}</button>
        })}</div>
      </div>}
      <div className="sm-balk">
        {knop('select', L('Kijken', 'Look'), !bezig && (pc ? open !== 'stad' : !open), () => { setTool('select'); if (!pc) setOpen(null) }, letter('Q'))}
        {knop('bouw', L('Bouwen', 'Build'), pc ? open === 'bouw' && bezig && buiten : open === 'bouw' || buiten, () => setOpen(open === 'bouw' ? null : 'bouw'), { 'aria-expanded': open === 'bouw', ...letter('E') })}
        {knop('road', L('Weg', 'Road'), gekozen === 'road', () => { if (open === 'stad') sluit(); kies('road') }, { 'data-gereed': 'road', ...letter('R') })}
        {knop('bulldoze', L('Slopen', 'Demolish'), gekozen === 'bulldoze', () => { if (open === 'stad') sluit(); kies('bulldoze') }, { 'data-beheer': '', ...letter('X') })}
        {knop('stad', L('Mijn stad', 'My city'), open === 'stad', () => open === 'stad' ? sluit() : setOpen('stad'), { 'aria-expanded': open === 'stad' })}
        {pc && <div className="sm-rechts">
          <button type="button" data-zoek onClick={openCommandMenu}><i>🔍</i>{L('Zoeken', 'Search')}</button>
          {SCHERMEN.map(([id, t, n]) => <button type="button" key={id} data-scherm={id} data-beheer onClick={() => { setOpen(o => o === 'stad' ? 'bouw' : o); onOpenPanel(id) }}><i>{t}</i>{n}</button>)}
        </div>}
      </div>
    </div>
  </>
}
export default MobileToolbar
