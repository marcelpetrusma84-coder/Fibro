// vastestap.js (31 dec 2026) - een spel overal even snel. Een spel dat bij elk beeldje één stap doet, loopt op een telefoon
// van 120 Hz twee keer zo snel als op een van 60 Hz (lijst van dusty van Tweakers: Neo Paddle, Flapper, Space Invaders).
//
//   const klok = maakVasteStap()                 // 60 stappen per seconde
//   function lus(nu) {                            // nu: wat requestAnimationFrame meegeeft
//     const n = klok.stappen(nu)                  // 0 (te vroeg), 1, of meer als de telefoon even niet meekon
//     for (let i = 0; i < n && !klaar; i++) stap()
//     if (n) teken()                              // er is niets veranderd bij 0
//     requestAnimationFrame(lus)
//   }
//   klok.opnieuw()                                // na een pauze of bij een nieuw potje: niet inhalen
export function maakVasteStap({ hz = 60, max = 4 } = {}) {
  const stap = 1000 / hz
  let vorig = null, rest = 0
  return {
    stappen(nu) {
      const t = Number.isFinite(nu) ? nu : performance.now()
      if (vorig === null || t < vorig || t - vorig > 1000) { vorig = t; rest = 0; return 1 }   // het begin, of even weg geweest
      rest += t - vorig; vorig = t
      const n = Math.floor((rest + 1.5) / stap)   // 1,5 ms speling: een scherm van 60 Hz is nooit precies op tijd
      if (n > max) { rest = 0; return max }        // te veel gemist: niet alles inhalen
      rest -= n * stap
      return n
    },
    opnieuw() { vorig = null; rest = 0 },
  }
}
