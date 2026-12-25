// duelyst-kaarten.js - de kaarten van OpenDuelyst ⚔️ (24 dec 2026, Marcel; stap 2 met alle kaarten van de basisset:
// 25 dec 2026). De kaarten, hun waarden en hun werking komen uit OpenDuelyst (https://github.com/open-duelyst/duelyst,
// CC0 1.0). De vaste gegevens (naam, mana, aanval, leven, Engelse tekst) staan in duelyst-kaartdata.js; hier staat per
// kaart de Nederlandse tekst (nl) en wat hij doet.
//
// Sleutelwoorden van een eenheid (true of een getal): provoceer, vliegen, snel (Rush), afstand (Ranged), dubbel
// (Celerity), luchtlanding (Airdrop), knal (Blast), razernij (Frenzy), krachtveld (Forcefield), vluchtig (Ephemeral),
// muur (Wall), wedergeboorte (Rebirth), rugsteek (Backstab: extra schade), nietAanvalbaar, spreukImmuun,
// geenSchadeVanGeneraals, dubbelTegenMinions, dubbelTegenGeneraal, vernietigBijSchade, afstandStopper.
// ijver: { atk, sleutels } naast je generaal. infiltreer: { atk, sleutels } op de helft van de ander. groei: { atk, hp }.
// bij: { openingszet, laatsteWens, dodenwacht, beginBeurt, eindeBeurt, spreuk, schadeGenomen, schadeGedaan, naAanval,
//        genezen, neer, generaalGeraakt, eigenGeraakt, vijandTrekt, doodt, spreukSchade } - functies (A, eenheid, …).
// aura(A, bron, eenheid) → { atk, hp, snelheid, sleutels } voor een andere eenheid. bonus(A, eenheid) → { atk, hp }.
// kostAura(A, bron, speler, kaart) → +/- mana. gambitDoel(A, p, x, y) → vakjes voor de openingszet, gambitTweede: een
// tweede doel. Spreuk: doel (naam of functie (A, p) → vakjes), tweedeDoel(A, p, x, y), magSpelen(A, p), werk(A, p, x, y, x2, y2).
// Artefact: artefact: { atk, sleutels, bij, aura, vangOp }; het gaat 3 klappen mee.
import { RIJEN } from './duelyst-kaartdata.js?v=1'

export const DECK_GROOTTE = 40, MAX_ZELFDE = 3

// ——— hulpjes voor de werkingen ———
const vak = e => [e.x, e.y]
const vakken = l => l.map(vak)
const afstand = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
const rond = (A, x, y, f) => A.eenheden(e => afstand(e, { x, y }) === 1 && (!f || f(e)))
const rondMinions = (A, x, y, f) => rond(A, x, y, e => !e.generaal && (!f || f(e)))
const binnen = (A, x, y, n) => A.vrijeVakken().filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= n && (a !== x || b !== y))
const ijver = (A, e) => { const g = A.generaal(e.speler); return !!g && g !== e && A.naast(g, e) }
const vijandGen = (A, p) => A.generaal(1 - p)
const eigenGen = (A, p) => A.generaal(p)
const doelOp = (A, d) => (d ? A.op(d[0], d[1]) : null)
const willekeurig = (A, l) => A.kies(l)
// vakjes van een gebied (linksboven x,y)
const gebied = (x, y, b, h) => { const v = []; for (let a = x; a < x + b; a++) for (let c = y; c < y + h; c++) if (a >= 0 && c >= 0 && a < 9 && c < 5) v.push([a, c]); return v }
const inGebied = (A, v) => v.map(([a, b]) => A.op(a, b)).filter(Boolean)
// muren die aan elkaar vastzitten (Gravity Well en zo): de eerste op (x,y), de rest ernaast
function muren(A, id, p, x, y, n) {
  const gezet = [A.zetNeer(id, p, x, y)].filter(Boolean)
  for (let i = 1; i < n; i++) {
    const vrij = gezet.flatMap(e => [[e.x + 1, e.y], [e.x - 1, e.y], [e.x, e.y + 1], [e.x, e.y - 1]]).filter(([a, b]) => A.leeg(a, b))
    if (!vrij.length) break
    const [a, b] = A.kies(vrij); const m = A.zetNeer(id, p, a, b); if (m) gezet.push(m)
  }
}
const vriendDoel = 'vriendMinion', alles = 'alles'

// Werkingen die een mod aan een eenheid geeft (met een naam, zodat een bewaard spel ze terugvindt).
export const WERKINGEN = {
  lionheart: { schadeGedaan: (A, e) => { if (ijver(A, e)) A.trek(e.speler) } },
  litteken: { laatsteWens: (A, e) => A.kruip(e.x, e.y, A.aan()) },
  deathfire: { dodenwacht: (A, e) => A.buff(e, 2, 2) },
  agonie: { laatsteWens: (A, e) => { for (const o of rond(A, e.x, e.y, o => o.speler === e.speler)) A.schade(o, 3, null) } },
  treant: { laatsteWens: (A, e) => { if (A.leeg(e.x, e.y)) A.zetNeer('faction6_treant', e.speler, e.x, e.y) } },
}

