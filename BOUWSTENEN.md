# Het pakhuis: bouwstenen van Stekky

*Gemaakt op 27 november 2026 (Marcel). Lees dit **voordat** je iets nieuws bouwt. Staat wat je nodig hebt hier al, gebruik
het dan (of breid het uit). Bouw het niet opnieuw.*

## Zo gebruik je het pakhuis

Dit is de **korte inhoudsopgave** (sinds 1 jan 2027). De bouwstenen zelf staan per onderwerp in `docs/bouwstenen/`.
**Lees alleen het onderwerp dat je nodig hebt**, niet alles.

1. **Eerst zoeken.** Kies hieronder je onderwerp en lees dat bestand, of zoek op een woord:
   `node tests/tools/pakhuis.mjs geluid` (met `--heel` zie je de hele uitleg). Lees daarna de kop van het bestand zelf:
   daar staat precies hoe het werkt.
2. **Past het bijna?** Breid de bouwsteen uit (met een test erbij), zodat het volgende spel er ook wat aan heeft. Maak geen
   tweede versie.
3. **Iets nieuws gebouwd dat een ander later ook kan gebruiken?** Zet het in het bestand van het goede onderwerp, met één
   regel uitleg, dus niet hier. Iets dat alleen voor één spel of pagina is, zet je in
   [onderdelen.md](docs/bouwstenen/onderdelen.md). Hier verandert alleen iets als er een nieuw onderwerp bij komt.
4. **De controle** `tests/ui/test-bouwstenen.mjs` kijkt of elk script (`*.js` in de hoofdmap), elk SQL-bestand, elke
   edge function en elk installeerscript in het pakhuis staat, en of alles wat er staat ook echt bestaat. Vergeten = rood.
   Ook staat elk onderwerp hieronder, en blijft deze inhoudsopgave kort (hoogstens 150 regels).
   `tests/ui/test-blauwdrukken.mjs` doet hetzelfde voor de blauwdrukken: elke blauwdruk staat hier, en wat ze noemen bestaat nog.
5. **In de PR** schrijf je onder "Bouwstenen" welke je hergebruikte en welke er nieuw bij kwamen.

## De onderwerpen

### Spellen maken
| Onderwerp | Wat je er vindt |
|---|---|
| [nieuw-spel.md](docs/bouwstenen/nieuw-spel.md) | Een nieuw spel in de app zetten: de installer, `studio-spellen.js`, **Sjablonen** (beurtspel, kaartspel, automaat, arcade, platform), spelicoon, titelscherm, spelmenu, uitnodigen, demo zonder account |
| [spelscherm.md](docs/bouwstenen/spelscherm.md) | **Voor elk spel**: start-, regels- en eindscherm, potje bewaren, het speelveld op maat, effecten en spelgevoel, bewegende plaatjes, uitleg in stappen, kantelen |
| [samen-spelen.md](docs/bouwstenen/samen-spelen.md) | Het spelkanaal, 2 tot 6 spelers, groepschat, p2p, kaarten geheim houden, webcamrondjes, wachtspelletjes; **computerspelers**; **scores en scoreborden** |
| [kaartspellen-casino.md](docs/bouwstenen/kaartspellen-casino.md) | De kaarttafel, kaarten schudden, pokerhanden, eigen kaartsets; **casino-tokens**, fiches, Salonspelers, Gilded Age-tafel, 18+, voorlezen met een stem |
| [platformspel.md](docs/bouwstenen/platformspel.md) | Springen en lopen: platformmotor, besturing, schermknoppen; **levels** en de leveleditor (maken, testen en bewaren) |
| [race-3d.md](docs/bouwstenen/race-3d.md) | HexGP: banen, schepen, computerschepen, power-ups. Ook voor **andere 3D-spellen**: merken dat een telefoon het zwaar heeft, grote bestanden bewaren, het eindbeeld, een 3D-keuzescherm |

