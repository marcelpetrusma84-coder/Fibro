// test-duelyst.mjs - de spelregels van OpenDuelyst (duelyst.js, duelyst-kaarten.js), 24 dec 2026; stap 2 (alle kaarten
// van de basisset, decks bouwen): 25 dec 2026.
import assert from 'node:assert/strict'
import * as S from '../../duelyst.js'
import { KAARTEN, STARTDECKS, LEGERS, GENERAALS, VERZAMELING, WERK } from '../../duelyst-kaarten.js'
import { RIJEN } from '../../duelyst-kaartdata.js'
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
  const e = { id: ++s.volgnr, kaart: id, speler: p, x, y, schade: 0, mods: [], gedispeld: false, generaal: false, moe, zetten: 0, aanvallen: 0, verdoofd: 0 }
  s.eenheden.push(e); return e
}
const gen = (s, p) => S.generaalVan(s, p)
const hp = (s, e) => S.leven(s, e), atk = (s, e) => S.aanval(s, e)
const hand = (s, p, ...ids) => { s.spelers[p].hand = ids; s.spelers[p].mana = 9 }

// 1. de kaarten, decks en plaatjes
gelijk(RIJEN.length, 368, '368 kaarten in de basisset (met generaals, tokens en bloedspreuken)')
gelijk(Object.keys(KAARTEN).length, 368, 'elke rij is een kaart')
ok(Object.keys(KAARTEN).every(id => WERK[id]), 'elke kaart heeft een werking en een Nederlandse tekst')
gelijk(VERZAMELING.length, 299, '299 kaarten voor in een deck')
for (const l of [1, 2, 3, 4, 5, 6]) gelijk(GENERAALS[l].length, 3, 'drie generaals voor leger ' + l)
for (const [l, d] of Object.entries(STARTDECKS)) {
  gelijk(d.length, 27, 'startdeck ' + l + ' heeft 27 kaarten')
  ok(d.every(id => S.magInDeck(id, +l)), 'alle kaarten van deck ' + l + ' mogen in een deck')
}
gelijk(LEGERS.length, 7, 'zes legers en neutraal')
for (const k of Object.values(KAARTEN)) {
  ok(PLAATJES[k.id] && existsSync(new URL('../../assets/duelyst/kaarten/' + k.id + '.webp', import.meta.url)), 'plaatje voor ' + k.id)
  ok(k.tekst.length === 2 && typeof k.tekst[0] === 'string', 'tekst NL en EN voor ' + k.id)
  if (k.tekst[1] && !k.token) ok(k.tekst[0].length > 0, 'Nederlandse tekst voor ' + k.id)
  if (k.soort === 'eenheid') ok(PLAATJES[k.id].a.breathing && PLAATJES[k.id].a.attack && PLAATJES[k.id].a.death, 'animaties voor ' + k.id)
  if (k.soort === 'spreuk') ok(typeof k.werk === 'function', 'werking voor spreuk ' + k.id)
  if (k.generaal) ok(KAARTEN[k.bloed] && KAARTEN[k.bloed].bloedspreuk, 'bloedspreuk van ' + k.id)
}
ok(readFileSync(new URL('../../assets/duelyst/LICENSE.txt', import.meta.url), 'utf8').includes('CC0'), 'licentie CC0 staat erbij')

// 2. begin
{
  const s = S.nieuwSpel({ legers: [1, 6], zaad: 3 })
  gelijk(s.fase, 'omruilen', 'eerst omruilen')
  gelijk([s.spelers[0].hand.length, s.spelers[1].hand.length], [5, 5], '5 kaarten in de hand')
  gelijk([gen(s, 0).x, gen(s, 0).y, gen(s, 1).x, gen(s, 1).y], [0, 2, 8, 2], 'generaals links en rechts in het midden')
  gelijk([hp(s, gen(s, 0)), atk(s, gen(s, 0))], [25, 2], 'generaal 25 leven, 2 aanval')
  gelijk(s.bronnen.map(b => [b.x, b.y]), [[4, 0], [4, 4], [5, 2]], 'drie manabronnen')
  const voor = s.spelers[0].hand.slice()
  S.omruilen(s, 0, [0, 1, 2])
  gelijk(s.spelers[0].hand.slice(0, 3), voor.slice(2), 'omruilen: maximaal 2, de rest blijft')
  ok(s.fase === 'omruilen', 'wacht op de ander')
  S.omruilen(s, 1, [])
  gelijk([s.fase, s.aan, s.spelers[0].mana, s.spelers[1].maxMana], ['spel', 0, 2, 3], 'speler 1 begint met 2 mana, speler 2 heeft er 3')
  const g = S.nieuwSpel({ decks: [{ leger: 4, generaal: 'faction4_thirdgeneral', kaarten: STARTDECKS[4] }, { leger: 2, generaal: 'faction2_altgeneral', kaarten: STARTDECKS[2] }], zaad: 2 })
  gelijk([gen(g, 0).kaart, gen(g, 1).kaart], ['faction4_thirdgeneral', 'faction2_altgeneral'], 'eigen deck met een andere generaal')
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
  zet(s, 'neutral_aethermaster', 0, 1, 1)
  ok(S.vervang(s, 0, 0), 'Aethermaster: een keer extra')
  s.spelers[0].hand = Array(6).fill('spell_truestrike')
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
  gelijk([atk(s, gen(s, 0)), s.spelers[0].bloedKlaar], [3, false], 'Vaath +1 aanval, bloedspreuk op')
}

