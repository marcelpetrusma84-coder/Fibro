// test-bouwstenen.mjs (27 nov 2026, Marcel): het pakhuis blijft bij: BOUWSTENEN.md (de korte inhoudsopgave) plus
// een bestand per onderwerp in docs/bouwstenen/ (gesplitst op 1 jan 2027: dan hoeft een AI niet steeds alles te lezen).
//  - elk script in de hoofdmap (*.js), elk SQL-bestand (sql/*.sql), elke edge function (supabase/functions/*) en elk
//    installeerscript (tests/tools/studio-*-installeer.mjs) staat erin (als bouwsteen of bij "Alleen voor één onderdeel");
//  - alles wat erin genoemd wordt (`naam.js`, `sql/...`, `tests/...`), bestaat ook echt, en elke verwijzing naar een ander .md-bestand klopt;
//  - elk onderwerp staat in de inhoudsopgave, en die blijft kort.
// Iets nieuws gebouwd? Zet het in het goede bestand in docs/bouwstenen/, anders wordt deze test rood.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { leesPakhuis, pakhuisBestanden, zoekPakhuis } from '../tools/pakhuis.mjs'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tekst = leesPakhuis()
const genoemd = new Set([...tekst.matchAll(/`([^`\s]+)`/g)].map(m => m[1]))
const staatErin = naam => genoemd.has(naam) || tekst.includes('`' + naam + '`')

const mis = []
for (const f of readdirSync(REPO).filter(f => f.endsWith('.js')).sort()) if (!staatErin(f)) mis.push(f)
for (const f of readdirSync(path.join(REPO, 'sql')).filter(f => f.endsWith('.sql')).sort())
  if (!staatErin(f) && !staatErin('sql/' + f)) mis.push('sql/' + f)
for (const f of readdirSync(path.join(REPO, 'supabase/functions')).filter(f => statSync(path.join(REPO, 'supabase/functions', f)).isDirectory()))
  if (!staatErin(f) && !staatErin('supabase/functions/' + f)) mis.push('supabase/functions/' + f)
for (const f of readdirSync(path.join(REPO, 'tests/tools')).filter(f => /^studio-.*installeer\.mjs$/.test(f)))
  if (!staatErin('tests/tools/' + f)) mis.push('tests/tools/' + f)
assert.deepEqual(mis, [], 'Deze staan nog niet in het pakhuis (docs/bouwstenen/): ' + mis.join(', '))

// alles wat genoemd wordt, bestaat
const weg = []
for (const n of genoemd) {
  let p = null
  if (/^[\w.-]+\.(js|html)$/.test(n)) p = n
  else if (/^(sql|tests|supabase|docs)\/[\w./*-]+$/.test(n) && !n.includes('*')) p = n
  else if (/^[\w-]+\.sql$/.test(n)) p = 'sql/' + n
  else if (/^proef\d+\.(mjs|py)$/.test(n)) p = 'tests/tools/' + n
  if (p && !existsSync(path.join(REPO, p))) weg.push(n)
}
for (const f of pakhuisBestanden())
  for (const m of readFileSync(path.join(REPO, f), 'utf8').matchAll(/\]\(([\w./-]+\.md)\)/g))
    if (!existsSync(path.join(REPO, path.dirname(f), m[1]))) weg.push(f + ' -> ' + m[1])
assert.deepEqual(weg, [], 'Het pakhuis noemt bestanden die niet (meer) bestaan: ' + weg.join(', '))
// de inhoudsopgave: elk onderwerp staat erin, en hij blijft kort
const inhoud = readFileSync(path.join(REPO, 'BOUWSTENEN.md'), 'utf8')
for (const f of pakhuisBestanden().slice(1)) assert.ok(inhoud.includes('](' + f + ')'), f + ' staat niet in de inhoudsopgave (BOUWSTENEN.md)')
assert.ok(inhoud.split('\n').length <= 150 && inhoud.length <= 15000,
  'BOUWSTENEN.md is de korte inhoudsopgave (hoogstens 150 regels en 15.000 tekens): zet de uitleg in docs/bouwstenen/')

// zoeken: het juiste onderwerp, en alleen regels met alle woorden
assert.ok(zoekPakhuis(['potje.js', 'verder spelen']).some(r => r.bestand === 'docs/bouwstenen/spelscherm.md'), 'pakhuis.mjs vindt potje.js')
assert.deepEqual(zoekPakhuis(['potje.js', 'bestaatnietwoord']), [], 'pakhuis.mjs: elk woord moet erin staan')

console.log('test-bouwstenen: alles staat in het pakhuis (' + genoemd.size + ' namen)')
