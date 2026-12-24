// widgets.js (v1, 27 nov 2026, Marcel: "een widget aanmelden in één regel") - de lijst met widgets die zichzelf tekenen.
//
// In gewone woorden: een nieuwe widget is één bestand (bijvoorbeeld casinowidget.js, met een functie die de widget in een
// vakje tekent) en één regel hier. Daarmee staat hij vanzelf:
//   - in de Store bij Widgets (store.js, STORE_WIDGETS), met de uitleg in het Nederlands en het Engels;
//   - op Home (index.html: in de lijst met widgets en getekend met tekenLijstWidget);
//   - NIET op het profiel van een vriend als hij persoonlijk is (vriend-profiel.html slaat hem over).
// Begin met sjabloon-widget.js (een werkende voorbeeldwidget).
//
// Een regel: { id, icoon, titel, titelEn, w, h, bestand, teken, persoonlijk, alleenVolwassen, uitleg: [nl, en] }
//   id          de naam van de widget (kleine letters), ook de naam in de Store
//   w, h        hoe breed (1 tot 4) en hoe hoog (1 tot 4) in vakjes
//   bestand     het script, met ?v= (zoals elk script)
//   teken       de functie in dat script: teken(vakje, { supabase, uid, T, openSpel }) - mag async zijn
//   persoonlijk true = alleen op je eigen Home (bijvoorbeeld jouw scores of jouw tokens); vrienden zien hem niet
//   ookBijGames true = staat in de Store ook bij Games (1 dec 2026: Geomon is een spel dat als widget op Home woont)
//   alleenVolwassen  true = alleen voor 18+ (28 nov 2026, het casino): onder de 18 staat hij niet in de Store, niet op Home
//                    en niet in Profiel > Widgets (leeftijd.js)
// Widgets met inhoud die naar vrienden gaat (foto's, radio, RSS, ...) staan nog op de oude manier in index.html,
// vriend-profiel.html en sync.js; die verhuizen later.

import { benIkVolwassen } from './leeftijd.js?v=1'

