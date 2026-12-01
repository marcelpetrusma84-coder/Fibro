# Geomon: plaatjes en kaartgegevens

- `haan.webp`, `kikker.webp`, `beer.webp`: de geomon (voorlopig, getekend naar Marcels tekening). Een nieuw plaatje met
  dezelfde naam vervangt het oude; zet dan in `geomon.js` het `?v=` van dat plaatje een hoger.
- `nl-gebieden.bin.gz`: welk gebied (water, stad, bos/park, platteland) elk vakje van ~100 m in Nederland is.
- `nl-winkels.json`: supermarkten en drogisterijen (voor de automaten).

De laatste twee worden gemaakt door `tests/gen/geomon_gebieden.py` (GitHub Action **Geomon-gebieden**) uit
OpenStreetMap. Kaartgegevens © OpenStreetMap-bijdragers, beschikbaar onder de Open Database License (ODbL):
https://www.openstreetmap.org/copyright. Deze twee bestanden vallen daarom ook onder de ODbL.
