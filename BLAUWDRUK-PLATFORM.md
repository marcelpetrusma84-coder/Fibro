# Blauwdruk: een platformspel in Stekky

*15 dec 2026, Marcel. Gemaakt uit de twee platformspellen die er al zijn: **Sprongbot** (levels) en **Runner & Gunner**
(eindeloos rennen). Lees ook [BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md) (wat elk arcadespel nodig heeft) en
[BOUWSTENEN.md](BOUWSTENEN.md).*

## In het kort

Een platformspel = een poppetje dat loopt en springt, met een scherm dat meeschuift. In Stekky bouw je het uit deze
bouwstenen; bouw ze niet opnieuw:

| Bouwsteen | Wat het doet | Komt uit |
|---|---|---|
| `platformmotor.js` | Lopen, springen (ook dubbel), botsen, planken, stekels, munten, vijanden, deur, zelf blokken neerzetten, de camera, en `uitTeSpelen` (kan je bij de deur komen?) | Sprongbot |
| `platformspel.js`, `platformregels.js` | De gedeelde basis van elk platformspel uit Studio (22 dec 2026): het scherm, de knoppen, geluid, scorebord, de bouwer en de regels. Een spel heeft alleen nog zijn eigen naam, plaatjes, knoppen, soort en levels; een verbetering hier zit meteen in elk spel | sjabloon |
| `platformvinger.js` | Besturen met je vinger. Soort `'schuif'`: schuiven = lopen, tik = springen, 2× tik = dubbele sprong. Soort `'helften'`: links vasthouden = springen, rechts tikken = actie (schieten), links snel omlaag vegen = glijden | Sprongbot en Runner & Gunner |
| `platformatlas.js` | Alle tegels en poppetjes uit één plaatje (`maakAtlas`), een achtergrond die langzamer meeschuift (`maakAchtergrond`). Zolang een plaatje er niet is, teken je zelf iets eenvoudigs | Sprongbot |
| `platformsamen.js` | Samen spelen: de stand van een speler als klein bericht (`spelerStand`, `leesSpelerStand`, met controle) en de "geest" van je vriend die vloeiend meebeweegt (`maakGeest`) | Sprongbot |
| `levelbewerk.js`, `leveleditor.js` | De leveleditor (16 dec 2026): stenen en objecten op een rooster zetten, op de telefoon en de computer, met ongedaan maken, maat, controle ("is de deur te halen?") en ▶ Uitproberen. Sinds 17 dec 2026 over het hele scherm met een paarse balk bovenaan en een la per soort (Speler, Start/Finish, Blokken, Vijanden, Objecten, Obstakels). Sinds 22 dec 2026 een vaste balk onderaan met gum, hand, ongedaan, opnieuw en ▶ | nieuw |
| `spelcamera.js` | 📹 Camera samen: alleen in een rustig level (`camera: true`, het vinkje in de builder); `export const EDITOR_CAMERA = true` in je `-ui.js` en `maakCameraMelder().zet(...)` tijdens samen spelen | nieuw (18 dec 2026) |
| `platformbeeld.js`, `platformpakket.js` | Het KALE platformspel uit Studio (🧱 Kaal platformspel maken): plekhouders die je later invult met een stickerplaat, decor achter of vóór de speler, een achtergrond en muziek per level. In het sjabloon: `BEELD` en per level `achtergrond`, `muziek`, `decor` | nieuw (18 dec 2026) |
| `levelmaker.js` | 🛠️ Bouw je eigen level in het spel zelf: je eigen levels, bewaard op je toestel | nieuw (eerst in Sprongbot) |
| `levelproef.js`, `studio-level-ui.js` | De 🧱 Leveleditor in Stekky Studio: de levels van een spel maken, uitproberen en als bestand aan Claude geven | nieuw |
| `zaadje.js` | Dezelfde "toevallige" baan voor iedereen met hetzelfde zaadje (`seedUit`, `rng`, `kies`) | Runner & Gunner |
| `schermstand.js` | Liggend of rechtop spelen, ook als de telefoon anders staat (`draaiVoor`, `zetDraai`, `inVeld`) | Runner & Gunner |
| `spelnet.js` | Snelle berichten tussen twee telefoons (WebRTC, met het spelkanaal als reserve) | beide |
| `geluidmaker.js`, `tril` (`kaartspel-hulp.js`) | Geluidjes en trillen | beide |
| `spelrust.js` | Geen tekst selecteren en niet per ongeluk wegvegen tijdens het spel (zit al in spel.html en chat.html) | beide |

