# Bouwopdracht: HexGP (🏁)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en gebruikt de eigen (of overgenomen) code in `hexgl-ui.js` en `hexgl.js` (installeerscript met --eigen-code).*

## Wat

- Soort: Arcadespel
- Id: `hexgl`
- Naam: HexGP (Engels: HexGP; tot 26 dec 2026 heette het HexGL. Het id blijft `hexgl`, zodat scores, medailles en garages bewaard blijven)
- Store, Nederlands: Racen in 3D: stuur je zwevende schip met hoge snelheid over zes banen: een neonstad en vijf brede banen door de woestijn, het poolijs, de jungle, langs een vulkaan en over zee. Raak de rand niet te vaak, want dat kost schild. Sprint van 1 ronde of Grand Prix van 3 rondes, met duimbesturing op je telefoon.
- Store, Engels: 3D racing: steer your hovering ship at high speed on six tracks: a neon city and five wide tracks through the desert, polar ice, the jungle, past a volcano and over the sea. Don't hit the walls too often, it costs shield. A 1-lap sprint or a 3-lap Grand Prix, with thumb controls on your phone.
- Doel: Zo snel mogelijk finishen.

## Spelregels

HexGP is een race in 3D. Je stuurt een zwevend schip over een baan en probeert zo snel mogelijk te finishen.

Op de telefoon geef je gas met je rechterduim en stuur je met je linkerduim (verder opzij is de luchtrem). Met toetsen: W of pijltje omhoog gas, A en D sturen, Q en E luchtrem. Elke botsing met de rand kost schild; is het op, dan is je schip kapot. Versnellingsstroken maken je sneller.

Kies een baan (🗺️): Neonstad is smal, de andere vijf zijn meer dan twee keer zo breed, met ruime bochten. Punten, medailles en Tegen de klok zijn per baan eerlijk omgerekend.

Sprint: 1 ronde. Grand Prix: 3 rondes. Hoe sneller, hoe meer punten (1 ronde in 50 seconden is 10.000 punten).

Gebaseerd op HexGL van Thibaut Despoulain, opgeknapt door Marat Arguinbaev (MIT-licentie).

## Arcade

- Alleen spelen, met punten en een record (`solo.nieuweScore`, ook naar het scorebord).
- Besturen met toetsen, je vinger en een controller (controller.js). Pauze gaat vanzelf via het ☰-menu (requestAnimationFrame).

## Overgenomen

- Gebaseerd op HexGL van Thibaut Despoulain en Marat Arguinbaev (MIT): https://github.com/marginsystems/HexGL
- Werk volgens BLAUWDRUK-OVERNEMEN.md: de licentie in BIBLIOTHEKEN.txt, de plaatjes met hun LICENSE-bestand, de regels zonder scherm met een test die alles naloopt, en de bouwstenen (spellaag.js, potje.js, canvasmaat.js) voor het scherm.

## Wat erin zit

- Spelmenu ☰ (pauze, geluid, microfoon, camera, menu, verlaten): ja
- Met een vriend spelen in de chat: ja (live, met power-ups)
- Met de groep in de groepschat: ja (2 tot 6, lege plekken rijdt de computer)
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
- de `?v=` van hexgl-ui.js en hexgl.js omhoog (en `v` in studio-spellen.js).
