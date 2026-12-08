# Foto's en achtergronden voor de Profiel Showcase

Hier staan de plaatjes die `tests/gen/landing_profielen.py` gebruikt voor de vijf profielen op de startpagina
(Sanne, Daan, Noor, Mila en Sem).

## Wat erin hoort

| Bestand | Wat |
|---|---|
| `<naam>-fotos.jpg` (of `.png`, `.webp`) | Eén vierkant plaatje met 2 × 2 foto's van een **verzonnen** persoon, gemaakt met Gemini. Linksboven = de profielfoto. Het script knipt de vier foto's los en zet ze in de foto-widget van dat profiel. |
| `<naam>-achtergrond.jpg` (of `.png`, `.webp`) | De achtergrond achter de Home van dat profiel. Liefst staand, zonder mensen. |

`<naam>` is `sanne`, `daan`, `noor`, `mila` of `sem`.

## Mag dat?

- **Foto's van personen:** alleen verzonnen mensen (Gemini). Nooit een foto van een echt persoon: die heeft dan
  geen toestemming gegeven om op onze site te staan.
- **Achtergronden:** zelf gemaakt met Gemini (zo zijn ze nu gemaakt), of van een site waar je de foto vrij mag gebruiken,
  ook voor een commerciële app, zoals [Unsplash](https://unsplash.com/license) of [Pexels](https://www.pexels.com/license/).
  Zet de bron altijd in `BRONNEN.md`.

## Daarna

1. `python3 tests/gen/landing_profielen.py` (vanuit de hoofdmap) maakt de plaatjes in `assets/landing/` opnieuw.
2. Heeft een profiel een achtergrond, zet dan in `login.html` bij dat telefoontje
   `data-achtergrond="assets/landing/achtergrond-<naam>.webp?v=1"` en hoog de `?v=` van de profielplaatjes op.
