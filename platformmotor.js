// platformmotor.js (v1, 15 dec 2026) - de platformmotor van Stekky: lopen, springen, botsen, stekels, munten, vijanden,
// een deur naar het volgende level en een camera. Gebruikt door Sprongbot (sprongbot.js); bruikbaar voor elk volgend
// platformspel (BOUWSTENEN.md, "Wat nog ontbreekt": de platformmotor).
//
// In gewone woorden:
//   - Een level is gewoon tekst: elke regel is een rij tegels. Zo maak je een nieuw level in een teksteditor:
//       #  muur of vloer            -  plank (je springt er van onderen doorheen en kunt erop staan)
//       ^  stekels (de punt wijst vanzelf van de muur af)
//       o  munt                     x  vijand (loopt heen en weer, draait om bij een muur of een rand)
//       D  de deur (het einde)      S  waar je begint          .  (of spatie) niks
//       B  een blok dat de speler zelf neerzette (vast, zoals een muur; zetBlok / haalBlok)
//     Wie onder uit het level valt, is af.
//   - Alles is rekenen, zonder scherm, zodat het in een Node-test na te lopen is. De eenheid is één tegel.
//   - Fijn springen op een telefoon: je mag nog net springen als je al van een rand af bent (COYOTE), een sprong die je
//     iets te vroeg indrukt telt nog als je landt (BUFFER), en loslaten = minder hoog (KORT).
//   - Dubbel springen (Marcel, 15 dec 2026): in de lucht mag je één keer opnieuw springen (DUBBEL, iets minder hoog);
//     weer op de grond mag het weer. maakWereld(lv, { dubbel: false }) zet het uit.
//   - Het spel leest na elke stap `w.gebeurt` (munt, spring, land, stomp, dood, deur) voor geluid en trillen.
//
//   leesLevel(tekst | regels)              -> level { b, h, rijen, start, munten, vijanden, deur, stekels }
//   maakWereld(level, { tempo })           -> een nieuwe wereld (tempo 1 = gewoon, hoger = alles sneller)
//   stap(w, dt, { links, rechts, spring }) -> dezelfde wereld, dt seconden verder (dt hoogstens 0,05 s)
//   camera(w, breed, hoog)                 -> { x, y } linksboven van wat je ziet (in tegels), binnen het level
//   isVast(level, tx, ty), tegel(level, tx, ty)
//   uitTeSpelen(level, { max })           -> true als je met de echte natuurkunde bij de deur kunt komen (zonder vijanden;
//                                            zoekt met korte stukjes lopen en springen). Voor de test van elk level.
//   magBlok(w, tx, ty) / zetBlok(w, tx, ty) / haalBlok(w, tx, ty) / wisselBlok(w, tx, ty)
//                                          -> zelf een blok neerzetten op een leeg vakje (niet op jezelf, een vijand,
//                                             een munt of de deur) en je eigen blok weer weghalen. Elke wereld heeft
//                                             zijn eigen kopie van de kaart: opnieuw beginnen = de blokken zijn weg.
//
// Het idee (een tegelkaart, stekels als smalle strook, de camera die meeloopt) komt uit phaser-platformer van
// remarkablegames (MIT, Menglin "Mark" Xu); de code hier is nieuw en gebruikt geen Phaser.

export const NATUUR = {
  zwaarte: 38,        // tegels per seconde² naar beneden
  maxVal: 18,         // hoogstens zo snel vallen
  sprong: 14.5,       // beginsnelheid van een sprong (bijna 3 tegels hoog)
  stompSprong: 11,    // opveren na een vijand
  loop: 6.5,          // hoogstens zo snel lopen
  versnel: 60,        // op de grond
  versnelLucht: 34,   // in de lucht
  rem: 55,            // stoppen als je loslaat
  COYOTE: 0.1, BUFFER: 0.13, KORT: 0.5, DUBBEL: 0.85,
  vijandLoop: 2,
}
export const SPELER = { b: 0.68, h: 0.86 }
export const VIJAND = { b: 0.84, h: 0.66 }
const STEKEL = 0.42   // zo dik is de strook van een stekel die je raakt (van de 1 tegel)
const MAX_DT = 0.05, SUB = 1 / 120

