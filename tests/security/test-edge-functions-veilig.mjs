// test-edge-functions-veilig.mjs (11 dec 2026, beveiligingstestset): de edge functions (supabase/functions/*) volgen
// de vaste regels. Een edge function draait op de server van Supabase met de sleutel die alles mag (service role),
// dus hij moet zelf goed opletten.
//  1. Elke functie die zonder inlogcontrole van Supabase draait (verify_jwt = false in supabase/config.toml) kijkt zelf
//     wie er belt (auth.getUser) of haalt alles uit de database zelf (stuur-push, bij een seintje van een trigger).
//  2. Een functie die iets van een adres van een gebruiker ophaalt (rss-ophalen, fediverse) gebruikt de gedeelde
//     privéIp uit _shared/netwerk.js en volgt doorverwijzingen niet blind (redirect: "manual"): zo kan niemand onze
//     server iets binnen het eigen netwerk van Supabase laten opvragen.
//  3. Nooit "Access-Control-Allow-Credentials: true" (samen met * zou elke site met jouw cookies mogen praten).
//  4. Een onverwachte fout gaat naar het logboek (console.error), niet als tekst terug naar wie belt: daar kan
//     informatie over de database in staan.
//  5. Geheimen komen uit Deno.env (Supabase > Edge Functions > Secrets), nooit uit de code zelf.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'

const MAP = path.join(REPO, 'supabase/functions')
const functies = readdirSync(MAP).filter(f => !f.startsWith('_') && statSync(path.join(MAP, f)).isDirectory()).sort()
assert.ok(functies.length >= 6, 'genoeg functies (' + functies.join(', ') + ')')
const config = readFileSync(path.join(REPO, 'supabase/config.toml'), 'utf8')
const zonderInlog = new Set([...config.matchAll(/\[functions\.([\w-]+)\][^[]*?verify_jwt\s*=\s*false/g)].map(m => m[1]))
const fout = []

for (const f of functies) {
  const p = path.join(MAP, f, 'index.ts')
  if (!existsSync(p)) { fout.push(f + ': geen index.ts'); continue }
  const code = readFileSync(p, 'utf8')
  // 1 (30 dec 2026: apparaat-koppelen kan niet kijken wie er belt, want het andere apparaat is nog niet ingelogd. Daar is
  // de controle het geheim van de aanvraag plus de 4 cijfers, geteld in de database: koppel_code)
  if (f === 'apparaat-koppelen') {
    if (code.indexOf('rpc("koppel_code"') < 0 || code.indexOf('rpc("koppel_code"') > code.indexOf('generateLink')) fout.push(f + ': maakt een inlogpas zonder eerst de 4 cijfers te controleren')
  } else if (f === 'reservekopie-opruimen') {
    // 30 dec 2026: draait elke week vanzelf en luistert naar niets wat iemand meestuurt
    if (/req\.(json|text|url|headers|body|formData)/.test(code)) fout.push(f + ': leest iets van wie belt, maar kijkt niet wie dat is')
  } else if (zonderInlog.has(f) && !/auth\.getUser\(/.test(code)) fout.push(f + ': verify_jwt = false, maar de functie kijkt niet zelf wie er belt')
  // 2
  const haaltZelf = /fetch\(\s*(?!BASIS\b|["'`]https:\/\/api\.)/.test(code)
  if (haaltZelf) {
    if (!/privéIp/.test(code)) fout.push(f + ': haalt adressen op zonder privéIp-controle')
    if (!/redirect:\s*["']manual["']/.test(code)) fout.push(f + ': volgt doorverwijzingen zonder controle (redirect: "manual" ontbreekt)')
  }
  // 3
  if (/Access-Control-Allow-Credentials["']?\s*:\s*["']?true/i.test(code)) fout.push(f + ': Access-Control-Allow-Credentials: true')
  // 4
  for (const m of code.matchAll(/antwoord\(\s*\{\s*error:\s*String\(\s*e\b[^)]*\)\s*\}/g)) fout.push(f + ': stuurt de foutmelding zelf terug (' + m[0] + ')')
  if (/catch\s*\(e\)\s*\{\s*return\s+antwoord\(\s*\{\s*error:\s*(?!["'])/.test(code)) fout.push(f + ': stuurt een fout terug zonder vaste tekst')
  // 5
  for (const m of code.matchAll(/(?:SERVICE_ROLE|PRIVATE|GEHEIM|SECRET|SLEUTEL)\w*\s*=\s*["'][A-Za-z0-9+/_=-]{20,}["']/g))
    fout.push(f + ': een geheim staat in de code (' + m[0].slice(0, 30) + '...)')
}

// De functies die iets ophalen, gebruiken echt de gedeelde privéIp
for (const [f, bestand] of [['rss-ophalen', 'feed.js'], ['fediverse', 'regels.js']])
  assert.match(readFileSync(path.join(MAP, f, bestand), 'utf8'), /from '\.\.\/_shared\/netwerk\.js'/, f + '/' + bestand + ' gebruikt _shared/netwerk.js')

// Alle functies uit config.toml bestaan nog (en andersom: wat niet in config.toml staat, heeft de standaard
// verify_jwt = true, dus Supabase controleert de inlog al)
for (const naam of [...config.matchAll(/\[functions\.([\w-]+)\]/g)].map(m => m[1]))
  if (!functies.includes(naam)) fout.push('config.toml noemt ' + naam + ', maar die map bestaat niet')

assert.ok(zonderInlog.size >= 3, 'config.toml is gelezen (' + [...zonderInlog].join(', ') + ')')
assert.deepEqual(fout, [], 'Edge functions die de regels niet volgen:\n  ' + fout.join('\n  '))
console.log('test-edge-functions-veilig: ' + functies.length + ' functies, ' + zonderInlog.size + ' zonder inlog van Supabase, allemaal met een eigen controle')
