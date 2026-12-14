// test-voorlezer.mjs (14 dec 2026, Marcel): voorlezer.js - een personage (Dr. Geo) laten praten met de toestelstem.
//   - kiesStem: bij Dr. Geo (een man) een Nederlandse mannenstem (iPhone Xander, Android bmh, Windows Frank), geen vrouw;
//     geen man te vinden: een andere Nederlandse stem (en dan zegt hij dat hij niet past); Engels: een Britse man
//   - spreek: de goede taal, toon en tempo; zonder passende mannenstem wat lager; een kapotte stem blijft niet hangen
//   - leesLijst: zin na zin, met opRegel; stop() breekt hem af; zonder stem: niets en geen fout
import assert from 'node:assert/strict'
const V = await import(new URL('../../voorlezer.js', import.meta.url))

const st = (name, lang) => ({ name, lang })
const iphone = [st('Ellen', 'nl-BE'), st('Claire', 'nl-NL'), st('Xander', 'nl-NL'), st('Daniel', 'en-GB'), st('Kate', 'en-GB')]
const android = [st('nl-nl-x-lfc-local', 'nl-NL'), st('nl-nl-x-bmh-local', 'nl-NL'), st('en-gb-x-gba-local', 'en-GB'), st('en-gb-x-rjs-local', 'en-GB')]
const windows = [st('Microsoft Colette - Dutch (Netherlands)', 'nl-NL'), st('Microsoft Frank - Dutch (Netherlands)', 'nl-NL')]
const man = { man: true }
assert.equal(V.kiesStem(iphone, 'nl-NL', man).stem.name, 'Xander')
assert.equal(V.kiesStem(android, 'nl-NL', man).stem.name, 'nl-nl-x-bmh-local')
assert.equal(V.kiesStem(windows, 'nl-NL', man).stem.name, 'Microsoft Frank - Dutch (Netherlands)')
assert.equal(V.kiesStem(iphone, 'en-GB', man).stem.name, 'Daniel')
assert.equal(V.kiesStem(android, 'en-GB', man).stem.name, 'en-gb-x-rjs-local')
const alleenVrouw = V.kiesStem([st('Claire', 'nl-NL')], 'nl-NL', man)
assert.equal(alleenVrouw.stem.name, 'Claire'); assert.equal(alleenVrouw.past, false)
assert.equal(V.kiesStem([st('Xander', 'nl_NL')], 'nl-NL', man).stem.name, 'Xander', 'nl_NL (Android) telt ook')
assert.equal(V.kiesStem([st('Ellen', 'nl-BE')], 'nl-NL', man).stem.name, 'Ellen', 'geen nl-NL: dan Vlaams')
assert.equal(V.kiesStem([st('Daniel', 'en-GB')], 'nl-NL', man).stem, null, 'geen Nederlands: geen stem kiezen (het toestel kiest)')
assert.equal(V.kiesStem([], 'nl-NL', man).stem, null)
assert.ok(V.KARAKTERS.drgeo.man && V.KARAKTERS.drgeo.toon < 1 && V.KARAKTERS.drgeo.tempo < 1, 'Dr. Geo: een man, wat lager en rustiger')

// een nagemaakte toestelstem
function nepToestel(stemmen, { kapot = false } = {}) {
  const gezegd = []
  let huidig = null
  const synthese = {
    getVoices: () => stemmen,
    speak(u) { gezegd.push(u); huidig = u; if (!kapot) setTimeout(() => { if (huidig === u) { huidig = null; u.onend?.() } }, 5) },
    cancel() { const u = huidig; huidig = null; u?.onerror?.() },
  }
  class Uiting { constructor(t) { this.text = t } }
  return { synthese, Uiting, gezegd }
}
{
  const t = nepToestel(iphone)
  const v = V.maakVoorlezer({ taal: 'nl-NL', karakter: V.KARAKTERS.drgeo, ...t })
  assert.equal(v.beschikbaar, true)
  assert.equal(await v.spreek('Hallo, ik ben Dr. Geo!'), true)
  const u = t.gezegd[0]
  assert.equal(u.lang, 'nl-NL'); assert.equal(u.voice.name, 'Xander')
  assert.equal(u.pitch, V.KARAKTERS.drgeo.toon); assert.equal(u.rate, V.KARAKTERS.drgeo.tempo)
  assert.equal(await v.spreek('   '), false, 'lege tekst: niets')
  // een lijst, zin na zin
  const regels = []
  await v.leesLijst(['een', 'twee', 'drie'], { opRegel: i => regels.push(i) })
  assert.deepEqual(regels, [0, 1, 2, -1])
  assert.deepEqual(t.gezegd.slice(1).map(u => u.text), ['een', 'twee', 'drie'])
  // stoppen midden in een lijst
  const r2 = []
  const p = v.leesLijst(['a', 'b', 'c', 'd'], { opRegel: i => { r2.push(i); if (i === 1) v.stop() } })
  await p
  assert.ok(!r2.includes(2) && !r2.includes(3), 'na stop niets meer (%s)' + r2)
}
{
  // geen mannenstem: wat lager
  const t = nepToestel([st('Claire', 'nl-NL')])
  const v = V.maakVoorlezer({ taal: 'nl-NL', karakter: V.KARAKTERS.drgeo, ...t })
  await v.spreek('Hallo')
  assert.ok(t.gezegd[0].pitch < V.KARAKTERS.drgeo.toon, 'lager dan normaal')
}
{
  // een kapotte toestelstem: hij blijft niet hangen
  const t = nepToestel(iphone, { kapot: true })
  const klok = { setTimeout: (f) => setTimeout(f, 20), clearTimeout }
  const v = V.maakVoorlezer({ taal: 'nl-NL', karakter: V.KARAKTERS.drgeo, ...t, klok })
  assert.equal(await v.spreek('Hallo'), false)
  assert.ok(V.maxDuur('Een zin van een paar woorden.') > 2500)
}
{
  // geen stem op dit toestel
  const v = V.maakVoorlezer({ synthese: undefined, Uiting: undefined })
  assert.equal(v.beschikbaar, false)
  assert.equal(await v.spreek('Hallo'), false)
  await v.leesLijst(['a']); v.stop()
}
console.log('test-voorlezer: goed')
