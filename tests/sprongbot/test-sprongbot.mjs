// Sprongbot (15 dec 2026): de platformmotor (platformmotor.js), de regels (sprongbot.js) en de vingerbesturing
// (maakVingers in sprongbot-ui.js). Ook: is elk level met de echte natuurkunde uit te spelen?
import assert from 'node:assert/strict'
import * as M from '../../platformmotor.js'
import * as S from '../../sprongbot.js'
import { maakVingers, SCHUIF } from '../../sprongbot-ui.js'

const lopen = (w, sec, inv) => { for (let t = 0; t < sec; t += 1 / 60) { M.stap(w, 1 / 60, inv); if (w.dood || w.klaar) break } return w }
// een lege hal; de vloer is rij 10 (je staat op y = 10); in `midden` (rij 9, op de vloer) zet je dingen neer
const vlak = (midden = '.'.repeat(28)) => M.leesLevel(['#'.repeat(30), ...Array(8).fill('#' + '.'.repeat(28) + '#'), '#' + midden + '#', '#'.repeat(30)])

// 1. Een level lezen
{
  const lv = M.leesLevel(['#######', '#..o.D#', '#S.x..#', '###^###', '#######'])
  assert.equal(lv.b, 7); assert.equal(lv.h, 5)
  assert.deepEqual(lv.start, { x: 1.5, y: 3 })
  assert.equal(lv.munten.length, 1); assert.equal(lv.vijanden.length, 1); assert.deepEqual(lv.deur, { x: 5.5, y: 2 })
  assert.equal(lv.stekels.length, 1); assert.equal(lv.stekels[0].richting, 'op')
  assert.equal(lv.rijen[1][3], '.', 'munten, vijanden, deur en start worden lege vakjes')
  // stekels wijzen van de muur af
  const z = M.leesLevel(['#####', '#^.^#', '#...#', '#####'])
  assert.deepEqual(z.stekels.map(k => k.richting), ['rechts', 'links'])
  assert.equal(M.isVast(lv, -1, 2), true, 'links van het level is muur'); assert.equal(M.isVast(lv, 2, 99), false, 'onder het level is niks')
}

// 2. Lopen, springen en vallen
{
  const w = M.maakWereld(vlak())
  assert.equal(w.speler.opGrond, true)
  lopen(w, 1, { rechts: true })
  assert.ok(w.speler.x > 5, 'naar rechts gelopen'); assert.ok(Math.abs(w.speler.vx - M.NATUUR.loop) < 0.01, 'op topsnelheid')
  assert.equal(w.speler.y, 10, 'blijft op de vloer staan')
  lopen(w, 2, {}); assert.equal(w.speler.vx, 0, 'loslaten = stoppen')
  // een volle sprong is bijna 3 tegels hoog
  const y0 = w.speler.y; let hoogst = 0
  M.stap(w, 1 / 60, { spring: true })
  assert.ok(w.gebeurt.includes('spring'))
  for (let i = 0; i < 60; i++) { M.stap(w, 1 / 60, { spring: true }); hoogst = Math.max(hoogst, y0 - w.speler.y) }
  assert.ok(hoogst > 2.5 && hoogst < 3, 'sprong ' + hoogst)
  lopen(w, 2, {}); assert.equal(w.speler.opGrond, true)
  // kort tikken = lager springen
  const k = lopen(M.maakWereld(vlak()), 0.5, {}); let kort = 0
  M.stap(k, 1 / 60, { spring: true })
  for (let i = 0; i < 60; i++) { M.stap(k, 1 / 60, {}); kort = Math.max(kort, 10 - k.speler.y) }
  assert.ok(kort < hoogst * 0.6, 'kort springen ' + kort)
  // net van de rand af mag je nog springen (coyote), en te vroeg drukken telt bij het landen (buffer)
  const r = M.maakWereld(M.leesLevel(['##########', '#........#', '#........#', '#........#', '#S..#....#', '#####....#', '..........']))
  lopen(r, 0.5, { rechts: true })
  let wasVanRand = false
  for (let i = 0; i < 30 && !wasVanRand; i++) { M.stap(r, 1 / 60, { rechts: true }); if (!r.speler.opGrond) wasVanRand = true }
  M.stap(r, 1 / 60, { rechts: true, spring: true })
  assert.ok(r.gebeurt.includes('spring'), 'net van de rand nog springen')
}

