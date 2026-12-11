// De hologram-preview gebruikt de originele ruimteschipbeelden uit de repo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const fixture = readFileSync(new URL('../fixtures/koningsjacht-preview.html', import.meta.url), 'utf8')
const helper = readFileSync(new URL('../../kaartspel-hulp.js', import.meta.url), 'utf8')

assert.match(fixture, /ruimteschip-futuristisch/)
assert.match(fixture, /scene:\s*'modern',\s*modernInterior:\s*'futuristic'/)
assert.match(helper, /\.kt-tafel\.kj\.kj-holografisch \.kt-hand \.kt-kaart/)
assert.match(helper, /\.kt-tafel\.kj\.kj-holografisch \.kt-stapel-groep/)

// 11 dec 2026: de beelden die de app gebruikt zijn WebP (10x kleiner dan de oude PNG's)
const png = readFileSync(new URL('../../assets/koningsjacht/spaceship-interior-futuristic.png', import.meta.url))
assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'spaceship-interior-futuristic.png is een aanwezig PNG-bestand')
for (const beeld of ['spaceship-interior.webp', 'spaceship-interior-futuristic-panorama.webp']) {
  const webp = readFileSync(new URL('../../assets/koningsjacht/' + beeld, import.meta.url))
  assert.equal(webp.subarray(0, 4).toString() + webp.subarray(8, 12).toString(), 'RIFFWEBP', beeld + ' is een aanwezig WebP-bestand')
}

console.log('OK hologram-preview heeft beide ruimteschipbeelden')
