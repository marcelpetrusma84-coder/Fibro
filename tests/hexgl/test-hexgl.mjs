// test-hexgl.mjs (25 dec 2026) - HexGL 🏁: de punten, de tijd, de instellingen, en of alle bestanden van de race er zijn
// (vendor/hexgl/: de scripts, de plaatjes en modellen van de baan, de geluiden in Ogg en MP3, de licenties).
//   node tests/hexgl/test-hexgl.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as H from '../../hexgl.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(REPO, f), 'utf8')
let n = 0
const ok = (v, wat) => { assert.ok(v, wat); n++ }

// ——— punten: hoe sneller, hoe meer ———
ok(H.punten(50000, 1) === 10000, '1 ronde in 50 s = 10.000')
ok(H.punten(150000, 3) === 10000, '3 rondes in 150 s ook 10.000')
ok(H.punten(40000, 1) > H.punten(50000, 1), 'sneller = meer')
ok(H.punten(120000, 3) === 12500, 'Grand Prix in 2 minuten = 12.500')
for (const fout of [0, -5, NaN, undefined, 31 * 60 * 1000]) ok(H.punten(fout, 1) === 0, 'geen goede tijd = 0 punten (' + fout + ')')
ok(H.punten(50000, 0) === 0, 'zonder rondes geen punten')
ok(Number.isInteger(H.punten(53217, 1)), 'hele punten')
// ——— tijd ———
ok(H.tijdTekst(50000) === '0:50,00' && H.tijdTekst(83456) === '1:23,45' && H.tijdTekst(-1) === '0:00,00' && H.tijdTekst(605000) === '10:05,00', 'tijdTekst')
// ——— instellingen ———
ok(JSON.stringify(H.beginInstellingen({ aanraak: true })) === '{"kwaliteit":1,"klasse":0,"meters":true,"look":"neon","camera":"achter","sturen":"duim","gevoelig":1,"automatisch":true,"scherp":0}', 'telefoon begint op middel, in Neon nacht, camera achter het schip, sturen met je duim')   // 25 dec 2026: look erbij; 26 dec 2026: camera erbij (FPV); 29 dec 2026: sturen en gevoelig erbij
ok(H.beginInstellingen({ aanraak: false }).kwaliteit === 3, 'computer begint op ultra')
const st = H.beginInstellingen()
ok(JSON.stringify(H.leesInstellingen({ kwaliteit: 2, klasse: 1, meters: false, look: 'klassiek' })) === '{"kwaliteit":2,"klasse":1,"meters":false,"look":"klassiek","camera":"achter","sturen":"duim","gevoelig":1,"automatisch":true,"scherp":0}', 'bewaarde instellingen')
{   // 31 dec 2026: het eindbeeld (hexgl-beeld.js)
  const B = await import('../../hexgl-beeld.js'), { BANEN } = await import('../../hexgl-banen.js')
  const p = (kwaliteit, dpr, aanraak = true) => B.puntjes({ kwaliteit, dpr, aanraak })
  assert.equal(p(1, 3), 1.6, 'iPhone op Middel: scherper dan één puntje per schermpunt')
  assert.equal(p(2, 3), 2); assert.equal(p(1, 1, false), 1, 'een gewoon pc-scherm blijft gelijk')
  assert.equal(p(0, 3), 1, 'Laag blijft zo licht mogelijk'); assert.equal(p(3, 1, false), 1.5, 'Hoog en Ultra op de pc: geen kartelrandjes'); assert.equal(p(3, 2, false), 2)
  const groot = B.puntjes({ kwaliteit: 3, dpr: 2, breed: 2560, hoog: 1440 }); assert.ok(groot >= 1 && groot < 1.2, 'op een groot scherm niet te veel puntjes')
  assert.equal(p(1, undefined), 1); assert.equal(p(1, 0.5), 1)
  const ids = ['stad', ...(Array.isArray(BANEN) ? BANEN.map(b => b.id) : Object.keys(BANEN))]
  for (const id of ids) assert.ok(B.SFEER[id], 'elke baan heeft een eigen sfeer: ' + id)
  assert.ok(B.SFEER.strand.gloed < B.SFEER.stad.gloed / 2, 'een lichte baan gloeit weinig')
}
{   // 30 dec 2026: vanzelf een lager beeld als het hapert (hexgl-soepel.js)
  const S = await import('../../hexgl-soepel.js')
  ok(H.beginInstellingen({ aanraak: true, zwak: true }).kwaliteit === 0 && H.beginInstellingen({ aanraak: false, zwak: true }).kwaliteit === 3, 'een trage telefoon begint op laag')
  ok(H.leesInstellingen({ automatisch: false, scherp: 2 }).automatisch === false && H.leesInstellingen({ scherp: 2 }).scherp === 2 && H.leesInstellingen({ scherp: 7 }).scherp === 0, 'automatisch en scherp bewaard')
  // een nagemaakte telefoon: duur(trede) = hoe lang een beeld duurt
  const rijd = (duur, tellen = 40, trede = 0, extra = () => 0) => { const log = []; let t = 0, laag = 0; const m = S.maakSoepel({ trede, zet: n => log.push([Math.round(t / 1000), n]), opMinimum: () => laag++ }); m.rust(0); for (let k = 0; t < tellen * 1000; k++) { t += duur(m.trede(), t) + extra(k); m.beeld(t) } return { log, laag, trede: m.trede() } }
  ok(rijd(() => 16.7).log.length === 0 && rijd(() => 24).log.length === 0, 'loopt het soepel, dan verandert er niets')
  let r = rijd(n => [50, 30, 18][n]); ok(r.trede === 2 && r.laag === 0 && r.log.length === 2 && r.log[0][0] <= 7, 'te traag: binnen zeven tellen minder scherp, tot het soepel loopt (' + JSON.stringify(r) + ')')
  r = rijd(n => [40, 20, 15][n]); ok(r.trede === 1 && r.log.length === 1, 'één trede is genoeg')
  r = rijd(() => 33.4); ok(r.trede === 0 && r.laag === 0 && r.log.length === 2, 'spaarstand (nooit meer dan 30 beelden): het helpt niet, dus weer scherp, en daarna met rust laten')
  r = rijd(n => [90, 70, 55][n]); ok(r.trede === 2 && r.laag === 1, 'op de laagste trede nog te traag: één keer melden, voor een lagere kwaliteit')
  r = rijd(() => 16.7, 40, 0, k => k % 200 === 199 ? 900 : 0); ok(r.log.length === 0, 'een losse hapering telt niet')
  r = rijd(() => 1000, 60); ok(r.log.length > 0, 'één beeld per tel is wel te traag')
  let staat = null, nu = 1e12; const w = S.maakWaakhond({ bewaar: v => { staat = v }, lees: () => staat, wis: () => { staat = null } }, () => nu)
  w.aan(); ok(w.vastgelopen() && !w.vastgelopen(), 'waakhond: één keer vastgelopen'); w.aan(); w.uit(); ok(!w.vastgelopen(), 'waakhond: netjes gestopt'); w.aan(); nu += 3600000; ok(!w.vastgelopen(), 'waakhond: lang geleden telt niet')
}
{   // 29 dec 2026: sturen door te kantelen (kantelsturen.js)
  const K = await import('../../kantelsturen.js'), rond = x => Math.round(x)
  ok(rond(K.kantelHoek(45, 0, 0)) === 0 && rond(K.kantelHoek(90, 20, 0)) === 0 && rond(K.kantelHoek(0, 20, 0)) === 20 && rond(K.kantelHoek(0, -20, 0)) === -20, 'kantelen staand: rechts omlaag = plus')
  ok(rond(K.kantelHoek(20, -60, 90)) === 20 && rond(K.kantelHoek(-20, -60, 90)) === -20 && rond(K.kantelHoek(20, 60, 270)) === -20 && rond(K.kantelHoek(0, -60, 90)) === 0, 'kantelen liggend, naar beide kanten gedraaid')
  ok(K.kantelStuur(1) === 0 && K.kantelStuur(24) === 1 && K.kantelStuur(-90) === -1 && Math.abs(K.kantelStuur(13) - 0.5) < 1e-9 && K.kantelStuur(14, 16) > K.kantelStuur(14, 34), 'kantelen: recht vooruit, halverwege en helemaal; gevoelig')
  ok(H.leesInstellingen({ sturen: 'kantel', gevoelig: 2 }).sturen === 'kantel' && H.leesInstellingen({ sturen: 'neus', gevoelig: 9 }).sturen === 'duim' && H.leesInstellingen({ gevoelig: 9 }).gevoelig === 1, 'sturen: bewaard, onbekend = met je duim')
}
ok(H.leesInstellingen({ camera: 'cockpit' }).camera === 'cockpit' && H.leesInstellingen({ camera: 'helikopter' }).camera === 'achter' && H.leesInstellingen({}).camera === 'achter', 'camera: cockpit (FPV) bewaard, onbekend of niet bewaard = achter het schip')
ok(H.leesInstellingen({ look: 'disco' }).look === 'neon' && H.leesInstellingen({ kwaliteit: 2 }).look === 'neon', 'look: onbekend of niet bewaard = Neon nacht')
ok(JSON.stringify(H.leesInstellingen({ kwaliteit: 9, klasse: 'x', meters: 'ja' })) === JSON.stringify(st), 'foute instellingen = de standaard')
ok(JSON.stringify(H.leesInstellingen(null)) === JSON.stringify(st) && H.leesInstellingen('kapot').kwaliteit === st.kwaliteit, 'niets bewaard')
ok(H.RACES.sprint === 1 && H.RACES.grandprix === 3 && H.KWALITEIT.length === 4 && H.KLASSEN.length === 2, 'races, kwaliteit, klassen')
ok(typeof H.bot().ontvang === 'function', 'arcade: een lege computerspeler')