// 3. Muren, planken, stekels, munten, vijanden, de deur
{
  const w = M.maakWereld(M.leesLevel(['########', '#......#', '#S..#..#', '########']))
  lopen(w, 2, { rechts: true }); assert.ok(w.speler.x < 4, 'een muur houdt je tegen'); assert.equal(w.dood, false)
  // plank: van onderen erdoorheen, van boven erop
  const p = M.maakWereld(M.leesLevel(['#####', '#...#', '#...#', '#...#', '#---#', '#S..#', '#####']))
  M.stap(p, 1 / 60, { spring: true }); for (let i = 0; i < 40; i++) M.stap(p, 1 / 60, { spring: true })
  lopen(p, 2, {}); assert.equal(p.speler.y, 4, 'na de sprong staat hij op de plank')
  const st = M.maakWereld(vlak('....^^' + '.'.repeat(22)))
  lopen(st, 3, { rechts: true }); assert.equal(st.dood, 'stekel')
  const mu = M.maakWereld(vlak('...o' + '.'.repeat(24)))
  lopen(mu, 1, { rechts: true }); assert.ok(mu.munten[0].weg); assert.ok(mu.gebeurt.includes('munt') || mu.munten[0].weg)
  const vi = M.maakWereld(vlak('......x' + '.'.repeat(21)))
  lopen(vi, 3, { rechts: true }); assert.equal(vi.dood, 'vijand', 'een vijand van opzij = af')
  // erop springen = de vijand is af en je veert op
  const op = M.maakWereld(M.leesLevel(['#########', '#.......#', '#.......#', '#S.....x#', '#########']))
  let gestompt = false
  for (let i = 0; i < 300 && !op.dood && !gestompt; i++) {
    const v = op.vijanden[0], s = op.speler
    M.stap(op, 1 / 60, { spring: Math.abs(v.x - s.x) < 2.4 && s.opGrond, rechts: v.x > s.x + 0.2, links: v.x < s.x - 0.2 })
    gestompt = op.gebeurt.includes('stomp')
  }
  assert.ok(gestompt, 'op de vijand gesprongen'); assert.equal(op.vijanden[0].dood, true); assert.ok(op.speler.vy < 0, 'opgeveerd')
  // vijanden draaien om bij een rand
  const rand = M.maakWereld(M.leesLevel(['##########', '#........#', '#S....x..#', '####..####', '..........']))
  const vx0 = rand.vijanden[0].vx; lopen(rand, 2, {})
  for (let i = 0; i < 6; i++) { lopen(rand, 0.5, {}); const x = rand.vijanden[0].x; assert.ok(x > 6.3 && x < 8.7, 'blijft boven zijn stukje vloer: ' + x) }; assert.equal(rand.vijanden[0].y, 3); void vx0
  const d = M.maakWereld(vlak('....D' + '.'.repeat(23)))
  lopen(d, 2, { rechts: true }); assert.equal(d.klaar, true)
  const val = M.maakWereld(M.leesLevel(['######', '#S...#', '##...#', '#.....']))
  lopen(val, 3, { rechts: true }); assert.equal(val.dood, 'val', 'onder uit het level = af')
}

// 4. Blokken bouwen en weer weghalen
{
  const lv = vlak('...o......D' + '.'.repeat(17))
  const w = M.maakWereld(lv)
  assert.equal(M.wisselBlok(w, 5, 9), 'neer'); assert.equal(w.lv.rijen[9][5], 'B'); assert.equal(lv.rijen[9][5], '.', 'het level zelf blijft heel')
  assert.equal(M.wisselBlok(w, 5, 9), 'weg'); assert.equal(w.lv.rijen[9][5], '.')
  assert.equal(M.wisselBlok(w, 0, 3), '', 'een muur van het level haal je niet weg')
  assert.equal(M.wisselBlok(w, 1, Math.floor(w.speler.y - 0.5)), '', 'niet op jezelf'); assert.equal(M.wisselBlok(w, 4, 9), '', 'niet op een munt')
  assert.equal(M.wisselBlok(w, 11, 9), '', 'niet in de deur')
  M.wisselBlok(w, 3, 8); M.wisselBlok(w, 5, 9)
  assert.equal(w.blokken, 2)
  lopen(w, 2, { rechts: true }); assert.ok(w.speler.x < 5, 'een blok houdt je tegen')
  for (let i = 0; i < M.MAX_BLOKKEN + 5; i++) M.wisselBlok(w, 6 + (i % 20), 2 + Math.floor(i / 20))
  assert.equal(w.blokken, M.MAX_BLOKKEN, 'hoogstens ' + M.MAX_BLOKKEN)
  assert.equal(M.maakWereld(lv).blokken, 0)
}

