// tanks-les.js - het oefenpotje van Tanks of Freedom (30 dec 2026, Marcel), zonder scherm. Het kaartje en de ring: stapuitleg.js.
// Een eigen kleine kaart met een vaste opstelling; elke stap zegt zelf welke zet erbij hoort (de Node-test speelt hem na).
import * as S from './tanks.js?v=1'
export const versie = 1
export const KAART = { id: 'les', naam: ['Oefenkaart', 'Practice map'], w: 9, h: 9,
  veld: ['111111111', '110000011', '1000d0001', '1b00h00c1', '100000001', '100000001', '110000011', '111000111', '111111111'],
  eenheden: [[2, 3, 0], [3, 4, 1], [6, 4, 3], [7, 5, 3]] }
const mijn = (spel, soort) => spel.eenheden.find(u => u.speler === 0 && u.soort === soort)
const van = (spel, speler) => spel.eenheden.find(u => u.speler === speler)
const kazerne = spel => spel.gebouwen.find(b => b.soort === S.KAZERNE), hq = (spel, p) => spel.gebouwen.find(b => b.soort === S.HQ && b.x === (p ? 7 : 1))

export function begin() {
  const spel = S.nieuwSpel({ kaart: KAART, niveau: 'makkelijk', computer: [false, true] })
  spel.ap[0] = 40; S.gebeurtenissen(spel)
  return Object.assign(spel, { les: true })
}
export const STAPPEN = [
  { id: 'doel', tekst: 'Jij bent blauw. Je wint als een soldaat van jou het rode hoofdkwartier inneemt. Dat staat hier. De gele ring wijst steeds aan waar je tikt.', wijs: spel => hq(spel, 1) },
  { id: 'loop', tekst: 'Tik op je soldaat en dan op het vakje dat oplicht. Elk vakje kost 1 actiepunt (⚡ AP).', zet: spel => ({ soort: 'beweeg', eenheid: mijn(spel, S.SOLDAAT), x: 3, y: 2 }) },
  { id: 'inname', tekst: 'Neem de kazerne in: tik op je soldaat en dan op het gebouw. Alleen soldaten kunnen dit. Hij gaat naar binnen.', zet: spel => ({ soort: 'inname', eenheid: mijn(spel, S.SOLDAAT), gebouw: kazerne(spel) }) },
  { id: 'maak', tekst: 'De kazerne is van jou. Tik erop en dan onderaan op Maak soldaat. Dat kost 25 AP.', zet: spel => ({ soort: 'maak', gebouw: kazerne(spel) }) },
  { id: 'tank', tekst: 'Rijd met je tank naar de vijand: tik op de tank en dan op het vakje naast de rode soldaat.', zet: spel => ({ soort: 'beweeg', eenheid: mijn(spel, S.TANK), x: 5, y: 4 }) },
  { id: 'aanval', tekst: 'Vuur! Tik op je tank en dan op de rode soldaat.', zet: spel => ({ soort: 'aanval', eenheid: mijn(spel, S.TANK), doel: S.eenheidOp(spel, 6, 4) }) },
  { id: 'ap', tekst: 'Hier zie je je AP. Tussen haakjes staat hoeveel je er elke beurt bij krijgt van je gebouwen. Wat je overhoudt, blijf je houden.', wijs: 'ap' },
  { id: 'einde', tekst: 'Klaar voor nu. Tik op Einde beurt.', zet: () => ({ soort: 'einde' }),
    vijand: [spel => ({ soort: 'beweeg', eenheid: van(spel, 1), x: 6, y: 4 }), spel => ({ soort: 'aanval', eenheid: van(spel, 1), doel: mijn(spel, S.TANK) })] },
  { id: 'terug', tekst: 'Hij viel je tank aan, maar je tank schoot terug! Dat gebeurt als een eenheid nog AP over heeft. Laat dus soms wat AP over.' },
  { id: 'naarhq', tekst: 'Nu winnen. Tik op je nieuwe soldaat en loop naar het vakje naast het rode hoofdkwartier.', zet: spel => ({ soort: 'beweeg', eenheid: mijn(spel, S.SOLDAAT), x: 6, y: 3 }) },
  { id: 'winst', tekst: 'Neem het hoofdkwartier in: tik op je soldaat en dan op het gebouw. Zo win je!', zet: spel => ({ soort: 'inname', eenheid: mijn(spel, S.SOLDAAT), gebouw: hq(spel, 1) }) },
]
const plat = z => JSON.stringify([z.soort, z.eenheid && z.eenheid.id, z.doel && z.doel.id, z.gebouw && z.gebouw.id, z.x, z.y])
export const zelfde = (a, b) => plat(a) === plat(b)