export const WERK = {
  // ——— Lyonar ———
  faction1_general: { nl: 'Bloedspreuk: een minion van jou naast je generaal krijgt +2 aanval.' },
  faction1_altgeneral: { nl: 'Bloedspreuk: geef een minion 3 leven terug.' },
  faction1_thirdgeneral: { nl: 'Bloedspreuk: een Crestfallen (1/2, IJver: Provoceer) voor je generaal.' },
  spell_roar: { nl: 'Een minion van jou naast je generaal krijgt +2 aanval.', doel: 'vriendMinionNaastGeneraal', werk: (A, p, x, y) => A.buff(A.op(x, y), 2, 0) },
  spell_afterglow: { nl: 'Geef een minion 3 leven terug.', doel: 'minion', werk: (A, p, x, y) => A.genees(A.op(x, y), 3) },
  spell_kingsguardbbs: { nl: 'Een Crestfallen (1/2, IJver: Provoceer) op het vakje voor je generaal.', magSpelen: (A, p) => { const g = eigenGen(A, p); const [x, y] = A.voor(g); return A.leeg(x, y) }, werk: (A, p) => { const [x, y] = A.voor(eigenGen(A, p)); A.zetNeer('faction1_kingsguard', p, x, y) } },
  faction1_kingsguard: { nl: 'IJver: Provoceer.', ijver: { sleutels: { provoceer: true } } },
  faction1_silverguardsquire: { nl: '' },
  faction1_windbladeadept: { nl: 'IJver: +1 aanval (als hij naast je generaal staat).', ijver: { atk: 1 } },
  faction1_suntidemaiden: { nl: 'IJver: aan het eind van je beurt krijgt hij al zijn leven terug.', bij: { eindeBeurt: (A, e) => { if (ijver(A, e)) A.genees(e, 99) } } },
  faction1_silverguardknight: { nl: 'Provoceer. IJver: +2 aanval.', provoceer: true, ijver: { atk: 2 } },
  faction1_arclytesentinel: { nl: 'Openingszet: een minion ernaast (van wie dan ook) krijgt +2 aanval en -2 leven.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y)), bij: { openingszet: (A, e, d) => A.buff(doelOp(A, d), 2, -2) } },
  faction1_windbladecommander: { nl: 'IJver: +8 aanval.', ijver: { atk: 8 } },
  faction1_lysianbrawler: { nl: 'Dubbel: mag twee keer lopen en aanvallen.', dubbel: true },
  faction1_lightchaser: { nl: 'Als er iets genezen wordt, krijgt hij +1/+1.', bij: { genezen: (A, e) => A.buff(e, 1, 1) } },
  faction1_sunstonetemplar: { nl: 'Als hij aanvalt of terugslaat, dispelt hij die vijand.', bij: { schadeGedaan: (A, e, n, d) => { if (d.speler !== e.speler) A.dispel(d) } } },
  faction1_ironcliffeguardian: { nl: 'Luchtlanding. Provoceer.', luchtlanding: true, provoceer: true },
  faction1_elyxstormblade: { nl: 'Provoceer. Je minions en je generaal mogen een vakje verder lopen.', provoceer: true, aura: (A, b, e) => (e.speler === b.speler ? { snelheid: 1 } : null) },
  faction1_sunriser: { nl: 'Als er iets genezen wordt: 2 schade aan alle vijanden naast hem.', bij: { genezen: (A, e) => { for (const o of rond(A, e.x, e.y, o => o.speler !== e.speler)) A.schade(o, 2, e) } } },
  faction1_grandmasterzir: { nl: 'Als je generaal sterft, wordt Grandmaster Z\'ir je generaal.', reserveGeneraal: true },
  faction1_azuritelion: { nl: 'Dubbel.', dubbel: true },
  spell_sundropelixir: { nl: 'Geef iets 5 leven terug.', doel: alles, werk: (A, p, x, y) => A.genees(A.op(x, y), 5) },
  spell_tempest: { nl: '2 schade aan alles.', werk: A => { for (const e of A.eenheden()) A.schade(e, 2, null) } },
  spell_decimate: { nl: 'Vernietig ALLE minions die niet naast een generaal staan.', werk: A => { const g = [A.generaal(0), A.generaal(1)].filter(Boolean); for (const e of A.minions(e => !g.some(x => A.naast(x, e)))) A.dood(e) } },
  spell_aurynnexus: { nl: 'Een minion van jou krijgt +3 leven.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 0, 3) },
  spell_lastingjudgement: { nl: 'Een minion (van wie dan ook) krijgt +3 aanval en -3 leven.', doel: 'minion', werk: (A, p, x, y) => A.buff(A.op(x, y), 3, -3) },
  spell_martyrdom: { nl: 'Vernietig een minion. Zijn generaal krijgt evenveel leven terug als die minion nog had.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y), n = A.leven(e), g = A.generaal(e.speler); A.dood(e); if (g) A.genees(g, n) } },
  spell_warsurge: { nl: 'Al je minions krijgen +1/+1.', werk: (A, p) => { for (const e of A.minions(e => e.speler === p)) A.buff(e, 1, 1) } },
  spell_lionheartblessing: { nl: 'Een minion van jou krijgt: "IJver: als hij schade doet, trek je een kaart."', doel: vriendDoel, werk: (A, p, x, y) => A.mod(A.op(x, y), { werking: 'lionheart' }) },
  spell_sunbloom: { nl: 'Dispel een gebied van 2 bij 2.', doel: 'vak2x2', werk: (A, p, x, y) => { for (const e of inGebied(A, gebied(x, y, 2, 2))) A.dispel(e); A.spel.kruip = A.spel.kruip.filter(k => !(k.x >= x && k.x < x + 2 && k.y >= y && k.y < y + 2)) } },
  spell_truestrike: { nl: '2 schade aan een minion.', doel: 'minion', werk: (A, p, x, y) => A.schade(A.op(x, y), 2, null) },
  spell_circlelife: { nl: '5 schade aan een vijandelijke minion. Je generaal krijgt 5 leven terug.', doel: 'vijandMinion', werk: (A, p, x, y) => { A.schade(A.op(x, y), 5, null); A.genees(eigenGen(A, p), 5) } },
  spell_beamshock: { nl: 'Verdoof een vijand.', doel: 'vijand', werk: (A, p, x, y) => A.verdoof(A.op(x, y)) },
  spell_holyimmolation: { nl: 'Een minion van jou krijgt 4 leven terug. 4 schade aan de vijanden eromheen.', doel: vriendDoel, werk: (A, p, x, y) => { const e = A.op(x, y); A.genees(e, 4); for (const o of rond(A, x, y, o => o.speler !== p)) A.schade(o, 4, null) } },
  spell_divinebond: { nl: 'Een minion krijgt er zoveel aanval bij als hij leven heeft.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y); A.buff(e, A.leven(e), 0) } },
  spell_aegisbarrier: { nl: 'Een minion van jou kan niet meer geraakt worden door spreuken van de ander. Trek een kaart.', doel: vriendDoel, werk: (A, p, x, y) => { A.mod(A.op(x, y), { sleutels: { spreukImmuun: true } }); A.trek(p) } },
  spell_aerialrift: { nl: 'Deze beurt mogen je minions overal neergezet worden (Luchtlanding). Trek een kaart.', werk: (A, p) => { A.spelerMod(p, { soort: 'overalNeerzetten', tot: 'einde' }); A.trek(p) } },
  spell_magnetize: { nl: 'Trek een minion naar het vakje voor je generaal.', doel: (A, p) => { const [x, y] = A.voor(eigenGen(A, p)); return A.leeg(x, y) ? vakken(A.minions(e => e.speler === p || !A.heeft(e, 'spreukImmuun'))) : [] }, werk: (A, p, x, y) => { const [a, b] = A.voor(eigenGen(A, p)); A.teleport(A.op(x, y), a, b) } },
  artifact_indomitablewill: { nl: 'Je minions naast je generaal krijgen +2 aanval.', artefact: { aura: (A, g, e) => (e.speler === g.speler && !e.generaal && A.naast(g, e) ? { atk: 2 } : null) } },
  artifact_sunstonebracers: { nl: 'Je generaal krijgt +1 aanval.', artefact: { atk: 1 } },
  artifact_arclyteregalia: { nl: 'Je generaal krijgt +2 aanval. De eerste keer per beurt dat je generaal schade krijgt, gaan er 2 af.', artefact: { atk: 2, vangOp: 2 } },

  // ——— Songhai ———
  faction2_general: { nl: 'Bloedspreuk: verplaats een minion van jou tot 2 vakjes.' },
  faction2_altgeneral: { nl: 'Bloedspreuk: een Heartseeker naast je generaal.' },
  faction2_thirdgeneral: { nl: 'Bloedspreuk: een Spellsword in je hand (die je niet kunt vervangen).' },
  spell_blink: { nl: 'Verplaats een minion van jou tot 2 vakjes.', doel: vriendDoel, tweedeDoel: (A, p, x, y) => binnen(A, x, y, 2), werk: (A, p, x, y, x2, y2) => A.teleport(A.op(x, y), x2, y2) },
  spell_arcaneheart: { nl: 'Een Heartseeker naast je generaal.', magSpelen: (A, p) => { const g = eigenGen(A, p); return A.vrijRondom(g.x, g.y).length > 0 }, werk: (A, p) => { const g = eigenGen(A, p); A.neerRond('faction2_heartseeker', p, g.x, g.y) } },
  spell_swordsbbs: { nl: 'Een willekeurige Spellsword in je hand, die je niet kunt vervangen.', werk: (A, p) => A.inHand(p, A.kies(['spell_spellsword1', 'spell_spellsword2', 'spell_spellsword3', 'spell_spellsword4']), true) },
  spell_spellsword1: { nl: 'Trek aan het eind van je beurt een kaart.', werk: (A, p) => A.trekAanEinde(p) },
  spell_spellsword2: { nl: 'Je generaal mag deze beurt een vakje verder lopen.', werk: (A, p) => A.spelerMod(p, { soort: 'snelheid', generaalSnelheid: 1, tot: 'einde' }) },
  spell_spellsword3: { nl: 'Verplaats een vijandelijke minion 1 vakje.', doel: 'vijandMinion', tweedeDoel: (A, p, x, y) => A.vrijRondom(x, y), werk: (A, p, x, y, x2, y2) => A.teleport(A.op(x, y), x2, y2) },
  spell_spellsword4: { nl: 'Een minion van jou of je generaal krijgt deze beurt Rugsteek (2).', doel: 'vriendAlles', werk: (A, p, x, y) => A.mod(A.op(x, y), { sleutels: { rugsteek: 2 }, tot: 'einde' }) },
  faction2_heartseeker: { nl: 'Afstand: kan alles op het veld aanvallen.', afstand: true },
  faction2_widowmaker: { nl: 'Afstand.', afstand: true },
  faction2_kaidoassassin: { nl: 'Rugsteek (1): +1 schade van achteren, en dan slaat de ander niet terug.', rugsteek: 1 },
  faction2_scarletviper: { nl: 'Vliegen. Rugsteek (4).', vliegen: true, rugsteek: 4 },
  faction2_gorehorn: { nl: 'Rugsteek (2). Na elke aanval krijgt hij +1/+1.', rugsteek: 2, bij: { naAanval: (A, e) => A.buff(e, 1, 1) } },
  faction2_onyxbear: { nl: 'Kan niet aangevallen worden.', nietAanvalbaar: true },
  faction2_tuskboar: { nl: 'Snel. Aan het begin van je beurt gaat hij terug naar je hand.', snel: true, bij: { beginBeurt: (A, e) => A.terugNaarHand(e) } },
  faction2_lanternfox: { nl: 'Als hij schade krijgt, komt er een Phoenix Fire in je hand.', bij: { schadeGenomen: (A, e) => A.inHand(e.speler, 'spell_phoenixfire') } },
  faction2_jadeogre: { nl: 'Als hij schade krijgt: 1 schade aan een willekeurige vijandelijke minion.', bij: { schadeGenomen: (A, e) => { const v = willekeurig(A, A.minions(o => o.speler !== e.speler)); if (v) A.schade(v, 1, e) } } },
  faction2_chakriavatar: { nl: 'Als je een spreuk speelt, krijgt hij +1/+1.', bij: { spreuk: (A, e) => A.buff(e, 1, 1) } },
  faction2_mageoffourwinds: { nl: 'Als je een spreuk speelt: 1 schade aan de vijandelijke generaal en 1 leven terug voor je generaal.', bij: { spreuk: (A, e) => { A.schade(vijandGen(A, e.speler), 1, null); A.genees(eigenGen(A, e.speler), 1) } } },
  faction2_celestialphantom: { nl: 'Elke minion die hij schade doet, wordt vernietigd.', vernietigBijSchade: true },
  faction2_stormkage: { nl: 'Als een spreuk van jou schade doet, komt er een Kage Lightning in je hand.', bij: { spreukSchade: (A, e) => A.inHand(e.speler, 'spell_kagelightning') } },
  faction2_hamonblademaster: { nl: 'Aan het begin van je beurt: 2 schade aan je eigen generaal.', bij: { beginBeurt: (A, e) => A.schade(eigenGen(A, e.speler), 2, null) } },
  faction2_keshraifanblade: { nl: 'Openingszet: in de volgende beurt van de ander kosten zijn spreuken 2 meer.', bij: { openingszet: (A, e) => A.spelerMod(1 - e.speler, { soort: 'spreukDuurder', n: 2, tot: 'mijnBeurt', van: e.speler }) } },
  spell_saberspineseal: { nl: 'Een minion of generaal krijgt deze beurt +3 aanval.', doel: alles, werk: (A, p, x, y) => A.mod(A.op(x, y), { atk: 3, tot: 'einde' }) },
  spell_mistdragonseal: { nl: 'Een minion van jou krijgt +1/+1 en mag naar elk leeg vakje.', doel: vriendDoel, tweedeDoel: A => A.vrijeVakken(), werk: (A, p, x, y, x2, y2) => { const e = A.op(x, y); A.buff(e, 1, 1); A.teleport(e, x2, y2) } },
  spell_phoenixfire: { nl: '3 schade aan wat je maar wilt.', doel: alles, werk: (A, p, x, y) => A.schade(A.op(x, y), 3, null) },
  spell_kagelightning: { nl: '5 schade aan een vijandelijke minion.', doel: 'vijandMinion', werk: (A, p, x, y) => A.schade(A.op(x, y), 5, null) },
  spell_twinstrike: { nl: '2 schade aan precies twee willekeurige vijandelijke minions. Trek aan het eind van je beurt een kaart.', magSpelen: (A, p) => A.minions(e => e.speler !== p).length >= 2, werk: (A, p) => { const l = A.schud(A.minions(e => e.speler !== p)).slice(0, 2); for (const e of l) A.schade(e, 2, null); A.trekAanEinde(p) } },
  spell_eightgates: { nl: 'Spreuken die je deze beurt speelt en die schade doen, doen 2 schade meer.', werk: (A, p) => A.spelerMod(p, { soort: 'spreukSchade', n: 2, tot: 'einde' }) },
  spell_spiraltechnique: { nl: '8 schade aan wat je maar wilt.', doel: alles, werk: (A, p, x, y) => A.schade(A.op(x, y), 8, null) },
  spell_manavortex: { nl: 'De volgende spreuk die je deze beurt speelt, kost 1 minder.', werk: (A, p) => A.spelerMod(p, { soort: 'volgendeSpreuk', n: 1, tot: 'einde' }) },
  spell_innerfocus: { nl: 'Een minion van jou met 3 of minder aanval die al gelopen of aangevallen heeft, mag weer.', doel: (A, p) => vakken(A.minions(e => e.speler === p && A.aanval(e) <= 3 && (e.zetten > 0 || e.aanvallen > 0 || e.moe))), werk: (A, p, x, y) => A.rusten(A.op(x, y)) },
  spell_onyxbearseal: { nl: 'Verander een vijandelijke minion in een Panddo (0/2) die niet aangevallen kan worden.', doel: 'vijandMinion', werk: (A, p, x, y) => A.verander(A.op(x, y), 'faction2_onyxbear') },
  spell_ghostlightning: { nl: '1 schade aan alle vijandelijke minions.', werk: (A, p) => { for (const e of A.minions(e => e.speler !== p)) A.schade(e, 1, null) } },
  spell_deathstrikeseal: { nl: 'Een minion van jou krijgt: "Elke minion die hij schade doet, wordt vernietigd."', doel: vriendDoel, werk: (A, p, x, y) => A.mod(A.op(x, y), { sleutels: { vernietigBijSchade: true } }) },
  spell_ancestraldivination: { nl: 'Trek een kaart voor elke minion van jou.', werk: (A, p) => A.trek(p, A.minions(e => e.speler === p).length) },
  spell_juxtaposition: { nl: 'Twee minions (van wie dan ook) wisselen van plek.', doel: 'minion', tweedeDoel: (A, p, x, y) => vakken(A.minions(e => (e.x !== x || e.y !== y) && (e.speler === p || !A.heeft(e, 'spreukImmuun')))), werk: (A, p, x, y, x2, y2) => A.wissel(A.op(x, y), A.op(x2, y2)) },
  spell_artifactdefiler: { nl: 'Vernietig alle artefacten van de vijandelijke generaal.', werk: (A, p) => A.artefactWeg(1 - p, 3) },
  spell_heavenseclipse: { nl: 'Trek 3 spreuken uit je deck.', werk: (A, p) => { for (let i = 0; i < 3; i++) A.trekUit(p, k => k.soort === 'spreuk') } },
  spell_mistwalking: { nl: 'Verplaats je generaal tot 2 vakjes.', doel: (A, p) => { const g = eigenGen(A, p); return binnen(A, g.x, g.y, 2) }, werk: (A, p, x, y) => A.teleport(eigenGen(A, p), x, y) },
  spell_killingedge: { nl: 'Een minion van jou krijgt +4/+2. Heeft hij Rugsteek, dan trek je aan het eind van je beurt een kaart.', doel: vriendDoel, werk: (A, p, x, y) => { const e = A.op(x, y); A.buff(e, 4, 2); if (A.heeft(e, 'rugsteek')) A.trekAanEinde(p) } },
  artifact_maskofshadows: { nl: 'Je generaal krijgt +1 aanval en Rugsteek (4).', artefact: { atk: 1, sleutels: { rugsteek: 4 } } },
  artifact_maskoftranscendance: { nl: 'Je generaal krijgt Afstand.', artefact: { sleutels: { afstand: true } } },
  artifact_maskofbloodleech: { nl: 'Elke spreuk die je speelt: 1 schade aan de vijandelijke generaal.', artefact: { bij: { spreuk: (A, g) => A.schade(vijandGen(A, g.speler), 1, null) } } },

  // ——— Vetruvian ———
  faction3_general: { nl: 'Bloedspreuk: een Iron Dervish (2/2) op een vakje naast je generaal.' },
  faction3_altgeneral: { nl: 'Bloedspreuk: je generaal doet deze beurt dubbele schade aan minions.' },
  faction3_thirdgeneral: { nl: 'Bloedspreuk: een vijandelijke minion krijgt -2 aanval tot jouw volgende beurt.' },
  spell_windshroud: { nl: 'Een Iron Dervish (2/2) op een vakje naast je generaal.', magSpelen: (A, p) => { const g = eigenGen(A, p); return A.vrijRondom(g.x, g.y).length > 0 }, werk: (A, p) => { const g = eigenGen(A, p); A.neerRond('faction3_irondervish', p, g.x, g.y) } },
  spell_psionicstrike: { nl: 'Je generaal doet deze beurt dubbele schade aan minions.', werk: (A, p) => A.spelerMod(p, { soort: 'generaalDubbelMinions', tot: 'einde' }) },
  spell_debuffbbs: { nl: 'Een vijandelijke minion krijgt -2 aanval tot jouw volgende beurt.', doel: 'vijandMinion', werk: (A, p, x, y) => A.mod(A.op(x, y), { atk: -2, tot: 'mijnBeurt' }) },
  faction3_windshrike: { nl: 'Vliegen. Laatste wens: trek een kaart.', vliegen: true, bij: { laatsteWens: (A, e) => A.trek(e.speler) } },
  faction3_starfirescarab: { nl: 'Knal: valt een hele rij of kolom aan, alle vijanden in die richting.', knal: true },
  faction3_pyromancer: { nl: 'Knal.', knal: true },
  faction3_sandhowler: { nl: 'Kan niet geraakt worden door spreuken van de ander.', spreukImmuun: true },
  faction3_orbweaver: { nl: 'Openingszet: een kopie van hem op een vakje ernaast.', bij: { openingszet: (A, e) => A.neerRond(e.kaart, e.speler, e.x, e.y) } },
  faction3_nightfallmechanyst: { nl: 'Openingszet: al je artefacten zijn weer helemaal heel.', bij: { openingszet: (A, e) => A.herstelArtefacten(e.speler) } },
  faction3_brazierredsand: { nl: 'Kan niet lopen. Aan het begin van je beurt: een Wind Dervish (2/2, Snel, verdwijnt aan het eind van je beurt) ernaast.', muur: true, bij: { beginBeurt: (A, e) => A.neerRond('faction3_dervish', e.speler, e.x, e.y) } },
  faction3_braziergoldenflame: { nl: 'Kan niet lopen. Aan het begin van je beurt een Wind Dervish ernaast. Je dervisjen hebben +1 aanval.', muur: true, bij: { beginBeurt: (A, e) => A.neerRond('faction3_dervish', e.speler, e.x, e.y) }, aura: (A, b, e) => (e.speler === b.speler && A.ras(e) === 'dervish' ? { atk: 1 } : null) },
  faction3_brazierduskwind: { nl: 'Kan niet lopen. Aan het begin van je beurt een Wind Dervish ernaast. Je dervisjen hebben +1 leven.', muur: true, bij: { beginBeurt: (A, e) => A.neerRond('faction3_dervish', e.speler, e.x, e.y) }, aura: (A, b, e) => (e.speler === b.speler && A.ras(e) === 'dervish' ? { hp: 1 } : null) },
  faction3_dervish: { nl: 'Snel. Verdwijnt aan het eind van je beurt.', snel: true, vluchtig: true },
  faction3_irondervish: { nl: 'Een ijzeren dervisj.' },
  faction3_dunecaster: { nl: 'Openingszet: een dervisj van jou krijgt +2/+2. Een Wind Dervish verdwijnt dan niet meer.', gambitDoel: (A, p, x, y) => vakken(A.minions(e => e.speler === p && A.ras(e) === 'dervish' && (e.x !== x || e.y !== y))), bij: { openingszet: (A, e, d) => { const o = doelOp(A, d); if (!o) return; A.buff(o, 2, 2); if (o.kaart === 'faction3_dervish') A.mod(o, { sleutels: { vluchtig: false } }) } } },
  faction3_mirrormaster: { nl: 'Openingszet: hij verandert in een kopie van een vijandelijke minion.', gambitDoel: (A, p) => vakken(A.minions(e => e.speler !== p)), bij: { openingszet: (A, e, d) => { const o = doelOp(A, d); if (!o) return; const n = A.verander(e, o.kaart); if (n) n.mods = o.mods.map(m => ({ ...m })) } } },
  faction3_aymarahealer: { nl: 'Provoceer. Laatste wens: 5 schade aan de vijandelijke generaal en 5 leven terug voor je generaal.', provoceer: true, bij: { laatsteWens: (A, e) => { A.schade(vijandGen(A, e.speler), 5, null); A.genees(eigenGen(A, e.speler), 5) } } },
  faction3_portalguardian: { nl: 'Razernij. Als je een minion neerzet, krijgt hij +1 aanval.', razernij: true, bij: { neer: (A, e, n) => { if (n.speler === e.speler && !n.generaal) A.buff(e, 1, 0) } } },
  faction3_oserix: { nl: 'Vliegen. Laatste wens: je generaal krijgt 2 willekeurige artefacten uit je deck.', vliegen: true, bij: { laatsteWens: (A, e) => { const s = A.speler(e.speler); for (let i = 0; i < 2; i++) { const l = s.deck.map((id, j) => [id, j]).filter(([id]) => A.K[id].soort === 'artefact'); if (!l.length) break; const [id, j] = A.kies(l); s.deck.splice(j, 1); if (s.artefacten.length >= 3) s.artefacten.shift(); s.artefacten.push({ id, duur: 3 }); A.meld({ soort: 'artefact', speler: e.speler, kaart: id }) } } } },
  spell_enslave: { nl: 'Neem een vijandelijke minion naast je generaal over.', doel: 'vijandMinionNaastGeneraal', werk: (A, p, x, y) => A.overnemen(A.op(x, y), p) },
  spell_siphonenergy: { nl: 'Dispel een vijandelijke minion naast je generaal.', doel: 'vijandMinionNaastGeneraal', werk: (A, p, x, y) => A.dispel(A.op(x, y)) },
  spell_cosmicflesh: { nl: 'Een minion van jou krijgt +1/+3 en Provoceer.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 1, 3, { sleutels: { provoceer: true } }) },
  spell_blindscorch: { nl: 'De aanval van een minion is 0 tot jouw volgende beurt.', doel: 'minion', werk: (A, p, x, y) => A.mod(A.op(x, y), { zetAtk: 0, tot: 'mijnBeurt' }) },
  spell_astralphasing: { nl: 'Een minion van jou krijgt +5 leven en Vliegen.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 0, 5, { sleutels: { vliegen: true } }) },
  spell_aurorastears: { nl: 'Je generaal krijgt deze beurt +2 aanval voor elk artefact dat hij heeft.', magSpelen: (A, p) => A.speler(p).artefacten.length > 0, werk: (A, p) => A.mod(eigenGen(A, p), { atk: 2 * A.speler(p).artefacten.length, tot: 'einde' }) },
  spell_entropicdecay: { nl: 'Vernietig een vijandelijke minion naast je generaal.', doel: 'vijandMinionNaastGeneraal', werk: (A, p, x, y) => A.dood(A.op(x, y)) },
  spell_maelstrom: { nl: 'Je generaal mag nog een keer lopen en aanvallen.', werk: (A, p) => A.rusten(eigenGen(A, p)) },
  spell_drainmorale: { nl: 'Een vijandelijke minion kan niet meer lopen.', doel: 'vijandMinion', werk: (A, p, x, y) => A.mod(A.op(x, y), { sleutels: { kanNietLopen: true } }) },
  spell_scionsfirstwish: { nl: 'Een minion van jou krijgt +1/+1. Trek een kaart.', doel: vriendDoel, werk: (A, p, x, y) => { A.buff(A.op(x, y), 1, 1); A.trek(p) } },
  spell_scionssecondwish: { nl: 'Een minion van jou krijgt +2/+2 en krijgt geen schade meer van generaals.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 2, 2, { sleutels: { geenSchadeVanGeneraals: true } }) },
  spell_scionsthirdwish: { nl: 'Een dervisj van jou krijgt +3/+3 en Vliegen.', doel: (A, p) => vakken(A.minions(e => e.speler === p && A.ras(e) === 'dervish')), werk: (A, p, x, y) => A.buff(A.op(x, y), 3, 3, { sleutels: { vliegen: true } }) },
  spell_rashascurse: { nl: 'Vernietig een willekeurig artefact van de vijandelijke generaal. Een Wind Dervish (Snel) van jou naast hem.', werk: (A, p) => { A.artefactWeg(1 - p, 1); const g = vijandGen(A, p); A.neerRond('faction3_dervish', p, g.x, g.y) } },
  spell_starsfury: { nl: 'Een Wind Dervish (Snel) van jou voor elke vijandelijke minion en de vijandelijke generaal.', werk: (A, p) => { for (const e of A.eenheden(e => e.speler !== p)) { const [x, y] = A.voor(e); if (A.leeg(x, y)) A.zetNeer('faction3_dervish', p, x, y) } } },
  spell_boneswarm: { nl: '2 schade aan de vijandelijke generaal en alle vijandelijke minions om hem heen.', werk: (A, p) => { const g = vijandGen(A, p); const l = [g, ...rondMinions(A, g.x, g.y, e => e.speler !== p)]; for (const e of l) A.schade(e, 2, null) } },
  spell_fountainofyouth: { nl: 'Al je minions krijgen al hun leven terug.', werk: (A, p) => { for (const e of A.minions(e => e.speler === p)) A.genees(e, 99) } },
  spell_inneroasis: { nl: 'Al je minions krijgen +3 leven. Trek een kaart.', werk: (A, p) => { for (const e of A.minions(e => e.speler === p)) A.buff(e, 0, 3); A.trek(p) } },
  artifact_staffofykir: { nl: 'Je generaal krijgt +2 aanval.', artefact: { atk: 2 } },
  artifact_ankhfirenova: { nl: 'Je generaal krijgt Knal.', artefact: { sleutels: { knal: true } } },
  artifact_poisonhexblade: { nl: 'Je generaal krijgt +3 aanval. Elke vijandelijke minion die je generaal schade doet, heeft daarna 1 aanval.', artefact: { atk: 3, bij: { schadeGedaan: (A, g, n, d) => { if (!d.dood && !d.generaal && d.speler !== g.speler) A.mod(d, { zetAtk: 1 }) } } } },

  // ——— Abyssian ———
  faction4_general: { nl: 'Bloedspreuk: 2 Wraithlings naast je generaal.' },
  faction4_altgeneral: { nl: 'Bloedspreuk: 1 schade aan een minion. Sterft hij deze beurt, dan wordt zijn vakje schaduwkruip.' },
  faction4_thirdgeneral: { nl: 'Bloedspreuk: vernietig een minion van jou; er komt een Husk (4/4) voor in de plaats. 2 schade aan je generaal.' },
  spell_shadowspawn: { nl: '2 Wraithlings naast je generaal.', magSpelen: (A, p) => { const g = eigenGen(A, p); return A.vrijRondom(g.x, g.y).length > 0 }, werk: (A, p) => { const g = eigenGen(A, p); A.neerRond('faction4_wraithling', p, g.x, g.y, 2) } },
  spell_abyssalscar: { nl: '1 schade aan een minion. Sterft hij deze beurt, dan wordt zijn vakje schaduwkruip.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y); A.mod(e, { werking: 'litteken', tot: 'einde' }); A.schade(e, 1, null) } },
  spell_sacrificebbs: { nl: 'Vernietig een minion van jou; er komt een Husk (4/4) voor in de plaats. 2 schade aan je generaal.', doel: vriendDoel, werk: (A, p, x, y) => { A.dood(A.op(x, y)); A.spel.eenheden = A.spel.eenheden.filter(e => !e.dood); if (A.leeg(x, y)) A.zetNeer('faction4_husk', p, x, y); else A.neerRond('faction4_husk', p, x, y); A.schade(eigenGen(A, p), 2, null) } },
  faction4_husk: { nl: 'Een sterke schaduw.' },
  faction4_wraithling: { nl: 'Een kleine schaduw.' },
  faction4_abyssalcrawler: { nl: 'Aan het eind van je beurt wordt een vakje naast hem schaduwkruip: een vijand die daar aan het eind van jouw beurt staat, krijgt 1 schade.', bij: { eindeBeurt: (A, e) => { const v = A.rondom(e.x, e.y).filter(([x, y]) => !A.spel.kruip.some(k => k.x === x && k.y === y && k.speler === e.speler)); if (v.length) { const [x, y] = A.kies(v); A.kruip(x, y, e.speler) } } } },
  faction4_abyssaljuggernaut: { nl: 'Hij heeft +1/+1 voor elk vakje schaduwkruip van jou.', bonus: (A, e) => { const n = A.kruipVan(e.speler).length; return { atk: n, hp: n } } },
  faction4_bloodmoonpriestess: { nl: 'Dodenwacht: een Wraithling op een vakje naast haar.', bij: { dodenwacht: (A, e) => A.neerRond('faction4_wraithling', e.speler, e.x, e.y) } },
  faction4_shadowwatcher: { nl: 'Dodenwacht: +1/+1 als er een minion doodgaat.', bij: { dodenwacht: (A, e) => A.buff(e, 1, 1) } },
  faction4_deepfiredevourer: { nl: 'Razernij. Openingszet: vernietig je minions om hem heen; hij krijgt +2/+2 voor elk.', razernij: true, bij: { openingszet: (A, e) => { const l = rondMinions(A, e.x, e.y, o => o.speler === e.speler); for (const o of l) A.dood(o); if (l.length) A.buff(e, 2 * l.length, 2 * l.length) } } },
  faction4_darksiren: { nl: 'Openingszet: een vijand naast haar krijgt deze beurt -2 aanval.', gambitDoel: (A, p, x, y) => vakken(rond(A, x, y, e => e.speler !== p)), bij: { openingszet: (A, e, d) => A.mod(doelOp(A, d), { atk: -2, tot: 'einde' }) } },
  faction4_vorpalreaver: { nl: 'Dubbel. Laatste wens: zes Wraithlings op willekeurige vakjes.', dubbel: true, bij: { laatsteWens: (A, e) => { for (let i = 0; i < 6; i++) { const v = A.vrijeVakken(); if (!v.length) break; const [x, y] = A.kies(v); A.zetNeer('faction4_wraithling', e.speler, x, y) } } } },
  faction4_darkspineelemental: { nl: 'Je schaduwkruip doet dubbele schade.', kruipDubbel: true },
  faction4_gloomchaser: { nl: 'Openingszet: een Wraithling (1/1) op een vakje ernaast.', bij: { openingszet: (A, e) => A.neerRond('faction4_wraithling', e.speler, e.x, e.y) } },
  faction4_reaperninemoons: { nl: 'Vliegen. Laatste wens: een willekeurige minion uit het deck van de ander komt voor jou op dit vakje.', vliegen: true, bij: { laatsteWens: (A, e) => { const l = A.uitDeck(1 - e.speler, k => k.soort === 'eenheid'); if (l.length && A.leeg(e.x, e.y)) A.zetNeer(A.kies(l), e.speler, e.x, e.y) } } },
  faction4_sharianshadowdancer: { nl: 'Dodenwacht: 1 schade aan de vijandelijke generaal en 1 leven terug voor je generaal.', bij: { dodenwacht: (A, e) => { A.schade(vijandGen(A, e.speler), 1, e); A.genees(eigenGen(A, e.speler), 1) } } },
  faction4_nightsorrowassassin: { nl: 'Openingszet: vernietig een vijandelijke minion ernaast met 2 of minder aanval.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler !== p && A.aanval(e) <= 2)), bij: { openingszet: (A, e, d) => A.dood(doelOp(A, d), e) } },
  faction4_spectralrevenant: { nl: 'Snel. Als hij een vijandelijke minion schade doet: 4 schade aan de vijandelijke generaal.', snel: true, bij: { schadeGedaan: (A, e, n, d) => { if (!d.generaal && d.speler !== e.speler) A.schade(vijandGen(A, e.speler), 4, e) } } },
  faction4_blacksolus: { nl: 'Als je een Wraithling neerzet, krijgt hij +2 aanval.', bij: { neer: (A, e, n) => { if (n.speler === e.speler && n.kaart === 'faction4_wraithling') A.buff(e, 2, 0) } } },
  spell_abyssianstrength: { nl: 'Een Wraithling van jou krijgt +4/+4.', doel: (A, p) => vakken(A.minions(e => e.speler === p && e.kaart === 'faction4_wraithling')), werk: (A, p, x, y) => A.buff(A.op(x, y), 4, 4) },
  spell_daemoniclure: { nl: '1 schade aan een vijandelijke minion en zet hem op een leeg vakje naar keuze.', doel: 'vijandMinion', tweedeDoel: A => A.vrijeVakken(), werk: (A, p, x, y, x2, y2) => { const e = A.op(x, y); A.schade(e, 1, null); if (!e.dood) A.teleport(e, x2, y2) } },
  spell_nethersummoning: { nl: '2 minions van jou die sinds het eind van je vorige beurt vernietigd zijn (geen tokens), komen terug naast je generaal.', magSpelen: (A, p) => A.vernietigd(p, A.beurt() - 1).length > 0, werk: (A, p) => { const l = A.schud(A.vernietigd(p, A.beurt() - 1)).slice(0, 2); const g = eigenGen(A, p); for (const id of l) A.neerRond(id, p, g.x, g.y) } },
  spell_shadownova: { nl: 'Een gebied van 2 bij 2 wordt schaduwkruip.', doel: 'vak2x2', werk: (A, p, x, y) => { for (const [a, b] of gebied(x, y, 2, 2)) A.kruip(a, b, p) } },
  spell_voidpulse: { nl: '2 schade aan de vijandelijke generaal. Je generaal krijgt 3 leven terug.', werk: (A, p) => { A.schade(vijandGen(A, p), 2, null); A.genees(eigenGen(A, p), 3) } },
  spell_deathfirecrescendo: { nl: 'Een minion van jou krijgt: "Dodenwacht: +2/+2."', doel: vriendDoel, werk: (A, p, x, y) => A.mod(A.op(x, y), { werking: 'deathfire' }) },
  spell_breathoftheunborn: { nl: '2 schade aan alle vijandelijke minions. Al je minions krijgen al hun leven terug.', werk: (A, p) => { for (const e of A.minions(e => e.speler !== p)) A.schade(e, 2, null); for (const e of A.minions(e => e.speler === p)) A.genees(e, 99) } },
  spell_riteoftheundervault: { nl: 'Trek tot je hand vol is.', werk: (A, p) => { const s = A.speler(p); let n = 0; while (s.hand.length < 6 && s.deck.length && n++ < 10) A.trek(p) } },
  spell_darksacrifice: { nl: 'Vernietig een minion van jou. Je volgende minion kost 2 minder.', doel: vriendDoel, werk: (A, p, x, y) => { A.dood(A.op(x, y)); A.spelerMod(p, { soort: 'volgendeMinion', n: 2 }) } },
  spell_ritualbanishing: { nl: 'Vernietig een minion van jou om een vijandelijke minion te vernietigen.', doel: (A, p) => (A.minions(e => e.speler !== p && !A.heeft(e, 'spreukImmuun')).length ? vakken(A.minions(e => e.speler === p)) : []), tweedeDoel: (A, p) => vakken(A.minions(e => e.speler !== p && !A.heeft(e, 'spreukImmuun'))), werk: (A, p, x, y, x2, y2) => { A.dood(A.op(x, y)); A.dood(A.op(x2, y2)) } },
  spell_darktransformation: { nl: 'Vernietig een vijandelijke minion; er komt een Wraithling van jou voor in de plaats.', doel: 'vijandMinion', werk: (A, p, x, y) => { A.dood(A.op(x, y)); A.spel.eenheden = A.spel.eenheden.filter(e => !e.dood); if (A.leeg(x, y)) A.zetNeer('faction4_wraithling', p, x, y) } },
  spell_darkseed: { nl: '1 schade aan de vijandelijke generaal voor elke kaart in de hand van de ander.', werk: (A, p) => A.schade(vijandGen(A, p), A.speler(1 - p).hand.length, null) },
  spell_curseofagony: { nl: 'Kies een vijandelijke minion. Als hij sterft, doet hij 3 schade aan zijn vrienden om hem heen.', doel: 'vijandMinion', werk: (A, p, x, y) => A.mod(A.op(x, y), { werking: 'agonie' }) },
  spell_shadowreflection: { nl: 'Een minion van jou krijgt +5 aanval.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 5, 0) },
  spell_soulshatterpact: { nl: 'Al je minions krijgen deze beurt +2 aanval.', werk: (A, p) => { for (const e of A.minions(e => e.speler === p)) A.mod(e, { atk: 2, tot: 'einde' }) } },
  spell_wraithlingswarm: { nl: '3 Wraithlings (1/1) naast elkaar.', doel: 'leegVak', werk: (A, p, x, y) => { let laatst = A.zetNeer('faction4_wraithling', p, x, y); for (let i = 0; i < 2 && laatst; i++) { const v = A.vrijRondom(laatst.x, laatst.y).concat(A.vrijRondom(x, y)); if (!v.length) break; const [a, b] = A.kies(v); laatst = A.zetNeer('faction4_wraithling', p, a, b) } } },
  spell_consumingrebirth: { nl: 'Vernietig een minion van jou. Aan het eind van je beurt komt hij terug op hetzelfde vakje, met +1/+1.', doel: vriendDoel, werk: (A, p, x, y) => { const e = A.op(x, y); A.spelerMod(p, { soort: 'herrijs', kaart: e.kaart, x, y }); A.dood(e) } },
  artifact_soulgrimwar: { nl: 'Je generaal krijgt: "Dodenwacht: +2 aanval."', artefact: { bij: { dodenwacht: (A, g) => A.buff(g, 2, 0) } } },
  artifact_hornoftheforsaken: { nl: 'Als je generaal schade doet: een Wraithling naast je generaal.', artefact: { bij: { schadeGedaan: (A, g) => A.neerRond('faction4_wraithling', g.speler, g.x, g.y) } } },
  artifact_spectralblade: { nl: 'Je generaal krijgt +2 aanval. Als je generaal een vijand vernietigt, krijgt hij 2 leven terug.', artefact: { atk: 2, bij: { doodt: (A, g) => A.genees(g, 2) } } },

  // ——— Magmar ———
  faction5_general: { nl: 'Bloedspreuk: je generaal krijgt +1 aanval.' },
  faction5_altgeneral: { nl: 'Bloedspreuk: allebei trekken jullie een kaart.' },
  faction5_thirdgeneral: { nl: 'Bloedspreuk: een Ripper-ei naast je generaal.' },
  spell_overload: { nl: 'Je generaal krijgt +1 aanval.', werk: (A, p) => A.buff(eigenGen(A, p), 1, 0) },
  spell_seekingeye: { nl: 'Allebei trekken jullie een kaart.', werk: (A, p) => { A.trek(p); A.trek(1 - p) } },
  spell_eggbbs: { nl: 'Een Ripper-ei naast je generaal. Aan het begin van je volgende beurt komt er een Ripper (3/1, Wedergeboorte, Dubbel) uit.', magSpelen: (A, p) => { const g = eigenGen(A, p); return A.vrijRondom(g.x, g.y).length > 0 }, werk: (A, p) => { const g = eigenGen(A, p); const v = A.vrijRondom(g.x, g.y); if (v.length) { const [x, y] = A.kies(v); A.ei('faction5_gibblegup', p, x, y) } } },
  faction5_earthwalker: { nl: 'Groei: +1/+1 aan het begin van je beurt.', groei: { atk: 1, hp: 1 } },
  faction5_grimrock: { nl: 'Groei: +2/+2.', groei: { atk: 2, hp: 2 } },
  faction5_kolossus: { nl: 'Groei: +4/+4.', groei: { atk: 4, hp: 4 } },
  faction5_makantorwarbeast: { nl: 'Razernij: raakt alle vijanden om hem heen. Snel.', razernij: true, snel: true },
  faction5_phalanxar: { nl: 'Hard slaan, snel kapot.' },
  faction5_elucidator: { nl: 'Snel. Openingszet: 4 schade aan je eigen generaal.', snel: true, bij: { openingszet: (A, e) => A.schade(eigenGen(A, e.speler), 4, null) } },
  faction5_unstableleviathan: { nl: 'Aan het begin van je beurt: 4 schade aan een willekeurige minion of generaal.', bij: { beginBeurt: (A, e) => { const d = A.kies(A.eenheden()); if (d) A.schade(d, 4, e) } } },
  faction5_kujata: { nl: 'Je minions kosten 1 minder, maar krijgen 1 schade als je ze uit je hand neerzet.', kostAura: (A, b, p, k) => (p === b.speler && k.soort === 'eenheid' ? -1 : 0), bij: { neer: (A, e, n, uitHand) => { if (uitHand && n.speler === e.speler && !n.generaal) A.schade(n, 1, null) } } },
  faction5_primordialgazer: { nl: 'Openingszet: een minion van jou ernaast krijgt +2/+2.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler === p)), bij: { openingszet: (A, e, d) => A.buff(doelOp(A, d), 2, 2) } },
  faction5_egg: { nl: 'Een ei: aan het begin van je volgende beurt komt er iets uit.' },
  faction5_youngsilithar: { nl: 'Wedergeboorte: als hij sterft, komt er een ei van hem op zijn vakje.', wedergeboorte: true },
  faction5_veteransilithar: { nl: 'Wedergeboorte.', wedergeboorte: true },
  faction5_silitharelder: { nl: 'Wedergeboorte. Aan het eind van je beurt: een Silithar Elder-ei ernaast.', wedergeboorte: true, bij: { eindeBeurt: (A, e) => { const v = A.vrijRondom(e.x, e.y); if (v.length) { const [x, y] = A.kies(v); A.ei('faction5_silitharelder', e.speler, x, y) } } } },
  faction5_spiritharvester: { nl: 'Aan het eind van je beurt: 1 schade aan ALLE andere minions.', bij: { eindeBeurt: (A, e) => { for (const o of A.minions(o => o !== e)) A.schade(o, 1, e) } } },
  faction5_minimagmar: { nl: 'Een klein magmabeestje.' },
  faction5_vindicator: { nl: 'Als de ander een kaart trekt, krijgt hij +2/+2.', bij: { vijandTrekt: (A, e) => A.buff(e, 2, 2) } },
  faction5_gibblegup: { nl: 'Wedergeboorte. Dubbel.', wedergeboorte: true, dubbel: true },
  spell_fractalreplication: { nl: 'Twee kopieën van een minion van jou, naast die minion.', doel: vriendDoel, werk: (A, p, x, y) => A.neerRond(A.op(x, y).kaart, p, x, y, 2) },
  spell_dampeningwave: { nl: 'Een vijandelijke minion kan niet meer terugslaan.', doel: 'vijandMinion', werk: (A, p, x, y) => A.mod(A.op(x, y), { sleutels: { geenTerugslag: true } }) },
  spell_flashreincarnation: { nl: 'Is de volgende kaart die je deze beurt speelt een minion, dan kost hij 2 minder en krijgt hij 2 schade.', werk: (A, p) => A.spelerMod(p, { soort: 'volgendeKaartMinion', n: 2, schade: 2, tot: 'einde' }) },
  spell_diretidefrenzy: { nl: 'Een minion van jou krijgt +1 aanval en Razernij.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 1, 0, { sleutels: { razernij: true } }) },
  spell_tremor: { nl: 'Verdoof de vijandelijke minions in een gebied van 2 bij 2.', doel: 'vak2x2', werk: (A, p, x, y) => { for (const e of inGebied(A, gebied(x, y, 2, 2))) if (!e.generaal && e.speler !== p) A.verdoof(e) } },
  spell_danceofdreams: { nl: 'Als er deze beurt een minion van jou sterft, trek je een kaart.', werk: (A, p) => A.spelerMod(p, { soort: 'trekBijDood', tot: 'einde' }) },
  spell_greaterfortitude: { nl: 'Een minion van jou krijgt +2/+2.', doel: vriendDoel, werk: (A, p, x, y) => A.buff(A.op(x, y), 2, 2) },
  spell_earthsphere: { nl: 'Je generaal krijgt 8 leven terug.', werk: (A, p) => A.genees(eigenGen(A, p), 8) },
  spell_boundedlifeforce: { nl: 'Je generaal wordt 10/10.', werk: (A, p) => { const g = eigenGen(A, p); g.schade = 0; A.mod(g, { zetAtk: 10, zetHp: 10 }) } },
  spell_amplification: { nl: 'Een minion van jou met schade krijgt +2 aanval en +4 leven.', doel: (A, p) => vakken(A.minions(e => e.speler === p && e.schade > 0)), werk: (A, p, x, y) => A.buff(A.op(x, y), 2, 4) },
  spell_metamorphosis: { nl: 'Alle vijandelijke minions worden tot het eind van de volgende beurt van de ander een Magma (1/1) zonder eigenschappen.', werk: (A, p) => { for (const e of A.minions(e => e.speler !== p)) A.tijdelijk(e, 'faction5_minimagmar', p) } },
  spell_plasmastorm: { nl: 'Vernietig ALLE minions met 3 of minder aanval.', werk: A => { for (const e of A.minions(e => A.aanval(e) <= 3)) A.dood(e) } },
  spell_chrysalisbloom: { nl: 'Een willekeurig ei op 4 willekeurige vakjes.', werk: (A, p) => { const l = A.legerKaarten(5, k => k.soort === 'eenheid'); for (let i = 0; i < 4; i++) { const v = A.vrijeVakken(); if (!v.length) break; const [x, y] = A.kies(v); A.ei(A.kies(l), p, x, y) } } },
  spell_naturalselection: { nl: 'Vernietig een minion met de laagste aanval (of gelijk aan de laagste).', doel: (A, p) => { const l = A.minions(e => e.speler === p || !A.heeft(e, 'spreukImmuun')); if (!l.length) return []; const m = Math.min(...l.map(e => A.aanval(e))); return vakken(l.filter(e => A.aanval(e) === m)) }, werk: (A, p, x, y) => A.dood(A.op(x, y)) },
  spell_mindsteal: { nl: 'Steel een willekeurige minion uit het deck van de ander en zet hem neer.', magSpelen: (A, p) => A.uitDeck(1 - p, k => k.soort === 'eenheid').length > 0, werk: (A, p) => { const s = A.speler(1 - p); const l = s.deck.map((id, i) => [id, i]).filter(([id]) => A.K[id].soort === 'eenheid'); if (!l.length) return; const [id, i] = A.kies(l); s.deck.splice(i, 1); const g = eigenGen(A, p); const v = A.vrijRondom(g.x, g.y); const plek = v.length ? A.kies(v) : A.kies(A.vrijeVakken()); if (plek) A.zetNeer(id, p, plek[0], plek[1]) } },
  spell_eggmorph: { nl: 'Verander een minion in een ei (van zichzelf), of laat een ei meteen uitkomen.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y); if (e.ei) { const id = e.ei, q = e.speler; A.weg(e); A.spel.eenheden = A.spel.eenheden.filter(o => !o.dood); A.zetNeer(id, q, x, y) } else { const id = e.kaart, q = e.speler; A.weg(e); A.spel.eenheden = A.spel.eenheden.filter(o => !o.dood); A.ei(id, q, x, y) } } },
  spell_kineticequilibrium: { nl: '2 schade aan ALLE minions in een gebied van 3 bij 3. Je eigen minions daar krijgen ook +2 aanval.', doel: 'vak', werk: (A, p, x, y) => { const l = inGebied(A, gebied(x - 1, y - 1, 3, 3)).filter(e => !e.generaal); for (const e of l) A.schade(e, 2, null); for (const e of l) if (!e.dood && e.speler === p) A.buff(e, 2, 0) } },
  artifact_adamantineclaws: { nl: 'Je generaal krijgt +4 aanval.', artefact: { atk: 4 } },
  artifact_twinfang: { nl: 'Als een minion van jou of je generaal schade krijgt, krijgt je generaal +2 aanval.', artefact: { bij: { eigenGeraakt: (A, g) => A.buff(g, 2, 0) } } },
  artifact_pristinescale: { nl: 'Je generaal krijgt Razernij.', artefact: { sleutels: { razernij: true } } },

  // ——— Vanar ———
  faction6_general: { nl: 'Bloedspreuk: 2 schade aan alle vijanden in de kolom van de vijandelijke generaal.' },
  faction6_altgeneral: { nl: 'Bloedspreuk: minions die je deze beurt neerzet, krijgen +1/+1.' },
  faction6_thirdgeneral: { nl: 'Bloedspreuk: verdoof een vijandelijke minion naast je generaal.' },
  spell_warbird: { nl: '2 schade aan alle vijanden in de kolom van de vijandelijke generaal.', werk: (A, p) => { const vg = vijandGen(A, p); for (const e of A.eenheden(e => e.speler !== p && e.x === vg.x)) A.schade(e, 2, null) } },
  spell_kineticsurge: { nl: 'Minions die je deze beurt neerzet, krijgen +1/+1.', werk: (A, p) => A.spelerMod(p, { soort: 'neerDezeBeurt', atk: 1, hp: 1, tot: 'einde' }) },
  spell_stunbbs: { nl: 'Verdoof een vijandelijke minion naast je generaal.', doel: 'vijandMinionNaastGeneraal', werk: (A, p, x, y) => A.verdoof(A.op(x, y)) },
  faction6_fenrirwarmaster: { nl: 'Laatste wens: een Ghost Wolf (3/2) op dit vakje.', bij: { laatsteWens: (A, e) => { if (A.leeg(e.x, e.y)) A.zetNeer('faction6_ghostwolf', e.speler, e.x, e.y) } } },
  faction6_ghostwolf: { nl: 'Een spookwolf.' },
  faction6_crystalcloaker: { nl: 'Infiltreer: +2 aanval op de helft van de ander.', infiltreer: { atk: 2 } },
  faction6_arcticdisplacer: { nl: 'Luchtlanding: mag overal op het veld komen.', luchtlanding: true },
  faction6_arcticrhyno: { nl: 'Infiltreer: +1 aanval en Dubbel.', infiltreer: { atk: 1, sleutels: { dubbel: true } } },
  faction6_prismaticgiant: { nl: 'Laatste wens: een Ice Drake (4/8) op dit vakje.', bij: { laatsteWens: (A, e) => { if (A.leeg(e.x, e.y)) A.zetNeer('faction6_icedrake', e.speler, e.x, e.y) } } },
  faction6_icedrake: { nl: 'Een ijsdraak.' },
  faction6_wyrbeast: { nl: 'Infiltreer: als hij sterft, gaat hij terug naar je hand.', bij: { laatsteWens: (A, e) => { if (A.opVijandHelft(e)) A.inHand(e.speler, e.kaart) } } },
  faction6_wolfraven: { nl: 'Vliegen. Infiltreer: +3 aanval.', vliegen: true, infiltreer: { atk: 3 } },
  faction6_boreanbear: { nl: 'Als je een Vespyr neerzet, krijgt hij +1 aanval.', bij: { neer: (A, e, n) => { if (n.speler === e.speler && A.ras(n) === 'vespyr') A.buff(e, 1, 0) } } },
  faction6_hearthsister: { nl: 'Openingszet: wissel van plek met een andere minion (van wie dan ook).', gambitDoel: (A, p, x, y) => vakken(A.minions(e => e.x !== x || e.y !== y)), bij: { openingszet: (A, e, d) => A.wissel(e, doelOp(A, d)) } },
  faction6_razorback: { nl: 'Openingszet: al je minions krijgen deze beurt +2 aanval.', bij: { openingszet: (A, e) => { for (const o of A.minions(o => o.speler === e.speler)) A.mod(o, { atk: 2, tot: 'einde' }) } } },
  faction6_ancientgrove: { nl: 'Provoceer. Openingszet: je minions krijgen "Laatste wens: een Treant (1/1, Provoceer) op dit vakje".', provoceer: true, bij: { openingszet: (A, e) => { for (const o of A.minions(o => o.speler === e.speler)) A.mod(o, { werking: 'treant' }) } } },
  faction6_treant: { nl: 'Provoceer.', provoceer: true },
  faction6_voiceofthewind: { nl: 'Als je een minion uit je hand neerzet: een Winter Maerid (2/2, Vespyr) ernaast.', bij: { neer: (A, e, n, uitHand) => { if (uitHand && n.speler === e.speler && !n.generaal) A.neerRond('faction6_waterbear', e.speler, n.x, n.y) } } },
  faction6_waterbear: { nl: 'Een Vespyr van het water.' },
  faction6_snowelemental: { nl: 'Als je een Vespyr neerzet: 2 schade aan een willekeurige vijandelijke minion.', bij: { neer: (A, e, n) => { if (n.speler === e.speler && A.ras(n) === 'vespyr') { const v = A.kies(A.minions(o => o.speler !== e.speler)); if (v) A.schade(v, 2, e) } } } },
  faction6_wolfaspect: { nl: 'Een Ravager zonder eigenschappen.' },
  faction6_azuredrake: { nl: 'Vliegen.', vliegen: true },
  faction6_seismicelemental: { nl: 'Een aardgeest.' },
  faction6_gravitywell: { nl: 'Muur: kan niet lopen. Provoceer.', muur: true, provoceer: true },
  faction6_blazingspines: { nl: 'Muur: kan niet lopen, wel aanvallen.', muur: true },
  faction6_bonechillbarrier: { nl: 'Muur. Wie hem van ernaast aanvalt, is verdoofd.', muur: true, verdooftAanvaller: true },
  faction6_crystalwisp: { nl: 'Laatste wens: je krijgt voorgoed 1 mana erbij.', bij: { laatsteWens: (A, e) => A.maxMana(e.speler, 1) } },
  spell_gravitywell: { nl: 'Vier muren (0/1, Provoceer) aan elkaar vast.', doel: 'leegVak', werk: (A, p, x, y) => muren(A, 'faction6_gravitywell', p, x, y, 4) },
  spell_bonechillbarrier: { nl: 'Drie muren (0/2, Vespyr) aan elkaar vast. Wie ze aanvalt, is verdoofd.', doel: 'leegVak', werk: (A, p, x, y) => muren(A, 'faction6_bonechillbarrier', p, x, y, 3) },
  spell_blazingspines: { nl: 'Twee muren (3/3) aan elkaar vast die kunnen aanvallen.', doel: 'leegVak', werk: (A, p, x, y) => muren(A, 'faction6_blazingspines', p, x, y, 2) },
  spell_chromaticcold: { nl: 'Dispel een vakje. Staat er een vijand op, dan krijgt die 1 schade.', doel: 'vak', werk: (A, p, x, y) => { const e = A.op(x, y); A.spel.kruip = A.spel.kruip.filter(k => !(k.x === x && k.y === y)); if (e) { A.dispel(e); if (e.speler !== p) A.schade(e, 1, null) } } },
  spell_flashfreeze: { nl: '1 schade aan een minion, en hij is een beurt verdoofd.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y); A.schade(e, 1, null); A.verdoof(e) } },
  spell_permafrostshield: { nl: 'Een minion van jou krijgt +3 aanval. Is het een Vespyr, dan ook +3 leven.', doel: vriendDoel, werk: (A, p, x, y) => { const e = A.op(x, y); A.buff(e, 3, A.ras(e) === 'vespyr' ? 3 : 0) } },
  spell_avalanche: { nl: '4 schade aan alles op jouw helft van het veld, en alles daar is verdoofd.', werk: (A, p) => { const l = A.eenheden(e => A.opEigenHelft(p, e.x)); for (const e of l) A.schade(e, 4, null); for (const e of l) if (!e.dood) A.verdoof(e) } },
  spell_elementalfury: { nl: 'Een minion van jou krijgt +2 aanval en krijgt deze beurt geen schade.', doel: vriendDoel, werk: (A, p, x, y) => { const e = A.op(x, y); A.buff(e, 2, 0); A.mod(e, { sleutels: { geenSchadeDezeBeurt: true }, tot: 'einde' }) } },
  spell_numb: { nl: 'Verplaats een vijand 1 vakje.', doel: 'vijand', tweedeDoel: (A, p, x, y) => A.vrijRondom(x, y), werk: (A, p, x, y, x2, y2) => A.teleport(A.op(x, y), x2, y2) },
  spell_markofsolitude: { nl: 'Een minion wordt 5/5. Hij kan geen generaals meer aanvallen.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y); e.schade = 0; A.mod(e, { zetAtk: 5, zetHp: 5, sleutels: { nietTegenGeneraals: true } }) } },
  spell_aspectofthewolf: { nl: 'Verander een minion in een Ravager (3/3) zonder eigenschappen.', doel: 'minion', werk: (A, p, x, y) => A.verander(A.op(x, y), 'faction6_wolfaspect') },
  spell_aspectofthedrake: { nl: 'Verander een minion in een Whyte Drake (4/4, Vliegen). Je minions ernaast krijgen Vliegen.', doel: 'minion', werk: (A, p, x, y) => { A.verander(A.op(x, y), 'faction6_azuredrake'); for (const o of rondMinions(A, x, y, o => o.speler === p)) A.mod(o, { sleutels: { vliegen: true } }) } },
  spell_aspectofthemountains: { nl: 'Verander een minion in een Seismic Elemental (5/5). 5 schade aan de vijandelijke minions eromheen.', doel: 'minion', werk: (A, p, x, y) => { A.verander(A.op(x, y), 'faction6_seismicelemental'); for (const o of rondMinions(A, x, y, o => o.speler !== p)) A.schade(o, 5, null) } },
  spell_ritualofthewind: { nl: 'Wissel de aanval en het leven van een minion om.', doel: 'minion', werk: (A, p, x, y) => { const e = A.op(x, y), a = A.aanval(e), h = A.leven(e); e.schade = 0; A.mod(e, { zetAtk: h, zetHp: a }) } },
  spell_icecage: { nl: 'Een minion gaat terug naar de hand van zijn eigenaar.', doel: 'minion', werk: (A, p, x, y) => A.terugNaarHand(A.op(x, y)) },
  spell_spiritofthewild: { nl: 'Je minions op de helft van de ander mogen nog een keer lopen en aanvallen.', werk: (A, p) => { for (const e of A.minions(e => e.speler === p && A.opVijandHelft(e))) A.rusten(e) } },
  spell_cryogenesis: { nl: '4 schade aan een vijandelijke minion. Trek een Vespyr uit je deck.', doel: 'vijandMinion', werk: (A, p, x, y) => { A.schade(A.op(x, y), 4, null); A.trekUit(p, k => k.ras === 'vespyr') } },
  artifact_snowpiercer: { nl: 'Je generaal krijgt +3 aanval.', artefact: { atk: 3 } },
  artifact_frostbiter: { nl: 'Aan het eind van je beurt doet je generaal 2 schade aan elke vijandelijke minion om hem heen.', artefact: { bij: { eindeBeurt: (A, g) => { for (const o of rondMinions(A, g.x, g.y, o => o.speler !== g.speler)) A.schade(o, 2, g) } } } },
  artifact_winterblade: { nl: 'Je generaal krijgt +2 aanval. Vijandelijke minions die je generaal schade doet, zijn verdoofd.', artefact: { atk: 2, bij: { schadeGedaan: (A, g, n, d) => { if (!d.dood && !d.generaal && d.speler !== g.speler) A.verdoof(d) } } } },

  // ——— neutraal ———
  neutral_firespitter: { nl: 'Afstand.', afstand: true },
  neutral_komodocharger: { nl: '' },
  neutral_planarscout: { nl: 'Luchtlanding.', luchtlanding: true },
  neutral_ephemeralshroud: { nl: 'Openingszet: dispel een vakje ernaast.', gambitDoel: (A, p, x, y) => A.rondom(x, y), bij: { openingszet: (A, e, d) => { if (!d) return; const o = A.op(d[0], d[1]); A.spel.kruip = A.spel.kruip.filter(k => !(k.x === d[0] && k.y === d[1])); if (o) A.dispel(o) } } },
  neutral_valehunter: { nl: 'Afstand.', afstand: true },
  neutral_sunseer: { nl: 'Als hij schade doet, krijgt je generaal 2 leven terug.', bij: { schadeGedaan: (A, e) => A.genees(eigenGen(A, e.speler), 2) } },
  neutral_manaforger: { nl: 'De eerste spreuk (geen bloedspreuk) die je elke beurt speelt, kost 1 minder.', kostAura: (A, b, p, k) => (p === b.speler && k.soort === 'spreuk' && !k.bloedspreuk && !A.speler(p).spreukDezeBeurt ? -1 : 0) },
  neutral_prismaticillusionist: { nl: 'Als je een spreuk speelt: een Illusion (2/1) op een vakje ernaast.', bij: { spreuk: (A, e) => A.neerRond('neutral_arcaneillusion', e.speler, e.x, e.y) } },
  neutral_arcaneillusion: { nl: 'Een illusie.' },
  neutral_alcuinloremaster: { nl: 'Openingszet: een kopie van de laatste spreuk die je speelde, in je hand.', bij: { openingszet: (A, e) => { const s = A.speler(e.speler); if (s.laatsteSpreuk && !A.K[s.laatsteSpreuk].bloedspreuk) A.inHand(e.speler, s.laatsteSpreuk) } } },
  neutral_owlbeastsage: { nl: 'Als je een spreuk speelt, krijgen je Arcanyst-minions +2 leven.', bij: { spreuk: (A, e) => { for (const o of A.minions(o => o.speler === e.speler && A.ras(o) === 'arcanyst')) A.buff(o, 0, 2) } } },
  neutral_lightbender: { nl: 'Openingszet: dispel ALLE vakjes om hem heen.', bij: { openingszet: (A, e) => { for (const o of rond(A, e.x, e.y)) A.dispel(o); A.spel.kruip = A.spel.kruip.filter(k => afstand(k, e) !== 1) } } },
  neutral_roguewarden: { nl: 'Afstand.', afstand: true },
  neutral_vineentangler: { nl: 'Provoceer.', provoceer: true },
  neutral_rockpulverizer: { nl: 'Provoceer.', provoceer: true },
  neutral_windstopper: { nl: 'Afstandsaanvallers moeten eerst hem aanvallen.', afstandStopper: true },
  neutral_primusshieldmaster: { nl: 'Provoceer: vijanden naast hem kunnen niet weg en moeten hem aanvallen.', provoceer: true },
  neutral_hailstonehowler: { nl: 'Provoceer.', provoceer: true },
  neutral_whistlingblade: { nl: 'Provoceer.', provoceer: true },
  neutral_bluetipscorpion: { nl: 'Doet dubbele schade aan minions.', dubbelTegenMinions: true },
  neutral_crimsonoculus: { nl: 'Als de ander een minion neerzet, krijgt hij +1/+1.', bij: { neer: (A, e, n) => { if (n.speler !== e.speler && !n.generaal) A.buff(e, 1, 1) } } },
  neutral_thornneedler: { nl: '' },
  neutral_serpenti: { nl: 'Razernij.', razernij: true },
  neutral_venomtoth: { nl: 'Als de ander een minion neerzet: 1 schade aan de vijandelijke generaal.', bij: { neer: (A, e, n) => { if (n.speler !== e.speler && !n.generaal) A.schade(vijandGen(A, e.speler), 1, e) } } },
  neutral_skyrockgolem: { nl: '' },
  neutral_bloodshardgolem: { nl: '' },
  neutral_dragonebonegolem: { nl: '' },
  neutral_stormmetalgolem: { nl: '' },
  neutral_brightmossgolem: { nl: '' },
  neutral_hailstonegolem: { nl: '' },
  neutral_mechaz0rhelm: { nl: 'Openingszet: MECHAZ0R is 20% verder gebouwd (bij 100% komt hij erbij).', bij: { openingszet: (A, e) => A.mech(e) } },
  neutral_mechaz0rwings: { nl: 'Luchtlanding. Openingszet: MECHAZ0R +20%.', luchtlanding: true, bij: { openingszet: (A, e) => A.mech(e) } },
  neutral_mechaz0rcannon: { nl: 'Afstand. Openingszet: MECHAZ0R +20%.', afstand: true, bij: { openingszet: (A, e) => A.mech(e) } },
  neutral_mechaz0rsword: { nl: 'Razernij. Openingszet: MECHAZ0R +20%.', razernij: true, bij: { openingszet: (A, e) => A.mech(e) } },
  neutral_mechaz0rchassis: { nl: 'Krachtveld: de eerste schade per beurt gaat er niet af. Openingszet: MECHAZ0R +20%.', krachtveld: true, bij: { openingszet: (A, e) => A.mech(e) } },
  neutral_mechaz0r: { nl: 'Luchtlanding, Krachtveld, Razernij, Afstand.', luchtlanding: true, krachtveld: true, razernij: true, afstand: true },
  neutral_spotteddragonlark: { nl: 'Vliegen.', vliegen: true },
  neutral_putridmindflayer: { nl: 'Vliegen: mag overal heen.', vliegen: true },
  neutral_flamewing: { nl: 'Vliegen.', vliegen: true },
  neutral_lightningbeetle: { nl: 'Vliegen.', vliegen: true },
  neutral_phasehound: { nl: 'Openingszet: allebei trekken jullie een kaart.', bij: { openingszet: (A, e) => { A.trek(e.speler); A.trek(1 - e.speler) } } },
  neutral_blacksandburrower: { nl: 'Als hij schade overleeft, gaat hij terug naar je hand.', bij: { schadeGenomen: (A, e) => A.terugNaarHand(e) } },
  neutral_minijax: { nl: 'Afstand.', afstand: true },
  neutral_jaxtruesight: { nl: 'Afstand. Openingszet: een Mini-Jax (1/1, Afstand) in elke hoek.', afstand: true, bij: { openingszet: (A, e) => { for (const [x, y] of [[0, 0], [8, 0], [0, 4], [8, 4]]) if (A.leeg(x, y)) A.zetNeer('neutral_minijax', e.speler, x, y) } } },
  neutral_repulsionbeast: { nl: 'Openingszet: duw een vijandelijke minion ernaast naar een leeg vakje naar keuze.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler !== p)), gambitTweede: A => A.vrijeVakken(), bij: { openingszet: (A, e, d, d2) => { const o = doelOp(A, d); if (o && d2) A.teleport(o, d2[0], d2[1]) } } },
  neutral_silvertonguecorsair: { nl: 'Krijgt geen schade van generaals.', geenSchadeVanGeneraals: true },
  neutral_saberspinetiger: { nl: 'Snel: mag meteen lopen en aanvallen.', snel: true },
  neutral_piercingmantis: { nl: 'Razernij.', razernij: true },
  neutral_twilightmage: { nl: 'Openingszet: een kopie van een willekeurige spreuk die je dit spel speelde, in je hand.', bij: { openingszet: (A, e) => { const l = A.speler(e.speler).spreuken.filter(id => !A.K[id].bloedspreuk); if (l.length) A.inHand(e.speler, A.kies(l)) } } },
  neutral_primusfist: { nl: 'Openingszet: een minion van jou ernaast krijgt deze beurt +2 aanval.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler === p)), bij: { openingszet: (A, e, d) => A.mod(doelOp(A, d), { atk: 2, tot: 'einde' }) } },
  neutral_golemmetallurgist: { nl: 'De eerste golem die je elke beurt neerzet, kost 1 minder.', kostAura: (A, b, p, k) => (p === b.speler && k.ras === 'golem' && !A.speler(p).golemDezeBeurt ? -1 : 0) },
  neutral_golemvanquisher: { nl: 'Provoceer. Je andere golems hebben Provoceer.', provoceer: true, aura: (A, b, e) => (e !== b && e.speler === b.speler && A.ras(e) === 'golem' ? { sleutels: { provoceer: true } } : null) },
  neutral_frostbonenaga: { nl: 'Openingszet: 2 schade aan alles om hem heen.', bij: { openingszet: (A, e) => { for (const o of rond(A, e.x, e.y)) A.schade(o, 2, e) } } },
  neutral_archonspellbinder: { nl: 'Spreuken van de ander (geen bloedspreuken) kosten 1 meer.', kostAura: (A, b, p, k) => (p !== b.speler && k.soort === 'spreuk' && !k.bloedspreuk ? 1 : 0) },
  neutral_silhouttetracer: { nl: 'Openingszet: verplaats je generaal tot 3 vakjes.', gambitDoel: (A, p) => { const g = eigenGen(A, p); return binnen(A, g.x, g.y, 3) }, bij: { openingszet: (A, e, d) => { if (d) A.teleport(eigenGen(A, e.speler), d[0], d[1]) } } },
  neutral_sarlactheeternal: { nl: 'Laatste wens: hij komt terug op een willekeurig vakje.', bij: { laatsteWens: (A, e) => { const v = A.vrijeVakken(); if (v.length) { const [x, y] = A.kies(v); A.zetNeer(e.kaart, e.speler, x, y) } } } },
  neutral_darknemesis: { nl: 'Aan het begin van je beurt: 4 schade aan de vijandelijke generaal, en hij krijgt +4 aanval.', bij: { beginBeurt: (A, e) => { A.schade(vijandGen(A, e.speler), 4, e); A.buff(e, 4, 0) } } },
  neutral_mirkblooddevourer: { nl: 'Minions die je naast hem neerzet, krijgen +1/+1.', bij: { neer: (A, e, n) => { if (n.speler === e.speler && !n.generaal && A.naast(e, n)) A.buff(n, 1, 1) } } },
  neutral_sojourner: { nl: 'Als hij schade doet, trek je een kaart.', bij: { schadeGedaan: (A, e) => A.trek(e.speler) } },
  neutral_azurehornshaman: { nl: 'Laatste wens: je minions om hem heen krijgen +4 leven.', bij: { laatsteWens: (A, e) => { for (const o of rondMinions(A, e.x, e.y, o => o.speler === e.speler)) A.buff(o, 0, 4) } } },
  neutral_flamebloodwarlock: { nl: 'Openingszet: 3 schade aan BEIDE generaals.', bij: { openingszet: (A, e) => { A.schade(A.generaal(0), 3, null); A.schade(A.generaal(1), 3, null) } } },
  neutral_bloodtearalchemist: { nl: 'Openingszet: 1 schade aan een vijand.', gambitDoel: (A, p) => vakken(A.eenheden(e => e.speler !== p)), bij: { openingszet: (A, e, d) => A.schade(doelOp(A, d), 1, e) } },
  neutral_dancingblades: { nl: 'Openingszet: 3 schade aan de minion vóór hem (van wie dan ook).', bij: { openingszet: (A, e) => { const [x, y] = A.voor(e); const o = A.op(x, y); if (o && !o.generaal) A.schade(o, 3, e) } } },
  neutral_crossbones: { nl: 'Openingszet: vernietig een vijandelijke minion met Afstand.', gambitDoel: (A, p) => vakken(A.minions(e => e.speler !== p && A.heeft(e, 'afstand'))), bij: { openingszet: (A, e, d) => A.dood(doelOp(A, d), e) } },
  neutral_swornavenger: { nl: 'Afstand. Als je generaal schade krijgt, krijgt hij +1 aanval.', afstand: true, bij: { generaalGeraakt: (A, e) => A.buff(e, 1, 0) } },
  neutral_sworndefender: { nl: 'Als je generaal schade krijgt, krijgt hij al zijn leven terug.', bij: { generaalGeraakt: (A, e) => A.genees(e, 99) } },
  neutral_redsynja: { nl: 'Als je generaal schade krijgt: 7 schade aan een willekeurige vijandelijke minion naast haar.', bij: { generaalGeraakt: (A, e) => { const v = A.kies(rondMinions(A, e.x, e.y, o => o.speler !== e.speler)); if (v) A.schade(v, 7, e) } } },
  neutral_coiledcrawler: { nl: 'Openingszet: vernietig een willekeurig artefact van de vijandelijke generaal.', bij: { openingszet: (A, e) => A.artefactWeg(1 - e.speler, 1) } },
  neutral_daggerkiri: { nl: 'Dubbel.', dubbel: true },
  neutral_artifacthunter: { nl: 'Openingszet: trek een willekeurig artefact uit je deck.', bij: { openingszet: (A, e) => A.trekUit(e.speler, k => k.soort === 'artefact') } },
  neutral_chaoselemental: { nl: 'Als hij schade krijgt, springt hij naar een willekeurig vakje.', bij: { schadeGenomen: (A, e) => { const v = A.vrijeVakken(); if (v.length) { const [x, y] = A.kies(v); A.teleport(e, x, y) } } } },
  neutral_mindwarper: { nl: 'Openingszet: een kopie van een willekeurige spreuk uit de hand van de ander, in je hand.', bij: { openingszet: (A, e) => { const l = A.speler(1 - e.speler).hand.filter(id => A.K[id].soort === 'spreuk'); if (l.length) A.inHand(e.speler, A.kies(l)) } } },
  neutral_pandora: { nl: 'Aan het eind van je beurt: een geestwolf (3/3) met een willekeurige eigenschap ernaast.', bij: { eindeBeurt: (A, e) => A.neerRond(A.kies(['neutral_pandoraminion1', 'neutral_pandoraminion2', 'neutral_pandoraminion3', 'neutral_pandoraminion4', 'neutral_pandoraminion5']), e.speler, e.x, e.y) } },
  neutral_pandoraminion1: { nl: 'Vliegen.', vliegen: true },
  neutral_pandoraminion2: { nl: 'Razernij.', razernij: true },
  neutral_pandoraminion3: { nl: 'Dubbel.', dubbel: true },
  neutral_pandoraminion4: { nl: 'Afstand.', afstand: true },
  neutral_pandoraminion5: { nl: 'Provoceer.', provoceer: true },
  neutral_luxignis: { nl: 'Afstand. Aan het eind van je beurt krijgen je minions om hem heen 2 leven terug.', afstand: true, bij: { eindeBeurt: (A, e) => { for (const o of rondMinions(A, e.x, e.y, o => o.speler === e.speler)) A.genees(o, 2) } } },
  neutral_syvreltheexile: { nl: 'Afstand. Minions die hij schade doet, worden vóór hem getrokken.', afstand: true, bij: { schadeGedaan: (A, e, n, d) => { if (d.dood || d.generaal) return; const [x, y] = A.voor(e); if (A.leeg(x, y)) A.teleport(d, x, y) } } },
  neutral_spelljammer: { nl: 'Allebei trekken jullie aan het eind van je beurt een kaart extra.', trekExtra: true },
  neutral_dilotas: { nl: 'Laatste wens: een Tombstone (0/8, Provoceer) naast je generaal.', bij: { laatsteWens: (A, e) => { const g = eigenGen(A, e.speler); if (g) A.neerRond('neutral_dilotastombstone', e.speler, g.x, g.y) } } },
  neutral_dilotastombstone: { nl: 'Provoceer.', provoceer: true },
  neutral_maw: { nl: 'Openingszet: 2 schade aan een vijandelijke minion ernaast.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler !== p)), bij: { openingszet: (A, e, d) => A.schade(doelOp(A, d), 2, e) } },
  neutral_deathblighter: { nl: 'Openingszet: 3 schade aan alle vijandelijke minions om hem heen.', bij: { openingszet: (A, e) => { for (const o of rondMinions(A, e.x, e.y, o => o.speler !== e.speler)) A.schade(o, 3, e) } } },
  neutral_healingmystic: { nl: 'Openingszet: geef iets 2 leven terug.', gambitDoel: A => vakken(A.eenheden(e => e.schade > 0)), bij: { openingszet: (A, e, d) => A.genees(doelOp(A, d), 2) } },
  neutral_voidhunter: { nl: 'Laatste wens: trek een kaart.', bij: { laatsteWens: (A, e) => A.trek(e.speler) } },
  neutral_ashmephyt: { nl: 'Openingszet: twee kopieën van hem op willekeurige vakjes.', bij: { openingszet: (A, e) => { for (let i = 0; i < 2; i++) { const v = A.vrijeVakken(); if (!v.length) break; const [x, y] = A.kies(v); A.zetNeer(e.kaart, e.speler, x, y) } } } },
  neutral_firstswordofakrane: { nl: 'Je andere minions hebben +1 aanval.', aura: (A, b, e) => (e !== b && e.speler === b.speler && !e.generaal ? { atk: 1 } : null) },
  neutral_thehighhand: { nl: 'Openingszet: +1/+1 voor elke kaart in de hand van de ander.', bij: { openingszet: (A, e) => { const n = A.speler(1 - e.speler).hand.length; if (n) A.buff(e, n, n) } } },
  neutral_eclipse: { nl: 'Als hij schade krijgt, doet hij evenveel schade aan de vijandelijke generaal.', bij: { schadeGenomen: (A, e, n) => A.schade(vijandGen(A, e.speler), n, e) } },
  neutral_ladylocke: { nl: 'Provoceer. Openingszet: andere minions die je deze beurt neerzet, krijgen +1/+1 en Provoceer.', provoceer: true, bij: { openingszet: (A, e) => A.spelerMod(e.speler, { soort: 'neerDezeBeurt', atk: 1, hp: 1, sleutels: { provoceer: true }, tot: 'einde' }) } },
  neutral_moebius: { nl: 'Aan het begin van je beurt krijgt hij al zijn leven terug en wisselen aanval en leven om.', bij: { beginBeurt: (A, e) => { e.schade = 0; const a = A.aanval(e), h = A.leven(e); A.mod(e, { zetAtk: h, zetHp: a }) } } },
  neutral_hankhart: { nl: 'Afstand. Als hij schade doet, krijgt hij evenveel leven terug.', afstand: true, bij: { schadeGedaan: (A, e, n) => A.genees(e, n) } },
  neutral_rook: { nl: 'Aan het eind van je beurt krijgt hij een willekeurige eigenschap van een leger.', bij: { eindeBeurt: (A, e) => { const s = A.kies([{ rugsteek: 2 }, { knal: true }, { groei: { atk: 1, hp: 1 } }, { razernij: true }, { vliegen: true }, { dubbel: true }, { provoceer: true }]); A.mod(e, { sleutels: s }) } } },
  neutral_purgatos: { nl: 'Als hij schade doet: 3 schade aan de vijandelijke generaal OF 3 leven terug voor je generaal.', bij: { schadeGedaan: (A, e) => { if (A.toeval() < 0.5) A.schade(vijandGen(A, e.speler), 3, e); else A.genees(eigenGen(A, e.speler), 3) } } },
  neutral_songweaver: { nl: 'Openingszet: een minion van jou ernaast krijgt +1/+1.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler === p)), bij: { openingszet: (A, e, d) => A.buff(doelOp(A, d), 1, 1) } },
  neutral_aethermaster: { nl: 'Je mag elke beurt een kaart extra vervangen.', extraVervangen: true },
  neutral_zenrui: { nl: 'Openingszet: neem een vijandelijke minion ernaast met 2 of minder aanval over.', gambitDoel: (A, p, x, y) => vakken(rondMinions(A, x, y, e => e.speler !== p && A.aanval(e) <= 2)), bij: { openingszet: (A, e, d) => A.overnemen(doelOp(A, d), e.speler) } },
  neutral_emeraldrejuvenator: { nl: 'Openingszet: BEIDE generaals krijgen 4 leven terug.', bij: { openingszet: A => { A.genees(A.generaal(0), 4); A.genees(A.generaal(1), 4) } } },
  neutral_zuraelthelifegiver: { nl: 'Openingszet: al je minions (geen tokens) die in de vorige beurt van de ander vernietigd zijn, komen terug op willekeurige vakjes.', bij: { openingszet: (A, e) => { for (const id of A.vernietigd(e.speler, A.beurt() - 1)) { const v = A.vrijeVakken(); if (!v.length) break; const [x, y] = A.kies(v); A.zetNeer(id, e.speler, x, y) } } } },
  neutral_paddo: { nl: 'Luchtlanding. Openingszet: duw ALLES om hem heen (ook generaals) naar willekeurige vakjes.', luchtlanding: true, bij: { openingszet: (A, e) => { for (const o of rond(A, e.x, e.y)) { const v = A.vrijeVakken(); if (v.length) { const [x, y] = A.kies(v); A.teleport(o, x, y) } } } } },
  neutral_necroseer: { nl: 'Laatste wens: trek een kaart.', bij: { laatsteWens: (A, e) => A.trek(e.speler) } },
  neutral_bloodletter: { nl: 'Doet dubbele schade aan generaals.', dubbelTegenGeneraal: true },
}

// ——— alles samenvoegen ———
const SOORT_NL = { eenheid: 'eenheid', spreuk: 'spreuk', artefact: 'artefact' }
void SOORT_NL
export const KAARTEN = {}
for (const [id, naam, leger, soort, mana, atk, hp, en, extra] of RIJEN) {
  const w = WERK[id] || {}
  const nl = w.nl ?? ''
  const k = { id, naam, leger, soort, mana, tekst: [nl, en || ''], ...extra }
  if (soort === 'eenheid') { k.atk = atk; k.hp = hp }
  if (k.generaal) k.generaal = true
  if (k.bloedspreuk) k.bloedspreuk = true
  if (k.token) k.token = true
  for (const [s, v] of Object.entries(w)) if (s !== 'nl') k[s] = v
  if (soort === 'spreuk' && !k.werk) k.werk = () => {}
  KAARTEN[id] = k
}
export const GENERAALS = {}
for (const k of Object.values(KAARTEN)) if (k.generaal) (GENERAALS[k.leger] ||= []).push(k.id)
export const GENERAAL = { 1: 'faction1_general', 2: 'faction2_general', 3: 'faction3_general', 4: 'faction4_general', 5: 'faction5_general', 6: 'faction6_general' }
// Kaarten die je in een deck kunt doen (geen generaals, tokens of bloedspreuken), per leger + neutraal.
export const VERZAMELING = Object.values(KAARTEN).filter(k => !k.generaal && !k.token && !k.bloedspreuk).map(k => k.id)

// De startdecks uit OpenDuelyst (factionFactory.coffee): de generaal + 27 kaarten.
const reeks = (...paren) => paren.flatMap(([id, n]) => Array(n).fill(id))
export const STARTDECKS = {}
STARTDECKS[1] = reeks(['artifact_sunstonebracers', 3], ['spell_truestrike', 3], ['spell_warsurge', 3], ['faction1_windbladeadept', 3], ['neutral_bloodshardgolem', 1], ['neutral_putridmindflayer', 1], ['neutral_saberspinetiger', 1], ['neutral_primusshieldmaster', 2], ['faction1_lysianbrawler', 3], ['neutral_necroseer', 3], ['neutral_stormmetalgolem', 1], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])
STARTDECKS[2] = reeks(['artifact_maskofbloodleech', 3], ['spell_killingedge', 3], ['faction2_kaidoassassin', 3], ['spell_phoenixfire', 3], ['neutral_saberspinetiger', 1], ['neutral_primusshieldmaster', 1], ['faction2_widowmaker', 3], ['neutral_hailstonegolem', 2], ['neutral_thornneedler', 1], ['neutral_necroseer', 2], ['neutral_bloodletter', 3], ['neutral_dragonebonegolem', 2])
STARTDECKS[3] = reeks(['spell_scionsfirstwish', 3], ['faction3_pyromancer', 3], ['artifact_staffofykir', 3], ['neutral_bloodshardgolem', 1], ['neutral_saberspinetiger', 1], ['neutral_putridmindflayer', 1], ['spell_entropicdecay', 3], ['faction3_windshrike', 3], ['neutral_hailstonegolem', 1], ['neutral_primusshieldmaster', 2], ['neutral_stormmetalgolem', 2], ['neutral_necroseer', 2], ['neutral_dragonebonegolem', 2])
STARTDECKS[4] = reeks(['artifact_hornoftheforsaken', 3], ['faction4_gloomchaser', 3], ['faction4_shadowwatcher', 3], ['spell_wraithlingswarm', 3], ['neutral_putridmindflayer', 1], ['neutral_hailstonegolem', 2], ['neutral_thornneedler', 2], ['spell_darktransformation', 3], ['neutral_necroseer', 3], ['neutral_stormmetalgolem', 2], ['neutral_dragonebonegolem', 2])
STARTDECKS[5] = reeks(['spell_greaterfortitude', 3], ['spell_naturalselection', 3], ['faction5_phalanxar', 3], ['neutral_bloodshardgolem', 1], ['neutral_putridmindflayer', 1], ['faction5_earthwalker', 3], ['neutral_saberspinetiger', 1], ['artifact_adamantineclaws', 3], ['neutral_necroseer', 3], ['neutral_brightmossgolem', 1], ['neutral_stormmetalgolem', 2], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])
STARTDECKS[6] = reeks(['spell_flashfreeze', 3], ['faction6_crystalcloaker', 3], ['spell_permafrostshield', 3], ['artifact_snowpiercer', 3], ['neutral_putridmindflayer', 1], ['neutral_flamewing', 2], ['neutral_hailstonegolem', 1], ['neutral_primusshieldmaster', 1], ['neutral_necroseer', 2], ['faction6_arcticdisplacer', 3], ['neutral_stormmetalgolem', 2], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])

export const LEGERS = [
  { id: 0, naam: 'Neutraal', en: 'Neutral', kleur: '#b9b9c8' },
  { id: 1, naam: 'Lyonar', en: 'Lyonar', kleur: '#f5c542', uitleg: ['Ridders van het licht: sterk samen rond de generaal.', 'Knights of light: strong together around their General.'] },
  { id: 2, naam: 'Songhai', en: 'Songhai', kleur: '#ff5a6e', uitleg: ['Snelle sluipers: rugsteek en vuurspreuken.', 'Swift assassins: backstab and fire spells.'] },
  { id: 3, naam: 'Vetruvian', en: 'Vetruvian', kleur: '#f0a050', uitleg: ['Woestijnvolk: knal over een hele rij en ijzeren dervisjen.', 'Desert empire: blast down a whole line and iron dervishes.'] },
  { id: 4, naam: 'Abyssian', en: 'Abyssian', kleur: '#a46cff', uitleg: ['Schaduwen: veel kleine wraithlings.', 'Shadows: swarms of little Wraithlings.'] },
  { id: 5, naam: 'Magmar', en: 'Magmar', kleur: '#59d17a', uitleg: ['Oerbeesten: groeien en een sterke generaal.', 'Primal beasts: they grow, and a strong General.'] },
  { id: 6, naam: 'Vanar', en: 'Vanar', kleur: '#6fd0ff', uitleg: ['IJsvolk: bevriezen en sluipen naar de overkant.', 'Ice clans: freeze foes and infiltrate.'] },
]
