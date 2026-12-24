# Bouwopdracht: 2048 (🔢)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `tegels2048-ui.js` (en `tegels2048.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `tegels2048`
- Naam: 2048 (Engels: 2048)
- Store, Nederlands: Het bekende puzzelspel: veeg de tegels en tel ze op tot 2048. Twee dezelfde getallen worden er één. Simpel, maar je blijft spelen. Ook goed als wachtspelletje.
- Store, Engels: The famous puzzle game: swipe the tiles and add them up to 2048. Two equal numbers become one. Simple, but you keep playing. Also great as a waiting game.
- Doel: De tegel 2048 halen en zoveel mogelijk punten scoren.

## Spelregels

2048 speel je alleen. Je speelt op een bord van 4 bij 4 vakjes.

Veeg met je vinger naar links, rechts, omhoog of omlaag (of gebruik de pijltjes of W, A, S en D). Alle tegels schuiven dan zo ver mogelijk die kant op.
Botsen twee tegels met hetzelfde getal, dan worden ze één tegel met het dubbele getal: 2 en 2 worden 4, 4 en 4 worden 8, enzovoort. Dat getal krijg je erbij als punten.
Na elke zet komt er een nieuwe tegel bij (meestal een 2, soms een 4).
Haal je de tegel 2048, dan heb je gewonnen. Je mag daarna gewoon doorspelen voor meer punten.
Kan er geen tegel meer schuiven, dan is het spel voorbij.

Gebaseerd op 2048 van Gabriele Cirulli (MIT-licentie).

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
- de `?v=` van tegels2048-ui.js en tegels2048.js omhoog (en `v` in studio-spellen.js).
