// geomon.js (v23, 14 dec 2026, Marcel) - de regels van Geomon: welke geomon er zijn, en hoe je geomon zich voelt.
// v23 (14 dec 2026): de balans: balkjes zakken veel langzamer, acties geven maar een klein beetje honger/vies/moe.
// v22 (14 dec 2026): 😴 Moe (moe 0..100; vrij langzaam moe, in het hok slaapt hij bij; stemming 'moe'; MOE_*).
// v21 (14 dec 2026): 🎾 Spelen = penalty (PENALTY_PLEKKEN, naPenalty): woonkamer blij; achtertuin blijer maar viezer.
// v20 (11 dec 2026): oefenen (OEFEN, OEFEN_GEBIEDEN, magOefenen, naOefenen): in een park of de stad twee van je eigen geomon
//   tegen elkaar. Geen ervaring en geen schade; ze worden er wel blijer van, en hongeriger en viezer.
// v19 (10 dec 2026): je team van 6 (teamVan, inTeam, opslagVan, teamGeomon, wisselTeam): alleen je team leeft; de rest slaapt in de opslag.
//
// In gewone woorden: je geomon heeft drie meters van 0 tot 100: Buik (eten), Blij en Schoon. Ze zakken langzaam met de
// tijd. Woont je geomon in zijn verblijf, dan rust hij en zakken ze half zo snel. Laat je hem eruit (tamagotchi-modus),
// dan kun je hem voeren, borstelen en met hem spelen. Een geomon gaat nooit dood: hij wordt hooguit hongerig, vies of
// verdrietig, en dan beweegt hij trager.
// De tijd rekenen we uit als de widget opent (er draait niets op de achtergrond), dus het werkt ook als de app dicht was.
// Alles staat op dit toestel (localStorage, per account). De radar-schakelaar staat hier ook: radar uit = de GPS blijft uit.
// v3 (fase 3, de gevechten): elke geomon heeft ook een level, ervaring (xp) en een vierde meter Leven (0 tot 100).
// Leven zakt alleen in een gevecht en komt vanzelf terug: in het verblijf 15 per uur, vrij 8 per uur.
// v4 (fase 4, de automaten): munten (speelgeld, nooit te koop) en een tas. Munten verdien je met lopen, winnen en vangen.
// In de automaat bij de supermarkt koop je eten, bij de drogist zorgspullen (ITEMS). Voeren kan alleen met eten uit je tas.
// v5 (fase 5, Geomon Arena): ruilen met een vriend (deelbaar, ruil) en beloning na een oefengevecht (beloon).
// v6 (1 dec 2026, Marcel): je actieve geomon kan OVERLIJDEN (hij loopt nooit weg). Is zijn buik leeg (leegSinds), dan heb je nog een week
// (STERF_NA_UREN) om hem eten te geven. Daarna is hij overleden: een leeg hok (actief = ''), hij staat bij st.overleden,
// en je moet met de radar een nieuwe vangen (of een andere uit je verzameling kiezen). Bij een kerkhof kom je zijn geest
// tegen (geestVan). De andere geomon in je verzameling kunnen niet overlijden.
// v7 (2 dec 2026, Marcel): een teller, zoals de wachters in Koningsjacht: hoeveel geomon je ooit ving en versloeg
// (st.teller, tel). Hij gaat nooit omlaag, ook niet als je ruilt.
// v8 (2 dec 2026, Marcel): zes automaten (AUTOMATEN): zorg bij de drogist, eten bij de supermarkt, gewoon en snack bij
// tankstations, restaurants en winkelcentra, een begroeide in bos en natuur en een roestige in de stad. Nieuwe spullen:
// snoepje, donut, limonade, bessen en noten.
// v10 (4 dec 2026, Marcel): vlees. Versla je een wilde geomon, dan krijg je een stuk vlees (welk stuk hangt af van het type,
// zie vleesVan in geomongevecht.js): kippenpoot, zalmmoot of biefstuk. Vlees is eten (vlees: true), in geen automaat te
// koop, en heeft een plaatje (plaatje: Marcels tekening in assets/geomon/vlees-<id>.webp). stopInTas(st, id, n).
// v11 (4 dec 2026, Marcel): houdingen. Een soort kan eigen plaatjes hebben per houding (houdingen: voor, achter,
// verdedig, gewond); plaatjeVan(soort, houding) geeft dat plaatje, of anders gewoon het plaatje. De haan heeft Marcels
// nieuwe kip: voor en achter flapperen met de vleugels (bewegend plaatje) en zweven als een ballonnetje (zweeft: true).
// v12: alleen de vleugels van de kip flapperen, niet meer de zijkant van haar lichaam (nieuwe haan-voor/-achter);
// bij het scharnier is het gat opgevuld met dezelfde veren, zodat de achtergrond er niet doorheen schijnt.
// v13 (5 dec 2026, Marcel): de beer heeft Marcels nieuwe beer in vier houdingen (voor, achter, verdedigen, gewond). Hij
// zweeft niet en flappert niet: hij ademt rustig, net als elke geomon die niet zweeft.
// v15 (5 dec 2026, Marcel): geneeskrachtige kruiden (ITEMS.kruiden). Op de radar ligt soms een kruidensignaal in het bos,
// een park of op het platteland (geomonsignalen.js). Loop erheen: de kruiden gaan in je tas. Geef ze aan je geomon: zijn
// levensbalk gaat 40 omhoog. In geen automaat en geen kist te koop.
// v16 (6 dec 2026, Marcel): Yogi, de psychische geomon (zeldzaam: true, gebied 'overal'). Zie kiesOntmoeting, zweeftIn,
// GEWONE (je eerste geomon en een ei: alleen de gewone soorten). Versla je hem, dan krijg je geneeskrachtige kruiden.
// v17 (9 dec 2026, Marcel): de zorgkoffer. In de stad ligt soms een zorgkoffer bij een gebouw (geomonsignalen.js,
// Marcels rode koffer). Erin zitten geneesmiddelen (geomonkist.js kofferBuit), soms de nieuwe geneespil (ITEMS.geneespil:
// leven +50, alleen uit een koffer). Het tegenhanger van de kruiden in het groen.
// v18 (9 dec 2026, Marcel): evolueren. Een soort met evolueert: { naar, level } wordt op dat level een andere soort
// (verdienXp geeft dan evolutie: { van, naar }). De eerste: Marcels schildpad (water) wordt op level 16 een Schildvuist en
// op level 32 een Schildridder. Een geëvolueerde soort (van: ...) kom je niet als eerste geomon of uit een ei tegen;
// een wilde schildpad op een hoog level is meteen de sterkere vorm (vormOpLevel).
// v14 (5 dec 2026, Marcel): ook de kikker in vier houdingen (Marcels nieuwe kikker). Nu hebben alle drie hun eigen plaatjes.
// v9 (4 dec 2026, Marcel): de kisten (geomonkist.js). Daarin zitten soms zeldzame spullen (zeldzaam: true, in geen enkele
// automaat te koop) en heel soms een geomon-ei. Een ei broed je uit in je tas (broedUit): er komt een geomon uit.
// Geen DOM in dit bestand, zodat de regels in Node te testen zijn (tests/ui/test-geomon.mjs).

export const MAX = 100

