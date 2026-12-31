// test-weer.mjs (3 dec 2026): de weer-widget van het KNMI.
//  A. knmi.js leest de stations (GeoJSON) en de metingen (CoverageJSON): laatste waarde die niet leeg is, nette namen,
//     stations zonder metingen vallen weg, koppelen op id of (anders) op de plek.
//  B. de edge function weer-ophalen (met een nagemaakte Deno, Supabase en KNMI): alleen ingelogd, niet geblokkeerd,
//     zonder sleutel 'geen sleutel', de sleutel gaat als Authorization naar het KNMI, de vraag bevat geen locatie,
//     10 minuten bewaren (één keer het KNMI voor veel mensen), per station als het gebied niet lukt, zonder ww/n als
//     het KNMI die codes niet kent, het oude lijstje als het KNMI even plat ligt.
//  C. weerwidget.js: dichtstbij, Beaufort, windrichting, gevoelstemperatuur, weerbeeld en tip.
//  D. (12 dec 2026) de verwachting voor vandaag, morgen en overmorgen: knmi.js leest het lijstje van de Action
//     Weer-verwachting en geeft elk station de dagen van het dichtstbijzijnde punt; de server haalt het hoogstens elke
//     30 minuten op en werkt ook zonder; de widget kent de dagnamen, het plaatje en laat oude dagen weg.
//  E. (12 dec 2026) waarschuwingen, zonkracht en regenradar: knmi.js leest ze (alleen echte, actieve waarschuwingen; per
//     station alleen die voor zijn plek; de zonkracht per dag; de radar uit een HDF5-bestand met h5wasm, op de goede
//     plek in het rooster); de server haalt ze met KNMI_OPENDATA_SLEUTEL op en werkt zonder die sleutel ook gewoon.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const MAP = new URL('../../supabase/functions/weer-ophalen/', import.meta.url)
const K = await import(new URL('knmi.js', MAP))

// ── A ──
const LOC = { type: 'FeatureCollection', features: [
  { type: 'Feature', id: '0-20000-0-06260', geometry: { type: 'Point', coordinates: [5.18, 52.1, 1.9] }, properties: { name: 'DE BILT AWS' } },
  { type: 'Feature', id: '0-20000-0-06240', geometry: { type: 'Point', coordinates: [4.79, 52.32] }, properties: { name: 'AMSTERDAM/SCHIPHOL AP' } },
  { type: 'Feature', id: '0-20000-0-06380', geometry: { type: 'Point', coordinates: [5.76, 50.91] }, properties: { name: 'MAASTRICHT AACHEN AP' } },
  { type: 'Feature', id: 'kapot', geometry: null, properties: {} },
] }
const locs = K.leesLocaties(LOC)
assert.equal(locs.size, 3)
assert.equal(locs.get('0-20000-0-06260').naam, 'De Bilt')
assert.equal(locs.get('0-20000-0-06240').naam, 'Amsterdam/Schiphol Ap')
const cov = (id, lon, lat, r, metId = true) => ({ type: 'Coverage', ...(metId ? { 'eumetnet:locationId': id } : {}),
  domain: { type: 'Domain', domainType: 'PointSeries', axes: { x: { values: [lon] }, y: { values: [lat] }, t: { values: ['2026-12-03T15:30:00Z', '2026-12-03T15:40:00Z', '2026-12-03T15:50:00Z'] } } },
  ranges: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { type: 'NdArray', values: v }])) })
const ALLES = { type: 'CoverageCollection', coverages: [
  cov('0-20000-0-06260', 5.18, 52.1, { ta: [6.1, 6.24, null], ff: [3, 4.1, 4.4], dd: [200, 210, 225], rg: [0, 0, 0.6], rh: [90, 91, 93], ww: [null, 61, 61] }),
  cov('?', 4.79, 52.32, { ta: [7, 7.4, 7.6], ff: [6, 6, 6.6], dd: [240, 240, 250], rg: [0, 0, 0], rh: [80, 80, 81] }, false),   // geen id: op de plek
  cov('0-20000-0-06380', 5.76, 50.91, { ta: [null, null, null], ff: [null, null, null], rg: [null, null, null] }),               // zonder metingen
] }
const st = K.leesMetingen(ALLES, locs)
assert.equal(st.length, 2, 'een station zonder metingen valt weg')
assert.deepEqual(st[0], { id: '0-20000-0-06260', naam: 'De Bilt', lat: 52.1, lon: 5.18, tijd: '2026-12-03T15:50:00Z', t: 6.2, wind: 4.4, richting: 225, regen: 0.6, vocht: 93, ww: 61, wolken: null })
assert.equal(st[1].id, '0-20000-0-06240', 'zonder id gekoppeld op de plek'); assert.equal(st[1].naam, 'Amsterdam/Schiphol Ap')
assert.deepEqual(K.leesMetingen(null), []); assert.deepEqual(K.leesMetingen({ type: 'CoverageCollection' }), [])
assert.equal(K.leesMetingen(cov('x', 5, 52, { ta: [1] }), new Map()).length, 1, 'één losse Coverage (per station gevraagd)')
assert.match(K.tijdvak(Date.UTC(2026, 11, 3, 16, 0)), /^2026-12-03T15:20:00Z\/2026-12-03T16:00:00Z$/)

