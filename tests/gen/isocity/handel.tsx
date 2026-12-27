// handel.tsx - het handelsscherm van Stekstad (27 dec 2026, Marcel): je voorraad, voertuigen kopen en ze naar een buurstad
// sturen. De regels staan in stadshandel.js; de stand is state.handel. Een voertuig dat vertrekt of terugkomt, rijdt over het
// scherm. Naar Stekky: { stad: 'handel', tekst, feest } (een melding).
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as H from '../../../stadshandel.js'
import { schoonTijd, tikVan } from '../../../stadstijd.js'
import { hasRoadAtEdge } from '@/lib/simulation'
import { weerSoort } from './weer'
import { GAST } from './opslag'
import { isNL } from 'gt-next'

const L = (nl: string, en: string) => isNL ? nl : en
const EN: Record<string, string> = { Eten: 'Food', Bouwstenen: 'Bricks', Spullen: 'Goods', Techniek: 'Technology', Drager: 'Carrier', Ossenslee: 'Ox sled', Vlot: 'Raft', Kano: 'Canoe', Huifkar: 'Covered wagon', Zeilschip: 'Sailing ship', Stoomtrein: 'Steam train', Driemaster: 'Three-master', Stoomboot: 'Steamboat',
  Vrachtwagen: 'Truck', Goederentrein: 'Freight train', Containerschip: 'Container ship', Vrachtvliegtuig: 'Cargo plane' }
const N = (s: string) => isNL ? s : EN[s] || s
const GOED = H.GOED as any, V = H.VOERTUIG as any
const geld = (n: number) => '$' + Math.round(n).toLocaleString(isNL ? 'nl-NL' : 'en-US')
const KANT: Record<string, string> = { north: L('rechtsboven', 'top right'), west: L('linksboven', 'top left'), east: L('rechtsonder', 'bottom right'), south: L('linksonder', 'bottom left') }
const OVER: Record<string, string> = { weg: L('over de weg', 'by road'), spoor: L('over het spoor', 'by rail'), water: L('over het water', 'by water'), lucht: L('door de lucht', 'by air') }
const SPEC: Record<string, string> = { e: L('Boerderijen maken twee keer zoveel eten', 'Farms make twice as much food'), b: L('Fabrieken maken twee keer zoveel bouwstenen', 'Factories make twice as many bricks'),
  s: L('Winkels maken twee keer zoveel spullen', 'Shops make twice as many goods'), t: L('Kantoren en scholen maken twee keer zoveel techniek', 'Offices and schools make twice as much technology') }

/** De tekening van Marcel; achter = rijdt naar rechtsboven. */
function Wagen({ w, achter = false, maat = 64 }: { w: string; achter?: boolean; maat?: number }) {
  const v = V[w], stijl = v.blad
    ? { backgroundImage: `url(assets/stijl_${v.blad}.webp)`, backgroundSize: v.blad === 'oer' ? '200% 600%' : '200% 800%', backgroundPosition: `${achter ? 100 : 0}% ${v.rij / (v.blad === 'oer' ? 5 : 7) * 100}%` }
    : { backgroundImage: 'url(assets/sprites_red_water_new_planes.webp)', backgroundSize: '500% 600%', backgroundPosition: achter ? '25% 20%' : '100% 60%' }
  return <span className="sh-wagen" aria-hidden="true" style={{ ...stijl, width: maat, height: maat }} />
}

