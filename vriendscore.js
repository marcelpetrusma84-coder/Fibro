// vriendscore.js (30 dec 2026, Marcel) - jouw uitslag naast die van je vrienden ín een spel, zonder het hele scorebord te openen.
// Begonnen voor de Puzzel van de dag in Sudoku en de streep van je vriend in Torenbouw.
//
//   const v = maakVriendScore({ spel: 'torenbouw-hoogte' })     een eigen lijstje op de server (spelscores.js, sql/spel-scores.sql;
//                                                               daar hoeft niets voor te veranderen: elke naam mag)
//   v.bewaar(score)          één uitslag (hoger = beter); zonder internet gaat hij later mee
//   await v.lijst()          [{ naam, score, ik }] van jou en je vrienden, de beste eerst, elk één keer. Zonder internet: alleen jij
//   In de demo (spel.html?demo=1) doet hij niets.
//
// Een puzzel van de dag: iedereen krijgt dezelfde, omdat de dobbelsteen met de datum begint.
//   zaad(tekst)              een dobbelsteen (0 tot 1) die bij dezelfde tekst altijd hetzelfde gooit
//   dagNr(datum)             de hoeveelste dag het is (vanaf 1 januari 2026), op de klok van de telefoon
//   pakDag(dag, seconden) / leesDag(score)   dag en tijd in één score: de nieuwste dag staat bovenaan, en daarin de snelste.
//                            Zo staan in de top 10 van de server vandaag altijd eerst de uitslagen van vandaag.
export function zaad(tekst) {
  let h = 2166136261
  for (const c of String(tekst)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) }
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const dagNr = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1
const MAX_SEC = 99999
export const pakDag = (dag, seconden) => dag * (MAX_SEC + 1) + (MAX_SEC - Math.max(0, Math.min(MAX_SEC, Math.floor(seconden) || 0)))
export const leesDag = score => ({ dag: Math.floor(score / (MAX_SEC + 1)), seconden: MAX_SEC - (score % (MAX_SEC + 1)) })

export function maakVriendScore({ spel, demo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('demo') === '1', dienst = null }) {
  let klaar = null
  const haal = () => (klaar ||= dienst ? Promise.resolve(dienst)
    : Promise.all([import('./supabase.js?v=95'), import('./spelscores.js?v=1')]).then(([{ supabase }, { maakSpelScoreService }]) => maakSpelScoreService({ supabase, spel, soort: 'punten' }))
      .catch(e => { klaar = null; throw e }))
  return {
    async bewaar(score) { if (demo) return; try { await (await haal()).bewaar({ score }) } catch (e) { } },
    async lijst() {
      if (demo) return []
      try {
        const b = await (await haal()).loadBoards(), uit = new Map()
        const rijen = [...(b.friends || []), ...(b.personal || []).map(r => ({ ...r, isSelf: true }))].sort((x, y) => y.score - x.score)
        for (const r of rijen) { const wie = r.isSelf ? 'ik' : String(r.id || r.name).split(':')[0]; if (!uit.has(wie)) uit.set(wie, { naam: r.name || '', score: r.score, ik: !!r.isSelf }) }
        return [...uit.values()]
      } catch (e) { return [] }
    },
  }
}