// De geomon. De plaatjes zijn voorlopig (1 dec 2026: getekend naar Marcels tekening); gebied = waar je hem later buiten tegenkomt.
export const SOORTEN = [
  { id: 'haan', naam: 'Haan', naamEn: 'Rooster', gebied: 'platteland', kleur: '#e3262e', plaatje: './assets/geomon/haan.webp?v=4',
    zweeft: true, houdingen: { voor: './assets/geomon/haan-voor.webp?v=3', achter: './assets/geomon/haan-achter.webp?v=3',
      verdedig: './assets/geomon/haan-verdedig.webp?v=1', gewond: './assets/geomon/haan-gewond.webp?v=1' } },
  { id: 'kikker', naam: 'Kikker', naamEn: 'Frog', gebied: 'water', kleur: '#6cc24a', plaatje: './assets/geomon/kikker.webp?v=2',
    houdingen: { voor: './assets/geomon/kikker-voor.webp?v=1', achter: './assets/geomon/kikker-achter.webp?v=1',
      verdedig: './assets/geomon/kikker-verdedig.webp?v=1', gewond: './assets/geomon/kikker-gewond.webp?v=1' } },
  { id: 'beer', naam: 'Beer', naamEn: 'Bear', gebied: 'bos', kleur: '#8e4b2b', plaatje: './assets/geomon/beer.webp?v=2',
    houdingen: { voor: './assets/geomon/beer-voor.webp?v=1', achter: './assets/geomon/beer-achter.webp?v=1',
      verdedig: './assets/geomon/beer-verdedig.webp?v=1', gewond: './assets/geomon/beer-gewond.webp?v=1' } },
  // v18 (9 dec 2026, Marcel): de schildpad, met twee evoluties (Marcels drie tekeningen in vier houdingen)
  { id: 'schildpad', naam: 'Schildpad', naamEn: 'Turtle', gebied: 'water', kleur: '#2f8f83', plaatje: './assets/geomon/schildpad.webp?v=1',
    evolueert: { naar: 'schildvuist', level: 16 },
    houdingen: { voor: './assets/geomon/schildpad-voor.webp?v=1', achter: './assets/geomon/schildpad-achter.webp?v=1',
      verdedig: './assets/geomon/schildpad-verdedig.webp?v=1', gewond: './assets/geomon/schildpad-gewond.webp?v=1' } },
  { id: 'schildvuist', naam: 'Schildvuist', naamEn: 'Shellfist', gebied: 'water', kleur: '#2f8f83', plaatje: './assets/geomon/schildvuist.webp?v=1',
    van: 'schildpad', evolueert: { naar: 'schildridder', level: 32 },
    houdingen: { voor: './assets/geomon/schildvuist-voor.webp?v=1', achter: './assets/geomon/schildvuist-achter.webp?v=1',
      verdedig: './assets/geomon/schildvuist-verdedig.webp?v=1', gewond: './assets/geomon/schildvuist-gewond.webp?v=1' } },
  { id: 'schildridder', naam: 'Schildridder', naamEn: 'Shell Knight', gebied: 'water', kleur: '#2f8f83', plaatje: './assets/geomon/schildridder.webp?v=1',
    van: 'schildvuist',
    houdingen: { voor: './assets/geomon/schildridder-voor.webp?v=1', achter: './assets/geomon/schildridder-achter.webp?v=1',
      verdedig: './assets/geomon/schildridder-verdedig.webp?v=1', gewond: './assets/geomon/schildridder-gewond.webp?v=1' } },
  // 15 dec 2026 (Marcel): drie nieuwe, elk in vier houdingen: de draak (platteland), de stekelwasbeer (stad) en de kusvis (water)
  { id: 'draak', naam: 'Draak', naamEn: 'Dragon', gebied: 'platteland', kleur: '#c0392b', plaatje: './assets/geomon/draak.webp?v=1',
    houdingen: { voor: './assets/geomon/draak-voor.webp?v=1', achter: './assets/geomon/draak-achter.webp?v=1',
      verdedig: './assets/geomon/draak-verdedig.webp?v=1', gewond: './assets/geomon/draak-gewond.webp?v=1' } },
  { id: 'stekelwasbeer', naam: 'Stekelwasbeer', naamEn: 'Quillcoon', gebied: 'stad', kleur: '#a0703a', plaatje: './assets/geomon/stekelwasbeer.webp?v=1',
    houdingen: { voor: './assets/geomon/stekelwasbeer-voor.webp?v=1', achter: './assets/geomon/stekelwasbeer-achter.webp?v=1',
      verdedig: './assets/geomon/stekelwasbeer-verdedig.webp?v=1', gewond: './assets/geomon/stekelwasbeer-gewond.webp?v=1' } },
  { id: 'kusvis', naam: 'Kusvis', naamEn: 'Kissfish', gebied: 'water', kleur: '#7cb342', plaatje: './assets/geomon/kusvis.webp?v=1',
    houdingen: { voor: './assets/geomon/kusvis-voor.webp?v=1', achter: './assets/geomon/kusvis-achter.webp?v=1',
      verdedig: './assets/geomon/kusvis-verdedig.webp?v=1', gewond: './assets/geomon/kusvis-gewond.webp?v=1' } },
  // v16 (6 dec 2026, Marcel): Yogi, psychisch. Hij zweeft in kleermakerszit (voor en achter) met zijn ogen dicht; af en toe
  // landt hij en spiekt hij met één oog (spiek). Zeldzaam, overal; vaker bij een gebedshuis of spirituele plek.
  { id: 'yogi', naam: 'Yogi', naamEn: 'Yogi', gebied: 'overal', zeldzaam: true, kleur: '#7c3aed', plaatje: './assets/geomon/yogi.webp?v=1',
    zweeft: true, zweeftIn: ['voor', 'achter'], mediteert: true,
    houdingen: { voor: './assets/geomon/yogi-voor.webp?v=1', achter: './assets/geomon/yogi-achter.webp?v=1',
      verdedig: './assets/geomon/yogi-verdedig.webp?v=1', gewond: './assets/geomon/yogi-gewond.webp?v=1',
      spiek: './assets/geomon/yogi-spiek.webp?v=1' } },
]
// 15 dec 2026 (Marcel): het geomon-ei. Hij staat niet in SOORTEN (niet in de Geopedia, niet in het wild): je vindt hem in
// een nest. Hij heeft eigen (zwakke) aanvallen, je vangt hem altijd, hij hoeft niet verzorgd te worden en kan niet
// overlijden. Loop je met hem (hij in je team), dan komt hij uit (teLopen m; EI_METERS): een verrassing uit GEWONE.
// Win je een gevecht met het ei, dan telt dat als EI_WINST m.
export const EI = { id: 'ei', naam: 'Geomon-ei', naamEn: 'Geomon egg', gebied: 'overal', isEi: true, kleur: '#efe7da',
  plaatje: './assets/geomon/ei.webp?v=1' }
