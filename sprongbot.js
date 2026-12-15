// sprongbot.js (v1, 15 dec 2026) - Sprongbot 🤖, de spelregels (zonder scherm). Het scherm: sprongbot-ui.js.
// Gebouwd op de platformmotor (platformmotor.js). Het idee komt van phaser-platformer (remarkablegames, MIT): een
// fabriek met tegels en stekels. De levels, de regels en de tekeningen zijn nieuw en van Stekky.
//
// In gewone woorden:
//   - Vier levels in een fabriek. Pak munten (10 punten), spring op vijanden (50) en ga door de groene deur
//     (100 punten plus een tijdbonus: hoe sneller, hoe meer, tot 120).
//   - Je hebt 3 levens. Stekels, een vijand van opzij of in een put vallen = een leven kwijt, en het level begint
//     opnieuw (de munten van die poging tellen dan niet meer).
//   - Na het laatste level begin je weer bij level 1, in de volgende ronde: alles gaat 12% sneller.
//   - Bouwen (Marcel, 15 dec 2026, zoals het tekenen van tegels in het origineel): met de knop 🧱 staat het spel stil
//     en zet je met een tik een blok neer; tik nog eens op dat blok en het is weer weg (alleen je eigen blokken).
//     De klok voor de tijdbonus loopt door. Bij een nieuw level of een nieuwe poging zijn de blokken weg.
//   nieuwSpel()                       de beginstand
//   stap(spel, dt, invoer)            dt seconden verder; invoer { links, rechts, spring }; geeft het spel terug
//   punten(spel), levelNaam(spel)
//   wisselBouwen(spel), tikBlok(spel, tx, ty) -> 'neer' | 'weg' | ''
//   spel.fase: 'speel' | 'af' (even wachten na een leven kwijt) | 'gehaald' (even wachten na de deur) | 'over'
//   Samen spelen met een vriend (onderaan): nieuwSamen, samenStart, samenStap, samenOntvang, samenStand.
import { leesLevel, maakWereld, stap as motorStap, wisselBlok, nieuweSpeler } from './platformmotor.js?v=1'

export const LEVENS = 3, MUNT = 10, STOMP = 50, DEUR = 100, TIJD_BONUS = 120, RONDE_TEMPO = 0.12, WACHT = 1.1

export const LEVELS = [
  { naam: ["Fabriekshal", "Factory hall"], kaart: [
    "##############################################",
    "#............................................#",
    "#............................................#",
    "#...........................ooo..............#",
    "#............................................#",
    "#....................o.o...#####..oo.........#",
    "#............................................#",
    "#.......o......o.o..#####........----........#",
    "#............................................#",
    "#......---....#####.....................o....#",
    "#.S.........oo............x................D.#",
    "######.....############################...####",
    "######^^^^^############################^^^####",
    "##############################################",
  ] },
  { naam: ["Stekelput", "Spike pit"], kaart: [
    "####################################################",
    "#..................................................#",
    "#..................................................#",
    "#..................................................#",
    "#....................o.............................#",
    "#.........................................o........#",
    "#..............oo...---............................#",
    "#.........................o...........o..###.......#",
    "#.........o...####.......###.......................#",
    "#........---...................o.o...---...........#",
    "#.S.............................x.............x.D..#",
    "#######.......................#####..........#######",
    "#######^^^^^^^^^^^^^^^^^^^^^^^#####^^^^^^^^^^#######",
    "####################################################",
  ] },
  { naam: ["Pijpenzolder", "Pipe loft"], kaart: [
    "########################################################",
    "#......................................................#",
    "#......................................................#",
    "#......................................................#",
    "#......................................................#",
    "#......................................................#",
    "#.............................o........................#",
    "#........o.........................................o...#",
    "#......................o.o.o.---....o.o.............D..#",
    "#.......---........................#####..........####.#",
    "#............--.......#######.................---.####.#",
    "#.S..ooo..........oox.oo..................o.x.oo.x####.#",
    "############....##############....######################",
    "############^^^^##############^^^^######################",
    "########################################################",
  ] },
  { naam: ["Ketelhuis", "Boiler house"], kaart: [
    "##############################################################",
    "#............................................................#",
    "#............................................................#",
    "#............................................................#",
    "#............................................................#",
    "#............................................................#",
    "#.......................o....................................#",
    "#............................................................#",
    "#........oo......o.o..-----...............oo....oo...........#",
    "#............................................................#",
    "#........--.....#####.....--...#####......--...####..........#",
    "#.S...........ooo.x............oo.x..x.............x.^^...D..#",
    "########....#############....############....#################",
    "########^^^^#############^^^^############^^^^#################",
    "##############################################################",
  ] },
]
const GELEZEN = LEVELS.map(l => leesLevel(l.kaart))
export const level = i => GELEZEN[((i % GELEZEN.length) + GELEZEN.length) % GELEZEN.length]

