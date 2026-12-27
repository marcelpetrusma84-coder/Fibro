// geomonsfeer.js (v4, 12 dec 2026, Marcel) - de sfeer op de Geomon-radar: leven, dag en nacht, en het weer.
//
// In gewone woorden: een bewegende laag bovenop de getekende wereld (geomonradarscherm.js). Daarop:
//   - leven: vogeltjes die overvliegen, eendjes op het water, vlinders in parken en tuinen, wolkenschaduwen die drijven
//   - dag en nacht naar de echte tijd: de stand van de zon op jouw plek (zonHoogte). Overdag gewoon licht, rond zonsop- en
//     ondergang een oranje gloed, 's nachts donker met verlichte ramen en lantaarnpalen langs de straat
//   - het weer zoals het buiten echt is (KNMI, haalWeer): zon (glinsteringen op het water), bewolkt (meer en
//     donkerdere wolken), mist, regen, sneeuw en onweer (regen met af en toe een flits)
// De wereld zelf verandert niet: dit is alleen een laag erover. De laag draait mee met de wereld (hij zit in dezelfde laag).
// v3 (11 dec 2026): het weer (regen, sneeuw, mist, onweer) kan op een eigen doek dat NIET meedraait (weerDoek): dan valt
// de neerslag altijd van boven naar beneden over het scherm, waar je ook heen kijkt. De wind blaast hem een beetje
// scheef, gedraaid met het scherm mee (s.zet({ hoek })).
// Zonder beweging (prefers-reduced-motion) of als de radar dicht is: geen animatie, alleen het licht van het dagdeel.
// v5 (16 dec 2026, Marcel: "geomon kan zwaar zijn voor sommige telefoons, zoals de radar"): lichter, zonder dat het er
// anders uitziet. Wolkenschaduwen en mist zijn kant-en-klare zachte vlekjes (één keer gemaakt, daarna alleen drawImage)
// in plaats van elk beeld nieuwe verlopen uit te rekenen. Draaien (het kompas, tientallen keren per seconde) rekent niets
// meer opnieuw uit. En de laag let op zichzelf: duurt een beeld te lang (een zwakke telefoon), dan tekent hij minder vaak
// (20 of 12 keer per seconde) en met minder regen en sneeuw (zuinigStap; maakSfeer(.., { licht: true }) begint meteen zuinig).
// v4: het weer komt van het KNMI (zie "het weer" hieronder). Je plek gaat nergens heen: dit toestel kiest zelf het
// dichtstbijzijnde weerstation. Bron: KNMI (CC BY 4.0).
//
//   zonHoogte(datum, lat, lon) -> graden boven de horizon (onder nul = de zon is onder)
//   dagdeel(hoogte) -> { naam: 'dag'|'schemer'|'nacht', nacht: 0..1, gloed: 0..1 }
//   weerVanStation(station) -> 'zon' | 'bewolkt' | 'mist' | 'regen' | 'sneeuw' | 'onweer' (een KNMI-meting)
//   sfeerWeer(station) -> { weer, wolken (%), wind (km/u), richting (graden) }
//   haalWeer(lat, lon, { fetch, opslag, nu, pas, ophalen }) -> { weer, wolken, wind, richting } of null
//   const s = maakSfeer(canvas, { nu, beweging, weerDoek })   s.zet({ n, plekken, weer, pos, hoek })   s.stop()

import { maakWeerOphaler, dichtstbij, afstandKm, weerBeeld, VERS_MS } from './weerwidget.js?v=3'