// 5. Camera: binnen het level, de speler in beeld
{
  const w = M.maakWereld(S.level(0)); const c = M.camera(w, 9, 12)
  assert.ok(c.x >= 0 && c.y >= 0 && c.x + 9 <= w.lv.b && c.y + 12 <= w.lv.h + 1e-9)
  assert.ok(w.speler.x >= c.x && w.speler.x <= c.x + 9)
}

// 6. De regels: punten, levens, levels, rondes, bouwen
{
  assert.equal(S.LEVELS.length, 4)
  const g = S.nieuwSpel()
  assert.equal(g.levens, S.LEVENS); assert.equal(S.punten(g), 0); assert.equal(S.levelNaam(g), 'Fabriekshal'); assert.equal(S.levelNaam(g, 1), 'Factory hall')
  // munt en dood: de munten van die poging tellen niet meer
  g.w.munten[0].weg = false; g.w.gebeurt = []
  const m = g.w.munten[0]; g.w.speler.x = m.x; g.w.speler.y = m.y + 0.4
  S.stap(g, 1 / 60, {}); assert.equal(S.zichtbarePunten(g), S.MUNT)
  g.w.speler.y = 99; S.stap(g, 1 / 60, {})
  assert.equal(g.fase, 'af'); assert.equal(g.levens, S.LEVENS - 1); assert.equal(S.punten(g), 0)
  S.stap(g, S.WACHT + 0.1, {}); assert.equal(g.fase, 'speel'); assert.ok(g.gebeurt.includes('begin')); assert.equal(g.w.munten[0].weg, false)
  // de deur: 100 plus de tijdbonus, dan het volgende level
  g.w.speler.x = g.w.lv.deur.x; g.w.speler.y = g.w.lv.deur.y; S.stap(g, 1 / 60, {})
  assert.equal(g.fase, 'gehaald'); assert.equal(S.punten(g), S.DEUR + S.tijdBonus(g.w.tijd))
  S.stap(g, S.WACHT + 0.1, {}); assert.equal(g.levelNr, 1)
  // na het laatste level: ronde 2, sneller
  g.levelNr = S.LEVELS.length - 1; g.fase = 'gehaald'; g.wacht = 0; S.stap(g, 0.01, {})
  assert.equal(g.levelNr, 0); assert.equal(g.ronde, 1); assert.ok(g.w.tempo > 1)
  // game over
  g.levens = 1; g.w.speler.y = 99; S.stap(g, 1 / 60, {}); assert.equal(g.fase, 'over'); assert.ok(g.gebeurt.includes('over'))
  // bouwen: het spel staat stil, de klok loopt door
  const b = S.nieuwSpel(); const x0 = b.w.speler.x
  assert.equal(S.wisselBouwen(b), true)
  const t0 = b.w.tijd; S.stap(b, 0.05, { rechts: true }); assert.equal(b.w.speler.x, x0); assert.ok(b.w.tijd > t0)
  assert.equal(S.tikBlok(b, 3, 5), 'neer'); assert.equal(S.tikBlok(b, 3, 5), 'weg')
  assert.equal(S.wisselBouwen(b), false); assert.equal(S.tikBlok(b, 3, 5), '', 'niet bouwen tijdens het spelen')
  assert.equal(S.tijdBonus(0), S.TIJD_BONUS); assert.equal(S.tijdBonus(999), 0)
}

// 7. Elk level is uit te spelen (zonder vijanden), met de echte natuurkunde (uitTeSpelen in platformmotor.js)
const oplosbaar = lv => M.uitTeSpelen(lv)
for (let i = 0; i < S.LEVELS.length; i++) {
  const lv = S.level(i)
  assert.ok(lv.deur, S.LEVELS[i].naam[0] + ': heeft een deur')
  assert.equal(new Set(S.LEVELS[i].kaart.map(r => r.length)).size, 1, S.LEVELS[i].naam[0] + ': alle rijen even lang')
  assert.ok(oplosbaar(lv), S.LEVELS[i].naam[0] + ': is uit te spelen')
}

