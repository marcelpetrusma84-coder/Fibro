// parity-ui.js - het scherm van Parity 🟰 (24 dec 2026, Marcel). De spelregels staan in parity.js, de levels in
// parity-levels.js. Begonnen uit het arcade-sjabloon (sjabloon-arcade-ui.js) van Stekky Studio; het spel zelf is
// "Parity" van Abe Fehr (MIT, zie de kop van parity-levels.js). Het scherm is nieuw, in de kleuren van Stekky.
//
// Zit erin: vegen, tikken op een vakje ernaast, pijltjes of W/A/S/D (en een controller via controller.js), de uitleg
// van het origineel vóór level 1 en vóór de zwarte vakjes (level 51), ↻ level opnieuw, een lijst met levels, ❓
// spelregels, tonen (hoe hoger het getal, hoe hoger de toon) en trillen, en je voortgang blijft bewaard op dit toestel.
// Scorebord: het hoogste level dat je gehaald hebt (solo.nieuweScore).
import * as P from './parity.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { maakFeest } from './feestje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Level {n}/{t}': 'Level {n}/{t}', 'Stappen {n}': 'Moves {n}', 'Levels': 'Levels', 'Spelregels': 'Rules', 'Level opnieuw': 'Restart level',
  'Level {n} gehaald! 🎉': 'Level {n} complete! 🎉', 'In {n} stappen.': 'In {n} moves.', 'Volgend level': 'Next level',
  'Kies een level': 'Choose a level', 'Terug naar het spel': 'Back to the game', 'Je hebt alle 100 levels gehaald! 🏆': 'You completed all 100 levels! 🏆',
  'Je bent een echte puzzelaar. Speel gerust een level nog een keer.': "You're a real puzzler. Feel free to play any level again.",
  'Zo speel je': 'How to play', 'Zwart en wit': 'Black and white', 'Begrepen': 'Got it', 'Verder': 'Continue', 'Daar gaan we': "Let's go",
  'Parity is een puzzel met getallen. Het doel: maak alle negen getallen op het bord van 3 bij 3 precies gelijk.':
    'Parity is a numbers puzzle. The aim: make all nine numbers on the 3 by 3 board exactly the same.',
  'Eén vakje is altijd gekozen. Veeg om de keuze te verplaatsen, of tik op een vakje ernaast. Op de computer: de pijltjes.':
    'One square is always selected. Swipe to move the selection, or tap a square next to it. On a computer: the arrow keys.',
  'Elke keer dat je de keuze verplaatst, krijgt het vakje waar je naartoe gaat er 1 bij.':
    'Every time you move the selection, the square you move to goes up by one.',
  'De volgende puzzels worden nog lastiger: er zijn nu witte en zwarte vakjes.': 'The next puzzles get even harder: there are now white and black squares.',
  'Stap je op een wit vakje, dan gaat het getal 1 omhoog. Stap je op een zwart vakje, dan gaat het juist 1 omlaag.':
    'Stepping on a white square raises the number by one. Stepping on a black square lowers it by one.',
  'Veeg naar links, rechts, omhoog of omlaag, of tik op een vakje ernaast, om de keuze (het vakje met de rand) te verplaatsen. Op de computer: de pijltjes of W, A, S en D.':
    'Swipe left, right, up or down, or tap a square next to it, to move the selection (the square with the border). On a computer: the arrow keys or W, A, S and D.',
  'Het vakje waar je naartoe gaat, krijgt er 1 bij. Maak alle negen getallen gelijk om het level te halen.':
    'The square you move to goes up by one. Make all nine numbers equal to complete the level.',
  'Vanaf level 51 zijn er ook zwarte vakjes: stap je daarop, dan gaat er juist 1 af.': 'From level 51 there are black squares too: stepping on one takes one off.',
  'Vast? Met ↻ begin je het level opnieuw. Met Levels kies je een level dat je al gehaald hebt.':
    'Stuck? ↻ restarts the level. Levels lets you pick a level you have already completed.',
  'Gebaseerd op Parity van Abe Fehr (MIT-licentie).': 'Based on Parity by Abe Fehr (MIT licence).',
  'Hint': 'Hint', 'Ga naar het vakje dat knippert.': 'Go to the flashing square.',
  'Zo kwam je er niet meer uit. Ik heb je {n} stappen teruggezet.': 'That way was a dead end. I took you back {n} moves.', 'Zo kwam je er niet meer uit. Ik heb je 1 stap teruggezet.': 'That way was a dead end. I took you back 1 move.',
  '3 sterren: in één keer, zonder hint. 2 sterren: met één of twee keer opnieuw of een hint. Anders 1 ster.': '3 stars: first try, no hint. 2 stars: with one or two restarts or hints. Otherwise 1 star.',
  'Zit je vast? 💡 Hint laat het volgende vakje zien. Kan het niet meer, dan zet hij je terug naar waar het nog wel kon.': 'Stuck? 💡 Hint shows the next square. If it can no longer be solved, it takes you back to where it still could.',
  'Je kunt hier nog niet heen.': "You can't go there yet.",
})

