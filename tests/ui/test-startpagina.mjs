// test-startpagina.mjs (8 dec 2026, Marcel): de startpagina van stekky.online (login.html) en de game-demo's (speldemo.js).
//  1. het klokje: 2:00, telt alleen als je scherm aan is, nooit onder 0
//  2. de lijst met demo's: elk spel uit SOLO_SPELLEN, de belangrijkste eerst, met een soort (kaart, bord, arcade)
//  3. spel.html?demo=1: geen tokens, geen scorebord, geen knoppen voor een vriend of groep; oefen-geomon in Geomon Arena
//  4. login.html: de taalkeuze op één plek (niet meer in het inlogvak), het echte formulier (geen e-mailveld), het
//     bèta-label, de vijf telefoontjes met plaatjes in het Nederlands en het Engels, en elke nieuwe zin heeft Engels
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const D = await import('../../speldemo.js')
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')

// 1. het klokje
assert.equal(D.DEMO_SECONDEN, 120)
assert.equal(D.klokTekst(120), '2:00')
assert.equal(D.klokTekst(65.2), '1:06', 'een aangebroken seconde telt als een hele (je ziet nooit 0:00 te vroeg)')
assert.equal(D.klokTekst(-3), '0:00')
{
  let t = 0, aan = true
  const k = D.maakAftelklok({ seconden: 10, nu: () => t, zichtbaar: () => aan })
  assert.equal(k.tik(), 10)
  t = 4000; assert.equal(k.tik(), 6, 'na 4 seconden nog 6')
  aan = false; t = 60000; assert.equal(k.tik(), 6, 'scherm uit of ander tabblad: het klokje staat stil')
  aan = true; t = 63000; assert.equal(k.tik(), 3)
  t = 99000; assert.equal(k.tik(), 0, 'nooit onder 0')
}

// 2. de lijst
const SOLO = { botkaaseiren: { naam: 'Tic-Tac-Toe', icon: '⭕' }, shmup: { naam: 'Neon Raiders', icon: '🚀' },
  koningsjacht: { naam: 'Koningsjacht', icon: '👑' }, dammen: { naam: 'Draughts', icon: '⚫' }, 'x<y': { naam: 'kapot' } }
const lijst = D.demoSpellen(SOLO, { naamVan: id => id === 'dammen' ? 'Dammen' : null, icoonVan: id => 'spelicoon/' + id + '.webp' })
assert.deepEqual(lijst.map(s => s.id), ['koningsjacht', 'dammen', 'shmup', 'botkaaseiren'], 'Koningsjacht eerst, een rare naam valt weg')
assert.deepEqual(lijst.map(s => s.soort), ['kaart', 'bord', 'arcade', 'bord'])
assert.equal(lijst[1].naam, 'Dammen', 'de naam in de taal van de pagina (titelNaam)')
assert.equal(lijst[2].naam, 'Neon Raiders', 'zonder naamVan: de naam uit solo.js')
assert.equal(lijst[0].icoon, 'spelicoon/koningsjacht.webp')
assert.equal(D.demoAdres('dammen'), 'spel.html?spel=dammen&demo=1')
assert.ok(D.SOORTEN.every(s => ['kaart', 'bord', 'arcade'].includes(s)))

