# Bouwopdracht: Tanks of Freedom (🪖)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `tanks-ui.js` (en `tanks.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `tanks`
- Naam: Tanks of Freedom (Engels: Tanks of Freedom)
- Store, Nederlands: Strategie in pixelart: twee legers met soldaten, tanks en helikopters vechten om de kaart. Neem gebouwen in, maak eenheden en verover het hoofdkwartier van de ander. 11 kaarten, tegen de computer, samen op één telefoon of online met een vriend.
- Store, Engels: Pixel-art strategy: two armies of soldiers, tanks and helicopters fight over the map. Capture buildings, build units and take the other side's headquarters. 11 maps, against the computer, together on one phone or online with a friend.
- Doel: Het hoofdkwartier van de ander innemen.

## Spelregels

Tanks of Freedom is een beurtspel met twee legers. Win door met een soldaat het hoofdkwartier van de ander in te nemen.

Elke beurt krijg je actiepunten (AP) van je gebouwen. Lopen kost 1 AP per vakje, aanvallen en innemen 1 AP. Een soldaat neemt gebouwen in; in gebouwen maak je soldaten, tanks en helikopters. Wie aangevallen wordt en het overleeft, slaat terug. Je ziet alleen wat je eenheden kunnen zien.

Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).

## Arcade

- Tegen de computer op makkelijk, normaal en moeilijk; het scorebord telt winnen per niveau: `window.fibroSoloUitslag(gewonnen ? 'winst' : 'verlies', { niveau })` (geen punten; 25 dec 2026).
- Besturen met toetsen, je vinger en een controller (controller.js). Pauze gaat vanzelf via het ☰-menu (requestAnimationFrame).

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: ja (27 dec 2026: `beurtnet.js`, eerst p2p en anders via de server met `p2pkanaal.js`, 2 minuten per beurt, om de beurt blauw)
- Tegen de computer (op Home, makkelijk, normaal of moeilijk): ja
- Chatbalk in het spel: stickers 🎨, emoji 😊 en berichten: ja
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
- de `?v=` van tanks-ui.js en tanks.js omhoog (en `v` in studio-spellen.js).