### Delen van de app
| Onderwerp | Wat je er vindt |
|---|---|
| [geomon.md](docs/bouwstenen/geomon.md) | Alles van Geomon: radar, kaart, signalen, gevechten, kisten, vangen, verzorgen, samen lopen, Arena |
| [citera.md](docs/bouwstenen/citera.md) | De stad Citera: tijdperken, weer, lucht, muziek, handelen, bezoek van een vriend |
| [home-widgets.md](docs/bouwstenen/home-widgets.md) | Widgets toevoegen, skins, de Store, Op de kast, het weer (KNMI), profielmuziek, gastenboek |
| [geluid-beeld.md](docs/bouwstenen/geluid-beeld.md) | Geluidmaker, muziek in een lus, thema en lettertypes, levensbalk, fotoviewer, camerafilters, feestje |
| [chat-groep-bellen.md](docs/bouwstenen/chat-groep-bellen.md) | Chat, groepschat, spraak, foto's, stickers, bellen, afspraken, groepsinstellingen en besloten leden |
| [vrienden-versleuteling.md](docs/bouwstenen/vrienden-versleuteling.md) | Vrienden, versleutelen, synchroniseren, tweede toestel koppelen, reservekopie, foto's rechtstreeks sturen |
| [basis.md](docs/bouwstenen/basis.md) | Op elke pagina: vertalen, offline, meldingen, lichte stand, nieuwe versie, foutmelder, herstel |

### Achter de schermen
| Onderwerp | Wat je er vindt |
|---|---|
| [server.md](docs/bouwstenen/server.md) | Supabase: patronen voor RPC's, edge functions, alle SQL-bestanden |
| [studio.md](docs/bouwstenen/studio.md) | Stekky Studio: schermen, installeerscripts, bestandsformaten |
| [tests-gereedschap.md](docs/bouwstenen/tests-gereedschap.md) | Tests draaien, browsertests maken (`proefhulp.py`), de site bouwen, plaatjes omzetten |

### Overig
| Onderwerp | Wat je er vindt |
|---|---|
| [dubbel-werk.md](docs/bouwstenen/dubbel-werk.md) | **Dubbel werk** (eerst samenvoegen als je eraan werkt) en **wat nog ontbreekt** |
| [onderdelen.md](docs/bouwstenen/onderdelen.md) | **Alleen voor één onderdeel**: welke bestanden bij welk spel of welke pagina horen (arcade, schaken, 2048, OpenDuelyst, TimberTopple, ...) |

## Blauwdrukken: hoe je een soort spel bouwt

Grotere uitleg staat in [BLAUWDRUK-BEURTSPEL.md](BLAUWDRUK-BEURTSPEL.md), [BLAUWDRUK-KAARTSPEL.md](BLAUWDRUK-KAARTSPEL.md),
[BLAUWDRUK-GEOMON.md](BLAUWDRUK-GEOMON.md) (hoe alle onderdelen van Geomon in elkaar passen),
[BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md), [BLAUWDRUK-PLATFORM.md](BLAUWDRUK-PLATFORM.md) (platformspellen, 15 dec 2026),
[BLAUWDRUK-EFFECTEN.md](BLAUWDRUK-EFFECTEN.md) (welke effecten bij welk spel horen, voor elk spel, 31 dec 2026),
[BLAUWDRUK-OVERNEMEN.md](BLAUWDRUK-OVERNEMEN.md) (een open-source spel overnemen, 25 dec 2026),
per spelsoort (28 dec 2026): [BLAUWDRUK-RACE.md](BLAUWDRUK-RACE.md) (racen in 3D, uit HexGP; ook: een nieuwe baan toevoegen),
[BLAUWDRUK-STAD.md](BLAUWDRUK-STAD.md) (stadsbouwspel, uit Citera),
[BLAUWDRUK-DRIEOPEENRIJ.md](BLAUWDRUK-DRIEOPEENRIJ.md) (drie op een rij, uit Edelmijn; ook: levels maken en meten),
[BLAUWDRUK-TORENS.md](BLAUWDRUK-TORENS.md) (torenverdediging, uit Elematter),
[BLAUWDRUK-KAARTGEVECHT.md](BLAUWDRUK-KAARTGEVECHT.md) (kaartgevecht met eigen decks, uit OpenDuelyst),
[BLAUWDRUK-MAKERS.md](BLAUWDRUK-MAKERS.md) (plan voor spellen van andere makers, met proefcode in `_losse-spellen/`; nog niet gebouwd, 25 dec 2026),
[PLAN-STEKKY-STUDIO.md](PLAN-STEKKY-STUDIO.md) en in `docs/`.