export const WIDGET_LIJST = [
  { id: 'teach3d', icoon: '🎓', titel: '3Dteach', titelEn: '3Dteach', w: 4, h: 2, bestand: './teach3d.js?v=2', teken: 'tekenTeach3dWidget', persoonlijk: true,
    uitleg: ['Oefen met vier antwoorden per vraag. Begin met 90 Tagalog-woorden of plak je eigen lijst; op een computer kun je ook een tekstbestand openen. Je lijst blijft op dit apparaat.',
      'Practise with four answers per question. Start with 90 Tagalog words or paste your own list; on a computer you can also open a text file. Your list stays on this device.'] },
  { id: 'teach3dplus', icoon: '🎓', titel: '3Dteach plus', titelEn: '3Dteach plus', w: 4, h: 2, bestand: './teach3d.js?v=2', teken: 'tekenTeach3dWidget', persoonlijk: true, plus: true,
    uitleg: ['De volledige 3Dteach met willekeurige vragen, foutentraining, herhaling, antwoordinstellingen en statistieken per vraag.',
      'Full 3Dteach with random questions, error practice, repetition, answer settings and per-question statistics.'] },
  { id: 'sharednotes', icoon: '📝', titel: 'SharedNotes', titelEn: 'SharedNotes', w: 4, h: 4, bestand: './sharednotes.js?v=6', teken: 'tekenSharedNotesWidget', persoonlijk: true,
    uitleg: ['Een genummerd lijstje voor jezelf of samen met vrienden. Zet regels omhoog of omlaag, vink af, streep door en kies Supermarkt, Scrumboard of Bouwmarkt. Alleen de gekozen deelnemers mogen je lijst lezen en bewerken.',
      'A numbered list for yourself or together with friends. Move items up or down, check them off, cross them out and choose Groceries, Scrum board or Hardware store. Only the participants you choose may read and edit your list.'] },
  { id: 'scorebord', icoon: '\u{1F3C6}', titel: 'Scorebord', titelEn: 'Scoreboard', w: 4, h: 3, bestand: './scorebordwidget.js?v=89', teken: 'tekenScorebordWidget', persoonlijk: true,
    uitleg: ['Al je spellen op een rij: jouw beste score naast die van je beste vriend. Wie staat er voor? Tik op een spel om meteen te spelen. Alleen je echte vrienden doen mee, en alleen jij ziet deze widget.',
      'All your games in a row: your best score next to your best friend\'s. Who is ahead? Tap a game to play right away. Only your real friends take part, and only you see this widget.'] },
  { id: 'casino', icoon: '\u{1F3B0}', titel: 'Casino', titelEn: 'Casino', w: 4, h: 3, bestand: './casinowidget.js?v=10', teken: 'tekenCasinoWidget', persoonlijk: true, alleenVolwassen: true,
    uitleg: ['Je casino-tokens op Home (18+): elke week krijg je er 500 bij en je kunt tot -100 staan. Zet ze in bij Black Jack, Poker, Video Poker, Hoger of lager en de Fruitautomaat, en kijk wie van je vrienden de rijkste is. Tokens zijn speelgeld: je kunt ze niet kopen of inwisselen.',
      'Your casino tokens on Home (18+): you get 500 more every week and you can go down to -100. Bet them at Black Jack, Poker, Video Poker, Higher or lower and the Fruit machine, and see which of your friends is the richest. Tokens are play money: you cannot buy or cash them in.'] },
  { id: 'geomon', icoon: '\u{1F95A}', titel: 'Geomon', titelEn: 'Geomon', w: 4, h: 4, bestand: './geomonwidget.js?v=73', teken: 'tekenGeomonWidget', persoonlijk: true, ookBijGames: true,
    uitleg: ['Je eigen geomon woont op Home. Kies een ei en kijk wat eruit komt. In zijn verblijf rust hij; laat je hem vrij, dan voer je hem, borstel je hem en speel je met hem, net als een tamagotchi. Met de radar uit gebruikt de app je locatie niet. Geomon is gemaakt met behulp van OpenStreetMap (kaart © OpenStreetMap-bijdragers, ODbL).',
      'Your own geomon lives on Home. Pick an egg and see what hatches. In its home it rests; let it out and you feed it, brush it and play with it, just like a tamagotchi. With the radar off, the app does not use your location. Geomon is made with the help of OpenStreetMap (map © OpenStreetMap contributors, ODbL).'] },
  // 2 dec 2026 (Marcel): de Fruitautomaat als widget, meteen speelbaar op Home (fruitautomaatwidget.js, skin 'mini')
  { id: 'luckyspin', icoon: '\u{1F352}', titel: 'Lucky Spin', titelEn: 'Lucky Spin', w: 4, h: 4, bestand: './fruitautomaatwidget.js?v=8', teken: 'tekenFruitautomaatWidget', persoonlijk: true, ookBijGames: true,
    uitleg: ['Een kleine fruitautomaat op Home: tik op Draai of trek aan de hendel, en de rollen draaien meteen. Drie dezelfde wint, drie zevens 200×. Ben je 18+, dan speel je met je casino-tokens.',
      'A small fruit machine on Home: tap Spin or pull the lever, and the reels spin right away. Three of a kind wins, three sevens 200×. If you are 18+, you play with your casino tokens.'] },
  // 3 dec 2026 (Marcel): het weer van het KNMI (weerwidget.js, edge function weer-ophalen). Persoonlijk: je station zegt waar je woont.
  { id: 'knmiweer', icoon: '\u26C5', titel: 'Weer', titelEn: 'Weather', w: 4, h: 2, bestand: './weerwidget.js?v=3', teken: 'tekenWeerWidget', persoonlijk: true,
    uitleg: ['Het weer van nu op Home, gemeten door het KNMI bij het weerstation dat het dichtst bij je is: temperatuur, wind, regen en een tip zoals "Paraplu mee!". Elke 10 minuten nieuw. Je locatie blijft op je telefoon: we onthouden alleen het station.',
      'The weather right now on Home, measured by the KNMI (Dutch weather service) at the weather station closest to you: temperature, wind, rain and a tip like "Take an umbrella!". New every 10 minutes. Your location stays on your phone: we only remember the station.'] },
  // 24 dec 2026 (Marcel): "Stekky op de kast": een oude tablet als fotolijst waar je vrienden iets op zetten (opdekastwidget.js)
  { id: 'opdekast', icoon: '\u{1F5BC}\uFE0F', titel: 'Op de kast', titelEn: 'On the shelf', w: 4, h: 4, bestand: './opdekastwidget.js?v=1', teken: 'tekenOpDeKastWidget', persoonlijk: true,
    uitleg: ['Maak van een oude tablet of telefoon een levende fotolijst, bijvoorbeeld bij opa en oma. Vrienden die jij kiest, zetten er vanuit jullie chat een foto of berichtje op. Tik op het hart en zij zien dat je het mooi vindt. Foto\'s gaan rechtstreeks van toestel naar toestel, dus de tablet moet aanstaan met Stekky open op Home.',
      'Turn an old tablet or phone into a living photo frame, for example at your grandparents\' home. Friends you choose put a photo or short message on it from your chat. Tap the heart and they see that you like it. Photos go directly from device to device, so the tablet must be on with Stekky open on Home.'] },
  // 8 dec 2026 (Marcel): drie oude widgets van Home weer beschikbaar (tijdwidgets.js). Persoonlijk: jouw klok, datum en batterij.
  { id: 'klok', icoon: '\u{1F30D}', titel: 'Wereldklok', titelEn: 'World clock', w: 4, h: 2, bestand: './tijdwidgets.js?v=79', teken: 'tekenWereldklok', persoonlijk: true,
    uitleg: ['Hoe laat is het in Tokio, New York of Kaapstad? Kies je eigen steden en zie in één keer hoe laat het daar is, en of het er al morgen is.',
      'What time is it in Tokyo, New York or Cape Town? Choose your own cities and see at a glance what time it is there, and whether it is already tomorrow.'] },
  { id: 'datum', icoon: '\u{1F4C5}', titel: 'Datum', titelEn: 'Date', w: 2, h: 1, bestand: './tijdwidgets.js?v=79', teken: 'tekenDatum', persoonlijk: true,
    uitleg: ['De dag en datum van vandaag, groot en duidelijk op je Home. Na middernacht springt hij vanzelf naar de nieuwe dag.',
      "Today's day and date, big and clear on your Home. After midnight it moves to the new day by itself."] },
  { id: 'batterij', icoon: '\u{1F50B}', titel: 'Batterij', titelEn: 'Battery', w: 2, h: 1, bestand: './tijdwidgets.js?v=79', teken: 'tekenBatterij', persoonlijk: true,
    uitleg: ['Hoe vol is je batterij? Groen, geel of rood in één oogopslag. Let op: een iPhone vertelt de batterij niet aan websites, daar zie je N/A.',
      'How full is your battery? Green, yellow or red at a glance. Note: an iPhone does not tell websites its battery level, so there you will see N/A.'] },
]

