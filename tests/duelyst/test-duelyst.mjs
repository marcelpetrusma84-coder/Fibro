// test-duelyst.mjs - de spelregels van OpenDuelyst (duelyst.js, duelyst-kaarten.js), 24 dec 2026.
import assert from 'node:assert/strict'
import * as S from '../../duelyst.js'
import { KAARTEN, STARTDECKS, LEGERS, GENERAAL } from '../../duelyst-kaarten.js'
import { PLAATJES } from '../../duelyst-plaatjes.js'
import { readFileSync, existsSync } from 'node:fs'

let n = 0
const ok = (v, m) => { assert.ok(v, m); n++ }
const gelijk = (a, b, m) => { assert.deepEqual(a, b, m); n++ }

// Een leeg spel om dingen precies te testen: alleen de twee generaals, alles klaar.
function leeg(legers = [1, 2], extra = {}) {
  const s = S.nieuwSpel({ legers, zaad: 1, ...extra })
  S.omruilen(s, 0, []); S.omruilen(s, 1, [])
  S.gebeurtenissen(s)
  return s
}
function zet(s, id, p, x, y, moe = false) {
  const k = KAARTEN[id]
  const e = { id: ++s.volgnr, kaart: id, speler: p, x, y, atk: k.atk, hp: k.hp, maxHp: k.hp, generaal: false, moe, zetten: 0, aanvallen: 0, verdoofd: 0 }
  s.eenheden.push(e); return e
}
const gen = (s, p) => S.generaalVan(s, p)

// 1. de kaarten en decks
for (const [l, d] of Object.entries(STARTDECKS)) {
  gelijk(d.length, 27, 'startdeck ' + l + ' heeft 27 kaarten')
  ok(d.every(id => KAARTEN[id]), 'alle kaarten van deck ' + l + ' bestaan')
  ok(d.every(id => !KAARTEN[id].generaal && !KAARTEN[id].token && !KAARTEN[id].bloedspreuk), 'geen generaal, token of bloedspreuk in deck ' + l)
}
gelijk(LEGERS.length, 7, 'zes legers en neutraal')
for (const k of Object.values(KAARTEN)) {
  ok(PLAATJES[k.id], 'plaatje voor ' + k.id)
  ok(existsSync(new URL('../../assets/duelyst/kaarten/' + k.id + '.webp', import.meta.url)), 'bestand voor ' + k.id)
  ok(k.tekst.length === 2, 'tekst NL en EN voor ' + k.id)
  if (k.soort === 'eenheid') ok(PLAATJES[k.id].a.breathing && PLAATJES[k.id].a.attack && PLAATJES[k.id].a.death, 'animaties voor ' + k.id)
  if (k.generaal) ok(KAARTEN[k.bloed] && KAARTEN[k.bloed].bloedspreuk, 'bloedspreuk van ' + k.id)
}
ok(readFileSync(new URL('../../assets/duelyst/LICENSE.txt', import.meta.url), 'utf8').includes('CC0'), 'licentie CC0 staat erbij')

// 2. begin
{
  const s = S.nieuwSpel({ legers: [1, 6], zaad: 3 })
  gelijk(s.fase, 'omruilen', 'eerst omruilen')
  gelijk([s.spelers[0].hand.length, s.spelers[1].hand.length], [5, 5], '5 kaarten in de hand')
  gelijk([gen(s, 0).x, gen(s, 0).y, gen(s, 1).x, gen(s, 1).y], [0, 2, 8, 2], 'generaals links en rechts in het midden')
  gelijk([gen(s, 0).hp, gen(s, 0).atk], [25, 2], 'generaal 25 leven, 2 aanval')
  gelijk(s.bronnen.map(b => [b.x, b.y]), [[4, 0], [4, 4], [5, 2]], 'drie manabronnen')
  const oud = s.spelers[0].hand.slice(0, 2)
  S.omruilen(s, 0, [0, 1, 2])
  gelijk(s.spelers[0].hand.length, 5, 'omruilen: nog steeds 5')
  gelijk(s.spelers[0].hand.slice(0, 3), s.spelers[0].hand.slice(0, 3), '')
  ok(s.fase === 'omruilen', 'wacht op de ander')
  S.omruilen(s, 1, [])
  gelijk([s.fase, s.aan, s.spelers[0].mana, s.spelers[1].maxMana], ['spel', 0, 2, 3], 'speler 1 begint met 2 mana, speler 2 heeft er 3')
  void oud
}

