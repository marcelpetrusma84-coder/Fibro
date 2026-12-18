# Geomon: plaatjes en kaartgegevens

- `haan.webp`, `kikker.webp`, `beer.webp`: de geomon (voorlopig, getekend naar Marcels tekening). Een nieuw plaatje met
  dezelfde naam vervangt het oude; zet dan in `geomon.js` het `?v=` van dat plaatje een hoger.
- `haan-voor.webp`, `haan-achter.webp`, `haan-verdedig.webp`, `haan-gewond.webp` (4 dec 2026): Marcels kip in vier
  houdingen (voor en achter bewegen: de vleugels flapperen). `haan.webp` is de voorkant, stilstaand. Gemaakt met
  `tests/gen/geomon_houdingen.py` uit Marcels plaatje met de vier vakjes. Zie `houdingen` in `geomon.js`.
- `automaat-*.webp`: de zes automaten (Marcels plaatjes).
- `kist-<id>.webp` en `kist-<id>-open.webp`: de vier kisten (lootboxen: natuur, roestig, zorg, reis), dicht en open
  (Marcels plaatjes van 4 dec 2026, losgeknipt met een doorzichtige achtergrond). Zie `geomonkist.js`.
- `kist-<id>-onderweg.webp` en `kist-<id>-onderweg-open.webp`: dezelfde vier kisten van voren (dicht en open), voor een
  losse kist die je onderweg tegenkomt.
- `kaart/`: de kaart van de Benelux in tegels van ~20 x 20 km (2 dec 2026). Per tegel `<rij>_<kolom>.bin.gz` (welk
  gebied elk vakje van ~100 m is: water, stad, bos/park, platteland) en `<rij>_<kolom>.json` (supermarkten,
  drogisterijen, tankstations, restaurants, winkelcentra en kerkhoven), plus `index.json` (welke tegels er zijn). De
  telefoon haalt alleen de tegels op waar je bent (`geomonwereld.js`).

De kaarttegels worden gemaakt door `tests/gen/geomon_gebieden.py` (GitHub Action **Geomon-gebieden**) uit
OpenStreetMap. Kaartgegevens © OpenStreetMap-bijdragers, beschikbaar onder de Open Database License (ODbL):
https://www.openstreetmap.org/copyright. De kaarttegels vallen daarom ook onder de ODbL.
- `vlees-<id>.webp` (kippenpoot, zalm, biefstuk): het vlees dat je krijgt als je een wilde geomon verslaat (Marcels
  tekening van 4 dec 2026, losgeknipt).
- `marker-<soort>.webp` (geomon, kist, nest, automaat): de markers op het radarscherm (Marcels tekening van 4 dec 2026,
  losgeknipt). Zie `geomonradarscherm.js`.
- `kaart/wegen/`: de wegen en paden per wegtegel van ~5 x 5 km (4 dec 2026), gemaakt door dezelfde Action. Zie `geomonwereld.js`.
- `kaart/gebouwen/`: gebouwen als rechthoekjes per gebouwtegel van ~2 x 2 km (4 dec 2026), en parken als vlak in `kaart/wegen/`.
  Gemaakt door dezelfde Action. Kaartgegevens © OpenStreetMap-bijdragers (ODbL); Geomon is gemaakt met behulp van OpenStreetMap.
- `radar-avontuur.mp3` (9 dec 2026): de avontuurlijke muziek op het radarscherm (69 s, naadloze lus). Helemaal met code
  gemaakt door `tests/gen/geomon_radarmuziek.py` (geen samples: vrij te gebruiken, ook commercieel). Zie `geomonradarscherm.js`.
- `arena-neon.webp`, `arena-stadion.webp`, `arena-ruine.webp`, `arena-canyon.webp`, `arena-park.webp` (11 dec 2026): Marcels
  extra velden voor de Geomon Arena (te kiezen bij Vechten, `ARENA_VELDEN` in geomonarena-ui.js).
  Zie `geomonarena-ui.js` (en het deuntje `geomon` in `titelmuziek.js`: ook bij een wilde geomon).
- `arena-gevecht.mp3` (9 dec 2026): de gevechtsmuziek in de Geomon Arena (51 s, naadloze lus). Helemaal met code gemaakt
  door `tests/gen/geomon_arenamuziek.py` (geen samples: vrij te gebruiken, ook commercieel). Zie `geomonarena-ui.js` (en het deuntje `geomon` in `titelmuziek.js`: ook bij een wilde geomon).
- `geluid/*.mp3` (10 dec 2026): de dierengeluidjes (haan, kikker, beer, schildpad, yogi), met code gemaakt door
  `tests/gen/geomon_dierengeluiden.py` (vrij te gebruiken). Zie `geomongeluid.js`.
- `geluid/vliegjes.mp3`, `maag.mp3`, `water.mp3` (10 dec 2026): gezoem (heel vies), een knorrende maag (heel erge honger)
  en water met bubbels (schoonmaken). Ook uit `tests/gen/geomon_dierengeluiden.py`.

## Bewaard op de telefoon (11 dec 2026)
De portier (service-worker.js, IS_GEOMON) bewaart elk plaatje en geluid uit deze map (ook veld/, geluid/, wereld/) in de
mediakast, maar alleen met een `?v=` in het adres. **Vervang je een bestaand plaatje of geluid, verhoog dan zijn `?v=`** (of
`VELD_VERSIE` in geomonveld.js, `GELUID_VERSIE` in geomongeluid.js); anders houden telefoons de oude. De kaart (kaart/) wordt
niet bewaard.
- `radarknop.webp` (13 dec 2026): Marcels ronde radar (een loep met de kaart erin, rond uitgeknipt). Het is de knop die
  het radarscherm opent (geomonwidget.js `maakRadarKnop`); staat de radar aan, dan gloeit hij.
- `penalty/woonkamer.webp` en `penalty/tuin.webp` (14 dec 2026): Marcels plaatjes uit Gemini voor 🎾 Spelen (penalty's
  schieten, geomonpenalty.js). Waar het doel en de stip staan, staat in `PLEKKEN` in geomonpenalty.js.
- `verblijf-<id>.webp` en `verblijf-<id>-voor.webp` (16 dec 2026): de verblijven (mand, doos; Marcels Gemini-plaatjes,
  achtergrond doorzichtig gemaakt). Het eerste is het hele lege verblijf, het tweede alleen het stuk dat vóór je geomon
  hoort (de rand van de mand, de voorkant van de doos). Zie `VERBLIJVEN` in `geomon.js`.
- `verblijf-tent`, `-kooi`, `-krat`, `-aquarium`, `-hondenhok`, `-nest`, `-nestboven` (18 dec 2026): zeven nieuwe verblijven
  (Marcels Gemini-plaatjes op een blauwe achtergrond), uitgeknipt met `tests/gen/geomon_verblijven.py <bronmap> <uitmap>`.
  Welk stuk vóór je geomon komt, staat daar per verblijf (`voor`, een veelhoek op het bronplaatje van 1024 px).
- `kamer.webp` (17 dec 2026): de kamer waar het verblijf in staat bij 🏠 Verblijf (Marcels plaatje uit Gemini).