const ID =/^[a-z][a-z0-9_-]{1,30}$/
// 28 nov 2026: mag je deze widget zien? (alleenVolwassen: niet als je onder de 18 bent; onbekend = wel, de server beslist)
export const magZien = (w, volwassen = benIkVolwassen()) => Boolean(w) && (!w.alleenVolwassen || volwassen !== false)
const zichtbaar = () => { const v = benIkVolwassen(); return WIDGET_LIJST.filter(w => magZien(w, v)) }
export const lijstWidget = id => WIDGET_LIJST.find(w => w.id === id) || null
export const isPersoonlijk = id => Boolean(lijstWidget(id)?.persoonlijk)

// Voor de lijst met widgets op Home (index.html, PROFIEL_DEFS)
export const homeDefs = () => zichtbaar().map(w => ({ id: w.id, icon: w.icoon, titel: w.titel, w: w.w, h: w.h }))
// Voor de Store (store.js, STORE_WIDGETS)
export const storeDefs = () => zichtbaar().map(w => ({ id: w.id, soort: 'widget', titel: w.titel, widget: w.id, homeIcoon: w.icoon, w: w.w, h: w.h,
  uitleg: w.uitleg[0], uitlegEn: w.uitleg[1], ...(w.ookBijGames ? { ookBij: 'game' } : {}) }))

// Een widget uit de lijst tekenen in vakje c. Lukt het laden niet, dan blijft het vakje leeg (met een melding in de console).
export async function tekenLijstWidget(id, c, ctx = {}) {
  const w = lijstWidget(id)
  if (!w || !c || !magZien(w)) return false
  let m
  try { m = await import(w.bestand) } catch (e) { console.warn('[widget ' + id + ']', e); return false }
  if (typeof m[w.teken] !== 'function') { console.warn('[widget ' + id + '] geen functie ' + w.teken); return false }
  try { await m[w.teken](c, { ...ctx, teach3dPlus: Boolean(w.plus) }) } catch (e) { console.warn('[widget ' + id + ']', e); return false }
  return true
}

// Klopt de lijst? (tests/ui/test-widgets-lijst.mjs) Geeft een lijst met fouten.
export function controleerLijst(lijst = WIDGET_LIJST) {
  const f = [], gezien = new Set()
  for (const w of lijst) {
    if (!w || !ID.test(w.id || '')) { f.push('Onbekende id: ' + (w && w.id)); continue }
    if (gezien.has(w.id)) f.push('Dubbel: ' + w.id); gezien.add(w.id)
    if (typeof w.icoon !== 'string' || !w.icoon || w.icoon.length > 8) f.push(w.id + ': icoon')
    if (typeof w.titel !== 'string' || !w.titel.trim() || typeof w.titelEn !== 'string' || !w.titelEn.trim()) f.push(w.id + ': titel (nl en en)')
    if (![1, 2, 3, 4].includes(w.w) || ![1, 2, 3, 4].includes(w.h)) f.push(w.id + ': w en h zijn 1 tot 4')
    if (!/^\.\/[a-z0-9-]+\.js\?v=\w+$/.test(w.bestand || '')) f.push(w.id + ': bestand moet ./naam.js?v=getal zijn')   // 14 dec 2026: of een vingerafdruk (bouw-site.mjs)
    if (!/^[a-zA-Z]\w*$/.test(w.teken || '')) f.push(w.id + ': teken')
    if (typeof w.persoonlijk !== 'boolean') f.push(w.id + ': persoonlijk ja/nee')
    if (w.alleenVolwassen !== undefined && typeof w.alleenVolwassen !== 'boolean') f.push(w.id + ': alleenVolwassen ja/nee')
    if (w.ookBijGames !== undefined && typeof w.ookBijGames !== 'boolean') f.push(w.id + ': ookBijGames ja/nee')
    if (!Array.isArray(w.uitleg) || w.uitleg.length !== 2 || w.uitleg.some(u => typeof u !== 'string' || u.trim().length < 20)) f.push(w.id + ': uitleg (nl en en)')
  }
  return f
}

// Engels: de titel (de Nederlandse titel is de sleutel, zoals in taal-en.js)
if (typeof window !== 'undefined') {
  const en = window.FIBRO_EN ||= {}
  for (const w of WIDGET_LIJST) en[w.titel] ??= w.titelEn
}