export const EI_METERS = { eerste: 300, nest: 1000 }
export const EI_WINST = 50
export const isEiGeomon = g => g?.soort === 'ei'
export const soort = id => (id === 'ei' ? EI : SOORTEN.find(s => s.id === id) || null)
// v16: de gewone soorten (niet zeldzaam): daaruit kies je je eerste geomon, en daar komt een ei uit.
// v18: alleen de eerste vorm (niet een geëvolueerde: die heeft van).
export const GEWONE = SOORTEN.filter(s => !s.zeldzaam && !s.van)
// v18: evolueren. De soort die een geomon van deze soort op dit level is (de schildpad op level 16: een Schildvuist).
export function vormOpLevel(id, level = 1) {
  let s = soort(id)
  for (let i = 0; s?.evolueert && level >= s.evolueert.level && soort(s.evolueert.naar) && i < 5; i++) s = soort(s.evolueert.naar)
  return s?.id || id
}
// De hele familie (eerste vorm eerst): ['schildpad', 'schildvuist', 'schildridder']; zonder evolutie alleen zichzelf
export function familie(id) {
  let s = soort(id)
  for (let i = 0; s?.van && i < 5; i++) s = soort(s.van)
  const uit = []
  for (let i = 0; s && i < 5; i++) { uit.push(s.id); s = s.evolueert ? soort(s.evolueert.naar) : null }
  return uit
}
// De volgende evolutie van deze soort: { naar, level } of null
export const volgendeEvolutie = id => { const e = soort(id)?.evolueert; return e && soort(e.naar) ? e : null }
// Zweeft deze soort in deze houding? (de kip altijd; Yogi alleen voor en achter, niet als hij verdedigt of gewond is)
export const zweeftIn = (s, houding = 'voor') => { const so = typeof s === 'string' ? soort(s) : s; return Boolean(so?.zweeft) && (!so.zweeftIn || so.zweeftIn.includes(houding)) }
// v11: het plaatje van een soort in een houding ('voor', 'achter', 'verdedig', 'gewond'); geen eigen plaatje = het gewone
export function plaatjeVan(s, houding = 'voor') {
  const so = typeof s === 'string' ? soort(s) : s
  return so?.houdingen?.[houding] || so?.plaatje || ''
}

// Hoeveel punten per uur een meter zakt (buiten het verblijf); in het verblijf de helft.
// v23 (14 dec 2026, Marcel): de balans. Zorg moet er zijn, maar niet constant: ongeveer twee keer per dag even verzorgen.
//   Vol -> honger (25) duurt vrij ~30 uur (in het hok ~60), verdrietig ~37 uur, vies ~50 uur. (Was 6 / 4 / 3 per uur.)
//   Een actie (spelen, oefenen, vechten) geeft maar een klein beetje honger, vies en moe.
export const ZAKT_PER_UUR = { buik: 2.5, blij: 2, schoon: 1.5 }
// v22 (14 dec 2026, Marcel): 😴 Moe. 0 = uitgerust, 100 = doodmoe (dit balkje loopt dus andersom: vol = moe).
// Vrij (buiten het hok) wordt hij langzaam moe; in het hok slaapt hij bij. Spelen, oefenen en vechten maken extra moe.
// Vanaf MOE_GRENS is hij moe (stemming 'moe'): dan is hij zwakker in een gevecht, net als met honger.
export const MOE_PER_UUR = { vrij: 2, verblijf: -10 }   // v23: vrij ~37 uur tot moe; een nacht in het hok (8 uur) = uitgerust (was 4 / -12)
export const MOE_GRENS = 75
export const MOE_NA_GEVECHT = 3   // v23 (was 6)
export const BLIJ_NA_VERLIES = 8  // v23: verliezen maakt wat minder blij (was 15)
export const RUST_FACTOR = 0.5
export const HERSTEL_PER_UUR = { verblijf: 15, vrij: 8 }
export const MAX_LEVEL = 50
export const STERF_NA_UREN = 7 * 24      // een week na een lege buik overlijdt je actieve geomon (Marcel)
export const MAX_OVERLEDEN = 50
export const xpNodig = level => 40 + 20 * level        // ervaring om van dit level naar het volgende te gaan
const MAX_UREN = 24 * 14   // langer weg dan twee weken telt niet extra

// Wat een verzorging doet (gratis). Voeren gaat met eten uit je tas (ITEMS).
export const ACTIES = {
  liefde: { blij: 15 },          // 10 dec 2026: ❤️ Liefde (aaien) uit het menu als je op je geomon tikt
  borstelen: { schoon: 35, blij: 5 },
  spelen: { blij: 20, buik: -3, schoon: -3, moe: 4 },          // v23: een klein beetje honger, vies en moe (was 25/-5/-5/10)
}

// 14 dec 2026 (Marcel): 🎾 Spelen = een penaltyspel (geomonpenalty.js), in de woonkamer of in de achtertuin.
// In de achtertuin wordt je geomon blijer dan binnen, maar ook viezer (gras en modder). Na het spel (of als je
// stopt nadat je minstens één keer schoot) telt dit voor je geomon die vrij is (de actieve).
export const PENALTY_PLEKKEN = {
  woonkamer: { blij: 15, buik: -3, moe: 4 },                      // v23 (was 20/-5/8)
  tuin: { blij: 25, buik: -4, schoon: -8, moe: 6 },               // v23: buiten blijer maar wat viezer (was 35/-8/-20/12)
}
export function naPenalty(st, plek, nu = Date.now()) {
  const a = PENALTY_PLEKKEN[plek]
  if (!a) throw new Error('Onbekende plek: ' + plek)
  const b = bijwerken(st, nu)
  return { ...b, geomon: b.geomon.map(g => {
    if (g.id !== b.actief) return g
    const n = { ...g }
    for (const [k, v] of Object.entries(a)) n[k] = perk(getal(g[k], k === 'moe' ? 0 : 100) + v)
    return zetLeeg(n, nu)
  }) }
}