// 8. De vinger: schuiven = lopen, tikken = springen, bouwen = tikken doorgeven
{
  let klok = 0
  const v = maakVingers({ nu: () => klok })
  v.neer(1, 100, 300); v.beweeg(1, 100 + SCHUIF + 5, 300)
  assert.deepEqual(v.invoer(), { links: false, rechts: true, spring: false, omhoog: false, omlaag: false, actie: false, glij: false })   // 18 dec 2026: omhoog/omlaag (ladders)
  v.beweeg(1, 100 - SCHUIF - 5, 300); assert.equal(v.invoer().links, true, 'terug schuiven = andere kant op')
  v.beweeg(1, 100, 300); assert.equal(v.richting, 0, 'in het midden = stilstaan')
  v.op(1); assert.equal(v.invoer().rechts, false)
  // ver doorschuiven en dan een klein stukje terug: meteen omdraaien
  v.neer(5, 100, 300); v.beweeg(5, 300, 300); v.beweeg(5, 300 - SCHUIF * 2 - 2, 300)
  assert.equal(v.richting, -1, 'een klein stukje terug na ver schuiven = meteen omdraaien'); v.op(5)
  // tik = springen
  v.neer(2, 50, 50); klok = 100; v.op(2)
  assert.equal(v.invoer().spring, true); klok = 1000; assert.equal(v.invoer().spring, false, 'de sprong duurt even')
  // te lang vasthouden is geen tik
  v.neer(3, 50, 50); klok = 2000; v.op(3); assert.equal(v.invoer().spring, false)
  // tweede vinger tijdens lopen = meteen springen
  v.neer(1, 100, 300); v.beweeg(1, 160, 300); v.neer(9, 300, 200)
  const inv = v.invoer(); assert.equal(inv.rechts, true); assert.equal(inv.spring, true)
  v.op(9); v.op(1)
  // snel omhoog vegen = springen
  klok = 5000; v.neer(4, 100, 300); v.beweeg(4, 100, 240); assert.equal(v.invoer().spring, true); v.op(4)
  // bouwen: een tik wordt een plek, geen sprong
  klok = 9000; v.neer(6, 70, 80, { bouwen: true }); klok = 9050; v.op(6, { bouwen: true })
  assert.deepEqual(v.tikken(), [{ x: 70, y: 80 }]); klok = 9600; assert.equal(v.invoer().spring, false)
  v.neer(7, 1, 1); v.allesLos(); assert.equal(v.invoer().spring, false)
}
console.log('Sprongbot: alles goed')

// 9. Dubbel springen: in de lucht nog één keer, met twee tikken
{
  const w = lopen(M.maakWereld(vlak()), 0.5, {})
  const hoog = (wereld, tweede) => {
    let h = 0
    M.stap(wereld, 1 / 60, { spring: true })
    for (let i = 0; i < 90; i++) {
      const t = i / 60
      // eerste druk vasthouden, even los, dan (eventueel) een tweede druk
      const inv = { spring: t < 0.25 || (tweede && t > 0.3 && t < 0.55) }
      M.stap(wereld, 1 / 60, inv); h = Math.max(h, 10 - wereld.speler.y)
    }
    return h
  }
  const een = hoog(w, false); lopen(w, 2, {})
  const twee = hoog(w, true)
  assert.ok(twee > een + 1.2, 'dubbel springen gaat hoger: ' + een.toFixed(2) + ' -> ' + twee.toFixed(2))
  lopen(w, 2, {})
  // een derde keer in de lucht kan niet
  const g = []; M.stap(w, 1 / 60, { spring: true }); g.push(...w.gebeurt)
  for (let i = 0; i < 40; i++) { M.stap(w, 1 / 60, { spring: i % 10 < 3 }); g.push(...w.gebeurt) }   // korter dan één sprong in de lucht
  assert.equal(g.filter(x => x === 'spring').length, 1); assert.equal(g.filter(x => x === 'dubbel').length, 1, 'maar één keer dubbel')
  // uit te zetten
  const zonder = lopen(M.maakWereld(vlak(), { dubbel: false }), 0.5, {})
  assert.ok(Math.abs(hoog(zonder, true) - een) < 0.05, 'zonder dubbel: net zo hoog als één sprong')
  // de vinger: twee tikken vlak na elkaar geven twee keer een nieuwe druk
  let klok = 0
  const v = maakVingers({ nu: () => klok })
  v.neer(1, 10, 10); klok = 50; v.op(1)
  const r = []
  for (let i = 0; i < 6; i++) { klok += 16; if (i === 2) { v.neer(2, 10, 10); klok += 30; v.op(2) } r.push(v.invoer().spring) }
  assert.deepEqual(r.slice(0, 2), [true, true]); assert.ok(r.includes(false) && r.lastIndexOf(true) > r.indexOf(false), 'eerst even los, dan weer ingedrukt: ' + r)
}
console.log('Sprongbot: dubbel springen goed')