export function leesLevel(bron) {
  const regels = (Array.isArray(bron) ? bron : String(bron || '').split('\n')).map(r => r.replace(/\s+$/, ''))
  while (regels.length && !regels[0]) regels.shift()
  while (regels.length && !regels[regels.length - 1]) regels.pop()
  const b = Math.max(1, ...regels.map(r => r.length)), h = Math.max(1, regels.length)
  const rijen = regels.map(r => r.padEnd(b, '.').replace(/ /g, '.').split(''))
  const lv = { b, h, rijen, start: { x: 1.5, y: h - 2 }, munten: [], vijanden: [], deur: null, stekels: [] }
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const c = rijen[y][x]
    if (c === 'S') { lv.start = { x: x + 0.5, y: y + 1 }; rijen[y][x] = '.' }
    else if (c === 'o') { lv.munten.push({ x: x + 0.5, y: y + 0.5 }); rijen[y][x] = '.' }
    else if (c === 'x') { lv.vijanden.push({ x: x + 0.5, y: y + 1 }); rijen[y][x] = '.' }
    else if (c === 'D') { lv.deur = { x: x + 0.5, y: y + 1 }; rijen[y][x] = '.' }
  }
  // stekels: de punt wijst van de muur af (muur onder = omhoog, links = naar rechts, ...)
  const vast = (x, y) => y >= 0 && y < h && x >= 0 && x < b && rijen[y][x] === '#'
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    if (rijen[y][x] !== '^') continue
    let r = 'op'
    if (vast(x, y + 1)) r = 'op'; else if (vast(x - 1, y)) r = 'rechts'; else if (vast(x + 1, y)) r = 'links'; else if (vast(x, y - 1)) r = 'neer'
    const vak = r === 'op' ? [x, y + 1 - STEKEL, 1, STEKEL] : r === 'neer' ? [x, y, 1, STEKEL]
      : r === 'rechts' ? [x, y, STEKEL, 1] : [x + 1 - STEKEL, y, STEKEL, 1]
    lv.stekels.push({ tx: x, ty: y, richting: r, vak: { x: vak[0] + 0.06, y: vak[1] + 0.04, b: vak[2] - 0.12, h: vak[3] - 0.08 } })
  }
  return lv
}

export const tegel = (lv, tx, ty) => (ty < 0 || ty >= lv.h || tx < 0 || tx >= lv.b) ? (ty >= lv.h ? '.' : '#') : lv.rijen[ty][tx]
export const isVast = (lv, tx, ty) => { const c = tegel(lv, tx, ty); return c === '#' || c === 'B' }   // links, rechts en boven = muur; onder = niks

export function maakWereld(lv0, { tempo = 1, dubbel = true } = {}) {
  const lv = { ...lv0, rijen: lv0.rijen.map(r => r.slice()) }   // eigen kopie: blokken neerzetten raakt het level zelf niet
  return {
    lv, tempo, dubbel, blokken: 0, tijd: 0, klaar: false, dood: false, gebeurt: [], munten: lv.munten.map(m => ({ ...m, weg: false })),
    vijanden: lv.vijanden.map(v => ({ x: v.x, y: v.y, vx: -1, dood: false, t: 0 })),
    speler: nieuweSpeler(lv),
  }
}

