// test-browsertests-tegelijk.mjs (2 jan 2027): de regelaar van de browsertests (tests/tools/browsertests.py), met nepproeven:
// twee tegelijk, een ALLEEN-proef nooit naast een andere, en een mislukte proef krijgt één herkansing (alleen).
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../tools')
const r = spawnSync('python3', ['-I', '-B', '-c', `
import sys, json, time, threading
sys.path.insert(0, sys.argv[1])
import browsertests as B
slot = threading.Lock(); nu = set(); meest = 0; naast = []; keren = {}
B.ALLEEN = {'solo': 'proef'}
def draai(p):
    global meest
    n = p['proef']
    with slot:
        nu.add(n); meest = max(meest, len(nu)); keren[n] = keren.get(n, 0) + 1
        if len(nu) > 1 and ('solo' in nu or keren[n] > 1): naast.append(sorted(nu))
    time.sleep(0.15)
    with slot: nu.discard(n)
    return n != 'stuk' and not (n == 'wankel' and keren[n] == 1), 'uitvoer van ' + n, 0
B.draai = draai
lijst = [{'proef': n, 'duur': 1, 'naam': n} for n in ('solo', 'a', 'b', 'wankel', 'stuk', 'c')]
uit = [[t.split(':')[0] for t in l] for l in B.draai_alles(lijst, int(sys.argv[2]))]
print('UITSLAG ' + json.dumps([uit, meest, naast, keren]))
`, TOOLS, '2'], { encoding: 'utf8' })
assert.equal(r.status, 0, r.stderr)
const [[goed, wankel, mis], meest, naast, keren] = JSON.parse(r.stdout.split('UITSLAG ')[1])
assert.deepEqual(goed.sort(), ['a', 'b', 'c', 'solo'])
assert.deepEqual(wankel, ['wankel'], 'tweede keer goed = wankel, niet stil goed')
assert.deepEqual(mis, ['stuk'], 'twee keer mis = echt mis')
assert.equal(meest, 2, 'twee tegelijk, niet meer')
assert.deepEqual(naast, [], 'een ALLEEN-proef en een herkansing draaien zonder buurman')
assert.deepEqual(keren, { solo: 1, a: 1, b: 1, c: 1, wankel: 2, stuk: 2 })

// de verdeling: elke proef uit de lijst zit in precies één groepje
const v = spawnSync('python3', ['-I', '-B', '-c', `
import sys, json
sys.path.insert(0, sys.argv[1])
import browsertests as B
l = B.lees_lijst()
print(json.dumps([sorted(p['proef'] for p in l), sorted(p['proef'] for g in B.verdeel(l, 16, 2) for p in g['proeven']), sorted(B.ALLEEN)]))
`, TOOLS], { encoding: 'utf8' })
assert.equal(v.status, 0, v.stderr)
const [lijst, verdeeld, alleen] = JSON.parse(v.stdout)
assert.deepEqual(verdeeld, lijst, 'geen proef kwijt of dubbel')
for (const p of alleen) assert.ok(lijst.includes(p), p + ' staat in ALLEEN, maar niet in browsertests.txt')
console.log('test-browsertests-tegelijk: goed')
