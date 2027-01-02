// pakhuis.mjs (1 jan 2027, Marcel: "AI sneller laten werken"): zoeken in het pakhuis zonder alles te lezen.
// Het pakhuis is BOUWSTENEN.md (de korte inhoudsopgave) plus een bestand per onderwerp in docs/bouwstenen/.
//   node tests/tools/pakhuis.mjs geluid            in welk onderwerp staat iets over "geluid"? (korte regels)
//   node tests/tools/pakhuis.mjs kaart schudden    alleen regels met allebei de woorden
//   node tests/tools/pakhuis.mjs --heel potje.js   de gevonden regels helemaal
// Voor de tests: pakhuisBestanden() (paden vanaf de hoofdmap) en leesPakhuis() (alle tekst achter elkaar).
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const pakhuisBestanden = () => ['BOUWSTENEN.md',
  ...readdirSync(path.join(REPO, 'docs/bouwstenen')).filter(f => f.endsWith('.md')).sort().map(f => 'docs/bouwstenen/' + f)]
const lees = f => readFileSync(path.join(REPO, f), 'utf8')
export const leesPakhuis = () => pakhuisBestanden().map(lees).join('\n')

// de regels waar elk woord in staat (hoofdletters maken niet uit)
export function zoekPakhuis(woorden) {
  const w = woorden.map(x => x.toLowerCase())
  return pakhuisBestanden().slice(1).flatMap(bestand => lees(bestand).split('\n')
    .map((tekst, i) => ({ bestand, regel: i + 1, tekst }))
    .filter(r => /^(\||-) /.test(r.tekst) && w.every(x => r.tekst.toLowerCase().includes(x))))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const heel = process.argv.includes('--heel'), woorden = process.argv.slice(2).filter(a => a !== '--heel')
  if (!woorden.length) console.log('Zo: node tests/tools/pakhuis.mjs <woord> [nog een woord] [--heel]')
  else {
    const gevonden = zoekPakhuis(woorden)
    for (const r of gevonden) console.log(r.bestand + ':' + r.regel + '  ' + (heel || r.tekst.length <= 200 ? r.tekst : r.tekst.slice(0, 200) + ' …'))
    console.log(gevonden.length ? gevonden.length + ' gevonden' : 'Niets gevonden. Probeer een ander woord, of kijk in BOUWSTENEN.md.')
  }
}