export const MAX_BLOKKEN = 20
const binnen = (lv, tx, ty) => tx >= 0 && ty >= 0 && tx < lv.b && ty < lv.h
export function magBlok(w, tx, ty) {
  const lv = w.lv
  if (!binnen(lv, tx, ty) || lv.rijen[ty][tx] !== '.' || w.blokken >= MAX_BLOKKEN) return false
  const vak = { x: tx, y: ty, b: 1, h: 1 }
  if (raakt(vak, vakSpeler(w.speler))) return false
  if (w.vijanden.some(v => !v.dood && raakt(vak, vakVijand(v)))) return false
  if (w.munten.some(m => !m.weg && Math.floor(m.x) === tx && Math.floor(m.y) === ty)) return false
  const d = lv.deur
  if (d && Math.floor(d.x) === tx && (ty === Math.floor(d.y) - 1 || ty === Math.floor(d.y) - 2)) return false
  return true
}
export function zetBlok(w, tx, ty) {
  if (!magBlok(w, tx, ty)) return false
  w.lv.rijen[ty][tx] = 'B'; w.blokken++; return true
}
export function haalBlok(w, tx, ty) {
  if (!binnen(w.lv, tx, ty) || w.lv.rijen[ty][tx] !== 'B') return false
  w.lv.rijen[ty][tx] = '.'; w.blokken--; return true
}
// tik op een vakje: is het jouw blok, dan gaat het weg; is het leeg, dan komt er een blok. Geeft 'weg', 'neer' of ''.
export function wisselBlok(w, tx, ty) {
  if (haalBlok(w, tx, ty)) return 'weg'
  return zetBlok(w, tx, ty) ? 'neer' : ''
}

// een speler op de beginplek (ook om opnieuw te beginnen na een val, bij samen spelen)
export const nieuweSpeler = lv => ({ x: lv.start.x, y: lv.start.y, vx: 0, vy: 0, opGrond: true, kijk: 1, coyote: 0, buffer: 0,
  wasSpring: false, kort: false, dubbel: 1, t: 0 })

const raakt = (a, b) => a.x < b.x + b.b && a.x + a.b > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const vakSpeler = s => ({ x: s.x - SPELER.b / 2, y: s.y - SPELER.h, b: SPELER.b, h: SPELER.h })
const vakVijand = v => ({ x: v.x - VIJAND.b / 2, y: v.y - VIJAND.h, b: VIJAND.b, h: VIJAND.h })

// Een vak (x = midden, y = onderkant) door de tegels schuiven, eerst opzij en dan omhoog/omlaag.
function schuif(lv, d, maat, dx, dy) {
  const half = maat.b / 2, eps = 1e-6
  let blokX = false, grond = false, plafond = false
  d.x += dx
  const boven = Math.floor(d.y - maat.h + eps), onder = Math.floor(d.y - eps)
  if (dx > 0) {
    const tx = Math.floor(d.x + half - eps)
    for (let ty = boven; ty <= onder; ty++) if (isVast(lv, tx, ty)) { d.x = tx - half; blokX = true; break }
  } else if (dx < 0) {
    const tx = Math.floor(d.x - half + eps)
    for (let ty = boven; ty <= onder; ty++) if (isVast(lv, tx, ty)) { d.x = tx + 1 + half; blokX = true; break }
  }
  const oudY = d.y
  d.y += dy
  const links = Math.floor(d.x - half + eps), rechts = Math.floor(d.x + half - eps)
  if (dy > 0) {
    // de rij waar je voeten nu in zitten. Niet met eps: bij een heel klein stapje omlaag (een snelle pc, of het restje
    // van een frame) viel de vloer anders weg en ging 'op de grond' steeds aan en uit (15 dec 2026, Marcel: "gek")
    const ty = Math.floor(d.y - 1e-9)
    for (let tx = links; tx <= rechts; tx++) {
      const c = tegel(lv, tx, ty)
      // een plank houdt je alleen tegen als je er van boven op valt
      if (c === '#' || c === 'B' || (c === '-' && oudY <= ty + eps)) { d.y = ty; grond = true; break }   // B: je eigen blokken (15 dec 2026)
    }
  } else if (dy < 0) {
    const ty = Math.floor(d.y - maat.h + eps)
    for (let tx = links; tx <= rechts; tx++) if (isVast(lv, tx, ty)) { d.y = ty + 1 + maat.h; plafond = true; break }
  }
  return { blokX, grond, plafond }
}

