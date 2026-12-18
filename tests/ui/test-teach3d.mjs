// test-teach3d.mjs (16 dec 2026): 3Dteach telt goed/fout per vraag en kan die tellingen sorteren en filteren.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
const js = lees('teach3d.js')
const css = lees('teach3d.css')
const en = lees('taal-en.js') + lees('teach3d.js') // 16 dec 2026: het Engels van 3Dteach staat in teach3d.js zelf
const { leesVragen, STANDAARD_LIJST } = await import('../../teach3d-data.js')
const { superFastDuur } = await import('../../teach3d.js')
const kort = { vraag: 'Oo', antwoorden: ['Nee', 'Ja', 'Misschien', 'Zeker'] }
const lang = { vraag: 'Een langere vraag met veel woorden om rustig te kunnen lezen', antwoorden: Array(4).fill('Een mogelijk antwoord dat eerst helemaal gelezen moet worden') }
assert.equal(superFastDuur(kort), 1500, 'Super fast heeft standaard 1,5 seconde')
assert.equal(superFastDuur(lang, 1.5, false), 1500, 'zonder Relatief bepaalt alleen de slider de antwoordtijd')
assert.equal(superFastDuur(kort, 1.5, true), 1500, 'korte vragen houden hun basistijd')
assert.ok(superFastDuur(lang, 1.5, true) > superFastDuur(kort, 1.5, true), 'meer leestekst geeft extra tijd')
assert.equal(superFastDuur(lang, 0), 1000, 'de basistijd is minimaal 1 seconde')
assert.equal(superFastDuur(lang, 9), 2500, 'de basistijd is maximaal 2,5 seconden')
assert.ok(superFastDuur({ vraag: 'woord '.repeat(1000) }, 1.5, true) <= 4500, 'extra leestijd blijft begrensd')

const { vragen } = leesVragen(STANDAARD_LIJST)
assert.equal(vragen.length, 90, 'de standaardlijst heeft 90 vragen')

for (const stuk of [
  "statsSleutelBasis = 'fibro_teach3d_stats_'",
  "function statsSleutel() { return statsSleutelBasis + '_' + tabId(actief) }",
  'function telBij',
  'function tekenStatistieken',
  'function verwijderVraag',
  'const vragenNaarTekst',
  'is-geselecteerd',
  'teach3d-stats-verwijderknop',
  'herstartNaWijziging',
  'teach3d-stats-bereik',
  "statsBereik.value === 'sessie'",
  'SESSIE_STATS',
  'teach3d-stats-filter',
  'teach3d-stats-sorteer',
  'teach3d-stats-richting',
  'teach3d-stats-zoek',
  "['fouten', T('Met fouten')]",
  "['meer-fout', T('Meer fout dan goed')]",
  "['percentage', T('Best percentage')]",
  'teach3d-oefen-start', '🎯',
  "speelStudieGeluid('oefen')",
  "} else if (eenKeer || !beoordelen) {",
  'let onthuld = eenKeer', 'if (!eenKeer && !onthuld)',
]) assert.ok(js.includes(stuk), stuk + ' zit in teach3d.js')

assert.match(js, /Math\.min\(4, Math\.max\(1, antwoordTijd\)\)/, 'relatieve wachtijd is maximaal 4 seconden')
assert.ok(js.includes('telBij(huidige, juist)'), 'elk antwoord wordt geteld')
assert.ok(js.includes('stats.open = true'), 'de tabel klapt open na sluiten van het oefenscherm')
assert.ok(js.includes("r.percentage < 0 ? 'n/a'"), 'niet-beantwoorde vragen tonen n/a')
assert.ok(css.includes('.teach3d-stats-lijst') && css.includes('.teach3d-stats-tabel'), 'de tabel heeft eigen stijl')
assert.ok(css.includes('border:1px solid rgba(126,226,150,.45)'), 'Studie modus is een groene chip')
assert.ok(js.includes('teach3d-studie-toon-tekst') && css.includes('.teach3d-studie-toon-tekst') && css.includes('color:#ffe066') && css.includes('animation:teach3d-toon-zweef 4s') && css.includes('opacity:.12'),
          'Toon antwoord heeft een eigen lichtblauwe stijl')
assert.ok(css.includes('tr.is-geselecteerd .teach3d-stats-verwijderknop{display:inline-flex') && css.includes('background:#d32145'),
          'een aangeklikte regel springt naar voren met een rood kruisje')

for (const zin of [
  'Statistieken per vraag', 'Alle dagen', 'Deze sessie', 'Bereik tellingen',
  'Vraag verwijderen', 'Vraag uit lijst verwijderen',
  'Met fouten', 'Vaakst fout', 'Best percentage',
  'Zoek vraag of antwoord', 'Tellingen wissen', 'Juist: {antwoord}',
  'Vorige vraag', 'Volgende vraag', 'Antwoordgeluid uitzetten', 'Antwoordgeluid aanzetten',
  'Gefasseerd aanzetten', 'Antwoord in 1x aanzetten',
]) assert.ok(en.includes('"' + zin + '":'), 'Engelse vertaling voor: ' + zin)

console.log('PASS: 3Dteach telt per vraag, met 90 rijen, sorteren, filteren en maximale wachttijd van 4 seconden')