// 5. neerzetten
{
  const s = leeg()
  hand(s, 0, 'faction1_windbladeadept', 'neutral_saberspinetiger', 'faction6_arcticdisplacer')
  ok(!S.speel(s, 0, 0, 3, 2), 'niet ver van je eenheden')
  ok(S.speel(s, 0, 0, 1, 1), 'schuin naast je generaal')
  const a = S.eenheidOp(s, 1, 1)
  ok(a && a.moe && !S.magLopen(s, a) && !S.magAanvallen(s, a), 'een nieuwe minion moet wachten')
  ok(S.speel(s, 0, 0, 2, 1), 'Saberspine Tiger naast de Adept')
  ok(S.magLopen(s, S.eenheidOp(s, 2, 1)), 'Snel: meteen lopen')
  s.spelers[0].mana = 9
  ok(S.speel(s, 0, 0, 7, 4), 'Luchtlanding: overal')
}

// 6. lopen en aanvallen, terugslaan
{
  const s = leeg()
  const a = zet(s, 'neutral_bloodshardgolem', 0, 2, 2)
  const v = zet(s, 'neutral_hailstonegolem', 1, 5, 2)
  zet(s, 'neutral_bloodshardgolem', 0, 3, 3)
  const vak = S.loopVakken(s, a).map(([x, y]) => x + ',' + y)
  ok(vak.includes('4,2') && vak.includes('3,1') && vak.includes('2,0') && !vak.includes('4,3') && !vak.includes('3,3'), 'lopen: 2 stappen recht, ook om een hoek, niet op een bezet vakje')
  ok(S.beweeg(s, a.id, 4, 2), 'lopen naar 4,2')
  ok(!S.magLopen(s, a), 'na lopen niet nog eens lopen')
  ok(S.valAan(s, a.id, 5, 2), 'aanvallen ernaast')
  gelijk(hp(s, v), 2, 'golem 4 schade')
  ok(!S.eenheidMet(s, a.id), 'de Hailstone slaat terug met 4: de aanvaller is dood')
}

