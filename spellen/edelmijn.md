# Bouwopdracht: Edelmijn (⛏️)

*Gemaakt in Stekky Studio. Bouw dit spel volgens BLAUWDRUK-ARCADE.md en kijk eerst in BOUWSTENEN.md wat er al is. Het spel staat al overal aangemeld (studio-spellen.js) en heeft een werkend beginspel uit `sjabloon-arcade-ui.js` in `edelmijn-ui.js` (en `edelmijn.js`). Vervang dat beginspel door de echte regels hieronder.*

## Wat

- Soort: Arcadespel
- Id: `edelmijn`
- Naam: Edelmijn (Engels: Gem Mine)
- Store, Nederlands: Drie op een rij in een mijn: wissel edelstenen, maak boren, TNT, nucleair en vleermuizen, sla rotsen kapot en laat mijnkarretjes zakken. 90 levels, van de Bovenmijn tot het Hart van de Berg.
- Store, Engels: Match three in a mine: swap gems, make drills, TNT, nuclear and bats, smash rocks and lower mine carts. 90 levels, from the Upper Mine to the Heart of the Mountain.
- Doel: Alle 90 levels halen, met zoveel mogelijk sterren.

## Spelregels

Edelmijn speel je alleen. Je graaft dieper en dieper een mijn in, langs 90 levels.

Wissel twee edelstenen naast elkaar (vegen of op allebei tikken). Drie of meer van dezelfde kleur op een rij verdwijnen.
Vier op een rechte rij geeft een boor (een hele rij of kolom weg), een L- of T-vorm geeft TNT (3 bij 3 weg), vijf op een rij geeft nucleair (wissel hem met een steen: alle stenen van die kleur weg). Een vierkant van 2 bij 2 geeft een vleermuis: die vliegt naar iets wat je nodig hebt voor je doel. Twee speciale stenen met elkaar wisselen geeft een dubbele klap; elk paar doet iets anders.
In de mijn: rotsblokken en graniet gaan kapot door een match ernaast, een steen in rots komt los als hij zelf in een match zit, een houten stut gaat weg door een match ernaast, aarde graaf je weg met een match erop, en mijnkarretjes laat je naar beneden zakken.
Elke steen die weggaat vult de balk van de goudkoorts. Vol: de volgende 3 zetten tellen de punten dubbel. Elk level heeft doelen en een aantal zetten. Zetten die over zijn, worden bonuspunten. Meer punten geeft meer sterren.

Gebaseerd op match3 van remarkablegames (MIT-licentie).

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
- de `?v=` van edelmijn-ui.js en edelmijn.js omhoog (en `v` in studio-spellen.js).