// ── D (knmi.js): de verwachting ──
// een klein rooster: 3 x 3 punten om de 0,5 graad vanaf 51.5 / 4.5 (De Bilt 52.1 / 5.18 -> rij 1, kolom 1)
const SOORTEN = ['Zonnig', 'Half bewolkt', 'Bewolkt', 'Mist', 'Motregen', 'Buien', 'Regen', 'Sneeuw', 'Hard waaien', 'Storm']
const dag = (min, max, regen, soort) => [min, max, regen, 0, 5, 9, 60, 0, soort]
const VW = { run: '2026-12-11T22:00Z', lat0: 51.5, lon0: 4.5, stap: 0.5, nlat: 3, nlon: 3, soorten: SOORTEN, dagen: ['2026-12-12', '2026-12-13', '2026-12-14'],
  velden: ['min', 'max', 'regen', 'sneeuw', 'wind', 'stoot', 'wolken', 'mist', 'soort'],
  p: Array.from({ length: 9 }, (_, i) => i === 4 ? [dag(-1, 4, 0, 0), dag(2, 7, 4.8, 6), dag(0, 3, 0.2, 2)] : [dag(i, i + 5, 0, 1), dag(i, i + 5, 0, 1), dag(i, i + 5, 0, 1)]) }
const vw = K.leesVerwachting(VW)
assert.ok(vw && vw.dagen.length === 3)
for (const kapot of [null, {}, { ...VW, p: VW.p.slice(1) }, { ...VW, stap: 0 }, { ...VW, dagen: ['morgen'] }, { ...VW, soorten: 'x' }])
  assert.equal(K.leesVerwachting(kapot), null, 'een kapot lijstje: geen verwachting')
const metV = K.voegVerwachtingToe(st, vw)
assert.deepEqual(metV[0].dagen[1], { datum: '2026-12-13', min: 2, max: 7, regen: 4.8, sneeuw: 0, wind: 5, stoot: 9, wolken: 60, mist: 0, soort: 'Regen' }, 'De Bilt: het middelste punt')
assert.equal(metV[0].dagen.length, 3)
assert.equal(metV[1].dagen[0].soort, 'Half bewolkt', 'Schiphol (52.32 / 4.79): het punt rij 2, kolom 1')
assert.equal(K.voegVerwachtingToe([{ id: 'ver', lat: 60, lon: 5 }], vw)[0].dagen, undefined, 'buiten het rooster: geen verwachting')
assert.equal(st[0].dagen, undefined, 'het oude lijstje blijft zoals het was')
assert.deepEqual(K.voegVerwachtingToe(st, null), st, 'zonder verwachting: de stations zoals ze zijn')
// de temperatuur per uur (12 dec 2026): t in graden, r in tienden van mm
const URT = Array.from({ length: 9 }, (_, i) => Array.from({ length: 36 }, (_, h) => i === 4 ? 2 + Math.round(5 * Math.sin(h / 24 * 6.28)) : 0))
const URR = Array.from({ length: 9 }, (_, i) => Array.from({ length: 36 }, (_, h) => i === 4 && h === 10 ? 15 : 0))
const vwu = K.leesVerwachting({ ...VW, uren: { start: '2026-12-11T23:00Z', stap: 60, t: URT, r: URR } })
const metU = K.voegVerwachtingToe(st, vwu)
assert.equal(metU[0].uren.start, '2026-12-11T23:00:00.000Z'); assert.equal(metU[0].uren.t.length, 36); assert.equal(metU[0].uren.r[10], 1.5, 'regen in mm')
assert.equal(K.leesVerwachting({ ...VW, uren: { start: 'x', t: URT, r: URR } }).uren, null, 'kapotte uren: zonder uren')
assert.equal(K.voegVerwachtingToe([{ id: 'u', lat: 52.1, lon: 5.18 }], { ...vw, dagen: [], uren: vwu.uren })[0].uren.t.length, 36, 'ook zonder dagen')
assert.match(K.VERWACHTING_URL, /^https:\/\/raw\.githubusercontent\.com\/marcelpetrusma84-coder\/Fibro\/weer-data\/verwachting\.json$/)
console.log('PASS D: verwachting lezen en per station')

// ── E (knmi.js): waarschuwingen, zonkracht, radar ──
const UTRECHT_VAK = { type: 'Polygon', coordinates: [[[4.8, 51.9], [5.5, 51.9], [5.5, 52.3], [4.8, 52.3], [4.8, 51.9]]] }
const NOORD = { type: 'MultiPolygon', coordinates: [[[[6.0, 53.0], [7.2, 53.0], [7.2, 53.6], [6.0, 53.6], [6.0, 53.0]]]] }
const deel = (x) => ({ part_uuid: 'p-' + Math.random(), status: 'active', color: 'orange', severity: 'Severe', area: UTRECHT_VAK,
  'area description': { nl: 'Utrecht', en: 'Utrecht' }, onset: '2026-12-12T06:00:00+00:00', expires: '2026-12-12T18:00:00+00:00',
  guidance: { nl: { impact: null, instruction: 'Pas je snelheid aan|Houd afstand' }, en: { impact: null, instruction: 'Adjust your speed|Keep distance' } }, ...x })
const set = (x, delen) => ({ phenomenon: 'Road ice', warning_type: 'warning', status: 'active', operational_status: 'Actual',
  texts: { headline: { nl: 'Code oranje: gladheid', en: 'Code orange: road ice' }, description: { nl: 'Plaatselijk ijzel.', en: 'Freezing rain in places.' } }, parts: delen, ...x })