// 7. sleutelwoorden
{
  const s = leeg()
  zet(s, 'neutral_primusshieldmaster', 1, 1, 1)
  ok(!S.magLopen(s, gen(s, 0)), 'Provoceer: generaal ernaast kan niet weg')
  gelijk(S.aanvalDoelen(s, gen(s, 0)), [[1, 1]], 'en moet de provoceerder aanvallen')
}
{
  const s = leeg()
  const w = zet(s, 'faction1_windbladeadept', 0, 1, 2)
  gelijk(atk(s, w), 3, 'IJver: +1 naast je generaal')
  w.x = 3; gelijk(atk(s, w), 2, 'IJver weg verder weg')
  const c = zet(s, 'faction6_crystalcloaker', 0, 5, 0)
  gelijk(atk(s, c), 4, 'Infiltreer: +2 op de helft van de ander')
  const r = zet(s, 'faction6_arcticrhyno', 0, 6, 4)
  ok(S.heeft(s, r, 'dubbel') && atk(s, r) === 7, 'Infiltreer: Frosthorn Rhyno krijgt +1 en Dubbel')
  const k = zet(s, 'faction1_kingsguard', 0, 1, 3)
  ok(S.heeft(s, k, 'provoceer'), 'IJver: Crestfallen krijgt Provoceer naast de generaal')
}
{
  const s = leeg()
  const r = zet(s, 'faction2_kaidoassassin', 0, 7, 2)
  const g1 = gen(s, 1), h = hp(s, g1)
  g1.x = 6
  ok(S.isRugsteek(s, r, g1), 'Rugsteek: van achteren')
  S.valAan(s, r.id, 6, 2)
  gelijk([hp(s, g1), hp(s, r)], [h - 3, 3], 'Rugsteek: 2+1 schade en geen terugslag')
}
{
  const s = leeg()
  const pyro = zet(s, 'faction3_pyromancer', 0, 1, 0)
  const a = zet(s, 'neutral_hailstonegolem', 1, 4, 0), b = zet(s, 'neutral_hailstonegolem', 1, 7, 0)
  S.valAan(s, pyro.id, 4, 0)
  gelijk([hp(s, a), hp(s, b), hp(s, pyro)], [4, 4, 1], 'Knal: alle vijanden in die richting, en die ver weg slaat niet terug')
}
{
  const s = leeg()
  const f = zet(s, 'neutral_serpenti', 0, 4, 2)
  const a = zet(s, 'faction4_wraithling', 1, 5, 2), b = zet(s, 'faction4_wraithling', 1, 3, 1), c = zet(s, 'faction4_wraithling', 1, 6, 2)
  S.valAan(s, f.id, 5, 2)
  ok(!S.eenheidMet(s, a.id) && !S.eenheidMet(s, b.id) && S.eenheidMet(s, c.id), 'Razernij: alle vijanden om de aanvaller heen')
  const m = zet(s, 'neutral_mechaz0rchassis', 1, 7, 4)
  hand(s, 0, 'spell_phoenixfire')
  S.speel(s, 0, 0, 7, 4)
  gelijk(hp(s, m), 4, 'Krachtveld: de eerste schade van de beurt gaat er niet af')
}
{
  const s = leeg()
  const w = zet(s, 'faction2_widowmaker', 0, 1, 4)
  const v = zet(s, 'neutral_hailstonegolem', 1, 7, 0)
  ok(S.valAan(s, w.id, 7, 0), 'Afstand: overal raken')
  gelijk([hp(s, v), hp(s, w)], [4, 3], 'een golem ver weg slaat niet terug')
  ok(S.loopVakken(s, zet(s, 'neutral_flamewing', 0, 0, 0)).length > 30, 'Vliegen: overal heen')
  const d = zet(s, 'faction1_lysianbrawler', 0, 2, 0); d.mods.push({ hp: 20 })
  const doel = zet(s, 'neutral_brightmossgolem', 1, 4, 1)
  ok(S.beweeg(s, d.id, 3, 0) && S.valAan(s, d.id, 4, 1), 'Dubbel: lopen en aanvallen')
  ok(S.magLopen(s, d) && S.valAan(s, d.id, 4, 1), 'Dubbel: nog een keer')
  ok(!S.magAanvallen(s, d), 'daarna klaar')
  gelijk(hp(s, doel), 1, 'twee keer 4 schade')
  zet(s, 'neutral_windstopper', 1, 8, 4)
  gelijk(S.aanvalDoelen(s, zet(s, 'neutral_firespitter', 0, 0, 4)), [[8, 4]], 'Wind Stopper: afstandsaanvallers moeten hem eerst aanvallen')
}
{
  const s = leeg([4, 5])
  const sw = zet(s, 'faction4_shadowwatcher', 0, 1, 1)
  zet(s, 'faction4_wraithling', 1, 2, 1)
  const gr = zet(s, 'faction5_earthwalker', 1, 7, 1)
  S.valAan(s, sw.id, 2, 1)
  gelijk([atk(s, sw), S.maxLeven(s, sw)], [3, 3], 'Dodenwacht: +1/+1 als er een minion doodgaat')
  S.eindeBeurt(s)
  gelijk([atk(s, gr), hp(s, gr)], [4, 4], 'Groei: +1/+1 aan het begin van je beurt')
}
{
  const s = leeg()
  const f = zet(s, 'neutral_bloodletter', 0, 7, 2)
  const h = hp(s, gen(s, 1))
  S.valAan(s, f.id, 8, 2)
  gelijk(hp(s, gen(s, 1)), h - 8, 'Facestriker: dubbele schade aan een generaal')
}