export const WEER_BRON = 'Bron: KNMI'
export const WEER_LINK = 'https://dataplatform.knmi.nl/'
const DATA = 'fibro_weerdata'                       // hetzelfde lijstje als de weer-widget
const NOG_GOED = 2 * 60 * 60e3                     // lukt ophalen niet: het laatste lijstje tot 2 uur oud
export const MAX_KM = 50                            // verder van een KNMI-station: geen weer
export const BEELD_MS = 1000 / 30                 // hooguit 30 beelden per seconde (batterij)
// v5: zuiniger op een zwakke telefoon. stap 0 = 30 beelden per seconde, 1 = 20, 2 = 12 (en de helft van de regen en sneeuw).
export const ZUINIG_MS = [1000 / 30, 1000 / 20, 1000 / 12]
// Hoe zuinig, uit hoe lang een beeld gemiddeld duurt (ms): boven 8 ms een stapje zuiniger, onder 3 ms weer een stapje terug
export function zuinigStap(stap, gemiddeld) {
  if (gemiddeld > 8 && stap < 2) return stap + 1
  if (gemiddeld < 3 && stap > 0) return stap - 1
  return stap
}

// ---- de zon ----
// Een eenvoudige berekening (NOAA): goed tot op een halve graad, genoeg voor licht en donker.
export function zonHoogte(datum, lat, lon) {
  const r = Math.PI / 180
  const jd = datum.getTime() / 86400000 + 2440587.5, n = jd - 2451545.0
  const L = (280.46 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * r
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r
  const eps = (23.439 - 0.0000004 * n) * r
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam))
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam))
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24
  const ha = ((gmst * 15 + lon) * r - ra)
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r
}

// Hoe donker en hoe oranje: nacht 0 (dag) .. 1 (diep in de nacht); gloed 1 rond zonsondergang
export function dagdeel(h) {
  const nacht = Math.max(0, Math.min(1, (2 - h) / 10))               // vanaf 2 graden boven de horizon tot 8 graden eronder
  const gloed = Math.max(0, 1 - Math.abs(h - 1) / 7)                  // het meest oranje vlak rond de horizon
  return { naam: h > 6 ? 'dag' : h > -6 ? 'schemer' : 'nacht', nacht, gloed }
}

// ---- het weer ----
// v4 (12 dec 2026, Marcel: "knmi gebruiken voor geomon"): het weer komt van het KNMI, net als de weer-widget
// (weerwidget.js + edge function weer-ophalen). De server geeft de metingen van alle KNMI-weerstations; dit toestel
// kiest zelf het dichtstbijzijnde station. Je plek gaat dus nergens meer heen (vroeger afgerond naar Open-Meteo).
// Het lijstje wordt gedeeld met de weer-widget ('fibro_weerdata') en 10 minuten bewaard; lukt ophalen even niet, dan
// het laatste lijstje (tot 2 uur oud). Ver van een KNMI-station (meer dan 50 km, bijvoorbeeld in het buitenland)
// of niet ingelogd: geen weer (null), dan blijft de radar droog en zonnig.
// Het soort weer uit de meting van het station: eerst ww (WMO 4680, via weerBeeld), anders regen, temperatuur en
// bewolking (n, in achtsten; 9 = de lucht is niet te zien = mist).
export function weerVanStation(st) {
  if (!st) return 'zon'
  const b = weerBeeld(st).tekst
  if (b === 'Onweer') return 'onweer'
  if (b === 'Sneeuw' || b === 'Hagel') return 'sneeuw'
  if (b === 'Regen' || b === 'Buien' || b === 'Motregen' || b === 'IJzel') return 'regen'
  if (b === 'Mist' || st.wolken === 9) return 'mist'
  if (st.wolken != null) return st.wolken >= 5 ? 'bewolkt' : 'zon'
  return 'zon'
}

const WOLKEN_ZONDER = { zon: 20, bewolkt: 80, mist: 100, regen: 95, sneeuw: 90, onweer: 100 }
export function sfeerWeer(st) {
  const weer = weerVanStation(st)
  const n = Number(st?.wolken)
  const wolken = Number.isFinite(n) && st.wolken != null ? Math.round(Math.min(8, Math.max(0, n)) / 8 * 100) : WOLKEN_ZONDER[weer]
  return { weer, wolken, wind: Math.round(Math.max(0, Number(st?.wind) || 0) * 3.6 * 10) / 10, richting: Number(st?.richting) || 0 }
}

