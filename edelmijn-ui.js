// edelmijn-ui.js - het scherm van Edelmijn ⛏️ (24 dec 2026, Marcel). De regels staan in edelmijn.js, de levels in
// edelmijn-levels.js en het tekenwerk in edelmijn-teken.js. Begonnen uit het arcade-sjabloon (sjabloon-arcade-ui.js) van Stekky
// Studio; de basis van de match-regels komt uit match3 van remarkablegames (MIT, zie de kop van edelmijn.js).
//
// Zit erin: de mijnkaart met 30 levels en sterren, per level een startkaart met de doelen, vegen of tikken om te
// wisselen (op de computer: pijltjes en Enter/spatie), animaties voor wisselen, wegspatten, vallen, boren, TNT,
// nucleair en de vleermuis (vliegt naar je doel), een eigen klap voor elk paar speciale stenen, een hint als je even niets doet, schudden als er geen zet meer is, ❓ spelregels, geluid en trillen, je
// voortgang op dit toestel, en je totaal (de beste punten van elk level samen) op het scorebord.
import * as M from './edelmijn.js?v=1'
import { LEVELS, STUKKEN } from './edelmijn-levels.js?v=1'
import * as Teken from './edelmijn-teken.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { maakEffecten } from './effecten.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Edelmijn': 'Gem Mine', 'De Bovenmijn': 'The Upper Mine', 'De Diepe Gang': 'The Deep Tunnel', 'De Kristalgrot': 'The Crystal Cave',
  'Level {n}': 'Level {n}', 'zetten': 'moves', 'Spelen': 'Play', 'Kaart': 'Map', 'Opnieuw': 'Try again', 'Volgend level': 'Next level',
  'Spelregels': 'Rules', 'Terug naar het spel': 'Back to the game', 'Je doel:': 'Your goal:', 'In {n} zetten': 'In {n} moves',
  'Verzamel {n}': 'Collect {n}', 'Sla alle rotsblokken en graniet kapot': 'Smash all boulders and granite',
  'Haal alle stenen uit de rots en alle stutten weg': 'Free all stones from the rock and remove all props',
  'Graaf alle aarde weg': 'Dig away all the dirt', 'Breng {n} karretjes naar beneden': 'Bring {n} carts down', 'Breng het karretje naar beneden': 'Bring the cart down',
  'Level gehaald!': 'Level complete!', '{n} punten': '{n} points', 'Bonus voor {n} zetten over: {p}': 'Bonus for {n} moves left: {p}',
  'Geen zetten meer': 'Out of moves', 'Nog te doen: {wat}': 'Still to do: {wat}', 'Geschud!': 'Shuffled!',
  'Je hebt alle levels gehaald! 🏆': 'You completed all levels! 🏆', 'Totaal {n} ⭐': 'Total {n} ⭐', 'Boor!': 'Drill!', 'TNT!': 'TNT!', 'Nucleair!': 'Nuclear!',
  'Wissel twee stenen naast elkaar door te vegen of op allebei te tikken. Drie of meer van dezelfde kleur op een rij verdwijnen. Op de computer: pijltjes en Enter.':
    'Swap two neighbouring stones by swiping or tapping both. Three or more of the same colour in a row disappear. On a computer: arrow keys and Enter.',
  '4 op een rij: een boor. Die boort een hele rij of kolom weg.': '4 in a row: a drill. It drills away a whole row or column.',
  'Een L- of T-vorm: TNT. Die blaast 3 bij 3 op.': 'An L or T shape: TNT. It blows up 3 by 3.',
  '5 op een rij: nucleair. Wissel hem met een steen en alle stenen van die kleur verdwijnen.': '5 in a row: nuclear. Swap it with a stone and all stones of that colour disappear.',
  'Een vierkant van 2 bij 2: een vleermuis. Die vliegt naar iets wat je nodig hebt voor je doel.': 'A 2 by 2 square: a bat. It flies to something you need for your goal.',
  'Dubbele klappen: wissel twee speciale stenen met elkaar. Elk paar doet iets anders!': 'Double blasts: swap two special stones with each other. Every pair does something different!',
  'een hele rij én een hele kolom': 'a whole row and a whole column', 'drie rijen en drie kolommen': 'three rows and three columns', '5 bij 5 weg': 'clears 5 by 5',
  'de vleermuis brengt de boor naar je doel': 'the bat takes the drill to your goal', 'de vleermuis laat TNT vallen op je doel': 'the bat drops TNT on your goal',
  'drie vleermuizen tegelijk': 'three bats at once', 'alle stenen van die kleur worden een boor': 'all stones of that colour become a drill',
  'alle stenen van die kleur worden TNT': 'all stones of that colour become TNT', 'alle stenen van die kleur worden een vleermuis': 'all stones of that colour become a bat', 'het hele bord': 'the whole board',
  'Vleermuis!': 'Bat!', 'Kruisboring!': 'Cross drill!', 'Megaboor!': 'Mega drill!', 'Superdynamiet!': 'Super dynamite!', 'Vliegende boor!': 'Flying drill!', 'Luchtbom!': 'Air drop!',
  'Vleermuizenzwerm!': 'Bat swarm!', 'Borenregen!': 'Drill rain!', 'TNT-regen!': 'TNT rain!', 'Vleermuizenplaag!': 'Bat plague!', 'Kernklap!': 'Nuclear blast!',
  'In de mijn: rotsblokken en graniet (twee klappen) gaan kapot door een match ernaast. Een steen in rots zit vast en komt los als hij zelf in een match zit. Een houten stut gaat weg door een match ernaast. Aarde graaf je weg met een match erop. Mijnkarretjes laat je naar beneden zakken.':
    'In the mine: boulders and granite (two hits) break when you make a match next to them. A stone in rock is stuck and comes free when it is part of a match itself. A wooden prop breaks with a match next to it. Dirt is dug away by a match on top of it. Let mine carts sink to the bottom.',
  'Haal de doelen voordat je zetten op zijn. Zetten die over zijn worden bonuspunten. Meer punten = meer sterren.':
    'Reach the goals before you run out of moves. Moves left over become bonus points. More points = more stars.',
  'Gebaseerd op match3 van remarkablegames (MIT-licentie). De mijn, de stenen en de levels zijn van Stekky.':
    "Based on match3 by remarkablegames (MIT licence). The mine, the stones and the levels are Stekky's own.",
})

