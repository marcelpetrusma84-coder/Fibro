# Bouwopdracht: Torenbouw (🏗️)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `torenbouw-ui.js` (en `torenbouw.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `torenbouw`
- Naam: Torenbouw (Engels: Tower Building)
- Store, Nederlands: Bouw de hoogste toren: tik op het goede moment en laat de verdieping van de kraan vallen. Precies in het midden is perfect en geeft extra punten. Drie keer mis en het is voorbij.
- Store, Engels: Build the tallest tower: tap at the right moment and drop the floor from the crane. Right in the middle is perfect and gives extra points. Miss three times and it's over.
- Doel: De hoogste toren bouwen en zoveel mogelijk punten halen.

## Spelregels

Torenbouw speel je alleen. Een kraan zwaait een verdieping heen en weer boven je toren.

Tik op het scherm (of druk op de spatiebalk) om de verdieping los te laten. Valt hij op de toren, dan is je toren een verdieping hoger.
Valt hij er precies goed op (bijna recht in het midden), dan is dat perfect: dan krijg je extra punten, en hoe vaker achter elkaar perfect, hoe meer.
Mis je de toren, of valt de verdieping eraf, dan ben je een hartje kwijt. Na 3 hartjes is het spel voorbij.
Hoe hoger de toren, hoe sneller en wijder de kraan zwaait, en de toren gaat zelf ook een beetje heen en weer.

Gebaseerd op Tower Building van BMQB (MIT-licentie), met de spelmotor cooljs van iamkun (ISC-licentie).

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
- de `?v=` van torenbouw-ui.js en torenbouw.js omhoog (en `v` in studio-spellen.js).