## Beginnen

1. **In Stekky Studio, het makkelijkst (18 dec 2026):** *🧱 Kaal platformspel maken*. Je bouwt meteen met plekhouders en vult later plaatjes, decor, achtergronden en muziek in. Het platformpakket zet Claude neer met `tests/tools/studio-platform-installeer.mjs` (ook later, voor een nieuwe versie).
1. **Of in Stekky Studio:** kies *Arcadespel* en vink *Platformspel* aan. De installer
   (`tests/tools/studio-spel-installeer.mjs`) zet het spel dan overal neer met een werkend beginspel uit
   `sjabloon-platform-ui.js` en `sjabloon-platform.js` ("Springer": twee korte levels, munten, een deur, 3 levens,
   score en record). In het spelbestand staat dan `"platform": true`.
   De twee bestanden van het spel zijn dun; het echte werk zit in `platformspel.js` en `platformregels.js` (gedeeld).
   Iets dat maar één spel nodig heeft, geef je mee als optie. Wordt een spel echt anders, dan krijgt het een eigen scherm.
2. **Zonder Studio:** kopieer die twee sjablonen naar `<id>-ui.js` en `<id>.js`, en zet het spel in `studio-spellen.js`
   met `arcade: true`.
3. Kies daarna welke van de twee smaken het wordt.

## Twee smaken

### A. Levels (zoals Sprongbot)

- Een level is **tekst**: `#` muur, `-` plank (van onder door te springen), `^` stekels, `o` munt, `x` vijand,
  `D` deur, `S` begin. Alle rijen even lang.
- **Nieuwe stenen (18 dec 2026, Marcel):** `m` / `M` bewegend platform (heen en weer / op en neer), `w` wegvallend
  platform, `H` ladder (omhoog/omlaag), `T` trampoline, `p` superster, `h` extra leven, `C` checkpoint. Ze staan op de
  paarse balk met `EDITOR_PALET = [...PALET, ...PALET_EXTRA]` (zoals het sjabloon); het sjabloon tekent ze, telt het
  extra leven en begint na een val bij het laatste checkpoint. Sprongbot en Runner & Gunner hebben ze ook (18 dec 2026).
  Tekenen: `tekenWereldExtra` uit `platformbeeld.js`; besturen: `omhoog`/`omlaag` voor de ladder.
- **Vijanden** (22 dec 2026, Marcel): lopen heen en weer en draaien om bij een muur of rand. Staat er niets onder, dan
  vallen ze; vallen ze uit het level, dan zijn ze weg (telt mee voor "versla alle vijanden", geeft geen punten). Op één losse
  tegel staan ze stil en kijken ze soms om. Komt een bewegend platform tegen hun rand, dan wachten ze, stappen ze erop, en
  bij de volgende rand weer eraf. Test: `test-platformvijanden.mjs`.
- `maakWereld(level)` en elke beeld `stap(wereld, dt, { links, rechts, spring })`. Na een stap staat in `w.gebeurt` wat
  er gebeurde (`munt`, `spring`, `dubbel`, `land`, `stomp`, `dood`, `deur`): daar hangen geluid en trillen aan.
