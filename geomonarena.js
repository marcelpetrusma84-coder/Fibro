// geomonarena.js (v2, 1 dec 2026, Marcel) - de COMPUTERSPELER van Geomon Arena (tegen de computer, spel.html).
//
// In gewone woorden: tegen de computer is de computer speler 2. Hij hoort de stand van het spel ('stand', zoals een
// vriend) en stuurt terug wat hij kiest ('actie'): een geomon (een willekeurige soort, op jouw level: makkelijk 2 lager,
// moeilijk 2 hoger) en elke ronde een aanval (computerKeuze uit geomongevecht.js). Ruilen doet de computer niet.
//   export function bot({ stuur, niveau, isDicht }) -> { ontvang(event, payload), stop() }
import * as V from './geomongevecht.js?v=11'
import { GEWONE } from './geomon.js?v=17'

export const NIVEAU_LEVEL = { makkelijk: -2, normaal: 0, moeilijk: 2 }

export function kiesComputerMon(mijnLevel, niveau, rnd = Math.random) {
  const s = GEWONE[Math.min(GEWONE.length - 1, Math.floor(rnd() * GEWONE.length))]   // 6 dec 2026: niet de zeldzame Yogi
  const level = Math.max(1, Math.min(V.MAX_LEVEL, (Math.floor(mijnLevel) || 1) + (NIVEAU_LEVEL[niveau] ?? 0)))
  return { id: 'computer', soort: s.id, naam: '', level, xp: 0, leven: 100, buik: 100, blij: 100, schoon: 100 }
}

export function bot({ stuur, niveau, isDicht }) {
  let timer = null
  return {
    ontvang(event, p) {
      if (event !== 'stand' || !p || !p.staat) return
      const s = p.staat, spelId = p.spelId
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (isDicht()) return
        if (s.fase === 'kiezen' && s.modus === 'vecht' && s.mon && s.mon[1] && !s.mon[2]) {
          stuur('actie', { soort: 'kies', mon: kiesComputerMon(s.mon[1].level, niveau), spelId })
        } else if (s.fase === 'vechten' && s.gv && !(s.gekozen && s.gekozen[2])) {
          stuur('actie', { soort: 'aanval', id: V.computerKeuze(s.gv, 'wild'), ronde: s.ronde, spelId })
        }
      }, 450 + Math.floor(Math.random() * 350))
    },
    stop() { clearTimeout(timer) },
  }
}