export function nieuwSpel() {
  const spel = { bouwen: false, levelNr: 0, ronde: 0, levens: LEVENS, punten: 0, poging: 0, fase: 'speel', wacht: 0, gebeurt: [] }
  spel.w = maakWereld(level(0), { tempo: 1 })
  return spel
}
export const tempoVan = ronde => 1 + ronde * RONDE_TEMPO
export const punten = spel => spel.punten
export const levelNaam = (spel, taal = 0) => LEVELS[spel.levelNr % LEVELS.length].naam[taal]
export const tijdBonus = sec => Math.max(0, Math.round(TIJD_BONUS - sec * 2))

export function wisselBouwen(spel) {
  if (!spel || spel.fase !== 'speel') return false
  spel.bouwen = !spel.bouwen
  return spel.bouwen
}
export function tikBlok(spel, tx, ty) {
  if (!spel || !spel.bouwen || spel.fase !== 'speel') return ''
  return wisselBlok(spel.w, tx, ty)
}

function opnieuw(spel) {
  spel.bouwen = false
  spel.w = maakWereld(level(spel.levelNr), { tempo: tempoVan(spel.ronde) })
  spel.poging = 0; spel.fase = 'speel'
}

export function stap(spel, dt, invoer = {}) {
  if (!spel) return spel
  spel.gebeurt = []
  if (spel.fase === 'over') return spel
  if (spel.fase !== 'speel') {
    spel.wacht -= Math.max(0, Number(dt) || 0)
    if (spel.wacht > 0) return spel
    if (spel.fase === 'gehaald') {
      spel.levelNr++
      if (spel.levelNr >= LEVELS.length) { spel.levelNr = 0; spel.ronde++ }
    }
    opnieuw(spel)
    spel.gebeurt.push('begin')
    return spel
  }
  if (spel.bouwen) { spel.w.tijd += Math.max(0, Math.min(0.05, Number(dt) || 0)); return spel }   // stil, de klok loopt
  const w = motorStap(spel.w, dt, invoer)
  for (const g of w.gebeurt) {
    if (g === 'munt') spel.poging += MUNT
    if (g === 'stomp') spel.poging += STOMP
    spel.gebeurt.push(g)
  }
  if (w.klaar) {
    const bonus = tijdBonus(w.tijd)
    spel.punten += spel.poging + DEUR + bonus
    spel.bonus = bonus
    spel.poging = 0; spel.fase = 'gehaald'; spel.wacht = WACHT
  } else if (w.dood) {
    spel.levens--
    spel.poging = 0
    if (spel.levens <= 0) { spel.fase = 'over'; spel.gebeurt.push('over') }
    else { spel.fase = 'af'; spel.wacht = WACHT }
  }
  return spel
}
// de punten die je nu ziet (ook de munten van deze poging)
export const zichtbarePunten = spel => spel.punten + (spel.fase === 'speel' ? spel.poging : 0)

// ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Samen spelen met een vriend in de chat (Marcel, 15 dec 2026). Ieder heeft zijn eigen robot op zijn eigen telefoon;
// jullie zitten in hetzelfde level en helpen elkaar.
//   - Munten, vijanden en blokken zijn van jullie samen: pakt de een een munt, dan is hij bij de ander ook weg.
//   - De punten en de 3 levens zijn ook samen. Val je af, dan begin je opnieuw bij het begin van het level (een leven
//     minder); de ander speelt gewoon door.
//   - Het level is gehaald als jullie ALLEBEI bij de deur staan (wie er eerst is, wacht).
//   - De uitnodiger (host) houdt de stand bij: punten, levens, welk level, en waar de vijanden lopen.
//   - Bouwen zet het spel niet stil (de ander speelt door): alleen jouw robot staat even stil.
// Berichten (spelnet.js): 'p' (snel, de stand van je robot, ~15 per seconde) en zeker: hallo/hoi, start, level, gehaald,
// over, munt, stomp, dood, blok. Elk bericht van een level heeft `lv` (welk level en ronde), zodat oude berichten
// van een vorig level niets doen. De functies zetten wat er verstuurd moet worden in spel.uit.
export const LOS_NA = 6   // seconden zonder bericht = de ander is weg

export const levelSleutel = spel => spel.ronde * 100 + spel.levelNr
export function nieuwSamen({ host = true } = {}) {
  const spel = nieuwSpel()
  spel.fase = 'wacht'
  spel.samen = { host, ander: null, anderKlaar: false, bijDeur: false, ikAf: 0, stil: 0, later: [] }
  spel.uit = []
  return spel
}
function samenLevel(spel) {
  spel.w = maakWereld(level(spel.levelNr), { tempo: tempoVan(spel.ronde) })
  spel.bouwen = false; spel.fase = 'speel'
  spel.samen.bijDeur = false; spel.samen.ikAf = 0
  if (spel.samen.ander) spel.samen.ander.bijDeur = false
}
// alleen de host: een nieuw spel beginnen (ook ↻ Opnieuw spelen)
export function samenStart(spel) {
  if (!spel.samen || !spel.samen.host) return false
  spel.levelNr = 0; spel.ronde = 0; spel.levens = LEVENS; spel.punten = 0
  samenLevel(spel)
  spel.uit.push({ t: 'start' })
  spel.samen.later.push('begin')
  return true
}
const nieuwWeg = (oud, nu) => nu.map((x, i) => (x && !oud[i]) ? i : -1).filter(i => i >= 0)
function afgelopen(spel) {
  spel.fase = 'over'; spel.gebeurt.push('over')
  if (spel.samen.host) spel.uit.push({ t: 'over', pt: spel.punten })
}
function leven(spel) {   // alleen de host telt de levens
  spel.levens--
  if (spel.levens <= 0) afgelopen(spel)
}

