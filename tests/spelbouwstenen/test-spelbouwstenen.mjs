// test-spelbouwstenen.mjs (25 dec 2026) - de bouwstenen uit de spellen van 24 en 25 dec 2026: potje.js, zaadje.js (v2),
// computerzoek.js, spriteanimatie.js, effecten.js en beurtnet.js. (spellaag.js en canvasmaat.js hebben een scherm
// nodig: die test proef497.py in de browser.)   node tests/spelbouwstenen/test-spelbouwstenen.mjs
import { maakPotje } from '../../potje.js'
import { rng, volgendToeval, kiesUit, schudMet, schud } from '../../zaadje.js'
import { besteZet, heleBeurt } from '../../computerzoek.js'
import { frameNu, frameEenmaal, animDuur, tekenFrame } from '../../spriteanimatie.js'
import { maakEffecten } from '../../effecten.js'
import { maakBeurtNet } from '../../beurtnet.js'
import { maakP2pKanaal } from '../../p2pkanaal.js'

let fouten = 0, goed = 0
const check = (ok, wat) => { if (ok) goed++; else { fouten++; console.log('FOUT: ' + wat) } }

// ——— potje.js ———
const opslag = new Map()
globalThis.localStorage = { getItem: k => (opslag.has(k) ? opslag.get(k) : null), setItem: (k, v) => opslag.set(k, String(v)), removeItem: k => opslag.delete(k) }
{
  const p = maakPotje('fibro_test_potje')
  check(p.lees() === null, 'potje: leeg = null')
  check(p.bewaar({ a: 1, b: [2, 3] }) === true, 'potje: bewaren lukt')
  check(JSON.stringify(p.lees()) === '{"a":1,"b":[2,3]}', 'potje: lees geeft hetzelfde terug')
  p.bewaar(null); check(p.lees() === null && !opslag.has('fibro_test_potje'), 'potje: null = weggooien')
  opslag.set('fibro_test_potje', '{kapot'); check(p.lees() === null, 'potje: kapotte JSON = null')
  const q = maakPotje('fibro_test_2', { inpakken: s => ({ ...s, tijd: undefined }), uitpakken: j => ({ ...j, terug: true }), geldig: s => !s.afgelopen })
  q.bewaar({ x: 5, tijd: 99 }); const l = q.lees()
  check(l && l.x === 5 && l.terug && !('tijd' in l), 'potje: inpakken en uitpakken')
  q.bewaar({ afgelopen: true }); check(q.lees() === null, 'potje: geldig mag nee zeggen')
  q.wis(); check(!opslag.has('fibro_test_2'), 'potje: wis')
  const kapotOpslag = globalThis.localStorage
  globalThis.localStorage = { getItem() { throw new Error('privé') }, setItem() { throw new Error('vol') }, removeItem() { throw new Error('x') } }
  check(p.bewaar({ a: 1 }) === false && p.lees() === null, 'potje: kapotte opslag geeft geen fout')
  p.wis()
  globalThis.localStorage = kapotOpslag
}