- De regels (punten, levens, welk level) staan in een eigen bestand zonder scherm (`sprongbot.js`,
  `sjabloon-platform.js`), zodat je ze in Node kunt testen.
- **Elk level moet uit te spelen zijn:** test met `uitTeSpelen(level)` (rekent met de echte natuurkunde, zonder
  vijanden). Zet dat in de Node-test van je spel.
- Moeilijker per ronde: `maakWereld(level, { tempo: 1 + ronde * 0.12 })`.
- Zelf blokken bouwen (Sprongbot 🧱): `wisselBlok(w, tx, ty)`; maximaal `MAX_BLOKKEN`, je loopt en springt erop.

### B. Eindeloos rennen (zoals Runner & Gunner)

- Het scherm schuift vanzelf, de baan wordt onderweg gemaakt met `rng(seedUit(zaadje))` uit `zaadje.js`. Iedereen
  met hetzelfde zaadje krijgt dezelfde baan: zo kun je samen (of tegen elkaar) op **dezelfde** baan rennen.
- Besturen met `platformvinger.js` soort `'helften'` (links = springen, rechts = schieten, omlaag vegen = glijden).
- Wil je liggend spelen op een telefoon die rechtop staat: `schermstand.js` (`STANDEN`: vanzelf, liggend, rechtop).
- Runner & Gunner staat op een eigen pagina (`spellen/runner-gunner.html`) met `data-spelrust`; een nieuw spel kan
  gewoon in spel.html.

## Levels maken (de leveleditor)

Een platformspel met levels heeft zijn levels in een eigen bestand: `<id>-levels.js` (zoals `sprongbot-levels.js`),
elk level `{ naam: [nl, en], kaart: [rijen] }`, en `platform: true` in `studio-spellen.js`. Dan:

- **In Stekky Studio (Marcel):** 🧱 *Leveleditor*: kies het spel, verander of maak levels, ▶ uitproberen, en
  🧱 *Levelbestand maken*. Geef dat bestand aan Claude: `node tests/tools/studio-level-installeer.mjs
  <id>.stekkylevels.json` zet de levels in `<id>-levels.js` (en kijkt na of elke deur te halen is).
- **In het spel zelf (spelers):** een knop 🛠️ *Bouw je eigen level* met `openLevelMaker` uit `levelmaker.js` (zie
  Sprongbot: `openMaker` in `sprongbot-ui.js`). Kies welke stenen en objecten erbij horen (`palet`), en speel het level
  met de regels van het spel (`nieuwSpel({ eigen })` in `sprongbot.js`). Een eigen level telt niet voor het scorebord.
  Tijdens het spelen ga je met 🛠️ (naast ☰ en in het ☰-menu) meteen terug naar de bouwer: `verderbouwen.js`.
- **Een eigen level samen spelen (chat):** de uitnodiger kiest het in de bouwer (▶ *Samen dit level spelen*); het gaat
  als levelcode mee in het startbericht (`samenStart(spel, { eigen })` in `sprongbot.js`), de vriend kijkt de code na
  (`uitCode`). Samen bij de deur = gehaald. Alleen spelen gaat via spel.html, dus ook vanaf Home en het profiel van een vriend.
- **Eigen plaatjes in de editor:** zet in `<id>-ui.js` een `export function editorTegel(ctx, teken, x, y, p, { tx, ty,
  raster })` die met de atlas tekent (en `false` geeft als hij het niet tekent), en eventueel `export const
  EDITOR_PALET`. Studio en het spel gebruiken ze dan allebei.