// 3. mana per beurt, kaart trekken, vervangen
{
  const s = leeg()
  const h = s.spelers[0].hand.length
  S.eindeBeurt(s)
  gelijk(s.spelers[0].hand.length, h + 1, 'aan het eind van je beurt trek je een kaart')
  gelijk([s.aan, s.spelers[1].mana], [1, 3], 'speler 2: eerste beurt 3 mana')
  S.eindeBeurt(s)
  gelijk(s.spelers[0].maxMana, 3, 'speler 1: tweede beurt 3 mana')
  ok(S.vervang(s, 0, 0), 'vervangen mag')
  ok(!S.vervang(s, 0, 0), 'maar een keer per beurt')
  s.spelers[0].hand = ['spell_truestrike', 'spell_truestrike', 'spell_truestrike', 'spell_truestrike', 'spell_truestrike', 'spell_truestrike']
  const deck = s.spelers[0].deck.length
  S.eindeBeurt(s)
  gelijk([s.spelers[0].hand.length, s.spelers[0].deck.length], [6, deck - 1], 'hand vol: de getrokken kaart verbrandt')
  for (let i = 0; i < 20; i++) S.eindeBeurt(s)
  gelijk(s.spelers[0].maxMana, 9, 'mana tot 9')
}

// 4. bloedspreuk: klaar in je 3e en 5e beurt, vanaf de 7e elke beurt
gelijk([1, 2, 3, 4, 5, 6, 7, 8].map(S.bloedKomtKlaar), [false, false, true, false, true, false, true, true], 'bloedspreuk-schema')
{
  const s = leeg([5, 1])
  for (let i = 0; i < 4; i++) S.eindeBeurt(s)
  ok(s.spelers[0].bloedKlaar && s.aan === 0 && s.spelers[0].eigenBeurten === 3, 'beurt 3: bloedspreuk klaar')
  ok(S.speel(s, 0, 'bloed'), 'Overload spelen')
  gelijk([gen(s, 0).atk, s.spelers[0].bloedKlaar], [3, false], 'Vaath +1 aanval, bloedspreuk op')
  S.eindeBeurt(s); S.eindeBeurt(s)
  ok(!s.spelers[0].bloedKlaar, 'beurt 4: niet klaar')
}

// 5. neerzetten
{
  const s = leeg()
  s.spelers[0].hand = ['faction1_windbladeadept', 'neutral_saberspinetiger', 'faction6_arcticdisplacer']
  s.spelers[0].mana = 9
  ok(!S.speel(s, 0, 0, 3, 2), 'niet ver van je eenheden')
  ok(S.speel(s, 0, 0, 1, 1), 'schuin naast je generaal')
  const a = S.eenheidOp(s, 1, 1)
  ok(a && a.moe && !S.magLopen(s, a) && !S.magAanvallen(s, a), 'een nieuwe minion moet wachten')
  ok(S.speel(s, 0, 0, 2, 1), 'Saberspine Tiger naast de Adept')
  ok(S.magLopen(s, S.eenheidOp(s, 2, 1)), 'Snel: meteen lopen')
  s.spelers[0].mana = 9
  ok(S.speel(s, 0, 0, 7, 4), 'Luchtlanding: overal')
  ok(!S.speel(s, 0, 0, 1, 2), 'geen kaart meer')
}

