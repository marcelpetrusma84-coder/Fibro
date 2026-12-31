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
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { maakVriendScore } from './vriendscore.js?v=1'
import { maakFeest } from './feestje.js?v=1'
import { schudElement } from './spelgevoel.js?v=1'
import { volgMaat, schermMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Torenbouw': 'Tower Building', 'verdieping': 'floor', 'Tik!': 'Tap!', 'Start': 'Start', 'Spelregels': 'Rules', 'Opnieuw': 'Play again',
  'Record {n}': 'Best {n}', 'Laden…': 'Loading…', 'Game over': 'Game over', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '{v} verdiepingen · {n} punten': '{v} floors · {n} points', '1 verdieping · {n} punten': '1 floor · {n} points', 'Terug naar het spel': 'Back to the game',
  'Jouw hoogste': 'Your tallest', 'Vriend': 'Friend', 'Nog {n} tot {naam}': '{n} to go to {naam}', 'Nog {n} tot je record': '{n} to go to your best',
  'Hoger dan {naam}!': 'Taller than {naam}!', 'Je hoogste toren!': 'Your tallest tower!',
  'De strepen laten zien hoe hoog je vrienden kwamen, en hoe hoog je zelf ooit kwam. Bouw eroverheen!': 'The lines show how high your friends got, and your own tallest tower. Build past them!',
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
    .tbw-nog{position:absolute;right:10px;bottom:18px;max-width:62%;padding:8px 13px;border-radius:999px;background:#1a0a2ecc;font-weight:800;font-size:14px;z-index:3;pointer-events:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .tbw-nog:empty{display:none}
    .tbw-laag{position:absolute;inset:0;background:rgba(26,10,46,.82);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;z-index:4;box-sizing:border-box}
    .tbw-laag h2{margin:0;font-size:30px;font-family:${LETTER};font-weight:400;letter-spacing:.02em}
    .tbw-laag p{margin:0;opacity:.92;max-width:420px;line-height:1.45;white-space:pre-line}
    .tbw-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    .tbw-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:18px;min-height:52px;padding:0 24px}
  </style>
  <div class="tbw"><div class="tbw-vak"><canvas id="torenbouwCanvas"></canvas>
    <button type="button" class="tbw-hulp">❓</button><div class="tbw-nog"></div>
    <div class="tbw-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div></div>`
  const doos = inhoud.querySelector('.tbw'), vak = doos.querySelector('.tbw-vak'), laag = doos.querySelector('.tbw-laag')
  doos.querySelector('.tbw-hulp').setAttribute('aria-label', T('Spelregels'))

  let spel = null, punten = 0, verdiepingen = 0, voorbij = false, geladen = false, maat = null, wachtOpStart = null

  // ---- je vrienden als strepen (30 dec 2026, Marcel): hoe hoog kwamen zij? (vriendscore.js: de hoogste toren per vriend) ----
  const vrienden = maakVriendScore({ spel: 'torenbouw-hoogte' }), feest = maakFeest(vak)
  let strepen = []   // { naam, score, ik }
  const mijnHoogste = () => Number(solo && solo.lees ? solo.lees('hoogte', 0) : 0) || 0
  function zetStrepen(rijen) {
    const ik = Math.max(mijnHoogste(), ...rijen.filter(r => r.ik).map(r => r.score))
    strepen = rijen.filter(r => !r.ik && r.score > 0).map(r => ({ naam: r.naam || T('Vriend'), score: r.score }))
    if (ik > 0) strepen.push({ naam: T('Jouw hoogste'), score: ik, ik: true })
    werkNogBij()
  }
  const haalStrepen = () => { zetStrepen([]); return vrienden.lijst().then(r => { if (doos.isConnected) zetStrepen(r) }) }
  function werkNogBij() {
    const v = spel && spel.getVariable('GAME_START_NOW') && !voorbij ? TB.volgende(strepen, verdiepingen) : null
    doos.querySelector('.tbw-nog').textContent = v ? (v.ik ? T('Nog {n} tot je record', { n: v.score - verdiepingen }) : T('Nog {n} tot {naam}', { n: v.score - verdiepingen, naam: v.naam })) : ''
  }
  function tekenStrepen(c, m) {
    for (const s of strepen) {
      const y = TB.streepY({ doel: s.score, verdiepingen: m.verdiepingen, top: m.top, blok: m.blok, hoog: m.hoog }); if (y === null) continue
      const kleur = s.ik ? '#fde047' : '#ffffff', gr = m.breed * 0.042
      c.save(); c.globalAlpha = s.score <= m.verdiepingen ? 0.35 : 0.95; c.strokeStyle = kleur; c.lineWidth = m.breed * 0.007; c.setLineDash([m.breed * 0.03, m.breed * 0.02])
      c.beginPath(); c.moveTo(0, y); c.lineTo(m.breed, y); c.stroke(); c.setLineDash([])
      c.font = '800 ' + gr + 'px system-ui, sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'left'
      const tekst = (s.ik ? '⭐ ' : '') + s.naam.slice(0, 16) + ' · ' + s.score, b = c.measureText(tekst).width
      c.fillStyle = '#1a0a2ecc'; c.fillRect(0, y - gr * 1.5, b + gr, gr * 1.5); c.fillStyle = kleur; c.fillText(tekst, gr * 0.5, y - gr * 0.2); c.restore()
    }
  }
  // je bent er net overheen: een feestje
  function kijkVoorbij(nu, vorige) {
    const net = strepen.filter(s => s.score < nu && s.score >= vorige)
    if (!net.length) return
    const v = net.find(s => !s.ik) || net[0]
    feest({ n: 45, tekst: v.ik ? T('Je hoogste toren!') : T('Hoger dan {naam}!', { naam: v.naam.slice(0, 16) }) }); kaartGeluid.speciaal()
  }

  // spellaag.js: knoppen [tekst, doe]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'tbw-knop' })
  const toonLaag = (kop, tekst, knoppen) => spellaag.toon(kop, tekst, knoppen)
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()

  // Een nieuw spel: de motor van het origineel op ons canvas
  // Hoe groot het speelveld mag zijn. Op de iPhone is het scherm bij het starten soms nog niet op zijn echte maat
  // (de pagina is dan maar een klein stukje hoog): neem dan de hoogte van het venster (canvasmaat.js, schermMaat).
  function ruimte() {
    const { breed, hoog } = schermMaat(doos, { minBreed: 100, minHoog: 200 })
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
      setGameSuccess: s => { const v = verdiepingen; verdiepingen = s; tril(10); kijkVoorbij(s, v); werkNogBij() },
      tekenErbij: tekenStrepen,
      setGameFailed: f => { tril([30, 40, 30]); schudElement(vak, 7); if (f >= TB.LEVENS) gameOver() },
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
    const doe = () => { sluitLaag(); kaartGeluid.tik(); spel.start(); werkNogBij() }
    geladen ? doe() : (wachtOpStart = doe, toonLaag(T('Laden…'), '', []))
  }
  function gameOver() {
    if (voorbij) return
    voorbij = true; muziek.demp(1500); werkNogBij()
    const oud = record(), dit = spel
    if (verdiepingen > mijnHoogste()) { if (solo && solo.bewaar) solo.bewaar('hoogte', verdiepingen); vrienden.bewaar(verdiepingen).then(haalStrepen) }
    if (punten > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(punten)
    const u = TB.uitslag({ punten, verdiepingen, record: oud })
    setTimeout(() => {
      if (!doos.isConnected || spel !== dit) return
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
      T('De strepen laten zien hoe hoog je vrienden kwamen, en hoe hoog je zelf ooit kwam. Bouw eroverheen!'),
      T(MUZIEKREGEL),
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
  const volger = volgMaat(doos, kijkMaat, { minBreed: 100, minHoog: 200 })   // canvasmaat.js
  // opruimen als het spel dichtgaat
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); if (spel) spel.stop(); volger.stop()
    window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze)
  }, 1000)

  const muziek = maakSpelMuziek({ spel: 'torenbouw', doos, stukken: { kraan: 64 * 60 / 104 }, luid: 0.18, kies: () => ({ stuk: 'kraan', hard: laagOpen() ? 0.6 : 1 }) })   // tests/gen/rustige_muziek.py
  maak(); haalStrepen()
  // nog een keer kijken als de pagina klaar is met opbouwen (de iPhone)
  requestAnimationFrame(() => requestAnimationFrame(opMaat))
  toonLaag('🏗️ ' + T('Torenbouw'), T('Bouw de hoogste toren! Tik op het goede moment om de verdieping te laten vallen.') + '\n' + T('Record {n}', { n: record() }), [['▶ ' + T('Start'), begin]])
  // voor de browsertest
  window.__torenbouw = { strepen: () => strepen, muziek: muziek.staat, spel: () => spel, punten: () => punten, verdiepingen: () => verdiepingen, voorbij: () => voorbij, geladen: () => geladen }
}