async function standaardPas() {
  const { supabase } = await import('./supabase.js?v=95')
  const { data } = await supabase.auth.getSession()
  return data && data.session ? data.session.access_token : null
}

let bezig = null
export async function stationLijst({ ophalen = maakWeerOphaler(standaardPas), opslag = globalThis.localStorage, nu = Date.now() } = {}) {
  let b = null
  try { b = JSON.parse(opslag?.getItem(DATA) || 'null') } catch (e) {}
  if (!b || !Array.isArray(b.stations)) b = null
  if (b && nu - b.tijd < VERS_MS) return b.stations
  bezig ||= Promise.resolve().then(ophalen).finally(() => { bezig = null })
  let r = null
  try { r = await bezig } catch (e) {}
  if (r && Array.isArray(r.stations) && r.stations.length) {
    try { opslag?.setItem(DATA, JSON.stringify({ tijd: r.tijd || nu, stations: r.stations })) } catch (e) {}
    return r.stations
  }
  return b && nu - b.tijd < NOG_GOED ? b.stations : null
}

export async function haalWeer(lat, lon, { fetch: f = globalThis.fetch, opslag = globalThis.localStorage, nu = Date.now(),
  pas = standaardPas, ophalen = null } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  try {
    const stations = await stationLijst({ ophalen: ophalen || maakWeerOphaler(pas, { fetch: f }), opslag, nu })
    const st = stations && dichtstbij(stations, lat, lon)
    if (!st || afstandKm({ lat, lon }, st) > MAX_KM) return null
    return sfeerWeer(st)
  } catch (e) { return null }
}

// ---- de bewegende laag ----
const kans = (a, b) => a + Math.random() * (b - a)
function gloeiBol(kleur, r = 32) {                       // een zacht lichtje (één keer gemaakt, daarna drawImage)
  const c = document.createElement('canvas'); c.width = c.height = r * 2
  const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r)
  g.addColorStop(0, kleur); g.addColorStop(0.25, kleur.replace(/[\d.]+\)$/, '0.55)')); g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2)
  return c
}

// v5: een zacht vlekje (midden vol, naar de rand doorzichtig), één keer gemaakt; met globalAlpha hoe donker
function zachteVlek(rgb, r = 48) {
  const c = document.createElement('canvas'); c.width = c.height = r * 2
  const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r)
  g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
  x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2)
  return c
}

