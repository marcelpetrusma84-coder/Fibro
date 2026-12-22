// Het kale platformspel uit Stekky Studio (18 dec 2026, Marcel): platformpakket.js en het installeerscript
// tests/tools/studio-platform-installeer.mjs (in een kopie van de app).
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, symlinkSync, readdirSync, copyFileSync, mkdirSync, existsSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
globalThis.window ||= {}
const P = await import('../../platformpakket.js')
const { leegLevel } = await import('../../levelbewerk.js')
const { maakSpel, valideerSpel } = await import('../../spelmaker.js')

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const WEBP = 'data:image/webp;base64,' + Buffer.from('RIFF....WEBPVP8 nep').toString('base64')
const MP3 = 'data:audio/mpeg;base64,' + Buffer.from('ID3 nep mp3').toString('base64')
const spel = maakSpel({ soort: 'arcade', platform: true, naam: 'Kikkersprong', naamEn: 'Frog Jump', icoon: '🐸', uitleg: 'Spring als kikker over de stenen.', uitlegEn: 'Jump over the stones as a frog.',
  regels: 'Loop en spring, pak de munten en ga door de deur. Pas op voor stekels.', met: { vriend: false }, spraak: 'uit', plaatje: WEBP, id: 'kikkersprong' })
assert.deepEqual(valideerSpel(spel), [], 'een geldig platformspel')

// ── het concept en het pakket ──
const c = P.nieuwConcept()
c.plaatjes.speler = WEBP; c.plaatjes.muur = WEBP
c.decor.push({ id: 'd1', naam: 'Boom', voor: false, maat: 3, plaatje: WEBP }, { id: 'd2', naam: 'Gras', voor: true, maat: 1 })
c.achtergronden.push({ id: 'a1', naam: 'Bos', plaatje: WEBP })
c.muziek.push({ id: 'm1', naam: 'Vrolijk', mp3: MP3, bron: 'zelf gemaakt', licentie: 'zelf' })
c.levels.push({ naam: ['Bos', 'Forest'], kaart: leegLevel(24, 10), achtergrond: 'a1', muziek: 'm1', decor: [{ d: 'd1', x: 4, y: 7 }, { d: 'd2', x: 5, y: 7 }] },
  { naam: ['Kaal', ''], kaart: leegLevel(20, 10), decor: [] })
