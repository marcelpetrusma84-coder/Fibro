// alle-tests.mjs (3 nov 2026): draait alle Node-tests van Fibro achter elkaar (ook op GitHub, bij elke pull request).
// Elk bestand tests/**/*.mjs (niet tests/tools, tests/fixtures, tests/gen) met node, plus de proeven van de
// pushfunctie (tests/tools/proef46, proef50, proef229, proef233, proef235, proef266, proef280, proef300; die slaan zichzelf over zonder typescript).
// Uitslag per test; eindigt met fout (exit 1) als er een mislukt.   node tests/alle-tests.mjs
// 2 jan 2027 (Marcel: "tests sneller"): vier tests tegelijk (TEGELIJK=1 = één voor één). Mislukt er een, dan draait hij nog
// één keer alleen; lukt het dan wel, dan staat hij er als WANKEL bij (hij kon niet tegen de drukte).
import { readdirSync, statSync } from 'node:fs'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tests = []
function zoek(map) {
  for (const naam of readdirSync(map).sort()) {
    const p = path.join(map, naam), rel = path.relative(REPO, p).split(path.sep).join('/')
    if (statSync(p).isDirectory()) { if (!/^tests\/(tools|fixtures|gen)$/.test(rel)) zoek(p) }
    else if (naam.endsWith('.mjs') && rel !== 'tests/alle-tests.mjs') tests.push(rel)
  }
}
zoek(path.join(REPO, 'tests'))
for (const t of ['proef46', 'proef50', 'proef229', 'proef233', 'proef235', 'proef266', 'proef280', 'proef300']) tests.push('tests/tools/' + t + '.mjs')

const TEGELIJK = Math.max(1, Number(process.env.TEGELIJK) || 4)
const draai = t => new Promise(klaar => {
  const k = spawn(process.execPath, [t], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000 })
  let uit = '', err = ''
  k.stdout.setEncoding('utf8').on('data', d => { uit += d })
  k.stderr.setEncoding('utf8').on('data', d => { err += d })
  k.on('error', e => klaar({ ok: false, uit: String(e) }))
  k.on('close', code => klaar({ ok: code === 0, uit: uit + err }))
})
const uitslag = new Map(), rij = [...tests]
await Promise.all(Array.from({ length: TEGELIJK }, async () => {
  while (rij.length) { const t = rij.shift(); uitslag.set(t, await draai(t)) }
}))

let goed = 0
const mis = [], wankel = []
for (const t of tests) {
  let r = uitslag.get(t)
  if (!r.ok && TEGELIJK > 1) { r = await draai(t); if (r.ok) wankel.push(t) }
  if (r.ok) { goed++; console.log((wankel.includes(t) ? 'WANKEL ' : 'OK    ') + t) }
  else {
    mis.push(t)
    console.log('FOUT  ' + t)
    for (const regel of r.uit.trim().split('\n').filter(Boolean).slice(-12)) console.log('        ' + regel)
  }
}
if (wankel.length) console.log('\nWankel (pas goed toen hij alleen draaide): ' + wankel.join(', '))
console.log('\n' + goed + ' van ' + tests.length + ' tests goed' + (mis.length ? '; mislukt: ' + mis.join(', ') : ''))
process.exit(mis.length ? 1 : 0)