const WJ = { metadata: { schema_version: '0.7' }, warnings: [
  set({}, [deel({}), deel({ color: 'yellow', area: NOORD, 'area description': { nl: 'Groningen', en: 'Groningen' } }), deel({ status: 'cancelled' }), deel({ expires: '2026-12-11T10:00:00+00:00' })]),
  set({ operational_status: 'Test' }, [deel({ color: 'red' })]),
  set({ warning_type: 'potentially-dangerous-weather', phenomenon: 'Snow', texts: { headline: { nl: 'Mogelijk sneeuw', en: 'Possibly snow' } } }, [deel({ color: 'yellow', onset: '2026-12-14T00:00:00Z', expires: '2026-12-15T00:00:00Z' })]),
] }
const ws = K.leesWaarschuwingen(WJ, Date.parse('2026-12-12T09:00:00Z'))
assert.equal(ws.length, 3, 'test, ingetrokken en verlopen tellen niet (' + ws.map(w => w.kleur) + ')')
assert.deepEqual(ws.map(w => [w.soort, w.kleur]), [['waarschuwing', 'oranje'], ['waarschuwing', 'geel'], ['mogelijk', 'geel']], 'eerst echte waarschuwingen, de ergste eerst')
assert.equal(ws[0].kop.nl, 'Code oranje: gladheid'); assert.equal(ws[0].advies.nl, 'Pas je snelheid aan · Houd afstand'); assert.equal(ws[0].tot, '2026-12-12T18:00:00.000Z')
assert.ok(K.binnenGebied(52.1, 5.18, UTRECHT_VAK) && !K.binnenGebied(53.2, 6.57, UTRECHT_VAK) && K.binnenGebied(53.2, 6.57, NOORD))
const metW = K.waarschuwingenVoor([{ id: 'bilt', lat: 52.1, lon: 5.18 }, { id: 'eelde', lat: 53.12, lon: 6.58 }, { id: 'vlissingen', lat: 51.44, lon: 3.6 }], ws)
assert.equal(metW[0].waarschuwingen.length, 2, 'De Bilt: oranje en mogelijk sneeuw'); assert.equal(metW[0].waarschuwingen[0].area, undefined, 'het gebied zelf gaat niet mee')
assert.equal(metW[1].waarschuwingen[0].kleur, 'geel', 'Eelde: geel'); assert.equal(metW[2].waarschuwingen, undefined, 'Vlissingen: niets')
assert.deepEqual(K.leesWaarschuwingen({ metadata: {}, num_warnings: 0, warnings: [] }), [], 'een hartslag zonder waarschuwingen')
assert.deepEqual(K.leesWaarschuwingen(null), [])
const UVX = `<report><metadata><report_valid_periods><report_valid_period><valid_id>dag00</valid_id><valid_start>2026-12-12T00:00:00</valid_start></report_valid_period>
<report_valid_period><valid_id>dag01</valid_id><valid_start>2026-12-13T00:00:00</valid_start></report_valid_period></report_valid_periods></metadata><data><location>
<block><field_id>zonkracht_zonnig</field_id><valid_id>dag00</valid_id><field_content>0.4</field_content></block>
<block><field_id>zonkracht_zonnig</field_id><valid_id>dag01</valid_id><field_content>5.6</field_content></block>
<block><field_id>zonkracht_bewolkt</field_id><valid_id>dag00</valid_id><field_content>0.2</field_content></block>
<block><field_id>zonkracht_bewolkt</field_id><valid_id>dag01</valid_id><field_content>3</field_content></block></location></data></report>`
assert.deepEqual(K.leesZonkracht(UVX), [{ datum: '2026-12-12', zonnig: 0.4, bewolkt: 0.2 }, { datum: '2026-12-13', zonnig: 5.6, bewolkt: 3 }])
assert.deepEqual(K.leesZonkracht('<kapot>'), [])
assert.deepEqual(K.radarPunt(52.1, 5.18), { rij: 427, kolom: 369 }, 'De Bilt in het radarrooster')
assert.equal(K.radarPunt(40, 5), null, 'buiten het rooster')
assert.equal(K.radarTijd('12-DEC-2026;01:35:00.000'), '2026-12-12T01:35:00Z'); assert.equal(K.radarTijd('kapot'), null)
let h5wasm = null
try { h5wasm = (await import('h5wasm')).default } catch (e) { console.log('OVERGESLAGEN (E radar): h5wasm staat hier niet (npm install --no-save h5wasm@0.11.1)') }
if (h5wasm) {
  const bytes = new Uint8Array(readFileSync(new URL('../fixtures/radar-voorbeeld.h5', import.meta.url)))
  const r = await K.leesRadar(h5wasm, bytes, [{ id: 'bilt', lat: 52.1, lon: 5.18 }, { id: 'zee', lat: 55.96, lon: 0.5 }, { id: 'ver', lat: 40, lon: 5 }])
  assert.equal(r.start, '2026-12-12T01:35:00Z'); assert.equal(r.stap, 5)
  assert.deepEqual(r.per.bilt, [0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, ...Array(13).fill(0)], 'De Bilt: 3 mm/u van +20 tot +55 minuten')
  assert.ok(r.per.zee.every(v => v === null), 'buiten het beeld: geen waarde'); assert.equal(r.per.ver, undefined)
  const metR = K.radarVoor([{ id: 'bilt' }, { id: 'zee' }], r)
  assert.equal(metR[0].radar.mm.length, 25); assert.equal(metR[1].radar, undefined, 'alleen leeg: geen radar')
  console.log('PASS E radar: HDF5 lezen, rooster, mm/u')
}
console.log('PASS E: waarschuwingen en zonkracht lezen')