function stapSpeler(w, dt, inv) {
  const s = w.speler, N = NATUUR, t = w.tempo
  const richting = (inv.rechts ? 1 : 0) - (inv.links ? 1 : 0)
  const max = N.loop * t
  if (richting) {
    s.kijk = richting
    s.vx += richting * (s.opGrond ? N.versnel : N.versnelLucht) * t * dt
    s.vx = Math.max(-max, Math.min(max, s.vx))
  } else {
    const rem = (s.opGrond ? N.rem : N.rem * 0.4) * t * dt
    s.vx = Math.abs(s.vx) <= rem ? 0 : s.vx - Math.sign(s.vx) * rem
  }
  // springen: indrukken telt even na (buffer), en net van een rand af mag nog (coyote)
  const nieuw = inv.spring && !s.wasSpring
  s.wasSpring = !!inv.spring
  if (nieuw) s.buffer = N.BUFFER
  else s.buffer = Math.max(0, s.buffer - dt)
  s.coyote = s.opGrond ? N.COYOTE : Math.max(0, s.coyote - dt)
  if (s.buffer > 0 && s.coyote > 0) {
    s.vy = -N.sprong * Math.sqrt(t); s.buffer = 0; s.coyote = 0; s.opGrond = false; s.kort = false
    w.gebeurt.push('spring')
  } else if (s.buffer > 0 && nieuw && !s.opGrond && w.dubbel && s.dubbel > 0) {
    // dubbel springen: in de lucht nog één keer
    s.vy = -N.sprong * N.DUBBEL * Math.sqrt(t); s.buffer = 0; s.dubbel = 0; s.kort = false
    w.gebeurt.push('dubbel')
  }
  if (!inv.spring && s.vy < 0 && !s.kort) { s.vy *= N.KORT; s.kort = true }   // loslaten = minder hoog
  s.vy = Math.min(N.maxVal * Math.sqrt(t), s.vy + N.zwaarte * t * dt)
  const wasGrond = s.opGrond
  const r = schuif(w.lv, s, SPELER, s.vx * dt, s.vy * dt)
  if (r.blokX) s.vx = 0
  if (r.plafond) s.vy = 0
  if (r.grond) { s.vy = 0; s.opGrond = true; s.dubbel = 1; if (!wasGrond) w.gebeurt.push('land') }
  else s.opGrond = false
  // nog steeds op de grond als we stilstaan? (schuif ziet dat alleen bij een beetje vallen; dat doet de zwaarte al)
}

function stapVijanden(w, dt) {
  const lv = w.lv
  for (const v of w.vijanden) {
    if (v.dood) { v.t += dt; continue }
    v.t += dt
    const voor = v.x + v.vx * (VIJAND.b / 2 + 0.05)
    const tx = Math.floor(voor), ty = Math.floor(v.y - 0.01), onder = Math.floor(v.y + 0.01)
    const grondVoor = isVast(lv, tx, onder) || tegel(lv, tx, onder) === '-'
    if (isVast(lv, tx, ty) || !grondVoor) v.vx = -v.vx
    v.x += v.vx * NATUUR.vijandLoop * w.tempo * dt
  }
}

