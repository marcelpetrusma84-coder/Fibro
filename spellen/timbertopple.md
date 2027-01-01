# Bouwopdracht: TimberTopple (🪵)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en gebruikt de eigen (of overgenomen) code in `timbertopple-ui.js` en `timbertopple.js` (installeerscript met --eigen-code).*

## Wat

- Soort: Arcadespel
- Id: `timbertopple`
- Naam: TimberTopple (Engels: TimberTopple)
- Store, Nederlands: Bouwen in een grote houten 3D-wereld. Stapel blokken en laat ze omvallen, rijd, vaar, vlieg of stap op een paard. Of verzamel hout en ga op avontuur: ontdek dorpen en kastelen, met ridders, een draak en een houten reus.
- Store, Engels: Build in a big wooden 3D world. Stack blocks and topple them, drive, sail, fly or ride a horse. Or gather wood and go on an adventure: discover villages and castles, with knights, a dragon and a wooden giant.
- Doel: Bouwen wat je wilt, of zoveel mogelijk ontdekken en verslaan.

## Spelregels

TimberTopple is een bouwspel in 3D met houten blokken en echte zwaartekracht. Er zijn twee werelden.

Bouwen: alles staat stil, je hebt oneindig blokken en je kunt vliegen. Huisjes, torens, voertuigen en dieren zet je neer vanuit je tas. Met Test laat je alles even omvallen.

Omvallen: de zwaartekracht werkt altijd. Je hakt hout en maakt er ladders, kisten, hekken, een auto, boot of vliegtuig van. In de dorpen staan kisten. Bij kastelen staan ridders en in het donker komen skeletten en houtwormen. Versla je alle ridders, dan wordt de draak of de reus wakker. Zijn je hartjes op, dan word je wakker bij je bouwplaats.

Punten: 50 voor elke plek die je ontdekt, 5 tot 15 voor een vijand, 200 voor een eindbaas.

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
- de `?v=` van timbertopple-ui.js en timbertopple.js omhoog (en `v` in studio-spellen.js).
