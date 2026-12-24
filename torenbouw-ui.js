// torenbouw-ui.js - het scherm van Torenbouw 🏗️ (24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon
// (sjabloon-arcade-ui.js) van Stekky Studio. Het spel zelf (de kraan, de verdiepingen, de wolken, de vliegtuigjes, de
// punten en de plaatjes en geluiden) is "Tower Building" van BMQB (MIT) op de spelmotor cooljs van iamkun (ISC): dat
// staat bijna ongewijzigd in vendor/torenbouw/ en assets/torenbouw/ (zie BIBLIOTHEKEN.txt).
//
// Hier: het canvas in Stekky, het start- en eindscherm, ❓ spelregels, ↻ opnieuw, tikken of spatie/Enter/pijltje omlaag
// (een controller via controller.js geeft toetsen), geluid alleen als het ☰-menu het aan heeft staan, trillen, en de
// punten naar je record en het scorebord (solo.nieuweScore).
import { maakTorenspel } from './vendor/torenbouw/spel/index.js?v=1'
import { touchEventHandler } from './vendor/torenbouw/spel/utils.js?v=1'
import * as TB from './torenbouw.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Torenbouw': 'Tower Building', 'verdieping': 'floor', 'Tik!': 'Tap!', 'Start': 'Start', 'Spelregels': 'Rules', 'Opnieuw': 'Play again',
  'Record {n}': 'Best {n}', 'Laden…': 'Loading…', 'Game over': 'Game over', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '{v} verdiepingen · {n} punten': '{v} floors · {n} points', '1 verdieping · {n} punten': '1 floor · {n} points', 'Terug naar het spel': 'Back to the game',
  'Bouw de hoogste toren! Tik op het goede moment om de verdieping te laten vallen.': 'Build the tallest tower! Tap at the right moment to drop the floor.',
  'Tik op het scherm (of druk op de spatiebalk) om de verdieping van de kraan los te laten. Valt hij op de toren, dan is je toren een verdieping hoger.':
    'Tap the screen (or press the space bar) to drop the floor from the crane. If it lands on the tower, your tower is one floor taller.',
  'Precies in het midden is perfect: dan krijg je extra punten, en hoe vaker achter elkaar perfect, hoe meer.':
    'Right in the middle is perfect: you get extra points, and the more perfects in a row, the more.',
  'Mis je de toren of valt de verdieping eraf, dan ben je een hartje kwijt. Na 3 hartjes is het spel voorbij. Hoe hoger de toren, hoe sneller de kraan zwaait.':
    'If you miss the tower or the floor falls off, you lose a heart. After 3 hearts the game is over. The taller the tower, the faster the crane swings.',
  'Gebaseerd op Tower Building van BMQB (MIT-licentie), met de spelmotor cooljs van iamkun (ISC-licentie).':
    'Based on Tower Building by BMQB (MIT licence), with the game engine cooljs by iamkun (ISC licence).',
})

const MAP = new URL('./assets/torenbouw/', import.meta.url).href
const LETTER = "'Bagel Fat One', 'Arial Black', sans-serif"
const magGeluid = () => { try { return localStorage.getItem('fibro_spelgeluid') !== 'uit' } catch (e) { return true } }