- **Een nieuw platformspel uit Studio** krijgt dit vanzelf (`<id>-levels.js` uit `sjabloon-platform-levels.js`).
- Een level als korte code (om later te delen): `naarCode` en `uitCode` in `levelbewerk.js`.
- **Een spel met eigen tegels (Runner & Gunner, 17 dec 2026):** het spel geeft zijn eigen `EDITOR_PALET` (de tegels),
  `editorTegel` (zijn eigen tekeningen), `EDITOR_THEMAS` (een gebied per level), `LEVEL_HOOGTE` (altijd 11 rijen) en
  `kanGehaald` (de controle, met `naarMotor`: zijn tegels omgezet naar die van de platformmotor; een blok dat je kapot
  kunt schieten telt als muur én als leeg). Zet het spel in `levelspellen.js`, dan werkt de Leveleditor in Studio ook.
  Runner & Gunner speelt een level in een eigen scène (`LevelSpel`): lopen zoals Sprongbot (`platformvinger.js`
  'schuif' op het hele spel), tik op je speler = schieten naar waar hij kijkt, samen: de uitnodiger kiest het level
  (gaat als levelcode mee in `rg-start`) en de vriend ziet je als geest.
  In de editor zie je de achtergrond van het gekozen gebied (`editorAchtergrond`), en ▶ Uitproberen in Studio start het
  échte spel met dat level (`speelLevelProef`: `start({ inhoud, proefLevel })`), met zijn eigen tegels, vijanden en
  bewegingen. Heeft een spel geen `speelLevelProef`, dan probeert Studio het met `levelproef.js`.
- **Altijd het echte spel (17 dec 2026):** Sprongbot, Runner & Gunner en het sjabloon (dus elk nieuw platformspel)
  hebben `speelLevelProef` (met `proefvenster.js`) en `start({ inhoud, proefLevel })`, en een 🛠️-bouwer in het spel zelf.

## Besturen

- **Telefoon:** `const vingers = maakVingers({ soort: 'schuif' })` (of `'helften'`, met
  `breed: () => canvas.getBoundingClientRect().width`). Geef `pointerdown`/`pointermove`/`pointerup`/`pointercancel`
  door (`vingers.neer`, `beweeg`, `op`, `weg`) en vraag elke beeld `vingers.invoer()` op:
  `{ links, rechts, spring, actie, glij }`. Bij pauze of game over: `vingers.allesLos()`.
- **Of knoppen op het scherm** (22 dec 2026, Marcel): `platformknoppen.js` met zijn eigen knoppenplaat. Links lopen (twee
  knoppen, balk, kruis, ladderknoppen of joystick), rechts hoogstens 4 acties: springen, rennen, dash, slaan, schieten en
  door een plank zakken. Je kiest ze in Studio (🧱 Kaal platformspel, 🎮 Besturing); ze komen als `BESTURING` in
  `<id>-ui.js`. Rechtop staat het speelveld boven de knoppen, liggend liggen ze eroverheen. De acties zelf zitten in
  `platformmotor.js` (`ACTIE`) en werken alleen als het spel ze in de invoer geeft. Op de pc: X, C en V.
- **Soorten spellen** (22 dec 2026, Marcel): `platformsoorten.js`. In Studio kies je bij 🎯 Soort spel een van de acht; die
  zet de knoppen, de snelheid, de sprong, het doel (deur open, alle munten of alle vijanden) en vanzelf lopen klaar. In het
  spel staat dat als `STIJL` in `<id>-ui.js`.
- **Pc:** pijltjes of A/D, spatie/W/pijltje omhoog. Let op: een korte druk op spatie kan tussen twee beelden in vallen;
  onthoud hem een beeld lang (`springTik` in het sjabloon).
- **Controller:** gaat vanzelf via `controller.js` (die maakt er toetsen van).
- Alleen op het speelveld luisteren, niet op de knoppen (❓, 🧱).

## Plaatjes (de art)

1. Begin zonder plaatjes: het sjabloon tekent zelf eenvoudige vormen. Zo kun je eerst het spel goed maken.
2. Maak een voorbeeldvel met de vakjes (zoals `tests/gen/sprongbot_tegels.py` deed) en laat Marcel er in Gemini een
   mooie versie van maken (tegels, poppetjes, achtergrond, startscherm).