export function Handel({ game, naar }: { game: any; naar: (b: object) => void }) {
  const s = game.state, g = useRef(game); g.current = game
  const dag = Math.floor(tikVan(s) / 30), tijd = schoonTijd(s.tijd).nu, h = H.schoonHandel(s.handel, dag)
  const [open, zetOpen] = useState<'' | 'handel' | 'stuur'>(''), [wagen, zetWagen] = useState(''), [kant, zetKant] = useState(0), [nu, zetNu] = useState(Date.now())
  const [doos, zetDoos] = useState<Element | null>(null), [rijdt, zetRijdt] = useState<{ id: number; w: string; terug: boolean }[]>([])
  const zet = (f: (h: any, p: any) => any) => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: (p: any) => {
    const r = f(H.schoonHandel(p.handel, Math.floor(tikVan(p) / 30)), p); if (!r) return p
    return { ...p, handel: r.h, stats: r.geld ? { ...p.stats, money: p.stats.money + r.geld } : p.stats }
  } }))
  const meld = (tekst: string, feest = false) => naar({ stad: 'handel', tekst, feest })

  // elke speldag maakt je stad spullen; een nieuw tijdperk geeft nieuwe voertuigen
  useEffect(() => { if (!GAST) zet((h, p) => ({ h: H.maak(H.overgang(h, schoonTijd(p.tijd).nu), H.telGebouwen(p.grid), Math.floor(tikVan(p) / 30)) })) }, [dag, tijd])
  // elke seconde: wie is er terug? Niet achter het startscherm (dan staat de tijd stil), wel als je zelf op pauze staat en kijkt
  useEffect(() => {
    if (GAST) return
    const klok = setInterval(() => {
      const d = document.querySelector('.touch-none.overflow-hidden'); zetDoos(o => o === d ? o : d); zetNu(Date.now())
      const p = g.current.state, wie = H.kom(H.schoonHandel(p.handel), Date.now()).terug
      if (!wie.length || !p.speed) return
      const ids = wie.map((r: any) => r.id)
      zet((h) => { const l = h.rit.filter((r: any) => ids.includes(r.id)); if (!l.length) return null; const k = H.kom({ ...h, rit: l }, Date.now()); return { h: { ...k.h, rit: h.rit.filter((r: any) => !k.terug.includes(r)) }, geld: k.geld } })
      const eerste = wie[0], som = wie.reduce((a: number, r: any) => a + (r.krijg.geld || 0), 0), ruil = wie.filter((r: any) => r.krijg.g).map((r: any) => '+' + r.krijg.n + ' ' + GOED[r.krijg.g].teken)
      meld((wie.length > 1 ? L(wie.length + ' voertuigen terug: ', wie.length + ' vehicles back: ') : N(V[eerste.w].naam) + L(' terug: ', ' back: ')) + [som ? '+' + geld(som) : '', ...ruil.slice(0, 2)].filter(Boolean).join(' '), true)
      zetRijdt(l => [...l, { id: eerste.id, w: eerste.w, terug: true }].slice(-4))
    }, 1000)
    return () => clearInterval(klok)
  }, [])
  // een gebouw gekozen waar je te weinig spullen voor hebt
  useEffect(() => {
    const k = (H.KOST as any)[s.selectedTool]; if (!k || GAST || H.heeftGenoeg(h, s.selectedTool)) return
    meld(L('Ook nodig: ', 'Also needed: ') + Object.entries(k).map(([x, n]) => n + ' ' + GOED[x].teken).join(' '))
  }, [s.selectedTool])
  useEffect(() => { const f = () => zetOpen('handel'); window.addEventListener('stekky-handel', f); return () => window.removeEventListener('stekky-handel', f) }, [])
  if ((window as any).__stadTest) (window as any).__handel = { nu: () => H.schoonHandel(g.current.state.handel), zet, H, buren: () => H.buren(g.current.state.adjacentCities) }
  if (GAST) return null

  const tel = open ? H.telGebouwen(s.grid) : {}, om = { tel, wegTot: (k: any) => hasRoadAtEdge(s.grid, s.gridSize, k), weer: weerSoort() }
  const perDag = H.perDag(tel, h.spec) as any, max = H.plafond(tel), steden = H.buren(s.adjacentCities), vol = H.aantal(h) >= H.MAX_VOERTUIGEN
  const nog = (ms: number) => { const m = Math.max(0, ms); return m < 60e3 ? Math.ceil(m / 1000) + ' s' : Math.ceil(m / 60e3) + ' min' }
  const dicht = () => zetOpen('')
  const koop = (w: string) => { if (H.koop(h, w, tijd, s.stats.money)) { zet((h, p) => { const n = H.koop(h, w, schoonTijd(p.tijd).nu, p.stats.money); return n && { h: n, geld: -V[w].prijs } }); meld('') } }
  const kiesStad = (w: string) => { zetWagen(w); const i = steden.findIndex((b: any) => !H.magRijden(h, w, b, om)); zetKant(Math.max(0, i)); zetOpen('stuur') }
  const stuur = (x: string, soort: string) => {
    const b = steden[kant], t = Date.now(), r = H.stuurWeg(h, wagen, b, x, soort, om, t); if (!r) return
    zet(h => { const n = H.stuurWeg(h, wagen, b, x, soort, om, t); return n && { h: n } })
    dicht(); zetRijdt(l => [...l, { id: -t, w: wagen, terug: false }].slice(-4)); meld(L('Op weg naar ', 'On the way to ') + b.naam)
  }
  const waarom = (r: string, k: string) => ({ bezig: L('Dit voertuig is onderweg.', 'This vehicle is on the way.'), weg: L(`Leg eerst een weg tot de rand van de kaart, ${KANT[k]}.`, `First build a road to the edge of the map, ${KANT[k]}.`),
    station: L('Bouw eerst een station (bij Vervoer).', 'Build a station first (under Transport).'), haven: L('Bouw eerst een haven aan het water (bij Vervoer).', 'Build a harbour by the water first (under Transport).'),
    vliegveld: L('Bouw eerst een vliegveld (bij Vervoer).', 'Build an airport first (under Transport).'), mist: L('Er is mist. Vliegtuigen blijven aan de grond.', 'There is fog. Planes stay on the ground.') } as any)[r]
  const stop = { onTouchStart: (e: any) => e.stopPropagation(), onMouseDown: (e: any) => e.stopPropagation() }
  const kop = (t: string) => <div className="sm-kop"><b>{t}</b><button type="button" className="sm-dicht" aria-label={L('Sluiten', 'Close')} onClick={dicht}>✕</button></div>

  let inhoud: React.ReactNode = null
  if (open && !h.spec) inhoud = <>{kop('📦 ' + L('Handel', 'Trade'))}
    <p className="sh-tekst">{L('Je stad maakt vanzelf spullen. Waar is jouw stad extra goed in? Je kiest dit één keer.', 'Your city makes things by itself. What is your city extra good at? You choose this once.')}</p>
    {H.GOEDEREN.map((x: string) => <button type="button" key={x} className="sh-spec" data-spec={x} onClick={() => zet(h => h.spec ? null : { h: { ...h, spec: x } })}><i>{GOED[x].teken}</i><span><b>{N(GOED[x].naam)}</b>{SPEC[x]}</span></button>)}</>
  else if (open === 'handel') inhoud = <>{kop('📦 ' + L('Handel', 'Trade'))}
    <div className="sm-vier sh-goed">{H.GOEDEREN.map((x: string) => <div key={x} data-goed={x} className={h.v[x] >= max ? 'vol' : ''}><i>{GOED[x].teken}</i><b>{Math.floor(h.v[x])}</b><small>{N(GOED[x].naam)}{h.spec === x ? ' ⭐' : ''}</small><small>+{perDag[x].toFixed(1).replace('.', isNL ? ',' : '.')} {L('per dag', 'per day')}</small></div>)}</div>
    <p className="sh-klein">{L(`Er past ${max} van elk in je stad. Een pakhuis geeft 50 meer ruimte.`, `Your city can store ${max} of each. A warehouse adds room for 50.`)}</p>
    {h.rit.length > 0 && <><h3>{L('Onderweg', 'On the way')}</h3>{h.rit.map((r: any) => <div key={r.id} className="sh-rit"><Wagen w={r.w} maat={52} /><span><b>{r.stad}</b> {r.geef.n} {GOED[r.geef.g].teken} → {r.krijg.geld ? geld(r.krijg.geld) : r.krijg.n + ' ' + GOED[r.krijg.g].teken}
      <u><s style={{ width: Math.min(100, Math.max(3, (nu - r.start) / (r.klaar - r.start) * 100)) + '%' }} /></u></span><em>{nog(r.klaar - nu)}</em></div>)}</>}
    <h3>{L('Voertuigen', 'Vehicles')}</h3>
    {H.teKoop(tijd).map((w: string) => { const heb = h.wagens[w] || 0, los = H.vrij(h, w); return <div key={w} className="sh-voertuig" data-voertuig={w}><Wagen w={w} />
      <span><b>{N(V[w].naam)}{heb ? ' × ' + heb : ''}</b><small>{L(`Neemt ${V[w].mee} mee, ${V[w].min} minuten, ${OVER[V[w].over]}`, `Carries ${V[w].mee}, ${V[w].min} minutes, ${OVER[V[w].over]}`)}</small>
        <span className="sh-knoppen">{heb > 0 && <button type="button" className="aan" data-stuur={w} disabled={los < 1} onClick={() => kiesStad(w)}>{los < 1 ? L('Onderweg', 'On the way') : L('Stuur weg', 'Send')}</button>}
          <button type="button" data-koop={w} disabled={vol || s.stats.money < V[w].prijs} onClick={() => koop(w)}>{L('Koop', 'Buy')} {geld(V[w].prijs)}</button></span></span></div> })}
    {vol && <p className="sh-klein">{L('Je hebt 12 voertuigen, meer kan niet.', 'You have 12 vehicles, that is the maximum.')}</p>}</>
  else if (open === 'stuur') {
    const b = steden[kant], fout = H.magRijden(h, wagen, b, om), datum = H.datumVan(nu), beste = Math.max(...b.wil.map((x: string) => H.prijs(b, x, datum)))
    inhoud = <>{kop(N(V[wagen].naam) + L(' naar…', ' to…'))}
      <div className="sm-twee">{steden.map((x: any, i: number) => <button type="button" key={x.id} data-stad={i} className={i === kant ? 'aan' : ''} onClick={() => zetKant(i)}><b>{x.naam}</b><small>{L('heeft ', 'has ')}{GOED[x.heeft].teken}</small></button>)}</div>
      {fout ? <p className="sh-fout" role="status">{waarom(fout, b.kant)}</p> : <>
        <p className="sh-klein">{L(`Heen en terug: ${nog(H.duur(wagen, om.weer))}.`, `There and back: ${nog(H.duur(wagen, om.weer))}.`)} {H.duur(wagen, om.weer) > V[wagen].min * 60e3 ? L('Door het weer duurt het langer.', 'The weather makes it slower.') : ''}</p>
        {b.wil.map((x: string) => { const n = Math.min(V[wagen].mee, Math.floor(h.v[x])), p = H.prijs(b, x, datum); return <div key={x} className="sh-deal" data-deal={x}><span><b>{n} {GOED[x].teken}</b><small>{N(GOED[x].naam)}{p === beste ? L(' · vandaag gevraagd!', ' · wanted today!') : ''}</small></span>
          <button type="button" disabled={n < 1} onClick={() => stuur(x, 'geld')}>{L('Verkoop', 'Sell')}<b>{geld((n || 1) * p)}</b></button>
          <button type="button" disabled={n < 1} onClick={() => stuur(x, 'ruil')}>{L('Ruil voor', 'Swap for')}<b>{n || 1} {GOED[b.heeft].teken}</b></button></div> })}</>}
      <button type="button" className="sh-terug" onClick={() => zetOpen('handel')}>{L('Terug', 'Back')}</button></>
  }
  return <>{doos && createPortal(<>
    <button type="button" className={'stad-handelknop' + (tijd === 'n' ? ' hoog' : '')} aria-label={L('Handel', 'Trade')} {...stop} onClick={() => zetOpen('handel')}>📦{h.spec ? h.rit.length > 0 && <b>{h.rit.length} ⏳</b> : <b>❗</b>}</button>
    {rijdt.map(r => <span key={r.id} className={'stad-rit ' + (r.terug ? 'terug' : 'weg')} onAnimationEnd={() => zetRijdt(l => l.filter(x => x !== r))}><Wagen w={r.w} achter={r.terug} maat={130} /></span>)}
  </>, doos)}
    {open && createPortal(<div className="sm-achter" onClick={dicht}><div className="sm-stad sh" role="dialog" aria-label={L('Handel', 'Trade')} onClick={e => e.stopPropagation()}>{inhoud}</div></div>, document.body)}</>
}
