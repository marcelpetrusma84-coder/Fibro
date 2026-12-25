# Bouwopdracht: OpenDuelyst (⚔️)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `duelyst-ui.js` (en `duelyst.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `duelyst`
- Naam: OpenDuelyst (Engels: OpenDuelyst)
- Store, Nederlands: Tactisch kaartspel op een veld van 9 bij 5: zes legers, elk met een generaal, minions, spreuken en artefacten. Speel kaarten, loop en val aan, en versla de generaal van de ander. Met de echte animaties van Duelyst en alle 299 kaarten van de basisset: bouw je eigen decks. Tegen de computer of samen op één telefoon.
- Store, Engels: Tactical card game on a 9 by 5 battlefield: six factions, each with a General, minions, spells and artifacts. Play cards, move and attack, and defeat the enemy General. With the original Duelyst animations and all 299 cards of the core set: build your own decks. Against the computer or together on one phone.
- Doel: De generaal van de ander verslaan.

## Spelregels

OpenDuelyst is een tactisch kaartspel. Twee generaals staan op een veld van 9 bij 5. Wie de generaal van de ander op 0 leven krijgt, wint.

Elke beurt krijg je meer mana (tot 9). Met mana speel je kaarten: minions zet je naast een eenheid van jou, spreuken richt je op een doel, artefacten maken je generaal sterker. Eenheden lopen 2 vakjes en vallen aan op een vakje ernaast; wie aangevallen wordt, slaat terug. Je generaal heeft ook een bloedspreuk.

Gebaseerd op OpenDuelyst (CC0-licentie).

## Arcade

- Tegen de computer op makkelijk, normaal en moeilijk; het scorebord telt winnen per niveau: `window.fibroSoloUitslag(gewonnen ? 'winst' : 'verlies', { niveau })` (geen punten; 25 dec 2026).
- Besturen met toetsen, je vinger en een controller (controller.js). Pauze gaat vanzelf via het ☰-menu (requestAnimationFrame).

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: ja (stap 3, 25 dec 2026: online met de hele stand over het spelkanaal)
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
- de `?v=` van duelyst-ui.js en duelyst.js omhoog (en `v` in studio-spellen.js).
