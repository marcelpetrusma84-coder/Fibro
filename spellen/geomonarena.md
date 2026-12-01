# Bouwopdracht: Geomon Arena (⚔️)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-BEURTSPEL.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-beurtspel-ui.js` in `geomonarena-ui.js` (en `geomonarena.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Beurtspel
- Id: `geomonarena`
- Naam: Geomon Arena (Engels: Geomon Arena)
- Store, Nederlands: Laat je geomon vechten tegen die van een vriend, of ruil geomon met elkaar. Ook om te oefenen tegen de computer.
- Store, Engels: Let your geomon fight a friend's, or trade geomon with each other. Also to practise against the computer.
- Doel: Het leven van de geomon van de ander op 0 krijgen.

## Spelregels

Je kiest een geomon uit je verzameling (de widget Geomon). Vechten: om de beurt kiezen jullie tegelijk een aanval; de snelste valt eerst aan. Wie het leven van de ander op 0 krijgt, wint. Het is een oefengevecht: je geomon raakt geen echt leven kwijt. Winnen geeft ervaring en munten. Ruilen: jullie kiezen allebei een geomon, zien wat de ander aanbiedt, en als jullie allebei akkoord zijn, wisselen ze van eigenaar.

## Bord

Twee geomon tegenover elkaar, met levensbalken.

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: ja
- Tegen de computer (op Home, makkelijk, normaal of moeilijk): ja
- Chatbalk in het spel: stickers 🎨, emoji 😊 en berichten: ja
- Webcamrondjes bovenin (met 📹-knop): ja
- In de Stekky Store (downloaden, dan op Home en in het spelmenu): ja
- Spraak: Spraak pas als iemand op 📹 drukt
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
- de `?v=` van geomonarena-ui.js en geomonarena.js omhoog (en `v` in studio-spellen.js).
