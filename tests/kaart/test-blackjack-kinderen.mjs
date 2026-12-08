import assert from 'node:assert/strict'
import { kinderKaart, rekenHand } from '../../blackjack-kinderen.js'

assert.deepEqual(rekenHand(['hA', 's9', 'k5']), { waarden: [1, 9, 5], totaal: 15 })
assert.deepEqual(rekenHand(['hA', 'sA', 'k9']), { waarden: [1, 11, 9], totaal: 21 })
assert.deepEqual(rekenHand(['hB', 'sV']), { waarden: [10, 10], totaal: 20 })
assert.match(kinderKaart('k6'), /<svg/)
assert.equal((kinderKaart('k6').match(/<circle cx=/g) || []).length, 10)
console.log('ok: blackjack telkaarten en azen')
