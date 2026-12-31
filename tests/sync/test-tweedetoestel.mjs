// test-tweedetoestel.mjs (31 dec 2026) - wanneer mag er iets van je Home naar vrienden? (tweedetoestel.js, standaardwidgets.js)
import assert from 'node:assert/strict'
import { zetMerkje, isTweedeToestel, haalMerkjeWeg, deeltHome, heeftHome, laatVolgen, volgtHome } from '../../tweedetoestel.js'
import { zetStandaardWidgets } from '../../standaardwidgets.js'
const UID = 'aaaaaaaa-0000-4000-8000-000000000001', LAYOUT = 'fibro_widgets_profiel_' + UID
const maak = (begin = {}) => { const m = new Map(Object.entries(begin)); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } } }

// je eerste toestel, met een Home: gewoon delen, en er komt nooit een merkje op
{ const ls = maak({ [LAYOUT]: '[{"id":"mood","aan":true}]' }); assert.equal(deeltHome(ls, UID), true); assert.equal(zetMerkje(ls, UID), false); assert.equal(deeltHome(ls, UID), true) }
// alles zelf uitgezet is ook een keuze: dat mogen vrienden zien
{ const ls = maak({ [LAYOUT]: '[]' }); assert.equal(heeftHome(ls, UID), true); assert.equal(deeltHome(ls, UID), true) }
// een bewaarde maar lege indeling, en je sleutel was hier niet: ook een leeg toestel
{ for (const w of ['[]', '[{"id":"mood","aan":false}]', 'kapot']) { const ls = maak({ [LAYOUT]: w }); assert.equal(zetMerkje(ls, UID), true, w); assert.equal(deeltHome(ls, UID), false) } }
// een leeg toestel deelt niets, ook zonder merkje
{ const ls = maak(); assert.equal(deeltHome(ls, UID), false); assert.equal(deeltHome(ls, null), false) }
// met merkje: ook niets als er later een spel uit de Store op Home komt; pas na je eigen keuze wel
{ const ls = maak(); assert.equal(zetMerkje(ls, UID), true); assert.equal(isTweedeToestel(ls, UID), true)
  ls.setItem(LAYOUT, '[{"id":"spel_pesten","aan":true}]'); assert.equal(deeltHome(ls, UID), false)
  haalMerkjeWeg(ls, UID); assert.equal(deeltHome(ls, UID), true) }
// je Home uit de reservekopie op een toestel dat meekijkt: je ziet hem, maar er gaat niets naar vrienden, ook niet na opnieuw inloggen
{ const ls = maak({ [LAYOUT]: '[{"id":"mood","aan":true}]' }); assert.equal(volgtHome(ls, UID), false); assert.equal(laatVolgen(ls, UID), true)
  assert.equal(volgtHome(ls, UID), true); assert.equal(isTweedeToestel(ls, UID), true); assert.equal(deeltHome(ls, UID), false)
  assert.equal(zetMerkje(ls, UID), true); assert.equal(volgtHome(ls, UID), true); haalMerkjeWeg(ls, UID); assert.equal(deeltHome(ls, UID), true); assert.equal(volgtHome(ls, UID), false) }
// een ander account op hetzelfde toestel heeft er geen last van
{ const ls = maak(); zetMerkje(ls, UID); const ander = 'bbbbbbbb-0000-4000-8000-000000000002'; ls.setItem('fibro_widgets_profiel_' + ander, '[]'); assert.equal(deeltHome(ls, ander), true) }
// geen opslag: niets delen en niet vastlopen
{ const kapot = { getItem() { throw new Error('dicht') }, setItem() { throw new Error('dicht') }, removeItem() { throw new Error('dicht') } }
  assert.equal(deeltHome(kapot, UID), false); assert.equal(zetMerkje(kapot, UID), false); haalMerkjeWeg(kapot, UID) }
// een nieuw account krijgt de standaard-widgets, maar niet op een tweede toestel (dan zou de echte Home bij vrienden weg zijn)
{ const inlog = { 'sb-x-auth-token': JSON.stringify({ user: { id: UID, created_at: new Date().toISOString() } }) }
  assert.equal(zetStandaardWidgets(maak(inlog), UID), true)
  const ls = maak(inlog); zetMerkje(ls, UID); assert.equal(zetStandaardWidgets(ls, UID), false); assert.equal(ls.getItem(LAYOUT), null) }
console.log('ok: tweedetoestel')
