import assert from 'node:assert/strict'
import { bloodBeschikbaar } from '../../blood-ai.js'
const game = process.argv[2]
assert.equal(bloodBeschikbaar(game), process.env.STEKKY_AI !== 'javascript')
const S = await import('../../' + game + '.js')
const results = []
for (const niveau of ['makkelijk', 'normaal', 'moeilijk']) {
  const s = game === 'tanks' ? S.nieuwSpel({ niveau, computer: [true, true] }) : S.nieuwSpel({ niveau, zaad: 81, computer: [true, true] })
  if (game === 'duelyst') { S.omruilen(s, 0, []); S.omruilen(s, 1, []) }
  let count = 0
  for (let i = 0; i < 12; i++) {
    const z = game === 'tanks' ? S.computerZet(s) : S.computerZet(s, s.aan)
    if (!z) { if (game === 'duelyst' && s.winnaar === null) { S.eindeBeurt(s); continue } break }
    count++
    results.push(game === 'tanks' ? S.zetBericht(z) : z)
    assert(game === 'tanks' ? S.doeZet(s, z) : S.doeZet(s, s.aan, z))
  }
  assert(count > 0, game + ': actually exercised computer moves')
  results.push(s)
}
console.log(JSON.stringify(results))