const OPSLAG = 'fibro_mijn'
const KLEURNAMEN = ['robijnen', 'saffieren', 'smaragden', 'topazen', 'amethisten', 'barnstenen']
Object.assign(window.FIBRO_EN, { robijnen: 'rubies', saffieren: 'sapphires', smaragden: 'emeralds', topazen: 'topazes', amethisten: 'amethysts', barnstenen: 'ambers' })

// potje.js: hoe ver je bent en je beste uitslag per level
const voortgangOpslag = maakPotje(OPSLAG, { geldig: o => !!o && typeof o === 'object',
  uitpakken: o => (o && typeof o === 'object' ? { gehaald: Math.max(0, Math.min(LEVELS.length, Math.floor(+o.gehaald || 0))), best: o.best && typeof o.best === 'object' ? o.best : {} } : null) })
const leesVoortgang = () => voortgangOpslag.lees() || { gehaald: 0, best: {} }
const bewaarVoortgang = v => voortgangOpslag.bewaar(v)
const totaalPunten = v => Object.values(v.best).reduce((t, b) => t + (Number(b && b.punten) || 0), 0)
const totaalSterren = v => Object.values(v.best).reduce((t, b) => t + (Number(b && b.sterren) || 0), 0)
const stukVan = n => STUKKEN.find(s => n >= s.van && n <= s.tot) || STUKKEN[0]
const VLIEGTIJD = 560   // zo lang vliegt een vleermuis (ms)
const wacht = ms => new Promise(ok => setTimeout(ok, ms))

// geluiden (Web Audio, gaan vanzelf uit met het ☰-menu)
const GELUID = {
  wissel: () => toon(320, 0.05, { luid: 0.03, type: 'triangle' }),
  nee: () => toon(150, 0.14, { type: 'square', luid: 0.025 }),
  pop: (keer) => { toon(520 + Math.min(8, keer) * 90, 0.09, { type: 'triangle', luid: 0.06 }); toon(780 + Math.min(8, keer) * 120, 0.06, { luid: 0.03, wacht: 0.03 }) },
  maak: () => { toon(660, 0.08, { luid: 0.05 }); toon(990, 0.12, { luid: 0.05, wacht: 0.07 }) },
  boor: () => { ruis(0.4, { van: 2600, naar: 500, q: 2.5, luid: 0.22 }); toon(200, 0.35, { type: 'sawtooth', naar: 90, luid: 0.025 }) },
  tnt: () => { ruis(0.55, { soort: 'lowpass', van: 1100, naar: 120, luid: 0.4, afnemend: true }); toon(90, 0.4, { naar: 40, luid: 0.12 }) },
  nuke: () => { ruis(1.1, { soort: 'lowpass', van: 700, naar: 50, luid: 0.5 }); toon(70, 1, { naar: 28, luid: 0.22 }); toon(1400, 0.4, { naar: 300, luid: 0.03 }) },
  // de vleermuis: twee piepjes en gefladder; aankomen: een tik
  vlieg: () => { toon(2100, 0.06, { naar: 2700, luid: 0.03 }); toon(2400, 0.07, { naar: 1900, luid: 0.03, wacht: 0.09 }); for (let i = 0; i < 4; i++) toon(150, 0.04, { type: 'triangle', luid: 0.05, wacht: i * 0.09 }) },
  land: () => toon(420, 0.1, { type: 'triangle', naar: 160, luid: 0.07 }),
  regen: () => { for (let i = 0; i < 6; i++) toon(500 + i * 140, 0.07, { type: 'triangle', luid: 0.05, wacht: i * 0.05 }) },
  blok: () => ruis(0.12, { van: 1900, naar: 800, q: 3, luid: 0.22 }),
  kar: () => { toon(880, 0.1, { luid: 0.05 }); toon(1320, 0.16, { luid: 0.05, wacht: 0.08 }) },
  bonus: (i) => toon(700 + i * 60, 0.07, { type: 'triangle', luid: 0.04 }),
}

