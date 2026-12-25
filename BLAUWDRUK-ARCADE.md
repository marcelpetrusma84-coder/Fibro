# Blauwdruk: een arcadespel

*27 november 2026. Een arcadespel speel je alleen: snel, met punten, een record en het scorebord (top 10). Voorbeelden:
Flapper (`flappy-ui.js`), Block It (`blockit-ui.js`), The Swarm (`swarm-ui.js`).*

## Snel beginnen

- **Met Stekky Studio:** kies "🕹️ Arcadespel". Het installeerscript (`tests/tools/studio-spel-installeer.mjs`) zet het
  spel overal neer met een werkend beginspel uit `sjabloon-arcade-ui.js` en `sjabloon-arcade.js` ("Ontwijk"), en zet
  `"arcade": true` in `studio-spellen.js`.
- **Zonder Studio:** kopieer die twee sjablonen en zet het spel in `solo.js` (`SOLO_SPELLEN`, met `arcade: true`).
- Kijk eerst in [BOUWSTENEN.md](BOUWSTENEN.md) wat er al is.

## Hoe het in elkaar zit

1. **De spelwereld is gewoon rekenen** (`<id>.js`): `nieuweWereld()`, `stap(wereld, dt, invoer, rng)` en `punten(wereld)`.
   Geen scherm, zodat je het in een Node-test kunt nalopen (botsen, randen, sneller worden).
2. **Het scherm** (`<id>-ui.js`): één `<canvas>` over het hele speelveld, scherp met `devicePixelRatio`, en een lus met
   `requestAnimationFrame`. Het ☰-menu (`spelmenu.js`) zet die lus vanzelf stil bij pauze; begrens `dt` (het sjabloon
   doet hoogstens 0,05 s) zodat er na een pauze geen sprong komt.
3. **Besturen:** pijltjes of A/D, schuiven met je vinger (pointer-events), en een controller: `controller.js` maakt
   daar vanzelf toetsen van.
4. **Punten en record:** spel.html geeft `solo` mee. `solo.record()` is je record op dit toestel; `solo.nieuweScore(n)`
   aan het eind van een potje bewaart een nieuw record én zet de score op het scorebord (`spelscores.js`).
5. **Geluid en trillen:** `kaartGeluid` en `tril` uit `kaartspel-hulp.js`, of een eigen geluid met Web Audio.
6. **Opruimen:** als het spel dichtgaat (het vak is uit de pagina), de lus stoppen en de toetsen loslaten.
7. **Bouwstenen** (25 dec 2026, BOUWSTENEN.md "Voor elk spel"): het start-, regels-, menu- en eindscherm met
   `spellaag.js`, de maat van het canvas met `canvasmaat.js` (het sjabloon doet dat al), een potje bewaren met
   `potje.js`, zwevende getallen en ontploffingen met `effecten.js`, bewegende figuren met `spriteanimatie.js`.

## Tegen de computer (winnen per niveau)

Speel je tegen de computer en win of verlies je, zonder punten (een beurtspel als Tanks of Freedom of OpenDuelyst)?
Zet dan `"scoresoort": "winst"` bij het spel in `studio-spellen.js`. Kies makkelijk, normaal en moeilijk in je eigen
startscherm (`kiesTegenstander` uit `spellaag.js`) en meld aan het eind
`window.fibroSoloUitslag(gewonnen ? 'winst' : 'verlies', { niveau })`: het scorebord telt dan winnen per niveau
(CLAUDE.md, "Vaste keuzes"). Een spel uit open source overnemen: [BLAUWDRUK-OVERNEMEN.md](BLAUWDRUK-OVERNEMEN.md).

## Klaar is

- het spel werkt met toetsen, je vinger en een controller;
- een Node-test voor de spelwereld en een browsertest in `tests/tools/` (met een regel in `browsertests.txt`);
- alle teksten met `T(...)` en Engels erbij;
- nieuwe bouwstenen in BOUWSTENEN.md.

## Een platformspel

**Zie [BLAUWDRUK-PLATFORM.md](BLAUWDRUK-PLATFORM.md)** (15 dec 2026): de blauwdruk met alle bouwstenen, het sjabloon
(`sjabloon-platform-ui.js`) en de twee smaken (levels zoals Sprongbot, eindeloos zoals Runner & Gunner).

Gebruik de platformmotor (`platformmotor.js`, 15 dec 2026): een level is gewoon tekst, en lopen, springen, stekels,
munten, vijanden en de deur zitten er al in. Voorbeeld: Sprongbot (`sprongbot.js` voor de regels en levels,
`sprongbot-ui.js` voor het scherm, met `maakVingers`: schuiven = lopen, tik = springen). De test
(`tests/sprongbot/test-sprongbot.mjs`) rekent ook na of elk level echt uit te spelen is.

## Samen met een vriend

Een arcadespel mag ook samen met een vriend in de chat (15 dec 2026, Sprongbot): zet `"vriend": true` bij het spel in
`studio-spellen.js` (zonder chatbalk en webcam). In de chat krijgt `start` dan een `spelKanaal` (en `benIkSpeler1`,
`vriendNaam`) maar geen `solo`. Snelle berichten gaan via `spelnet.js`; de uitnodiger (host) houdt de stand bij.
Kijk hoe Sprongbot het doet (`samenStap`, `samenOntvang` in `sprongbot.js`; test: `proef445.py`).
