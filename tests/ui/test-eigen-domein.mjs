// test-eigen-domein.mjs (3 dec 2026): Stekky werkt op het oude adres (github.io/Fibro/) én op het eigen domein
// (https://stekky.online/, in de hoofdmap). Geen vaste /Fibro/- of github.io-adressen meer in de app zelf.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { leesApp } from '../tools/chatcode.mjs'

const MAP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => leesApp(f)

// 1. De service worker: adressen uit pushmeldingen wijzen naar de map waar de app staat
const sw = lees('service-worker.js')
const bron = sw.match(/function appAdres\(adres\) \{[\s\S]*?\n\}/)
assert.ok(bron, 'appAdres staat in service-worker.js')
const maak = scope => new Function('self', bron[0] + '\nreturn appAdres')({ registration: { scope } })
const nieuw = maak('https://stekky.online/'), oud = maak('https://marcelpetrusma84-coder.github.io/Fibro/')
assert.equal(nieuw('/Fibro/chat.html?vriend=x'), 'https://stekky.online/chat.html?vriend=x', 'oud pushadres op het nieuwe domein')
assert.equal(nieuw('chat.html'), 'https://stekky.online/chat.html')
assert.equal(nieuw('/groep.html?id=1'), 'https://stekky.online/groep.html?id=1')
assert.equal(nieuw(undefined), 'https://stekky.online/chat.html', 'zonder adres: de chat')
assert.equal(oud('/Fibro/chat.html'), 'https://marcelpetrusma84-coder.github.io/Fibro/chat.html', 'oud adres blijft werken')
assert.equal(oud('/chat.html'), 'https://marcelpetrusma84-coder.github.io/Fibro/chat.html', "'/chat.html' wees eerst naar de verkeerde map")
assert.equal(nieuw('https://stekky.online/vrienden.html'), 'https://stekky.online/vrienden.html', 'een heel adres blijft hetzelfde')
const zonderUitleg = t => t.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
assert.ok(!/['"]\/Fibro\//.test(zonderUitleg(sw)), 'geen /Fibro/-paden in de service worker')
assert.match(sw, /clients\.openWindow\(appAdres\(/)

// 2. Uitnodigingen: het adres waar de app zelf staat
assert.match(lees('uitnodigen.js'), /const UITNODIGING_ADRES = new URL\('\.\/invite\.html', import\.meta\.url\)\.href/)
assert.match(lees('vrienden.html'), /const UITNODIGING_ADRES = new URL\('invite\.html', location\.href\)\.href/)

// 3. Nergens meer een vast oud adres in de app zelf (html en js in de hoofdmap)
const TOEGESTAAN = new Set(['apk.js']) // de APK staat op github.com (releases), niet op de website
for (const f of fs.readdirSync(MAP)) {
  if (!/\.(html|js)$/.test(f) || TOEGESTAAN.has(f) || /\.min\.js$|-lib\.js$|^mediabunny\.js$/.test(f)) continue
  const t = zonderUitleg(lees(f))
  assert.ok(!/github\.io\/Fibro|['"`]\/Fibro\//.test(t), f + ': geen vast /Fibro/- of github.io-adres')
}

// 4. Fediverse: na het inloggen ook terug naar het eigen domein
const R = await import(path.join(MAP, 'supabase/functions/fediverse/regels.js'))
assert.ok(R.goedTerugAdres('https://stekky.online/fediverse-terug.html'))
assert.ok(R.goedTerugAdres('https://marcelpetrusma84-coder.github.io/Fibro/fediverse-terug.html'), 'het oude adres mag nog')
assert.ok(!R.goedTerugAdres('https://stekky.online.kwaad.nl/fediverse-terug.html'))
assert.ok(!R.goedTerugAdres('https://stekky.online/index.html'))

// 5. Android: de app opent het eigen domein, en het domein kent de app (assetlinks)
const gradle = lees('android/app/build.gradle')
assert.match(gradle, /hostName: 'stekky\.online'/)
assert.match(gradle, /launchUrl: '\/index\.html'/)
assert.match(gradle, /versionCode 2/, 'nieuwe versie, zodat hij over de oude heen installeert')
assert.ok(!/github\.io/.test(gradle + lees('android/twa-manifest.json') + lees('android/app/src/main/res/values/strings.xml')))
assert.deepEqual(JSON.parse(lees('.well-known/assetlinks.json')), JSON.parse(lees('android/assetlinks.json')), 'twee dezelfde assetlinks')
assert.match(lees('_config.yml'), /include: \["\.well-known"\]/, 'GitHub Pages neemt .well-known mee')

console.log('ok: test-eigen-domein')