const pk = P.maakPakket(c, spel)
assert.deepEqual(P.valideerPakket(pk), [], 'het pakket uit het concept klopt')
assert.deepEqual(Object.keys(pk.plaatjes), ['speler', 'muur'], 'alleen de vakjes met een plaatje (de rest blijft een plekhouder)')
assert.equal(pk.levels[1].naam[1], 'Kaal', 'zonder Engelse naam: de Nederlandse')
assert.equal(pk.levels[1].decor, undefined, 'geen leeg decor in het pakket')
assert.equal(pk.decor[1].plaatje, undefined, 'decor zonder plaatje = plekhouder')
assert.equal(P.vrijId(c.decor, 'd'), 'd3'); assert.equal(P.vrijId([], 'a'), 'a1')
assert.match(P.geminiPrompt(c), /16 losse stickers/)   // 14 vakjes (18 dec 2026: ook de nieuwe stenen) en 2 decor; assert.match(P.geminiPrompt(c), /Boom: decor, 3 keer zo hoog/)
assert.equal(P.dataGrootte('data:image/webp;base64,QUJD'), 3); assert.equal(P.dataGrootte('nee'), -1)
// 🎮 de besturing (22 dec 2026)
assert.equal(pk.besturing, undefined, 'vegen (standaard) staat niet in het pakket')
const BEST = { lopen: 'kruis', knoppen: [{ actie: 'spring', beeld: 'a' }, { actie: 'dash', beeld: 'dash' }] }
c.besturing = BEST
assert.deepEqual(P.maakPakket(c, spel).besturing, BEST); assert.deepEqual(P.valideerPakket(P.maakPakket(c, spel)), [])
assert.equal(pk.stijl, undefined, 'een gewoon spel: geen stijl in het pakket')
const STIJL = { soort: 'klim', snel: 0.8, hoog: 0.88, dubbel: false, doel: 'munten', auto: false }
c.stijl = STIJL; assert.deepEqual(P.maakPakket(c, spel).stijl, STIJL); assert.deepEqual(P.valideerPakket(P.maakPakket(c, spel)), []); c.stijl = undefined
c.besturing = { lopen: 'schuif', knoppen: [] }
// fouten
const fout = (wijzig, re) => { const p = JSON.parse(JSON.stringify(pk)); wijzig(p); const f = P.valideerPakket(p); assert.ok(f.some(x => re.test(x)), re + ' -> ' + f.join(' | ')) }
fout(p => { p.formaat = 'x' }, /geen platformpakket/)
fout(p => { p.plaatjes.draak = WEBP }, /Onbekend vakje/)
fout(p => { p.plaatjes.munt = 'data:text/html;base64,PGI+' }, /geen plaatje/)
fout(p => { p.plaatjes.munt = 'data:image/webp;base64,' + 'A'.repeat(220 * 1024) }, /te groot/)
fout(p => { p.decor[0].maat = 9 }, /grootte is 1 tot 4/)
fout(p => { p.decor[1].id = 'd1' }, /id klopt niet/)
fout(p => { p.decor[0].naam = '<b>' }, /rare tekens/)
fout(p => { p.levels[0].decor.push({ d: 'd7', x: 1, y: 1 }) }, /onbekend decor/)
fout(p => { p.levels[0].decor.push({ d: 'd1', x: 99, y: 1 }) }, /decor buiten het level/)
fout(p => { p.levels[0].achtergrond = 'a5' }, /onbekende achtergrond/)
fout(p => { p.levels[0].muziek = 'm9' }, /onbekende muziek/)
fout(p => { p.muziek[0].licentie = 'nc' }, /licentie/)
fout(p => { p.muziek[0].bron = '' }, /bron/)
fout(p => { p.muziek[0].mp3 = WEBP }, /geen mp3/)
fout(p => { p.levels = [] }, /geen levels/)
fout(p => { p.stijl = { soort: 'x' } }, /soort spel klopt niet/)
fout(p => { p.besturing = { lopen: 'geen', knoppen: [{ actie: 'spring', beeld: 'a' }] } }, /vanzelf lopen/)
fout(p => { p.besturing = { lopen: 'kruis', knoppen: [{ actie: 'dash', beeld: 'dash' }] } }, /knop zijn om te springen/)
fout(p => { p.besturing = { lopen: 'kruis', knoppen: [{ actie: 'spring', beeld: '"><b>' }] } }, /knop van de besturing klopt niet/)
fout(p => { p.levels[0].kaart = p.levels[0].kaart.map(r => r.replace('D', '.')) }, /deur/)
fout(p => { p.spel.platform = undefined }, /platformspel/)
// de bewegende speler (18 dec 2026): alleen mee als het vel compleet is, 4 rijen van 4
assert.equal(pk.beweging, undefined, 'zonder vel: geen beweging (de robot beweegt)')
assert.equal(P.bewegingCompleet({ lopen: [WEBP] }), false)
const cb = JSON.parse(JSON.stringify(c)); cb.beweging = Object.fromEntries(P.BEWEGING_IDS.map(r => [r, [WEBP, WEBP, WEBP, WEBP]]))
const pkb = P.maakPakket(cb, spel)
assert.deepEqual(Object.keys(pkb.beweging), ['lopen', 'rennen', 'springen', 'klimmen']); assert.deepEqual(P.valideerPakket(pkb), [], 'met een bewegende speler klopt het pakket')
assert.match(P.bewegingPrompt(c), /16 losse plaatjes/); assert.match(P.bewegingPrompt(c), /Effen witte achtergrond/); assert.match(P.geminiPrompt(c), /effen witte achtergrond/)
const foutB = (wijzig, re) => { const p = JSON.parse(JSON.stringify(pkb)); wijzig(p); const f = P.valideerPakket(p); assert.ok(f.some(x => re.test(x)), re + ' -> ' + f.join(' | ')) }
foutB(p => { p.beweging.lopen.pop() }, /4 rijen van 4/)
foutB(p => { p.beweging.dansen = p.beweging.lopen }, /4 rijen van 4/)
foutB(p => { p.beweging.springen[2] = MP3 }, /springen 3: geen plaatje/)
foutB(p => { p.beweging.rennen[0] = 'data:image/webp;base64,' + 'A'.repeat(90 * 1024) }, /te groot \(hoogstens 60 kB\)/)
console.log('PASS: het platformpakket (vakjes, beweging, decor, achtergronden, muziek, levels) wordt goed nagekeken')