// 3. spel.html in een demo
const spel = lees('spel.html')
assert.match(spel, /const demo = new URLSearchParams\(location\.search\)\.get\('demo'\) === '1'/)
assert.match(spel, /if \(scoreSoortHier && !demo\) scoreDienst = maakSpelScoreService/, 'geen scorebord (daar heb je een account voor)')
assert.match(spel, /window\.fibroCasino = !demo && CASINO_SPELLEN/, 'nooit casino-tokens in een demo')
assert.match(spel, /function samenKnoppen\(\) \{\n    if \(demo\) return ''/, 'geen knoppen voor een vriend, groep of delen')
assert.match(spel, /spelId === 'schaken' && !demo \?/, 'ook bij schaken geen knop Tegen een vriend')
assert.match(spel, /if \(demo && spelId === 'geomonarena'\) await zorgDemoGeomon\(\)/)
assert.match(spel, /async function zorgDemoGeomon\(\) \{\n    if \(accountId\(\) !== 'lokaal'\) return/, 'oefen-geomon alleen zonder account')

// 4. login.html
const login = lees('login.html')
assert.equal((login.match(/data-kies-taal="(nl|en)"/g) || []).length, 2, 'de taalkeuze staat er één keer')
const kaart = login.slice(login.indexOf('<div class="card licht-vlak">'), login.indexOf('<div id="apkPlek">'))
assert.ok(kaart.length > 1000 && !kaart.includes('data-kies-taal'), 'niet meer in het inlogvak')
assert.ok(login.indexOf('data-kies-taal') < login.indexOf('<main>'), 'maar bovenin, in de kop')
assert.ok(!/type="email"|E-mailadres<\/label>/.test(login), 'Stekky vraagt geen e-mailadres')
for (const id of ['reg-eigennaam', 'reg-username', 'reg-wachtwoord', 'reg-jaar', 'reg-akkoord', 'login-username', 'herstelsleutel-input'])
  assert.ok(login.includes('id="' + id + '"'), 'het echte formulier: ' + id)
assert.match(login, /class="beta-label" data-t>bèta</)
assert.match(login, /<script type="module" src="startpagina\.js\?v=\d+"><\/script>/)
assert.match(login, /<link rel="stylesheet" href="startpagina\.css\?v=\d+">/)
for (const naam of ['sanne', 'daan', 'noor', 'mila', 'sem']) {
  assert.match(login, new RegExp('data-src="assets/landing/profiel-' + naam + '-\\{taal\\}\\.webp\\?v=\\d+"'))
  for (const taal of ['nl', 'en']) assert.ok(existsSync(new URL('../../assets/landing/profiel-' + naam + '-' + taal + '.webp', import.meta.url)), naam + ' ' + taal)
}
// v2: een achtergrond achter een Home: het bestand bestaat, en dan is de Home doorzichtig (tests/gen/landing_profielen.py)
for (const m of login.matchAll(/data-achtergrond="(assets\/landing\/achtergrond-([a-z]+)\.webp)\?v=\d+"/g)) {
  assert.ok(existsSync(new URL('../../' + m[1], import.meta.url)), 'achtergrond ' + m[2])
  assert.match(login, new RegExp('data-profiel="' + m[2] + '"[^>]*data-achtergrond='), m[2] + ': achtergrond bij het goede telefoontje')
}
assert.ok(!/class="[^"]*\btab\b[^"]*"/.test(login.slice(0, login.indexOf('<div class="tabs">'))), 'geen andere .tab voor het inlogvak (switchTab telt de tabs)')
assert.ok(!/class="[^"]*\baan\b/.test(login.replace(/b\.classList\.add\('aan'\)/, '')), 'class "aan" alleen voor de gekozen taal')

// Elke nieuwe zin heeft een Engelse vertaling (taal-en.js)
globalThis.window = {}
new Function('window', lees('taal-en.js'))(globalThis.window)
const EN = globalThis.window.FIBRO_EN
const zinnen = new Set()
// (het inlogvak zelf had zijn vertalingen al, deels in login.html: alleen wat eromheen staat)
const start = login.indexOf('<a class="l-overslaan"'), eind = login.indexOf('</footer>')
const omVak = login.slice(start, login.indexOf('<div class="card licht-vlak">')) + login.slice(login.indexOf('<div id="apkPlek">'), eind)
for (const m of omVak.matchAll(/<([a-z0-9]+)[^>]*\sdata-t(?=[\s>])[^>]*>([^<]*)<\/\1>/g)) {
  const z = m[2].replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); if (z) zinnen.add(z)
}
for (const m of omVak.matchAll(/aria-label="([^"]+)"[^>]*data-t-attr|data-t-attr="aria-label"[^>]*aria-label="([^"]+)"/g)) zinnen.add(m[1] || m[2])
for (const f of ['startpagina.js', 'speldemo.js']) for (const m of lees(f).matchAll(/\bT\('((?:[^'\\]|\\.)+)'/g)) zinnen.add(m[1].replace(/\\'/g, "'"))
for (const z of ['Home', 'Vrienden', 'Chat', 'Store', 'Profiel']) zinnen.add(z) // 18 dec 2026: de menubalk heeft vijf knoppen
assert.ok(zinnen.size > 30, 'genoeg zinnen gevonden (' + zinnen.size + ')')
const mist = [...zinnen].filter(z => !(z in EN))
assert.deepEqual(mist, [], 'zonder Engels: ' + mist.join(' | '))

console.log('ok: startpagina en game-demo\'s (' + zinnen.size + ' zinnen vertaald)')
