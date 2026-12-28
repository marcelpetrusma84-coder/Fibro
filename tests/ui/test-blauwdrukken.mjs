// test-blauwdrukken.mjs (28 dec 2026, Marcel): de blauwdrukken (BLAUWDRUK-*.md) blijven bij.
//  - elke blauwdruk staat in het pakhuis (BOUWSTENEN.md), anders vindt niemand hem;
//  - elk bestand, elke map en elke browsertest die erin genoemd wordt, bestaat;
//  - de vijf blauwdrukken van een spelsoort noemen functies en lijsten uit de code: die moeten daar nog zo heten.
// Een functie een andere naam gegeven? Pas dan ook de blauwdruk aan.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(REPO, f), 'utf8')
const er = f => existsSync(path.join(REPO, f))
const alle = readdirSync(REPO).filter(f => /^BLAUWDRUK-.*\.md$/.test(f)), pakhuis = lees('BOUWSTENEN.md')
const zonderCode = t => t.replace(/```[\s\S]*?```/g, '')
const woorden = t => [...new Set([...zonderCode(t).matchAll(/`([^`\n]+)`/g)].map(m => m[1]))]

for (const f of alle) {
  assert.ok(pakhuis.includes('](' + f + ')'), f + ' staat niet in BOUWSTENEN.md')
  for (const m of lees(f).matchAll(/\]\(([\w./-]+\.md)\)/g)) assert.ok(er(m[1]), f + ' verwijst naar ' + m[1] + ', maar dat bestaat niet')
}

// per spelsoort: in welke bestanden en mappen de genoemde namen staan
const SOORTEN = {
  'BLAUWDRUK-RACE.md': [/^hexgl.*\.js$/, 'spellaag.js', 'spelnet.js', 'zaadje.js', 'vendor/hexgl/bkcore/hexgl', 'vendor/hexgl/bkcore/hexgl/tracks', 'tests/hexgl', 'tests/tools/proef519.py'],
  'BLAUWDRUK-STAD.md': [/^stads.*\.js$/, /^isocity.*\.js$/, 'lichtestand.js', 'tests/gen/isocity', 'tests/isocity'],
  'BLAUWDRUK-DRIEOPEENRIJ.md': [/^edelmijn.*\.js$/, 'potje.js', 'lichtestand.js', 'tests/edelmijn'],
  'BLAUWDRUK-TORENS.md': [/^elematter.*\.js$/, 'tests/elematter'],
  'BLAUWDRUK-KAARTGEVECHT.md': [/^duelyst.*\.js$/, 'computerzoek.js', 'beurtnet.js', 'p2pkanaal.js', 'zaadje.js', 'tests/duelyst'],
}
const TEKSTBESTAND = /\.(js|mjs|ts|tsx|py|css)$/
let n = 0
for (const [f, waar] of Object.entries(SOORTEN)) {
  assert.ok(alle.includes(f), f + ' bestaat')
  const bestanden = waar.flatMap(w => w instanceof RegExp ? readdirSync(REPO).filter(b => w.test(b)) : TEKSTBESTAND.test(w) ? [w] : readdirSync(path.join(REPO, w)).filter(b => TEKSTBESTAND.test(b)).map(b => w + '/' + b))
  const code = bestanden.map(lees).join('\n'), mappen = [...new Set(['', 'tests/gen/', 'tests/gen/isocity/', ...bestanden.map(b => b.slice(0, b.lastIndexOf('/') + 1))])]
  for (const w of woorden(lees(f))) {
    n++
    if (/^proef\d+$/.test(w)) assert.ok(er('tests/tools/' + w + '.py'), f + ' noemt ' + w + ', maar die test bestaat niet')
    else if (/^[\w./-]+\/$/.test(w) || /^[\w./-]+\.(js|mjs|ts|tsx|py|txt|webp|md|json)$/.test(w)) assert.ok(mappen.some(m => er(m + w)), f + ' noemt ' + w + ', maar dat bestaat niet')
    else if (/^[A-Za-z_]\w{2,}(\.\w+)?(\(.*\))?$/.test(w)) {   // een functie, lijst of veld
      const naam = w.replace(/\(.*$/, '').split('.').pop()
      assert.ok(new RegExp('\\b' + naam + '\\b').test(code), f + ' noemt ' + w + ', maar dat staat niet (meer) in de code')
    }
  }
}
console.log('test-blauwdrukken: ' + alle.length + ' blauwdrukken in het pakhuis, ' + n + ' namen nagekeken')