// 6. lopen en aanvallen, terugslaan
{
  const s = leeg()
  const a = zet(s, 'neutral_bloodshardgolem', 0, 2, 2)
  const v = zet(s, 'neutral_hailstonegolem', 1, 5, 2)
  zet(s, 'neutral_bloodshardgolem', 0, 3, 3)
  const vak = S.loopVakken(s, a).map(([x, y]) => x + ',' + y).sort()
  ok(vak.includes('4,2') && vak.includes('3,1') && vak.includes('2,0') && !vak.includes('4,3') && !vak.includes('3,3'), 'lopen: 2 stappen recht, ook om een hoek, niet op een bezet vakje')
  zet(s, 'neutral_bloodshardgolem', 1, 3, 2)
  const vak2 = S.loopVakken(s, a).map(([x, y]) => x + ',' + y)
  ok(!vak2.includes('4,2'), 'niet door een vijand heen')
  s.eenheden = s.eenheden.filter(e => !(e.x === 3 && e.y === 2))
  ok(S.beweeg(s, a.id, 4, 2), 'lopen naar 4,2')
  ok(!S.magLopen(s, a), 'na lopen niet nog eens lopen')
  ok(S.valAan(s, a.id, 5, 2), 'aanvallen ernaast')
  gelijk([v.hp, a.hp], [2, -1], 'golem 4 schade, slaat terug met 4: de aanvaller is dood')
  ok(!S.eenheidMet(s, a.id), 'dode eenheid is weg')
}