// ---- munten en de automaten ----
// soort: eten (daarmee kun je voeren) of zorg; prijs in munten; wat het doet met de meters.
// winkel: in welke automaat het oorspronkelijk zat (oude tests en itemsVan('supermarkt') blijven zo werken).
export const ITEMS = {
  appel: { soort: 'eten', winkel: 'supermarkt', icoon: '\u{1F34E}', naam: 'Appel', naamEn: 'Apple', prijs: 2, doet: { buik: 25 } },
  koekje: { soort: 'eten', winkel: 'supermarkt', icoon: '\u{1F36A}', naam: 'Koekje', naamEn: 'Cookie', prijs: 3, doet: { buik: 10, blij: 20 } },
  visje: { soort: 'eten', winkel: 'supermarkt', icoon: '\u{1F41F}', naam: 'Visje', naamEn: 'Little fish', prijs: 4, doet: { buik: 40, blij: 5 } },
  groentebak: { soort: 'eten', winkel: 'supermarkt', icoon: '\u{1F957}', naam: 'Groentebak', naamEn: 'Veggie bowl', prijs: 5, doet: { buik: 50, leven: 5 } },
  pleister: { soort: 'zorg', winkel: 'drogist', icoon: '\u{1FA79}', naam: 'Pleister', naamEn: 'Plaster', prijs: 3, doet: { leven: 25 } },
  opknapper: { soort: 'zorg', winkel: 'drogist', icoon: '\u{1F9EA}', naam: 'Opknapper', naamEn: 'Pick-me-up', prijs: 8, doet: { leven: 60 } },
  vitamine: { soort: 'zorg', winkel: 'drogist', icoon: '\u{1F48A}', naam: 'Vitamine-boost', naamEn: 'Vitamin boost', prijs: 5, doet: { leven: 15, buik: 10, blij: 10, schoon: 10 } },
  verzorgborstel: { soort: 'zorg', winkel: 'drogist', icoon: '\u{1FAAE}', naam: 'Verzorgborstel', naamEn: 'Grooming brush', prijs: 4, doet: { schoon: 40, blij: 15 } },
  // v8: uit de snackautomaat en de begroeide automaat
  snoepje: { soort: 'eten', icoon: '\u{1F36C}', naam: 'Snoepje', naamEn: 'Sweet', prijs: 1, doet: { buik: 5, blij: 15 } },
  donut: { soort: 'eten', icoon: '\u{1F369}', naam: 'Donut', naamEn: 'Doughnut', prijs: 3, doet: { buik: 20, blij: 15 } },
  limonade: { soort: 'eten', icoon: '\u{1F964}', naam: 'Limonade', naamEn: 'Lemonade', prijs: 2, doet: { buik: 10, blij: 10 } },
  bessen: { soort: 'eten', icoon: '\u{1FAD0}', naam: 'Bessen', naamEn: 'Berries', prijs: 1, doet: { buik: 15 } },
  noten: { soort: 'eten', icoon: '\u{1F330}', naam: 'Noten', naamEn: 'Nuts', prijs: 2, doet: { buik: 20, leven: 5 } },
  // v9: alleen uit een kist (zeldzaam), en het geomon-ei
  honingpot: { soort: 'eten', zeldzaam: true, icoon: '\u{1F36F}', naam: 'Honingpot', naamEn: 'Honey pot', prijs: 0, doet: { buik: 60, blij: 30, leven: 10 } },
  wonderdrank: { soort: 'zorg', zeldzaam: true, icoon: '\u2697\uFE0F', naam: 'Wonderdrank', naamEn: 'Wonder potion', prijs: 0, doet: { leven: 100, buik: 20, blij: 20, schoon: 20 } },
  regenboogzeep: { soort: 'zorg', zeldzaam: true, icoon: '\u{1FAE7}', naam: 'Regenboogzeep', naamEn: 'Rainbow soap', prijs: 0, doet: { schoon: 100, blij: 30 } },
  // v15: geneeskrachtige kruiden, alleen te plukken bij een kruidensignaal op de radar (bos, park, platteland)
  kruiden: { soort: 'zorg', geplukt: true, meervoud: true, icoon: '\u{1F33F}', plaatje: './assets/geomon/kruiden.webp?v=1', naam: 'Geneeskrachtige kruiden', naamEn: 'Healing herbs', prijs: 0, doet: { leven: 40 } },
  // v17 (9 dec 2026, Marcel): de geneespil, alleen uit een zorgkoffer (bij gebouwen in de stad, geomonkist.js kofferBuit)
  geneespil: { soort: 'zorg', koffer: true, icoon: '\u{1F48A}', naam: 'Geneespil', naamEn: 'Healing pill', prijs: 0, doet: { leven: 50 } },
  ei: { soort: 'ei', icoon: '\u{1F95A}', naam: 'Geomon-ei', naamEn: 'Geomon egg', prijs: 0, doet: {} },
  // v10: vlees, alleen door een wilde geomon te verslaan
  kippenpoot: { soort: 'eten', vlees: true, icoon: '\u{1F357}', plaatje: './assets/geomon/vlees-kippenpoot.webp?v=1', naam: 'Kippenpoot', naamEn: 'Chicken leg', prijs: 0, doet: { buik: 45, blij: 15, leven: 10 } },
  zalm: { soort: 'eten', vlees: true, icoon: '\u{1F363}', plaatje: './assets/geomon/vlees-zalm.webp?v=1', naam: 'Zalmmoot', naamEn: 'Salmon steak', prijs: 0, doet: { buik: 45, blij: 15, leven: 10 } },
  biefstuk: { soort: 'eten', vlees: true, icoon: '\u{1F969}', plaatje: './assets/geomon/vlees-biefstuk.webp?v=1', naam: 'Biefstuk', naamEn: 'Steak', prijs: 0, doet: { buik: 45, blij: 15, leven: 10 } },
}

// v8 (2 dec 2026, Marcel): zes automaten. Welke waar staat: PLEK_AUTOMAAT en geomonwinkels.js.
//   korting: zoveel munten goedkoper (nooit minder dan 1); pech: de kans dat er niets uitvalt (je munten zijn wel weg).
export const AUTOMATEN = {
  zorg: { items: ['pleister', 'opknapper', 'vitamine', 'verzorgborstel'] },      // bij de drogist
  eten: { items: ['appel', 'koekje', 'visje', 'groentebak'] },                  // bij de supermarkt
  gewoon: { items: ['koekje', 'visje', 'pleister', 'vitamine'] },               // tankstation, restaurant, winkelcentrum
  snack: { items: ['koekje', 'snoepje', 'donut', 'limonade'] },                 // idem
  begroeid: { items: ['appel', 'bessen', 'noten', 'groentebak'] },              // ergens in het bos of de natuur
  roestig: { items: ['snoepje', 'koekje', 'visje', 'pleister'], korting: 1, pech: 0.25 },   // ergens in de stad
}
// Welke automaat bij welke plek. Bij een tankstation, restaurant of winkelcentrum staat de gewone of de snackautomaat:
// welke van de twee hangt af van de plek zelf (sleutel), dus op dezelfde plek staat altijd dezelfde.
export function automaatBij(plek, sleutel = '') {
  if (AUTOMATEN[plek]) return plek
  if (plek === 'supermarkt') return 'eten'
  if (plek === 'drogist') return 'zorg'
  if (['tankstation', 'restaurant', 'winkelcentrum'].includes(plek)) {
    let h = 0
    for (const c of String(sleutel)) h = (h * 31 + c.charCodeAt(0)) >>> 0
    return h % 2 ? 'snack' : 'gewoon'
  }
  return null
}
export const itemsVan = automaat => AUTOMATEN[automaatBij(automaat)]?.items.slice() || []
export const prijsIn = (id, automaat) => Math.max(1, (ITEMS[id]?.prijs || 0) - (AUTOMATEN[automaatBij(automaat)]?.korting || 0))
export const isEten = id => ITEMS[id]?.soort === 'eten'
export const isEi = id => ITEMS[id]?.soort === 'ei'
export const BEGIN_MUNTEN = 10
export const BEGIN_TAS = { appel: 3 }
export const MAX_MUNTEN = 9999
export const MAX_IN_TAS = 99
// Wat levert het op?
export const MUNTEN = { lopen: 1, winnen: lvl => 3 + Math.floor(lvl / 3), vangen: 2 }

const getal = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const perk = v => Math.max(0, Math.min(MAX, Math.round(getal(v, MAX) * 10) / 10))

export function nieuweGeomon(soortId, nu = Date.now(), id = '') {
  const s = soort(soortId)
  if (!s) throw new Error('Onbekende geomon: ' + soortId)
  return { id: id || s.id + '-' + nu.toString(36), soort: s.id, naam: '', buik: 80, blij: 80, schoon: 80, leven: 100, moe: 0, level: 1, xp: 0, sinds: nu, bijgewerkt: nu }
}

export function legeStand() {
  return { versie: 1, geomon: [], actief: '', vrij: false, radar: false, munten: BEGIN_MUNTEN, tas: { ...BEGIN_TAS }, teller: { gevangen: 0, verslagen: 0 } }
}

