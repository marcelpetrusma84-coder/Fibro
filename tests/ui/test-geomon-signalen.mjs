// test-geomon-signalen.mjs (4 dec 2026, Marcel): de signalen op de radar (geomonsignalen.js).
//   - 2 tot 4 signalen op 60-100 m (zwak: 120-200 m), alleen op veilige plekken en nooit in het water
//   - bij het water: een waterdier op de kant; kist en nest komen voor, nest zelden
//   - verder dan 150 m of ouder dan 20 minuten: weg, en er komt een nieuw
//   - binnen 40 m: raak (en weg uit de lijst; een geomon pas binnen 15 m, 9 dec 2026); warmte loopt op als je dichterbij komt; richting en windstreek
//   - geen kaart (nog niet geladen): geen signalen
//   - (5 dec 2026) geneeskrachtige kruiden: alleen in het groen; in de stad dan een geomon
//   - (9 dec 2026) zorgkoffers: alleen in de stad, net naast de muur van een gebouw
import assert from 'node:assert/strict'
const S = await import(new URL('../../geomonsignalen.js', import.meta.url))

const zaad = s => () => (s = (s * 16807) % 2147483647) / 2147483647
const HIER = { lat: 52.09, lon: 5.12 }
// een nepwereld: water ten westen van lon 5.1185 (~100 m), een drukke weg op lat 52.0905 (onveilig), verder bos
const wereld = {
  klaar: () => true,
  gebied: (lat, lon) => (lon < 5.1185 ? 'water' : 'bos'),
  veilig: (lat, lon) => Math.abs(lat - 52.0905) > 0.0003,
}

// ---- afstand en richting ----
const noord = S.verplaats(HIER, 100, 0), oost = S.verplaats(HIER, 100, 90)
assert.ok(Math.abs(S.afstandTot(HIER, noord) - 100) < 0.5 && Math.abs(S.afstandTot(HIER, oost) - 100) < 0.5)
assert.ok(Math.abs(S.richtingTot(HIER, noord)) < 0.5 || Math.abs(S.richtingTot(HIER, noord) - 360) < 0.5)
assert.ok(Math.abs(S.richtingTot(HIER, oost) - 90) < 0.5)
assert.equal(S.windstreek(0), 'N'); assert.equal(S.windstreek(44), 'NO'); assert.equal(S.windstreek(315), 'NW'); assert.equal(S.windstreek(359), 'N')

// ---- signalen maken ----
const r = zaad(42)
let st = S.nieuweSignalen(), uit
uit = S.bijwerken(st, HIER, wereld, r, 0)
st = uit.staat
assert.ok(st.lijst.length >= 3 && st.lijst.length <= S.MAX_AANTAL, 'een paar signalen: ' + st.lijst.length)
assert.equal(uit.raak, null); assert.deepEqual(uit.nieuw.map(s => s.id), st.lijst.map(s => s.id))
const veel = []
for (let i = 0; i < 3000; i++) { const s = S.maakSignaal(HIER, wereld, r, 0, i); if (s) veel.push(s) }
assert.ok(veel.length > 2900, 'bijna altijd een plek gevonden')
for (const s of veel) {
  const m = S.afstandTot(HIER, s)
  if (s.zwak) assert.ok(m >= S.ZWAK_MIN - 1 && m <= S.ZWAK_MAX + 1, 'zwak: 120-200 m')
  else assert.ok(m >= S.MIN - 1 && m <= S.MAX + 1, 'gewoon: 60-100 m (' + m + ')')
  assert.ok(wereld.veilig(s.lat, s.lon), 'alleen op een veilige plek')
  assert.notEqual(wereld.gebied(s.lat, s.lon), 'water', 'nooit in het water')
  if (s.soort === 'geomon' && s.lon < 5.1185 + 0.0004) assert.equal(s.gebied, 'water', 'vlak bij het water: een waterdier')
}
const tel = k => veel.filter(s => s.soort === k).length
assert.ok(tel('kist') > 300 && tel('kist') < 560, 'kisten: ' + tel('kist'))
assert.ok(tel('nest') > 40 && tel('nest') < 150, 'nesten (zeldzaam): ' + tel('nest'))
assert.ok(veel.filter(s => s.zwak).length > 180, 'zwakke signalen')
assert.ok(veel.some(s => s.soort === 'geomon' && s.gebied === 'water') && veel.some(s => s.soort === 'geomon' && s.gebied === 'bos'))
assert.ok(!veel.some(s => s.zwak && s.soort !== 'geomon'), 'alleen een geomon kan een zwak signaal zijn')
// 5 dec 2026: geneeskrachtige kruiden, alleen in het groen (bos, park, platteland)
assert.ok(tel('kruiden') > 250 && tel('kruiden') < 480, 'kruiden: ' + tel('kruiden'))
assert.ok(veel.filter(s => s.soort === 'kruiden').every(s => S.KRUIDEN_GEBIED.includes(s.gebied)), 'kruiden in het groen')
assert.equal(S.hint({ soort: 'kruiden' }), 'Het ruikt hier naar kruiden...')
{ // in de stad: geen kruiden, maar wel net zo vaak een signaal (dan een geomon)
  const stad = { klaar: () => true, gebied: () => 'stad', veilig: () => true }, inStad = []
  for (let i = 0; i < 1000; i++) { const s = S.maakSignaal(HIER, stad, r, 0, i); if (s) inStad.push(s) }
  assert.ok(inStad.length === 1000 && !inStad.some(s => s.soort === 'kruiden'), 'stad: geen kruiden, wel altijd een signaal')
  // half stad, half park: de kruiden komen in het park
  const half = { klaar: () => true, gebied: (lat, lon) => (lon > 5.12 ? 'bos' : 'stad'), veilig: () => true }, inHalf = []
  for (let i = 0; i < 2000; i++) { const s = S.maakSignaal(HIER, half, r, 0, i); if (s?.soort === 'kruiden') inHalf.push(s) }
  assert.ok(inHalf.length > 150 && inHalf.every(s => s.lon > 5.12), 'kruiden alleen in het park: ' + inHalf.length)
}