// 8. dispel, genezen, transformeren, overnemen, terug naar de hand
{
  const s = leeg([1, 6])
  const a = zet(s, 'faction1_silverguardknight', 1, 1, 1)
  a.mods.push({ atk: 3, hp: 3 })
  hand(s, 0, 'spell_sunbloom')
  S.speel(s, 0, 0, 1, 1)
  ok(a.gedispeld && !S.heeft(s, a, 'provoceer') && atk(s, a) === 1 && S.maxLeven(s, a) === 5, 'Dispel: geen Provoceer en geen buffs meer')
  const b = zet(s, 'neutral_hailstonegolem', 0, 3, 3); b.schade = 4
  const l = zet(s, 'faction1_lightchaser', 0, 3, 4)
  hand(s, 0, 'spell_sundropelixir')
  S.speel(s, 0, 0, 3, 3)
  gelijk([hp(s, b), atk(s, l)], [6, 4], 'genezen tot het maximum; Lightchaser krijgt +1/+1')
  zet(s, 'neutral_dragonebonegolem', 1, 6, 3)
  hand(s, 0, 'spell_aspectofthewolf')
  S.speel(s, 0, 0, 6, 3)
  const w = S.eenheidOp(s, 6, 3)
  ok(w.kaart === 'faction6_wolfaspect' && w.speler === 1 && atk(s, w) === 3, 'Aspect of the Ravager: een 3/3 zonder eigenschappen')
}
{
  const s = leeg([3, 1])
  const v = zet(s, 'neutral_hailstonegolem', 1, 1, 1)
  hand(s, 0, 'spell_enslave', 'spell_icecage')
  S.speel(s, 0, 0, 1, 1)
  ok(v.speler === 0 && v.moe, 'Dominate Will: de minion is van jou (en moet wachten)')
  const h = s.spelers[0].hand.length
  S.speel(s, 0, 0, 1, 1)
  ok(!S.eenheidMet(s, v.id) && s.spelers[0].hand.length === h, 'Hailstone Prison: terug naar de hand van de eigenaar (nu jij)')
}

// 9. schaduwkruip, eieren, wedergeboorte, muren, vluchtig
{
  const s = leeg([4, 1])
  hand(s, 0, 'spell_shadownova')
  S.speel(s, 0, 0, 3, 1)
  gelijk(s.kruip.length, 4, 'Shadow Nova: 4 vakjes schaduwkruip')
  const j = zet(s, 'faction4_abyssaljuggernaut', 0, 0, 0)
  gelijk([atk(s, j), hp(s, j)], [7, 7], 'Abyssal Juggernaut: +1/+1 per kruip')
  const v = zet(s, 'neutral_hailstonegolem', 1, 3, 1)
  S.eindeBeurt(s)
  gelijk(hp(s, v), 5, 'schaduwkruip: 1 schade aan een vijand die erop staat aan het eind van jouw beurt')
}
{
  const s = leeg([5, 1])
  const y = zet(s, 'faction5_youngsilithar', 0, 2, 2)
  hand(s, 0, 'spell_truestrike', 'spell_truestrike')
  S.speel(s, 0, 0, 2, 2); S.speel(s, 0, 0, 2, 2)
  const e = S.eenheidOp(s, 2, 2)
  ok(!S.eenheidMet(s, y.id) && e && e.kaart === 'faction5_egg' && e.ei === 'faction5_youngsilithar', 'Wedergeboorte: een ei op zijn vakje')
  S.eindeBeurt(s)
  ok(S.eenheidOp(s, 2, 2).kaart === 'faction5_egg', 'het ei komt niet in de beurt van de ander uit')
  S.eindeBeurt(s)
  ok(S.eenheidOp(s, 2, 2).kaart === 'faction5_youngsilithar', 'maar aan het begin van je eigen beurt')
}
{
  const s = leeg([6, 1])
  hand(s, 0, 'spell_gravitywell')
  S.speel(s, 0, 0, 4, 2)
  const m = s.eenheden.filter(e => e.kaart === 'faction6_gravitywell')
  gelijk(m.length, 4, 'Gravity Well: vier muren')
  ok(m.every(e => S.heeft(s, e, 'provoceer') && S.snelheid(s, e) === 0), 'muren met Provoceer die niet lopen')
  const s3 = leeg([3, 1])
  zet(s3, 'faction3_brazierredsand', 0, 1, 1)
  S.eindeBeurt(s3); S.eindeBeurt(s3)
  const d1 = s3.eenheden.find(e => e.kaart === 'faction3_dervish')
  ok(d1, 'Obelysk: een Wind Dervish aan het begin van je beurt')
  S.eindeBeurt(s3)
  ok(!S.eenheidMet(s3, d1.id), 'Wind Dervish is vluchtig: weg aan het eind van je beurt')
}

