# Bouwopdracht: Patience (🃏)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `patience-ui.js` (en `patience.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `patience`
- Naam: Patience (Engels: Solitaire)
- Store, Nederlands: Het bekende kaartspel voor één: leg alle kaarten per kleur van aas tot heer op de vier stapels. Tik of sleep, met ongedaan maken, een hint en automatisch afmaken. Makkelijk (1 kaart trekken), normaal (3) of moeilijk.
- Store, Engels: The classic card game for one: put all cards by suit from ace to king on the four piles. Tap or drag, with undo, a hint and auto-finish. Easy (draw 1), normal (draw 3) or hard.
- Doel: Alle 52 kaarten op de vier eindstapels, met zoveel mogelijk punten.

## Spelregels

Patience (Klondike) speel je alleen. Leg alle kaarten op de vier stapels rechtsboven: per kleur, van aas tot heer.

In de rijen leg je kaarten om en om rood en zwart, steeds één lager. Een hele rij open kaarten mag je tegelijk verplaatsen. Op een lege rij mag alleen een heer. Gaat er een kaart weg, dan draait de kaart eronder om.
Tik op een kaart en hij gaat naar de beste plek, of sleep hem. Tik op de stapel om te trekken.
Makkelijk: 1 kaart trekken. Normaal: 3. Moeilijk: 3, en maar 3 keer de stapel rond.

Gebaseerd op js-solitaire van Radovan Janjic (MIT-licentie).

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
- de `?v=` van patience-ui.js en patience.js omhoog (en `v` in studio-spellen.js).
