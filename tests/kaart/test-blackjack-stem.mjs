import assert from 'node:assert/strict'
import { leesScorestem, maakScorestem } from '../../blackjack-stem.js'

const wacht = ms => new Promise(resolve => setTimeout(resolve, ms))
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

let zichtbaar = 0
await stem.spreek('ik', 4, { toonScore: () => zichtbaar++ })
assert.equal(uitingen.length, 0, 'uitgeschakeld blijft stil')
assert.equal(zichtbaar, 1, 'zonder stem verschijnt de score direct')
instelling.aan = true
let klaar = false
const eerste = stem.spreek('ik', 4, { toonScore: () => zichtbaar++ }).then(() => { klaar = true })
const uiting = uitingen.at(-1)
assert.equal(uiting.text, 'Jij, 4')
assert.equal(uiting.voice, nederlands)
uiting.onstart()
assert.equal(zichtbaar, 1, 'de zichtbare score wacht kort op de spraakstart')
await wacht(190)
assert.equal(zichtbaar, 2, 'de score verschijnt terwijl de stem nog spreekt')
assert.equal(klaar, false, 'ook na de visuele voorsprong wacht de volgende kaart op het spraakeinde')
uiting.onend()
await eerste
assert.equal(klaar, true)
assert.equal(zichtbaar, 2, 'de score wordt maar eenmaal getoond')

async function zeg(wie, punten, tekst, stemkeuze = nederlands) {
  const p = stem.spreek(wie, punten)
  const u = uitingen.at(-1)
  assert.equal(u.text, tekst)
  assert.equal(u.voice, stemkeuze)
  u.onstart(); u.onend()
  await p
}
await zeg('ik', 8, '8')
await zeg('ik', 12, '12')
await zeg('bank', 4, 'Bank, 4')
await zeg('bank', 14, '14')
await zeg('ik', 22, 'Jammer, te veel')
await zeg('bank', 21, 'Super, 21')
stem.nieuweRonde()
await zeg('ik', 6, 'Jij, 6')
await zeg('bank', 5, 'Bank, 5')

instelling.taal = 'en'
stem.nieuweRonde()
await zeg('ik', 4, 'You, 4', engels)
await zeg('bank', 4, 'Dealer, 4', engels)
await zeg('bank', 14, '14', engels)
await zeg('bank', 22, 'Too bad, bust', engels)
await zeg('ik', 21, 'Super, 21', engels)

instelling.wie = 'bank'
let aantal = uitingen.length
await stem.spreek('ik', 18)
assert.equal(uitingen.length, aantal, 'alleen bank slaat eigen scores over')
const bank = stem.spreek('bank', 19)
stem.stop()
await bank
assert.equal(annuleringen, 1, 'stoppen geeft de animatie direct vrij')

magSpreken = false
aantal = uitingen.length
await stem.spreek('bank', 20)
assert.equal(uitingen.length, aantal, 'geluid uit of pauze blijft stil')
magSpreken = true
instelling.wie = 'ik'
await stem.spreek('bank', 20)
assert.equal(uitingen.length, aantal, 'alleen eigen score slaat bank over')
instelling.wie = 'beide'
const fout = stem.spreek('ik', 21)
uitingen.at(-1).onerror()
await fout

const zonderStart = stem.spreek('bank', 17)
await zonderStart
assert.equal(annuleringen, 2, 'een stem zonder startsein houdt het spel niet tegen')

// Zelfs een onmiddellijke volgende kaart mag de vorige uitspraak niet afbreken.
stem.nieuweRonde()
aantal = uitingen.length
const reeks = (async () => {
  await stem.spreek('bank', 4)
  await stem.spreek('bank', 14)
})()
uitingen.at(-1).onstart()
await wacht(190)
assert.equal(uitingen.length, aantal + 1, 'geen tweede score zolang de eerste nog wordt uitgesproken')
uitingen.at(-1).onend()
await wacht(0)
assert.equal(uitingen.at(-1).text, '14')
uitingen.at(-1).onstart(); uitingen.at(-1).onend()
await reeks
assert.equal(annuleringen, 2, 'de reeks breekt geen uitspraak af')

const geenStem = maakScorestem({ instelling: () => instelling, synthese: null, Uiting: null })
await geenStem.spreek('ik', 16)
assert.equal(geenStem.beschikbaar, false, 'zonder spraakondersteuning blijft het spel doorgaan')
console.log('ok: Black Jack-spraak, onderwerp per ronde, resultaat, zichtbaarheid en wachten op uitspreken')