// ---- 9 dec 2026: zorgkoffers, alleen in de stad en bij een gebouw ----
assert.equal(tel('koffer'), 0, 'in het bos geen zorgkoffers')
assert.equal(S.hint({ soort: 'koffer' }), 'Er ligt iets roods bij een gebouw...')
{
  // een stad met een rij huizen (20 x 10 m, schuin: hoek 30) om de 30 m in een raster
  const huizen = []
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) huizen.push({ ...S.verplaats(S.verplaats(HIER, a * 30, 0), b * 30, 90), b: 20, l: 10, hoek: 30 })
  const stad = { klaar: () => true, gebied: () => 'stad', veilig: () => true,
    gebouwen: (lat, lon, straal) => huizen.filter(g => S.afstandTot({ lat, lon }, g) <= straal + 30) }
  const koffers = []
  for (let i = 0; i < 1500; i++) { const s = S.maakSignaal(HIER, stad, r, 0, i); if (s?.soort === 'koffer') koffers.push(s) }
  assert.ok(koffers.length > 120 && koffers.length < 260, 'zorgkoffers in de stad: ' + koffers.length)
  // binnen in een huis? (in het rechthoekje: x = oost, y = noord, b langs de hoek)
  const binnen = (p, g) => {
    const x = (p.lon - g.lon) * 111320 * Math.cos(g.lat * Math.PI / 180), y = (p.lat - g.lat) * 111320, h = g.hoek * Math.PI / 180
    return Math.abs(x * Math.cos(h) + y * Math.sin(h)) < g.b / 2 - 0.3 && Math.abs(-x * Math.sin(h) + y * Math.cos(h)) < g.l / 2 - 0.3
  }
  for (const k of koffers) {
    assert.ok(!huizen.some(g => binnen(k, g)), 'een koffer ligt niet in een huis')
    const muur = Math.min(...huizen.map(g => S.afstandTot(k, g) - Math.min(g.b, g.l) / 2))
    assert.ok(muur < 12, 'een koffer ligt bij een gebouw (' + muur.toFixed(1) + ' m)')
  }
  // in het groen: geen koffer, wel een signaal
  const bos = { klaar: () => true, gebied: () => 'bos', veilig: () => true, gebouwen: () => [] }
  for (let i = 0; i < 300; i++) assert.notEqual(S.maakSignaal(HIER, bos, r, 0, i)?.soort, 'koffer')
  // geen gebouwen geladen: gewoon ergens in de stad
  assert.equal(S.bijGebouw(HIER, { gebouwen: () => [] }), null)
  assert.equal(S.bijGebouw(HIER, {}), null)
}

