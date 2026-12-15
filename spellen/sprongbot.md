# Bouwopdracht: Sprongbot (🤖)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `sprongbot-ui.js` (en `sprongbot.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `sprongbot`
- Naam: Sprongbot (Engels: Jumpbot)
- Store, Nederlands: Een platformspel: spring als kleine robot door een fabriek vol stekels, munten en vijanden. Schuif je vinger om te lopen, tik om te springen en bouw zelf blokken.
- Store, Engels: A platformer: jump as a little robot through a factory full of spikes, coins and enemies. Slide your finger to walk, tap to jump and build your own blocks.
- Doel: Zoveel mogelijk punten halen voordat je levens op zijn.

## Spelregels

Sprongbot speel je alleen. Je bent een kleine robot in een oude fabriek.

Loop en spring door het level. Pak de munten (10 punten) en ga door de groene deur om het level uit te spelen (100 punten, plus een tijdbonus als je snel bent).
Spring boven op een vijand om hem te verslaan (50 punten). Raak je een vijand van opzij, of de stekels, of val je in een put, dan ben je een leven kwijt. Je hebt 3 levens.
Na het laatste level begin je opnieuw bij level 1, maar dan gaat alles sneller.

Besturen op de telefoon: schuif je vinger naar links of rechts om te lopen (zolang je vasthoudt). Tik om te springen, ook met een tweede vinger terwijl je loopt, of veeg snel omhoog.
Bouwen: druk op 🧱. Het spel staat dan stil. Tik op een leeg vakje om er een blok neer te zetten; tik nog een keer op dat blok en het is weer weg. Hoogstens 20 blokken per level; de klok loopt door. Druk nog eens op de knop om verder te spelen.
Met een toetsenbord: pijltjes of A en D om te lopen, pijltje omhoog, W of spatie om te springen, B om te bouwen. Een controller werkt ook.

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
- de `?v=` van sprongbot-ui.js en sprongbot.js omhoog (en `v` in studio-spellen.js).
