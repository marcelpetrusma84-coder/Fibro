// test-laden.mjs (11 dec 2026, snelheidstestset): de pagina's laden niet meer dan nodig, en in de goede volgorde.
//  1. Grote bibliotheken (Phaser 1,2 MB, Mediabunny 0,7 MB, lame, Stockfish, jsQR, de knipper in onderwerp/) worden
//     nooit meteen geladen: alleen met import() of een los <script> op het moment dat je ze echt nodig hebt (een
//     spel starten, een filmpje of liedje omzetten, een QR-code scannen). Een spelpagina in spellen/ mag Phaser wel
//     meteen laden: daar is hij altijd nodig.
//  2. Scripts die het tekenen van een pagina tegenhouden (een gewone <script src> zonder defer, async of
//     type="module") zijn samen hoogstens 110 KB per pagina. Ze zijn nodig (taal, het appslot), maar elke KB erbij is
//     een wit scherm dat langer duurt bij de eerste keer openen. (Niet voor een losse spelpagina in spellen/.)
//  3. De service worker geeft scripts en stijlen met ?v= en de lettertypen meteen uit de kast (cache), zonder
//     eerst internet te vragen. Zo opent Stekky de tweede keer bijna meteen, ook met slecht bereik.
import assert from 'node:assert/strict'
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { REPO, appBestanden, eigenCode, lees, regelVan } from '../tools/appbestanden.mjs'

const KB = 1024
const ZWAAR = /(?:^|\/)(phaser\.min\.js|mediabunny\.js|lame\.min\.js|stockfish[\w.-]*\.js|jsQR\.js|vision_bundle\.mjs)(?=[?'"`]|$)/
const MAX_BLOKKEREND = 110 * KB
const fout = []
const zonderCommentaar = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length))

// 1
for (const p of eigenCode()) {
  const t = zonderCommentaar(lees(p))
  for (const m of t.matchAll(/^\s*import\s+(?:[\w*{}\s,]+\s+from\s+)?['"]([^'"]+)['"]/gm))
    if (ZWAAR.test(m[1])) fout.push(p + ':' + regelVan(t, m.index) + ' laadt ' + m[1] + ' meteen (gebruik import() op het moment dat het nodig is)')
  if (p.endsWith('.html') && !p.startsWith('spellen/'))
    for (const m of t.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi))
      if (ZWAAR.test(m[1])) fout.push(p + ':' + regelVan(t, m.index) + ' laadt ' + m[1] + ' meteen met <script src>')
}

// 2
const paginas = appBestanden().filter(p => p.endsWith('.html'))
const blokkerend = {}
for (const p of paginas.filter(p => !p.startsWith('spellen/'))) {
  const html = lees(p)
  let totaal = 0
  for (const m of html.matchAll(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>/gi)) {
    const attr = m[1] + ' ' + m[3]
    if (/\b(defer|async)\b|type=["']?module/i.test(attr)) continue
    const bestand = path.join(REPO, path.dirname(p), m[2].split('?')[0])
    if (existsSync(bestand)) totaal += statSync(bestand).size
  }
  blokkerend[p] = totaal
  if (totaal > MAX_BLOKKEREND) fout.push(p + ': ' + Math.round(totaal / KB) + ' KB aan scripts die het tekenen tegenhouden (grens ' + MAX_BLOKKEREND / KB + ' KB)')
}

// 3
const sw = lees('service-worker.js')
assert.match(sw, /searchParams\.has\('v'\)[^\n]*\.\(js\|css\|wasm\)/, 'de service worker kent scripts, stijlen en WASM met ?v=')
const vBlok = sw.search(/searchParams\.has\('v'\)[^\n]*\.\(js\|css\|wasm\)/)   // het blok voor scripts en WASM (niet de mediakast)
const metV = sw.slice(vBlok, vBlok + 500)
assert.ok(metV.indexOf('cache.match(req)') >= 0 && metV.indexOf('cache.match(req)') < metV.indexOf('haalMetHerkansing(req)'),
  'scripts met ?v= komen eerst uit de kast, pas daarna van internet')
assert.match(sw, /lettertypen\\\/\[a-z0-9-\]\+\\\.woff2/, 'de service worker houdt de lettertypen in de kast')

// De controles zelf werken
assert.ok(ZWAAR.test('./phaser.min.js?v=1') && ZWAAR.test('../vendor/stockfish/stockfish-19-lite-single.js') && !ZWAAR.test('./phaser-hulp.js'))
assert.ok(paginas.length >= 15 && blokkerend['index.html'] > 20 * KB, 'de pagina\'s zijn gelezen (Home: ' + Math.round((blokkerend['index.html'] || 0) / KB) + ' KB)')

assert.deepEqual(fout, [], 'Te veel of te vroeg geladen:\n  ' + fout.join('\n  '))
const zwaarste = Object.entries(blokkerend).sort((a, b) => b[1] - a[1])[0]
console.log('test-laden: grote bibliotheken pas bij gebruik; hoogstens ' + Math.round(zwaarste[1] / KB) + ' KB blokkerende scripts (' + zwaarste[0] + ')')
