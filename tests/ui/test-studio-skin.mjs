// test-studio-skin.mjs (3 dec 2026, Marcel): Stekky Studio, 🎨 Skin maken (studio-skin.js) en het installeerscript
// (tests/tools/studio-skin-installeer.mjs): van aangewezen vakjes naar een skin, nakijken in gewone woorden, de prompt,
// en een heel rondje: skinbestand -> installeren in een kopie van de app -> de skin is compleet en kiesbaar.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, cpSync, writeFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import os from 'node:os'
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
globalThis.window ||= {}
const S = await import(new URL('../../studio-skin.js', import.meta.url))
const { SKIN_WIDGETS, skinWidget } = await import(new URL('../../skinwidgets.js', import.meta.url))
const muziek = skinWidget('muziek'), radio = skinWidget('radio')
assert.ok(muziek && radio, 'radio en muziekspeler hebben skins')

// ---- welke plekken moet je aanwijzen ----
assert.deepEqual(S.plekken(muziek.mod.VAKKEN).map(p => p.sleutel + (p.nodig ? '' : '?') + (p.vierkant ? '◯' : '')), ['scherm', 'speel', 'draai.0?◯', 'draai.1?◯'])
assert.equal(S.plekken(radio.mod.VAKKEN).length, 11, 'radio: speaker, scherm, schaal, ‹, ›, 4 voorkeuzes, ▶, draaiknop')
assert.ok(S.plekken(radio.mod.VAKKEN).filter(p => p.vak === 'p').every(p => p.nodig), 'de 4 voorkeuzeknoppen zijn nodig')

// ---- pixels -> procenten, vierkant ----
assert.deepEqual(S.naarProcent([64, 32, 320, 160], 640, 320), [10, 10, 40, 40])
assert.deepEqual(S.naarProcent([320, 160, 64, 32], 640, 320), [10, 10, 40, 40], 'andersom gesleept: hetzelfde')
assert.deepEqual(S.naarProcent([-5, -5, 700, 400], 640, 320), [0, 0, 100, 100], 'niet buiten het plaatje')
assert.deepEqual(S.maakVierkant([100, 100, 200, 140], 640, 320), [130, 100, 170, 140], 'vierkant rond het midden')
assert.deepEqual(S.maakVierkant([0, 300, 60, 330], 640, 320), [15, 290, 45, 320], 'binnen het plaatje')

// ---- een skin maken en nakijken ----
const plaatje = 'data:image/webp;base64,' + readFileSync(path.join(REPO, 'muziekskins/cassette.webp')).toString('base64')
const vakjes = { scherm: [48, 29, 592, 96], speel: [270, 248, 370, 304], 'draai.0': [146, 135, 234, 223] }
const goed = { widget: muziek, naam: 'Mijn Cassette!', titel: 'Mijn cassette', titelEn: 'My cassette', b: 640, h: 320, kleuren: { tekst: '#112233', sub: '#445566', accent: '#AABBCC' }, vakjes, plaatje }
const f = S.maakSkinBestand(goed)
assert.equal(f.soort, 'stekkyskin'); assert.equal(f.widget, 'muziek'); assert.equal(f.naam, 'mijncassette', 'korte naam: kleine letters en cijfers')
assert.deepEqual(f.skin.draai, [[22.81, 42.19, 13.75, 27.5]], 'één draaiend deel')
assert.equal(f.skin.accent, '#aabbcc')
assert.deepEqual(S.valideerSkinBestand(f, muziek), [], 'goed')
// in gewone woorden wat er mist
const zonder = S.maakSkinBestand({ ...goed, vakjes: { scherm: vakjes.scherm } })
assert.ok(S.valideerSkinBestand(zonder, muziek).some(t => t.startsWith('Wijs nog aan: De knop ▶')), 'mist ▶: ' + S.valideerSkinBestand(zonder, muziek))
const scheef = S.maakSkinBestand({ ...goed, vakjes: { ...vakjes, 'draai.0': [146, 135, 300, 223] } })
assert.ok(S.valideerSkinBestand(scheef, muziek).some(t => /moet vierkant zijn/.test(t)), 'iets ronds moet vierkant zijn')
assert.ok(S.valideerSkinBestand({ ...f, titelEn: '' }, muziek).some(t => /Engelse naam/.test(t)))
assert.ok(S.valideerSkinBestand(f, muziek, { bestaand: ['mijncassette'] }).some(t => /al een skin/.test(t)), 'de naam bestaat al')
assert.ok(S.valideerSkinBestand({ ...f, skin: { ...f.skin, tekst: '' } }, muziek).some(t => /Kies een kleur voor: De titel/.test(t)))
assert.deepEqual(S.valideerSkinBestand({ soort: 'iets' }, muziek), ['Dit is geen skinbestand van Stekky Studio.'])
assert.ok(S.valideerSkinBestand({ ...f, widget: 'radio' }, muziek).some(t => /Onbekende widget/.test(t)))
assert.ok(S.valideerSkinBestand({ ...f, plaatje: 'http://x' }, muziek).some(t => /plaatje ontbreekt/.test(t)))

