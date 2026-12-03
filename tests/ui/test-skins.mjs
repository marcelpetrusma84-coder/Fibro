// test-skins.mjs (3 dec 2026, Marcel): elke skin van elke widget is compleet (skinmaker.js).
// Kijkt vanzelf elk bestand <widget>skins.js in de app na: VAKKEN en KLEUREN van de widget, elke skin heeft alle vakken
// binnen het plaatje, goede kleuren, en een echt .webp-plaatje met precies de maat b × h (anders zitten de knoppen
// verkeerd). Een nieuwe skin of een nieuwe widget met skins wordt dus vanzelf meegetest.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const S = await import(new URL('../../skinmaker.js', import.meta.url))
globalThis.window ||= {}
const { SKIN_WIDGETS } = await import(new URL('../../skinwidgets.js', import.meta.url))

// ---- controleerSkin zelf ----
const VAK = { scherm: 'vak', knop: 'knop', rij: { soort: 'knop', aantal: 2 } }
const goed = { naam: 'Proef', b: 400, h: 200, tekst: '#ffffff', scherm: [10, 10, 40, 30], knop: [60, 60, 20, 30], rij: [[0, 0, 10, 10], [20, 0, 10, 10]] }
assert.deepEqual(S.controleerSkin('proef', goed, { vakken: VAK, kleuren: ['tekst'] }), [])
assert.equal(S.controleerSkin('proef', { ...goed, knop: [90, 10, 20, 10] }, { vakken: VAK }).length, 1, 'buiten het plaatje')
assert.equal(S.controleerSkin('proef', { ...goed, rij: [[0, 0, 10, 10]] }, { vakken: VAK }).length, 1, 'te weinig in de rij')
assert.equal(S.controleerSkin('proef', { ...goed, scherm: undefined }, { vakken: VAK }).length, 1, 'een vak ontbreekt')
assert.equal(S.controleerSkin('proef', { ...goed, tekst: 'rood' }, { vakken: VAK, kleuren: ['tekst'] }).length, 1, 'geen kleur')
assert.equal(S.controleerSkin('Mijn Skin', goed, { vakken: VAK }).length, 1, 'naam: kleine letters')

// ---- elke <widget>skins.js ----
const bestanden = readdirSync(REPO).filter(f => /^[a-z0-9]+skins\.js$/.test(f))
assert.ok(bestanden.includes('radioskins.js'), 'radioskins.js wordt gevonden')
let aantal = 0
for (const f of bestanden) {
  const m = await import(new URL('../../' + f, import.meta.url))
  assert.ok(m.VAKKEN && typeof m.VAKKEN === 'object', f + ': VAKKEN (wat elke skin moet hebben)')
  assert.ok(m.SKINS && Object.keys(m.SKINS).length, f + ': SKINS')
  assert.equal(typeof m.skinPlaatje, 'function', f + ': skinPlaatje(naam)')
  // 3 dec 2026: voor Stekky Studio (🎨 Skin maken): wat elk vak en elke kleur is, en de widget in skinwidgets.js
  assert.ok(m.WIDGET && /^[a-z]+$/.test(m.WIDGET.id) && m.WIDGET.naam, f + ': WIDGET { id, naam, vorm }')
  for (const v of Object.keys(m.VAKKEN)) assert.ok(m.VAK_UITLEG?.[v], f + ': VAK_UITLEG.' + v + ' (wat is dit vak, in gewone woorden)')
  for (const k of m.KLEUREN || []) assert.ok(m.KLEUR_UITLEG?.[k], f + ': KLEUR_UITLEG.' + k)
  const sw = SKIN_WIDGETS.find(w => w.bestand === f)
  assert.ok(sw && sw.id === m.WIDGET.id && sw.map === f.replace(/\.js$/, ''), f + ': staat in skinwidgets.js (voor de Studio)')
  for (const [naam, sk] of Object.entries(m.SKINS)) {
    assert.deepEqual(S.controleerSkin(naam, sk, { vakken: m.VAKKEN, kleuren: m.KLEUREN || [] }), [], f + ': ' + naam)
    const url = new URL(m.skinPlaatje(naam))
    assert.ok(url.protocol === 'file:' && url.pathname.endsWith('/' + naam + '.webp'), f + ': ' + naam + ': plaatje uit de app zelf (' + url + ')')
    const b = readFileSync(fileURLToPath(url))
    assert.deepEqual(S.webpMaat(b), [sk.b, sk.h], f + ': ' + naam + ': het plaatje is ' + sk.b + ' × ' + sk.h)
    assert.ok(statSync(fileURLToPath(url)).size < 150000, f + ': ' + naam + ': plaatje klein genoeg')
    aantal++
  }
  // de widget zelf: <x>.js of <x>widget.js (radio.js, muziekwidget.js)
  const widget = [f.replace(/skins\.js$/, '.js'), f.replace(/skins\.js$/, 'widget.js')].find(w => { try { return statSync(path.join(REPO, w)).isFile() } catch (e) { return false } })
  assert.ok(widget, f + ': de widget erbij gevonden')
  const code = readFileSync(path.join(REPO, widget), 'utf8')
  assert.match(code, /from '\.\/skinmaker\.js\?v=\d+'/, widget + ': gebruikt skinmaker.js')
  assert.match(code, new RegExp("from '\\./" + f.replace('.', '\\.') + "\\?v=\\d+'"), widget + ': gebruikt ' + f)
  assert.doesNotMatch(code, /el\('img'\)|createElement\('img'\)/, widget + ': geen <img> (fotoviewer)')
}
assert.equal(SKIN_WIDGETS.length, bestanden.length, 'skinwidgets.js noemt precies de *skins.js-bestanden')
// vierkant: een rond vak dat scheef is, wordt gevonden
assert.ok(S.controleerSkin('proef', { ...goed, knop: [60, 60, 20, 30] }, { vakken: { ...VAK, knop: { soort: 'knop', vierkant: true } } }).some(t => /vierkant/.test(t)), 'vierkant nagekeken')
assert.deepEqual(S.controleerSkin('proef', { ...goed, knop: [60, 60, 10, 20] }, { vakken: { ...VAK, knop: { soort: 'knop', vierkant: true } } }), [], '10% van 400 = 20% van 200: vierkant')
console.log('test-skins: ' + aantal + ' skins in ' + bestanden.length + ' bestand(en) zijn compleet')