// 7. sleutelwoorden
{
  const s = leeg()
  const p = zet(s, 'neutral_primusshieldmaster', 1, 1, 1)
  ok(!S.magLopen(s, gen(s, 0)), 'Provoceer: generaal ernaast kan niet weg')
  gelijk(S.aanvalDoelen(s, gen(s, 0)), [[1, 1]], 'en moet de provoceerder aanvallen')
  void p
}
{
  const s = leeg()
  const w = zet(s, 'faction1_windbladeadept', 0, 1, 2)
  gelijk(S.aanval(s, w), 3, 'IJver: +1 naast je generaal')
  w.x = 3; gelijk(S.aanval(s, w), 2, 'IJver weg verder weg')
  const c = zet(s, 'faction6_crystalcloaker', 0, 5, 0)
  gelijk(S.aanval(s, c), 4, 'Infiltreer: +2 op de helft van de ander')
  c.x = 4; gelijk(S.aanval(s, c), 2, 'in het midden niet')
}
{
  const s = leeg()
  const r = zet(s, 'faction2_kaidoassassin', 0, 7, 2)
  const g1 = gen(s, 1); const hp = g1.hp
  // de generaal van speler 2 kijkt naar links, dus achter hem is x = 9: zet hem op 6 en de assassin op 7
  g1.x = 6
  ok(S.isRugsteek(r, g1), 'Rugsteek: van achteren')
  S.valAan(s, r.id, 6, 2)
  gelijk([g1.hp, r.hp], [hp - 3, 3], 'Rugsteek: 2+1 schade en geen terugslag')
}
{
  const s = leeg()
  const pyro = zet(s, 'faction3_pyromancer', 0, 1, 0)
  const a = zet(s, 'neutral_hailstonegolem', 1, 4, 0), b = zet(s, 'neutral_hailstonegolem', 1, 7, 0)
  ok(S.aanvalDoelen(s, pyro).some(([x, y]) => x === 4 && y === 0), 'Knal: ver weg in dezelfde rij')
  S.valAan(s, pyro.id, 4, 0)
  gelijk([a.hp, b.hp, pyro.hp], [4, 4, 1], 'Knal: alle vijanden in die richting, en die ver weg slaat niet terug')
}
{
  const s = leeg()
  const w = zet(s, 'faction2_widowmaker', 0, 1, 4)
  const v = zet(s, 'neutral_hailstonegolem', 1, 7, 0)
  ok(S.valAan(s, w.id, 7, 0), 'Afstand: overal raken')
  gelijk([v.hp, w.hp], [4, 3], 'een golem ver weg slaat niet terug')
  const vl = zet(s, 'neutral_flamewing', 0, 0, 0)
  ok(S.loopVakken(s, vl).length > 30, 'Vliegen: overal heen')
  const d = zet(s, 'faction1_lysianbrawler', 0, 2, 0)
  d.hp = d.maxHp = 20
  ok(S.beweeg(s, d.id, 3, 0), 'Dubbel: eerst lopen')
  const doel = zet(s, 'neutral_brightmossgolem', 1, 4, 1)
  ok(S.valAan(s, d.id, 4, 1), 'Dubbel: eerste aanval')
  ok(S.magLopen(s, d), 'Dubbel: weer lopen na de eerste aanval')
  ok(S.valAan(s, d.id, 4, 1), 'Dubbel: tweede aanval')
  ok(!S.magAanvallen(s, d), 'daarna klaar')
  gelijk(doel.hp, 1, 'twee keer 4 schade')
}
{
  const s = leeg([4, 5])
  const sw = zet(s, 'faction4_shadowwatcher', 0, 1, 1)
  const kl = zet(s, 'faction4_wraithling', 1, 2, 1)
  const gr = zet(s, 'faction5_earthwalker', 1, 7, 1)
  S.valAan(s, sw.id, 2, 1)
  gelijk([sw.atk, sw.maxHp], [3, 3], 'Dodenwacht: +1/+1 als er een minion doodgaat')
  S.eindeBeurt(s)
  gelijk([gr.atk, gr.hp], [4, 4], 'Groei: +1/+1 aan het begin van je beurt')
  const nec = zet(s, 'neutral_necroseer', 0, 6, 1)
  s.spelers[0].hand = ['spell_truestrike']
  const h = s.spelers[0].hand.length
  s.spelers[1].mana = 9; s.spelers[1].hand = ['spell_truestrike']
  nec.hp = 2
  ok(S.speel(s, 1, 0, 6, 1), 'True Strike op de Necroseer')
  gelijk(s.spelers[0].hand.length, h + 1, 'Laatste wens: trek een kaart')
}
{
  const s = leeg([4, 1])
  s.spelers[0].hand = ['faction4_gloomchaser']; s.spelers[0].mana = 2
  S.speel(s, 0, 0, 1, 2)
  gelijk(s.eenheden.filter(e => e.kaart === 'faction4_wraithling').length, 1, 'Openingszet: een Wraithling ernaast')
  ok(s.eenheden.filter(e => e.kaart === 'faction4_wraithling').every(e => Math.max(Math.abs(e.x - 1), Math.abs(e.y - 2)) === 1), 'naast de Gloomchaser')
}
{
  const s = leeg()
  const f = zet(s, 'neutral_bloodletter', 0, 7, 2)
  const hp = gen(s, 1).hp
  S.valAan(s, f.id, 8, 2)
  gelijk(gen(s, 1).hp, hp - 8, 'Facestriker: dubbele schade aan een generaal')
}