// 10. Samen spelen: twee spellen die berichten uitwisselen (zoals via spelnet.js)
{
  const h = S.nieuwSamen({ host: true }), g = S.nieuwSamen({ host: false })
  const bezorg = () => {   // alles wat de een wil versturen komt bij de ander aan (ook de stand, 'p')
    for (const [van, naar] of [[h, g], [g, h]]) {
      for (const m of van.uit.splice(0)) S.samenOntvang(naar, JSON.parse(JSON.stringify(m)))
      if (van.fase !== 'wacht') S.samenOntvang(naar, JSON.parse(JSON.stringify(S.samenStand(van))))
    }
  }
  const stap = (dt = 1 / 60, ih = {}, ig = {}) => { S.samenStap(h, dt, ih); S.samenStap(g, dt, ig); bezorg() }
  assert.equal(h.fase, 'wacht'); assert.equal(S.samenStart(g), false, 'alleen de host start')
  assert.equal(S.samenStart(h), true); assert.equal(h.fase, 'speel')
  // wachten op elkaar: hallo
  S.samenStap(h, 0, {}); h.uit.length = 0; h.fase = 'wacht'
  g.uit.push({ t: 'hallo' }); h.uit.push({ t: 'hallo' }); bezorg()
  assert.ok(h.samen.anderKlaar && g.samen.anderKlaar)
  S.samenStart(h); bezorg(); stap()
  assert.equal(g.fase, 'speel'); assert.equal(g.levelNr, 0); assert.ok(g.gebeurt.includes('begin') || g.fase === 'speel')
  assert.ok(h.samen.ander && g.samen.ander, 'ze zien elkaar')
  // de gast pakt een munt: bij de host is hij ook weg en de punten gaan omhoog (de host telt)
  const m = g.w.munten[0]; g.w.speler.x = m.x; g.w.speler.y = m.y + 0.4
  stap(); stap()
  assert.equal(h.w.munten[0].weg, true, 'munt ook weg bij de host'); assert.equal(h.punten, S.MUNT); assert.equal(g.punten, S.MUNT, 'de gast ziet de punten van de host')
  // dezelfde munt nog een keer melden telt niet dubbel
  S.samenOntvang(h, { t: 'munt', i: 0, lv: 0 }); assert.equal(h.punten, S.MUNT)
  // de gast springt op een vijand
  const v = g.w.vijanden[0]
  g.w.vijanden[0].dood = true; g.uit.push({ t: 'stomp', i: 0, lv: S.levelSleutel(g) }); bezorg(); void v
  assert.equal(h.w.vijanden[0].dood, true); assert.equal(h.punten, S.MUNT + S.STOMP)
  // de gast valt af: een leven minder (de host telt), de gast begint opnieuw bij het begin
  g.w.speler.y = 99; stap(); stap()
  assert.equal(h.levens, S.LEVENS - 1); assert.equal(g.levens, S.LEVENS - 1)
  assert.equal(g.w.speler.x, g.w.lv.start.x); assert.ok(g.samen.ikAf > 0); assert.equal(g.fase, 'speel'); assert.equal(h.w.munten[0].weg, true, 'het level gaat gewoon door')
  // een blok bouwen: de ander ziet het ook, en kan het weghalen
  S.wisselBouwen(g); assert.equal(S.samenTikBlok(g, 5, 3), 'neer'); bezorg()
  assert.equal(h.w.lv.rijen[3][5], 'B'); S.wisselBouwen(h); assert.equal(S.samenTikBlok(h, 5, 3), 'weg'); bezorg()
  assert.equal(g.w.lv.rijen[3][5], '.'); S.wisselBouwen(g); S.wisselBouwen(h)
  // bouwen zet het spel niet stil: de vijanden lopen door, alleen jouw robot staat stil
  S.wisselBouwen(h); h.w.vijanden[0].dood = false; const vx0 = h.w.vijanden[0].x, sx0 = h.w.speler.x
  stap(0.05, { rechts: true }); stap(0.05, { rechts: true })
  assert.notEqual(h.w.vijanden[0].x, vx0, 'de vijanden lopen door'); assert.equal(h.w.speler.x, sx0, 'jouw robot staat stil'); S.wisselBouwen(h)
  h.w.vijanden[0].dood = true
  // allebei bij de deur = gehaald; eerst één: wachten
  const d = h.w.lv.deur
  h.w.speler.x = d.x; h.w.speler.y = d.y; stap()
  assert.equal(h.samen.bijDeur, true); assert.equal(h.fase, 'speel', 'de ander is er nog niet')
  g.samen.ikAf = 0; g.w.speler.x = d.x; g.w.speler.y = d.y; stap(); stap()
  assert.equal(h.fase, 'gehaald'); assert.equal(g.fase, 'gehaald')
  const pt = h.punten; assert.ok(pt >= S.MUNT + S.STOMP + S.DEUR)
  for (let i = 0; i < 80; i++) stap(0.05)
  assert.equal(h.levelNr, 1); assert.equal(g.levelNr, 1); assert.equal(h.fase, 'speel'); assert.equal(g.fase, 'speel')
  assert.equal(g.w.munten[0].weg, false, 'een nieuw level'); assert.equal(g.punten, pt)
  // een oud bericht van het vorige level doet niets
  S.samenOntvang(h, { t: 'munt', i: 0, lv: 0 }); assert.equal(h.w.munten[0].weg, false)
  // levens op = game over, bij allebei
  h.levens = 1; h.w.speler.y = 99; stap(); stap()
  assert.equal(h.fase, 'over'); assert.equal(g.fase, 'over'); assert.equal(g.punten, h.punten)
  // ↻ opnieuw: de host start, de gast doet mee
  S.samenStart(h); bezorg(); stap()
  assert.equal(g.fase, 'speel'); assert.equal(g.levelNr, 0); assert.equal(g.levens, S.LEVENS)
  // de ander is weg (geen berichten meer): na LOS_NA seconden een seintje
  const alleen = S.nieuwSamen({ host: true }); S.samenOntvang(alleen, S.samenStand(g)); S.samenStart(alleen)
  let weg = false; for (let i = 0; i < (S.LOS_NA + 1) * 20; i++) { S.samenStap(alleen, 0.05, {}); if (alleen.gebeurt.includes('weg')) weg = true }
  assert.ok(weg && alleen.samen.ander.weg)
  // rare berichten breken niets
  for (const raar of [null, 5, { t: 'p', x: 'a' }, { t: 'blok', tx: -1, ty: 2, wat: 'neer', lv: 0 }, { t: 'level', nr: 99, r: 0 }, { t: 'munt', i: 999, lv: 0 }]) S.samenOntvang(g, raar)
  assert.equal(g.levelNr, 0)
}
console.log('Sprongbot: samen spelen goed')