export function samenStap(spel, dt, invoer = {}) {
  const sm = spel.samen
  spel.gebeurt = sm.later.splice(0)   // wat er sinds de vorige stap binnenkwam (samenOntvang)
  dt = Math.max(0, Math.min(0.05, Number(dt) || 0))
  sm.stil += dt
  if (sm.ander && sm.stil > LOS_NA && !sm.ander.weg) { sm.ander.weg = true; spel.gebeurt.push('weg') }
  if (spel.fase === 'gehaald') {
    spel.wacht -= dt
    if (spel.wacht <= 0 && sm.host) {
      spel.levelNr++
      if (spel.levelNr >= LEVELS.length) { spel.levelNr = 0; spel.ronde++ }
      samenLevel(spel)
      spel.uit.push({ t: 'level', nr: spel.levelNr, r: spel.ronde })
      spel.gebeurt.push('begin')
    }
    return spel
  }
  if (spel.fase !== 'speel') return spel
  const w = spel.w
  if (sm.ikAf > 0) sm.ikAf = Math.max(0, sm.ikAf - dt)
  const stil = spel.bouwen || sm.ikAf > 0 || sm.bijDeur
  const munten0 = w.munten.map(m => m.weg), vijanden0 = w.vijanden.map(v => v.dood)
  w.klaar = false
  motorStap(w, dt, stil ? {} : invoer)
  const lv = levelSleutel(spel)
  for (const i of nieuwWeg(munten0, w.munten.map(m => m.weg))) { spel.uit.push({ t: 'munt', i, lv }); if (sm.host) spel.punten += MUNT }
  for (const i of nieuwWeg(vijanden0, w.vijanden.map(v => v.dood))) { spel.uit.push({ t: 'stomp', i, lv }); if (sm.host) spel.punten += STOMP }
  for (const g of w.gebeurt) if (g !== 'deur' && g !== 'dood') spel.gebeurt.push(g)
  if (w.klaar && !sm.bijDeur) { sm.bijDeur = true; spel.gebeurt.push('deur') }
  w.klaar = false
  if (w.dood) {
    w.dood = false
    w.speler = nieuweSpeler(w.lv); sm.ikAf = WACHT; sm.bijDeur = false
    spel.gebeurt.push('dood')
    if (sm.host) leven(spel); else spel.uit.push({ t: 'dood', lv })
  }
  // allebei bij de deur: het level is gehaald (de host beslist)
  if (sm.host && spel.fase === 'speel' && sm.bijDeur && sm.ander && sm.ander.bijDeur && sm.ander.lv === lv) {
    const bonus = tijdBonus(w.tijd)
    spel.punten += DEUR + bonus; spel.bonus = bonus
    spel.fase = 'gehaald'; spel.wacht = WACHT
    spel.uit.push({ t: 'gehaald', bonus, pt: spel.punten, lv })
    spel.gebeurt.push('gehaald')
  }
  return spel
}

// De stand van mijn robot (snel bericht). De host stuurt ook de punten, levens en vijanden mee.
export function samenStand(spel) {
  const s = spel.w.speler, sm = spel.samen, r = n => Math.round(n * 100) / 100
  const p = { t: 'p', x: r(s.x), y: r(s.y), vx: r(s.vx), vy: r(s.vy), k: s.kijk, g: s.opGrond ? 1 : 0, af: sm.ikAf > 0 ? 1 : 0,
    d: sm.bijDeur ? 1 : 0, b: spel.bouwen ? 1 : 0, lv: levelSleutel(spel), f: spel.fase }
  if (sm.host) { p.l = spel.levens; p.pt = spel.punten; p.vj = spel.w.vijanden.map(v => [r(v.x), v.vx, v.dood ? 1 : 0]) }
  return p
}

