import assert from 'node:assert/strict'
import { leesScorestem, maakScorestem } from '../../blackjack-stem.js'

const storage = tekst => ({ getItem: () => tekst })
assert.deepEqual(leesScorestem(storage('kapot')), { aan: false, taal: 'nl', wie: 'beide' })
assert.deepEqual(leesScorestem(storage('{"aan":true,"taal":"fr","wie":"iedereen"}')),
  { aan: true, taal: 'nl', wie: 'beide' })

const uitingen = []
const nederlands = { lang: 'nl-NL' }, engels = { lang: 'en-GB' }
let annuleringen = 0, magSpreken = true
const synthese = {
  getVoices: () => [nederlands, engels],
  speak: uiting => uitingen.push(uiting),
  cancel: () => { annuleringen++ },
}
const instelling = { aan: false, taal: 'nl', wie: 'beide' }
const stem = maakScorestem({ synthese, Uiting: class { constructor(tekst) { this.text = tekst } },
  instelling: () => instelling, magSpreken: () => magSpreken })

await stem.spreek('ik', 16)
assert.equal(uitingen.length, 0, 'uitgeschakeld blijft stil')
instelling.aan = true
const begin = Date.now()
let zichtbaar = false
const klaar = stem.spreek('ik', 16).then(() => { zichtbaar = true })
assert.equal(zichtbaar, false, 'de zichtbare score wacht op de stem')
assert.equal(uitingen[0].text, 'Jij, 16')
assert.equal(uitingen[0].voice, nederlands)
uitingen[0].onstart()
await klaar
assert.ok(Date.now() - begin >= 140, 'de stem krijgt een fractie voorsprong')
uitingen[0].onend()

instelling.wie = 'bank'
await stem.spreek('ik', 18)
assert.equal(uitingen.length, 1, 'alleen bank slaat eigen scores over')
instelling.taal = 'en'
const bank = stem.spreek('bank', 19)
assert.equal(uitingen[1].text, 'Dealer, 19')
assert.equal(uitingen[1].voice, engels)
stem.stop()
await bank
assert.equal(annuleringen, 1, 'stoppen geeft de animatie direct vrij')

magSpreken = false
await stem.spreek('bank', 20)
assert.equal(uitingen.length, 2, 'geluid uit of pauze blijft stil')
magSpreken = true
instelling.wie = 'ik'
await stem.spreek('bank', 20)
assert.equal(uitingen.length, 2, 'alleen eigen score slaat bank over')
instelling.wie = 'beide'
const fout = stem.spreek('ik', 21)
uitingen[2].onerror()
await fout
assert.equal(uitingen[2].lang, 'en-GB')

const zonderStart = stem.spreek('bank', 17)
await zonderStart
stem.stop()
assert.equal(annuleringen, 2, 'een stem zonder startsein houdt het spel niet tegen')

const geenStem = maakScorestem({ instelling: () => instelling, synthese: null, Uiting: null })
await geenStem.spreek('ik', 16)
assert.equal(geenStem.beschikbaar, false, 'zonder spraakondersteuning blijft het spel doorgaan')
console.log('ok: Black Jack-spraakkeuze, taal, timing en annuleren')
