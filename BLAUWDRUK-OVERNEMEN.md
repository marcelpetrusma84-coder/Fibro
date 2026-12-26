# Blauwdruk: een open-source spel overnemen

*25 december 2026 (Marcel). Zo hebben we op 24 en 25 december negen spellen uit open source in Stekky gezet: 2048,
Parity, Sudoku, Torenbouw, Edelmijn, Elematter, Patience, Tanks of Freedom en OpenDuelyst. Wat we toen elk zelf bouwden,
staat nu in het pakhuis ([BOUWSTENEN.md](BOUWSTENEN.md), "Voor elk spel"). Gebruik die, dan hoeft het niet nog een keer.*

## 1. Mag het? De licentie

Kijk eerst naar het bestand `LICENSE` (of `COPYING`) van het spel, voor de code **en** voor de plaatjes en geluiden
(die hebben soms een andere licentie).

| Mag | Mag niet |
|---|---|
| MIT, BSD, Apache-2.0, ISC, Zlib, CC0, Unlicense | GPL, AGPL, LGPL (dan moet heel Stekky open source met die licentie) |
| Plaatjes met CC0 of CC BY (met de naam van de maker erbij) | CC BY-SA en CC BY-NC (doorgeven onder dezelfde licentie, of niet voor geld) |
| | Geen licentie = alle rechten voorbehouden: niet overnemen |

De lijst staat ook in `spelmaker.js` (`LICENTIES`); het installeerscript weigert een spel met een andere licentie.
Voorbeeld: bij Tanks of Freedom is de code en pixelart MIT, maar de muziek CC BY-SA. De muziek namen we dus niet mee;
Stekky maakt eigen geluiden.

Een bekende naam of figuur (een merk) neem je niet over, ook niet als de code vrij is: OpenDuelyst heet zo, niet
"Duelyst". Een thema dat lijkt op een bekend spel maak je zelf (Edelmijn: een mijn, geen snoepjes).

## 2. Wat neem je over, en waar zet je het

| Wat | Waar | Hoe |
|---|---|---|
| **De spelregels** | `<id>.js` | Omzetten naar JavaScript, **zonder scherm**: één stand (gewone JSON, om te bewaren en te versturen), functies die een zet doen, en `computerZet`. Toeval met een zaadje in de stand (`zaadje.js`: `volgendToeval(stand)`), dan doet een kopie precies hetzelfde. Laat de regels in een lijst zetten wat er gebeurde (`spel.gebeurd`, zoals Tanks en OpenDuelyst): daar maakt het scherm de animaties van. |
| **Vaste gegevens** (kaarten, levels, eenheden) | `<id>-kaarten.js`, `<id>-levels.js` | Liefst met een klein script in `tests/gen/` dat ze uit de bestanden van het origineel haalt (`tests/gen/duelyst_kaartdata.py`): dan kun je het later opnieuw doen. |
| **Plaatjes** | `assets/<id>/` | Als WebP (`tests/gen/naar_webp.py`), met `LICENSE.txt` van het origineel erbij. Sprite-bladen: knip ze met een script (`tests/gen/duelyst_plaatjes.py`) en teken ze met `spriteanimatie.js`. |
| **Het scherm** | `<id>-ui.js` | Nieuw, voor Stekky (het origineel heeft een ander scherm). Gebruik de bouwstenen hieronder. |
| **De licentie** | `BIBLIOTHEKEN.txt` | Wat je overnam, van wie, welke licentie, de link. Bij MIT ook de licentietekst in de kop van `<id>.js` of in `assets/<id>/LICENSE.txt`. |

Code die bijna ongewijzigd blijft (zoals de motor van Torenbouw, of de 3D-race HexGL met al zijn plaatjes en
modellen), zet je in `vendor/<id>/` met de licentie erbij, en een `LEESMIJ.txt` met wat je voor Stekky veranderde
(`vendor/hexgl/LEESMIJ.txt`). Gewone scripts (geen modules) laad je pas als het spel start, één voor één
(`hexgl-ui.js`, `laadScripts`).