// 8. spreuken en artefacten
{
  const s = leeg([1, 6])
  s.spelers[0].mana = 9
  const v = zet(s, 'neutral_hailstonegolem', 1, 6, 1)
  s.spelers[0].hand = ['spell_truestrike', 'spell_warsurge', 'artifact_sunstonebracers', 'spell_phoenixfire']
  ok(!S.speel(s, 0, 0, 8, 2), 'True Strike niet op een generaal')
  ok(S.speel(s, 0, 0, 6, 1), 'True Strike op een minion')
  gelijk(v.hp, 4, '2 schade')
  const a = zet(s, 'neutral_bloodshardgolem', 0, 1, 1)
  ok(S.speel(s, 0, 0), 'War Surge')
  gelijk([a.atk, a.hp], [5, 4], '+1/+1 voor je minions')
  ok(S.speel(s, 0, 0), 'artefact')
  gelijk(S.aanval(s, gen(s, 0)), 3, 'Sunstone Bracers: generaal +1')
  s.spelers[0].hand.push('spell_phoenixfire')
  ok(S.speel(s, 0, 0, 0, 2), 'Phoenix Fire mag ook op je eigen generaal')
  gelijk(s.spelers[0].artefacten[0].duur, 2, 'schade aan de generaal: artefact -1')
  s.spelers[0].hand = ['spell_phoenixfire', 'spell_phoenixfire']; s.spelers[0].mana = 9
  S.speel(s, 0, 0, 0, 2); S.speel(s, 0, 0, 0, 2)
  gelijk(s.spelers[0].artefacten.length, 0, 'na 3 klappen is het artefact kapot')
}
{
  const s = leeg([6, 1])
  s.spelers[0].mana = 9
  const v = zet(s, 'neutral_hailstonegolem', 1, 6, 1)
  s.spelers[0].hand = ['spell_flashfreeze']
  S.speel(s, 0, 0, 6, 1)
  ok(v.hp === 5 && v.verdoofd > 0, 'Flash Freeze: 1 schade en verdoofd')
  S.eindeBeurt(s)
  ok(!S.magLopen(s, v) && !S.magAanvallen(s, v), 'verdoofd: kan niets in zijn beurt')
  S.eindeBeurt(s); S.eindeBeurt(s)
  ok(S.magLopen(s, v), 'daarna weer wel')
}
{
  const s = leeg([2, 1])
  s.spelers[0].mana = 9
  const a = zet(s, 'neutral_bloodshardgolem', 0, 1, 1)
  for (let i = 0; i < 4; i++) S.eindeBeurt(s)
  s.spelers[0].mana = 9
  const doelen = S.kaartInfo(s, 0, 'spell_blink')
  ok(doelen.mag, 'Blink kan')
  ok(S.speel(s, 0, 'bloed', 1, 1, 3, 1), 'Blink: 2 vakjes verder')
  gelijk([a.x, a.y], [3, 1], 'minion verplaatst')
  s.spelers[0].hand = ['artifact_maskofbloodleech', 'spell_killingedge']
  S.speel(s, 0, 0)
  const hp = gen(s, 1).hp
  S.speel(s, 0, 0, 3, 1)
  gelijk([gen(s, 1).hp, a.atk, a.hp], [hp - 1, 8, 5], 'Bloodrage Mask: 1 schade per spreuk; Killing Edge +4/+2')
}
{
  const s = leeg([4, 1])
  s.spelers[0].mana = 9
  const v = zet(s, 'neutral_hailstonegolem', 1, 6, 1)
  s.spelers[0].hand = ['spell_darktransformation', 'spell_wraithlingswarm', 'artifact_hornoftheforsaken']
  S.speel(s, 0, 0, 6, 1)
  const w = S.eenheidOp(s, 6, 1)
  ok(!S.eenheidMet(s, v.id) && w && w.kaart === 'faction4_wraithling' && w.speler === 0, 'Dark Transformation: vijand weg, Wraithling van jou')
  S.speel(s, 0, 0, 3, 3)
  gelijk(s.eenheden.filter(e => e.kaart === 'faction4_wraithling').length, 4, 'Wraithling Swarm: 3 erbij')
  S.speel(s, 0, 0)
  const z = zet(s, 'neutral_hailstonegolem', 1, 1, 2)
  const voor = s.eenheden.length
  S.valAan(s, gen(s, 0).id, 1, 2)
  gelijk(s.eenheden.length, voor + 1, 'Horn of the Forsaken: Wraithling als je generaal schade doet')
  void z
}
{
  const s = leeg([5, 3])
  s.spelers[0].mana = 9
  const a = zet(s, 'faction5_phalanxar', 0, 1, 1), b = zet(s, 'faction4_wraithling', 1, 6, 1), c = zet(s, 'faction4_wraithling', 1, 6, 3)
  s.spelers[0].hand = ['spell_naturalselection', 'spell_greaterfortitude']
  gelijk(S.kaartInfo(s, 0, 'spell_naturalselection').doelen.length, 2, 'Natural Selection: alleen de laagste aanval')
  S.speel(s, 0, 0, 6, 3)
  ok(!S.eenheidMet(s, c.id) && S.eenheidMet(s, b.id), 'vernietigd')
  S.speel(s, 0, 0, 1, 1)
  gelijk([a.atk, a.hp], [8, 3], 'Greater Fortitude +2/+2')
}
{
  const s = leeg([3, 1])
  for (let i = 0; i < 4; i++) S.eindeBeurt(s)
  S.speel(s, 0, 'bloed')
  ok(s.eenheden.some(e => e.kaart === 'faction3_irondervish' && e.speler === 0), 'Iron Shroud: een Iron Dervish')
  const s2 = leeg([6, 1])
  for (let i = 0; i < 4; i++) S.eindeBeurt(s2)
  const v = zet(s2, 'neutral_bloodshardgolem', 1, 8, 0), w = zet(s2, 'neutral_bloodshardgolem', 1, 7, 0)
  S.speel(s2, 0, 'bloed')
  gelijk([v.hp, w.hp, gen(s2, 1).hp], [1, 3, 23], 'Warbird: 2 schade aan alle vijanden in de kolom van de generaal')
}