function botsingen(w) {
  const s = w.speler, vs = vakSpeler(s)
  if (s.y - SPELER.h > w.lv.h + 0.5) { w.dood = 'val'; return }
  for (const k of w.lv.stekels) if (raakt(vs, k.vak)) { w.dood = 'stekel'; return }
  for (const m of w.munten) {
    if (m.weg) continue
    if (Math.abs(m.x - s.x) < 0.3 + SPELER.b / 2 && Math.abs(m.y - (s.y - SPELER.h / 2)) < 0.3 + SPELER.h / 2) { m.weg = true; w.gebeurt.push('munt') }
  }
  for (const v of w.vijanden) {
    if (v.dood || !raakt(vs, vakVijand(v))) continue
    // erop springen: je valt en je voeten zitten in de bovenste helft van de vijand
    if (s.vy > 0 && s.y <= v.y - VIJAND.h * 0.45) {
      v.dood = true; v.t = 0; s.vy = -NATUURSPRONG(w); s.kort = true; s.dubbel = 1; w.gebeurt.push('stomp')
    } else { w.dood = 'vijand'; return }
  }
  const d = w.lv.deur
  if (d && Math.abs(d.x - s.x) < 0.45 && s.y > d.y - 1.2 && s.y - SPELER.h < d.y) { w.klaar = true; w.gebeurt.push('deur') }
}
const NATUURSPRONG = w => NATUUR.stompSprong * Math.sqrt(w.tempo)

export function stap(w, dt, invoer = {}) {
  if (!w) return w
  w.gebeurt = []
  if (w.klaar || w.dood) return w
  dt = Math.max(0, Math.min(MAX_DT, Number(dt) || 0))
  let rest = dt
  while (rest > 1e-9 && !w.klaar && !w.dood) {
    const d = Math.min(SUB, rest)
    rest -= d; w.tijd += d; w.speler.t += d
    stapSpeler(w, d, invoer)
    stapVijanden(w, d)
    botsingen(w)
  }
  if (w.dood) w.gebeurt.push('dood')
  return w
}

// Wat je ziet: het venster (breed × hoog tegels) rond de speler, iets meer ruimte boven dan onder, binnen het level.
export function camera(w, breed, hoog, { onder = 0.62 } = {}) {
  const s = w.speler, lv = w.lv
  let x = s.x - breed / 2, y = s.y - hoog * onder
  x = breed >= lv.b ? (lv.b - breed) / 2 : Math.max(0, Math.min(lv.b - breed, x))
  y = hoog >= lv.h ? (lv.h - hoog) / 2 : Math.max(0, Math.min(lv.h - hoog, y))
  return { x, y }
}

// Kan een speler (zonder vijanden) bij de deur komen? Zoeken met korte stukjes besturen: lopen (links, stil, rechts),
// springen (niet, kort, half, lang) en hoe lang. Elke plek op de grond waar je komt is een nieuw beginpunt.
export function uitTeSpelen(lv, { max = 5e6, dubbel = true } = {}) {
  if (!lv || !lv.deur) return false
  const begin = maakWereld({ ...lv, vijanden: [] }, { dubbel })
  const kopie = w => ({ ...w, speler: { ...w.speler }, vijanden: [] })
  const sleutel = s => Math.round(s.x * 4) + ',' + Math.round(s.y * 4)
  const acties = []
  for (const r of [-1, 0, 1]) for (const sp of [0, 0.08, 0.2, 0.5]) for (const duur of [0.15, 0.4, 0.8]) acties.push({ r, sp, duur })
  const gezien = new Set([sleutel(begin.speler)]); let rij = [begin], n = 0
  while (rij.length && n < max) {
    const volgende = []
    for (const w0 of rij) for (const a of acties) {
      const w = kopie(w0); let t = 0
      while (t < 3) {
        const inv = { links: a.r < 0 && t < a.duur + 1, rechts: a.r > 0 && t < a.duur + 1, spring: a.sp > 0 && t < a.sp }
        if (t >= a.duur && a.sp === 0 && w.speler.opGrond) break
        stap(w, 1 / 60, inv); t += 1 / 60; n++
        if (w.dood || w.klaar) break
        if (t > a.duur && w.speler.opGrond && t > a.sp + 0.05) break
      }
      if (w.klaar) return true
      if (w.dood || !w.speler.opGrond) continue
      const k = sleutel(w.speler); if (gezien.has(k)) continue
      gezien.add(k); volgende.push(w)
    }
    rij = volgende
  }
  return false
}