const OPSLAG = 'fibro_parity'
const UITLEG_GEZIEN = 'fibro_parity_uitleg'
// de uitleg van het origineel (story.json), vertaald: vóór level 1 en vóór het eerste level met zwarte vakjes
const UITLEG = {
  1: { kop: 'Zo speel je', delen: [
    ['Parity is een puzzel met getallen. Het doel: maak alle negen getallen op het bord van 3 bij 3 precies gelijk.', 'Verder'],
    ['Eén vakje is altijd gekozen. Veeg om de keuze te verplaatsen, of tik op een vakje ernaast. Op de computer: de pijltjes.', 'Verder'],
    ['Elke keer dat je de keuze verplaatst, krijgt het vakje waar je naartoe gaat er 1 bij.', 'Begrepen'],
  ] },
  [P.ZWART_VANAF]: { kop: 'Zwart en wit', delen: [
    ['De volgende puzzels worden nog lastiger: er zijn nu witte en zwarte vakjes.', 'Verder'],
    ['Stap je op een wit vakje, dan gaat het getal 1 omhoog. Stap je op een zwart vakje, dan gaat het juist 1 omlaag.', 'Daar gaan we'],
  ] },
}

// potje.js: hoe ver je bent ({ gehaald }) en welke uitleg je al zag
const voortgang = maakPotje(OPSLAG, { uitpakken: j => P.leesVoortgang(JSON.stringify(j)) })
const gezien = maakPotje(UITLEG_GEZIEN, { geldig: Array.isArray })
const lees = () => voortgang.lees() || 0
const bewaar = gehaald => voortgang.bewaar({ gehaald })
const uitlegGezien = () => gezien.lees() || []
function zetUitlegGezien(n) { const a = uitlegGezien(); if (!a.includes(n)) a.push(n); gezien.bewaar(a) }