// ——— racen tegen de computer (25 dec 2026) ———
const { LIJN, LENGTE } = await import('../../hexgl-baan.js')
ok(LIJN.length > 500 && LENGTE > 20000 && LIJN.every(p => p.length === 4 && p[3] >= 20), 'de lijn over de baan (' + LIJN.length + ' punten, halve breedte minstens 20)')
for (let i = 0; i < LIJN.length; i++) { const a = LIJN[i], b = LIJN[(i + 1) % LIJN.length]; if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 60) ok(false, 'de lijn springt bij punt ' + i) }
ok(Math.hypot(LIJN[0][0] + 2268, LIJN[0][2] + 886) < 40, 'de lijn begint bij de startplek')
ok(H.dichtstbij(LIJN, LIJN[123][0] + 3, LIJN[123][2] - 2) === 123 && H.dichtstbij(LIJN, LIJN[5][0], LIJN[5][2], 0) === 5 && H.dichtstbij(LIJN, LIJN[2][0], LIJN[2][2], LIJN.length - 3) === 2, 'dichtstbij (ook over het begin heen)')
ok(H.rondeStap(LIJN.length - 2, 1, LIJN.length) === 1 && H.rondeStap(1, LIJN.length - 2, LIJN.length) === -1 && H.rondeStap(100, 104, LIJN.length) === 0, 'rondeStap')
ok(JSON.stringify(H.rangorde([{ id: 'a', afstand: 50 }, { id: 'b', afstand: 900, binnen: 61000 }, { id: 'c', afstand: 70 }, { id: 'd', afstand: 2000, kapot: true }, { id: 'e', afstand: 950, binnen: 59000 }])) === '["e","b","c","a","d"]', 'rangorde: binnen op tijd, dan het verst, kapot achteraan')
ok(Math.abs(H.stuurFout(0, 0, 0, 10, 10) - Math.PI / 4) < 1e-9 && Math.abs(H.stuurFout(3, 0, 0, 0, -1) - (Math.PI - 3)) < 1e-9 && Math.abs(H.stuurFout(-3, 0, 0, 0, -1) + (Math.PI - 3)) < 1e-9, 'stuurFout (−π tot π)')
const [zx, zz] = H.zijkant([[0, 0, 0, 30], [0, 0, 10, 30], [0, 0, 20, 30]], 1)
ok(zx === 1 && zz === 0, 'zijkant: links van de rijrichting (+z) is +x')
const R = H.bochtStralen(LIJN)
ok(R.length === LIJN.length && Math.min(...R) > 100 && Math.min(...R) < 400, 'bochtStralen (scherpste bocht ' + Math.round(Math.min(...R)) + ')')
let zaad = 7; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647
const tel = (plaats, aantal) => { const t = {}; for (let i = 0; i < 4000; i++) { const p = H.kiesPowerup(rnd, plaats, aantal); t[p] = (t[p] || 0) + 1 } return t }
const voor = tel(1, 4), achter = tel(4, 4)
ok(Object.keys(voor).length === 6 && Object.keys(voor).every(k => k in H.POWERUPS), 'alle zes power-ups komen voor')
ok(achter.raket > voor.raket * 2 && voor.schild > achter.schild * 2, 'achteraan vaker een raket, voorop vaker een schild')
const plekken = H.powerupPlekken(LIJN.length)
ok(plekken.length >= 15 && plekken.every(p => p.index > 0 && p.index < LIJN.length && [-14, 0, 14].includes(p.baan) && LIJN[p.index][3] > 14 + 8), 'de blokken liggen op de baan')
ok(JSON.stringify(H.leesWinst({ makkelijk: 2, normaal: 'x', moeilijk: -1 })) === '{"makkelijk":2,"normaal":0,"moeilijk":0}' && H.leesWinst(null).normaal === 0, 'overwinningen per niveau')
ok(H.NIVEAUS.every(n => H.NIVEAU[n].tempo > 0.7 && H.NIVEAU[n].tempo <= 1) && H.NIVEAU.makkelijk.tempo < H.NIVEAU.normaal.tempo && H.NIVEAU.normaal.tempo < H.NIVEAU.moeilijk.tempo, 'makkelijk is trager dan moeilijk')
ok(H.COMPUTER_NAMEN.length >= 5 && H.COMPUTER_KLEUREN.length >= 5, '5 computerschepen met naam en kleur')
const sc = lees('vendor/hexgl/bkcore/hexgl/ShipControls.js')
ok(sc.includes('var touch = this.auto || bkcore.touch') && sc.includes('!ctx.computer && bkcore.controllers.GamepadController') && (sc.match(/if\(!this\.stil\)/g) || []).length >= 4, 'ShipControls: computerschepen sturen zelf, zonder toetsen en geluid')
ok(lees('vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js').includes('if(ctx.extra) ctx.extra.update(dt)'), 'Cityscape: elk beeld de computerschepen')

