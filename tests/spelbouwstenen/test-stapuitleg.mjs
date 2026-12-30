// test-stapuitleg.mjs (30 dec 2026, Marcel): de oefenpotjes van OpenDuelyst en Tanks of Freedom, zonder scherm nagespeeld:
// elke zet die de uitleg vraagt kan echt, ook na bewaren en verdergaan, en aan het eind win je. Alles ook in het Engels.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as D from '../../duelyst.js'
import * as DL from '../../duelyst-les.js'
import * as K from '../../tanks.js'
import * as TL from '../../tanks-les.js'
const kopie = s => JSON.parse(JSON.stringify(s))

let spel = DL.begin()
for (const s of DL.STAPPEN) {
  spel = kopie(spel)
  assert.equal(spel.winnaar, null, s.id); assert.equal(spel.aan, 0, s.id)
  if (typeof s.wijs === 'function') assert.ok(s.wijs(spel), s.id + ': wijst iets aan')
  if (!s.zet) continue
  const z = s.zet(spel); assert.ok(DL.zelfde(z, s.zet(spel)))
  if (z.soort === 'einde') {
    D.eindeBeurt(spel); assert.equal(spel.aan, 1)
    for (const v of s.vijand) assert.ok(D.doeZet(spel, 1, v(spel)), s.id + ': zet van de vijand')
    D.eindeBeurt(spel)
  } else if (z.soort === 'vervang') { assert.ok(D.magVervangen(spel, 0, z.index), s.id); D.vervang(spel, 0, z.index) } else assert.ok(D.doeZet(spel, 0, z), 'duelyst ' + s.id + ' ' + JSON.stringify(z))
  if (s.id === 'loop') assert.equal(spel.spelers[0].mana, 3, 'de manabron geeft mana')
  if (s.id === 'spreuk') assert.equal(spel.eenheden.filter(e => e.speler === 1).length, 1, 'de spreuk verslaat de minion')
}
assert.equal(spel.winnaar, 0, 'OpenDuelyst: gewonnen aan het eind')

spel = TL.begin()
for (const s of TL.STAPPEN) {
  spel = kopie(spel)
  assert.equal(spel.afgelopen, false, s.id); assert.equal(spel.speler, 0, s.id)
  if (typeof s.wijs === 'function') assert.ok(s.wijs(spel), s.id)
  if (!s.zet) continue
  const z = s.zet(spel); assert.ok(TL.zelfde(z, s.zet(spel)))
  if (z.soort === 'einde') {
    K.eindeBeurt(spel)
    for (const v of s.vijand) assert.ok(K.doeZet(spel, v(spel)), s.id + ': zet van de vijand')
    assert.equal(spel.eenheden.filter(u => u.speler === 1).length, 0, 'de tank slaat terug')
    K.eindeBeurt(spel)
  } else assert.ok(K.doeZet(spel, z), 'tanks ' + s.id)
}
assert.equal(spel.winnaar, 0, 'Tanks: gewonnen aan het eind')

for (const [ui, les] of [['duelyst-ui.js', DL], ['tanks-ui.js', TL]]) {
  const bron = readFileSync(new URL('../../' + ui, import.meta.url), 'utf8')
  for (const s of les.STAPPEN) assert.ok(bron.includes("'" + s.tekst + "':"), ui + ': Engels voor stap ' + s.id)
}
console.log('stapuitleg: goed')
