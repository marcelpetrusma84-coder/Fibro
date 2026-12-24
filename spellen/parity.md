# Bouwopdracht: Parity (🟰)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `parity-ui.js` (en `parity.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `parity`
- Naam: Parity (Engels: Parity)
- Store, Nederlands: Een slimme getallenpuzzel met 100 levels: verschuif je keuze over het bord en maak alle negen getallen gelijk. Elke stap telt er één bij. Makkelijk om te leren, lastig om te winnen.
- Store, Engels: A clever number puzzle with 100 levels: move your selection across the board and make all nine numbers equal. Every step adds one. Easy to learn, hard to beat.
- Doel: Alle 100 levels uitspelen.

## Spelregels

Parity speel je alleen. Je ziet een bord van 3 bij 3 vakjes met getallen. Het doel: maak alle negen getallen precies gelijk.

Eén vakje is altijd gekozen (met een rand eromheen). Veeg naar links, rechts, omhoog of omlaag, of tik op een vakje ernaast, om de keuze een vakje te verplaatsen. Op de computer: de pijltjes of W, A, S en D.
Het vakje waar je naartoe gaat, krijgt er 1 bij.
Vanaf level 51 zijn er ook zwarte vakjes: stap je daarop, dan gaat er juist 1 af.
Vast? Met ↻ begin je het level opnieuw. Er zijn 100 levels; met de knop Levels kies je een level dat je al gehaald hebt.

Gebaseerd op Parity van Abe Fehr (MIT-licentie).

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
- de `?v=` van parity-ui.js en parity.js omhoog (en `v` in studio-spellen.js).