// ——— de bestanden ———
for (const s of H.SCRIPTS) {
  const f = s.replace(/^\.\//, '').split('?')[0]
  ok(existsSync(path.join(REPO, f)), 'script bestaat: ' + f)
  ok(/\?v=\d+$/.test(s), 'met ?v= (vingerafdruk bij het online zetten): ' + s)
}
ok(H.SCRIPTS.at(-1).includes('HexGL.js') && H.SCRIPTS[0].includes('Three'), 'eerst Three.js, als laatste HexGL.js')
const baan = lees('vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js')
const paden = [...baan.matchAll(/"((?:textures(?:\.full)?|geometries)\/[^"]+)"/g)].map(m => m[1])
ok(paden.length > 40, 'de baan noemt zijn plaatjes en modellen (' + paden.length + ')')
for (const p of paden) for (const z of p.includes('%1') ? ['px', 'nx', 'py', 'ny', 'pz', 'nz'] : [null]) {
  const f = 'vendor/hexgl/' + (z ? p.replace('%1', z) : p)
  ok(existsSync(path.join(REPO, f)), 'bestaat: ' + f)
}
ok(paden.filter(p => p.endsWith('.webp')).length >= 40, 'de plaatjes zijn WebP (lichter)')
ok(paden.filter(p => /\/(collision|height)\.webp$/.test(p)).length === 4, 'botsing- en hoogtekaart: verliesvrije WebP (tests/gen/hexgl_plaatjes.py; de pixels moeten kloppen)')
let grootLaag = 0
for (const p of paden.filter(p => p.startsWith('textures/'))) for (const z of p.includes('%1') ? ['px', 'nx', 'py', 'ny', 'pz', 'nz'] : [null]) grootLaag += statSync(path.join(REPO, 'vendor/hexgl', z ? p.replace('%1', z) : p)).size
ok(grootLaag < 1.1e6, 'de plaatjes voor de telefoon samen onder 1,1 MB (' + Math.round(grootLaag / 1e3) + ' KB)')
for (const g of ['crash', 'boost', 'wind', 'bg', 'destroyed']) {
  ok(baan.includes("'audio/" + g + ".ogg'"), 'geluid in de baan: ' + g)
  for (const ext of ['ogg', 'mp3']) ok(existsSync(path.join(REPO, 'vendor/hexgl/audio/' + g + '.' + ext)), 'geluid ' + g + '.' + ext)
}
// de aanpassingen voor Stekky (vendor/hexgl/LEESMIJ.txt)
ok(/url = \(bkcore\.BASIS \|\| ''\) \+ url/.test(lees('vendor/hexgl/bkcore/threejs/Loader.js')), 'Loader: vanaf vendor/hexgl/')
ok(/src = \(bkcore\.BASIS \|\| ''\) \+ src/.test(lees('vendor/hexgl/bkcore/Audio.js')) && lees('vendor/hexgl/bkcore/Audio.js').includes(".mp3'"), 'Audio: vanaf vendor/hexgl/, MP3 als Ogg niet kan')
ok(lees('vendor/hexgl/bkcore/Touch.js').includes('state.koppel = function(stage, steerPad, knob, goPad)'), 'Touch: koppel en loskoppelen')
ok((lees('vendor/hexgl/bkcore/hexgl/Gameplay.js').match(/bkcore\.tekst\(/g) || []).length >= 6, 'Gameplay: de woorden in beeld vertaalbaar')
// licenties
for (const f of ['vendor/hexgl/LICENSE.txt', 'vendor/hexgl/audio/LICENSE.txt', 'vendor/hexgl/LEESMIJ.txt']) ok(existsSync(path.join(REPO, f)), 'licentie/uitleg: ' + f)
ok(lees('vendor/hexgl/LICENSE.txt').includes('MIT License') && lees('BIBLIOTHEKEN.txt').includes('vendor/hexgl/'), 'MIT en BIBLIOTHEKEN.txt')
for (const naam of ['Thibaut Despoulain', 'Marat Arguinbaev', 'Charnel', 'Nobiax', 'mu6k', 'qubodup', 'kangaroovindaloo', 'beman87', 'IFartInUrGeneralDirection', 'Licson'])
  ok(lees('BIBLIOTHEKEN.txt').includes(naam) && lees('hexgl-ui.js').includes(naam), 'genoemd: ' + naam)
// in de Store
globalThis.window = { FIBRO_EN: {} }
const { STUDIO_SPELLEN } = await import('../../studio-spellen.js')
const s = STUDIO_SPELLEN.find(x => x.id === 'hexgl')
ok(s && s.soort === 'arcade' && s.arcade === true && !s.scoresoort, 'studio-spellen: arcade met punten')
ok(s.naam[0] === 'HexGP' && s.naam[1] === 'HexGP', 'heet HexGP (het id blijft hexgl, voor de bewaarde scores)')
ok(s.bron && s.bron.spel === 'HexGL' && s.bron.licentie === 'MIT' && s.bron.url === 'https://github.com/marginsystems/HexGL', 'de bron staat in de Store')
ok(existsSync(path.join(REPO, 'spelicoon/hexgl.webp')), 'spelicoon')
// tegenstanders zien (25 dec 2026): elastiek, het startrooster om je heen en naambordjes
ok(H.elastiek(0) === 1 && H.elastiek(20) === 1 && H.elastiek(-20) === 1, 'elastiek: dichtbij niets')
ok(H.elastiek(175) < 0.8 && H.elastiek(175) > 0.77 && H.elastiek(1000) === H.elastiek(175), 'elastiek: ver vóór je zachter (hoogstens 22%)')
ok(H.elastiek(-175) > 1.07 && H.elastiek(-175) < 1.09, 'elastiek: ver achter je iets harder')
ok(H.elastiek(175, H.NIVEAU.moeilijk.elastiek) > H.elastiek(175, H.NIVEAU.makkelijk.elastiek), 'elastiek: moeilijk minder dan makkelijk')
ok(H.elastiek(NaN) === 1 && H.elastiek(100, 0) === 1, 'elastiek: rare invoer')
ok(H.STARTROOSTER.length === 5 && H.STARTROOSTER.some(([x, z]) => z === 0) && H.STARTROOSTER[0][1] > 0, 'startrooster: schuin vóór je, naast je en achter je')
ok(lees('hexgl-race.js').includes('function bordje(mesh, naam, kleur)'), 'naambordjes boven de schepen')
// spookschip (25 dec 2026): inpakken, uitpakken, tussenstanden, in stukjes, bewaren
{
  const punten = []; for (let i = 0; i < 600; i++) punten.push([-2268.04 + i * 3.31, 386 + Math.sin(i), -886 + i * 7.7, 0, Math.sin(i / 90), 0, Math.cos(i / 90)])
  const tekst = H.pakSpook({ rondes: 1, klasse: 1, ms: 59950, punten }), sp = H.leesSpook(tekst)
  ok(tekst.startsWith('s1;1;1;59950;') && tekst.length < 16000, 'spook: ingepakt is klein (' + tekst.length + ' tekens voor een minuut)')
  ok(sp && sp.punten.length === 600 && sp.rondes === 1 && sp.klasse === 1 && sp.ms === 59950, 'spook: weer uitgepakt')
  ok(punten.every((p, i) => p.every((v, k) => Math.abs(v - sp.punten[i][k]) <= (k < 3 ? 0.051 : 0.00051))), 'spook: de plek op 0,1 en de stand op 0,001 precies')
  const t = H.spookOp(sp, 1234), a2 = sp.punten[12], b2 = sp.punten[13]
  ok(t && Math.abs(t[0] - (a2[0] + (b2[0] - a2[0]) * 0.34)) < 1e-9 && Math.abs(Math.hypot(t[3], t[4], t[5], t[6]) - 1) < 1e-9, 'spook: tussen twee punten in, de stand lengte 1')
  ok(H.spookOp(sp, -1) === null && H.spookOp(sp, 60000) === null && H.spookOp(sp, 59950) !== null, 'spook: voor de start en na de finish niets')
  ok(H.spookOp(sp, 59999) === null && H.spookOp(sp, 0)[0] === sp.punten[0][0], 'spook: begint op het eerste punt')
  for (const fout of [null, 5, '', 's2;1;0;100;0,0,0,0,0,0,0', 's1;2;0;100;0,0,0,0,0,0,0', 's1;1;0;0;0,0,0,0,0,0,0', 's1;1;0;100;0,0,0', 's1;1;0;100;0,0,0,0,0,0,<b>', 's1;1;0;100;0,0,0,0,0,0,0;x'])
    ok(H.leesSpook(fout) === null, 'spook: fout tekst afgewezen: ' + String(fout).slice(0, 30))
  ok(H.pakSpook({ rondes: 1, klasse: 0, ms: 0, punten }) === null && H.pakSpook({ rondes: 1, klasse: 0, ms: 5, punten: [] }) === null, 'spook: zonder rit niets')
  const delen = H.deelTekst(tekst + tekst + tekst, 12000)
  ok(delen.length === Math.ceil(tekst.length * 3 / 12000) && delen.every(d => d.length <= 12000) && H.plakDelen(delen, delen.length) === tekst + tekst + tekst, 'spook: in stukjes en weer aan elkaar')
  ok(H.plakDelen([delen[0]], delen.length) === null && H.plakDelen([undefined, delen[1]], 2) === null, 'spook: een stukje mist: nog niet')
  ok(H.beterSpook(null, { ms: 5 }) && H.beterSpook(tekst, { ms: 59000 }) && !H.beterSpook(tekst, { ms: 60000 }) && !H.beterSpook(tekst, null), 'spook: alleen een snellere rit')
  ok(H.verschilTekst(1234) === '1,23 s' && H.verschilTekst(-500) === '0,50 s', 'spook: het verschil in woorden')
  const veel = {}; for (let i = 0; i < 14; i++) veel['vriend' + i] = { 1: tekst, wanneer: i }
  const l = H.leesSpoken({ eigen: { 1: tekst, 3: 'kapot' }, vrienden: { ...veel, leeg: { 1: 'x' }, ['x'.repeat(70)]: { 1: tekst } } })
  ok(l.eigen['1'] === tekst && !l.eigen['3'] && Object.keys(l.vrienden).length === 10 && l.vrienden.vriend13 && !l.vrienden.vriend3 && !l.vrienden.leeg, 'spook: bewaren: hoogstens 10 vrienden, de nieuwste, kapotte weg')
  ok(JSON.stringify(H.leesSpoken(null)) === '{"eigen":{},"vrienden":{}}', 'spook: niets bewaard')
  ok(lees('hexgl-ui.js').includes("['👻 ' + T('Tegen een spookschip'), spookScherm,") && lees('hexgl-ui.js').includes("net.stuurZeker({ t: baan === 'stad' ? 'spook' : 'spookbaan', r, i, n: delen.length, d, b: baan })"), 'spook: op het startscherm, en ruilen met een vriend')
}
// medailles en de dagelijkse uitdaging (25 dec 2026)
ok(H.medaille(67000, 1, 0) === 'goud' && H.medaille(70000, 1, 0) === 'zilver' && H.medaille(80000, 1, 0) === 'brons' && H.medaille(90000, 1, 0) === null, 'medaille: sprint Rustig')
ok(H.medaille(53000, 1, 1) === 'goud' && H.medaille(67000, 1, 1) === 'brons' && H.medaille(0, 1, 1) === null, 'medaille: sprint Snel')
ok(H.medailleGrens('goud', 3, 0) === Math.round(68000 * 2.9) && H.medaille(196000, 3, 0) === 'goud', 'medaille: Grand Prix = 2,9 keer')
ok(H.beterMedaille('goud', 'zilver') && H.beterMedaille('brons', undefined) && !H.beterMedaille('brons', 'zilver') && !H.beterMedaille(null, 'brons'), 'medaille: beter')
ok(JSON.stringify(H.leesMedailles({ '1-0': 'goud', '3-1': 'plastic', x: 'goud' })) === '{"1-0":"goud"}', 'medaille: bewaren')
ok(H.computerMedaille({ makkelijk: 2, normaal: 0, moeilijk: 0 }) === 'brons' && H.computerMedaille({ makkelijk: 0, normaal: 1, moeilijk: 0 }) === 'zilver' && H.computerMedaille({ makkelijk: 0, normaal: 0, moeilijk: 1 }) === 'goud' && H.computerMedaille({ makkelijk: 0, normaal: 0, moeilijk: 0 }) === null, 'medaille: tegen de computer')
ok(H.datumTekst(new Date(2027, 0, 7)) === '2027-01-07' && H.gisteren('2027-01-01') === '2026-12-31' && H.gisteren('2028-03-01') === '2028-02-29', 'datum en gisteren')
{
  const soorten = new Set()
  for (let d = 1; d <= 60; d++) { const u = H.dagUitdaging(H.datumTekst(new Date(2027, 0, d))); soorten.add(u.soort); ok(JSON.stringify(u) === JSON.stringify(H.dagUitdaging(u.datum)), 'uitdaging: elke keer dezelfde (' + u.datum + ')') }
  ok(soorten.size === 4, 'uitdaging: alle 4 soorten komen voor')
  const u = H.dagUitdaging('2027-01-07')
  ok(u.soort === 'tijd' && u.klasse === 1 && u.ms === 60000 && H.uitdagingTekst(u)[0].includes('sneller dan {t}'), 'uitdaging: 7 jan 2027')
  ok(H.haaltUitdaging(u, { modus: 'tijdrit', rondes: 1, klasse: 1, ms: 59000, gefinisht: true }) && !H.haaltUitdaging(u, { modus: 'tijdrit', rondes: 1, klasse: 0, ms: 59000, gefinisht: true }) && !H.haaltUitdaging(u, { modus: 'tijdrit', rondes: 1, klasse: 1, ms: 61000, gefinisht: true }) && !H.haaltUitdaging(u, { modus: 'tijdrit', rondes: 1, klasse: 1, ms: 59000, gefinisht: false }), 'uitdaging: tijd')
  const w = { soort: 'winnen', niveau: 'normaal', aantal: 5 }
  ok(H.haaltUitdaging(w, { modus: 'computer', gefinisht: true, plaats: 1, niveau: 'moeilijk', aantal: 5 }) && !H.haaltUitdaging(w, { modus: 'computer', gefinisht: true, plaats: 1, niveau: 'makkelijk', aantal: 5 }) && !H.haaltUitdaging(w, { modus: 'computer', gefinisht: true, plaats: 2, niveau: 'normaal', aantal: 5 }) && !H.haaltUitdaging(w, { modus: 'computer', gefinisht: true, plaats: 1, niveau: 'normaal', aantal: 3 }), 'uitdaging: winnen')
  const sc = { soort: 'schild', rondes: 3, schild: 0.5 }
  ok(H.haaltUitdaging(sc, { modus: 'tijdrit', rondes: 3, gefinisht: true, schild: 0.5 }) && !H.haaltUitdaging(sc, { modus: 'tijdrit', rondes: 1, gefinisht: true, schild: 1 }) && !H.haaltUitdaging(sc, { modus: 'samen', rondes: 3, gefinisht: true, schild: 1 }), 'uitdaging: schild')
  const pu = { soort: 'powerups', n: 4, plaats: 3 }
  ok(H.haaltUitdaging(pu, { modus: 'computer', gefinisht: true, plaats: 3, powerups: 4 }) && !H.haaltUitdaging(pu, { modus: 'computer', gefinisht: true, plaats: 4, powerups: 9 }) && !H.haaltUitdaging(pu, { modus: 'computer', gefinisht: true, plaats: 1, powerups: 3 }), 'uitdaging: power-ups')
  let dag = H.leesDag(null)
  ok(dag.laatst === null && dag.reeks === 0 && H.huidigeReeks(dag, '2027-01-07') === 0, 'reeks: nog niets')
  dag = H.dagGehaald(dag, '2027-01-07'); dag = H.dagGehaald(dag, '2027-01-07'); dag = H.dagGehaald(dag, '2027-01-08')
  ok(dag.reeks === 2 && dag.totaal === 2 && H.huidigeReeks(dag, '2027-01-09') === 2 && H.huidigeReeks(dag, '2027-01-10') === 0, 'reeks: op rij, één keer per dag, en weg na een dag overslaan')
  ok(H.dagGehaald(dag, '2027-01-10').reeks === 1 && H.leesDag({ laatst: 'gisteren', reeks: 5 }).reeks === 0, 'reeks: opnieuw, en kapot bewaard')
}
// de garage (25 dec 2026): schepen, lak, stickers, vrijspelen
{
  const leeg = { medailles: {}, winst: { makkelijk: 0, normaal: 0, moeilijk: 0 }, dag: null }
  ok(H.SCHEPEN.length === 12 && new Set(H.SCHEPEN.map(s => s.id)).size === 12 && H.SCHEPEN[0].id === 'feisar', 'garage: 12 schepen, de Feisar eerst')   // 25 dec 2026: 6 erbij, met eigen 3D-modellen
  {
    const S = await import('../../hexgl-schepen.js')
    const modellen = H.SCHEPEN.filter(s => s.model).map(s => s.model)
    ok(modellen.length === 11 && new Set(modellen).size === 11 && modellen.every(m => S.MODELLEN.includes(m)), 'garage: elk schip behalve de Feisar een eigen model')
    ok(S.TEGEN_MODELLEN.every(m => S.MODELLEN.includes(m)), 'garage: de computer rijdt met bestaande modellen')
    for (const m of S.MODELLEN) {
      const vorm = JSON.parse(readFileSync(path.join(REPO, 'vendor/hexgl', S.modelPad(m, 'vorm').split('?')[0]), 'utf8'))
      ok(vorm.v.length % 3 === 0 && vorm.t.length / 2 === vorm.v.length / 3 && vorm.i.length % 3 === 0 && Math.max(...vorm.i) < vorm.v.length / 3, 'model ' + m + ': de vorm klopt')
      ok(vorm.maat[0] <= 7.01 && vorm.maat[2] <= 9.01 && Math.min(...vorm.v.filter((x, k) => k % 3 === 1)) >= 0 && vorm.i.length / 3 < 10000, 'model ' + m + ': past (7 breed, 9 lang), op de grond, licht (' + vorm.i.length / 3 + ' driehoeken)')
      for (const klein of [false, true]) ok(existsSync(path.join(REPO, 'vendor/hexgl', S.modelPad(m, 'beeld', klein).split('?')[0])), 'model ' + m + ': plaatje' + (klein ? ' (klein)' : ''))
    }
    ok(S.isPaars(110, 50, 190) && !S.isPaars(120, 118, 116) && !S.isPaars(200, 60, 40), 'model: de paarse delen vinden (die krijgen je lak)')
    ok(S.hoekLicht(0, 1, 0) > 0.9 && S.hoekLicht(0, -1, 0) === 0.5, 'model: schaduw in de hoeken, nooit helemaal donker')
  }
  ok(H.SCHEPEN.every(s => !H.COMPUTER_NAMEN.includes(s.naam)), 'garage: geen schip heet als een computerschip')
  // 29 dec 2026 (Marcel): alle voertuigen zijn meteen beschikbaar; lakken en stickers speel je nog vrij
  ok(H.SCHEPEN.every(s => H.isVrij(s, leeg)) && H.LAKKEN.filter(s => H.isVrij(s, leeg)).length === 4 && H.STICKERS.filter(s => H.isVrij(s, leeg)).length === 3, 'garage: in het begin vrij: alle schepen, 4 lakken, 3 stickers')
  ok(H.medaillePunten({ '1-0': 'goud', '1-1': 'zilver', '3-0': 'brons', x: 'goud' }, { makkelijk: 0, normaal: 1, moeilijk: 0 }) === 8, 'garage: medaillepunten (goud 3, zilver 2, brons 1, en de computer)')
  ok(H.medaillePunten({ '1-0': 'goud', '1-1': 'goud', '3-0': 'goud', '3-1': 'goud' }, { makkelijk: 0, normaal: 0, moeilijk: 1 }) === 15, 'garage: hoogstens 15 punten')
  const st = n => ({ ...leeg, medailles: n >= 3 ? { '1-0': 'goud' } : {}, winst: { makkelijk: n >= 1 ? 1 : 0, normaal: 0, moeilijk: 0 } })
  ok(!H.isVrij(H.lakVan('stekky'), st(1)) && H.isVrij(H.lakVan('stekky'), st(3)), 'garage: de lak Stekky bij 2 punten')
  ok(H.vrijTekst(H.lakVan('nacht'))[0] === 'Haal {n} medaillepunten.' && H.vrijTekst(H.stickerVan('raket'))[0] === 'Haal {n} dagelijkse uitdaging.', 'garage: hoe je iets vrijspeelt')
  ok(JSON.stringify(H.leesGarage({ schip: 'zenit', lak: 'goud', sticker: 'ster' }, leeg)) === '{"schip":"zenit","lak":"origineel","sticker":"ster"}' && JSON.stringify(H.leesGarage(null, leeg)) === '{"schip":"feisar","lak":"origineel","sticker":"geen"}', 'garage: een lak op slot of niets bewaard = het eerste')
  const basis = { maxSpeed: 7, boosterSpeed: 3.5, thrust: 0.02, angularSpeed: 0.0125, airAngularSpeed: 0.0135, shieldDamage: 0.06, airResist: 0.02 }
  const z = H.schipWaarden(basis, H.schipVan('donder'))
  ok(Math.abs(z.maxSpeed - 7.21) < 1e-9 && Math.abs(z.boosterSpeed - 3.5 * 1.03 * 1.3) < 1e-9 && Math.abs(z.thrust - 0.026) < 1e-9 && Math.abs(z.shieldDamage - 0.081) < 1e-9 && z.airResist === 0.02 && basis.maxSpeed === 7, 'garage: de eigenschappen van de Donder (en de klasse blijft heel)')
  ok(JSON.stringify(H.schipWaarden(basis, H.schipVan('feisar'))) === JSON.stringify(basis), 'garage: de Feisar = de klasse')
  ok(Object.values(H.schipBalkjes(H.SCHEPEN[0])).every(n => n === 3) && H.SCHEPEN.every(s => Object.values(H.schipBalkjes(s)).every(n => n >= 1 && n <= 5)), 'garage: balkjes 1 tot 5, de Feisar overal 3')
  ok(H.schipBalkjes(H.schipVan('pijl')).snelheid === 5 && H.schipBalkjes(H.schipVan('bolwerk')).stevig === 5 && H.schipBalkjes(H.schipVan('zwaluw')).bochten === 5, 'garage: elk schip is ergens het best in')
  ok(H.lakDeelNeon(140, 60, 210) === 'hoofd' && H.lakDeelNeon(30, 40, 80) === 'tweede' && H.lakDeelNeon(80, 220, 240) === 'accent' && H.lakDeelNeon(240, 240, 240) === null, 'garage: de delen van het Neon-schip (paars, donkerblauw, cyaan)')
  ok(H.lakDeel(73, 165, 203) === 'hoofd' && H.lakDeel(40, 70, 85) === 'tweede' && H.lakDeel(240, 100, 30) === 'accent' && H.lakDeel(250, 250, 250) === null && H.lakDeel(10, 10, 10) === null, 'garage: welke delen een lak krijgen')
  ok(H.LAKKEN.slice(1).every(l => /^#[0-9a-f]{6}$/.test(l.hoofd) && /^#[0-9a-f]{6}$/.test(l.tweede) && /^#[0-9a-f]{6}$/.test(l.accent)), 'garage: elke lak heeft drie kleuren')
  ok(!lees('hexgl-race.js').includes('new THREE.MeshLambertMaterial') && lees('hexgl-race.js').includes('export function maakTegenSchip'), 'tegenstanders: geen MeshLambertMaterial (dat tekent de iPhone niet)')
  ok(lees('hexgl-race.js').includes('(hexGL.basisSchip || speler)[k]'), 'garage: de computer krijgt de klasse, niet jouw schip')
}
// omploffen en spelsoorten (25 dec 2026)
{
  const { LIJN } = await import('../../hexgl-baan.js')
  const t = H.terugPlek(LIJN, 10)
  ok(t.index === 8 && t.x === LIJN[8][0] && Math.abs(t.yaw - Math.atan2(LIJN[9][0] - LIJN[8][0], LIJN[9][2] - LIJN[8][2])) < 1e-12, 'omploffen: twee punten terug, de kant van de baan op')
  ok(H.terugPlek(LIJN, 1).index === LIJN.length - 1 && H.terugPlek(LIJN, 0, 0).index === 0, 'omploffen: over de streep terug')
  for (const yaw of [0, 0.5, -1.2, 2.8, -2.8]) { const y = H.yawNaarDraai(yaw), l = Math.hypot(y, 1), q = 2 * Math.atan2(y / l, 1 / l); ok(Math.abs(q - yaw) < 1e-9, 'omploffen: de draaiing klopt (' + yaw + ')') }
  ok(H.HERSTART_MS >= 1000 && H.HERSTART_MS <= 3000, 'omploffen: even wachten')
  ok(H.SPELSOORTEN.join() === 'uitschakel,overleven,klok,kampioen', 'spelsoorten: de vier')
  ok(H.klokStart(0) > H.klokStart(1) && H.klokBonus(0, 0) === 7400 && H.klokBonus(0, 1) === 5900 && H.klokBonus(10, 0) < H.klokBonus(9, 0) && H.klokBonus(500, 0) === Math.round(74000 * 80 / 802 * 0.7 / 100) * 100, 'tegen de klok: tijd erbij, elke ronde iets minder, niet onder 70%')
  ok(H.KAMPIOEN_PUNTEN.join() === '10,8,6,4,2,1' && H.KAMPIOEN_RACES === 4, 'kampioenschap: 4 races, 10-8-6-4-2-1')
  let pk = H.kampioenTel({}, ['A', 'B', 'C']); pk = H.kampioenTel(pk, ['B', 'A', 'C'])
  ok(pk.A === 18 && pk.B === 18 && pk.C === 12, 'kampioenschap: punten tellen')
  ok(H.kampioenStand(pk, ['B', 'A', 'C']).map(r => r.naam).join() === 'B,A,C', 'kampioenschap: gelijk = wie de laatste race beter was')
  ok(H.uitschakelLaatste([{ id: 'a', ver: 30 }, { id: 'b', ver: -4 }, { id: 'c', ver: 12 }]) === 'b' && H.uitschakelLaatste([]) === null, 'uitschakelrace: wie het minst ver is')
  const m = H.leesModi({ uitschakel: { normaal: 2, moeilijk: -1 }, kampioen: { makkelijk: 1.5 }, overleven: '3.456', klok: 7.9 })
  ok(m.uitschakel.normaal === 2 && m.uitschakel.moeilijk === 0 && m.kampioen.makkelijk === 0 && m.overleven === 3.46 && m.klok === 7, 'spelsoorten: records bewaren')
  ok(JSON.stringify(H.leesModi(null)) === JSON.stringify({ uitschakel: { makkelijk: 0, normaal: 0, moeilijk: 0 }, kampioen: { makkelijk: 0, normaal: 0, moeilijk: 0 }, overleven: 0, klok: 0 }), 'spelsoorten: nog niets')
  const sc = lees('vendor/hexgl/bkcore/hexgl/ShipControls.js')
  ok(sc.includes('if(this.opKapot && this.opKapot(this))') && sc.includes('zelf.falling && zelf.opKapot && zelf.opKapot(zelf)'), 'omploffen: ShipControls vraagt het eerst (schild op, of van de baan)')
}
// Neon nacht (25 dec 2026)
{
  const N = await import('../../hexgl-neon.js')
  const goud = N.neonBaan(200, 160, 80), blauw = N.neonBaan(40, 90, 120), grijs = N.neonBaan(120, 120, 120)
  ok(goud[0] > 200 && goud[2] > 150 && goud[1] < 120, 'neon: de gouden strepen worden roze')
  ok(blauw[2] > blauw[0] && blauw[1] > 100, 'neon: de blauwe lampjes worden cyaan')
  ok(grijs[2] > grijs[0] && grijs[0] < 130 && grijs[2] < 200, 'neon: de rest wordt donker paars')
  const { LIJN } = await import('../../hexgl-baan.js')
  const isBaan = (x, z) => Math.hypot(x - LIJN[0][0], z - LIJN[0][2]) < 30   // een rondje van 30 om het eerste punt
  const r = N.neonRandPunten(LIJN, 1, isBaan), l = N.neonRandPunten(LIJN, -1, isBaan)
  ok(r.length === LIJN.length && Math.abs(Math.hypot(r[0][0] - LIJN[0][0], r[0][2] - LIJN[0][2]) - 27) < 2.1 && Math.abs(Math.hypot(l[0][0] - LIJN[0][0], l[0][2] - LIJN[0][2]) - 27) < 2.1, 'neon: de rand ligt waar de baan ophoudt')
  ok(Math.sign((r[0][0] - LIJN[0][0]) * (l[0][0] - LIJN[0][0]) + (r[0][2] - LIJN[0][2]) * (l[0][2] - LIJN[0][2])) === -1, 'neon: links en rechts aan de andere kant')
  ok(lees('vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js').includes('ctx.neon ? 0x0c0618 : 0x458ab1'), 'neon: een donkere rand om het beeld')
  for (const [sleutel, naam] of Object.entries(N.NEON_PLAATJES)) for (const klein of [false, true]) {
    const pad = N.neonPad(naam, klein).split('?')[0]
    ok(existsSync(path.join(REPO, 'vendor/hexgl', pad)), 'neon: eigen plaatje ' + pad + ' (' + sleutel + ')')
  }
  ok(N.neonPad('baan', true) === 'textures.neon/baan-klein.webp?v=1' && N.neonPad('startbord', true) === 'textures.neon/startbord.webp?v=1', 'neon: klein voor de laagste kwaliteit (het startbord heeft er geen)')
}
// met de groep (25 dec 2026): 2 tot 6, in de groepschat
ok(s.max === 6 && s.met.vriend, 'met de groep: max 6')
const G = await import('../../groepkaartspel.js')
ok(G.groepSpellen().some(x => x.id === 'hexgl'), 'HexGL staat bij de spellen voor de groep')
const ui = lees('hexgl-ui.js'), rc = lees('hexgl-race.js')
ok(/spelKanaal\.on\('broadcast', \{ event: 'hxg' \}/.test(ui) && ui.includes("payload: { z: mijnZetel, m }"), 'groep: over het groepskanaal, met de zetel')
ok(ui.includes("if (groep && z !== 1 && (m.t === 'race' || m.t === 'go')) return"), 'groep: alleen zetel 1 kiest en start')
ok(ui.includes("if (z !== 1 || String(m.van) !== zid(cz) || !computerZetels.includes(cz)) return"), 'groep: alleen zetel 1 rijdt de computerschepen')
ok(ui.includes("setTimeout(() => probeerGo(true), 25000)"), 'groep: niet eindeloos wachten op wie laadt')
ok(rc.includes('computerBerichten') && rc.includes('ikOpzij') && rc.includes('computerNamen'), 'race: computerschepen voor de groep en eigen stroken')
// ——— de camera: FPV (26 dec 2026) ———
{
  const cam = lees('vendor/hexgl/bkcore/hexgl/CameraChase.js')
  ok(cam.includes('COCKPIT: 2') && cam.includes('this.modes.COCKPIT') && cam.includes('this.camera.up.copy(this.up)') && cam.includes('this.camera.up.set(0,1,0)'), 'CameraChase: de cockpit helt mee, achter het schip weer recht')
  ok(/this\.cockpitZ = (\d+(\.\d+)?)/.test(cam) && Number(cam.match(/this\.cockpitZ = (\d+(\.\d+)?)/)[1]) > 4.2, 'de cockpit zit vóór de neus (de neus is 4,2 vóór het midden): je eigen schip valt achter de camera')
  ok(ui.includes("e.code === 'KeyC'") && ui.includes('hx-cam') && ui.includes("'Camera: {k}'") && ui.includes('zetCamera()'), 'de camera wissel je met C, de knop 🎥 en in Instellingen')
}
console.log('OK test-hexgl (' + n + ' controles)')