export function start({ solo, torenTest } = {}) {   // torenTest: alleen voor de browsertest ({ stil: true }: de kraan hangt stil)
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🏗️ ' + T('Torenbouw') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  if (!document.querySelector('link[data-torenbouw-letter]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lettertypen/bagel-fat-one.css?v=1'; l.dataset.torenbouwLetter = '1'
    document.head.appendChild(l)
  }

  inhoud.innerHTML = `<style>
    .tbw{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;display:flex;align-items:flex-end;justify-content:center;padding-top:58px;box-sizing:border-box}
    .tbw-vak{position:relative;overflow:hidden;background:#f95240}
    .tbw-vak canvas{display:block;touch-action:none}
    .tbw-hulp{position:absolute;left:12px;bottom:14px;width:52px;height:52px;border:0;border-radius:50%;background:#8b3fd1;color:#fff;font-size:24px;z-index:3;box-shadow:0 2px 8px #0006}
    .tbw-laag{position:absolute;inset:0;background:rgba(26,10,46,.82);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;z-index:4;box-sizing:border-box}
    .tbw-laag h2{margin:0;font-size:30px;font-family:${LETTER};font-weight:400;letter-spacing:.02em}
    .tbw-laag p{margin:0;opacity:.92;max-width:420px;line-height:1.45;white-space:pre-line}
    .tbw-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    .tbw-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:18px;min-height:52px;padding:0 24px}
  </style>
  <div class="tbw"><div class="tbw-vak"><canvas id="torenbouwCanvas"></canvas>
    <button type="button" class="tbw-hulp">❓</button>
    <div class="tbw-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div></div>`
  const doos = inhoud.querySelector('.tbw'), vak = doos.querySelector('.tbw-vak'), laag = doos.querySelector('.tbw-laag')
  doos.querySelector('.tbw-hulp').setAttribute('aria-label', T('Spelregels'))

  let spel = null, punten = 0, verdiepingen = 0, voorbij = false, geladen = false, maat = null, wachtOpStart = null

  function toonLaag(kop, tekst, knoppen) {
    laag.querySelector('h2').textContent = kop
    laag.querySelector('p').textContent = tekst
    const rij = laag.querySelector('.rij'); rij.innerHTML = ''
    for (const [label, doe] of knoppen) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tbw-knop'; b.textContent = label
      b.onclick = e => { e.stopPropagation(); doe() }
      rij.appendChild(b)
    }
    laag.style.display = 'flex'
  }
  const sluitLaag = () => { laag.style.display = 'none' }
  const laagOpen = () => laag.style.display === 'flex'

  // Een nieuw spel: de motor van het origineel op ons canvas
  // Hoe groot het speelveld mag zijn. Op de iPhone is het scherm bij het starten soms nog niet op zijn echte maat
  // (de pagina is dan maar een klein stukje hoog): neem dan de hoogte van het venster.
  function ruimte() {
    const r = doos.getBoundingClientRect()
    const breed = r.width > 100 ? r.width : window.innerWidth
    const hoog = r.height > 200 ? r.height : Math.max(r.height, window.innerHeight - Math.max(0, r.top))
    return TB.canvasMaat(breed, hoog - 58)   // bovenin blijft ruimte voor het ☰-menu
  }
  // Het veld passend maken zonder het spel opnieuw te beginnen: het canvas wordt groter of kleiner getoond.
  function pasAan() {
    if (!maat) return
    const nu = ruimte(), f = Math.min(nu.breed / maat.breed, nu.hoog / maat.hoog)
    const b = Math.floor(maat.breed * f), h = Math.floor(maat.hoog * f)
    Object.assign(vak.style, { width: b + 'px', height: h + 'px' })
    const c = vak.querySelector('canvas'); if (c) Object.assign(c.style, { width: b + 'px', height: h + 'px' })
  }
  function maak() {
    if (spel) spel.stop()
    maat = ruimte()
    Object.assign(vak.style, { width: maat.breed + 'px', height: maat.hoog + 'px' })
    // het canvas opnieuw, zodat er geen oude tekening of luisteraar aan zit
    const oud = vak.querySelector('canvas'), canvas = document.createElement('canvas'); canvas.id = 'torenbouwCanvas'
    oud.replaceWith(canvas)
    punten = 0; verdiepingen = 0; voorbij = false; geladen = false
    spel = maakTorenspel({
      width: maat.breed, height: maat.hoog, canvasId: 'torenbouwCanvas', soundOn: true, map: MAP, magGeluid,
      lettertype: LETTER, tekstVerdieping: T('verdieping'), tekstTik: T('Tik!'),
      setGameScore: s => { punten = s },
      setGameSuccess: s => { verdiepingen = s; tril(10) },
      setGameFailed: f => { tril([30, 40, 30]); if (f >= TB.LEVENS) gameOver() },
      ...(torenTest && torenTest.stil ? { hookSpeed: () => 0, landBlockSpeed: () => 0 } : {}),   // de kraan hangt stil: elke verdieping is perfect
    })
    // tikken: alleen als er geen laag over het spel ligt
    const tik = spel.touchStartListener
    spel.touchStartListener = (e) => { if (!laagOpen()) tik(e) }
    for (const k of ['space', 'enter', 'downArrow']) spel.addKeyDownListener(k, () => { if (!laagOpen() && geladen) touchEventHandler(spel) })
    spel.load(() => { spel.init(); geladen = true; if (wachtOpStart) { const f = wachtOpStart; wachtOpStart = null; f() } })
  }
  function begin() {
    sluitLaag()
    const doe = () => { sluitLaag(); kaartGeluid.tik(); spel.start() }
    geladen ? doe() : (wachtOpStart = doe, toonLaag(T('Laden…'), '', []))
  }
  function gameOver() {
    if (voorbij) return
    voorbij = true
    const oud = record()
    if (punten > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(punten)
    const u = TB.uitslag({ punten, verdiepingen, record: oud })
    setTimeout(() => {
      if (!doos.isConnected) return
      toonLaag(u.nieuwRecord ? T('🏆 Nieuw record: {n}!', { n: u.punten }) : T('Game over'),
        (u.verdiepingen === 1 ? T('1 verdieping · {n} punten', { n: u.punten }) : T('{v} verdiepingen · {n} punten', { v: u.verdiepingen, n: u.punten })) + '\n' + T('Record {n}', { n: Math.max(oud, u.punten) }),
        [['↻ ' + T('Opnieuw'), () => { maak(); begin() }]])
    }, 1200)
  }
  function toonRegels() {
    const startKnop = !spel || !spel.getVariable('GAME_START_NOW')
    toonLaag('❓ ' + T('Spelregels'), [
      T('Tik op het scherm (of druk op de spatiebalk) om de verdieping van de kraan los te laten. Valt hij op de toren, dan is je toren een verdieping hoger.'),
      T('Precies in het midden is perfect: dan krijg je extra punten, en hoe vaker achter elkaar perfect, hoe meer.'),
      T('Mis je de toren of valt de verdieping eraf, dan ben je een hartje kwijt. Na 3 hartjes is het spel voorbij. Hoe hoger de toren, hoe sneller de kraan zwaait.'),
      T('Gebaseerd op Tower Building van BMQB (MIT-licentie), met de spelmotor cooljs van iamkun (ISC-licentie).'),
    ].join('\n\n'), [[voorbij ? '↻ ' + T('Opnieuw') : startKnop ? '▶ ' + T('Start') : T('Terug naar het spel'), () => { if (voorbij) { maak(); begin() } else if (startKnop) begin(); else sluitLaag() }]])
  }
  doos.querySelector('.tbw-hulp').onclick = e => { e.stopPropagation(); toonRegels() }
  // Esc of Enter: de knop in de laag
  const toets = e => { if (laagOpen() && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { const b = laag.querySelector('.rij button'); if (b) { b.click(); e.preventDefault() } } }
  window.addEventListener('keydown', toets, true)
  // pauze via het ☰-menu: de motor staat dan ook stil (de klok van het origineel telt de pauze niet mee)
  const pauze = e => { const aan = !!(e.detail && e.detail.aan); if (spel && spel.paused !== aan) spel.togglePaused() }
  window.addEventListener('fibro-spel-pauze', pauze)
  // Verandert de maat van het scherm (draaien, de adresbalk, of de iPhone die pas na het starten zijn echte maat weet)?
  // Is er nog niet gespeeld, dan bouwen we het veld opnieuw op de goede maat (scherp); anders passen we het aan.
  let maatTik = 0
  const opMaat = () => {
    if (!doos.isConnected || !maat) return
    const nu = ruimte()
    if (Math.abs(nu.hoog - maat.hoog) < 4 && Math.abs(nu.breed - maat.breed) < 4) return pasAan()
    const bezig = spel && spel.getVariable('GAME_START_NOW')
    if (!bezig && !voorbij) maak(); else pasAan()
  }
  const kijkMaat = () => { clearTimeout(maatTik); maatTik = setTimeout(opMaat, 120) }
  const kijker = typeof ResizeObserver === 'function' ? new ResizeObserver(kijkMaat) : null
  if (kijker) kijker.observe(doos)
  window.addEventListener('resize', kijkMaat)
  // opruimen als het spel dichtgaat
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); if (spel) spel.stop(); if (kijker) kijker.disconnect(); window.removeEventListener('resize', kijkMaat)
    window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze)
  }, 1000)

  maak()
  // nog een keer kijken als de pagina klaar is met opbouwen (de iPhone)
  requestAnimationFrame(() => requestAnimationFrame(opMaat))
  toonLaag('🏗️ ' + T('Torenbouw'), T('Bouw de hoogste toren! Tik op het goede moment om de verdieping te laten vallen.') + '\n' + T('Record {n}', { n: record() }), [['▶ ' + T('Start'), begin]])
  // voor de browsertest
  window.__torenbouw = { spel: () => spel, punten: () => punten, verdiepingen: () => verdiepingen, voorbij: () => voorbij, geladen: () => geladen }
}
