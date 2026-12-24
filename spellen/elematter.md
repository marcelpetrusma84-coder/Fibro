# Bouwopdracht: Elematter (🔮)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `elematter-ui.js` (en `elematter.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `elematter`
- Naam: Elematter (Engels: Elematter)
- Store, Nederlands: De wezens van de vier elementen willen het Hartkristal stelen! Bouw torens van aarde, water, lucht en vuur langs de oude weg en hou 20 golven tegen. Elk element is sterk tegen een ander, en elke 5 golven komt er een baas.
- Store, Engels: The creatures of the four elements want to steal the Heart Crystal! Build towers of earth, water, air and fire along the old road and hold off 20 waves. Each element is strong against another, and every 5 waves a boss comes.
- Doel: Alle 20 golven overleven, met zoveel mogelijk levens en scherven over.

## Spelregels

Elematter speel je alleen. Vijanden lopen over het pad. Komt er een aan het eind, dan ben je een leven kwijt. Na 13 levens is het voorbij.

Tik op een vrij vakje om een toren te bouwen. Een toren schiet vanzelf. Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur en vuur tegen aarde. Water maakt vijanden ook trager.
Verslagen vijanden geven scherven. Daarmee bouw je meer, of je upgradet een toren (2 keer) of verkoopt hem (75% terug).
Met "volgende golf nu" komt de volgende golf meteen en krijg je een bonus. Elke 5 golven komt er een baas.

Gebaseerd op Elematter van Jack Rugile (MIT-licentie).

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
- de `?v=` van elematter-ui.js en elematter.js omhoog (en `v` in studio-spellen.js).