// Een stand uit de opslag nakijken: wat niet klopt, wordt weggelaten of hersteld (nooit een crash).
export function leesStand(tekst, nu = Date.now()) {
  let d = null
  try { d = typeof tekst === 'string' ? JSON.parse(tekst) : tekst } catch (e) { d = null }
  const st = legeStand()
  if (!d || typeof d !== 'object') return st
  const lijst = Array.isArray(d.geomon) ? d.geomon : []
  for (const g of lijst.slice(0, 200)) {
    if (!g || typeof g !== 'object' || !soort(g.soort) || typeof g.id !== 'string' || !g.id || g.id.length > 60) continue
    if (st.geomon.some(x => x.id === g.id)) continue
    const bij = Math.min(getal(g.bijgewerkt, nu), nu)
    st.geomon.push({ id: g.id, soort: vormOpLevel(g.soort, Math.floor(getal(g.level, 1))), naam: typeof g.naam === 'string' ? g.naam.trim().slice(0, 20) : '',
      buik: perk(g.buik), blij: perk(g.blij), schoon: perk(g.schoon), leven: perk(g.leven), moe: perk(getal(g.moe, 0)),
      level: Math.max(1, Math.min(MAX_LEVEL, Math.floor(getal(g.level, 1)))), xp: Math.max(0, Math.floor(getal(g.xp, 0))),
      sinds: Math.min(getal(g.sinds, bij), bij), bijgewerkt: bij,
      ...(Number.isFinite(g.leegSinds) ? { leegSinds: Math.min(g.leegSinds, bij) } : {}),
      ...(VERBLIJVEN.some(v => v.id === g.verblijf) ? { verblijf: g.verblijf } : {}),
      ...(g.soort === 'ei' ? { teLopen: Math.max(0, Math.min(EI_METERS.nest, getal(g.teLopen, EI_METERS.nest))),
        eiTotaal: getal(g.eiTotaal, 0) === EI_METERS.eerste ? EI_METERS.eerste : EI_METERS.nest } : {}) })
  }
  const overleden = (Array.isArray(d.overleden) ? d.overleden : []).filter(o => o && soort(o.soort) && typeof o.id === 'string' && o.id.length < 60)
    .slice(-MAX_OVERLEDEN).map(o => ({ id: o.id, soort: o.soort, naam: typeof o.naam === 'string' ? o.naam.slice(0, 20) : '',
      level: Math.max(1, Math.min(MAX_LEVEL, Math.floor(getal(o.level, 1)))), overleden: Math.min(getal(o.overleden, nu), nu) }))
  if (overleden.length) st.overleden = overleden
  if (typeof d.laatsteOverleden === 'string' && overleden.some(o => o.id === d.laatsteOverleden)) st.laatsteOverleden = d.laatsteOverleden
  // een leeg hok na een overlijden blijft leeg (je kiest zelf een andere, of vangt een nieuwe)
  st.actief = st.geomon.some(g => g.id === d.actief) ? d.actief : (d.actief === '' && overleden.length ? '' : (st.geomon[0]?.id || ''))
  st.vrij = d.vrij === true && Boolean(st.actief)
  st.radar = d.radar === true
  if (d.samen === true) st.samen = true          // 10 dec 2026: samen lopen met vrienden (staat uit, tenzij je het aanzet)
  if (Array.isArray(d.team)) st.team = teamVan({ ...st, team: d.team.filter(x => typeof x === 'string') })   // 10 dec 2026
  // 12 dec 2026: de Geopedia (welke soorten je zag en ving)
  if (d.pedia && typeof d.pedia === 'object') {
    const lees = l => [...new Set((Array.isArray(l) ? l : []).filter(id => typeof id === 'string' && soort(id)))]
    const pedia = { gezien: lees(d.pedia.gezien), gevangen: lees(d.pedia.gevangen) }
    if (pedia.gezien.length || pedia.gevangen.length) st.pedia = pedia
  }
  if (Array.isArray(d.ruilen)) st.ruilen = d.ruilen.filter(x => typeof x === 'string' && x.length < 40).slice(-30)
  if (typeof d.munten === 'number' && Number.isFinite(d.munten)) st.munten = Math.max(0, Math.min(MAX_MUNTEN, Math.floor(d.munten)))
  if (d.teller && typeof d.teller === 'object') for (const k of TELLERS) st.teller[k] = Math.max(0, Math.min(MAX_TELLER, Math.floor(getal(d.teller[k], 0))))
  if (d.tas && typeof d.tas === 'object' && !Array.isArray(d.tas)) {
    st.tas = {}
    for (const [id, n] of Object.entries(d.tas)) if (ITEMS[id] && Number.isFinite(n) && n >= 1) st.tas[id] = Math.min(MAX_IN_TAS, Math.floor(n))
  }
  return st
}

export const actieve = st => st.geomon.find(g => g.id === st.actief) || null

// ---- Je team van 6 (10 dec 2026, Marcel) ----
// Je hebt er hoogstens 6 bij je (je team): die wonen in je verblijf op Home, gaan mee naar buiten en vechten. Heb je er
// meer, dan slapen de rest in de opslag (het zevende vakje in de widget): hun meters staan stil, ze krijgen geen honger
// en gaan niet dood. st.team = de ids van je team. Is er plek in je team (minder dan 6), dan komt een nieuwe geomon er
// vanzelf bij; zit je team vol, dan gaat hij naar de opslag. Je actieve geomon zit altijd in je team.
export const TEAM_MAX = 6
export function teamVan(st) {
  const ids = new Set(st.geomon.map(g => g.id))
  const t = []
  for (const id of Array.isArray(st.team) ? st.team : []) if (ids.has(id) && !t.includes(id) && t.length < TEAM_MAX) t.push(id)
  for (const g of st.geomon) if (t.length < TEAM_MAX && !t.includes(g.id)) t.push(g.id)
  if (st.actief && ids.has(st.actief) && !t.includes(st.actief)) t[t.length - 1] = st.actief
  return t
}
export const inTeam = (st, id) => teamVan(st).includes(id)
export const opslagVan = st => { const t = teamVan(st); return st.geomon.filter(g => !t.includes(g.id)) }
export const teamGeomon = st => teamVan(st).map(id => st.geomon.find(g => g.id === id)).filter(Boolean)
// Wisselen: uit gaat naar de opslag, in komt in je team (op dezelfde plek). Was uit je actieve geomon, dan wordt in actief.
export function wisselTeam(st, uitId, inId, nu = Date.now()) {
  const b = bijwerken(st, nu), t = teamVan(b)
  const plek = t.indexOf(uitId)
  if (plek < 0 || t.includes(inId) || !b.geomon.some(g => g.id === inId)) return b
  t[plek] = inId
  return { ...b, team: t, actief: b.actief === uitId ? inId : b.actief, vrij: b.actief === uitId ? false : b.vrij }
}

// Laat de tijd verstrijken tot nu. Geeft een nieuwe geomon terug (de oude blijft zoals hij was).
export function verval(g, nu = Date.now(), inVerblijf = false) {
  const uren = Math.min(MAX_UREN, Math.max(0, (nu - getal(g.bijgewerkt, nu)) / 3600000))
  const f = inVerblijf ? RUST_FACTOR : 1
  const n = { ...g, bijgewerkt: Math.max(nu, getal(g.bijgewerkt, nu)) }
  if (isEiGeomon(g)) {                                  // 15 dec 2026: een ei hoeft niet verzorgd te worden
    delete n.leegSinds
    return { ...n, buik: MAX, blij: MAX, schoon: MAX, moe: 0, leven: perk(getal(g.leven, MAX) + HERSTEL_PER_UUR.verblijf * uren) }
  }
  for (const [k, per] of Object.entries(ZAKT_PER_UUR)) n[k] = perk(g[k] - per * f * uren)
  n.leven = perk(getal(g.leven, MAX) + (inVerblijf ? HERSTEL_PER_UUR.verblijf : HERSTEL_PER_UUR.vrij) * uren)
  n.moe = perk(getal(g.moe, 0) + (inVerblijf ? MOE_PER_UUR.verblijf : MOE_PER_UUR.vrij) * uren)   // v22
  // wanneer werd de buik leeg? (precies uitgerekend, ook als de app dicht was)
  const snelheid = ZAKT_PER_UUR.buik * f
  if (n.buik > 0) delete n.leegSinds
  else if (!Number.isFinite(g.leegSinds)) {
    const voor = getal(g.buik, MAX), van = getal(g.bijgewerkt, nu)
    n.leegSinds = voor > 0 && snelheid > 0 ? Math.min(nu, van + voor / snelheid * 3600000) : Math.min(nu, van)
  }
  return n
}