// ── B ──
const tmpBasis = mkdtempSync(path.join(tmpdir(), 'weer-ophalen-'))      // net als supabase/functions: weer-ophalen/ en _shared/
const tmp = path.join(tmpBasis, 'weer-ophalen'); mkdirSync(tmp); mkdirSync(path.join(tmpBasis, '_shared'))
copyFileSync(new URL('knmi.js', MAP), path.join(tmp, 'knmi.js'))
copyFileSync(new URL('../_shared/netwerk.js', MAP), path.join(tmpBasis, '_shared', 'netwerk.js'))
copyFileSync(new URL('../_shared/blokkade.js', MAP), path.join(tmpBasis, '_shared', 'blokkade.js'))   // 31 dec 2026
const bron = readFileSync(new URL('index.ts', MAP), 'utf8')
const regel = 'import { createClient } from "npm:@supabase/supabase-js@2";'
assert.ok(bron.includes(regel))
writeFileSync(path.join(tmp, 'index.ts'), bron.replace(regel, 'const createClient = () => globalThis.__supa;'))
const env = { KNMI_SLEUTEL: '', KNMI_OPENDATA_SLEUTEL: '' }
let handler = null
const DNS = { prive: false }
globalThis.Deno = { serve: h => { handler = h }, env: { get: k => env[k] ?? 'x' }, resolveDns: async (h, soort) => soort === 'A' ? [DNS.prive ? '10.0.0.5' : '185.199.108.133'] : [] }
globalThis.__supa = {
  auth: { getUser: async p => ({ data: { user: /^GOED/.test(p) ? { id: p } : p === 'GEBLOKKEERD' ? { id: 'blok' } : null } }) },
  from: () => ({ select: () => ({ eq: (k, id) => ({ maybeSingle: async () => ({ data: { geblokkeerd: id === 'blok' } }) }) }) }),
}
const KNMI = { modus: 'gebied', plat: false, kentWw: true, verwachting: VW }
const gehaald = [], verwachtingGehaald = []
const openData = []
globalThis.fetch = async (u, o) => {
  if (String(u).startsWith('https://api.dataplatform.knmi.nl/open-data/')) {   // E: waarschuwingen, zonkracht, radar
    openData.push({ u: String(u), sleutel: o?.headers?.Authorization })
    const m = String(u).match(/datasets\/([^/]+)\/versions\/[^/]+\/files(\/([^/?]+)\/url)?/)
    const bestanden = { 'KNMI-public-weather-warnings': ['public_warnings_2026-12-12T08.xml', 'public_warnings_2026-12-12T08.json'], uv_index: ['zonkracht.txt', 'zonkracht.xml'], radar_forecast: ['RAD.h5'] }[m[1]]
    if (!m[2]) return Response.json({ files: bestanden.map(filename => ({ filename })) })
    return Response.json({ temporaryDownloadUrl: 'https://knmi-bestanden.example.com/' + m[3] })
  }
  if (String(u).startsWith('https://knmi-bestanden.example.com/')) {
    assert.equal(o.redirect, 'manual', 'E: downloaden zonder doorverwijzen')
    const naam = String(u).split('/').pop()
    if (naam.endsWith('.json')) return Response.json({ ...WJ, warnings: WJ.warnings.map(s => ({ ...s, parts: s.parts.map(p => ({ ...p, expires: '2099-01-01T00:00:00Z' })) })) })
    if (naam === 'zonkracht.xml') return new Response(UVX)
    return new Response('geen echt h5-bestand')
  }
  if (String(u).startsWith('https://raw.githubusercontent.com/')) {     // de verwachting (openbaar, zonder sleutel)
    verwachtingGehaald.push({ u, o })
    return KNMI.verwachting ? Response.json(KNMI.verwachting) : new Response('', { status: 404 })
  }
  gehaald.push({ u, sleutel: o.headers.Authorization })
  if (KNMI.plat) return new Response('', { status: 500 })
  const url = new URL(u)
  assert.equal(url.host, 'api.dataplatform.knmi.nl')
  const pn = url.searchParams.get('parameter-name')
  if (pn && !KNMI.kentWw && /ww|(^|,)n(,|$)/.test(pn)) return new Response('{"detail":"unknown parameter"}', { status: 400 })
  if (url.pathname.endsWith('/locations')) return Response.json(LOC)
  if (url.pathname.endsWith('/area')) return KNMI.modus === 'gebied' ? Response.json({ type: 'CoverageCollection', coverages: [...ALLES.coverages, ...[1, 2, 3].map(i => cov('E' + i, 6 + i / 10, 53, { ta: [i] }))] }) : new Response('', { status: 400 })
  const m = url.pathname.match(/\/locations\/([^/]+)$/)
  if (m) { const id = decodeURIComponent(m[1]); const c = ALLES.coverages.find(c => c['eumetnet:locationId'] === id) || ALLES.coverages[1]; return Response.json({ ...c, 'eumetnet:locationId': id }) }
  return new Response('', { status: 404 })
}
try { await import(path.join(tmp, 'index.ts')) } catch (e) {
  if (/Unknown file extension|ERR_UNKNOWN_FILE_EXTENSION|strip/i.test(String(e))) { console.log('OVERGESLAGEN (B): deze Node leest geen TypeScript'); handler = null } else throw e
}
if (handler) {
  const vraag = async (pas = 'GOED1', methode = 'POST', body = '{}') => {
    const r = await handler(new Request('https://f.supabase.co/functions/v1/weer-ophalen', { method: methode, headers: { Authorization: 'Bearer ' + pas }, body: methode === 'POST' ? body : undefined }))
    return [r.status, await r.json()]
  }
  let [s, d] = await vraag('KWAAD'); assert.equal(s, 401, 'alleen ingelogd')
  ;[s] = await vraag('GEBLOKKEERD'); assert.equal(s, 403)
  ;[s] = await vraag('GOED1', 'GET'); assert.equal(s, 405)
  ;[s, d] = await vraag(); assert.equal(s, 503); assert.equal(d.reden, 'geen sleutel', 'zonder sleutel: geen sleutel')
  assert.equal(gehaald.length, 0)
  env.KNMI_SLEUTEL = 'GEHEIM'
  ;[s, d] = await vraag('GOED1', 'POST', JSON.stringify({ lat: 52, lon: 5 }))
  assert.equal(s, 200); assert.ok(d.ok && d.stations.length === 5 && d.bron === 'KNMI', 'alle stations in één keer (gebied)')
  assert.ok(gehaald.every(g => g.sleutel === 'GEHEIM'), 'de sleutel gaat mee naar het KNMI')
  assert.ok(gehaald.every(g => { const q = new URL(g.u).searchParams
    return [...q.keys()].every(k => ['coords', 'datetime', 'parameter-name'].includes(k)) && (!q.has('coords') || q.get('coords') === K.NL_GEBIED) }),
  'geen locatie van de gebruiker naar het KNMI (alleen heel Nederland, de tijd en de codes)')
  assert.ok(!JSON.stringify(d).includes('GEHEIM'), 'de sleutel gaat nooit terug')
  assert.equal(d.stations.find(x => x.naam === 'De Bilt').dagen[1].soort, 'Regen', 'D: elk station krijgt zijn verwachting mee')
  assert.equal(verwachtingGehaald.length, 1); assert.equal(verwachtingGehaald[0].u, K.VERWACHTING_URL)
  assert.equal(openData.length, 0, 'E: zonder KNMI_OPENDATA_SLEUTEL geen waarschuwingen, zonkracht en radar (en geen fout)')
  assert.equal(d.zonkracht, null)
  assert.ok(!verwachtingGehaald[0].o?.headers, 'D: zonder sleutel naar GitHub')
  const n = gehaald.length
  for (let i = 0; i < 5; i++) { [s, d] = await vraag('GOED' + i); assert.equal(s, 200) }
  assert.equal(gehaald.length, n, '10 minuten bewaard: het KNMI wordt niet opnieuw gevraagd')
  assert.equal(verwachtingGehaald.length, 1, 'D: de verwachting 30 minuten bewaard')
  assert.ok(d.stations.find(x => x.naam === 'De Bilt').dagen, 'D: ook uit het geheugen met verwachting')
  // E: met de sleutel voor de Open Data API (een verse server, anders staat alles nog 10 minuten bewaard)
  for (let i = 0; i < 25; i++) [s] = await vraag('GOED9')
  assert.equal(s, 429, 'hoogstens 20 per minuut per gebruiker')
  console.log('PASS B: inloggen, sleutel, geen locatie, 10 minuten bewaren, 20 per minuut')
}