// ---- de prompt voor Gemini ----
const prompt = S.maakSkinPrompt({ widget: muziek, thema: 'ruimte', stijl: 'neon' })
assert.match(prompt, /ruimte/); assert.match(prompt, /neon/); assert.match(prompt, /EMPTY/)
assert.match(prompt, /De knop ▶/); assert.match(prompt, /0 tot 2 × Iets ronds/)

// ---- rondje: installeren in een kopie van de app ----
const tmp = mkdtempSync(path.join(os.tmpdir(), 'skin-'))
for (const x of ['skinwidgets.js', 'radioskins.js', 'muziekskins.js', 'skinmaker.js', 'studio-skin.js', 'taal-en.js', 'muziekskins', 'radioskins', 'tests/tools/studio-skin-installeer.mjs'])
  cpSync(path.join(REPO, x), path.join(tmp, x), { recursive: true })
const json = path.join(tmp, 'muziek-mijncassette.stekkyskin.json')
writeFileSync(json, JSON.stringify(f))
const uit = execFileSync('node', [path.join(tmp, 'tests/tools/studio-skin-installeer.mjs'), json, '--map', tmp, '--zonder-versies'], { encoding: 'utf8' })
assert.match(uit, /staat nu bij Muziekspeler/)
assert.ok(existsSync(path.join(tmp, 'muziekskins/mijncassette.webp')), 'het plaatje staat erin')
const m2 = await import(pathToFileURL(path.join(tmp, 'muziekskins.js')).href + '?x=1')
assert.ok(m2.SKIN_NAMEN.includes('mijncassette') && m2.SKIN_NAMEN.includes('cassette'), 'de nieuwe skin staat erbij, de oude blijven')
const sm = await import(new URL('../../skinmaker.js', import.meta.url))
assert.deepEqual(sm.controleerSkin('mijncassette', m2.SKINS.mijncassette, { vakken: m2.VAKKEN, kleuren: m2.KLEUREN }), [], 'de nieuwe skin is compleet')
assert.deepEqual(m2.SKINS.mijncassette, f.skin, 'precies wat de Studio maakte')
assert.match(readFileSync(path.join(tmp, 'taal-en.js'), 'utf8'), /\n  "Mijn cassette": "My cassette",\n}/, 'de Engelse naam')
// nog een keer = weigeren (naam bestaat al)
assert.throws(() => execFileSync('node', [path.join(tmp, 'tests/tools/studio-skin-installeer.mjs'), json, '--map', tmp, '--zonder-versies'], { stdio: 'pipe' }), /al een skin/)
// een tweede skin erachter (de lijst blijft goed)
writeFileSync(json, JSON.stringify(S.maakSkinBestand({ ...goed, naam: 'twee', titel: 'Twee', titelEn: 'Two' })))
execFileSync('node', [path.join(tmp, 'tests/tools/studio-skin-installeer.mjs'), json, '--map', tmp, '--zonder-versies'], { stdio: 'pipe' })
const m3 = await import(pathToFileURL(path.join(tmp, 'muziekskins.js')).href + '?x=2')
assert.deepEqual(m3.SKIN_NAMEN, ['cassette', 'platen', 'mijncassette', 'twee'])

console.log('test-studio-skin: plekken, pixels, nakijken, prompt en installeren kloppen')