// Na verzorgen of eten: buik weer gevuld = niet meer leeg; buik net op 0 = vanaf nu leeg
function zetLeeg(g, nu) {
  if (g.buik > 0) delete g.leegSinds
  else if (!Number.isFinite(g.leegSinds)) g.leegSinds = nu
  return g
}
export const urenTotOverlijden = (g, nu = Date.now()) =>
  g && Number.isFinite(g.leegSinds) ? Math.max(0, STERF_NA_UREN - (nu - g.leegSinds) / 3600000) : null

// Werk de hele stand bij tot nu (alleen de actieve geomon kan vrij zijn; de rest woont in het verblijf).
export function bijwerken(st, nu = Date.now()) {
  const team = teamVan(st)
  // 10 dec 2026: wie in de opslag slaapt, verandert niet (alleen de tijd loopt mee); je team leeft gewoon
  const b = { ...st, team, geomon: st.geomon.map(g => (team.includes(g.id) ? verval(g, nu, !(st.vrij && g.id === st.actief))
    : { ...g, bijgewerkt: Math.max(nu, getal(g.bijgewerkt, nu)) })) }
  const a = b.geomon.find(g => g.id === b.actief)
  if (a && Number.isFinite(a.leegSinds) && nu >= a.leegSinds + STERF_NA_UREN * 3600000) {
    const dood = { id: a.id, soort: a.soort, naam: a.naam || '', level: a.level || 1, overleden: a.leegSinds + STERF_NA_UREN * 3600000 }
    return { ...b, geomon: b.geomon.filter(g => g.id !== a.id), actief: '', vrij: false,
      overleden: [...(b.overleden || []), dood].slice(-MAX_OVERLEDEN), laatsteOverleden: a.id }
  }
  return b
}

// De geest van een van je overleden geomon (bij een kerkhof)
export const geestVan = (st, rnd = Math.random) => {
  const l = st.overleden || []
  return l.length ? l[Math.min(l.length - 1, Math.floor(rnd() * l.length))] : null
}
export const zagOverlijden = st => { const n = { ...st }; delete n.laatsteOverleden; return n }

// Verzorgen: alleen als je geomon vrij is (in het verblijf kun je hem niet aanraken).
export function verzorg(st, actie, nu = Date.now()) {
  const a = ACTIES[actie]
  if (!a) throw new Error('Onbekende verzorging: ' + actie)
  const b = bijwerken(st, nu)
  if (!b.vrij) return b
  return { ...b, geomon: b.geomon.map(g => {
    if (g.id !== b.actief) return g
    const n = { ...g }
    for (const [k, v] of Object.entries(a)) n[k] = perk(getal(g[k], k === 'moe' ? 0 : 100) + v)
    return zetLeeg(n, nu)
  }) }
}

export function kiesEerste(st, soortId, nu = Date.now()) {
  const g = nieuweGeomon(soortId, nu)
  return { ...st, geomon: [...st.geomon, g], actief: g.id, vrij: false }
}

// Wie het actief is (in de widget); de oude gaat eerst terug naar het verblijf-ritme.
export function kiesActief(st, id, nu = Date.now()) {
  if (!st.geomon.some(g => g.id === id) || !inTeam(st, id)) return st      // alleen iemand uit je team (10 dec 2026)
  return { ...bijwerken(st, nu), actief: id }
}

// ---- Buiten (de radar, geomonradar.js) ----
// Welke geomon kom je tegen in dit gebied? Geen geomon voor dit gebied (of 'onbekend'): dan kan het elke soort zijn.
// v16: Yogi (zeldzaam) kan overal opduiken: gewoonlijk 4%, bij een gebedshuis of spirituele plek 40% (spiritueel).
// Eén getal van de dobbelsteen: een eigen stukje ervan is voor Yogi, de rest kiest zoals vroeger.
export const YOGI_KANS = 0.04, YOGI_KANS_SPIRITUEEL = 0.4
export function kiesOntmoeting(gebied, rnd = Math.random, { spiritueel = false } = {}) {
  const r = rnd()
  const zeldzaam = SOORTEN.filter(s => s.zeldzaam)
  const [van, tot] = spiritueel ? [0.4, 0.4 + YOGI_KANS_SPIRITUEEL] : [0.62, 0.62 + YOGI_KANS]
  if (zeldzaam.length && r >= van && r < tot) return zeldzaam[Math.min(zeldzaam.length - 1, Math.floor((r - van) / (tot - van) * zeldzaam.length))]
  const hier = GEWONE.filter(s => s.gebied === gebied)
  const lijst = hier.length ? hier : GEWONE
  return lijst[Math.min(lijst.length - 1, Math.floor(r * lijst.length))]
}
// Vangen zonder te vechten: 3 pogingen, elke keer 25% kans
export const VANG_KANS = 0.25   // fase 3: zonder gevecht moeilijker; in een gevecht hangt het af van hoe verzwakt hij is
export const VANG_POGINGEN = 3
export const lukt = (rnd = Math.random, kans = VANG_KANS) => rnd() < kans
export function vang(st, soortId, nu = Date.now(), rnd = Math.random, { level = 1, leven = 100 } = {}) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level) || 1))
  const g = { ...nieuweGeomon(vormOpLevel(soortId, lv), nu, soortId + '-' + nu.toString(36) + Math.floor(rnd() * 1296).toString(36)),
    level: lv, leven: perk(leven) }
  if (st.geomon.length >= 200) return st
  const b0 = zagOverlijden(bijwerken(st, nu))
  if (isEiGeomon(g)) g.teLopen = g.eiTotaal = b0.geomon.length ? EI_METERS.nest : EI_METERS.eerste   // 15 dec 2026: je eerste ei komt sneller uit
  const b = isEiGeomon(g) ? b0 : zag(b0, g.soort, true)
  return { ...b, geomon: [...b.geomon, g], actief: b.actief || g.id }
}

// 15 dec 2026 (Marcel): lopen met een ei. Elk ei in je team telt de meters af; op 0 komt hij uit: een verrassing uit
// GEWONE (geen zeldzame, geen evolutie). Hij houdt zijn naam en level. -> { st, uitgekomen: [{ id, van: 'ei', naar }] }
export function loopMetEieren(st, meters, rnd = Math.random, { alleen = null } = {}) {
  if (!(meters > 0)) return { st, uitgekomen: [] }
  const team = teamVan(st), uitgekomen = []
  let b = st
  const geomon = st.geomon.map(g => {
    if (!isEiGeomon(g) || !team.includes(g.id) || (alleen && g.id !== alleen)) return g
    const over = Math.max(0, getal(g.teLopen, EI_METERS.nest) - meters)
    if (over > 0) return { ...g, teLopen: over }
    const s = GEWONE[Math.min(GEWONE.length - 1, Math.floor(rnd() * GEWONE.length))]
    const n = { ...g, soort: s.id, buik: 80, blij: 90, schoon: 80, moe: 0 }
    delete n.teLopen; delete n.eiTotaal
    uitgekomen.push({ id: g.id, van: 'ei', naar: s.id })
    b = zag(b, s.id, true)
    return n
  })
  return { st: { ...b, geomon }, uitgekomen }
}
// een gevecht gewonnen met het ei: EI_WINST m dichter bij uitkomen
export const eiWint = (st, id, rnd = Math.random) => loopMetEieren(st, EI_WINST, rnd, { alleen: id })