// Een verse server (nieuwe import), voor per station, zonder ww/n en het oude lijstje
if (handler) {
  const nu0 = Date.now(); let klok = nu0; const echtNu = Date.now; Date.now = () => klok
  handler = null
  writeFileSync(path.join(tmp, 'index2.ts'), readFileSync(path.join(tmp, 'index.ts'), 'utf8'))
  await import(path.join(tmp, 'index2.ts'))
  const vraag = async (pas = 'GOEDX') => { const r = await handler(new Request('https://f/weer-ophalen', { method: 'POST', headers: { Authorization: 'Bearer ' + pas }, body: '{}' })); return [r.status, await r.json()] }
  KNMI.modus = 'per station'; KNMI.kentWw = false; gehaald.length = 0; DNS.prive = true; verwachtingGehaald.length = 0
  let [s, d] = await vraag()
  assert.ok(d.stations.every(x => !x.dagen), 'D: wijst de naam naar een eigen netwerk: geen verwachting')
  assert.equal(verwachtingGehaald.length, 0, 'D: en ook niets opgehaald'); DNS.prive = false; KNMI.verwachting = null
  assert.equal(s, 200); assert.equal(d.stations.length, 3 - 1, 'per station gevraagd (zonder metingen valt weg)')
  assert.ok(gehaald.some(g => /\/locations\/0-20000-0-06260\?/.test(g.u)), 'per station')
  assert.ok(gehaald.some(g => /parameter-name=ta,ff,dd,rg,rh(&|$)/.test(g.u)), 'zonder ww en n als het KNMI die niet kent')
  klok += 11 * 60000; KNMI.plat = true
  ;[s, d] = await vraag('GOEDY')
  assert.equal(s, 200); assert.equal(d.oud, true, 'KNMI plat: het laatste goede lijstje, met oud')
  klok += 3 * 60 * 60000
  ;[s, d] = await vraag('GOEDZ'); assert.equal(s, 502, 'te oud: niet bereikbaar')
  // E: met KNMI_OPENDATA_SLEUTEL: waarschuwingen per station en de zonkracht; de radar is kapot, dan zonder radar
  KNMI.plat = false; KNMI.modus = 'gebied'; env.KNMI_OPENDATA_SLEUTEL = 'OPEN'; openData.length = 0
  ;[s, d] = await vraag('GOEDE')
  assert.equal(s, 200)
  assert.ok(openData.length >= 6 && openData.every(g => g.sleutel === 'OPEN'), 'E: de sleutel van de Open Data API gaat mee (' + openData.length + ')')
  assert.ok(openData.some(g => /public_warnings_2026-12-12T08\.json\/url$/.test(g.u)), 'E: het JSON-bestand van de waarschuwingen, niet het XML-bestand')
  const bilt = d.stations.find(x => x.naam === 'De Bilt')
  assert.equal(bilt.waarschuwingen?.[0]?.kleur, 'oranje', 'E: De Bilt krijgt code oranje'); assert.equal(bilt.waarschuwingen[0].area, undefined)
  assert.equal(d.zonkracht?.[1]?.zonnig, 5.6, 'E: de zonkracht per dag')
  assert.ok(d.stations.every(x => !x.radar), 'E: een kapot radarbestand: gewoon zonder radar')
  assert.ok(!JSON.stringify(d).includes('OPEN"'), 'E: de sleutel gaat nooit terug')
  Date.now = echtNu
  console.log('PASS B2: per station, zonder ww/n, oud lijstje bij storing')
}