**Een spel dat met een bouwstap gemaakt is** (React, Next.js, TypeScript, zoals Stekstad uit IsoCity): schrijf het niet
over, maar bouw het tot één script in `vendor/<id>/` met een eigen `index.html`, en laat het in een venster (iframe) in je
`<id>-ui.js` draaien. Zo zitten de stijlen elkaar niet in de weg. Het voorbeeld is `tests/gen/isocity/bouw.mjs`: het
vervangt wat we niet gebruiken door iets leegs, vertaalt met één woordenlijst (`nl.json`), stopt met bouwen als een plek
in de code van de maker veranderd is, en bewaart in een eigen databank (`opslag.ts`) in plaats van in localStorage.

## 3. Het scherm: de bouwstenen

- **`spellaag.js`**: het startscherm, ❓ spelregels, ⚙️-menu en eindscherm in één laag (`maakSpelLaag`), "Tegen wie?"
  (`kiesTegenstander`: makkelijk, normaal, moeilijk, samen op één telefoon) en "Beurt voor …" (`beurtDoorgeven`).
- **`potje.js`**: het potje bewaren en "Verder spelen" (`maakPotje`), ook voor de voortgang in levels.
- **`canvasmaat.js`**: het speelveld groeit mee met het scherm (`volgMaat`), ook op een iPhone die bij het starten zijn
  maat nog niet weet (dat ging mis bij Torenbouw, #475).
- **`effecten.js`**: zwevende getallen, ontploffingen, flitsen (`maakEffecten`).
- **`spriteanimatie.js`**: bewegende figuren uit een sprite-blad.
- **`computerzoek.js`**: een computerspeler voor een spel met veel zetten per beurt (`besteZet`): je geeft alleen de
  zetten en hoe goed een stand is. Moeilijk speelt de rest van de beurt vooruit.
- **`beurtnet.js`**: online met een vriend (`maakBeurtNet`): de hele stand bij elke zet, de stand opvragen als je wacht.

Verder zoals elk spel in Stekky (CLAUDE.md, "Vaste keuzes"): Nederlands én Engels (`T(...)`), ❓, ↻, geluid en trillen
(`kaartGeluid`, `tril`, `geluidmaker.js`), het ☰-menu, een eigen spelicoon (128 × 128, doorzichtige WebP), werkt op
360 px breed, grote knoppen.

## 4. In de app zetten

1. Schrijf een spelbestand `<id>.stekkyspel.json` (zoals uit Stekky Studio) met de bron erbij:
   ```json
   "bron": { "spel": "Tanks of Freedom", "maker": "P1X", "licentie": "MIT", "url": "https://github.com/w84death/Tanks-of-Freedom" }
   ```
   Wint of verlies je tegen de computer (geen punten), zet dan bij een arcadespel ook `"scoresoort": "winst"`: het
   scorebord telt dan winnen per niveau.
2. `node tests/tools/studio-spel-installeer.mjs <id>.stekkyspel.json --eigen-code`: het spel staat dan overal (Store,
   Home, spel.html, chat, scorebord), met "Gebaseerd op … van …" in de Store. `--eigen-code` laat je eigen `<id>-ui.js`
   en `<id>.js` staan (zonder die vlag komt er een sjabloon neer).
3. Het scorebord: punten met `solo.nieuweScore(n)`, of bij `"scoresoort": "winst"` aan het eind
   `window.fibroSoloUitslag(gewonnen ? 'winst' : 'verlies', { niveau })` (alleen tegen de computer).

## 5. Testen

- **Een Node-test** (`tests/<id>/`) die de regels naloopt zonder scherm. Een goede manier: laat de computer tegen
  zichzelf spelen tot het einde (Tanks), laat hem elk level halen (Edelmijn, Elematter, Parity), of speel elke kaart op
  elke manier (OpenDuelyst). Zo zie je fouten die je met de hand nooit vindt.
- **Een browsertest** (`tests/tools/proefNNN.py`, met een regel in `browsertests.txt`): starten, spelen, winnen, bewaren,
  Engels, de maker in de Store, en past het op 360 × 640.
- `node tests/tools/klaar.mjs --browser`, dan een pull request.