// ---- De Geopedia (12 dec 2026, Marcel: "Dr. Geo met een Geopedia") ----
// Welke soorten heb je gezien (een wilde tegengekomen) en welke heb je (ooit) gehad? Wat je nu hebt of had (ook een
// overleden geomon) telt altijd als gevangen, zodat ook wie al speelde voor de Geopedia er een volle lijst heeft.
//   zag(st, soortId, gevangen = false) -> nieuwe stand      pediaVan(st) -> { gezien: Set, gevangen: Set }
export function zag(st, soortId, gevangen = false) {
  if (!soort(soortId)) return st
  const p = st.pedia || { gezien: [], gevangen: [] }
  const metG = p.gezien.includes(soortId) ? p.gezien : [...p.gezien, soortId]
  const metV = !gevangen || p.gevangen.includes(soortId) ? p.gevangen : [...p.gevangen, soortId]
  if (metG === p.gezien && metV === p.gevangen && st.pedia) return st
  return { ...st, pedia: { gezien: metG, gevangen: metV } }
}
export function pediaVan(st) {
  const gevangen = new Set([...(st.pedia?.gevangen || []), ...st.geomon.map(g => g.soort), ...(st.overleden || []).map(o => o.soort)].filter(id => soort(id) && id !== 'ei'))   // 15 dec 2026: het ei is geen soort in de Geopedia
  const gezien = new Set([...(st.pedia?.gezien || []).filter(id => soort(id) && id !== 'ei'), ...gevangen])
  return { gezien, gevangen }
}

// Ervaring erbij; geeft { g, omhoog } (hoeveel levels erbij). Op het hoogste level blijft de ervaring staan.
// v18: haalt hij het level van zijn evolutie, dan wordt hij de volgende vorm: evolutie = { van, naar } (anders null).
export function verdienXp(g, xp) {
  const n = { ...g, xp: getal(g.xp, 0) + Math.max(0, Math.floor(xp)) }
  let omhoog = 0
  while (n.level < MAX_LEVEL && n.xp >= xpNodig(n.level)) { n.xp -= xpNodig(n.level); n.level++; omhoog++ }
  if (n.level >= MAX_LEVEL) n.xp = Math.min(n.xp, xpNodig(MAX_LEVEL))
  const naar = vormOpLevel(n.soort, n.level)
  const evolutie = naar !== n.soort ? { van: n.soort, naar } : null
  if (evolutie) n.soort = naar
  return { g: n, omhoog, evolutie }
}

// Na een gevecht: het leven dat over is (procent), de ervaring, en bij verliezen wat minder blij.
export function naGevecht(st, id, { leven, xp = 0, verloren = false }, nu = Date.now()) {
  const b = bijwerken(st, nu)
  let omhoog = 0, evolutie = null
  const geomon = b.geomon.map(g => {
    if (g.id !== id) return g
    const r = verdienXp({ ...g, leven: perk(leven), blij: perk(g.blij - (verloren ? BLIJ_NA_VERLIES : 0)), moe: perk(getal(g.moe, 0) + MOE_NA_GEVECHT) }, xp)
    omhoog = r.omhoog; evolutie = r.evolutie
    return r.g
  })
  return { st: { ...b, geomon }, omhoog, evolutie }
}

// v20 (11 dec 2026): oefenen met je eigen geomon (in een park of de stad, via de radar). Geen ervaring, geen munten en hun
// leven blijft zoals het was; wel blijer (samen spelen), hongeriger en viezer. Met te veel honger wil een geomon niet.
export const OEFEN = { blij: 15, buik: -5, schoon: -5, moe: 6 }   // v23 (was 20/-15/-15/15)
export const OEFEN_GEBIEDEN = ['park', 'stad']
export const OEFEN_MIN_BUIK = 15
// Wie mag er oefenen? Iemand uit je team met genoeg in zijn buik.
export const kanOefenen = (st, g) => Boolean(g && inTeam(st, g.id) && (g.buik ?? 100) >= OEFEN_MIN_BUIK)
export const magOefenen = (st, gebied) => OEFEN_GEBIEDEN.includes(gebied) && st.geomon.filter(g => kanOefenen(st, g)).length >= 2
export function naOefenen(st, ids, nu = Date.now()) {
  const b = bijwerken(st, nu)
  return { ...b, geomon: b.geomon.map(g => {
    if (!ids.includes(g.id)) return g
    const n = { ...g }
    for (const [k, v] of Object.entries(OEFEN)) n[k] = perk(getal(g[k], k === 'moe' ? 0 : 100) + v)
    return zetLeeg(n, nu)
  }) }
}

// De teller: 'gevangen' of 'verslagen' één omhoog
export const TELLERS = ['gevangen', 'verslagen']
export const MAX_TELLER = 999999
export function tel(st, wat) {
  if (!TELLERS.includes(wat)) return st
  const t = { gevangen: 0, verslagen: 0, ...(st.teller || {}) }
  return { ...st, teller: { ...t, [wat]: Math.min(MAX_TELLER, (t[wat] || 0) + 1) } }
}

export const verdien = (st, n) => ({ ...st, munten: Math.max(0, Math.min(MAX_MUNTEN, (st.munten || 0) + Math.max(0, Math.floor(n) || 0))) })

// Kopen in een automaat: { st, gelukt, reden } (reden: 'te-duur', 'vol', 'onbekend', 'vast')
// v8: met automaat telt de prijs van die automaat, en alleen wat erin zit. 'vast' = pech in de roestige automaat:
// er valt niets uit, maar je munten zijn weg.
export function koop(st, id, { automaat = null, rnd = Math.random } = {}) {
  const it = ITEMS[id]
  if (!it || (automaat && !itemsVan(automaat).includes(id))) return { st, gelukt: false, reden: 'onbekend' }
  const prijs = automaat ? prijsIn(id, automaat) : it.prijs
  if ((st.munten || 0) < prijs) return { st, gelukt: false, reden: 'te-duur' }
  if ((st.tas?.[id] || 0) >= MAX_IN_TAS) return { st, gelukt: false, reden: 'vol' }
  const pech = AUTOMATEN[automaatBij(automaat)]?.pech || 0
  if (pech && rnd() < pech) return { st: { ...st, munten: st.munten - prijs }, gelukt: false, reden: 'vast' }
  return { st: { ...st, munten: st.munten - prijs, tas: { ...st.tas, [id]: (st.tas?.[id] || 0) + 1 } }, gelukt: true }
}

// Iets in je tas stoppen (vol = blijft liggen). Geeft { st, erbij }.
export function stopInTas(st, id, n = 1) {
  if (!ITEMS[id]) return { st, erbij: 0 }
  const nu = st.tas?.[id] || 0, erbij = Math.max(0, Math.min(n, MAX_IN_TAS - nu))
  return { st: erbij ? { ...st, tas: { ...(st.tas || {}), [id]: nu + erbij } } : st, erbij }
}

// Een ei uit je tas uitbroeden: er komt een willekeurige geomon (level 1) uit. Geeft { st, gelukt, soort }.
export function broedUit(st, nu = Date.now(), rnd = Math.random) {
  if (!(st.tas?.ei > 0) || st.geomon.length >= 200) return { st, gelukt: false }
  // 15 dec 2026 (Marcel): het ei komt niet meteen uit: het gaat met je mee en komt uit als je ermee loopt (loopMetEieren)
  const tas = { ...st.tas, ei: st.tas.ei - 1 }
  if (!tas.ei) delete tas.ei
  return { st: vang({ ...st, tas }, 'ei', nu, rnd), gelukt: true, soort: 'ei' }
}