// 10. kosten, spelermods, artefacten
{
  const s = leeg([5, 1])
  zet(s, 'faction5_kujata', 0, 1, 1)
  hand(s, 0, 'neutral_bloodshardgolem', 'spell_truestrike')
  gelijk([S.kost(s, 0, 'neutral_bloodshardgolem'), S.kost(s, 0, 'spell_truestrike')], [2, 1], 'Kujata: minions 1 goedkoper')
  S.speel(s, 0, 0, 1, 2)
  gelijk(hp(s, S.eenheidOp(s, 1, 2)), 2, 'en ze krijgen 1 schade')
  zet(s, 'neutral_archonspellbinder', 1, 7, 1)
  gelijk(S.kost(s, 0, 'spell_truestrike'), 2, 'Archon Spellbinder: spreuken van de ander 1 duurder')
  const t = leeg([1, 2])
  hand(t, 0, 'artifact_arclyteregalia')
  S.speel(t, 0, 0)
  const g = gen(t, 0), h = hp(t, g)
  hand(t, 0, 'spell_phoenixfire', 'spell_phoenixfire')
  S.speel(t, 0, 0, 0, 2); S.speel(t, 0, 0, 0, 2)
  gelijk([hp(t, g), atk(t, g), t.spelers[0].artefacten[0].duur], [h - 1 - 3, 4, 1], 'Arclyte Regalia: +2 aanval, de eerste schade per beurt 2 minder; elke klap kost duur')
}

// 11. een openingszet met een doel
{
  const s = leeg([1, 2])
  const v = zet(s, 'neutral_hailstonegolem', 1, 2, 1)
  hand(s, 0, 'faction1_arclytesentinel')
  const d = S.vervolgDoelen(s, 0, 'faction1_arclytesentinel', 1, 1)
  ok(d.some(([x, y]) => x === 2 && y === 1), 'Arclyte Sentinel: een minion ernaast als doel')
  ok(!S.speel(s, 0, 0, 1, 1, 5, 5), 'een ander doel kan niet')
  ok(S.speel(s, 0, 0, 1, 1, 2, 1), 'met doel')
  gelijk([atk(s, v), hp(s, v)], [6, 4], '+2 aanval en -2 leven')
  const t = leeg([1, 2])
  zet(t, 'neutral_hailstonegolem', 1, 2, 1)
  hand(t, 0, 'neutral_repulsionbeast')
  ok(S.speel(t, 0, 0, 1, 1, 2, 1, 7, 4), 'Repulsor Beast: vijand ernaast naar een vakje naar keuze')
  ok(S.eenheidOp(t, 7, 4) && S.eenheidOp(t, 7, 4).kaart === 'neutral_hailstonegolem', 'verplaatst')
}

// 12. elke kaart kan gespeeld worden zonder fouten (op een vol veld, met alle mogelijke doelen)
{
  let zetten = 0
  for (const id of VERZAMELING.concat(Object.values(KAARTEN).filter(k => k.bloedspreuk).map(k => k.id))) {
    const k = KAARTEN[id]
    const s = leeg([k.leger || 1, 3])
    for (const [kid, p, x, y] of [['faction4_wraithling', 0, 1, 1], ['neutral_bloodshardgolem', 0, 2, 2], ['faction3_dervish', 0, 5, 3], ['neutral_hailstonegolem', 1, 6, 2], ['faction2_widowmaker', 1, 7, 1], ['faction4_wraithling', 1, 1, 3]]) zet(s, kid, p, x, y)
    s.kruip.push({ x: 4, y: 3, speler: 0 })
    s.spelers[0].artefacten.push({ id: 'artifact_sunstonebracers', duur: 3 })
    s.spelers[0].spreuken = ['spell_truestrike']; s.spelers[0].laatsteSpreuk = 'spell_truestrike'
    hand(s, 0, id)
    const alle = S.alleZetten(s, 0, true).filter(z => z.soort === 'speel' && z.index === 0).slice(0, 60)
    for (const z of alle) {
      const c = S.kopie(s)
      ok(S.doeZet(c, 0, z), 'zet met ' + id)
      S.eindeBeurt(c); S.eindeBeurt(c)
      ok(c.eenheden.every(e => Number.isFinite(S.leven(c, e)) && Number.isFinite(S.aanval(c, e))), 'getallen kloppen na ' + id)
      JSON.parse(JSON.stringify(c))
      zetten++
    }
  }
  ok(zetten > 1500, 'veel zetten geprobeerd (' + zetten + ')')
}