// 11. Stilstaan blijft stilstaan, ook met rare stapjes (snelle pc, haperende frames): altijd op de grond
{
  const w = lopen(M.maakWereld(vlak()), 0.5, {})
  const stapjes = [1 / 144, 1 / 60 + 0.0002, 0.0001, 1 / 240, 0.03, 0.00001, 1 / 75, 1 / 165, 0.0169]
  for (let i = 0; i < 400; i++) { M.stap(w, stapjes[i % stapjes.length], {}); assert.equal(w.speler.opGrond, true, 'stap ' + i + ': op de grond') }
  assert.equal(w.speler.y, 10)
  // en springen lukt dan altijd meteen
  M.stap(w, 0.0001, { spring: true }); assert.ok(w.gebeurt.includes('spring'))
  // level 1 begint zonder put: gewoon naar rechts lopen kan veilig een eind
  const l1 = M.maakWereld(S.level(0)); lopen(l1, 1.2, { rechts: true }); assert.equal(l1.dood, false, 'niet meteen in een put')
}
console.log('Sprongbot: stilstaan en het begin van level 1 goed')

// 12. Op je eigen blokken kun je staan, lopen en springen (Marcel, 15 dec 2026)
{
  const w = lopen(M.maakWereld(vlak()), 0.5, {})
  // een trapje: een blok op de vloer, en twee hoog ernaast
  assert.equal(M.zetBlok(w, 4, 9), true); assert.equal(M.zetBlok(w, 6, 9), true); assert.equal(M.zetBlok(w, 6, 8), true)
  const springNaar = (doelX) => {
    M.stap(w, 1 / 60, { spring: true, rechts: true })
    for (let i = 0; i < 120; i++) { const s = w.speler; M.stap(w, 1 / 60, { spring: i < 20, rechts: s.x < doelX - 0.1, links: s.x > doelX + 0.1 }); if (i > 10 && w.speler.opGrond) break }
    lopen(w, 0.3, {})
  }
  springNaar(4.5); assert.equal(w.speler.y, 9, 'staat op het blok'); assert.equal(w.speler.opGrond, true)
  springNaar(6.5); assert.equal(w.speler.y, 8, 'staat op het blok van twee hoog')
  // van het blok af springen kan ook (een nieuwe sprong vanaf het blok)
  const y = w.speler.y; M.stap(w, 1 / 60, { spring: true }); assert.ok(w.gebeurt.includes('spring')); void y
  // over een rij blokken lopen
  const r = M.maakWereld(M.leesLevel(['##########', '#........#', '#........#', '#S.......#', '###....###', '..........']))
  for (let x = 3; x <= 6; x++) assert.equal(M.zetBlok(r, x, 4), true)
  lopen(r, 2, { rechts: true }); assert.equal(r.dood, false, 'niet door de blokken gevallen'); assert.ok(r.speler.x > 7)
}
console.log('Sprongbot: lopen en springen op je eigen blokken goed')

