// duelyst-les.js - het oefenpotje van OpenDuelyst (30 dec 2026, Marcel), zonder scherm. Het kaartje en de ring: stapuitleg.js.
// Een vaste opstelling; elke stap zegt zelf welke zet erbij hoort, dus de Node-test kan de hele les naspelen.
import * as S from './duelyst.js?v=1'
export const versie = 1
const GOLEM = 'neutral_bloodshardgolem', SPREUK = 'spell_truestrike', RUIL = 'neutral_hailstonegolem', VIJAND = 'neutral_piercingmantis'
const naam = id => S.KAARTEN[id].naam
const ik = spel => S.generaalVan(spel, 0), hij = spel => S.generaalVan(spel, 1)
const inHand = (spel, id) => spel.spelers[spel.aan].hand.indexOf(id)
const golem = spel => spel.eenheden.find(e => e.speler === 0 && e.kaart === GOLEM)
const minion = spel => spel.eenheden.find(e => e.speler === 1 && e.kaart === VIJAND)

export function begin() {
  const deck = (leger, kaarten) => ({ leger, generaal: S.GENERAAL[leger], kaarten })
  const spel = S.nieuwSpel({ zaad: 7, niveau: 'makkelijk', computer: [false, true],
    decks: [deck(1, [GOLEM, SPREUK, RUIL, ...Array(8).fill('neutral_komodocharger')]), deck(2, Array(11).fill(VIJAND))] })
  S.omruilen(spel, 0, []); S.omruilen(spel, 1, [])
  const [a, b] = spel.spelers
  a.hand = [GOLEM, SPREUK, RUIL]; a.deck = Array(8).fill('neutral_komodocharger'); b.hand = [VIJAND]; b.deck = Array(6).fill(VIJAND)
  Object.assign(ik(spel), { x: 3, y: 2 }); Object.assign(hij(spel), { x: 6, y: 2, schade: S.maxLeven(spel, hij(spel)) - 8 })
  S.gebeurtenissen(spel)
  return Object.assign(spel, { les: true, arena: 0 })
}

export const STAPPEN = [
  { id: 'doel', tekst: 'Jij bent de generaal links. Versla de generaal rechts: haal zijn leven (het rode bolletje) naar 0. De gele ring wijst steeds aan waar je tikt.', wijs: spel => hij(spel) },
  { id: 'loop', tekst: 'Tik op je generaal en dan op het blauwe vakje. Lopen mag 2 vakjes ver. Dit is een manabron: je krijgt 1 mana (💧) erbij.', zet: spel => ({ soort: 'loop', id: ik(spel).id, x: 5, y: 2 }) },
  { id: 'aanval', tekst: 'Je staat nu naast hem. Tik weer op je generaal en dan op de vijand. Let op: hij slaat terug!', zet: spel => ({ soort: 'aanval', id: ik(spel).id, x: hij(spel).x, y: hij(spel).y }) },
  { id: 'kaart', tekst: 'Speel een kaart. Tik onderaan op {kaart} en dan op het vakje naast je generaal. Linksboven op de kaart staat hoeveel mana hij kost.', woorden: { kaart: naam(GOLEM) }, zet: spel => ({ soort: 'speel', index: inHand(spel, GOLEM), x: 5, y: 3 }) },
  { id: 'einde', tekst: 'Een nieuwe minion moet een beurt wachten. Je mana is op, dus tik op Einde beurt.', zet: () => ({ soort: 'einde' }),
    vijand: [spel => ({ soort: 'speel', index: inHand(spel, VIJAND), x: 6, y: 1 }), spel => ({ soort: 'aanval', id: hij(spel).id, x: ik(spel).x, y: ik(spel).y })] },
  { id: 'spreuk', tekst: 'De ander heeft een minion neergezet. Gebruik een spreuk: tik op {kaart} en dan op die minion.', woorden: { kaart: naam(SPREUK) }, zet: spel => { const e = minion(spel); return { soort: 'speel', index: inHand(spel, SPREUK), x: e && e.x, y: e && e.y } } },
  { id: 'vervang', tekst: 'Een kaart die je niet nodig hebt, mag je ruilen: één keer per beurt. Tik op {kaart} en dan op Vervang.', woorden: { kaart: naam(RUIL) }, zet: spel => ({ soort: 'vervang', index: inHand(spel, RUIL) }) },
  { id: 'bloed', tekst: 'Dit is de bloedspreuk van je generaal. Hij kost 1 mana en is voor het eerst klaar in je 3e beurt.', wijs: 'bloed' },
  { id: 'winst', tekst: '{kaart} mag nu ook iets doen. Tik op hem en dan op de generaal van de ander. Zo win je!', woorden: { kaart: naam(GOLEM) }, zet: spel => ({ soort: 'aanval', id: golem(spel)?.id, x: hij(spel)?.x, y: hij(spel)?.y }) },
]
export const zelfde = (a, b) => ['soort', 'id', 'index', 'x', 'y'].every(k => a[k] === b[k])