// de dubbele klappen (M.COMBO): [melding, de twee stenen, wat het doet, geluid, trillen]
const KLAP = {
  kruisboring: ['Kruisboring!', ['boorH', 'boorV'], 'een hele rij én een hele kolom', () => { GELUID.boor(); toon(320, 0.4, { type: 'sawtooth', naar: 140, luid: 0.025, wacht: 0.08 }) }, [30, 30, 30]],
  megaboor: ['Megaboor!', ['boorH', 'tnt'], 'drie rijen en drie kolommen', () => { GELUID.boor(); GELUID.tnt() }, [50, 30, 70]],
  superdynamiet: ['Superdynamiet!', ['tnt', 'tnt'], '5 bij 5 weg', () => { GELUID.tnt(); toon(60, 0.7, { naar: 28, luid: 0.2, wacht: 0.12 }) }, [70, 30, 90]],
  vliegendeboor: ['Vliegende boor!', ['vleermuis', 'boorH'], 'de vleermuis brengt de boor naar je doel', () => toon(200, 0.4, { type: 'sawtooth', naar: 320, luid: 0.02 }), 30],
  luchtbom: ['Luchtbom!', ['vleermuis', 'tnt'], 'de vleermuis laat TNT vallen op je doel', () => toon(1300, 0.45, { naar: 400, luid: 0.04 }), 30],
  zwerm: ['Vleermuizenzwerm!', ['vleermuis', 'vleermuis'], 'drie vleermuizen tegelijk', () => toon(1700, 0.2, { naar: 2500, luid: 0.03, wacht: 0.16 }), [20, 20, 20, 20, 20]],
  borenregen: ['Borenregen!', ['nuke', 'boorH'], 'alle stenen van die kleur worden een boor', () => GELUID.regen(), [60, 40, 120]],
  tntregen: ['TNT-regen!', ['nuke', 'tnt'], 'alle stenen van die kleur worden TNT', () => GELUID.regen(), [60, 40, 120]],
  vleermuisplaag: ['Vleermuizenplaag!', ['nuke', 'vleermuis'], 'alle stenen van die kleur worden een vleermuis', () => GELUID.regen(), [60, 40, 120]],
  kernklap: ['Kernklap!', ['nuke', 'nuke'], 'het hele bord', () => { GELUID.nuke(); toon(45, 1.4, { naar: 22, luid: 0.25, wacht: 0.2 }) }, [100, 40, 100, 40, 200]],
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '⛏️ ' + T('Edelmijn') // STUDIO-TITEL

  inhoud.innerHTML = `<style>
    .mijn{position:absolute;inset:0;background:#120a05;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
    .mijn-achter{position:absolute;inset:0;width:100%;height:100%}
    .mijn-kop{position:absolute;left:8px;right:8px;top:58px;display:flex;gap:6px;align-items:stretch;justify-content:center;z-index:2}
    .mijn-vak{background:rgba(45,20,80,.85);border:1px solid #6a2bab;border-radius:12px;padding:4px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:60px}
    .mijn-vak small{font-size:11px;color:#c084fc;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
    .mijn-vak b{font-size:22px;line-height:1.1;font-variant-numeric:tabular-nums}
    .mijn-doelen{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;flex:1;max-width:330px;background:rgba(45,20,80,.85);border:1px solid #6a2bab;border-radius:12px;padding:4px 6px}
    .mijn-doel{display:flex;align-items:center;gap:3px;font-weight:900;font-size:16px;font-variant-numeric:tabular-nums}
    .mijn-doel canvas{width:28px;height:28px}
    .mijn-doel.klaar b{color:#86efac}
    .mijn-knop{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:22px;min-width:52px;min-height:52px;padding:0 10px}
    .mijn-bord{position:absolute;touch-action:none;z-index:1}
    .mijn-melding{position:absolute;left:0;right:0;text-align:center;font-weight:900;font-size:34px;color:#fde68a;text-shadow:0 3px 0 #7c2d12,0 0 18px #000;pointer-events:none;z-index:3;opacity:0;transition:opacity .2s}
    .mijn-laag{position:absolute;inset:0;background:rgba(18,10,5,.93);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;padding:64px 16px 20px;text-align:center;z-index:5;overflow:auto;box-sizing:border-box;touch-action:pan-y}
    .mijn-laag>:first-child{margin-top:auto}.mijn-laag>:last-child{margin-bottom:auto}
    .mijn-laag h2{margin:0;font-size:26px}
    .mijn-laag p{margin:0;opacity:.92;max-width:440px;line-height:1.45;white-space:pre-line}
    .mijn-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    .mijn-laag .mijn-knop{font-size:17px;padding:0 20px}
    .mijn-laag .mijn-knop.licht{background:#3b1d63}
    .mijn-sterren{font-size:44px;letter-spacing:6px}
    .mijn-sterren span{display:inline-block;animation:mijn-ster .4s ease backwards}
    @keyframes mijn-ster{from{transform:scale(0) rotate(-40deg)}}
    .mijn-lijst{display:flex;flex-direction:column;gap:8px;text-align:left;max-width:360px;width:100%}
    .mijn-lijst div{display:flex;align-items:center;gap:10px;background:#2d1450;border-radius:12px;padding:8px 10px;font-weight:700}
    .mijn-lijst canvas{width:36px;height:36px;flex:none}
    .mijn-lijst b{color:#fde68a}
    .mijn-paar{display:flex;flex:none}.mijn-lijst .mijn-paar canvas{width:32px;height:32px}
    .mijn-kaart{width:100%;max-width:420px;display:flex;flex-direction:column;gap:14px}
    .mijn-stuk h3{margin:0 0 6px;font-size:16px;color:#fdba74;text-align:left}
    .mijn-levels{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
    .mijn-levels button{min-height:56px;border:0;border-radius:12px;font:inherit;font-weight:900;font-size:17px;background:#3b1d63;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:2px}
    .mijn-levels button small{font-size:10px;letter-spacing:1px;color:#fde68a}
    .mijn-levels button.gehaald{background:#6a2bab}
    .mijn-levels button.nu{background:#f59e0b;color:#451a03}
    .mijn-levels button:disabled{opacity:.35}
  </style>
  <div class="mijn">
    <canvas class="mijn-achter"></canvas>
    <div class="mijn-kop">
      <div class="mijn-vak"><small class="mijn-levelnaam"></small><b class="mijn-zetten">0</b></div>
      <div class="mijn-doelen"></div>
      <button type="button" class="mijn-knop mijn-hulp">❓</button>
    </div>
    <canvas class="mijn-bord"></canvas>
    <div class="mijn-melding"></div>
    <div class="mijn-laag"><h2></h2><div class="mijn-extra"></div><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.mijn'), $ = s => doos.querySelector(s)
  const achter = $('.mijn-achter'), bordEl = $('.mijn-bord'), ctx = bordEl.getContext('2d'), laag = $('.mijn-laag'), melding = $('.mijn-melding')
  $('.mijn-hulp').setAttribute('aria-label', T('Spelregels'))

  let voortgang = leesVoortgang()
  let spel = null, level = null, cel = 40, dpr = 1, bezig = false, gekozen = null, cursor = null, hintTijd = 0, hint = null
  let cellen = []                // de obstakels zoals ze nu getekend worden
  const stukken = new Map()       // id -> wat er getekend wordt
  const nu = () => performance.now()
  const effecten = maakEffecten({ nu }), deeltjes = maakEffecten({ nu })   // effecten.js

  // ---- de maat ----
  // canvasmaat.js: groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  let volger = null
  const maat = () => { if (volger) volger.meet() }
  function opMaat(m) {
    const r = { width: m.breed, height: m.hoog }
    dpr = m.dpr
    achter.width = Math.round(r.width * dpr); achter.height = Math.round(r.height * dpr)
    const a = achter.getContext('2d'); a.setTransform(dpr, 0, 0, dpr, 0, 0); Teken.mijnAchtergrond(a, r.width, r.height)
    if (!spel) return
    const kopOnder = 58 + ($('.mijn-kop').offsetHeight || 60) + 10
    const vrijB = r.width - 16, vrijH = r.height - kopOnder - 12
    cel = Math.max(24, Math.floor(Math.min(vrijB / spel.b, vrijH / spel.h, 64)))
    const bb = cel * spel.b, hh = cel * spel.h
    Object.assign(bordEl.style, { width: bb + 'px', height: hh + 'px', left: Math.round((r.width - bb) / 2) + 'px', top: Math.round(kopOnder + Math.min(24, Math.max(0, (vrijH - hh) / 2))) + 'px' })
    bordEl.width = Math.round(bb * dpr); bordEl.height = Math.round(hh * dpr)
    melding.style.top = (parseFloat(bordEl.style.top) + hh / 2 - 24) + 'px'
    cache.clear()
  }

  // ---- tekenen ----
  const cache = new Map()   // stilstaande stenen één keer tekenen
  function gecached(s) {
    const sl = s.kar ? 'kar' : s.k + ':' + (s.sp || '')
    if (s.sp) return null   // speciale stenen bewegen: elke keer tekenen
    if (!cache.has(sl)) {
      const c = document.createElement('canvas'); c.width = c.height = Math.round(cel * dpr)
      const g = c.getContext('2d'); g.scale(dpr, dpr); Teken.stuk(g, s, cel); cache.set(sl, c)
    }
    return cache.get(sl)
  }
  function vanSnapshot(snap) {
    cellen = snap.map(c => ({ ...c }))
    const ids = new Set()
    snap.forEach((c, i) => {
      if (!c.s) return
      ids.add(c.s.id)
      const x = i % spel.b, y = Math.floor(i / spel.b)
      const st = stukken.get(c.s.id)
      if (st) Object.assign(st, { x, y, k: c.s.k, sp: c.s.sp, kar: c.s.kar, schaal: 1, alpha: 1, tween: null })
      else stukken.set(c.s.id, { id: c.s.id, x, y, k: c.s.k, sp: c.s.sp, kar: c.s.kar, schaal: 1, alpha: 1, tween: null })
    })
    for (const id of [...stukken.keys()]) if (!ids.has(id)) stukken.delete(id)
  }
  function tween(st, naar, duur, gemak = 'uit') {
    st.tween = { van: { x: st.x, y: st.y, schaal: st.schaal, alpha: st.alpha }, naar: { x: st.x, y: st.y, schaal: st.schaal, alpha: st.alpha, ...naar }, t0: nu(), duur, gemak }
  }
  const gemak = { uit: t => 1 - (1 - t) * (1 - t), in: t => t * t, lijn: t => t, terug: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) }
  function stap() {
    const t = nu()
    for (const st of stukken.values()) {
      if (!st.tween) continue
      const f = Math.min(1, (t - st.tween.t0) / st.tween.duur), e = gemak[st.tween.gemak](f)
      for (const k of ['x', 'y', 'schaal', 'alpha']) st[k] = st.tween.van[k] + (st.tween.naar[k] - st.tween.van[k]) * e
      if (f >= 1) st.tween = null
    }
  }
  function teken() {
    if (!spel) return
    stap()
    const t = nu() / 1000
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cel * spel.b, cel * spel.h)
    // de vakjes en de aarde
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]
      if (!c || c.gat) continue
      ctx.fillStyle = (x + y) % 2 ? 'rgba(40,28,52,.88)' : 'rgba(52,36,66,.88)'
      ctx.fillRect(x * cel, y * cel, cel, cel)
      if (c.aarde) { ctx.save(); ctx.translate(x * cel, y * cel); Teken.aarde(ctx, cel, c.aarde, x * 7 + y); ctx.restore() }
    }
    // rand om het bord
    ctx.strokeStyle = 'rgba(160,112,60,.9)'; ctx.lineWidth = 2
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]; if (!c || c.gat) continue
      const leeg = (xx, yy) => { const d = cellen[yy * spel.b + xx]; return xx < 0 || yy < 0 || xx >= spel.b || yy >= spel.h || !d || d.gat }
      ctx.beginPath()
      if (leeg(x, y - 1)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo(x * cel + cel, y * cel) }
      if (leeg(x, y + 1)) { ctx.moveTo(x * cel, y * cel + cel); ctx.lineTo(x * cel + cel, y * cel + cel) }
      if (leeg(x - 1, y)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo(x * cel, y * cel + cel) }
      if (leeg(x + 1, y)) { ctx.moveTo(x * cel + cel, y * cel); ctx.lineTo(x * cel + cel, y * cel + cel) }
      ctx.stroke()
    }
    // hint en keuze
    const kader = (p, kleur, dik) => { if (!p) return; ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.beginPath(); ctx.roundRect(p.x * cel + 2, p.y * cel + 2, cel - 4, cel - 4, cel * 0.18); ctx.stroke() }
    if (hint && !bezig && nu() > hintTijd) { const a = 0.5 + 0.5 * Math.sin(t * 6); for (const p of hint) kader(p, `rgba(253,230,138,${a})`, 3) }
    kader(cursor, 'rgba(192,132,252,.9)', 2)
    kader(gekozen, '#fde68a', 4)
    // de stenen (en karretjes), van onder naar boven zodat vallende stenen netjes over elkaar gaan
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cel * spel.b, cel * spel.h); ctx.clip()
    for (const st of stukken.values()) {
      if (st.alpha <= 0.01) continue
      ctx.save()
      ctx.globalAlpha = st.alpha
      ctx.translate(st.x * cel + cel / 2, st.y * cel + cel / 2); ctx.scale(st.schaal, st.schaal); ctx.translate(-cel / 2, -cel / 2)
      const c = gecached(st)
      if (c) ctx.drawImage(c, 0, 0, cel, cel); else Teken.stuk(ctx, st, cel, t)
      ctx.restore()
    }
    ctx.restore()
    // obstakels bovenop (steen in rots, stut) en de blokken
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]; if (!c || c.gat) continue
      ctx.save(); ctx.translate(x * cel, y * cel)
      if (c.blok) Teken.rotsblok(ctx, cel, c.blok.soort, c.blok.hp, x * 3 + y * 5 + 1)
      if (c.korst) Teken.korst(ctx, cel, c.korst, x + y)
      if (c.stut) Teken.stut(ctx, cel)
      ctx.restore()
    }
    // effecten: boorstraal, TNT-flits, nucleaire golf
    effecten.teken(ctx, { vlieg: (ctx, e, f) => {   // een vleermuis met een boogje naar zijn doel, met een boor of TNT onder zich
      const g = f * f * (3 - 2 * f), dx = e.naar.x - e.x, dy = e.naar.y - e.y
      const px = (e.x + dx * g) * cel, py = (e.y + dy * g - Math.sin(f * Math.PI) * 0.9) * cel, groot = 1 + 0.35 * Math.sin(f * Math.PI)
      ctx.save(); ctx.translate(px + cel / 2, py + cel / 2); ctx.scale(groot, groot); ctx.translate(-cel / 2, -cel / 2)
      if (e.lading) { ctx.save(); ctx.translate(cel * 0.2, cel * 0.5); Teken.stuk(ctx, { k: e.k, sp: e.lading }, cel * 0.6, t); ctx.restore() }
      Teken.vleermuis(ctx, e.k, cel, t + e.x, true); ctx.restore()
    }, '*': (ctx, e, f) => {
      ctx.save()
      const cx = e.x * cel + cel / 2, cy = e.y * cel + cel / 2
      if (e.soort === 'boorH' || e.soort === 'boorV' || e.soort === 'kruis' || e.soort === 'kruis3') {
        ctx.globalAlpha = 1 - f; ctx.fillStyle = '#e2e8f0'
        const dik = cel * (e.soort === 'kruis3' ? 2.4 : 0.6) * (1 - f * 0.5)
        if (e.soort !== 'boorV') ctx.fillRect(0, cy - dik / 2, cel * spel.b, dik)
        if (e.soort !== 'boorH') ctx.fillRect(cx - dik / 2, 0, dik, cel * spel.h)
      } else {
        const groot = e.soort === 'nuke' || e.soort === 'alles' ? Math.max(spel.b, spel.h) * cel : e.soort === 'groot' ? cel * 3 : cel * 1.8
        const r = groot * (0.3 + f)
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        const kl = e.soort === 'nuke' || e.soort === 'alles' ? '190,242,100' : '251,146,60'
        g.addColorStop(0, `rgba(255,255,220,${1 - f})`); g.addColorStop(0.4, `rgba(${kl},${0.8 * (1 - f)})`); g.addColorStop(1, `rgba(${kl},0)`)
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
    } })
    // deeltjes
    deeltjes.teken(ctx, { deeltje: (ctx, d, f) => {
      const tt = (nu() - d.begin) / 1000
      ctx.globalAlpha = 1 - f; ctx.fillStyle = d.kleur
      ctx.beginPath(); ctx.arc(d.x + d.vx * tt, d.y + d.vy * tt + 300 * tt * tt, d.r * (1 - f * 0.5), 0, Math.PI * 2); ctx.fill()
    } })
    ctx.globalAlpha = 1
  }
  function spat(x, y, kleur, n = 7) {
    const cx = x * cel + cel / 2, cy = y * cel + cel / 2
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 140; deeltjes.voeg({ soort: 'deeltje', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: cel * (0.05 + Math.random() * 0.06), kleur, duur: 450 + Math.random() * 250 }) }
  }
  let raf = 0
  const lus = () => { if (!doos.isConnected) return; teken(); raf = requestAnimationFrame(lus) }

  // ---- de bovenbalk ----
  function doelIcoon(d, m = 28) {
    const c = document.createElement('canvas'); c.width = c.height = Math.round(m * 2)
    const g = c.getContext('2d'); g.scale(2, 2)
    if (d.soort === 'kleur') Teken.edelsteen(g, d.k, m)
    else if (d.soort === 'blok') Teken.rotsblok(g, m, 'rots', 1, 3)
    else if (d.soort === 'korst') { Teken.edelsteen(g, 2, m); Teken.korst(g, m, 1, 1) }
    else if (d.soort === 'aarde') Teken.aarde(g, m, 1, 2)
    else if (d.soort === 'kar') Teken.karretje(g, m)
    return c
  }
  function doelTekst(d) {
    if (d.soort === 'kleur') return T('Verzamel {n}', { n: d.tot }) + ' ' + T(KLEURNAMEN[d.k])
    if (d.soort === 'blok') return T('Sla alle rotsblokken en graniet kapot')
    if (d.soort === 'korst') return T('Haal alle stenen uit de rots en alle stutten weg')
    if (d.soort === 'aarde') return T('Graaf alle aarde weg')
    return d.tot === 1 ? T('Breng het karretje naar beneden') : T('Breng {n} karretjes naar beneden', { n: d.tot })
  }
  function kop() {
    if (!spel) return
    $('.mijn-levelnaam').textContent = T('Level {n}', { n: spel.nummer })
    $('.mijn-zetten').textContent = spel.zetten
    const lijst = $('.mijn-doelen'); lijst.innerHTML = ''
    for (const d of M.doelenStand(spel)) {
      const el = document.createElement('div'); el.className = 'mijn-doel' + (d.over === 0 ? ' klaar' : '')
      el.appendChild(doelIcoon(d)); const b = document.createElement('b'); b.textContent = d.over === 0 ? '✓' : d.over; el.appendChild(b)
      el.title = doelTekst(d); lijst.appendChild(el)
    }
  }
  function toonMelding(tekst, ms = 900) {
    melding.textContent = tekst; melding.style.opacity = '1'
    clearTimeout(toonMelding.t); toonMelding.t = setTimeout(() => { melding.style.opacity = '0' }, ms)
  }

  // ---- lagen ----
  // spellaag.js: knoppen [tekst, doe, licht]; extra = de levelkaart (in .mijn-extra)
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'mijn-knop', extra: '.mijn-extra', opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen, extra) => spellaag.toon(kop, tekst, knoppen, { extra })
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()
  const sterrenTekst = n => '★'.repeat(n) + '☆'.repeat(3 - n)

  function toonKaart() {
    const k = document.createElement('div'); k.className = 'mijn-kaart'
    for (const st of STUKKEN) {
      const blok = document.createElement('div'); blok.className = 'mijn-stuk'
      const h = document.createElement('h3'); h.textContent = '⛏️ ' + T(st.naam); blok.appendChild(h)
      const r = document.createElement('div'); r.className = 'mijn-levels'
      for (let n = st.van; n <= st.tot; n++) {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.level = n
        const best = voortgang.best[n]
        b.innerHTML = '<span></span><small></small>'
        b.firstChild.textContent = n > voortgang.gehaald + 1 ? '🔒' : n
        b.lastChild.textContent = best ? sterrenTekst(best.sterren) : ''
        if (best) b.classList.add('gehaald')
        if (n === Math.min(LEVELS.length, voortgang.gehaald + 1)) b.classList.add('nu')
        b.disabled = n > voortgang.gehaald + 1
        b.onclick = e => { e.stopPropagation(); kaartGeluid.tik(); toonStart(n) }
        r.appendChild(b)
      }
      blok.appendChild(r); k.appendChild(blok)
    }
    toonLaag('⛏️ ' + T('Edelmijn'), T('Totaal {n} ⭐', { n: totaalSterren(voortgang) }), [], k)
    const nuKnop = k.querySelector('button.nu'); if (nuKnop) setTimeout(() => { laag.scrollTop = Math.max(0, nuKnop.offsetTop - laag.clientHeight / 2) }, 0)
  }
  function toonStart(n) {
    const lv = LEVELS[n - 1]
    const proef = M.nieuwSpel(lv, Math.random)
    const lijst = document.createElement('div'); lijst.className = 'mijn-lijst'
    for (const d of M.doelenStand(proef)) { const r = document.createElement('div'); r.appendChild(doelIcoon(d, 36)); const s = document.createElement('span'); s.textContent = doelTekst(d); r.appendChild(s); lijst.appendChild(r) }
    const best = voortgang.best[n]
    toonLaag(T('Level {n}', { n }) + ' · ' + T(stukVan(n).naam), T('In {n} zetten', { n: lv.zetten }) + (best ? '  ·  ' + sterrenTekst(best.sterren) : ''),
      [['▶ ' + T('Spelen'), () => begin(n, proef)], ['🗺️ ' + T('Kaart'), toonKaart, true]], lijst)
  }
  // een icoon van een speciale steen (voor de spelregels)
  function steenIcoon(sp, m = 36, k = 4) {
    const c = document.createElement('canvas'); c.width = c.height = m * 2
    const g = c.getContext('2d'); g.scale(2, 2); Teken.stuk(g, { k, sp }, m, 0.4)
    return c
  }
  function regelLijst() {
    const lijst = document.createElement('div'); lijst.className = 'mijn-lijst'
    const rij = (iconen, naam, tekst) => {
      const r = document.createElement('div'), p = document.createElement('span'), s = document.createElement('span'); p.className = 'mijn-paar'
      p.append(...iconen)
      if (naam) { const b = document.createElement('b'); b.textContent = naam + ' '; s.appendChild(b) }
      s.append(tekst); r.append(p, s); lijst.appendChild(r)
    }
    const zin = t => { const h = document.createElement('span'); h.style.fontWeight = '800'; h.style.lineHeight = '1.4'; h.textContent = t; lijst.appendChild(h) }
    zin(T('Wissel twee stenen naast elkaar door te vegen of op allebei te tikken. Drie of meer van dezelfde kleur op een rij verdwijnen. Op de computer: pijltjes en Enter.'))
    rij([steenIcoon('boorH')], '', T('4 op een rij: een boor. Die boort een hele rij of kolom weg.'))
    rij([steenIcoon('tnt')], '', T('Een L- of T-vorm: TNT. Die blaast 3 bij 3 op.'))
    rij([steenIcoon('nuke')], '', T('5 op een rij: nucleair. Wissel hem met een steen en alle stenen van die kleur verdwijnen.'))
    rij([steenIcoon('vleermuis')], '', T('Een vierkant van 2 bij 2: een vleermuis. Die vliegt naar iets wat je nodig hebt voor je doel.'))
    zin(T('Dubbele klappen: wissel twee speciale stenen met elkaar. Elk paar doet iets anders!'))
    for (const [naam, paar, tekst] of Object.values(KLAP)) rij(paar.map((sp, i) => steenIcoon(sp, 32, i ? 1 : 4)), T(naam), T(tekst))
    return lijst
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('In de mijn: rotsblokken en graniet (twee klappen) gaan kapot door een match ernaast. Een steen in rots zit vast en komt los als hij zelf in een match zit. Een houten stut gaat weg door een match ernaast. Aarde graaf je weg met een match erop. Mijnkarretjes laat je naar beneden zakken.'),
      T('Haal de doelen voordat je zetten op zijn. Zetten die over zijn worden bonuspunten. Meer punten = meer sterren.'),
      T('Gebaseerd op match3 van remarkablegames (MIT-licentie). De mijn, de stenen en de levels zijn van Stekky.'),
    ].join('\n\n'), [[spel && !spel.klaar ? T('Terug naar het spel') : '🗺️ ' + T('Kaart'), () => { if (spel && !spel.klaar) sluitLaag(); else toonKaart() }]], regelLijst())
  }

  // ---- een level spelen ----
  function begin(n, klaarGezet) {
    level = LEVELS[n - 1]
    spel = klaarGezet || M.nieuwSpel(level, Math.random)
    gekozen = null; cursor = null; hint = null; bezig = false
    stukken.clear(); effecten.leeg(); deeltjes.leeg()
    sluitLaag(); maat(); vanSnapshot(M.momentopname(spel)); kop()
    // de stenen vallen binnen
    for (const st of stukken.values()) { const y = st.y; st.y = y - spel.h - 1; tween(st, { y }, 380 + y * 40, 'uit') }
    zetHint()
    kaartGeluid.schud()
  }
  function zetHint() { hint = spel && !spel.klaar ? M.eenZet(spel) : null; hintTijd = nu() + 6000 }

  async function speelZet(a, b) {
    if (bezig || !spel || spel.klaar) return
    const r = M.zet(spel, a, b, Math.random)
    bezig = true; gekozen = null
    const sa = [...stukken.values()].find(s => Math.round(s.x) === a.x && Math.round(s.y) === a.y && !s.tween)
    const sb = [...stukken.values()].find(s => Math.round(s.x) === b.x && Math.round(s.y) === b.y && !s.tween)
    GELUID.wissel()
    if (sa) tween(sa, { x: b.x, y: b.y }, 150); if (sb) tween(sb, { x: a.x, y: a.y }, 150)
    await wacht(160)
    if (!r.ok) {
      GELUID.nee(); tril(15)
      if (sa) tween(sa, { x: a.x, y: a.y }, 150); if (sb) tween(sb, { x: b.x, y: b.y }, 150)
      await wacht(160); bezig = false; return
    }
    spel = r.spel
    for (const ronde of r.rondes) await speelRonde(ronde)
    vanSnapshot(M.momentopname(spel)); kop()
    if (spel.geschud) { toonMelding(T('Geschud!')); spel.geschud = false; for (const st of stukken.values()) { st.schaal = 0.2; tween(st, { schaal: 1 }, 400, 'terug') } }
    bezig = false
    if (M.gewonnen(spel)) return gewonnen()
    if (M.verloren(spel)) return verloren()
    zetHint()
  }
  async function speelRonde(ronde) {
    // 0. een dubbele klap: melding, geluid; bij een "regen" veranderen eerst alle stenen van die kleur
    const klap = KLAP[ronde.combo]
    if (klap) { toonMelding(T(klap[0]), 1300); klap[3](); tril(klap[4]) }
    if (ronde.verandert.length) {
      for (const v of ronde.verandert) { const st = stukken.get(v.id); if (st) { st.sp = v.sp; st.schaal = 0.4; tween(st, { schaal: 1 }, 260, 'terug') } }
      await wacht(480)
    }
    // 1. weg: stenen spatten uit elkaar, speciale stenen gaan af, obstakels krijgen een klap. In golven: wat een vleermuis
    //    raakt, gebeurt pas als hij aankomt (golf 1, 2, ...)
    const golven = Math.max(0, ...ronde.vluchten.map(v => v.golf + 1))
    for (let golf = 0; golf <= golven; golf++) {
      const nuVan = lijst => lijst.filter(p => p.golf === golf)
      const weg = nuVan(ronde.weg), blok = nuVan(ronde.blok), korst = nuVan(ronde.korst), stut = nuVan(ronde.stut), aarde = nuVan(ronde.aarde)
      const eff = nuVan(ronde.effecten), vluchten = nuVan(ronde.vluchten)
      let groot = 0
      for (const w of weg) {
        const st = stukken.get(w.id)
        if (st) tween(st, { schaal: 0, alpha: 0 }, 200, 'in')
        if (Number.isInteger(w.k)) spat(w.x, w.y, Teken.KLEUR[w.k][1])
      }
      for (const e of eff) {
        effecten.voeg({ ...e, duur: e.soort === 'nuke' || e.soort === 'alles' ? 700 : 420 })
        const w = e.soort === 'nuke' || e.soort === 'alles' ? 3 : e.soort === 'tnt' || e.soort === 'groot' ? 2 : 1
        groot = Math.max(groot, w)
      }
      for (const p of [...blok, ...korst, ...stut]) spat(p.x, p.y, stut.includes(p) ? '#a0703c' : '#a8a29e', 6)
      for (const p of aarde) spat(p.x, p.y, '#8a5a2b', 4)
      if (golf > 0) GELUID.land()
      if (weg.length) GELUID.pop(ronde.keer)
      if (blok.length || korst.length || stut.length) GELUID.blok()
      // de dubbele klap heeft zijn eigen melding en geluid al gehad
      const zelf = klap && golf === 0
      if (groot === 3) { if (!zelf) { GELUID.nuke(); toonMelding(T('Nucleair!'), 1100); tril([60, 40, 120]) } }
      else if (groot === 2) { if (!zelf) { GELUID.tnt(); if (!klap) toonMelding(T('TNT!')); tril([40, 30, 60]) } }
      else if (eff.length) { if (!zelf) { GELUID.boor(); if (!klap) toonMelding(T('Boor!')); tril(30) } }
      else if (vluchten.length && !klap) toonMelding(T('Vleermuis!'))
      for (const v of vluchten) effecten.voeg({ ...v, soort: 'vlieg', duur: VLIEGTIJD })
      if (vluchten.length) GELUID.vlieg()
      const pauze = groot === 3 ? 520 : 220
      await wacht(pauze)
      // de obstakels van deze golf zijn nu stuk
      const vak = p => cellen[p.y * spel.b + p.x]
      for (const p of blok) vak(p).blok = p.hp > 0 ? { soort: p.soort, hp: p.hp } : null
      for (const p of korst) vak(p).korst = p.over
      for (const p of stut) vak(p).stut = false
      for (const p of aarde) vak(p).aarde = p.over
      if (golf < golven) await wacht(Math.max(0, VLIEGTIJD - pauze))
    }
    // nieuwe speciale stenen verschijnen; de obstakels zoals ze nu zijn
    for (const n of ronde.nieuweSpeciaal) {
      const st = { id: n.id, x: n.x, y: n.y, k: n.k, sp: n.sp, schaal: 0.2, alpha: 1, tween: null }
      stukken.set(n.id, st); tween(st, { schaal: 1 }, 260, 'terug')
    }
    if (ronde.nieuweSpeciaal.length) GELUID.maak()
    for (const w of ronde.weg) if (!ronde.nieuweSpeciaal.some(n => n.id === w.id)) stukken.delete(w.id)
    cellen = ronde.bord.map(c => ({ ...c, s: null }))
    // 2. vallen
    let langst = 0
    const eind = new Map()
    ronde.bord.forEach((c, i) => { if (c.s) eind.set(c.s.id, c.s) })
    for (const v of ronde.val) {
      let st = stukken.get(v.id)
      const info = eind.get(v.id) || { k: 0 }
      if (!st) { st = { id: v.id, x: v.van.x, y: v.van.y, k: info.k, sp: info.sp, kar: info.kar, schaal: 1, alpha: 1, tween: null }; stukken.set(v.id, st) }
      else { st.x = v.van.x; st.y = v.van.y }
      const afstand = Math.max(1, v.naar.y - v.van.y), duur = 70 + 55 * afstand
      langst = Math.max(langst, duur)
      tween(st, { x: v.naar.x, y: v.naar.y }, duur, 'in')
    }
    if (ronde.karren.length) { GELUID.kar(); for (const k of ronde.karren) { const st = stukken.get(k.id); if (st) tween(st, { y: k.y + 1, alpha: 0 }, 400, 'in') } }
    await wacht(Math.max(langst, ronde.karren.length ? 400 : 0) + 30)
    vanSnapshot(ronde.bord)
  }
  async function gewonnen() {
    // de zetten die over zijn: bonus (al opgeteld in edelmijn.js), met een vrolijk rijtje tonen
    const over = Math.round((spel.bonus || 0) / 150)
    for (let i = 0; i < Math.min(over, 12); i++) { $('.mijn-zetten').textContent = Math.max(0, over - i - 1); GELUID.bonus(i); await wacht(70) }
    const n = spel.nummer, ster = M.sterren(spel)
    const oud = voortgang.best[n]
    if (!oud || spel.punten > oud.punten) voortgang.best[n] = { punten: spel.punten, sterren: Math.max(ster, oud ? oud.sterren : 0) }
    else if (ster > oud.sterren) oud.sterren = ster
    voortgang.gehaald = Math.max(voortgang.gehaald, n)
    bewaarVoortgang(voortgang)
    if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(totaalPunten(voortgang))   // je totaal: de beste punten van elk level
    kaartGeluid.win(); tril([40, 40, 80, 40, 120])
    const sterren = document.createElement('div'); sterren.className = 'mijn-sterren'
    for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.textContent = i < ster ? '★' : '☆'; s.style.color = i < ster ? '#fde68a' : '#57534e'; s.style.animationDelay = (0.2 + i * 0.25) + 's'; sterren.appendChild(s) }
    const tekst = T('{n} punten', { n: spel.punten }) + (spel.bonus ? '\n' + T('Bonus voor {n} zetten over: {p}', { n: over, p: spel.bonus }) : '')
    if (n >= LEVELS.length) return toonLaag(T('Je hebt alle levels gehaald! 🏆'), tekst, [['🗺️ ' + T('Kaart'), toonKaart]], sterren)
    toonLaag(T('Level gehaald!'), tekst, [['▶ ' + T('Volgend level'), () => toonStart(n + 1)], ['↻ ' + T('Opnieuw'), () => toonStart(n), true], ['🗺️ ' + T('Kaart'), toonKaart, true]], sterren)
  }
  function verloren() {
    kaartGeluid.verlies(); tril([40, 60, 40])
    const rest = M.doelenStand(spel).filter(d => d.over > 0).map(d => d.soort === 'kleur' ? d.over + ' ' + T(KLEURNAMEN[d.k]) : d.soort === 'kar' ? d.over + ' 🛒' : doelTekst(d)).join(', ')
    toonLaag(T('Geen zetten meer'), T('Nog te doen: {wat}', { wat: rest }), [['↻ ' + T('Opnieuw'), () => toonStart(spel.nummer)], ['🗺️ ' + T('Kaart'), toonKaart, true]])
  }

  // ---- besturen: vegen of twee keer tikken; toetsen ----
  const vakVan = e => { const r = bordEl.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / cel), y: Math.floor((e.clientY - r.top) / cel) } }
  const geldig = p => spel && p.x >= 0 && p.y >= 0 && p.x < spel.b && p.y < spel.h && !cellen[p.y * spel.b + p.x]?.gat
  let veeg = null
  bordEl.addEventListener('pointerdown', e => {
    if (bezig || laagOpen() || !spel || spel.klaar) return
    ontgrendel()
    const p = vakVan(e); if (!geldig(p)) return
    hintTijd = nu() + 6000
    veeg = { p, x: e.clientX, y: e.clientY, id: e.pointerId, klaar: false }
    try { bordEl.setPointerCapture(e.pointerId) } catch (er) {}
  })
  bordEl.addEventListener('pointermove', e => {
    if (!veeg || veeg.klaar || e.pointerId !== veeg.id) return
    const dx = e.clientX - veeg.x, dy = e.clientY - veeg.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cel * 0.35) return
    veeg.klaar = true
    const d = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }
    const naar = { x: veeg.p.x + d.x, y: veeg.p.y + d.y }
    if (geldig(naar)) speelZet(veeg.p, naar)
  })
  bordEl.addEventListener('pointerup', e => {
    if (!veeg || e.pointerId !== veeg.id) return
    const v = veeg; veeg = null
    if (v.klaar) return
    // tikken: eerst een steen kiezen, dan een steen ernaast
    if (gekozen && Math.abs(gekozen.x - v.p.x) + Math.abs(gekozen.y - v.p.y) === 1) { const a = gekozen; gekozen = null; speelZet(a, v.p); return }
    gekozen = gekozen && gekozen.x === v.p.x && gekozen.y === v.p.y ? null : v.p
    if (gekozen) kaartGeluid.tik()
  })
  bordEl.addEventListener('pointercancel', () => { veeg = null })
  const RICHTING = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
  const toets = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (laagOpen()) { if (e.key === 'Enter' || e.key === ' ') { const b = laag.querySelector('.rij button'); if (b) { b.click(); e.preventDefault() } } else if (e.key === 'Escape' && spel && !spel.klaar) { sluitLaag(); e.preventDefault() } return }
    if (!spel || bezig || spel.klaar) return
    const r = RICHTING[e.key]
    if (r) {
      e.preventDefault(); hintTijd = nu() + 6000
      if (gekozen) { const naar = { x: gekozen.x + r[0], y: gekozen.y + r[1] }; const a = gekozen; gekozen = null; if (geldig(naar)) speelZet(a, naar); return }
      cursor = cursor || { x: Math.floor(spel.b / 2), y: Math.floor(spel.h / 2) }
      const n = { x: Math.max(0, Math.min(spel.b - 1, cursor.x + r[0])), y: Math.max(0, Math.min(spel.h - 1, cursor.y + r[1])) }
      cursor = n; return
    }
    if ((e.key === 'Enter' || e.key === ' ') && cursor) { e.preventDefault(); gekozen = gekozen ? null : { ...cursor } }
  }
  window.addEventListener('keydown', toets)
  $('.mijn-hulp').onclick = e => { e.stopPropagation(); toonRegels() }
  volger = volgMaat(doos, opMaat)
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); cancelAnimationFrame(raf); volger.stop(); window.removeEventListener('keydown', toets)
  }, 1000)

  raf = requestAnimationFrame(lus)
  // beginnen: na level 1 meteen de kaart, anders de uitleg van level 1
  if (voortgang.gehaald === 0) toonStart(1); else toonKaart()
  // voor de browsertest
  window.__mijn = { spel: () => spel, bezig: () => bezig, voortgang: () => voortgang, zet: speelZet, begin, M, LEVELS, stukken: () => stukken.size }
}