const sterrenPotje = maakPotje(OPSLAG + '_sterren', { geldig: o => !!o && typeof o === 'object' && !Array.isArray(o) })   // { levelnummer: 1 tot 3 }
const MUZIEK = { denken: 64 * 60 / 72 }   // tests/gen/rustige_muziek.py

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🟰 Parity' // STUDIO-TITEL

  inhoud.innerHTML = `<style>
    .par{position:absolute;inset:0;background:#1a0a2e;color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;padding:58px 12px 16px;box-sizing:border-box;gap:12px;overflow:hidden}
    .par-kop{display:flex;gap:8px;align-items:stretch;width:100%;max-width:460px}
    .par-vak{flex:1;background:#2d1450;border-radius:12px;padding:6px 10px;display:flex;flex-direction:column;justify-content:center;min-width:0}
    .par-vak b{font-size:20px;line-height:1.15;font-variant-numeric:tabular-nums}
    .par-vak small{font-size:13px;color:#c084fc;font-weight:700}
    .par-knop{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:22px;min-width:52px;min-height:52px;padding:0 10px}
    .par-knop.tekst{font-size:15px}
    .par-bord{position:relative;display:grid;grid-template-columns:repeat(3,1fr);background:#2d1450;border-radius:16px;flex:none;box-sizing:border-box}
    .par-cel{position:relative;border:0;border-radius:14px;font:inherit;font-weight:900;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;background:#f3e8ff;color:#4c1d95;transition:background .15s,color .15s;padding:0}
    .par-cel.zwart{background:#0b0416;color:#e9d5ff;box-shadow:inset 0 0 0 2px #3b1d63}
    .par-cel.gekozen{background:#fde68a;color:#78350f}
    .par-cel.zwart.gekozen{background:#3f2a00;color:#fde68a}
    .par-cel.tel{animation:par-tel .18s ease}
    @keyframes par-tel{50%{scale:1.08}}
    .par-ring{position:absolute;border:5px solid #fff;border-radius:18px;pointer-events:none;transition:transform .1s ease-out;box-sizing:border-box}
    .par-bord.klaar .par-cel{background:#86efac;color:#14532d}
    .par-bord.klaar .par-ring{opacity:0}
    .par-bord.nee{animation:par-nee .25s ease}
    @keyframes par-nee{25%{translate:-6px 0}75%{translate:6px 0}}
    @media (prefers-reduced-motion:reduce){.par-ring{transition:none}.par-cel.tel,.par-bord.nee{animation:none}}
    .par-hint{border:0;border-radius:12px;background:#3b1d63;color:#fff;font:inherit;font-weight:800;font-size:16px;min-height:44px;padding:0 22px}
    .par-cel.wijs{animation:par-wijs .7s ease 4}
    @keyframes par-wijs{50%{background:#4ade80;color:#14532d;scale:1.06}}
    .par-sterren{font-size:44px;line-height:1;letter-spacing:4px;color:#fde047}
    .par-sterren i{font-style:normal;color:#5b3a86}
    .par-levels small{display:block;font-size:10px;line-height:1;color:#fde047;letter-spacing:1px}
    .par-levels .nu small{color:#a16207}
    .par-tip{opacity:.75;font-size:14px;text-align:center;max-width:460px}
    .par-laag{position:absolute;inset:0;background:#1a0a2e;display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;padding:24px;text-align:center;z-index:5;overflow:auto;box-sizing:border-box}
    .par-laag>:first-child{margin-top:auto}.par-laag>:last-child{margin-bottom:auto}
    .par-laag h2{margin:0;font-size:26px}
    .par-laag p{margin:0;opacity:.9;max-width:440px;line-height:1.45;white-space:pre-line}
    .par-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    .par-laag .par-knop{font-size:17px;padding:0 20px}
    .par-extra{width:100%;display:flex;justify-content:center}
    .par-levels{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:100%;max-width:400px;max-height:52vh;overflow-y:auto;touch-action:pan-y;padding:2px;box-sizing:border-box}
    .par-levels button{min-height:48px;border:0;border-radius:10px;font:inherit;font-weight:800;font-size:16px;background:#3b1d63;color:#fff}
    .par-levels button.gehaald{background:#8b3fd1}
    .par-levels button.nu{background:#fde68a;color:#78350f}
    .par-levels button:disabled{opacity:.35}
  </style>
  <div class="par">
    <div class="par-kop">
      <div class="par-vak"><b class="par-level"></b><small class="par-stappen"></small></div>
      <button type="button" class="par-knop tekst par-kies"></button>
      <button type="button" class="par-knop par-hulp">❓</button>
      <button type="button" class="par-knop par-opnieuw">↻</button>
    </div>
    <div class="par-bord"></div>
    <button type="button" class="par-hint"></button>
    <div class="par-tip"></div>
    <div class="par-laag"><h2></h2><p></p><div class="par-extra"></div><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.par'), bord = doos.querySelector('.par-bord'), laag = doos.querySelector('.par-laag')
  doos.querySelector('.par-kies').textContent = T('Levels')
  doos.querySelector('.par-hulp').setAttribute('aria-label', T('Spelregels'))
  doos.querySelector('.par-opnieuw').setAttribute('aria-label', T('Level opnieuw'))
  doos.querySelector('.par-tip').textContent = T('Elke keer dat je de keuze verplaatst, krijgt het vakje waar je naartoe gaat er 1 bij.')

  let gehaaldTot = lees()
  let spel = P.level(P.volgendLevel(gehaaldTot))
  let gepauzeerd = false, maatPx = 0
  let hulp = 0, spoor = []   // hulp: hoe vaak opnieuw of een hint (voor de sterren); spoor: de stappen tot nu toe
  const UITLEG_TIP = T('Elke keer dat je de keuze verplaatst, krijgt het vakje waar je naartoe gaat er 1 bij.')
  const feest = maakFeest(doos), tip = doos.querySelector('.par-tip')
  doos.querySelector('.par-hint').textContent = '💡 ' + T('Hint')
  maakSpelMuziek({ spel: 'parity', doos, stukken: MUZIEK, luid: 0.16, kies: () => ({ stuk: 'denken' }) })   // heel rustig, op de achtergrond
  const cellen = []
  for (let y = 0; y < P.MAAT; y++) for (let x = 0; x < P.MAAT; x++) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'par-cel'; c.dataset.x = x; c.dataset.y = y
    c.onclick = e => { e.stopPropagation(); tik(x, y) }
    bord.appendChild(c); cellen.push(c)
  }
  const ring = document.createElement('div'); ring.className = 'par-ring'; bord.appendChild(ring)

  // ---- tekenen ----
  function maat(r) {
    maatPx = Math.max(210, Math.floor(Math.min(r.breed - 24, r.hoog - 58 - 16 - 64 - 12 - 40 - 56, 440)))
    const gat = Math.round(maatPx * 0.035)
    Object.assign(bord.style, { width: maatPx + 'px', height: maatPx + 'px', padding: gat + 'px', gap: gat + 'px' })
    const vak = (maatPx - gat * 4) / 3
    for (const c of cellen) c.style.fontSize = Math.round(vak * 0.42) + 'px'
    Object.assign(ring.style, { width: (vak + 10) + 'px', height: (vak + 10) + 'px', left: (gat - 5) + 'px', top: (gat - 5) + 'px' })
    teken()
  }
  function teken() {
    const gat = Math.round(maatPx * 0.035), vak = (maatPx - gat * 4) / 3
    for (const c of cellen) {
      const x = +c.dataset.x, y = +c.dataset.y
      c.textContent = P.waarde(spel, x, y)
      c.classList.toggle('zwart', P.isZwart(spel, x, y))
      c.classList.toggle('gekozen', spel.x === x && spel.y === y)
      c.setAttribute('aria-label', P.waarde(spel, x, y) + (P.isZwart(spel, x, y) ? ' ●' : ''))
    }
    ring.style.transform = `translate(${spel.x * (vak + gat)}px,${spel.y * (vak + gat)}px)`
    bord.classList.toggle('klaar', P.gehaald(spel))
    doos.querySelector('.par-level').textContent = T('Level {n}/{t}', { n: spel.nummer, t: P.AANTAL })
    doos.querySelector('.par-stappen').textContent = T('Stappen {n}', { n: spel.stappen })
  }

  // ---- lagen ----
  // spellaag.js: knoppen [tekst, doe]; extra = de levels (in .par-extra)
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'par-knop', extra: '.par-extra' })
  const toonLaag = (kop, tekst, knoppen, extra) => spellaag.toon(kop, tekst, knoppen, { extra })
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()

  function toonUitleg(n, klaar) {
    const u = UITLEG[n]
    if (!u || uitlegGezien().includes(n)) return klaar()
    let i = 0
    const volgende = () => {
      if (i >= u.delen.length) { zetUitlegGezien(n); sluitLaag(); return klaar() }
      const [tekst, knop] = u.delen[i++]
      toonLaag(T(u.kop), T(tekst), [[T(knop), volgende]])
    }
    volgende()
  }
  function begin(n) {
    // hetzelfde level opnieuw terwijl je bezig was: dat telt mee voor de sterren
    hulp = n === spel.nummer && !P.gehaald(spel) ? hulp + (spel.stappen ? 1 : 0) : 0
    spel = P.level(n); spoor = []; tip.textContent = UITLEG_TIP
    sluitLaag(); teken()
    toonUitleg(n, () => {})
  }
  function toonLevels() {
    const raster = document.createElement('div'); raster.className = 'par-levels'
    const alSterren = sterrenPotje.lees() || {}
    for (let n = 1; n <= P.AANTAL; n++) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = n
      if (alSterren[n]) { const s = document.createElement('small'); s.textContent = '★'.repeat(alSterren[n]); b.append(s) }
      if (n <= gehaaldTot) b.className = 'gehaald'
      if (n === spel.nummer) b.className = 'nu'
      b.disabled = n > P.volgendLevel(gehaaldTot)
      b.onclick = e => { e.stopPropagation(); kaartGeluid.tik(); begin(n) }
      raster.appendChild(b)
    }
    toonLaag(T('Kies een level'), '', [[T('Terug naar het spel'), sluitLaag]], raster)
    const nu = raster.querySelector('.nu'); if (nu) raster.scrollTop = Math.max(0, nu.offsetTop - raster.clientHeight / 2)
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Veeg naar links, rechts, omhoog of omlaag, of tik op een vakje ernaast, om de keuze (het vakje met de rand) te verplaatsen. Op de computer: de pijltjes of W, A, S en D.'),
      T('Het vakje waar je naartoe gaat, krijgt er 1 bij. Maak alle negen getallen gelijk om het level te halen.'),
      T('Vanaf level 51 zijn er ook zwarte vakjes: stap je daarop, dan gaat er juist 1 af.'),
      T('Zit je vast? 💡 Hint laat het volgende vakje zien. Kan het niet meer, dan zet hij je terug naar waar het nog wel kon.'),
      T('3 sterren: in één keer, zonder hint. 2 sterren: met één of twee keer opnieuw of een hint. Anders 1 ster.'),
      T('Vast? Met ↻ begin je het level opnieuw. Met Levels kies je een level dat je al gehaald hebt.'),
      T(MUZIEKREGEL),
      T('Gebaseerd op Parity van Abe Fehr (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug naar het spel'), sluitLaag]])
  }

  // ---- een stap ----
  function nee() { bord.classList.remove('nee'); void bord.offsetWidth; bord.classList.add('nee'); tril(8) }
  function doe(na) {
    if (na === spel) return nee()
    spoor.push(spel); spel = na
    for (const c of cellen) c.classList.remove('wijs')
    const l = spel.laatste, c = cellen[l.y * P.MAAT + l.x]
    c.classList.remove('tel'); void c.offsetWidth; c.classList.add('tel')
    // een toon: hoe hoger het getal, hoe hoger de toon (zoals in het origineel)
    toon(330 * Math.pow(2, Math.max(-12, Math.min(24, l.waarde)) / 12), 0.12, { luid: 0.05, type: 'triangle' })
    teken()
    if (P.gehaald(spel)) gehaald()
  }
  // 💡 (30 dec 2026): het volgende vakje op de kortste weg. Kan het niet meer (een getal is al te hoog), dan terug naar waar het nog kon.
  function geefHint() {
    if (gepauzeerd || laagOpen() || P.gehaald(spel)) return
    ontgrendel()
    let weg = P.oplossing(spel), terug = 0
    while (!weg && spoor.length) { spel = spoor.pop(); terug++; weg = P.oplossing(spel) }
    if (!weg) return
    hulp++; teken()
    tip.textContent = terug > 1 ? T('Zo kwam je er niet meer uit. Ik heb je {n} stappen teruggezet.', { n: terug }) : terug ? T('Zo kwam je er niet meer uit. Ik heb je 1 stap teruggezet.') : T('Ga naar het vakje dat knippert.')
    const v = P.RICHTINGEN[weg[0]], c = cellen[(spel.y + v.y) * P.MAAT + spel.x + v.x]
    c.classList.remove('wijs'); void c.offsetWidth; c.classList.add('wijs'); kaartGeluid.pop(); tril(10)
  }
  function stap(r) { if (!gepauzeerd && !laagOpen() && !P.gehaald(spel)) { ontgrendel(); doe(P.stap(spel, r)) } }
  function tik(x, y) {
    if (gepauzeerd || laagOpen() || P.gehaald(spel)) return
    ontgrendel()
    if (x === spel.x && y === spel.y) return
    doe(P.naar(spel, x, y))
  }
  function gehaald() {
    const n = spel.nummer, ster = P.sterren(hulp), al = sterrenPotje.lees() || {}
    if (ster > (al[n] || 0)) sterrenPotje.bewaar({ ...al, [n]: ster })
    const sterEl = document.createElement('div'); sterEl.className = 'par-sterren'; sterEl.setAttribute('aria-label', ster + ' / 3'); sterEl.innerHTML = '★'.repeat(ster) + '<i>' + '★'.repeat(3 - ster) + '</i>'
    feest({ n: ster * 25 })
    if (n > gehaaldTot) {
      gehaaldTot = n; bewaar(n)
      if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(n)   // het hoogste level naar het scorebord
    }
    kaartGeluid.win(); tril([40, 40, 80])
    setTimeout(() => {
      if (n >= P.AANTAL) return toonLaag(T('Je hebt alle 100 levels gehaald! 🏆'), T('Je bent een echte puzzelaar. Speel gerust een level nog een keer.'), [[T('Levels'), toonLevels]])
      toonLaag(T('Level {n} gehaald! 🎉', { n }), T('In {n} stappen.', { n: spel.stappen }), [[T('Volgend level'), () => begin(n + 1)], ['↻ ' + T('Level opnieuw'), () => begin(n)]], sterEl)
    }, 600)
  }

  // ---- besturen ----
  const TOETS = { ArrowUp: 'boven', ArrowRight: 'rechts', ArrowDown: 'onder', ArrowLeft: 'links', w: 'boven', d: 'rechts', s: 'onder', a: 'links', W: 'boven', D: 'rechts', S: 'onder', A: 'links' }
  const toets = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (laagOpen() && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { laag.querySelector('.rij button')?.click(); e.preventDefault(); return }
    if ((e.key === 'h' || e.key === 'H') && !laagOpen()) { geefHint(); return }
    if ((e.key === 'r' || e.key === 'R') && !laagOpen()) { begin(spel.nummer); return }
    const r = TOETS[e.key]
    if (r) { e.preventDefault(); if (!e.repeat) stap(r) }
  }
  window.addEventListener('keydown', toets)
  let veeg = null
  doos.addEventListener('pointerdown', e => { if (e.target.closest('.par-kop, .par-laag, .par-hint')) return; veeg = { x: e.clientX, y: e.clientY, id: e.pointerId } })
  doos.addEventListener('pointerup', e => {
    if (!veeg || e.pointerId !== veeg.id) return
    const dx = e.clientX - veeg.x, dy = e.clientY - veeg.y
    veeg = null
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    veegde = true; setTimeout(() => { veegde = false }, 0)
    stap(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'rechts' : 'links') : (dy > 0 ? 'onder' : 'boven'))
  })
  let veegde = false
  // na een veeg op een vakje komt er ook een klik: die telt niet als tik
  bord.addEventListener('click', e => { if (veegde) { e.stopPropagation(); e.preventDefault() } }, true)
  doos.addEventListener('pointercancel', () => { veeg = null })
  doos.querySelector('.par-kies').onclick = e => { e.stopPropagation(); toonLevels() }
  doos.querySelector('.par-hint').onclick = e => { e.stopPropagation(); geefHint() }
  doos.querySelector('.par-hulp').onclick = e => { e.stopPropagation(); toonRegels() }
  doos.querySelector('.par-opnieuw').onclick = e => { e.stopPropagation(); kaartGeluid.schud(); begin(spel.nummer) }
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)
  // canvasmaat.js: het bord groeit mee met het scherm
  const volger = volgMaat(doos, maat)
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); volger.stop()
    window.removeEventListener('keydown', toets); window.removeEventListener('fibro-spel-pauze', pauze)
  }, 1000)

  toonUitleg(spel.nummer, () => {})
  // voor de browsertest
  window.__parity = { hulp: () => hulp, hint: geefHint, P, spel: () => spel, gehaald: () => gehaaldTot, begin }
}