export function maakSfeer(doek, { nu = () => new Date(), beweging = true, weerDoek = null, licht = false } = {}) {
  const ctx = doek.getContext('2d'), wctx = weerDoek ? weerDoek.getContext('2d') : ctx
  let schermHoek = 0                                               // v3: hoe ver het scherm gedraaid is (graden, 0 = noord boven)
  let n = doek.width || 300, plekken = { water: [], groen: [], lampen: [], huizen: [] }, weer = null, pos = null
  let wolken = [], vogels = [], eenden = [], vlinders = [], deeltjes = [], flits = 0, raf = 0, vorige = 0, volgendeVogel = 0
  const lamp = typeof document !== 'undefined' ? gloeiBol('rgba(255,214,140,1)') : null
  const raam = typeof document !== 'undefined' ? gloeiBol('rgba(255,190,90,1)', 24) : null
  const wolkVlek = typeof document !== 'undefined' ? zachteVlek('20,30,50') : null       // v5
  const mistVlek = typeof document !== 'undefined' ? zachteVlek('235,240,245') : null
  let zuinig = licht ? 1 : 0, duur = licht ? 6 : 0                // v5: hoe zuinig (zie zuinigStap) en hoe lang een beeld duurt

  function stand() {
    const h = pos ? zonHoogte(nu(), pos.lat, pos.lon) : 30
    return { h, ...dagdeel(h) }
  }
  function vulAan() {
    const w = weer?.weer || 'zon', wolk = weer ? weer.wolken : 30
    const aantalWolken = Math.round(1 + wolk / 25 + (w === 'regen' || w === 'onweer' ? 2 : 0))
    while (wolken.length < aantalWolken) wolken.push({ x: kans(-0.3, 1.1) * n, y: kans(0, 1) * n, r: kans(0.16, 0.3) * n, vorm: Math.random() })
    wolken.length = Math.min(wolken.length, aantalWolken)
    const s = stand(), dag = s.nacht < 0.6, droog = w !== 'regen' && w !== 'onweer' && w !== 'sneeuw'
    // eendjes: op een paar waterplekken (ook 's nachts, dan slapen ze stil)
    if (eenden.length < Math.min(5, plekken.water.length)) {
      for (const [x, y] of plekken.water.slice(0, 5 - eenden.length)) eenden.push({ x: x + kans(-6, 6), y: y + kans(-6, 6), thuis: [x, y], hoek: kans(0, 6.28), fase: kans(0, 6.28), kleur: Math.random() < 0.5 })
    }
    const wilVlinders = dag && droog ? Math.min(6, plekken.groen.length) : 0
    while (vlinders.length < wilVlinders) { const [x, y] = plekken.groen[Math.floor(Math.random() * plekken.groen.length)]; vlinders.push({ x, y, thuis: [x, y], fase: kans(0, 6.28), kleur: ['#fde047', '#f9a8d4', '#ffffff', '#93c5fd'][Math.floor(Math.random() * 4)] }) }
    vlinders.length = Math.min(vlinders.length, wilVlinders)
    const regen = w === 'regen' ? 90 : w === 'onweer' ? 140 : 0, sneeuw = w === 'sneeuw' ? 110 : 0
    const wil = Math.round((regen || sneeuw) * (zuinig >= 2 ? 0.5 : 1))      // v5: heel zuinig: de helft
    while (deeltjes.length < wil) deeltjes.push({ x: Math.random() * n, y: Math.random() * n, v: kans(0.7, 1.3), z: Math.random() })
    deeltjes.length = Math.min(deeltjes.length, wil)
  }

  function teken(t) {
    const dt = Math.max(0, Math.min(0.1, vorige ? (t - vorige) / 1000 : 0.016)); vorige = t   // v3: nooit terug in de tijd
    const k = n / 600                                              // schaal: alles is gemaakt voor een doek van 600 px
    const s = stand(), w = weer?.weer || 'zon', wind = (weer?.wind || 8) / 3.6, wr = ((weer?.richting || 240) + 180) * Math.PI / 180
    const wx = Math.sin(wr), wy = -Math.cos(wr)                    // waar de wind heen waait (noord is boven)
    ctx.clearRect(0, 0, n, n)
    if (wctx !== ctx) wctx.clearRect(0, 0, n, n)
    // 1. wolkenschaduwen (overdag), drijven met de wind mee
    const donker = w === 'bewolkt' || w === 'regen' || w === 'onweer' ? 0.2 : w === 'zon' ? 0.09 : 0.13
    for (const c of wolken) {
      c.x += wx * (6 + wind * 2) * k * dt; c.y += wy * (6 + wind * 2) * k * dt
      if (c.x < -c.r * 2 || c.x > n + c.r * 2 || c.y < -c.r * 2 || c.y > n + c.r * 2) { c.x = n / 2 - wx * (n * 0.8 + c.r); c.y = n / 2 - wy * (n * 0.8 + c.r) + kans(-0.4, 0.4) * n; c.x += kans(-0.4, 0.4) * n * Math.abs(wy) }
      if (s.nacht > 0.8) continue
      ctx.globalAlpha = donker * (1 - s.nacht)                    // v5: het kant-en-klare vlekje, niet elk beeld een nieuw verloop
      for (let i = 0; i < 3; i++) {
        const ox = Math.cos(c.vorm * 9 + i * 2.1) * c.r * 0.45, oy = Math.sin(c.vorm * 7 + i * 2.6) * c.r * 0.3, rr = c.r * 0.75
        ctx.drawImage(wolkVlek, c.x + ox - rr, c.y + oy - rr, rr * 2, rr * 2)
      }
      ctx.globalAlpha = 1
    }
    // 2. glinsteringen op het water bij zon
    if (w === 'zon' && s.nacht < 0.3) {
      ctx.fillStyle = 'rgba(255,255,255,.8)'
      for (const [x, y] of plekken.water) {
        const f = Math.sin(t / 400 + x * 0.7 + y * 1.3)
        if (f > 0.85) { const r = 1.6 * k * (f - 0.85) * 6; ctx.fillRect(x - r, y - 0.4 * k, r * 2, 0.8 * k); ctx.fillRect(x - 0.4 * k, y - r, 0.8 * k, r * 2) }
      }
    }
    // 3. eendjes: dobberen en zwemmen rondjes rond hun plekje
    for (const e of eenden) {
      e.fase += dt; if (s.nacht < 0.6) { e.hoek += dt * 0.35; e.x = e.thuis[0] + Math.cos(e.hoek) * 6 * k; e.y = e.thuis[1] + Math.sin(e.hoek) * 4 * k }
      const dob = Math.sin(e.fase * 3) * 0.5 * k, x = e.x, y = e.y + dob, r = 3.6 * k, kijk = Math.cos(e.hoek) > 0 ? -1 : 1
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r * 1.6, r * 0.45, 0, 0, 7); ctx.fill()   // rimpeling
      ctx.fillStyle = e.kleur ? '#7c5a3a' : '#f5f0e6'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, 7); ctx.fill()
      ctx.fillStyle = e.kleur ? '#1f6f4a' : '#f5f0e6'; ctx.beginPath(); ctx.arc(x + kijk * r, y - r * 0.4, r * 0.55, 0, 7); ctx.fill()
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + kijk * r * 1.5 - (kijk < 0 ? r * 0.5 : 0), y - r * 0.45, r * 0.5, r * 0.3)
    }
    // 4. vlinders: fladderen rond een plekje in het groen
    for (const v of vlinders) {
      v.fase += dt * 2.2
      const x = v.thuis[0] + Math.sin(v.fase * 0.7) * 9 * k + Math.sin(v.fase * 2.3) * 2 * k, y = v.thuis[1] + Math.cos(v.fase * 0.5) * 7 * k
      const open = Math.abs(Math.sin(v.fase * 9)) * 3 * k + 0.6 * k
      ctx.fillStyle = v.kleur
      ctx.beginPath(); ctx.ellipse(x - open * 0.6, y, open, 2.2 * k, 0, 0, 7); ctx.ellipse(x + open * 0.6, y, open, 2.2 * k, 0, 0, 7); ctx.fill()
      ctx.fillStyle = '#3f3f46'; ctx.fillRect(x - 0.5 * k, y - 2 * k, 1 * k, 4 * k)
    }
    // 5. vogeltjes: af en toe een klein groepje dat overvliegt (overdag, niet bij onweer)
    if (t > volgendeVogel && s.nacht < 0.7 && w !== 'onweer') {
      volgendeVogel = t + kans(7000, 16000)
      const hoek = kans(0, 6.28), dx = Math.cos(hoek), dy = Math.sin(hoek), aantal = 1 + Math.floor(Math.random() * 4)
      for (let i = 0; i < aantal; i++) vogels.push({ x: n / 2 - dx * n * 0.75 + (i % 2 ? 1 : -1) * dy * i * 7 * k - dx * i * 7 * k, y: n / 2 - dy * n * 0.75 - (i % 2 ? 1 : -1) * dx * i * 7 * k - dy * i * 7 * k, dx, dy, fase: kans(0, 6.28), v: kans(55, 75) })
    }
    vogels = vogels.filter(b => b.x > -n * 0.8 && b.x < n * 1.8 && b.y > -n * 0.8 && b.y < n * 1.8)
    for (const b of vogels) {
      b.x += b.dx * b.v * k * dt; b.y += b.dy * b.v * k * dt; b.fase += dt * 10
      const vl = Math.sin(b.fase) * 3.2 * k, sx = b.x + 12 * k, sy = b.y + 16 * k
      for (const [x, y, kl] of [[sx, sy, 'rgba(0,0,0,.18)'], [b.x, b.y, '#2b2b33']]) {   // schaduw op de grond, dan de vogel
        ctx.strokeStyle = kl; ctx.lineWidth = 1.8 * k; ctx.lineCap = 'round'
        const px = -b.dy, py = b.dx
        ctx.beginPath(); ctx.moveTo(x + px * 6 * k - b.dx * 3 * k, y + py * 6 * k - b.dy * 3 * k + vl); ctx.lineTo(x, y); ctx.lineTo(x - px * 6 * k - b.dx * 3 * k, y - py * 6 * k - b.dy * 3 * k + vl); ctx.stroke()
      }
    }
    // 6. dagdeel: oranje gloed rond zonsondergang, donkerblauw in de nacht, en de lichtjes
    if (s.gloed > 0.01 && s.nacht < 0.95) { ctx.fillStyle = 'rgba(255,120,40,' + (0.32 * s.gloed) + ')'; ctx.fillRect(0, 0, n, n) }
    if (s.nacht > 0.01) {
      ctx.fillStyle = 'rgba(10,14,48,' + (0.7 * s.nacht) + ')'; ctx.fillRect(0, 0, n, n)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = s.nacht
      for (const [x, y, b, l, hh] of plekken.huizen) {                              // verlichte ramen: een warme gloed
        if (hh < 0.35) continue                                                     // niet overal is iemand thuis
        const r = Math.max(5, Math.min(b, l) * 0.9) * (0.9 + 0.1 * Math.sin(t / 900 + hh * 20))
        ctx.drawImage(raam, x - r, y - r, r * 2, r * 2)
      }
      for (const [x, y] of plekken.lampen) { const r = 11 * k; ctx.drawImage(lamp, x - r, y - r, r * 2, r * 2) }
      ctx.restore()
      ctx.fillStyle = 'rgba(255,240,200,' + s.nacht + ')'
      for (const [x, y] of plekken.lampen) { ctx.beginPath(); ctx.arc(x, y, 1.1 * k, 0, 7); ctx.fill() }
    }
    // 7. het weer: mist, regen, sneeuw, onweer. Op een eigen doek (weerDoek) draait het niet mee: de neerslag valt dan
    // altijd van boven naar beneden; de wind maakt hem scheef zoals hij over het (gedraaide) scherm waait.
    const swx = wctx === ctx ? wx : Math.sin(wr - schermHoek * Math.PI / 180)
    if (w === 'mist') {
      for (let i = 0; i < 4; i++) {
        const x = (n * (i * 0.33 + t / 90000 * (1 + i * 0.3))) % (n * 1.4) - n * 0.2, y = n * (0.15 + i * 0.23)
        wctx.globalAlpha = 0.45; wctx.drawImage(mistVlek, x - n * 0.45, y - n * 0.45, n * 0.9, n * 0.9); wctx.globalAlpha = 1   // v5
      }
      wctx.fillStyle = 'rgba(235,240,245,.18)'; wctx.fillRect(0, 0, n, n)
    }
    if (w === 'regen' || w === 'onweer') {
      wctx.fillStyle = 'rgba(30,45,75,.2)'; wctx.fillRect(0, 0, n, n)
      wctx.strokeStyle = 'rgba(215,230,255,.85)'; wctx.lineWidth = 1.4 * k; wctx.lineCap = 'round'
      const sx = swx * 0.35, sy = 1
      wctx.beginPath()
      for (const d of deeltjes) {
        d.x += sx * 520 * d.v * k * dt; d.y += sy * 520 * d.v * k * dt
        if (d.y > n + 10 || d.x > n + 10 || d.x < -10) { d.y = -10; d.x = Math.random() * n }
        wctx.moveTo(d.x, d.y); wctx.lineTo(d.x - sx * 16 * k, d.y - sy * 16 * k)
      }
      wctx.stroke()
      if (w === 'onweer') {
        if (flits <= 0 && Math.random() < dt * 0.12) flits = 0.35
        if (flits > 0) { wctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.55, flits * 2) + ')'; wctx.fillRect(0, 0, n, n); flits -= dt }
      }
    }
    if (w === 'sneeuw') {
      wctx.fillStyle = 'rgba(240,246,255,.22)'; wctx.fillRect(0, 0, n, n)          // een laagje sneeuw over alles
      wctx.fillStyle = 'rgba(255,255,255,.9)'
      for (const d of deeltjes) {
        d.y += 32 * d.v * k * dt; d.x += (Math.sin(t / 700 + d.z * 20) * 14 + swx * 10) * k * dt
        if (d.y > n + 4) { d.y = -4; d.x = Math.random() * n }
        if (d.x > n + 4) d.x = -4; if (d.x < -4) d.x = n + 4
        wctx.beginPath(); wctx.arc(d.x, d.y, (1.6 + d.z * 2) * k, 0, 7); wctx.fill()
      }
    }
    doek.dataset.beelden = String((Number(doek.dataset.beelden) || 0) + 1)
    doek.dataset.dagdeel = s.naam; doek.dataset.weer = w
    doek.dataset.leven = [vogels.length, eenden.length, vlinders.length, wolken.length, deeltjes.length].join(',')
    doek.dataset.zuinig = String(zuinig)
  }

  // v2 (5 dec 2026): zuiniger: hooguit 30 keer per seconde tekenen (een telefoon wil 60); op het oog bijna hetzelfde,
  // maar de helft van het werk voor de batterij
  let laatst = 0, getekend = 0
  const stap = t => {
    raf = 0
    if (!doek.isConnected) return
    if ((typeof document === 'undefined' || !document.hidden) && t - laatst >= ZUINIG_MS[zuinig] - 2) {
      laatst = t
      const t0 = performance.now(); teken(t); const d = performance.now() - t0
      duur = duur ? duur * 0.9 + d * 0.1 : d                       // v5: het gemiddelde van de laatste beelden
      if (++getekend % 30 === 0) { const z = zuinigStap(zuinig, duur); if (z !== zuinig) { zuinig = z; vulAan() } }
    }
    if (beweging) raf = requestAnimationFrame(stap)
  }
  return {
    zet(nieuw = {}) {
      // v5: alleen gedraaid (het kompas, heel vaak): niets opnieuw uitrekenen, het volgende beeld neemt de hoek mee
      if (Number.isFinite(nieuw.hoek) && Object.keys(nieuw).length === 1) { schermHoek = nieuw.hoek; return }
      if (nieuw.n && nieuw.n !== n) { const f = nieuw.n / n; n = nieuw.n; for (const a of [...wolken, ...deeltjes, ...vogels]) { a.x *= f; a.y *= f; if (a.r) a.r *= f } }
      if (nieuw.n && doek.width !== n) { doek.width = doek.height = n }
      if (nieuw.n && weerDoek && weerDoek.width !== n) { weerDoek.width = weerDoek.height = n }
      if (Number.isFinite(nieuw.hoek)) schermHoek = nieuw.hoek
      if (nieuw.plekken) { plekken = { water: [], groen: [], lampen: [], huizen: [], ...nieuw.plekken }; eenden = []; vlinders = [] }
      if ('weer' in nieuw) weer = nieuw.weer
      if (nieuw.pos) pos = nieuw.pos
      vulAan()
      if (!raf) { if (beweging && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(stap); else teken(performance.now()) }
    },
    teken: (t = performance.now()) => teken(t),
    stand,
    zuinig: () => zuinig,
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0 },
  }
}
