# Bouwopdracht: Citera (🏙️)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en gebruikt de eigen (of overgenomen) code in `isocity-ui.js` en `isocity.js` (installeerscript met --eigen-code).*

## Wat

- Soort: Arcadespel
- Id: `isocity`
- Naam: Citera (Engels: Citera)
- Store, Nederlands: Van steentijd tot nu: leg wegen aan, teken wijken en zie huizen, winkels en fabrieken groeien. Met auto's, treinen, boten en vliegtuigen. Begin met hutten en groei door de tijd naar wolkenkrabbers. Je stad wordt bewaard. Met een vriend in de chat ga je bij elkaar op bezoek of bouw je samen.
- Store, Engels: From Stone Age to today: lay roads, draw zones and watch houses, shops and factories grow. With cars, trains, boats and planes. Start with huts and grow through time to skyscrapers. Your city is saved. With a friend in the chat you visit each other or build together.
- Doel: Een stad met zo veel mogelijk inwoners.

## Spelregels

Je bouwt een stad. Leg een weg aan en teken er wijken naast: wonen, winkels en fabrieken. Met stroom en water komen de gebouwen vanzelf. Met politie, brandweer, zorg, scholen en parken worden de inwoners blijer. Je verdient geld met belasting.

Er is geen einde: je speelt steeds verder aan dezelfde stad. Je record is het grootste aantal inwoners.

Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).

## Arcade

- Alleen spelen, met punten en een record (`solo.nieuweScore`, ook naar het scorebord).
- Besturen met toetsen, je vinger en een controller (controller.js). Pauze gaat vanzelf via het ☰-menu (requestAnimationFrame).

## Overgenomen

- Gebaseerd op IsoCity van Andrew Milich (MIT): https://github.com/amilich/isometric-city
- Werk volgens BLAUWDRUK-OVERNEMEN.md: de licentie in BIBLIOTHEKEN.txt, de plaatjes met hun LICENSE-bestand, de regels zonder scherm met een test die alles naloopt, en de bouwstenen (spellaag.js, potje.js, canvasmaat.js) voor het scherm.

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: ja (op bezoek en samen bouwen, zie isocity-ui.js en tests/gen/isocity/bezoek.tsx)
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
- de `?v=` van isocity-ui.js en isocity.js omhoog (en `v` in studio-spellen.js).