// ── het installeerscript, in een kopie ──
const tmp = mkdtempSync(path.join(os.tmpdir(), 'kaal-'))
try {
  for (const n of readdirSync(REPO)) {
    if (['.git', 'node_modules', 'studio-spellen.js', 'spelicoon', 'spellen', 'assets'].includes(n)) continue
    symlinkSync(path.join(REPO, n), path.join(tmp, n))
  }
  copyFileSync(path.join(REPO, 'studio-spellen.js'), path.join(tmp, 'studio-spellen.js'))
  for (const m of ['spelicoon', 'spellen', 'assets']) mkdirSync(path.join(tmp, m))
  const json = path.join(tmp, 'kikkersprong.stekkyplatform.json')
  const draai = p => { writeFileSync(json, typeof p === 'string' ? p : JSON.stringify(p)); return spawnSync(process.execPath, [path.join(REPO, 'tests/tools/studio-platform-installeer.mjs'), json, '--map', tmp], { encoding: 'utf8' }) }
  let r = draai(pk)
  assert.equal(r.status, 0, r.stderr + r.stdout)
  assert.match(r.stdout, /Kikkersprong \(kikkersprong\) nieuw, 2 level\(s\), 2 plaatje\(s\), 2 soort\(en\) decor, 1 achtergrond\(en\), 1 muziekje\(s\)\. Nog plekhouders: vijand, plank, stekels, munt, deur, bewegend, wankel, ladder, veer, ster, hart, checkpoint\./)
  for (const f of ['kikkersprong-ui.js', 'kikkersprong.js', 'kikkersprong-levels.js', 'spelicoon/kikkersprong.webp', 'assets/kikkersprong/speler.webp', 'assets/kikkersprong/muur.webp',
    'assets/kikkersprong/decor-d1.webp', 'assets/kikkersprong/achtergrond-a1.webp', 'assets/kikkersprong/muziek-m1.mp3', 'spellen/kikkersprong-muziek.md']) assert.ok(existsSync(path.join(tmp, f)), 'gemaakt: ' + f)
  assert.ok(!existsSync(path.join(tmp, 'assets/kikkersprong/decor-d2.webp')), 'decor zonder plaatje: geen bestand')
  const ui = readFileSync(path.join(tmp, 'kikkersprong-ui.js'), 'utf8')
  const beeld = JSON.parse(/^const BEELD = (.*)$/m.exec(ui)[1])
  assert.deepEqual(beeld, { plaatjes: { speler: 'assets/kikkersprong/speler.webp', muur: 'assets/kikkersprong/muur.webp' },
    decor: [{ id: 'd1', naam: 'Boom', voor: false, maat: 3, bron: 'assets/kikkersprong/decor-d1.webp' }, { id: 'd2', naam: 'Gras', voor: true, maat: 1 }] })
  assert.match(ui, /^const BESTURING = null$/m, 'zonder keuze: vegen')
  // 22 dec 2026: het spel heeft alleen zijn eigen dingen; de rest is de gedeelde basis (platformspel.js, platformregels.js)
  assert.match(ui, /^const NAAM = "Kikkersprong"$/m); assert.match(ui, /^const ICOON = "🐸"$/m); assert.match(ui, /^const SPEL_ID = 'kikkersprong'$/m)
  assert.match(ui, /from '\.\/platformspel\.js\?v=1'/); assert.match(readFileSync(path.join(tmp, 'kikkersprong.js'), 'utf8'), /from '\.\/platformregels\.js\?v=1'/)
  assert.doesNotMatch(ui, /Springer|requestAnimationFrame|getContext/, 'geen kopie van de basis')
  const { LEVELS } = await import(pathToFileURL(path.join(tmp, 'kikkersprong-levels.js')).href + '?x=1')
  assert.deepEqual(LEVELS[0], { naam: ['Bos', 'Forest'], kaart: c.levels[0].kaart, achtergrond: 'assets/kikkersprong/achtergrond-a1.webp', muziek: 'assets/kikkersprong/muziek-m1.mp3', decor: c.levels[0].decor })
  const R = await import(pathToFileURL(path.join(tmp, 'kikkersprong.js')).href + '?x=1')
  assert.equal(R.LEVELS.length, 2, 'de regels gebruiken de nieuwe levels')
  const D = await import(pathToFileURL(path.join(tmp, 'studio-spellen.js')).href + '?x=1')
  assert.equal(D.STUDIO_SPELLEN.at(-1).id, 'kikkersprong'); assert.equal(D.STUDIO_SPELLEN.at(-1).platform, true)
  assert.match(readFileSync(path.join(tmp, 'spellen/kikkersprong-muziek.md'), 'utf8'), /Vrolijk: zelf gemaakt/)

  // later: een nieuwe versie uit Studio (de munt ingevuld, de boom weg, geen muziek meer): bijwerken, niet opnieuw maken
  const p2 = JSON.parse(JSON.stringify(pk))
  p2.plaatjes.munt = WEBP; p2.decor = p2.decor.slice(1); p2.levels[0].decor = [{ d: 'd2', x: 5, y: 7 }]; delete p2.levels[0].muziek; p2.muziek = []
  p2.besturing = BEST; p2.stijl = STIJL
  r = draai(p2)
  assert.deepEqual(JSON.parse(/^const BESTURING = (.*)$/m.exec(readFileSync(path.join(tmp, 'kikkersprong-ui.js'), 'utf8'))[1]), BEST, '🎮 de knoppen staan in het spel')
  assert.deepEqual(JSON.parse(/^const STIJL = (.*)$/m.exec(readFileSync(path.join(tmp, 'kikkersprong-ui.js'), 'utf8'))[1]), STIJL, '🎯 de soort spel staat in het spel')
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /bijgewerkt/)
  assert.ok(existsSync(path.join(tmp, 'assets/kikkersprong/munt.webp')))
  assert.ok(!existsSync(path.join(tmp, 'assets/kikkersprong/decor-d1.webp')) && !existsSync(path.join(tmp, 'assets/kikkersprong/muziek-m1.mp3')), 'wat niet meer gebruikt wordt gaat weg')
  assert.ok(!existsSync(path.join(tmp, 'spellen/kikkersprong-muziek.md')))
  // nog een versie: met een bewegende speler
  const p3 = JSON.parse(JSON.stringify(p2)); p3.beweging = pkb.beweging
  r = draai(p3)
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /een bewegende speler/)
  for (const rij of P.BEWEGING_IDS) for (let i = 1; i <= 4; i++) assert.ok(existsSync(path.join(tmp, 'assets/kikkersprong/beweging-' + rij + '-' + i + '.webp')), rij + i)
  const b3 = JSON.parse(/^const BEELD = (.*)$/m.exec(readFileSync(path.join(tmp, 'kikkersprong-ui.js'), 'utf8'))[1])
  assert.deepEqual(b3.beweging.klimmen, [1, 2, 3, 4].map(i => 'assets/kikkersprong/beweging-klimmen-' + i + '.webp'), 'BEELD weet waar de bewegende speler staat')
  // en weer zonder: de bestanden gaan weg
  r = draai(p2); assert.equal(r.status, 0, r.stderr)
  assert.ok(!existsSync(path.join(tmp, 'assets/kikkersprong/beweging-lopen-1.webp')), 'zonder vel: de plaatjes van de beweging gaan weg')
  assert.equal(JSON.parse(/^const BEELD = (.*)$/m.exec(readFileSync(path.join(tmp, 'kikkersprong-ui.js'), 'utf8'))[1]).beweging, undefined)
  const D2 = await import(pathToFileURL(path.join(tmp, 'studio-spellen.js')).href + '?x=2')
  assert.equal(D2.STUDIO_SPELLEN.filter(s => s.id === 'kikkersprong').length, 1, 'het spel staat er één keer')
  // fouten
  r = draai('{kapot'); assert.notEqual(r.status, 0); assert.match(r.stderr, /geen geldige JSON/)
  r = draai({ ...pk, spel: { ...spel, id: 'pesten' } }); assert.notEqual(r.status, 0); assert.match(r.stderr, /Er is al een spel/)
} finally { rmSync(tmp, { recursive: true, force: true }) }
console.log('PASS: het installeerscript zet het kale platformspel in de app (en werkt het later bij)')
