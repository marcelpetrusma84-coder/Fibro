// Torenbouw (24 dec 2026): de punten en levens uit Tower Building (vendor/torenbouw/spel/utils.js, BMQB, MIT) en de
// hulpjes van Stekky (torenbouw.js).
import assert from 'node:assert/strict'
import * as U from '../../vendor/torenbouw/spel/utils.js'
import * as C from '../../vendor/torenbouw/spel/constant.js'
import * as TB from '../../torenbouw.js'

// een nagemaakte motor: alleen de variabelen en het geluid
function motor(option = {}) {
  const v = { [C.gameUserOption]: option, [C.successCount]: 0, [C.failedCount]: 0, [C.gameScore]: 0, [C.gameStartNow]: true }
  const geluid = []
  return { v, geluid, height: 1000, width: 600, utils: { random: (a, b) => (a + b) / 2 },
    getVariable(k, d = null) { if (v[k]) return v[k]; if (d !== null) { v[k] = d; return d } return null },
    setVariable(k, w) { v[k] = w }, playAudio(n) { geluid.push(n) }, pauseAudio() {} }
}

// 1. Punten: 25 per verdieping, perfect geeft er 25 bij voor elke perfect op een rij
{
  const s = []
  const e = motor({ setGameScore: x => s.push(x) })
  U.addScore(e, false); assert.equal(e.v[C.gameScore], 25)
  U.addScore(e, true); assert.equal(e.v[C.gameScore], 25 + 25 + 25)
  U.addScore(e, true); assert.equal(e.v[C.gameScore], 75 + 25 + 50, 'twee keer perfect op een rij: 50 extra')
  U.addScore(e, false); assert.equal(e.v[C.gameScore], 150 + 25, 'niet perfect: de reeks begint opnieuw')
  assert.deepEqual(s, [25, 75, 150, 175])
}

// 2. Levens: na 3 missers is het voorbij (met het game-over-geluid)
{
  const f = []
  const e = motor({ setGameFailed: x => f.push(x) })
  U.addFailedCount(e); U.addFailedCount(e)
  assert.equal(e.v[C.gameStartNow], true)
  U.addFailedCount(e)
  assert.deepEqual(f, [1, 2, 3]); assert.equal(e.v[C.gameStartNow], false); assert.deepEqual(e.geluid, ['game-over'])
  assert.equal(TB.LEVENS, 3)
}

// 3. Hoe hoger, hoe moeilijker: de kraan zwaait wijder
{
  const e = motor({})
  assert.equal(U.getAngleBase(e), 30)
  e.v[C.successCount] = 12; assert.equal(U.getAngleBase(e), 60)
  e.v[C.successCount] = 25; assert.equal(U.getAngleBase(e), 80)
  assert.equal(U.getLandBlockVelocity(motor({}), 1000), 0, 'in het begin staat de toren stil')
  // de test-stand van Stekky: een kraan die stil hangt
  assert.equal(U.getSwingBlockVelocity(motor({ hookSpeed: () => 0 }), 1234), 0)
}

// 4. Stekky: de uitslag en de maat van het canvas
assert.deepEqual(TB.uitslag({ punten: 150, verdiepingen: 5, record: 100 }), { punten: 150, verdiepingen: 5, nieuwRecord: true })
assert.equal(TB.uitslag({ punten: 50, record: 100 }).nieuwRecord, false)
assert.equal(TB.uitslag({ punten: 0, record: 0 }).nieuwRecord, false)
assert.deepEqual(TB.canvasMaat(390, 786), { breed: 390, hoog: 786 })
assert.deepEqual(TB.canvasMaat(1280, 742), { breed: 495, hoog: 742 }, 'op een breed scherm: hoogstens 2 : 3')

console.log('OK test-torenbouw')
