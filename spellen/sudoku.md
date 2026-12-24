# Bouwopdracht: Sudoku (🧩)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `sudoku-ui.js` (en `sudoku.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `sudoku`
- Naam: Sudoku (Engels: Sudoku)
- Store, Nederlands: De klassieke cijferpuzzel: vul het bord zo dat elk cijfer in elke rij, kolom en elk blok één keer staat. Vier niveaus, van makkelijk tot heel moeilijk, en altijd een nieuwe puzzel.
- Store, Engels: The classic number puzzle: fill the board so every digit appears once in every row, column and box. Four levels, from easy to very hard, and always a new puzzle.
- Doel: De puzzel zo snel mogelijk oplossen.

## Spelregels

Sudoku speel je alleen. Het bord heeft 9 bij 9 vakjes, in 9 blokken van 3 bij 3.

Vul elk leeg vakje met een cijfer van 1 tot en met 9. In elke rij, elke kolom en elk blok van 3 bij 3 komt elk cijfer precies één keer voor. Elke puzzel heeft maar één oplossing.
Tik op een leeg vakje en daarna op een cijfer. Cijfers die daar niet kunnen (omdat ze al in die rij, kolom of dat blok staan), zijn grijs. Met ⌫ maak je een vakje weer leeg. Op de computer: pijltjes en de cijfertoetsen.
Twijfel je? Zet Proberen aan: je cijfers worden blauw. Klopt het, kies dan Houden; zo niet, dan haalt Weghalen alle blauwe cijfers weer weg.
Vier niveaus: Makkelijk, Normaal, Moeilijk en Heel moeilijk. Hoe moeilijker en hoe sneller, hoe meer punten. Gebruik je Fouten tonen, dan krijg je minder punten; met Oplossen krijg je geen punten.

Gebaseerd op sudoku-js van Thomas Baruchel (MIT-licentie).

## Arcade

- Alleen spelen, met punten en een record (`solo.nieuweScore`, ook naar het scorebord).
- Besturen met toetsen, je vinger en een controller (controller.js). Pauze gaat vanzelf via het ☰-menu (requestAnimationFrame).

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: nee
- Tegen de computer (op Home, makkelijk, normaal of moeilijk): ja
- Chatbalk in het spel: stickers 🎨, emoji 😊 en berichten: nee
- Webcamrondjes bovenin (met 📹-knop): nee
- In de Stekky Store (downloaden, dan op Home en in het spelmenu): ja
- Spraak: Geen spraak
- Titelscherm: geen

## Extra's

- Knop ❓ met de spelregels in het spel
- Knop ↻ Opnieuw spelen na afloop
- Trillen als je aan de beurt bent
- Scorebord over meerdere potjes
- Geluidjes bij zetten, winnen en verliezen
- Animaties (kaarten of stukken die bewegen)

## Klaar is

- de regels werken met een vriend en tegen de computer (wat hierboven aan staat);
- alle teksten met `T(...)`, en Engels in `taal-en.js`;
- een test in `tests/` en een browsertest in `tests/tools/`;
- de `?v=` van sudoku-ui.js en sudoku.js omhoog (en `v` in studio-spellen.js).