// 16 dec 2026: een eigen level (🛠️ Bouw je eigen level): één level, de deur = gewonnen
{
  const L = await import('../../levelbewerk.js')
  const kaart = L.leegLevel(20, 10)
  const spel = S.nieuwSpel({ eigen: { naam: 'Mijn level', kaart } })
  assert.equal(S.levelNaam(spel), 'Mijn level'); assert.equal(spel.w.lv.b, 20)
  Object.assign(spel.w.speler, { x: spel.w.lv.deur.x, y: spel.w.lv.deur.y }); S.stap(spel, 1 / 60)
  assert.equal(spel.fase, 'over'); assert.equal(spel.gewonnen, true); assert.ok(spel.punten >= S.DEUR)
  const af = S.nieuwSpel({ eigen: { naam: 'x', kaart } })
  for (let i = 0; i < S.LEVENS; i++) { af.w.speler.y = 99; S.stap(af, 1 / 60); S.stap(af, S.WACHT + 0.1) }
  assert.equal(af.fase, 'over'); assert.equal(af.gewonnen, false); assert.equal(af.w.lv.b, 20, 'opnieuw in je eigen level')
  console.log('Sprongbot: een eigen level spelen goed')
}

// 16 dec 2026: samen een eigen level spelen via de chat (de host kiest het; het gaat als levelcode mee)
{
  const L = await import('../../levelbewerk.js')
  const kaart = L.leegLevel(22, 10)
  const h = S.nieuwSamen({ host: true }), g = S.nieuwSamen({ host: false })
  const bezorg = () => {
    for (const [van, naar] of [[h, g], [g, h]]) {
      for (const m of van.uit.splice(0)) S.samenOntvang(naar, JSON.parse(JSON.stringify(m)))
      S.samenOntvang(naar, JSON.parse(JSON.stringify(S.samenStand(van))))
    }
  }
  h.uit.push({ t: 'hallo' }); g.uit.push({ t: 'hallo' }); bezorg()
  S.samenStart(h, { eigen: { naam: 'Onze <b>baan', kaart } })
  const start = h.uit.find(m => m.t === 'start')
  assert.ok(start.eigen && /^SL1\./.test(start.eigen.code), 'het level gaat als code mee')
  bezorg(); S.samenStap(g, 1 / 60); S.samenStap(h, 1 / 60)
  assert.equal(g.fase, 'speel'); assert.equal(g.w.lv.b, 22, 'de vriend speelt hetzelfde eigen level')
  assert.deepEqual(g.eigen.kaart, kaart); assert.equal(g.eigen.naam, 'Onze bbaan', 'de naam zonder rare tekens')
  assert.equal(S.levelNaam(g), S.levelNaam(h).replace(/[<>]/g, ''))
  // allebei naar de deur: gewonnen, bij allebei
  for (const s of [h, g]) Object.assign(s.w.speler, { x: s.w.lv.deur.x, y: s.w.lv.deur.y })
  for (let i = 0; i < 6; i++) { S.samenStap(h, 1 / 60); S.samenStap(g, 1 / 60); bezorg() }
  assert.equal(h.fase, 'over'); assert.equal(h.gewonnen, true)
  assert.equal(g.fase, 'over'); assert.equal(g.gewonnen, true, 'de vriend ziet ook: gehaald')
  // opnieuw (↻) met hetzelfde level; daarna de gewone levels
  S.samenStart(h, { eigen: { naam: 'x', kaart } }); bezorg(); S.samenStap(g, 1 / 60)
  assert.equal(g.fase, 'speel'); assert.equal(g.gewonnen, false)
  S.samenStart(h); bezorg(); S.samenStap(g, 1 / 60)
  assert.equal(g.eigen, null); assert.equal(g.w.lv.b, S.level(0).b, 'zonder eigen level: weer de gewone levels')
  // een kapotte code doet niets
  const g2 = S.nieuwSamen({ host: false }); S.samenOntvang(g2, { t: 'start', eigen: { naam: 'x', code: 'SL1.kapot!' } })
  assert.equal(g2.fase, 'wacht'); assert.equal(g2.eigen, undefined)
  // een 'level'-bericht van de host verandert een eigen level niet
  S.samenStart(h, { eigen: { naam: 'x', kaart } }); bezorg(); S.samenStap(g, 1 / 60)
  S.samenOntvang(g, { t: 'level', nr: 2, r: 0 }); assert.equal(g.w.lv.b, 22)
  console.log('Sprongbot: samen een eigen level spelen goed')
}

