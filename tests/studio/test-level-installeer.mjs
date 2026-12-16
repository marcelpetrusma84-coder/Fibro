// Het installatiescript van de 🧱 Leveleditor (tests/tools/studio-level-installeer.mjs, 16 dec 2026), in een kopie.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, symlinkSync, readdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { leegLevel } from '../../levelbewerk.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tmp = mkdtempSync(path.join(os.tmpdir(), 'levels-'))
try {
  for (const n of readdirSync(REPO)) { if (['.git', 'node_modules', 'sprongbot-levels.js'].includes(n)) continue; symlinkSync(path.join(REPO, n), path.join(tmp, n)) }
  copyFileSync(path.join(REPO, 'sprongbot-levels.js'), path.join(tmp, 'sprongbot-levels.js'))
  const json = path.join(tmp, 'sprongbot.stekkylevels.json')
  const draai = (inhoud, ...extra) => { writeFileSync(json, typeof inhoud === 'string' ? inhoud : JSON.stringify(inhoud)); return spawnSync(process.execPath, [path.join(REPO, 'tests/tools/studio-level-installeer.mjs'), json, '--map', tmp, ...extra], { encoding: 'utf8' }) }
  const goed = { formaat: 'stekky-levels', versie: 1, spel: 'sprongbot', levels: [
    { naam: ['Proefhal', 'Test hall'], kaart: leegLevel(24, 10) }, { naam: ['Tweede', 'Second'], kaart: leegLevel(40, 12) }] }
  let r = draai(goed)
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /2 level\(s\): Proefhal, Tweede/)
  const bron = readFileSync(path.join(tmp, 'sprongbot-levels.js'), 'utf8')
  assert.ok(bron.startsWith(readFileSync(path.join(REPO, 'sprongbot-levels.js'), 'utf8').split('export const LEVELS')[0]), 'de kop met uitleg blijft')
  const { LEVELS } = await import(pathToFileURL(path.join(tmp, 'sprongbot-levels.js')).href + '?x=1')
  assert.deepEqual(LEVELS, goed.levels)
  // fout: geen platformspel, kapotte JSON, een level zonder deur, een deur die niet te halen is
  r = draai({ ...goed, spel: 'pesten' }); assert.notEqual(r.status, 0); assert.match(r.stderr, /geen spel met levels/)
  r = draai('{kapot'); assert.notEqual(r.status, 0); assert.match(r.stderr, /geen geldige JSON/)
  r = draai({ ...goed, levels: [{ naam: ['a', 'b'], kaart: leegLevel(20, 10).map(x => x.replace('D', '.')) }] }); assert.notEqual(r.status, 0); assert.match(r.stderr, /zet een deur neer/)
  const muur = leegLevel(20, 10).map((x, y) => y < 8 ? x.slice(0, 10) + '#' + x.slice(11) : x)   // een muur tot het plafond
  r = draai({ ...goed, levels: [{ naam: ['Muur', 'Wall'], kaart: muur }] }); assert.notEqual(r.status, 0); assert.match(r.stderr, /niet te halen: Level 1 \(Muur\)/)
  r = draai({ ...goed, levels: [{ naam: ['Muur', 'Wall'], kaart: muur }] }, '--toch'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Let op/)
} finally { rmSync(tmp, { recursive: true, force: true }) }
console.log('PASS: het installatiescript van de leveleditor zet de levels in <id>-levels.js')

// 17 dec 2026: Runner & Gunner (runner-gunner-levels.js): eigen tegels en een gebied per level
{
  const tmp2 = mkdtempSync(path.join(os.tmpdir(), 'levels-rg-'))
  try {
    for (const n of readdirSync(REPO)) { if (['.git', 'node_modules', 'runner-gunner-levels.js'].includes(n)) continue; symlinkSync(path.join(REPO, n), path.join(tmp2, n)) }
    copyFileSync(path.join(REPO, 'runner-gunner-levels.js'), path.join(tmp2, 'runner-gunner-levels.js'))
    const json = path.join(tmp2, 'endlessrunner.stekkylevels.json')
    const draai = (inhoud, ...extra) => { writeFileSync(json, JSON.stringify(inhoud)); return spawnSync(process.execPath, [path.join(REPO, 'tests/tools/studio-level-installeer.mjs'), json, '--map', tmp2, ...extra], { encoding: 'utf8' }) }
    const kaart = leegLevel(30, 11).map((r, y) => y === 8 ? r.slice(0, 8) + 'bvlO' + r.slice(12) : r)
    const goed = { formaat: 'stekky-levels', versie: 1, spel: 'endlessrunner', levels: [{ naam: ['Blokkenbaan', 'Block run'], thema: 'ijs', kaart }] }
    let r = draai(goed)
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /runner-gunner-levels\.js heeft nu 1 level/)
    const { LEVELS } = await import(pathToFileURL(path.join(tmp2, 'runner-gunner-levels.js')).href + '?x=2')
    assert.deepEqual(LEVELS, goed.levels, 'met het gebied erbij')
    r = draai({ ...goed, levels: [{ ...goed.levels[0], thema: 'maan' }] }); assert.notEqual(r.status, 0); assert.match(r.stderr, /onbekend thema/)
    r = draai({ ...goed, levels: [{ ...goed.levels[0], kaart: kaart.map(x => x.replace('b', 'Q')) }] }); assert.notEqual(r.status, 0); assert.match(r.stderr, /Onbekende tegel: Q|onbekende tegel: Q/)
    // een Sprongbot-tegel (^ stekels) bestaat niet in Runner & Gunner
    r = draai({ ...goed, levels: [{ ...goed.levels[0], kaart: kaart.map((x, y) => y === 8 ? x.slice(0, 20) + '^' + x.slice(21) : x) }] }); assert.notEqual(r.status, 0); assert.match(r.stderr, /tegel: \^/)
  } finally { rmSync(tmp2, { recursive: true, force: true }) }
  console.log('PASS: ook voor Runner & Gunner (eigen tegels en een gebied)')
}
