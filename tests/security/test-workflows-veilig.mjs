// test-workflows-veilig.mjs (11 dec 2026, beveiligingstestset): de automatische klusjes op GitHub
// (.github/workflows/*.yml) kunnen niet worden misbruikt.
//  1. Elke workflow zegt bovenaan welke rechten hij heeft (permissions:), zodat hij niet vanzelf alles mag.
//  2. Geen pull_request_target: die draait code van een vreemde pull request mét de geheimen van Stekky.
//  3. Geen tekst van buitenaf (titel van een pull request, naam van een branch, tekst van een issue of commit) direct
//     in een run:-stap. Daarmee kan iemand eigen opdrachten laten uitvoeren ("script injection"). Wel goed: via env:.
//  4. Geheimen nooit met echo of cat op het scherm (de logboeken van een openbare repo zijn openbaar).
//  5. Acties alleen van bekende makers (actions/, gradle/) of vastgezet op een volledige commit.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'

const MAP = path.join(REPO, '.github/workflows')
const bestanden = readdirSync(MAP).filter(f => /\.ya?ml$/.test(f)).sort()
assert.ok(bestanden.length >= 4, 'workflows gevonden')
const GEVAARLIJK = /\$\{\{\s*github\.(?:event\.(?:issue|pull_request|comment|review|review_comment|head_commit|commits|pages|discussion)\b|head_ref)/
const BEKEND = /^(actions|gradle|github)\//
const fout = []

for (const f of bestanden) {
  const t = readFileSync(path.join(MAP, f), 'utf8')
  const regels = t.split('\n')
  if (!/^permissions:/m.test(t)) fout.push(f + ': geen permissions: bovenaan')
  if (/^\s*pull_request_target\s*:/m.test(t)) fout.push(f + ': pull_request_target')
  // run:-blokken: de regel met run: en alle regels die dieper inspringen
  for (let i = 0; i < regels.length; i++) {
    const m = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(regels[i])
    if (!m) continue
    const diepte = m[1].length
    const blok = [m[2]]
    for (let j = i + 1; j < regels.length && (regels[j].trim() === '' || /^\s*/.exec(regels[j])[0].length > diepte); j++) blok.push(regels[j])
    const code = blok.join('\n')
    if (GEVAARLIJK.test(code)) fout.push(f + ':' + (i + 1) + ' tekst van buitenaf direct in een run:-stap (zet hem in env:)')
    if (/\b(echo|cat|printf)\b[^\n|]*\$\{\{\s*secrets\./.test(code)) fout.push(f + ':' + (i + 1) + ' een geheim gaat naar het scherm')
  }
  for (const m of t.matchAll(/uses:\s*([^\s#]+)/g)) {
    const actie = m[1]
    if (actie.startsWith('./')) continue
    if (!BEKEND.test(actie) && !/@[0-9a-f]{40}$/.test(actie)) fout.push(f + ': actie ' + actie + ' van een onbekende maker, niet vastgezet op een commit')
  }
}

// De controle zelf werkt
assert.ok(GEVAARLIJK.test('echo "${{ github.event.pull_request.title }}"'))
assert.ok(GEVAARLIJK.test('git checkout ${{ github.head_ref }}'))
assert.ok(!GEVAARLIJK.test('if [ "${{ github.event_name }}" = "push" ]'))

assert.deepEqual(fout, [], 'Workflows die misbruikt kunnen worden:\n  ' + fout.join('\n  '))
console.log('test-workflows-veilig: ' + bestanden.length + ' workflows, met vaste rechten en zonder tekst van buitenaf in run:')