// ——— zaadje.js v2: zelfde reeks als rng(), en zoals OpenDuelyst het altijd deed ———
{
  const r = rng(12345), s = { zaad: 12345 }
  let zelfde = true
  for (let i = 0; i < 1000; i++) if (r() !== volgendToeval(s)) zelfde = false
  check(zelfde, 'zaadje: volgendToeval geeft dezelfde reeks als rng')
  // het oude rekenwerk uit duelyst.js (tot 25 dec 2026)
  const oud = spel => { let t = (spel.zaad = (spel.zaad + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const a = { zaad: 4000000000 }, b = { zaad: 4000000000 }
  zelfde = true
  for (let i = 0; i < 1000; i++) if (oud(a) !== volgendToeval(b)) zelfde = false
  check(zelfde && a.zaad === b.zaad, 'zaadje: zelfde als het oude toeval van OpenDuelyst')
  const l = schudMet({ zaad: 7 }, [1, 2, 3, 4, 5, 6, 7, 8]), l2 = schudMet({ zaad: 7 }, [1, 2, 3, 4, 5, 6, 7, 8])
  check(l.join() === l2.join() && l.slice().sort().join() === '1,2,3,4,5,6,7,8', 'zaadje: schudMet is herhaalbaar en houdt alles')
  check(schud(rng(3), [1, 2, 3]).length === 3, 'zaadje: schud met een reeks')
  check(kiesUit({ zaad: 1 }, []) === null && [1, 2].includes(kiesUit({ zaad: 1 }, [1, 2])), 'zaadje: kiesUit')
}

// ——— computerzoek.js: een klein stokjesspel (pak 1, 2 of 3; wie het laatste pakt, wint) ———
{
  const regels = {
    zetten: (s, p) => (s.aan === p && s.over > 0 ? [1, 2, 3].filter(n => n <= s.over) : []),
    doe: (s, p, n) => { if (s.aan !== p || n > s.over) return false; s.over -= n; s.winnaar = s.over === 0 ? p : null; s.aan = 1 - p; return true },
    waarde: (s, p) => (s.winnaar === p ? 100 : s.winnaar === 1 - p ? -100 : (s.aan === 1 - p && s.over % 4 === 0 ? 10 : 0)),
    gewonnen: (s, p) => s.winnaar === p,
    passen: false,
  }
  for (const [over, goedeZet] of [[5, 1], [6, 2], [7, 3], [3, 3]]) {
    const z = besteZet({ over, aan: 0, winnaar: null }, 0, { ...regels, niveau: 'normaal', ruis: { normaal: 0 } })
    check(z === goedeZet, `computerzoek: bij ${over} stokjes pakt hij ${goedeZet} (niet ${z})`)
  }
  check(besteZet({ over: 0, aan: 0 }, 0, regels) === null, 'computerzoek: geen zetten = null')
  // zonder passen=false: niets doen als elke zet slechter is dan nu
  const slecht = besteZet({ x: 0 }, 0, { zetten: () => [1], doe: s => { s.x = -10; return true }, waarde: s => s.x, niveau: 'normaal', ruis: { normaal: 0 } })
  check(slecht === null, 'computerzoek: passen als alle zetten slechter zijn')
  // een fout in doe() telt als niet gelukt
  check(besteZet({ x: 0 }, 0, { zetten: () => ['kapot', 'goed'], doe: (s, p, z) => { if (z === 'kapot') throw new Error('x'); s.x = 1; return true }, waarde: s => s.x, ruis: { normaal: 0 } }) === 'goed', 'computerzoek: een fout = overslaan')
  // bonus Infinity = meteen nemen
  check(besteZet({ x: 0 }, 0, { zetten: () => ['a', 'b'], doe: () => true, waarde: () => 0, bonus: (s, p, z) => (z === 'b' ? Infinity : 0), passen: false }) === 'b', 'computerzoek: bonus Infinity wint meteen')
  // moeilijk speelt de beurt uit: zet 'klein' lijkt slechter, maar daarna mag je nog 'groot' doen
  const beurt = { zetten: (s, p) => (s.klaar ? [] : s.stap === 0 ? ['klein', 'snel'] : ['groot']), doe: (s, p, z) => { if (z === 'snel') { s.punt += 3; s.klaar = true } else if (z === 'klein') { s.punt += 1; s.stap = 1 } else { s.punt += 10; s.klaar = true } return true },
    waarde: s => s.punt, nogAanZet: s => !s.klaar, ruis: { moeilijk: 0, normaal: 0 } }
  check(besteZet({ punt: 0, stap: 0 }, 0, { ...beurt, niveau: 'normaal' }) === 'snel', 'computerzoek: normaal kijkt één zet ver')
  check(besteZet({ punt: 0, stap: 0 }, 0, { ...beurt, niveau: 'moeilijk' }) === 'klein', 'computerzoek: moeilijk speelt de beurt uit')
  const s = { punt: 0, stap: 0 }
  check(heleBeurt(s, 0, { ...beurt, niveau: 'moeilijk' }) === 2 && s.punt === 11, 'computerzoek: heleBeurt speelt tot het klaar is')
  // makkelijk kiest met ruis soms iets anders, en het toeval komt uit de stand (zaadje)
  const keuzes = new Set()
  for (let z = 1; z < 60; z++) keuzes.add(besteZet({ over: 6, aan: 0, winnaar: null, zaad: z }, 0, { ...regels, niveau: 'makkelijk', ruis: { makkelijk: 30 }, toeval: st => volgendToeval(st) }))
  check(keuzes.size > 1, 'computerzoek: makkelijk kiest niet altijd hetzelfde')
}

// ——— spriteanimatie.js ———
{
  const meta = { w: 100, h: 80, a: { breathing: [0, 4, 100], attack: [2, 5, 50] } }
  check(frameNu(meta, 'breathing', 0) === 0 && frameNu(meta, 'breathing', 250) === 2 && frameNu(meta, 'breathing', 450) === 0, 'sprite: frameNu herhaalt')
  check(frameEenmaal(meta, 'attack', 1000) === 4 && frameEenmaal(meta, 'attack', 120) === 2, 'sprite: frameEenmaal blijft op het laatste')
  check(animDuur(meta, 'attack') === 250 && animDuur(meta, 'onbekend') === 0, 'sprite: animDuur')
  check(frameNu(meta, 'onbekend', 250) === 2, 'sprite: onbekende animatie = ademen')
  const getekend = []
  const g = { save() { }, restore() { }, translate() { }, scale(x) { getekend.push('spiegel' + x) }, set globalAlpha(a) { }, drawImage(...a) { getekend.push(a) } }
  const img = { complete: true, naturalWidth: 400 }
  check(tekenFrame(g, img, meta, 'attack', 3, 50, 50, 0.5, { spiegel: true }) === true, 'sprite: tekenFrame tekent')
  const d = getekend.find(x => Array.isArray(x))
  check(d && d[1] === 300 && d[2] === 160 && d[3] === 100 && d[4] === 80 && d[7] === 50 && d[8] === 40 && d[6] === -40 && getekend.includes('spiegel-1'), 'sprite: het goede stukje, voet-anker, gespiegeld')
  check(tekenFrame(g, { complete: false }, meta, 'attack', 0, 0, 0) === false, 'sprite: niet geladen = niets')
}

// ——— effecten.js ———
{
  let t = 1000
  const fx = maakEffecten({ nu: () => t })
  fx.getal(10, 20, -3, '#f00'); fx.voeg({ soort: 'boem', duur: 300 }); fx.voeg({ soort: 'later', duur: 100, wacht: 500 })
  const gezien = []
  const g = { save() { }, restore() { }, strokeText(tk) { gezien.push('getal ' + tk) }, fillText() { }, set font(f) { }, set textAlign(a) { }, set textBaseline(a) { }, set lineWidth(a) { }, set strokeStyle(a) { }, set fillStyle(a) { }, set lineJoin(a) { }, set globalAlpha(a) { } }
  fx.teken(g, { boem: (g, e, f) => gezien.push('boem ' + f), later: () => gezien.push('later') })
  check(gezien.includes('getal -3') && gezien.includes('boem 0') && !gezien.includes('later'), 'effecten: tekent wat begonnen is ' + gezien)
  t = 1400; gezien.length = 0; fx.teken(g, { boem: () => gezien.push('boem'), later: () => gezien.push('later') })
  check(!gezien.includes('boem') && gezien.includes('getal -3') && fx.bezig(), 'effecten: klaar = weg')
  t = 1550; gezien.length = 0; fx.teken(g, { later: () => gezien.push('later') })
  check(gezien.includes('later'), 'effecten: wacht')
  t = 5000; fx.teken(g); check(!fx.bezig(), 'effecten: alles klaar')
  fx.getal(0, 0, 1); fx.leeg(); check(!fx.bezig(), 'effecten: leeg')
}

// ——— beurtnet.js: twee "telefoons" over een nagemaakt kanaal ———
async function netTest() {
  const telefoons = []
  function kanaal(ik) {
    const lui = {}
    const k = { lui, on(_, f, fn) { (lui[f.event] ||= []).push(fn); return k }, send(m) { for (const t of telefoons) if (t !== k) for (const fn of (t.lui[m.event] || [])) setTimeout(() => fn({ payload: JSON.parse(JSON.stringify(m.payload)) }), 1) } }
    telefoons.push(k); return k
  }
  const wacht = ms => new Promise(r => setTimeout(r, ms))
  const a = { staat: null, gezien: [] }, b = { staat: null, gezien: [] }
  const maak = (wie, k) => maakBeurtNet(k, {
    ontvang: async (staat, info) => { await wacht(5); wie.staat = staat; wie.gezien.push([staat.n, info.nieuw, info.volgend, info.gebeurd.length]) },
    huidig: () => wie.staat, pakIn: s => ({ ...s, tijdelijk: undefined }), sleutel: 'spel',
    opnieuw: id => wie.gezien.push(['opnieuw', id]),
  })
  const na = maak(a, kanaal('a')), nb = maak(b, kanaal('b'))
  a.staat = { n: 0 }; na.begin(a.staat, { minimaal: 5 })
  await wacht(30)
  check(b.staat && b.staat.n === 0 && na.spelId === nb.spelId && nb.nr === 1, 'beurtnet: begin komt aan')
  check(b.gezien[0][1] === true, 'beurtnet: een nieuw potje heet nieuw')
  b.staat = { n: 1 }; nb.stuurZet(b.staat, ['iets'])
  await wacht(30)
  check(a.staat.n === 1 && a.gezien.at(-1)[2] === true && a.gezien.at(-1)[3] === 1, 'beurtnet: zet komt aan, volgend, met gebeurd')
  // een zet raakt zoek; de ander vraagt de stand op en krijgt hem toch
  nb.mis(1)
  a.staat = { n: 2 }; na.stuurZet(a.staat, ['x'])
  await wacht(30)
  check(b.staat.n === 1, 'beurtnet: de zoekgeraakte zet kwam niet aan')
  nb.vraagStand()
  await wacht(40)
  check(b.staat.n === 2 && b.gezien.at(-1)[3] === 0 && nb.nr === na.nr, 'beurtnet: met vraag-stand toch bij')
  // een oude stand wordt genegeerd
  const voor = b.gezien.length
  telefoons[0].send({ event: 'zet', payload: { spel: { n: -1 }, gebeurd: [], nr: 1, spelId: na.spelId } })
  await wacht(30)
  check(b.gezien.length === voor && b.staat.n === 2, 'beurtnet: een oude zet telt niet')
  // berichten worden op volgorde afgehandeld, ook als het tonen even duurt
  a.staat = { n: 3 }; na.stuurZet(a.staat); a.staat = { n: 4 }; na.stuurZet(a.staat)
  await wacht(60)
  check(b.gezien.slice(-2).map(x => x[0]).join() === '3,4' && b.staat.n === 4, 'beurtnet: op volgorde')
  const id = na.opnieuw()
  await wacht(30)
  check(b.gezien.at(-1)[0] === 'opnieuw' && b.gezien.at(-1)[1] === id && nb.spelId === id && nb.nr === 0, 'beurtnet: opnieuw')
  na.stop(); nb.stop()
}
await netTest()

// ——— p2pkanaal.js: eerst rechtstreeks, anders via het spelkanaal (met een nagemaakte rechtstreekse lijn) ———
async function p2pTest() {
  const wacht = ms => new Promise(r => setTimeout(r, ms))
  const telefoons = [], server = [], lijnen = []
  const lijn = { open: false, dood: false }
  function spelkanaal() {
    const lui = {}
    const k = { lui, on(_, f, fn) { (lui[f.event] ||= []).push(fn); return k }, send(m) { server.push(m.event); for (const t of telefoons) if (t !== k) for (const fn of (t.lui[m.event] || [])) setTimeout(() => fn({ payload: JSON.parse(JSON.stringify(m.payload)) }), 1); return Promise.resolve('ok') } }
    telefoons.push(k); return k
  }
  const maakNet = ({ opBericht, opModus }) => {
    const l = { opBericht, opModus, verbonden: 0 }
    lijnen.push(l)
    return { verbind: async () => { l.verbonden++ }, rechtstreeks: () => lijn.open, modus: () => (lijn.open ? 'direct' : 'supabase'), sluit() {},
      stuurZeker(m) { if (!lijn.open || lijn.dood) return; const t = JSON.stringify(m); setTimeout(() => lijnen.find(x => x !== l).opBericht(JSON.parse(t)), 1) } }
  }
  const zetLijn = aan => { lijn.open = aan; for (const l of lijnen) l.opModus(aan ? 'direct' : 'supabase') }
  const a = maakP2pKanaal(spelkanaal(), { host: true, naam: 'x', maakNet }), b = maakP2pKanaal(spelkanaal(), { host: false, naam: 'x', maakNet })
  const bij = [], ook = []
  b.on('broadcast', { event: 'zet' }, m => bij.push(m.payload)); b.on('broadcast', { event: 'zet' }, m => ook.push(m.payload.n))
  const zet = n => a.send({ type: 'broadcast', event: 'zet', payload: { n } })
  const opServer = () => server.filter(e => e === 'zet').length
  await wacht(20)
  check(lijnen[0].verbonden === 1 && lijnen[1].verbonden === 0, 'p2pkanaal: de uitnodiger verbindt als de ander er is')
  zet(1); await wacht(10)
  check(bij.length === 1 && opServer() === 1 && a.modus() === 'server', 'p2pkanaal: zonder lijn via de server')
  zetLijn(true); zet(2); await wacht(10)
  check(bij.length === 2 && opServer() === 1 && a.modus() === 'direct', 'p2pkanaal: met lijn rechtstreeks, niets via de server')
  a.send({ type: 'broadcast', event: 'zet', payload: { n: 3, groot: 'x'.repeat(20000) } }); await wacht(10)
  check(bij.length === 3 && opServer() === 2, 'p2pkanaal: een te groot bericht via de server')
  lijn.dood = true; zet(4); zet(5); await wacht(10)
  check(bij.length === 3, 'p2pkanaal: de lijn is stil, de zetten komen niet aan')
  zetLijn(false); await wacht(20)
  check(bij.map(p => p.n).join() === '1,2,3,4,5' && ook.join() === '1,2,3,4,5', 'p2pkanaal: ze gaan alsnog via de server, op volgorde en één keer')
  check(!('_p2p' in bij[4]), 'p2pkanaal: het merkje zit niet in het bericht')
  // wel aangekomen, maar de bevestiging niet: dan komt hij twee keer en telt één keer
  lijn.dood = false; zetLijn(true); zet(6); lijn.dood = true; await wacht(10); zetLijn(false); await wacht(20)
  check(bij.length === 6 && bij[5].n === 6, 'p2pkanaal: twee keer aangekomen telt één keer')
  a.stop(); b.stop(); zet(7); await wacht(10)
}
await p2pTest()

console.log(goed + ' goed, ' + fouten + ' fout')
process.exit(fouten ? 1 : 0)