3. Knip die plaatjes met een script in `tests/gen/` (voorbeeld: `tests/gen/sprongbot_tegels.py`, met de bronnen in
   `tests/gen/sprongbot-bronnen/`) tot één atlas, bijvoorbeeld `assets/<id>/tegels.webp`, in vakken van 128 px.
4. In het spel: `maakAtlas({ bron, plekken: { muur: [x, y, b, h], ... }, vak: 128 })` en `atlas.teken(ctx, 'muur', ...)`.
   `teken` geeft `false` als het plaatje (nog) niet geladen is: teken dan je eigen vorm. `maakAchtergrond(bron)` voor
   de achtergrond.
5. Een spelicoon in `spelicoon/<id>.webp` (128 × 128).

## Samen spelen

Een arcadespel mag met een vriend in de chat (`"vriend": true`, zonder chatbalk en webcam). Dan krijgt `start` een
`spelKanaal`, `benIkSpeler1` en `vriendNaam`, maar geen `solo`. Er zijn twee manieren:

- **Samen tegen het level (Sprongbot):** ieder zijn eigen poppetje in hetzelfde level. De uitnodiger (host) houdt de
  echte stand bij (punten, levens, vijanden, welk level); de ander stuurt alleen wat hij doet (`munt`, `stomp`, `dood`,
  `blok`). Je eigen plek stuur je ongeveer 10 keer per seconde met `spelerStand(...)` via `spelnet.js`
  (`stuurSnel`); de ander leest het met `leesSpelerStand` en tekent je als geest met `maakGeest()`. Het level is klaar
  als jullie allebei bij de deur zijn. Zie `nieuwSamen`, `samenStap`, `samenOntvang` in `sprongbot.js`.
- **Op dezelfde baan (Runner & Gunner):** het zaadje komt van het kanaal (`seedUit(kanaalnaam)`), zodat jullie
  dezelfde baan hebben. Ieder rent zelf; je ziet de ander als geest, en je kunt elkaar met een hartje weer tot leven
  brengen.
- Belangrijke berichten (level gehaald, game over) met `stuurZeker`, plekken met `stuurSnel`.
- Test het met twee pagina's in één browsertest (zie `proef445.py` en `proef221.py`).

## Scorebord en record

Alleen spelen: `solo.record()` en `solo.nieuweScore(punten)` (dat zet de score ook op het scorebord, top 10). Samen
spelen telt niet mee voor het scorebord.

## Wat elk platformspel heeft (de vaste keuzes)

- In de Stekky Store en op Home, Nederlands en Engels (ook de naam en uitleg in de Store).
- ❓ spelregels, ↻ Opnieuw spelen na game over, geluid en trillen, het ☰-spelmenu (vanzelf), een eigen spelicoon.
- Werkt op een telefoon van 360 px breed, op een pc met toetsen, en met een controller.
- Geen tekst selecteren en niet wegvegen tijdens het spel (`spelrust.js`, vanzelf in spel.html en chat.html).

## Testen

- **Node:** de regels zonder scherm (`tests/<id>/test-<id>.mjs`): punten, levens, en `uitTeSpelen` voor elk level.
  Voorbeelden: `tests/sprongbot/test-sprongbot.mjs` en `tests/platform/test-platform-bouwstenen.mjs`.
- **Browser:** een `tests/tools/proefNNN.py` met `proefhulp.py`: starten, schuiven = lopen, tik = springen, ❓, game
  over naar het scorebord, de pc met toetsen. Voorbeelden: `proef447.py` (het sjabloon), `proef444.py` (Sprongbot),
  `proef445.py` (samen), `proef448.py` (zelf een level bouwen in het spel) en `proef449.py` (de Leveleditor in Studio). Zet een regel in `tests/tools/browsertests.txt`.
- Handig in de browsertest: geef het spel een haakje om de stand te lezen (`doos.sjpStand = () => spel`).
