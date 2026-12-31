// test-zichtbare-fouten.mjs (31 dec 2026, de lijst van dusty van Tweakers, ronde 2): kleine fouten die je zag, elk met een
// eigen controle. Wat je op het scherm moet zien, staat in tests/tools/proef545.py.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
const opslag = (o = {}) => { const m = new Map(Object.entries(o)); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
globalThis.localStorage = opslag()

// ── XP is een woord ──
const { smileysNaarEmoji } = await import('../../smileys.js')
assert.equal(smileysNaarEmoji('Ik heb 500 XP gehaald'), 'Ik heb 500 XP gehaald'); assert.equal(smileysNaarEmoji('haha xP'), 'haha 😝')

// ── De naam die een vriend zelf koos, op het scorebord ──
const { gekozenNaam } = await import('../../vriendnaam.js'), { maakSpelScoreService } = await import('../../spelscores.js')
const IK = 'aaaaaaaa-0000-4000-8000-000000000001', V = 'bbbbbbbb-0000-4000-8000-000000000002', os = opslag({ ['vriend_naam_' + V + '_' + IK]: ' Sanne ' })
assert.equal(gekozenNaam(V, IK, os), 'Sanne'); assert.equal(gekozenNaam(IK, V, os), ''); assert.equal(gekozenNaam(V, IK, null), '')
const verstuurd = []; let weiger = null
const supabase = { auth: { getSession: async () => ({ data: { session: { user: { id: IK } } } }), getUser: async () => ({ data: { user: { id: IK } } }) },
  rpc: async (naam, p) => { if (naam === 'spel_scorebord') return { data: { personal: [], friends: [{ user_id: V, username: 'sanne_1999', score: 9, run_id: V, played_at: '2026-12-30T10:00:00Z' }], global: null }, error: null }
    verstuurd.push(p.p_score); return { error: p.p_score === weiger ? { code: '22023' } : null } } }
const dienst = maakSpelScoreService({ supabase, spel: 'proef', soort: 'punten', storage: os })
assert.equal((await dienst.loadBoards()).friends[0].name, 'Sanne')
// ── Eén geweigerde score houdt de rest niet tegen ──
weiger = 7; await dienst.bewaar({ score: 7 }); verstuurd.length = 0
const uit = await dienst.bewaar({ score: 8 }); assert.ok(verstuurd.includes(8), 'de volgende score gaat gewoon mee')
assert.ok(!['offline', 'setup'].includes(uit?.status), 'en er staat geen "offline" (' + JSON.stringify(uit) + ')')

// ── Groepspiano: geen klap aan het eind, en stoppen stopt ──
{
  const gebeurd = []; let nu = 0
  class AC { constructor() { this.state = 'running'; this.destination = {} } get currentTime() { return nu }
    createGain() { const lijst = [], k = { lijst, weg: false }; gebeurd.push(k)
      return { connect() {}, disconnect() { k.weg = true }, gain: { value: 1, setValueAtTime(v, t) { lijst.push(['zet', v, t]) }, exponentialRampToValueAtTime(v, t) { lijst.push(['naar', v, t]) }, cancelScheduledValues(t) { for (let i = lijst.length; i--;) if (lijst[i][2] >= t) lijst.splice(i, 1) } } } }
    createOscillator() { const o = { frequency: {}, connect() {}, start() {}, stop(t) { o.klaar = t } }; (AC.osc ||= []).push(o); return o } }
  globalThis.window = { AudioContext: AC }
  const { speelDeuntje } = await import('../../groeppiano.js')
  let klaar = 0; const stop = speelDeuntje({ n: [[60, 0, 1000], [62, 30000, 100]] }, { opKlaar: () => klaar++ })
  const noten = gebeurd.filter(k => k.lijst.length)
  for (const [n, t0, duur] of [[noten[0], 0.08, 1], [noten[1], 30.08, 0.1]]) {
    let v = 0; for (const [soort, naar, t] of n.lijst) { if (t > t0 + 0.01) assert.ok(naar <= v + 1e-9, 'na het aanslaan wordt het alleen zachter (' + naar + ' na ' + v + ')'); v = naar }
    assert.ok(Math.abs(n.lijst.at(-1)[2] - (t0 + duur + 0.35)) < 1e-6)
  }
  nu = 0.5; stop(); assert.equal(klaar, 1)
  assert.ok(noten[1].weg && AC.osc[2].klaar === 0.5, 'een noot die nog moest komen, komt niet meer'); assert.ok(AC.osc[0].klaar < 1, 'en de noot die klinkt, sterft meteen uit')
}

// ── Muziek verkleinen: ook wat alleen rechts te horen is ──
const { naarMono } = await import('../../muziekklein.js'), buf = (...k) => ({ numberOfChannels: k.length, getChannelData: i => Float32Array.from(k[i]) })
assert.deepEqual([...naarMono(buf([0, 0.5, 1], [1, 0.5, 1]))], [16383, 16383, 32767]); assert.deepEqual([...naarMono(buf([-1, 2]))], [-32768, 32767])
for (const f of ['index.html', 'profiel.html']) { assert.ok(!/getChannelData\(0\)/.test(lees(f)), f + ': één plek voor het verkleinen'); assert.match(lees(f), /import\('\.\/muziekklein\.js\?v=1'\)/) }

// ── Twee accounts op één toestel ──
const { wissel, zorgEigenaar } = await import('../../toesteleigenaar.js')
{ const m = new Map([['x', 'van A'], ['y', 'ook van A']]), w = (o, n) => wissel(['x', 'y'], k => m.get(k), (k, v) => m.set(k, v), k => m.delete(k), o, n)
  w('A', 'B'); assert.deepEqual(Object.fromEntries(m), { x_A: 'van A', y_A: 'ook van A' }, 'B begint leeg')
  m.set('x', 'van B'); w('B', 'A'); assert.deepEqual(Object.fromEntries(m), { x: 'van A', y: 'ook van A', x_B: 'van B' }, 'en A krijgt alles terug') }
const leeg = opslag(); assert.equal(await zorgEigenaar('A', leeg), false); assert.equal(leeg.m.get('fibro_toestel_van'), 'A'); assert.equal(await zorgEigenaar('A', leeg), false)

// ── Quiz met twee gelijke antwoorden ──
Object.assign(globalThis.window, { addEventListener() {}, parent: null }); globalThis.document = { addEventListener() {} }
const Q = await import('../../quiz.js'), quiz = Q.normaliseer({ vragen: [{ v: 'Welke?', a: ['Rood', '', 'Blauw', 'Rood'], g: 3 }] })
assert.deepEqual(quiz.vragen[0], { v: 'Welke?', a: ['Rood', 'Blauw', 'Rood'], g: 2 }, 'het aangewezen antwoord blijft het goede')

// ── Wereldklok: alles uit blijft uit ──
const W = await import('../../tijdwidgets.js'), klok = opslag(); W.bewaarSteden([], klok); assert.deepEqual(W.leesSteden(klok), [])

// ── Studio: een plaat met een doorzichtige achtergrond ──
{
  const K = await import('../../studio-knippen.js'), w = 60, h = 60, d = new Uint8ClampedArray(w * h * 4), zet = (x, y, k) => d.set(k, (y * w + x) * 4)
  for (let y = 10; y < 50; y++) for (let x = 10; x < 50; x++) zet(x, y, x < 14 || x > 45 || y < 14 || y > 45 ? [255, 255, 255, 255] : [200, 30, 30, 255])   // witte rand
  for (let y = 24; y < 36; y++) for (let x = 24; x < 36; x++) zet(x, y, [0, 0, 0, 0])   // een gat
  const { stickers } = K.vindStickers(d, w, h); assert.equal(stickers.length, 1); assert.ok(stickers[0].w >= 40 && stickers[0].h >= 40, 'de witte rand hoort erbij')
  const u = K.maakUitsnede(d, w, h, stickers[0]), dekking = (x, y) => u.rgba[((y - stickers[0].y + 2) * u.w + x - stickers[0].x + 2) * 4 + 3]
  assert.equal(dekking(30, 30), 0, 'een gat blijft doorzichtig (werd zwart)'); assert.equal(dekking(12, 30), 255, 'de witte rand blijft'); assert.equal(dekking(20, 20), 255)
}

// ── Het versienummer ──
const { versieUit, metVersie } = await import('../tools/bouw-site.mjs')
assert.deepEqual(versieUit({ onderwerp: 'Iets moois (#558)', datum: '2026-12-31' }), { nr: 558, datum: '2026-12-31' })
assert.equal(versieUit({ onderwerp: 'zonder nummer', datum: '2026-12-31', review: '560' }).nr, 560); assert.equal(versieUit({ onderwerp: 'zonder (#nr)' }).nr, null)
const gestempeld = metVersie(lees('index.html'), { nr: 558, datum: '2026-12-31' })
assert.match(gestempeld, /^const FIBRO_VERSIE = 558\nconst FIBRO_DATUM = '2026-12-31'$/m); assert.equal(metVersie('x', null), 'x')

// ── Foto's van RSS- en Mastodon-widgets komen aan: hetzelfde lijstje voor versturen en ontvangen ──
assert.match(lees('sync.js'), /const WBG_WIDGETS = \[[^\]]*'rss', 'mastodon'\]/); assert.match(lees('sync.js'), /WBG_WIDGETS\.includes\(b\.itemId\.slice\(9\)\)/)
// ── Camerafilter: elke camera die naar de ander gaat, loopt door het filter ──
const bellen = lees('bellen.js'); assert.ok(!/replaceTrack\(nieuw\)/.test(bellen)); assert.match(bellen, /pc\.addTrack\(track\.kind === 'video' \? stuurbareVideo\(track\)/)
console.log('test-zichtbare-fouten: alles goed')
process.exit(0)
