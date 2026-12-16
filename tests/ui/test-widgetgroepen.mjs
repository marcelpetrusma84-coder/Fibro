// test-widgetgroepen.mjs (16 dec 2026, Marcel): Stijl > Widgets in drie groepen (widgetgroepen.js).
//  - groepVan: spellen en spel-widgets = Games, wat je deelt = Sociaal, de rest = Widgets
//  - profiel.html: elke schakelaar staat in de lijst van zijn eigen groep, en er zijn drie knoppen
//  - kiesGroep: alleen de gekozen lijst open, de keuze wordt bewaard; kapotte opslag = Sociaal
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { groepVan, kiesGroep, bewaardeGroep, zetInGroep, GROEPEN } from '../../widgetgroepen.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(REPO, f), 'utf8')

// 1. groepVan
assert.equal(groepVan('spel_schaken'), 'games')
assert.equal(groepVan('spel_kleurenjacht'), 'games', 'een spel uit Studio')
assert.equal(groepVan('geomon', { ookBijGames: true }), 'games')
assert.equal(groepVan('luckyspin', { ookBijGames: true }), 'games')
assert.equal(groepVan('casino', { alleenVolwassen: true }), 'games')
for (const id of ['gastenboek', 'mood', 'muziek', 'fotos', 'poll', 'quiz', 'quote', 'mastodon', 'peertube']) assert.equal(groepVan(id), 'sociaal', id)
for (const id of ['countdown', 'opteltimer', 'radio', 'rss', 'muziekwidget', 'knmiweer', 'klok', 'scorebord', 'sharednotes', 'mix_abc', 'iets_nieuws']) assert.equal(groepVan(id), 'widgets', id)
assert.equal(groepVan(''), 'widgets'); assert.equal(groepVan(undefined), 'widgets')
console.log('PASS: groepVan deelt alles goed in')

// 2. profiel.html
const html = lees('profiel.html')
const begin = html.indexOf('<div class="panel" id="panel-widgets"'), eind = html.indexOf('<div class="panel" id="panel-stickers"')
assert.ok(begin > 0 && eind > begin)
const paneel = html.slice(begin, eind)
for (const g of GROEPEN) {
  assert.match(paneel, new RegExp('data-groepknop="' + g + '"'), 'knop ' + g)
  assert.equal(paneel.split('data-widgetgroep="' + g + '"').length, 2, 'één lijst ' + g)
}
const blokken = paneel.split(/(?=<div class="section" data-widgetgroep=")/).slice(1)
let geteld = 0
for (const blok of blokken) {
  const g = blok.match(/data-widgetgroep="(\w+)"/)[1]
  for (const [, id] of blok.matchAll(/id="widget-([a-z0-9_]+)"/g)) {
    if (['locatie', 'vragen', 'links', 'achievements', 'game', 'agenda'].includes(id)) continue // de verborgen oude rijen
    assert.equal(groepVan(id), g, id + ' staat bij ' + g + ', hoort bij ' + groepVan(id)); geteld++
  }
}
assert.ok(geteld >= 35, 'alle schakelaars geteld (' + geteld + ')')
assert.match(html, /import \{ startWidgetGroepen, zetInGroep \} from '\.\/widgetgroepen\.js\?v=1'/)
assert.doesNotMatch(html, /getElementById\('widgetRij-mastodon'\)/, 'rijen uit de Store hangen niet meer achter Mastodon')
assert.match(lees('taal-en.js'), /"Sociaal": "Social"/)
console.log('PASS: profiel.html: drie knoppen, elke schakelaar in zijn eigen groep')

// 3. kiesGroep met een nagemaakte pagina
function nep() {
  const lijsten = Object.fromEntries(GROEPEN.map(g => [g, { kinderen: [], appendChild(r) { r.parentNode = this; this.kinderen.push(r) } }]))
  const blokken = GROEPEN.map(g => ({ dataset: { widgetgroep: g }, hidden: false, lijst: lijsten[g] }))
  const knoppen = GROEPEN.map(g => ({ dataset: { groepknop: g }, attrs: {}, tabIndex: 0, cls: new Set(),
    classList: { toggle(c, aan) { aan ? knoppen.find(k => k.classList === this).cls.add(c) : knoppen.find(k => k.classList === this).cls.delete(c) } },
    setAttribute(k, v) { this.attrs[k] = v } }))
  return { lijsten, blokken, knoppen,
    querySelectorAll: s => s === '[data-widgetgroep]' ? blokken : s === '[data-groepknop]' ? knoppen : [],
    querySelector: s => { const m = s.match(/data-widgetgroep="(\w+)"\] \.widget-list/); return m ? lijsten[m[1]] || null : null } }
}
const opslag = { d: {}, getItem(k) { return this.d[k] ?? null }, setItem(k, v) { this.d[k] = String(v) } }
const p = nep()
assert.equal(bewaardeGroep(opslag), 'sociaal', 'nog niets gekozen = Sociaal')
kiesGroep(p, 'games', opslag)
assert.deepEqual(p.blokken.map(b => b.hidden), [true, true, false])
assert.deepEqual(p.knoppen.map(k => k.attrs['aria-selected']), ['false', 'false', 'true'])
assert.deepEqual(p.knoppen.map(k => k.tabIndex), [-1, -1, 0])
assert.ok(p.knoppen[2].cls.has('aan') && !p.knoppen[0].cls.has('aan'))
assert.equal(bewaardeGroep(opslag), 'games', 'de keuze blijft bewaard')
kiesGroep(p, 'onzin', opslag); assert.equal(bewaardeGroep(opslag), 'games', 'een onbekende groep doet niets')
opslag.d.fibro_widgetgroep = 'xyz'; assert.equal(bewaardeGroep(opslag), 'sociaal')
assert.equal(bewaardeGroep({ getItem() { throw new Error('geblokkeerd') } }), 'sociaal', 'opslag geblokkeerd')
const rij = {}
assert.equal(zetInGroep(p, rij, 'geomon', { ookBijGames: true }), true); assert.equal(rij.parentNode, p.lijsten.games)
const rij2 = {}; zetInGroep(p, rij2, 'mix_123'); assert.equal(rij2.parentNode, p.lijsten.widgets)
assert.equal(zetInGroep(null, {}, 'mood'), false)
console.log('PASS: kiesGroep: alleen de gekozen lijst open, keuze bewaard; zetInGroep zet een Store-rij goed')
