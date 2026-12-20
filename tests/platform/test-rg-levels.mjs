// Runner & Gunner: levels (17 dec 2026, Marcel). De vaste levels, de tegels, het omzetten naar de platformmotor en de
// controle "is het einde te halen?" (ook als je blokken kapot moet schieten).
import assert from 'node:assert/strict'
globalThis.window ||= {}
const RG = await import('../../runner-gunner-ui.js')
const L = await import('../../levelbewerk.js')
const { LEVELS } = await import('../../runner-gunner-levels.js')
const { LEVEL_SPELLEN, levelSpel } = await import('../../levelspellen.js')

assert.deepEqual(RG.LEVEL_TEKENS.slice().sort(), ['#', '-', '.', 'D', 'O', 'S', 'b', 'f', 'l', 'o', 'v', '~', 'm', 'M', 'w', 'H', 'T', 'p', 'h', 'C'].sort(), 'de tegels van Runner & Gunner (18 dec 2026: ook de nieuwe stenen)')
assert.equal(RG.EDITOR_THEMAS.length, 8, 'de acht gebieden')
assert.ok(LEVELS.length >= 2, 'er zijn vaste levels')
for (const l of LEVELS) {
  assert.equal(l.kaart.length, RG.LEVEL_HOOGTE, l.naam[0] + ': 11 rijen hoog')
  assert.deepEqual(L.controleer(l.kaart, { tekens: RG.LEVEL_TEKENS }), [], l.naam[0])
  assert.ok(RG.EDITOR_THEMAS.some(t => t.id === l.thema), l.naam[0] + ': een bestaand gebied')
  assert.ok(RG.kanGehaald(l.kaart, 5e6), l.naam[0] + ': het einde is te halen')
  assert.deepEqual(L.uitCode(L.naarCode(l.kaart), { tekens: RG.LEVEL_TEKENS }), l.kaart, 'als code heen en terug')
}
assert.deepEqual(L.valideerLevelbestand({ formaat: L.FORMAAT, versie: 1, spel: 'endlessrunner', levels: LEVELS }, { tekens: RG.LEVEL_TEKENS, themas: RG.EDITOR_THEMAS.map(t => t.id) }), [])
// een nieuw level: 11 hoog, klopt en is te halen
const nieuw = RG.nieuweLevelKaart()
assert.equal(nieuw.length, 11); assert.deepEqual(L.controleer(nieuw, { tekens: RG.LEVEL_TEKENS }), []); assert.ok(RG.kanGehaald(nieuw))
// omzetten naar de platformmotor
assert.deepEqual(RG.naarMotor(['#bv-~oOlfSD']), ['###-.oox.SD'])
// een muur van grond tot boven: niet te halen; een muur van blokken: wel (die schiet je kapot)
const muur = c => nieuw.map((r, y) => y < 9 ? r.slice(0, 15) + c + r.slice(16) : r)
assert.equal(RG.kanGehaald(muur('#')), false, 'een muur van grond')
assert.equal(RG.kanGehaald(muur('b')), true, 'een muur van blokken kun je kapotschieten')
// een code met tegels van een ander spel (stekels ^) klopt niet voor Runner & Gunner
assert.equal(L.uitCode(L.naarCode(nieuw.map(r => r.replace('S', '^'))), { tekens: RG.LEVEL_TEKENS }), null)
// in de Studio-lijst
assert.ok(levelSpel('endlessrunner') && levelSpel('endlessrunner').levels === 'runner-gunner-levels.js')
assert.ok(LEVEL_SPELLEN.some(s => s.id === 'sprongbot'), 'Sprongbot staat er ook in')
console.log('Runner & Gunner levels: alles goed')

// 17 dec 2026 (Marcel: in Studio zag hij nog het oude proefspel): de spellen moeten geladen worden met een vast pad,
// zodat bouw-site.mjs er een vingerafdruk achter zet. Een aan elkaar geplakt pad met ?v=1 bleef in het geheugen hangen.
{
  const { readFileSync } = await import('node:fs')
  const ls = readFileSync(new URL('../../levelspellen.js', import.meta.url), 'utf8')
  assert.match(ls, /import\('\.\/runner-gunner-ui\.js\?v=\d+'\)/, 'Runner & Gunner met een vast pad')
  const ui = readFileSync(new URL('../../studio-level-ui.js', import.meta.url), 'utf8')
  assert.doesNotMatch(ui, /import\('\.\/' \+/, 'Studio plakt geen paden aan elkaar')
  const { bouw } = await import('../tools/bouw-site.mjs')
  assert.equal(typeof bouw, 'function')
  for (const s of LEVEL_SPELLEN) { const m = await s.laad(); assert.ok(Array.isArray(m.LEVELS) && m.LEVELS.length, s.id + ': de levels komen uit het spel zelf') }
  console.log('Runner & Gunner levels: vaste paden goed')
}