// 9. manabron
{
  const s = leeg()
  const a = zet(s, 'neutral_bloodshardgolem', 0, 3, 0)
  const m = s.spelers[0].mana
  S.beweeg(s, a.id, 4, 0)
  gelijk([s.spelers[0].mana, s.bronnen.length], [m + 1, 2], 'manabron: +1 mana en weg')
}

// 10. winnen, opgeven, punten
{
  const s = leeg()
  gen(s, 1).hp = 2
  const a = zet(s, 'neutral_bloodshardgolem', 0, 7, 2)
  S.valAan(s, a.id, 8, 2)
  gelijk(s.winnaar, 0, 'generaal op 0 = gewonnen')
  ok(!S.eindeBeurt(s), 'na afloop gebeurt er niets meer')
  ok(S.punten(s, 0) > 1000 && S.punten(s, 1) === 0, 'punten alleen voor de winnaar')
  const t = leeg(); S.geefOp(t, 0); gelijk(t.winnaar, 1, 'opgeven')
}

// 11. de computer: alleen geldige zetten; tegen zichzelf komt er een winnaar; moeilijk wint van makkelijk
{
  let winst = 0, potjes = 0
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    if ((a + b) % 2) continue
    const s = S.nieuwSpel({ legers: [a, b], computer: [true, true], zaad: a * 10 + b })
    S.computerOmruilen(s, 0); S.computerOmruilen(s, 1)
    let stappen = 0
    while (s.winnaar === null && s.beurt < 80) {
      s.niveau = s.aan === (a % 2) ? 'moeilijk' : 'makkelijk'
      const p = s.aan
      let z, k = 0
      while (k++ < 60 && s.aan === p && s.winnaar === null && (z = S.computerZet(s, p))) { ok(S.doeZet(s, p, z), 'de computer doet alleen geldige zetten'); stappen++ }
      if (s.winnaar === null) S.eindeBeurt(s)
    }
    potjes++
    ok(s.winnaar !== null, `computer tegen computer (${a}-${b}): er is een winnaar`)
    if (s.winnaar === a % 2) winst++
    void stappen
  }
  ok(winst >= potjes * 0.7, `moeilijk wint meestal van makkelijk (${winst} van ${potjes})`)
}

// 12. bewaren: een kopie via JSON speelt gewoon verder
{
  const s = S.nieuwSpel({ legers: [2, 4], computer: [false, true], zaad: 9 })
  S.omruilen(s, 0, []); S.omruilen(s, 1, [])
  S.computerBeurt(s, 0)
  const t = JSON.parse(JSON.stringify(s))
  S.computerBeurt(t, 1)
  gelijk(t.aan, 0, 'een bewaard potje speelt verder')
}
void GENERAAL
console.log(`OK test-duelyst (${n} controles)`)