const getal = (n, min, max) => Number.isFinite(Number(n)) && Number(n) >= min && Number(n) <= max
export function samenOntvang(spel, m) {
  const sm = spel.samen
  if (!sm || !m || typeof m !== 'object') return spel
  sm.stil = 0
  if (sm.ander && sm.ander.weg) { sm.ander.weg = false; sm.later.push('terug') }
  const lv = levelSleutel(spel), ditLevel = m.lv === lv, w = spel.w
  switch (m.t) {
    case 'p': {
      if (!getal(m.x, -5, 1000) || !getal(m.y, -50, 1000)) return spel
      sm.ander = { ...(sm.ander || {}), x: +m.x, y: +m.y, vx: +m.vx || 0, vy: +m.vy || 0, kijk: m.k < 0 ? -1 : 1, opGrond: !!m.g,
        af: !!m.af, bijDeur: !!m.d, bouwen: !!m.b, lv: m.lv, weg: false }
      if (!sm.host) {
        if (ditLevel && spel.fase === 'speel') {
          if (getal(m.l, 0, LEVENS)) spel.levens = +m.l
          if (getal(m.pt, 0, 1e9)) spel.punten = +m.pt
          if (Array.isArray(m.vj)) m.vj.slice(0, w.vijanden.length).forEach((x, i) => {
            const v = w.vijanden[i]
            if (!Array.isArray(x)) return
            if (x[2]) v.dood = true
            else if (!v.dood && getal(x[0], 0, w.lv.b)) { v.x = +x[0]; v.vx = x[1] < 0 ? -1 : 1 }
          })
        }
        // nog aan het wachten, maar de host speelt al (bijvoorbeeld na een verbroken verbinding): meedoen
        if ((spel.fase === 'wacht' || spel.fase === 'over') && m.f === 'speel' && getal(m.lv, 0, 1e6)) {
          spel.ronde = Math.floor(m.lv / 100); spel.levelNr = m.lv % 100; samenLevel(spel); sm.later.push('begin')
        }
      }
      break
    }
    case 'hallo':   // de ander is er: zeg 'hoi' terug (dan weet hij dat wij er ook zijn)
      spel.uit.push({ t: 'hoi' })
      if (sm.host && spel.fase === 'speel') spel.uit.push({ t: 'level', nr: spel.levelNr, r: spel.ronde })
      // valt door
    case 'hoi':
      if (!sm.anderKlaar) { sm.anderKlaar = true; sm.later.push('hallo') }
      break
    case 'start':
      if (sm.host) break
      spel.levelNr = 0; spel.ronde = 0; spel.levens = LEVENS; spel.punten = 0
      samenLevel(spel); sm.later.push('begin'); sm.anderKlaar = true
      break
    case 'level':
      if (sm.host || !getal(m.nr, 0, LEVELS.length - 1) || !getal(m.r, 0, 1000)) break
      spel.levelNr = +m.nr; spel.ronde = +m.r; samenLevel(spel); sm.later.push('begin')
      break
    case 'gehaald':
      if (sm.host || !ditLevel) break
      spel.bonus = +m.bonus || 0; if (getal(m.pt, 0, 1e9)) spel.punten = +m.pt
      spel.fase = 'gehaald'; spel.wacht = WACHT; sm.later.push('gehaald')
      break
    case 'over':
      if (sm.host) break
      if (getal(m.pt, 0, 1e9)) spel.punten = +m.pt
      spel.fase = 'over'; sm.later.push('over')
      break
    case 'munt': {
      const mu = ditLevel && w.munten[m.i]
      if (mu && !mu.weg) { mu.weg = true; sm.later.push('muntAnder'); if (sm.host) spel.punten += MUNT }
      break
    }
    case 'stomp': {
      const v = ditLevel && w.vijanden[m.i]
      if (v && !v.dood) { v.dood = true; v.t = 0; sm.later.push('stompAnder'); if (sm.host) spel.punten += STOMP }
      break
    }
    case 'dood':
      if (sm.host && ditLevel && spel.fase === 'speel') { leven(spel); sm.later.push('doodAnder') }
      break
    case 'blok': {
      if (!ditLevel || !getal(m.tx, 0, w.lv.b - 1) || !getal(m.ty, 0, w.lv.h - 1)) break
      const rij = w.lv.rijen[m.ty]
      if (m.wat === 'neer' && rij[m.tx] === '.') { rij[m.tx] = 'B'; sm.later.push('blokAnder') }
      if (m.wat === 'weg' && rij[m.tx] === 'B') { rij[m.tx] = '.'; sm.later.push('blokAnder') }
      break
    }
  }
  return spel
}
// Een blok neerzetten of weghalen, en het de ander laten weten
export function samenTikBlok(spel, tx, ty) {
  const r = tikBlok(spel, tx, ty)
  if (r && spel.samen) { spel.w.blokken = Math.max(0, spel.w.blokken); spel.uit.push({ t: 'blok', tx, ty, wat: r, lv: levelSleutel(spel) }) }
  return r
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
