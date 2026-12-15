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
import { leesLevel, maakWereld, stap as motorStap, wisselBlok } from './platformmotor.js?v=1'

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

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