// ── C ──
globalThis.window = globalThis.window || {}
const W = await import(new URL('../../weerwidget.js', import.meta.url))
assert.equal(W.dichtstbij(st, 52.09, 5.12).naam, 'De Bilt', 'Utrecht → De Bilt')
assert.equal(W.dichtstbij(st, 52.37, 4.9).naam, 'Amsterdam/Schiphol Ap', 'Amsterdam → Schiphol')
assert.equal(W.dichtstbij([{ id: 'zee', lat: 52.37, lon: 4.9, t: null }, ...st], 52.37, 4.9).naam, 'Amsterdam/Schiphol Ap', 'alleen stations met temperatuur')
assert.equal(W.dichtstbij([], 52, 5), null)
assert.ok(Math.abs(W.afstandKm({ lat: 52.1, lon: 5.18 }, { lat: 52.32, lon: 4.79 }) - 36) < 3)
assert.deepEqual([0, 0.2, 1, 4.4, 6.6, 9, 25, 40].map(W.beaufort), [0, 0, 1, 3, 4, 5, 10, 12])
assert.equal(W.beaufort(null), null)
assert.deepEqual([0, 45, 225, 350].map(g => W.windRichting(g)), ['N', 'NO', 'ZW', 'N'])
assert.equal(W.windRichting(90, true), 'E')
assert.equal(W.voeltAls(20, 10), 20, 'warm: geen gevoelstemperatuur')
assert.equal(W.voeltAls(0, 8), -6, 'koud en wind')
assert.equal(W.weerBeeld({ ww: 95 }).tekst, 'Onweer')
assert.equal(W.weerBeeld({ ww: 61, regen: 0.6, t: 6 }).tekst, 'Regen')
assert.equal(W.weerBeeld({ ww: 71, t: -1 }).tekst, 'Sneeuw')
assert.equal(W.weerBeeld({ regen: 1, t: -1 }).tekst, 'Sneeuw')
assert.equal(W.weerBeeld({ regen: 0, wind: 22 }).tekst, 'Storm')
const middag = new Date(2026, 6, 1, 13), nacht = new Date(2026, 6, 1, 23)
assert.equal(W.weerBeeld({ regen: 0, wind: 2, wolken: 0 }, middag).emoji, '☀️')
assert.equal(W.weerBeeld({ regen: 0, wind: 2, wolken: 0 }, nacht).tekst, 'Helder')
assert.equal(W.weerBeeld({ regen: 0, wind: 2, wolken: 8 }, middag).tekst, 'Bewolkt')
// v2: praktische tips, de belangrijkste eerst
const om = (u) => new Date(2026, 11, 3, u)
assert.equal(W.tip({ ww: 61, regen: 1, t: 8, wind: 3 }, om(13)), 'Paraplu mee!')
assert.equal(W.tip({ ww: 61, regen: 1, t: 8, wind: 12 }, om(13)), 'Regenjas mee, een paraplu waait om.')
assert.deepEqual(W.tips({ regen: 1, t: -1, wind: 2 }, om(13)).slice(0, 2), ['Pas op, glad! Loop en fiets rustig.', 'Het vriest: krab je autoruiten en pas op voor gladde plekken.'])
assert.equal(W.tip({ regen: 0, t: 2, wind: 1, vocht: 80 }, om(21)), 'Het kan gaan vriezen: pas op voor gladheid en dek gevoelige planten af.', 'net boven nul in de avond')
assert.equal(W.tip({ regen: 0, t: 2, wind: 1, vocht: 80 }, om(13)), 'Winterjas, muts en handschoenen aan.', 'overdag en droog: niet vriezen')
assert.equal(W.tip({ ww: 95 }), 'Onweer: blijf uit het open veld en uit het water.')
assert.equal(W.tip({ regen: 0, wind: 22, t: 10 }), 'Storm: blijf liever binnen en pas op voor vallende takken.')
assert.equal(W.tip({ ww: 40, regen: 0, t: 6, wind: 1 }), 'Mist: doe je fietslicht aan en rij rustig.')
const kleren = t => W.tips({ regen: 0, t, wind: 1, wolken: 4 }, om(13)).find(x => /jas|trui|T-shirt|Korte|Winterjas/.test(x))
assert.deepEqual([2, 8, 14, 19, 24].map(kleren), ['Winterjas, muts en handschoenen aan.', 'Trek een dikke jas aan.', 'Een trui of een dun jasje is genoeg.', 'T-shirt aan, neem een vest mee.', 'Korte broek en zomerkleren!'])
assert.equal(W.tips({ regen: 0, t: 5, wind: 1 }, om(13)).find(x => /jas/.test(x)), 'Trek een dikke jas aan.'); assert.equal(W.tips({ regen: 0, t: 5, wind: 8 }, om(13)).find(x => /jas/.test(x)), 'Winterjas, muts en handschoenen aan.', 'met wind telt de gevoelstemperatuur')
assert.equal(W.tips({ regen: 1, ww: 61, t: 24, wind: 2 }, om(13))[1], 'Zomerkleren, maar neem iets tegen de regen mee.')
const zomer = W.tips({ regen: 0, t: 30, wind: 3, wolken: 0, vocht: 50 }, om(14))
assert.ok(zomer.includes('Het is heet: drink genoeg water en zoek de schaduw.') && zomer.includes('Zonnebrand op!') && zomer.includes('Goed weer om de was buiten te hangen.'))
assert.ok(W.tips({ regen: 0, t: 20, wind: 2, wolken: 2 }, om(14)).includes('Mooi weer voor een wandeling (met je geomon)!'))
assert.deepEqual(W.tips(null), [])
// alle zinnen hebben een Engelse vertaling
const EN = globalThis.window.FIBRO_EN
for (const z of ['Onweer', 'Regen', 'Sneeuw', 'Storm', 'Bewolkt', 'Helder', 'Droog', 'Half bewolkt', 'Zonnig', 'Mist', 'Motregen', 'Buien', 'Hagel', 'IJzel', 'Hard waaien'])
  assert.ok(EN[z], 'Engels voor ' + z)
// elke tip die tips() kan geven heeft Engels (uit de broncode gelezen)
const bronW = readFileSync(new URL('../../weerwidget.js', import.meta.url), 'utf8')
const alleTips = [...bronW.slice(bronW.indexOf('export function tips'), bronW.indexOf('export const tip =')).matchAll(/'([A-Z][^'\n]{8,})'/g)].map(m => m[1])
assert.ok(alleTips.length >= 19, 'tips gevonden: ' + alleTips.length)
for (const z of alleTips)
  assert.ok(EN[z], 'Engels voor ' + z)