// 18 dec 2026 (Marcel): de camera alleen in een rustig level (📹 in de builder: camera: true); gaat mee naar de vriend
{
  const kaart = (await import('../../levelbewerk.js')).leegLevel(22, 10)
  const h = S.nieuwSamen({ host: true }), g = S.nieuwSamen({ host: false })
  const bezorg = () => { for (const m of h.uit.splice(0)) S.samenOntvang(g, m); for (const m of g.uit.splice(0)) S.samenOntvang(h, m) }
  h.uit.push({ t: 'hallo' }); g.uit.push({ t: 'hallo' }); bezorg()
  assert.equal(S.cameraMag(h), S.LEVELS[0].camera === true, 'de gewone levels: zoals in sprongbot-levels.js')
  S.samenStart(h, { eigen: { naam: 'Rustig', kaart, camera: true } })
  assert.equal(h.uit.find(m => m.t === 'start').eigen.cam, 1, 'de camera gaat mee in het startbericht')
  bezorg(); S.samenStap(g, 1 / 60)
  assert.equal(S.cameraMag(h), true); assert.equal(S.cameraMag(g), true, 'de vriend weet het ook')
  S.samenStart(h, { eigen: { naam: 'Druk', kaart } }); bezorg(); S.samenStap(g, 1 / 60)
  assert.equal(S.cameraMag(h), false); assert.equal(S.cameraMag(g), false, 'zonder 📹: geen camera')
  const L = await import('../../levelbewerk.js')
  const g2 = S.nieuwSamen({ host: false }); S.samenOntvang(g2, { t: 'start', eigen: { naam: 'x', code: L.naarCode(kaart), cam: 'ja' } })
  assert.equal(S.cameraMag(g2), false, 'alleen cam: 1 telt')
  console.log('Sprongbot: camera alleen in een rustig level goed')
}

// 18 dec 2026 (Marcel): de nieuwe stenen in Sprongbot (eigen levels en Studio): hartje, checkpoint; samen ook
{
  const L = await import('../../levelbewerk.js')
  const kaart = L.leegLevel(24, 10); kaart[7] = '..S..h...C....^......D..'
  assert.deepEqual(L.controleer(kaart, { tekens: L.ALLE_TEKENS }), [])
  const spel = S.nieuwSpel({ eigen: { naam: 'Nieuw', kaart } })
  spel.levens = 2
  for (let i = 0; i < 700 && spel.fase === 'speel'; i++) S.stap(spel, 1 / 60, { rechts: true })
  assert.equal(spel.levens, 2, 'hartje (+1) en dan de stekels (-1)')
  assert.deepEqual(spel.checkpoint, { x: 9.5, y: 8 }, 'het checkpoint is onthouden')
  for (let i = 0; i < 90; i++) S.stap(spel, 1 / 60, {})
  assert.equal(spel.w.speler.x, 9.5, 'na de val begin je bij de vlag')
  // samen: een eigen level met de nieuwe stenen gaat als code mee, en een hartje is van jullie samen
  const h = S.nieuwSamen({ host: true }), g = S.nieuwSamen({ host: false })
  const bezorg = () => { for (const m of h.uit.splice(0)) S.samenOntvang(g, m); for (const m of g.uit.splice(0)) S.samenOntvang(h, m) }
  h.uit.push({ t: 'hallo' }); g.uit.push({ t: 'hallo' }); bezorg()
  S.samenStart(h, { eigen: { naam: 'Nieuw', kaart } }); bezorg(); S.samenStap(g, 1 / 60)
  assert.ok(g.eigen && g.w.items.length === 1 && g.w.lv.checkpoints.length === 1, 'de vriend krijgt het level met de nieuwe stenen')
  const l0 = h.levens
  g.w.speler.x = 5.5; S.samenStap(g, 1 / 60, {}); assert.ok(g.w.items[0].weg, 'de vriend pakt het hartje'); bezorg(); S.samenStap(h, 1 / 60)
  assert.ok(h.w.items[0].weg, 'bij de host is het ook weg'); assert.equal(h.levens, Math.min(S.MAX_LEVENS, l0 + 1), 'en jullie krijgen samen een leven erbij')
  console.log('Sprongbot: nieuwe stenen (hartje, checkpoint, samen) goed')
}
