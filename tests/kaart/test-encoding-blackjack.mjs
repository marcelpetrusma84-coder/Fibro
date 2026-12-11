import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const bestanden = [
  'blackjack-geluid.js',
  'blackjack-kinderen.js',
  'casino.js',
  'eenentwintigen-ui.js',
  'gilded-tafel.js',
  'kaartspel-hulp.js',
  'solo.js',
  'spel.html',
  'taal-en.js',
  'taal.js',
  'tests/fixtures/blackjack-gebaren.html',
  'tests/kaart/test-blackjack-kinderen.mjs',
  'tests/tools/proef379.py',
]

const patronen = [
  /\uFFFD/u,
  /Ã[\u0080-\u00BF]/u,
  /Â[\u0080-\u00BF]/u,
  /â(?:€|š|”|„|™|†|‡|œ|ž)/u,
  /ðŸ/u,
  /ï¸[\u0080-\u00BF]/u,
]

for (const bestand of bestanden) {
  const tekst = await readFile(new URL(`../../${bestand}`, import.meta.url), 'utf8')
  for (const patroon of patronen) {
    assert.equal(patroon.test(tekst), false, `${bestand} bevat vermoedelijke mojibake (${patroon})`)
  }
}

console.log(`ok: encoding gecontroleerd in ${bestanden.length} Black Jack-bestanden`)