// de widget-ophaler
const ophaal = W.maakWeerOphaler(async () => 'PAS', { fetch: async (u, o) => {
  assert.equal(u, W.FUNCTIE_URL); assert.equal(o.headers.Authorization, 'Bearer PAS'); assert.equal(o.body, '{}', 'geen locatie naar de server')
  return Response.json({ ok: true, tijd: 5, stations: [...st, { id: 1 }, null] })
} })
const r = await ophaal(); assert.equal(r.stations.length, 2, 'rare stations vallen weg'); assert.equal(r.tijd, 5)
assert.equal((await W.maakWeerOphaler(async () => 'PAS', { fetch: async () => Response.json({ ok: false, reden: 'geen sleutel' }, { status: 503 }) })()).fout, 'geen sleutel')
assert.equal((await W.maakWeerOphaler(async () => null)()).fout, 'niet ingelogd')
// ── D (de widget) ──
assert.equal(W.dagNaam('2026-12-12', '2026-12-12'), 'Vandaag'); assert.equal(W.dagNaam('2026-12-13', '2026-12-12'), 'Morgen')
assert.equal(W.dagNaam('2026-12-14', '2026-12-12'), 'Overmorgen'); assert.equal(W.dagNaam('2026-12-15', '2026-12-12'), 'Di 15')
assert.equal(W.dagNaam('2027-01-01', '2026-12-31'), 'Morgen', 'over de jaarwisseling'); assert.equal(W.dagNaam('2026-12-15', '2026-12-12', true), 'Tue 15')
assert.deepEqual(W.dagBeeld({ soort: 'Regen' }), { emoji: '🌧️', tekst: 'Regen' }); assert.equal(W.dagBeeld({ soort: 'Storm' }).emoji, '🌪️')
assert.equal(W.dagBeeld({ soort: '<b>' }).tekst, 'Droog', 'een onbekend woord: Droog')
const dagenSt = { dagen: metV[0].dagen }
assert.deepEqual(W.komendeDagen(dagenSt, new Date(2026, 11, 13, 9).getTime()).map(d => d.datum), ['2026-12-13', '2026-12-14'], 'gisteren valt weg')
assert.deepEqual(W.komendeDagen({ dagen: [{ datum: '2026-12-12', min: null, max: 3 }, { datum: 'x', min: 1, max: 2 }] }, new Date(2026, 11, 12).getTime()), [], 'rare dagen vallen weg')
assert.deepEqual(W.komendeDagen(null), [])
for (const z of ['Komende dagen', 'Vandaag', 'Morgen', 'Overmorgen', 'Verwachting: KNMI', '{mm} mm sneeuw']) assert.ok(EN[z], 'Engels voor ' + z)
// v4: tips per dag
const vd = (x) => ({ datum: '2026-12-13', min: 5, max: 9, regen: 0, sneeuw: 0, wind: 3, stoot: 6, wolken: 50, mist: 0, soort: 'Half bewolkt', ...x })
assert.deepEqual(W.dagTips(vd({ regen: 4.8, soort: 'Regen' })).slice(0, 2), ['Paraplu mee!', 'Trek een dikke jas aan.'])
assert.equal(W.dagTips(vd({ regen: 4.8, stoot: 18, soort: 'Regen' }))[0], 'Harde wind verwacht: zet losse spullen in de tuin vast.')
assert.ok(W.dagTips(vd({ regen: 4.8, stoot: 18, soort: 'Regen' })).includes('Regenjas mee, een paraplu waait om.'))
assert.equal(W.dagTips(vd({ stoot: 26, soort: 'Storm' }))[0], 'Storm verwacht: blijf liever binnen en pas op voor vallende takken.')
assert.equal(W.dagTips(vd({ sneeuw: 2, min: -1, max: 1, soort: 'Sneeuw' }))[0], 'Kans op gladheid: loop en fiets rustig.')
assert.equal(W.dagTips(vd({ min: -3 }))[0], 'Nachtvorst: krab je autoruiten en pas op voor gladde plekken.')
assert.equal(W.dagTips(vd({ mist: 5 }))[0], 'Kans op mist: doe je fietslicht aan en rij rustig.')
assert.deepEqual(W.dagTips(vd({ min: 14, max: 24, soort: 'Zonnig' })), ['Korte broek en zomerkleren!', 'Zonnebrand op!', 'Mooi weer voor een wandeling (met je geomon)!'])
assert.deepEqual(W.dagTips(null), [])
const tipBron = bronW.slice(bronW.indexOf('export function dagTips'), bronW.indexOf('// de kleur van een vak'))
const dagTipZinnen = [...tipBron.matchAll(/'([A-Z][^'\n]{8,})'/g)].map(m => m[1])
assert.ok(dagTipZinnen.length >= 15, 'dagtips gevonden: ' + dagTipZinnen.length)
for (const z of [...dagTipZinnen, 'Weerverwachting', 'Sluiten', 'Tik op een dag voor meer.', 'Hoogste', 'Laagste', 'Neerslag', 'Windstoten', 'Bewolking', '{n} uur', 'Geen', '{n} km/u'])
  assert.ok(EN[z], 'Engels voor ' + z)
