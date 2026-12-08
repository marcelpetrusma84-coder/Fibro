// geluidmaker.js (v2, 5 dec 2026) - de gedeelde geluidmaker voor spellen: piepjes, tonen en ruis met Web Audio.
//
// In gewone woorden:
//   - Alle spellen op een pagina delen één "geluidskaart" (AudioContext). Dat is zuiniger, en een iPhone hoeft het
//     geluid maar één keer open te zetten.
//   - toon: één toon die zacht begint en weer wegsterft (eventueel glijdend naar een andere hoogte).
//   - ruis: een stukje ruis door een filter, voor tikken, kaarten, vleugels en klappen.
//   - Geluid aan of uit gaat vanzelf via het ☰-spelmenu (spelmenu.js): dat draait de volumeknop van elke
//     geluidskaart dicht. Een spel met een eigen aan/uit-knop kijkt daar zelf naar voordat het toon() of ruis() roept.
//   - Geen geluid (oude browser, of de pagina mag nog niet): dan gebeurt er gewoon niets, zonder fout.
//   - v2 (5 dec 2026, Marcel: 'het geluid bij Geomon werkt niet altijd op de iPhone'):
//     * een iPhone zet het geluid op 'interrupted' (na een telefoontje, een melding, de app even weg of het scherm uit).
//       Vroeger zetten we het alleen weer aan bij 'suspended'; nu bij alles behalve 'running' en 'closed'.
//     * bij elke tik op de pagina gaat het geluid vanzelf open (ontgrendel), ook als het spel dat zelf vergat; en als de
//       pagina weer in beeld komt proberen we het opnieuw.
//     * staat de iPhone op stil (het schuifje), dan bleef Web Audio stil. Vanaf iOS 17 mag een pagina zeggen dat haar
//       geluid 'afspelen' is: dat doen we zolang er een spel open is dat dat vraagt (AFSPELEN: Koningsjacht, of een
//       scherm met data-geluid-afspelen, zoals de gevechten en de radar van Geomon). Daarna weer gewoon ('auto').
//
// Gebruik:
//   import { audio, ontgrendel, toon, ruis, ruisBuffer } from './geluidmaker.js?v=1'
//   knop.onclick = () => { ontgrendel(); ... }                       // bij een echte tik (iPhone)
//   toon(880, 0.18, { luid: 0.06 })                                    // hoogte (Hz), duur (s)
//   toon(600, 0.12, { naar: 1200, type: 'square', wacht: 0.1 })       // glijden, golfvorm, iets later
//   ruis(0.05, { van: 3500, naar: 1800, q: 1.5 })                       // bandfilter van 3500 naar 1800 Hz
//   ruis(0.3, { soort: 'lowpass', afnemend: false })                    // gewone ruis door een laagdoorlaatfilter
//   Zelf iets bouwen: const a = audio(); if (a) { ... a.destination ... } en ruisBuffer(a) voor 0,3 s ruis.
// Opties van toon: type ('sine'), luid (0.08), wacht (s, 0), om (vaste tijd van a.currentTime), naar (Hz),
//   aan (opkomen, 0.015 s), start (vertraging vanaf nu, 0.01 s), uitloop (na de duur, 0.02 s).
// Opties van ruis: van (4000), naar (800), luid (0.18), q (0.8), soort ('bandpass'), afnemend (true: de ruis zelf
//   wordt zachter), wacht, om, start (0.01), uitloop (0.02).

let ac = null
let stilGespeeld = false

// De gedeelde geluidskaart (of null). Staat hij stil (iPhone: 'suspended' of 'interrupted'), dan zetten we hem weer aan.
export function audio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!ac && AC) ac = new AC()
    if (ac && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {})
  } catch (e) { return null }
  return ac
}
export const geluidStaat = () => (ac ? ac.state : 'geen')   // voor de tests: 'running' = het geluid staat open

// v2: 'afspelen' (ook als de iPhone op stil staat) zolang zo'n scherm open is
export const AFSPELEN = '.kj, [data-geluid-afspelen]'
export function zetSessie() {
  try {
    const s = typeof navigator !== 'undefined' && navigator.audioSession
    if (!s || typeof document === 'undefined') return
    const wil = document.querySelector(AFSPELEN) ? 'playback' : 'auto'
    if (s.type !== wil) s.type = wil
  } catch (e) {}
}

// Bij een echte tik: het geluid openzetten. Een iPhone wil daarvoor één keer een (stil) geluidje horen.
export function ontgrendel() {
  zetSessie()
  const a = audio(); if (!a) return null
  if (!stilGespeeld) {
    try { const b = a.createBufferSource(); b.buffer = a.createBuffer(1, 1, 22050); b.connect(a.destination); b.start(0); stilGespeeld = true } catch (e) {}
  }
  return a
}

// v2: bij elke tik vanzelf (ook als het spel dat zelf vergat), en als de pagina weer in beeld komt
if (typeof document !== 'undefined') {
  for (const soort of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(soort, () => ontgrendel(), { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ac) audio() })
}

// 0,3 seconde witte ruis, één keer gemaakt (voor wie zelf iets met ruis bouwt)
let ruisBuf = null
export function ruisBuffer(a = audio()) {
  if (!a) return null
  if (ruisBuf && ruisBuf.sampleRate === a.sampleRate) return ruisBuf
  ruisBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.3), a.sampleRate)
  const d = ruisBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return ruisBuf
}

export function toon(freq, duur, { type = 'sine', luid = 0.08, wacht = 0, om, naar, aan = 0.015, start = 0.01, uitloop = 0.02 } = {}) {
  const a = audio(); if (!a) return
  try {
    const t = om ?? (a.currentTime + start + wacht)
    const o = a.createOscillator(), g = a.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    if (naar) o.frequency.exponentialRampToValueAtTime(Math.max(1, naar), t + duur)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(luid, t + aan); g.gain.exponentialRampToValueAtTime(0.0001, t + duur)
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + duur + uitloop)
  } catch (e) {}
}

export function ruis(duur, { van = 4000, naar = 800, luid = 0.18, q = 0.8, soort = 'bandpass', afnemend = true, wacht = 0, om, start = 0.01, uitloop = 0.02 } = {}) {
  const a = audio(); if (!a) return
  try {
    const t = om ?? (a.currentTime + start + wacht)
    const len = Math.max(1, Math.floor(a.sampleRate * duur))
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (afnemend ? 1 - i / len : 1)
    const bron = a.createBufferSource(); bron.buffer = buf
    const f = a.createBiquadFilter(); f.type = soort; f.Q.value = q
    f.frequency.setValueAtTime(van, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, naar), t + duur)
    const g = a.createGain(); g.gain.setValueAtTime(luid, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duur)
    bron.connect(f); f.connect(g); g.connect(a.destination); bron.start(t); bron.stop(t + duur + uitloop)
  } catch (e) {}
}
