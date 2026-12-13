// Spelgeluiden voor Black Jack. Web Audio, zonder losse geluidsbestanden.
import { toon, ruis } from './geluidmaker.js?v=2'

export function verliesBom() {
  // Heldere aanslag, warme body en een dalende mineurklank: ook op een telefoon
  // herkenbaar. De drie overlappende tonen geven circa 0,85 s uitklank.
  ruis(.075, { van: 3200, naar: 1100, luid: .045, q: .65 })
  toon(130.81, .38, { type: 'sine', luid: .095, naar: 73.42, aan: .008 })
  for (const [freq, wacht, duur, luid] of [
    [392, 0, .34, .075],
    [311.13, .14, .4, .065],
    [196, .3, .54, .075],
  ]) {
    toon(freq, duur, { type: 'triangle', luid, wacht, aan: .01 })
    toon(freq * 2, duur * .65, { type: 'sine', luid: luid * .22, wacht, aan: .006 })
  }
}

export function nieuweRondeGeluid() {
  [392, 523, 784].forEach((toonhoogte, i) => toon(toonhoogte, .18, {
    type: 'triangle', luid: .055, wacht: i * .085, aan: .008,
  }))
}

export function inzetVensterGeluid() {
  toon(440, .24, { type: 'sine', luid: .035, naar: 660, aan: .012 })
  toon(880, .18, { type: 'triangle', luid: .028, wacht: .12 })
}

export function inzetKeuzeGeluid() {
  toon(740, .12, { type: 'sine', luid: .05, naar: 980, aan: .008 })
  toon(1110, .17, { type: 'triangle', luid: .032, wacht: .09 })
}

export function blijfGeluid() {
  // Een korte sluitklik met een stevige ondertoon: de speler legt zijn keuze vast.
  ruis(.025, { van: 2600, naar: 900, luid: .055, q: .7 })
  toon(145, .14, { type: 'sine', naar: 95, luid: .085, aan: .003 })
  ruis(.035, { van: 1700, naar: 650, luid: .035, q: 1.2, wacht: .065 })
  toon(330, .11, { type: 'triangle', luid: .035, aan: .004, wacht: .055 })
  toon(440, .16, { type: 'sine', luid: .04, aan: .004, wacht: .11 })
}

export function eenentwintigGeluid(variant = 0) {
  // Drie afwisselende, stemloze casino-vieringen: kus, kus + proost, proost.
  const kus = op => {
    toon(220, .075, { type: 'sine', luid: .045, naar: 135, wacht: op, aan: .006 })
    ruis(.11, { van: 1050, naar: 300, luid: .035, q: .8, wacht: op + .035 })
    toon(160, .08, { type: 'sine', luid: .03, naar: 100, wacht: op + .13, aan: .006 })
  }
  const proost = op => {
    // Twee glazen: twee korte boventonen per tik, met een kleine pauze ertussen.
    for (const [verschuiving, basis] of [[0, 1120], [.12, 1290]]) {
      toon(basis, .3, { type: 'sine', luid: .053, wacht: op + verschuiving, aan: .003 })
      toon(basis * 1.49, .2, { type: 'sine', luid: .022, wacht: op + verschuiving, aan: .003 })
    }
  }
  if (variant % 3 !== 2) kus(variant % 3 === 1 ? .35 : .08)
  if (variant % 3 !== 0) proost(.04)
}