// Iets uit je tas geven aan je actieve geomon (alleen als hij vrij is, zoals verzorgen)
export function gebruik(st, id, nu = Date.now()) {
  const it = ITEMS[id]
  const b = bijwerken(st, nu)
  if (!it || isEi(id) || !b.vrij || !(b.tas?.[id] > 0)) return { st: b, gelukt: false }
  const tas = { ...b.tas, [id]: b.tas[id] - 1 }
  if (!tas[id]) delete tas[id]
  return { st: { ...b, tas, geomon: b.geomon.map(g => {
    if (g.id !== b.actief) return g
    const n = { ...g }
    for (const [k, v] of Object.entries(it.doet)) n[k] = perk(getal(g[k], MAX) + v)
    return zetLeeg(n, nu)
  }) }, gelukt: true }
}

// ---- Geomon Arena: ruilen en belonen ----
// Wat je van een geomon naar een vriend stuurt (zonder tijden; id alleen zodat je eigen app weet welke weg moet)
export const deelbaar = g => ({ id: g.id, soort: g.soort, naam: g.naam || '', level: g.level || 1, xp: g.xp || 0,
  leven: g.leven ?? MAX, buik: g.buik ?? MAX, blij: g.blij ?? MAX, schoon: g.schoon ?? MAX })

// Ruilen: jouw geomon (mijnId) gaat weg, de geomon van je vriend (ontvangen) komt erbij met een nieuw id.
// ruilId zorgt dat dezelfde ruil nooit twee keer gebeurt (als een bericht dubbel aankomt).
export function ruil(st, mijnId, ontvangen, ruilId, nu = Date.now(), rnd = Math.random) {
  const gedaan = Array.isArray(st.ruilen) ? st.ruilen : []
  if (!ruilId || gedaan.includes(ruilId)) return { st, gelukt: false, reden: 'al' }
  if (!st.geomon.some(g => g.id === mijnId)) return { st, gelukt: false, reden: 'weg' }
  const n = leesStand({ geomon: [{ ...ontvangen, id: 'r' + nu.toString(36) + Math.floor(rnd() * 1296).toString(36), sinds: nu, bijgewerkt: nu }] }, nu).geomon[0]
  if (!n) return { st, gelukt: false, reden: 'onbekend' }
  const b = bijwerken(st, nu)
  const geomon = b.geomon.filter(g => g.id !== mijnId).concat(n)
  const actief = b.actief === mijnId ? n.id : b.actief
  return { st: { ...b, geomon, actief, vrij: b.actief === mijnId ? false : b.vrij, ruilen: [...gedaan, ruilId].slice(-30) }, gelukt: true, nieuw: n }
}

// Na een oefengevecht in de Arena: ervaring en munten, het leven blijft zoals het was
export function beloon(st, id, { xp = 0, munten = 0 } = {}, nu = Date.now()) {
  const g = st.geomon.find(x => x.id === id)
  if (!g) return { st, omhoog: 0, evolutie: null }
  const r = naGevecht(st, id, { leven: bijwerken(st, nu).geomon.find(x => x.id === id).leven, xp }, nu)
  return { st: verdien(r.st, munten), omhoog: r.omhoog, evolutie: r.evolutie }
}

// 16 dec 2026 (Marcel): soorten verblijf. Elke geomon kan in elk verblijf wonen (g.verblijf; niets = het eerste).
// Elk verblijf is een leeg plaatje (achter) en het stukje dat vóór je geomon hoort (voor, de rest doorzichtig):
// 🏠 Verblijf = achter, geomon, voor (hij zit erin); 🌿 Vrij = het verblijf kleiner erachter, je geomon ervoor.
// zit: waar hij in het verblijf zit, in % van het vierkante plaatje (onder = van de onderkant tot zijn voeten,
// hoogte = hoe groot hij is). voet: waar het verblijf de vloer raakt en hoe breed (voor de schaduw). Een nieuw verblijf: twee plaatjes verblijf-<id>.webp en verblijf-<id>-voor.webp.
export const VERBLIJVEN = [
  { id: 'mand', naam: 'Mand', naamEn: 'Basket', zit: { onder: 16, hoogte: 46 }, voet: { onder: 6, breed: 78 } },
  { id: 'doos', naam: 'Doos', naamEn: 'Box', zit: { onder: 20, hoogte: 45 }, voet: { onder: 14.5, breed: 72 } },
  // 18 dec 2026 (Marcel): zeven nieuwe verblijven (zijn Gemini-plaatjes, uitgeknipt met tests/gen/geomon_verblijven.py)
  { id: 'tent', naam: 'Reistent', naamEn: 'Travel tent', zit: { onder: 23, hoogte: 40 }, voet: { onder: 15, breed: 70 } },
  { id: 'kooi', naam: 'Vogelkooi', naamEn: 'Birdcage', zit: { onder: 20, hoogte: 45 }, voet: { onder: 5, breed: 64 } },
  { id: 'krat', naam: 'Krat', naamEn: 'Crate', zit: { onder: 28, hoogte: 40 }, voet: { onder: 19, breed: 86 } },
  { id: 'aquarium', naam: 'Aquarium', naamEn: 'Aquarium', zit: { onder: 29, hoogte: 44 }, voet: { onder: 25, breed: 82 } },
  { id: 'hondenhok', naam: 'Hondenhok', naamEn: 'Doghouse', zit: { onder: 26, hoogte: 36 }, voet: { onder: 18, breed: 62 } },
  { id: 'nest', naam: 'Nest', naamEn: 'Nest', zit: { onder: 43, hoogte: 42 }, voet: { onder: 22, breed: 82 } },
  { id: 'nestboven', naam: 'Nest (van boven)', naamEn: 'Nest (from above)', zit: { onder: 22, hoogte: 45 }, voet: { onder: 7, breed: 72 } },
]
export const verblijfVan = g => VERBLIJVEN.find(v => v.id === g?.verblijf) || VERBLIJVEN[0]
export const verblijfPlaatje = (v, laag = 'achter') => './assets/geomon/verblijf-' + (v?.id || VERBLIJVEN[0].id) + (laag === 'voor' ? '-voor' : '') + '.webp?v=1'
export function zetVerblijf(st, id, verblijfId) {
  if (!VERBLIJVEN.some(v => v.id === verblijfId) || !st.geomon.some(g => g.id === id)) return st
  return { ...st, geomon: st.geomon.map(g => (g.id === id ? { ...g, verblijf: verblijfId } : g)) }
}

export const zetVrij = (st, vrij, nu = Date.now()) => ({ ...bijwerken(st, nu), vrij: Boolean(vrij) && Boolean(st.actief) })
export const zetRadar = (st, aan) => ({ ...st, radar: Boolean(aan) })
export const zetSamen = (st, aan) => { const n = { ...st }; if (aan) n.samen = true; else delete n.samen; return n }

// Hoe voelt hij zich? Het laagste probleem eerst.
export function stemming(g) {
  if (!g) return 'leeg'
  if (isEiGeomon(g)) return 'gewoon'                   // 15 dec 2026: een ei voelt niets
  if (g.buik < 25) return 'honger'
  if (g.schoon < 25) return 'vies'
  if ((g.moe ?? 0) >= MOE_GRENS) return 'moe'          // v22: doodmoe
  if (g.blij < 25) return 'verdrietig'
  if (g.buik >= 70 && g.blij >= 70 && g.schoon >= 70 && (g.moe ?? 0) < 50) return 'blij'
  return 'gewoon'
}

// De opslag (per account). storage = localStorage of iets dat er zo uitziet.
export const sleutel = uid => 'fibro_geomon_' + (uid || 'lokaal')
export function laad(storage, uid, nu = Date.now()) {
  let t = null
  try { t = storage?.getItem(sleutel(uid)) } catch (e) {}
  return bijwerken(leesStand(t, nu), nu)
}
export function bewaar(storage, uid, st) {
  try { storage?.setItem(sleutel(uid), JSON.stringify(st)); return true } catch (e) { return false }
}
