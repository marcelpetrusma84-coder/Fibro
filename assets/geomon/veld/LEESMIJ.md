# Gevechtsvelden van Geomon (10 dec 2026, Marcel)

Marcels achtergronden voor het gevecht, gemaakt met Gemini (realistisch, 16:9, de horizon op 40% van boven).
Naam: `<omgeving>-<weer>.webp`, bijvoorbeeld `stad-regen.webp`.

- omgevingen: platteland, water, stad, bos, park, onbekend, kerkhof
- weer: zon, bewolkt, mist, regen, sneeuw, onweer, nacht

Een nieuw plaatje? Zet het hier (webp, ongeveer 1600 x 900) en zet de naam in `VELD_PLAATJES` in `geomonveld.js`
(en daar `VELD_VERSIE` een hoger als je een bestaand plaatje vervangt). Ontbreekt een plaatje, dan neemt het spel het
zonnige plaatje van die omgeving en tekent het weer eroverheen. Zie `geomonveld.js`.
- `platteland-*.webp` (10 dec 2026): Marcels platteland uit Gemini, alle zeven weertypes (zon, bewolkt, regen, sneeuw, mist,
  onweer, nacht).
- `water-*.webp` (10 dec 2026): Marcels water uit Gemini (een strandje met een steiger aan een meer), alle zeven weertypes.
- `stad-*.webp` (10 dec 2026): Marcels stad uit Gemini (een plein met grachtenpanden), alle zeven weertypes. De mist is een ander plein.
- `bos-*.webp` (10 dec 2026): Marcels bos uit Gemini (een open plek met een pad), alle zeven weertypes. 's Avonds kwamen
  verbeterde plaatjes voor alle zeven weertypes.
- `park-*.webp` (11 dec 2026): Marcels stadspark uit Gemini (een plein met vier lichtcirkels, een vijver met een bruggetje en
  een muziektent), alle zeven weertypes. De mist is een ander park. Je vecht hier als je in een park staat (een parkvlak uit
  de kaart, `inPark` in geomonwereld.js); bij een vijver in het park blijft het water.