// ── E (de widget) ──
const RADAR = { start: '2026-12-12T01:35:00Z', stap: 5, mm: [0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, ...Array(13).fill(0)] }
const om5 = m => Date.parse('2026-12-12T01:35:00Z') + m * 60000
let rk = W.regenKomend(RADAR, om5(0))
assert.equal(rk.tekst, 'Over {n} minuten begint het te regenen'); assert.equal(rk.minuten, 20); assert.equal(rk.nat, false); assert.equal(rk.max, 3); assert.equal(rk.waarden.length, 25)
rk = W.regenKomend(RADAR, om5(30)); assert.equal(rk.tekst, 'Het regent nu, over {n} minuten droog'); assert.equal(rk.minuten, 30)
assert.equal(W.regenKomend(RADAR, om5(17)).tekst, 'Het begint zo te regenen')
assert.equal(W.regenKomend({ ...RADAR, mm: Array(25).fill(0) }, om5(0)).tekst, 'Droog de komende 2 uur')
assert.equal(W.regenKomend({ ...RADAR, mm: Array(25).fill(2) }, om5(0)).tekst, 'Het blijft de komende 2 uur regenen')
assert.equal(W.regenKomend(RADAR, om5(100)), null, 'een oude radar: niets'); assert.equal(W.regenKomend(null), null)
const ZK = [{ datum: '2026-12-13', zonnig: 5.6, bewolkt: 3 }]
assert.equal(W.zonkrachtVan({ datum: '2026-12-13', wolken: 20 }, ZK), 5.6, 'zonnig'); assert.equal(W.zonkrachtVan({ datum: '2026-12-13', wolken: 90 }, ZK), 3, 'bewolkt')
assert.equal(W.zonkrachtVan({ datum: '2026-12-14', wolken: 20 }, ZK), null)
assert.deepEqual([0.4, 3, 5.6, 7, 10].map(W.uvWoord), ['laag', 'matig', 'hoog', 'zeer hoog', 'extreem'])
assert.equal(W.dagTips(vd({ min: 14, max: 24, soort: 'Zonnig' }), { uv: 6 })[0], 'Hoge zonkracht: smeer je in en zoek rond het middaguur de schaduw.')
assert.ok(W.dagTips(vd({ min: 14, max: 24, soort: 'Zonnig' }), { uv: 3.5 }).includes('Zonkracht matig: smeer je in als je lang buiten bent.'))
assert.ok(!W.dagTips(vd({ min: 14, max: 24, soort: 'Zonnig' }), { uv: 1 }).some(x => /onnebrand|onkracht/.test(x)), 'lage zonkracht: geen smeertip')
const stW = { waarschuwingen: [{ kleur: 'oranje', soort: 'waarschuwing', van: '2026-12-12T06:00:00Z', tot: '2026-12-12T18:00:00Z' }, { kleur: 'geel', soort: 'mogelijk', van: '2026-12-14T00:00:00Z', tot: '2026-12-15T00:00:00Z' }, { kleur: 'paars', tot: '2099-01-01T00:00:00Z' }] }
assert.equal(W.actueleWaarschuwingen(stW, Date.parse('2026-12-12T09:00:00Z')).length, 2, 'een rare kleur telt niet')
assert.equal(W.actueleWaarschuwingen(stW, Date.parse('2026-12-12T19:00:00Z')).length, 1, 'verlopen telt niet')
assert.deepEqual(W.waarschuwingenOp(stW, '2026-12-14').map(w => w.kleur), ['geel'])
assert.ok(W.heeftVerwachting({ radar: RADAR }, om5(0)) && !W.heeftVerwachting({}, om5(0)))
const UREN = { start: '2026-12-12T00:00:00Z', stap: 60, t: Array.from({ length: 36 }, (_, h) => h), r: Array(36).fill(0) }
const uk = W.urenKomend({ uren: UREN }, Date.parse('2026-12-12T05:10:00Z'))
assert.equal(uk.length, 25, 'de komende 24 uur (25 punten)'); assert.equal(uk[0].temp, 5, 'vanaf het uur van nu'); assert.equal(uk[24].temp, 29)
assert.deepEqual(W.urenKomend({ uren: UREN }, Date.parse('2026-12-13T02:00:00Z')), [], 'te oud (minder dan 12 uur over): niets')
assert.ok(W.heeftVerwachting({ uren: UREN }, Date.parse('2026-12-12T05:10:00Z')))
assert.deepEqual(W.grafiekVolgorde({ regenNat: true, regen: true, temp: true, zon: true, uvVandaag: 6 }), ['regen', 'zon', 'temp'], 'regen op komst: regen eerst')
assert.deepEqual(W.grafiekVolgorde({ regen: true, temp: true, zon: true, uvVandaag: 4 }), ['zon', 'temp', 'regen'], 'droog en zonkracht 4: zonkracht eerst')
assert.deepEqual(W.grafiekVolgorde({ regen: true, temp: true, zon: true, uvVandaag: 1 }), ['temp', 'zon', 'regen'], 'droog en weinig zon: temperatuur eerst')
assert.deepEqual(W.grafiekVolgorde({ regen: true }), ['regen'], 'alleen een (droge) radar')
for (const z of ['Zonkracht komende dagen', 'Vandaag zonkracht {n} ({woord})', 'hoogste: {dag} {n}']) assert.ok(EN[z], 'Engels voor ' + z)
for (const z of ['Temperatuur komende 24 uur', 'Warmst om {tijd}: {t}°', 'koudst om {tijd}: {t}°', 'regen rond {tijd}']) assert.ok(EN[z], 'Engels voor ' + z)
for (const z of ['Regen komende 2 uur', 'Droog de komende 2 uur', 'Over {n} minuten begint het te regenen', 'Het regent nu, over {n} minuten droog', 'Het blijft de komende 2 uur regenen',
  'Het begint zo te regenen', 'Regen over {n} min', 'Droog over {n} min', 'Het regent', 'Zonkracht {n}', 'laag', 'matig', 'hoog', 'zeer hoog', 'extreem', 'Code geel', 'Code oranje', 'Code rood',
  'Mogelijk gevaarlijk weer', 'Hoge zonkracht: smeer je in en zoek rond het middaguur de schaduw.', 'Zonkracht matig: smeer je in als je lang buiten bent.', 'Lichte regen', 'Matige regen', 'Zware regen', 'Advies'])
  assert.ok(EN[z], 'Engels voor ' + z)
console.log('PASS: weer-widget (KNMI): lezen, server, dichtstbij, Beaufort, weerbeeld en tip')