// ---- geen kaart: geen signalen ----
const leeg = { klaar: () => false, gebied: () => 'onbekend', veilig: () => false }
assert.deepEqual(S.bijwerken(S.nieuweSignalen(), HIER, leeg, r, 0).staat.lijst, [])
assert.deepEqual(S.bijwerken(S.nieuweSignalen(), { lat: NaN, lon: 5 }, wereld, r, 0).staat.lijst, [])

// ---- erheen lopen: warmer, en raak binnen 40 m ----
const doel = st.lijst.find(s => !s.zwak) || st.lijst[0]
const koud = S.warmte(doel, HIER)
const bijna = S.verplaats(doel, 45, S.richtingTot(doel, HIER))
assert.ok(S.warmte(doel, bijna) > koud, 'dichterbij = warmer')
uit = S.bijwerken(st, bijna, wereld, r, 1000)
assert.equal(uit.raak, null, '45 m: nog niet')
// (9 dec 2026) een geomon pas op 15 m (bij de pootafdruk), de rest op 40 m
const raakOp = S.raakAfstand(doel)
assert.equal(raakOp, doel.soort === 'geomon' ? 15 : 40)
if (doel.soort === 'geomon') {
  uit = S.bijwerken(uit.staat, S.verplaats(doel, 30, S.richtingTot(doel, HIER)), wereld, r, 1500)
  assert.equal(uit.raak, null, 'een geomon op 30 m: nog niet')
}
const erop = S.verplaats(doel, raakOp - 5, S.richtingTot(doel, HIER))
uit = S.bijwerken(uit.staat, erop, wereld, r, 2000)
assert.equal(uit.raak?.id, doel.id, (raakOp - 5) + ' m: raak')
assert.ok(!uit.staat.lijst.some(s => s.id === doel.id), 'en hij is uit de lijst')
assert.ok(uit.staat.lijst.length >= S.AANTAL - 1, 'er komen weer nieuwe bij')
assert.equal(S.warmte({ ...doel }, doel), 1)

// ---- weglopen of te lang laten liggen: weg ----
st = S.bijwerken(S.nieuweSignalen(), HIER, wereld, zaad(7), 0).staat
const oud = st.lijst.map(s => s.id)
uit = S.bijwerken(st, S.verplaats(HIER, 600, 90), wereld, zaad(8), 1000)
assert.ok(!uit.staat.lijst.some(s => oud.includes(s.id) && !s.zwak), '600 m verder: de oude zijn weg')
uit = S.bijwerken(st, HIER, wereld, zaad(9), S.LEVEN + 1)
assert.ok(!uit.staat.lijst.some(s => oud.includes(s.id)), 'na 20 minuten: weg')
assert.ok(uit.staat.lijst.length >= 3, 'en weer nieuwe')

// ---- 9 dec 2026: een geomon pas bij de pootafdruk (15 m), een kist al op 40 m ----
{
  const g = { id: 'g', soort: 'geomon', ...S.verplaats(HIER, 25, 0), sinds: 0 }, k = { id: 'k', soort: 'kist', ...S.verplaats(HIER, 25, 180), sinds: 0 }
  const leeg2 = { klaar: () => false }
  let u = S.bijwerken({ lijst: [g, k], teller: 2 }, HIER, leeg2, r, 10)
  assert.equal(u.raak?.id, 'k', 'op 25 m: de kist wel, de geomon niet')
  u = S.bijwerken({ lijst: [g], teller: 1 }, HIER, leeg2, r, 10)
  assert.equal(u.raak, null, 'een geomon op 25 m: nog niet')
  u = S.bijwerken({ lijst: [g], teller: 1 }, S.verplaats(HIER, 12, 0), leeg2, r, 10)
  assert.equal(u.raak?.id, 'g', 'op 13 m van de pootafdruk: daar is hij')
  assert.equal(S.warmte(g, S.verplaats(HIER, 25 - S.RAAK_GEOMON, 0)), 1, 'warmte 1 pas bij de pootafdruk')
  assert.ok(S.warmte(g, HIER) < 1)
}

// ---- hints ----
assert.equal(S.hint({ soort: 'kist' }), 'Er glinstert iets...')
assert.equal(S.hint({ soort: 'geomon', gebied: 'bos' }), 'Iets ritselt in het bos...')
assert.equal(S.hint({ soort: 'geomon', gebied: 'water', zwak: true }), 'Een zwak signaal... iets zeldzaams?')

console.log('test-geomon-signalen: alles goed')