// 13. decks
{
  const d = S.computerDeck(4, 3)
  gelijk(S.deckFouten(d), [], 'het deck van de computer is goed')
  gelijk(d.kaarten.length, 39, '39 kaarten + de generaal')
  ok(STARTDECKS[4].every(id => d.kaarten.includes(id)), 'met het startdeck erin')
  gelijk(S.deckFouten({ leger: 4, generaal: 'faction4_general', kaarten: d.kaarten.slice(1) }), ['aantal'], 'te weinig kaarten')
  gelijk(S.deckFouten({ leger: 4, generaal: 'faction1_general', kaarten: d.kaarten }), ['generaal'], 'verkeerde generaal')
  gelijk(S.deckFouten({ leger: 4, generaal: 'faction4_general', kaarten: [...d.kaarten.slice(1), 'faction1_windbladeadept'] }), ['kaart'], 'kaart van een ander leger')
  ok(S.deckFouten({ leger: 4, generaal: 'faction4_general', kaarten: [...Array(4).fill('faction4_gloomchaser'), ...d.kaarten.slice(4)] }).includes('dubbel'), 'max 3 dezelfde')
  const v = S.vulAan({ leger: 6, generaal: 'faction6_altgeneral', kaarten: ['spell_flashfreeze'] }, 9)
  gelijk([S.deckFouten(v), v.kaarten[0]], [[], 'spell_flashfreeze'], 'Vul aan: een goed deck, je eigen kaarten blijven')
}

// 14. winnen, opgeven, punten, Grandmaster Z'ir
{
  const s = leeg()
  gen(s, 1).schade = 23
  const a = zet(s, 'neutral_bloodshardgolem', 0, 7, 2)
  S.valAan(s, a.id, 8, 2)
  gelijk(s.winnaar, 0, 'generaal op 0 = gewonnen')
  ok(!S.eindeBeurt(s), 'na afloop gebeurt er niets meer')
  ok(S.punten(s, 0) > 1000 && S.punten(s, 1) === 0, 'punten alleen voor de winnaar')
  const t = leeg(); S.geefOp(t, 0); gelijk(t.winnaar, 1, 'opgeven')
  const z = leeg([2, 1])
  const zir = zet(z, 'faction1_grandmasterzir', 1, 6, 0)
  gen(z, 1).schade = 24
  hand(z, 0, 'spell_phoenixfire')
  S.speel(z, 0, 0, 8, 2)
  ok(z.winnaar === null && zir.generaal && gen(z, 1) === zir, 'Grandmaster Z\'ir wordt de generaal')
}

// 15. de computer: alleen geldige zetten; tegen zichzelf komt er een winnaar; moeilijk wint van makkelijk
{
  let winst = 0, potjes = 0
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    if ((a + b) % 3) continue
    const s = S.nieuwSpel({ decks: [S.computerDeck(a, a * 3), S.computerDeck(b, b * 5 + 1)], computer: [true, true], zaad: a * 10 + b })
    S.computerOmruilen(s, 0); S.computerOmruilen(s, 1)
    while (s.winnaar === null && s.beurt < 80) {
      s.niveau = s.aan === (a % 2) ? 'moeilijk' : 'makkelijk'
      const p = s.aan
      let z, k = 0
      while (k++ < 60 && s.aan === p && s.winnaar === null && (z = S.computerZet(s, p))) ok(S.doeZet(s, p, z), 'de computer doet alleen geldige zetten')
      if (s.winnaar === null) S.eindeBeurt(s)
    }
    potjes++
    ok(s.winnaar !== null, `computer tegen computer (${a}-${b}): er is een winnaar`)
    if (s.winnaar === a % 2) winst++
  }
  ok(winst >= potjes * 0.65, `moeilijk wint meestal van makkelijk (${winst} van ${potjes})`)
}

// 16. bewaren: een kopie via JSON speelt gewoon verder (ook met werkingen in mods)
{
  const s = leeg([4, 1])
  const e = zet(s, 'neutral_bloodshardgolem', 0, 1, 1)
  hand(s, 0, 'spell_deathfirecrescendo')
  S.speel(s, 0, 0, 1, 1)
  const t = JSON.parse(JSON.stringify(s))
  zet(t, 'faction4_wraithling', 1, 5, 4); hand(t, 0, 'spell_truestrike')
  S.speel(t, 0, 0, 5, 4)
  gelijk(S.aanval(t, S.eenheidMet(t, e.id)), 6, 'een bewaard spel kent de werking van Deathfire Crescendo nog')
}
console.log(`OK test-duelyst (${n} controles)`)
