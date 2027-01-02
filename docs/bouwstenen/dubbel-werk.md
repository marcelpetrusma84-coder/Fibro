# Dubbel werk en wat nog ontbreekt

*Hoort bij het pakhuis: [BOUWSTENEN.md](../../BOUWSTENEN.md).*

## Dubbel werk (op te ruimen)

Hier is iets meer dan één keer gebouwd. Bij het volgende spel dat het nodig heeft: eerst samenvoegen tot één bouwsteen
(met tests), dan pas gebruiken.

| Wat | Waar het dubbel staat | Voorstel |
|---|---|---|
| Kaartspel maken en schudden (`maakDeck`, `schud`, `kaartInfo`, `isKaart`) | `pesten.js`, `toepen.js`, `eenentwintigen.js`, `eenendertigen.js`, `koningsjacht.js` (Poker, Video Poker en de sjablonen gebruiken al `kaarten-motor.js`) | Deze vijf ook op `kaarten-motor.js` zetten (let op: Pesten heeft jokers, Eenendertigen piket). |
| Pokerhanden beoordelen | `pokertexasholdem.js` (`besteHand`) en `videopoker.js` (`beoordeel`) | `beoordeel` bouwen op `score5`. |
| Een eigen geluidskaart (AudioContext) en eigen toon/ruis | `bordgeluid.js`, `titelmuziek.js`, `stickerfx.js`, `koningsjacht-geluid.js`, `groeppiano.js`, `beurtspel-hulp.js`, `blockit-ui.js`, `ecto-ui.js`, `neon-raiders-ui.js`, `neopaddle-levels.js`, `pong-ui.js`, `runner-gunner-ui.js` | Overzetten op `geluidmaker.js` (de kaartspellen, Dammen, Flappy en Mollen meppen gingen al, 3 dec 2026). Koningsjacht en stickers hebben een eigen galm/volumeknop: die mogen hun eigen ketting houden, maar wel `audio()` gebruiken. |
| Scores op het toestel en dan naar de server | `spelscores.js`, `koningsjacht-scores.js`, `neon-raiders-scores.js` | Koningsjacht en Neon Raiders overzetten op `spelscores.js` als het schema het toelaat. |
| Fotosprite en ophalen | `rsswidget.js` en `mastodon.js` (eigen `vak`, `kiesPlaatjes`, `maakFotos`, `spriteDelen`, `tekenSprite`) | Mastodon de functies van `rsswidget.js` laten gebruiken. |
| De opzet van een browsertest (webservertje, `check`, `wacht`, nep-Supabase, nagemaakt spelkanaal) | In bijna elke `tests/tools/proef*.py` opnieuw | Staat nu in `proefhulp.py`. Verander je een oude proef, zet hem dan meteen over. |
| Skins van een widget | `fruitautomaat-ui.js` (`SKINS` in pixels `[x0, y0, x1, y1]`, eigen `plek`) naast `skinmaker.js` (de radio) | De fruitautomaat overzetten: een eigen skins-bestand (fruitautomaat + skins.js) in procenten, met `maakSkinVlak` en `plek`. |
| Een toevalsreeks met een zaadje (mulberry32) | `neon-raiders-ui.js` (eigen `rng`) | Overzetten op `zaadje.js` (Runner & Gunner ging al, 15 dec 2026; OpenDuelyst 25 dec 2026). |
| Een eigen laag (start, regels, menu, eind), een potje in localStorage en een eigen ResizeObserver voor het speelveld | Oudere spellen (`ecto-ui.js`, `twin-snakes-ui.js`, `sprongbot-ui.js`, `blockit-ui.js`, `flappy-ui.js`, ...). De negen spellen van 24/25 dec 2026 gingen al over (25 dec 2026). | Bij het volgende werk aan zo'n spel: `spellaag.js`, `potje.js` en `canvasmaat.js` gebruiken. |
| Deeltjes en zwevende tekst per beeld (niet per tijd) | `elematter-ui.js` (`deeltjes`, `teksten`: tellen per beeld af, met natuurkunde per beeld) | Overzetten op `effecten.js` als het spel weer aangepakt wordt (de rest van Elematter gebruikt de bouwstenen al). |
| Kleine hulpjes: `esc` (html veilig maken), de `T`-terugval, de `UUID`-controle, "wie is ingelogd" (`account()` / `accountId()` uit `sb-...-auth-token`) | In ruim tien bestanden elk | Eén *hulp.js*. |
| Naam van een vriend opzoeken (`vriend_naam_<vriend>_<ik>`) | `sync.js`, `pushnamen.js`, `koningsjacht-scores.js`, `neon-raiders-scores.js`, `vrienden.html`, `chat.html`, `groep.html`, `bellen.html`, `vriend-profiel.html` | Overal `gekozenNaam` (`vriendnaam.js`), zoals `spelscores.js`, de scorebordwidgets en `nieuwbij.js` sinds 31 dec 2026. |

## Wat nog ontbreekt

- **Levels delen met vrienden** (zoals een "maker"-spel): de leveleditor is er (16 dec 2026, `leveleditor.js`, `levelmaker.js`), en een level past al in een korte code (`naarCode` in `levelbewerk.js`). Wat nog ontbreekt: die code naar een vriend sturen (bijvoorbeeld in de chat) en een level van een ander spelen.
- **De gedeelde *hulp.js*** uit de lijst hierboven.
