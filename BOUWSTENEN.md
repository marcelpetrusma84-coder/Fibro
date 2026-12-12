# Het pakhuis: bouwstenen van Stekky

*Gemaakt op 27 november 2026 (Marcel). Lees dit **voordat** je iets nieuws bouwt. Staat wat je nodig hebt hier al, gebruik
het dan (of breid het uit). Bouw het niet opnieuw.*

## Zo gebruik je het pakhuis

1. **Eerst zoeken.** Kijk in de lijst hieronder (zoek op een woord: "geluid", "score", "kanaal", "kaart"...). Lees daarna de
   kop van het bestand zelf: daar staat precies hoe het werkt.
2. **Past het bijna?** Breid de bouwsteen uit (met een test erbij), zodat het volgende spel er ook wat aan heeft. Maak geen
   tweede versie.
3. **Iets nieuws gebouwd dat een ander later ook kan gebruiken?** Zet het hier bij de goede groep, met één regel uitleg.
   Iets dat alleen voor één spel of pagina is, zet je bij [Alleen voor één onderdeel](#alleen-voor-één-onderdeel).
4. **De controle** `tests/ui/test-bouwstenen.mjs` kijkt of elk script (`*.js` in de hoofdmap), elk SQL-bestand, elke
   edge function en elk installeerscript hier genoemd wordt, en of alles wat hier staat ook echt bestaat. Vergeten = rood.
5. **In de PR** schrijf je onder "Bouwstenen" welke je hergebruikte en welke er nieuw bij kwamen.

Grotere uitleg staat in [BLAUWDRUK-BEURTSPEL.md](BLAUWDRUK-BEURTSPEL.md), [BLAUWDRUK-KAARTSPEL.md](BLAUWDRUK-KAARTSPEL.md),
[BLAUWDRUK-GEOMON.md](BLAUWDRUK-GEOMON.md) (hoe alle onderdelen van Geomon in elkaar passen),
[PLAN-STEKKY-STUDIO.md](PLAN-STEKKY-STUDIO.md) en in `docs/`.

---

## 1. Spellen

### Een nieuw spel in de app zetten
| Bouwsteen | Wat het doet |
|---|---|
| `tests/tools/studio-spel-installeer.mjs` | **De snelste weg.** Zet een spel (een `.stekkyspel.json`, uit Studio of zelf gemaakt) overal in de app: Store, chat, spel.html, Home, widgets, uitnodigingen, spelicoon, titelscherm, scorebord. Plus een werkend beginspel en de bouwopdracht `spellen/<id>.md`. |
| `studio-spellen.js` | De lijst van spellen uit Studio. Eén regel = het spel staat overal. Opties: `max` (groep, tot 6), `zonderKanaal` (alleen spelen, geen niveaus), `titel` (titelscherm van een ander spel). |
| `solo.js` | Tegen de computer (spel.html): `SOLO_SPELLEN`, het nagemaakte spelkanaal `maakSoloKanaal`, en kant-en-klare computerspelers (`kaartspelBot` voor kaartspellen met `computerStap`). |
| `spel.html` | Het startscherm van een spel (niveaus, ▶ Start, 👤 vriend, 👥 groep, 📤 Delen, 🏆 Scores). Zet ook `window.fibroSoloUitslag`, `window.fibroSoloScore` en `window.fibroCasino` klaar. |
| **Sjablonen: een werkend beginspel per soort** | De installer kiest het vanzelf (`sjabloonVoor` in `spelmaker.js`); zonder Studio kopieer je ze zelf. |
| `sjabloon-beurtspel-ui.js`, `sjabloon-beurtspel.js` | Beurtspel met z'n tweeën ("Stokjes"): het spelkanaal-protocol, webcamrondjes, computerspeler. |
| `sjabloon-kaartspel-ui.js`, `sjabloon-kaartspel.js` | Kaartspel voor 2 tot 6 spelers ("Hoogste kaart"): `groepspel.js`, de kaarttafel, tegenstanders, computer, groep, ❓ regels, eindscherm. |
| `sjabloon-automaat-ui.js`, `sjabloon-automaat.js` | Een automaat die je alleen speelt ("Hoger of lager"), met of zonder casino-tokens (`zonderKanaal`). |
| `sjabloon-arcade-ui.js`, `sjabloon-arcade.js` | Arcadespel ("Ontwijk"): canvas, toetsen/vinger/controller, pauze, punten, record en scorebord. Uitleg: [BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md). |
| `spelicoon.js` | Het plaatje van een spel (`spelicoon/<id>.webp`), met een terugval als het ontbreekt. |
| `titelscherm.js`, `titelscenes.js`, `titelstijl.js`, `titelmuziek.js` | Titelscherm met bewegend plaatje en eigen deuntje voor elk spel; `openSpelMetTitel` opent een spel vanaf Home (v13, 8 dec 2026: met `{ altijdVenster, bijOpen, bijDicht }` en `sluitSpel()`, voor de demo's). Een eigen plaatje als intro (met de titel er al op): een scene met `geenTitel: true`, zie Poker (`assets/poker/intro.webp`) en Koningsjacht. Een spel met een eigen scene gebruikt die, ook als het uit Studio komt (anders leent het de `titel` van een ander spel). Saloonpiano: klank `piano` in `titelmuziek.js`. Een echt muziekbestand als titelmuziek: `bestand: './assets/...mp3?v=1'` in het deuntje (speelt in een lus; de noten zijn de reserve zonder internet). Houd het kort en klein (Poker: 75 s, 1 MB). |
| `spelmenu.js` | Het ☰-menu in elk spel: pauze, geluid, microfoon, camera, 🏆 Scores, menu, verlaten. `spelgeluidAan()` = mag een spel geluid maken. |
| `samenspelen.js` | Kan dit spel met een vriend of een groep (`kanMetVriend`, `kanMetGroep`). |
| `speluitnodiging.js`, `spelsessie.js`, `uitnodigen.js` | Iemand uitnodigen voor een spel (op elke pagina), één geldige sessie per vriendenpaar, en een uitnodigingslink delen via het deelmenu. |
| `startkaart.js` | De kaart "Speel met een vriend" op Home voor nieuwe gebruikers. |
| `spelversies.js`, `spelversie-data.js`, `spelversie-ui.js`, `spelversie-langdruk.js` | Versienummers en geschiedenis per spel (3 seconden vasthouden op een spelkaart). |
| `speldemo.js` | **Een spel uitproberen zonder account** (8 dec 2026): `startDemo(id, { T, opEinde })` opent het titelscherm en het echte spel in een venster (`spel.html?demo=1`: geen tokens, geen scorebord, geen vriend/groep), met linksboven een klokje dat aftelt (`DEMO_SECONDEN`, 2 minuten; staat stil als je scherm uit is). Op 0 sluit het venster en krijg je `opEinde({ id, naam })`. Ook `demoSpellen(SOLO_SPELLEN, { naamVan, icoonVan })` (de lijst voor een pagina, met `soort` kaart/bord/arcade), `klokTekst` en `maakAftelklok`. Gebruikt door de startpagina (`startpagina.js`). Geomon Arena geeft in de demo drie oefen-geomon (alleen zonder account). |

### Samen spelen (het spelkanaal)
| Bouwsteen | Wat het doet |
|---|---|
| `groepspel.js` | **2 tot 6 spelers** over één kanaal: de gastheer heeft de stand, de anderen sturen acties, de computer speelt lege zetels en wie weggaat. Geef alleen je regels mee (`doeStap`, `computerStap`, `geldigeStand`, `aanZet`, `volgendeRonde`). Ook tegen de computer. |
| `groepkaartspel.js` | Een spel starten in de groepschat: uitnodiging, wachtkamer, 🤖 erbij, pushmelding. |
| `spelverbinding.js` | Het spelkanaal in de chat (Supabase Realtime) dat een verbroken verbinding overleeft. |
| `spelnet.js` | **Snelle** berichten rechtstreeks tussen telefoons (WebRTC) voor actiespellen; Supabase alleen om te verbinden. |
| `beurtspel-hulp.js` | Ruimte voor de webcamrondjes en "geslagen" melden (rode rand, geluid). |
| `controller.js` | Een spelcomputer-controller (Steam Deck, Xbox, PlayStation) wordt gewoon toetsenbord: elk spel met toetsen werkt meteen. |
| `mollenmeppen.js` | Mini-game voor in een wachtkamer, terwijl je op vrienden wacht. |
| `wachtspellen.js` | **Snel een gokje terwijl je wacht** (casinospellen): Hoger of lager en de Fruitautomaat in een wachtkamer (`wachtspelKnoppen`) of als knop op een tafel die doorloopt (`wachtspelKnop`, Poker als je eruit ligt). Tokens alleen als iedereen in de chat 18+ is. |

### Kaartspellen
| Bouwsteen | Wat het doet |
|---|---|
| `kaartspel-hulp.js` | **De kaarttafel**: kaarten (SVG en plaatjes), kaartstijlen, waaier, stapel, aflegstapel, delen, animaties, beurtklok, effecten, reacties, knoppen, `kiesUit` (keuzevenster), `einde`, tegenstanders als rondjes, instellingen, `kaartGeluid` en `tril`. Ook los te gebruiken: `kaartSvg`, `achterkantSvg`, `kaartNaam`. `tafel.tegenstanders([{ zetel, naam, info, plaatje }])`: met `plaatje` een portret in het rondje; `tafel.kiesUit(titel, keuzes, { klasse })`: een eigen class op het keuzevenster en per knop (`keuze.klasse`), bv. de grote Raise-knoppen van Poker (1 dec 2026). Eigen achtergronden voor één spel: `maakKaartTafel(el, { ondergronden: { id: { naam, klasse } }, ondergrondSleutel, standaardOndergrond })` (Poker: Gilded Age, apart bewaard). |
| `kaarten-motor.js` | **De kaartenmotor**: `maakDeck('52' / '32' / '54' / '104')`, `schud(lijst, rng)`, `kaartInfo`, `isKaart`, `rang` (aas 14), `kleurNaam`. Gebruik deze in elk nieuw kaartspel. |
| `kaartwaaier.js`, `kaart-stapel-feedback.js` | Hulpjes van de tafel: een leesbare waaier, en de stapel die reageert op je vinger. |
| `studio-kaarten.js`, `kaartmaker.js` | Eigen kaartsets uit Studio (`kaarten/<id>/`, 375 × 525, 5 : 7); staan vanzelf bij "Kies je kaarten". Een set mag een eigen `achtergrond` (`#rrggbb`) meegeven voor de getekende 2 t/m 10 (zoals Salon: crème), en een tweede joker (`joker2.webp`, `MAG_ERBIJ`). |
| `pokertexasholdem.js` | Pokerrekenwerk dat ook elders past: `besteHand` (beste 5 uit 5-7 kaarten), `score5`, `vergelijk`, `huidigeHand`, `HAND_NAMEN`, `winKans` (kans om te winnen door na te spelen), inzetrondes met zijpotten. |
| `videopoker.js` | `beoordeel` (Jacks or Better-tabel) en `tip` (welke kaarten houden). |
| Regelbestanden (`pesten.js`, `toepen.js`, `eenentwintigen.js`, `eenendertigen.js`, `koningsjacht.js`) | Elk met dezelfde vorm: één stand, functies die een nieuwe stand teruggeven, `geldigeStand`, `computerStap`. Gebruik er een als voorbeeld. |

### Computerspelers
| Bouwsteen | Wat het doet |
|---|---|
| `computerStap` in een regelbestand + `groepspel.js` | De gewone manier: de computer kiest een stap met dezelfde regels als de mens. |
| `solo.js` (`kaartspelBot`, `stilBot`) | Een computerspeler aan de andere kant van het nagemaakte kanaal (spellen met z'n tweeën). |
| `dammen-worker.js`, `schaak-worker.js`, `solo-bord.js` | Zwaar rekenen in een worker, zodat het scherm soepel blijft. |
| `schaak-ultra-engine.js` | Stockfish (schaken) aansturen. |

### Scores en scoreborden
| Bouwsteen | Wat het doet |
|---|---|
| `spelscores.js` + `sql/spel-scores.sql` | **Scores voor elk spel**: eerst op het toestel, dan naar de server; punten (top 10) of keer gewonnen per niveau, met je vrienden. |
| `scorespellen.js`, `scoreborden.js` | Welk spel welk soort scorebord heeft, en de stijl uit Studio. |
| `neon-raiders-scoreboard.js` | Het scorebordscherm (`maakNeonScorebord`) dat alle spellen gebruiken. |
| `scorebordwidget.js` | De widget 🏆 Scorebord op Home. |

### Casino-tokens
| Bouwsteen | Wat het doet |
|---|---|
| `casino.js` + `sql/casino-tokens.sql` | Speelgeld: 500 per week (28 nov 2026), fiches 5/10/25/50/100, tot -100. `maakCasino().kiesInzet()` = het inzetscherm; `uitslag()` betaalt uit (2×, inzet terug, niets). Server: `casino_bij` (saldo bijwerken) en `casino_ik` (de gewone controles) voor nieuwe casino-functies. |
| `fiches.js` + `fiches/<waarde>.webp` | **De casinofiches** (Marcels pokerchips: 5 grijs, 10 bruin, 25 groen, 50 rood, 100 zwart; 192 × 192, rond, doorzichtig). `ficheCss('.mijn-fiche', 50)` geeft de css voor `<button class="mijn-fiche" data-inzet="25">`; met class `gekozen` een gouden ring. Elk casinospel gebruikt deze, maak geen eigen fiches. |
| `salonspelers.js` + `assets/poker/spelers/<id>.webp` | **De Salonspelers:** twaalf tegenspelers uit de Gilded Age (Top Hat Thomas, Diamond Dorothy, ...), elk met een rond portret (128 × 128). `kiesSalonSpelers(n)` geeft n verschillende, `salonPlaatje(id)` het portret. Poker gebruikt ze tegen de computer; ook bruikbaar voor andere casinospellen. |
| `gilded-tafel.js` | **De Gilded Age-tafel** voor casinospellen (Gilded Age Poker, Gilded Age Black Jack): groen vilt met gouden lijsten en art-deco-versiering (getekend, scherp op elk scherm), bordeauxrode knoppen met goud, gouden rondjes, keuzevensters en pilletjes (`gd-pil`). `maakKaartTafel(el, { ...gildedOpties('<spel>') })` + `maakGilded(tafel)`; de achtergrond kies je in 🎴 (Gilded Age, groen casino of hout), per spel bewaard. Elk ander kaartspel kan Gilded Age ook als achtergrond kiezen (`ONDERGRONDEN.gilded` in `kaartspel-hulp.js`, via `zorgGilded(el)`): dan krijgt het de hele look, zolang die gekozen is. Een intro met een eigen plaatje: `plaatjeScene(adres, bord)` in `titelscenes.js`. |
| `sql/videopoker.sql` | **Patroon "de server deelt"**: als een uitslag veel waard is, schudt en beoordeelt de server zelf, zodat niemand valsspeelt. |
| `blackjack-lounge.js` + `sql/blackjack-lounge.sql` | **Middernachtlounge in Black Jack:** verborgen solo-optie voor volwassenen, met een kledingstuk per overwinning. De server deelt de kaarten en kent de voltooiingsbonus één keer toe. De SQL komt na `casino-tokens.sql` en `casino-volwassen.sql`. |
| `blackjack-kinderen.js` | **Telhulp voor kinderen in Black Jack:** kindvriendelijke kaartwaarden en `rekenHand` voor het stap voor stap optellen van de bankkaarten. |
| `blackjack-geluid.js` | **Black Jack-geluiden:** een passend geluid voor verliezen, inzetten, een nieuwe ronde en 21 punten; aangeroepen door `eenentwintigen-ui.js`. |
| `casinowidget.js` | De widget 🎰 Casino op Home (alleen 18+, `alleenVolwassen` in `widgets.js`). |
| `leeftijd.js` + `sql/casino-volwassen.sql` | **18+**: `benIkVolwassen()` (geboortejaar uit je inlog), `casinoMagHier({ vriend, groep })` (is iedereen in deze chat 18+? alleen ja/nee van de server). De server weigert tokens onder de 18 (`casino_ik`) en zet het geboortejaar één keer vast. Ook: `hogerlager_deel`/`hogerlager_raad` (de server deelt, uitbetaling naar de kans), `fruitautomaat_draai`, weekgeld 500 en fiches 5 tot 100. |
| `fruitautomaat.js` | De Fruitautomaat: gewichten, uitbetalingstabel, `terugKans` (eerlijk uitgerekend) en `maakFruitServer` (de server draait, zoals Video Poker). |
| `fruitautomaatwidget.js` | De widget 🍒 **Lucky Spin** op Home (2 dec 2026): de Fruitautomaat in Marcels kleine kast (skin `mini`), meteen speelbaar; 18+ met tokens. |

---

## 2. Geluid, muziek en beeld

| Bouwsteen | Wat het doet |
|---|---|
| `geluidmaker.js` | **De gedeelde geluidmaker** (3 dec 2026): één geluidskaart (AudioContext) voor de hele pagina, `ontgrendel()` bij een tik (iPhone), `toon(hz, duur, { type, luid, naar, wacht, om })`, `ruis(duur, { van, naar, q, soort, afnemend })` en `ruisBuffer(a)`. Geluid uit via het ☰-spelmenu werkt vanzelf. v2 (5 dec 2026): weer aan na 'interrupted' (iPhone), vanzelf open bij elke tik, en 'afspelen' (ook als de iPhone op stil staat) zolang er een scherm open is met `data-geluid-afspelen` of Koningsjacht (`AFSPELEN`, `zetSessie`, `geluidStaat`). Gebruikt door de kaartspellen (`kaartGeluid`), Dammen, Flappy Friends en Mollen meppen. **Nieuw geluid? Begin hier.** |
| `kaartGeluid` (in `kaartspel-hulp.js`) | Kant-en-klare geluidjes met Web Audio: tik, pak, schud, deel, beurt, speciaal, win, verlies... |
| `titelmuziek.js` | Een klein synthesizertje en deuntjes (`speelTitelMuziek`, `DEUNTJES`). Ook bruikbaar buiten een titelscherm: Geomon speelt zo zijn gevechtsdeuntje `geomon` (2 dec 2026). |
| `bordgeluid.js`, `schaak-slaggeluid.js`, `schaak-evaluatiegeluid.js` | Houten en stenen geluiden voor bordspellen. |
| `stickerfx.js` | 15 bewegingen en 19 geluiden voor stickers (ook bruikbaar als effect elders). |
| `geluidregelaar.js` | Nooit twee geluiden door elkaar: wat speelt, pauzeert; daarna gaat het verder. |
| `vergrendelscherm.js` | Het spelertje op het vergrendelscherm en de koptelefoonknoppen (Media Session). |
| `buzzgeluid.js` | Een geluid dat op de iPhone ook meteen klinkt (zonder eerst te tikken). |
| `animatie.js`, `thema.js`, `lettertypes.js`, `icoonthema.js`, `blokstijl.js`, `wallpaper.js` | Achtergrondanimaties, thema's, lettertypes, iconen, blokstijl en achtergronden. |
| `levensbalk.js` | **De levensbalk van Koningsjacht** (2 dec 2026): donkere balk, groene vulling met glans, streepjes per stuk leven, ❤ getal erin, een lichte schadestreep die even blijft staan, rood als hij bijna op is. `maakLevensbalk({ label, klasse, stap })` geeft `{ el, zet(waarde, max), wis() }` (`stap`: een streepje per zoveel leven; `wis`: lege balk). Ook de blauwe schildbalk: `maakSchildbalk({ label, klasse })` geeft `{ el, zet(waarde, max, tekst) }`. De hoogte kiest het spel zelf. Gebruikt door Geomon (gevecht en Arena) en Koningsjacht (sinds 3 dec 2026). |
| `overgang.js` | **Knipper-overgang** (3 dec 2026, uit Geomon): `speelOvergang(klaar, { kort })` laat het scherm drie keer wit knipperen en zwarte balken dichtschuiven (lang, `klaar` na 860 ms), of één korte flits (160 ms). In `klaar` zet je het nieuwe scherm neer. Met "minder beweging" een rustige fade. Voor een gevecht, level of ronde die begint. |
| `plaatjevlakken.js` | **Een getekend plaatje dat werkt** (3 dec 2026, uit Geomon): `maakPlaatje({ plaatje, r })` maakt een element met je tekening als achtergrond (zo groot als past op het scherm), en `vlak(el, [links, boven, breed, hoog])` zet knoppen, schermpjes en vakjes precies op de tekening (in % van de tekening). Zo werken de zes automaten van Geomon; ook voor een getekende fruitautomaat, kast of bord. |
| `fotoviewer.js` | Een foto groot bekijken, bladeren, vegen, likes. Niet voor stickers (`.sw-blok`) en geomon (`.gmw`). |
| `camerafilters.js` | Filters voor de camera tijdens bellen. |
| `videohulp.js` | Een video omzetten naar H.264 (MP4) op het toestel. Verborgen gegevens uit de bron (zoals de GPS-plek) gaan niet mee. |

---

## 3. Home, profiel en widgets

| Bouwsteen | Wat het doet |
|---|---|
| **Een widget toevoegen** → `widgets.js` | Eén bestand met een tekenfunctie en **één regel** in `widgets.js`: dan staat hij in de Store, op Home en in Profiel > Widgets (met schakelaar en 🗑), en (als hij persoonlijk is) niet op het profiel van een vriend. Begin met `sjabloon-widget.js`. Voorbeelden: `scorebordwidget.js`, `casinowidget.js`. (Widgets waarvan de inhoud naar vrienden gaat, zoals foto's en radio, staan nog op de oude manier in `index.html`, `vriend-profiel.html` en `sync.js`.) |
| `skinmaker.js` + `<widget>skins.js` | **Skins voor widgets** (3 dec 2026): een skin is een plaatje met daarover de echte knoppen en het schermpje. Eén vorm: in `<widget>skins.js` staan `VAKKEN` (wat elke skin moet hebben: `'vak'`, `'knop'` of `{ soort: 'knop', aantal: 4 }`), `KLEUREN`, `SKINS` (per skin `naam`, `b` × `h` pixels, kleuren en elke plek als `[links, boven, breedte, hoogte]` in procenten) en `skinPlaatje(naam)`. In de widget: `maakSkinVlak`, `plek`, `skinKnop`, `stukVanPlaatje` (een stukje van het plaatje dat kan draaien) en `maakSkinKiezer` (het keuzescherm 🎨 met Standaard en ✓ Gekozen). `tests/ui/test-skins.mjs` kijkt elk `*skins.js` vanzelf na (alle vakken binnen het plaatje, kleuren, webp met de goede maat). Voorbeelden: de radio (`radio.js`, `radioskins.js`) en de muziekspeler (`muziekwidget.js`, `muziekskins.js`: schermpje, ▶ en 0 tot 2 delen die draaien; `{ soort, min, max }` voor een rij die per skin anders mag zijn; getekend door `tests/gen/muziekskins_bouw.py`, met een mal in `tests/gen/muziekskins-mal.png`). **Een nieuwe skin = een plaatje + een regel in `<widget>skins.js`.** |
| `tijdwidgets.js` | **🌍 Wereldklok, 📅 Datum en 🔋 Batterij** (8 dec 2026): drie kleine widgets (persoonlijk) via `widgets.js`. Ook `leesSteden`/`bewaarSteden` (localStorage `wereldklok_steden`), `tijdIn(tz)`, `dagVerschil(tz)` (+1/-1 als het daar al morgen of nog gisteren is) en `batterijKleur`. Een oude indeling van Home tekent ze ook hiermee. |
| `store.js` | De Stekky Store: games, widgets, stickers, lettertypes; downloaden, verwijderen, `gameAan`. |
| `layouts.js`, `studio-layouts.js` | Een widget die een paar andere widgets samen laat zien (uit Studio). |
| `standaardwidgets.js` | Welke widgets een nieuw account meteen krijgt. |
| `volgorde.js` | Blokken verslepen door ze vast te houden. |
| `rsswidget.js` | Ophalen via de server (`maakOphaler`, edge function `rss-ophalen`), en een **fotosprite**: veel kleine plaatjes in één plaatje dat naar vrienden gaat (`maakFotos`, `spriteDelen`, `tekenSprite`). |
| `voorbeeldplaatje.js` | Titel en plaatje van een link ophalen en verkleinen. |
| `weerwidget.js` + edge function `weer-ophalen` (met knmi.js) | **Het weer van het KNMI** (3 dec 2026): de widget ⛅ Weer op Home. De server haalt elke 10 minuten de metingen van alle KNMI-weerstations (EDR API, geheim `KNMI_SLEUTEL`, licentie CC-BY-4.0: "Bron: KNMI" tonen) en bewaart ze voor iedereen; de telefoon kiest zelf het dichtstbijzijnde station (`dichtstbij`), dus je locatie gaat nergens heen. Ook los bruikbaar: `beaufort`, `windRichting`, `voeltAls`, `weerBeeld` (emoji + woord) en `tips` (praktische tips, belangrijkste eerst: onweer, storm, glad, vriezen, paraplu, wat je aantrekt), bijvoorbeeld om geomon op het weer te laten reageren (de Geomon-radar en de gevechtsvelden doen dat via `geomonsfeer.js`). knmi.js (in de map van weer-ophalen) leest GeoJSON- en CoverageJSON-antwoorden van het KNMI (`leesLocaties`, `leesMetingen`). v3 (12 dec 2026): **de verwachting voor vandaag, morgen en overmorgen** (knop 📅 Komende dagen; `komendeDagen`, `dagBeeld`, `dagNaam`): uit het weermodel HARMONIE-AROME van het KNMI (60 uur vooruit). De Action Weer-verwachting (`.github/workflows/weer-verwachting.yml`, `tests/gen/weer_verwachting.py`) rekent vier keer per dag de nieuwste modelrun (bijna 1 GB) om naar een klein lijstje met om de 0,1 graad een punt (branch `weer-data`, `verwachting.json`); `weer-ophalen` haalt dat hoogstens elke 30 minuten op en geeft elk station `dagen` mee (`leesVerwachting`, `voegVerwachtingToe`). |
| `gastenboekstijl.js`, `stickerwidget.js`, `moodsticker.js` | Het uiterlijk van het gastenboek, stickers als widget, een sticker als mood. |
| `profielreacties.js` | Likes en reacties onder foto's, muziek en video's. |
| `geomon.js` + `assets/geomon/<id>.webp` | **Geomon** (1 dec 2026; hoe alles samenhangt: [BLAUWDRUK-GEOMON.md](BLAUWDRUK-GEOMON.md)): de soorten (haan, kikker, beer; voorlopige plaatjes) met hun gebied, de meters Buik/Blij/Schoon die met de tijd zakken (in het verblijf half zo snel), verzorgen (`verzorg`), `stemming`, de radar-schakelaar en de opslag per account. Ook ruilen met een vriend (`deelbaar`, `ruil`, nooit twee keer dezelfde ruil) en `beloon`. Overlijden (een week na een lege buik, alleen de actieve geomon; `urenTotOverlijden`, `overleden`, `geestVan`). Een teller hoeveel je ving en versloeg (`tel`, `st.teller`). Zonder DOM, dus ook bruikbaar voor de radar en gevechten later. v8: zes automaten (`AUTOMATEN`, `automaatBij`, `prijsIn`, `koop(st, id, { automaat })` met korting en pech) en hun plaatjes `assets/geomon/automaat-<naam>.webp` (maten en schermpjes: `UITERLIJK` in `geomonwidget.js`). v11 (4 dec 2026): houdingen per soort (`houdingen`: voor, achter, verdedig, gewond; `plaatjeVan(soort, houding)`, anders het gewone plaatje) en `zweeft` (de kip zweeft als een ballonnetje). In het gevecht zie je je eigen geomon van achteren en de tegenstander van voren; plaatjes maken met `tests/gen/geomon_houdingen.py` (5 dec 2026: vindt de vier vakjes zelf, dus elke maat; alleen een soort met `VLEUGELS` flappert). v13: Marcels beer in vier houdingen; v16: Yogi (zeldzaam, `gebied: 'overal'`, `GEWONE`, `zweeftIn`, `kiesOntmoeting(gebied, rnd, { spiritueel })`); het script kent ook `VULLEN` (achtergrond van buitenaf inkleuren, voor witte kleren en een effen gekleurde achtergrond); v14: ook de kikker (het script maakt bij een harige soort (`HARIG`) de witte haarrandjes doorzichtig, bij een gladde alleen de witte gaten, maar niet het wit van een oog). v18 (9 dec 2026): evolueren: `evolueert: { naar, level }` en `van` in `SOORTEN`, `vormOpLevel(id, level)`, `familie(id)`, `volgendeEvolutie(id)`; `verdienXp`, `naGevecht` en `beloon` geven `evolutie: { van, naar }`. De eerste: Marcels schildpad → Schildvuist (16) → Schildridder (32); het script kent ook `KLEUR` (`snijKleur`: een grijze of beige achtergrond met een verloop wegvullen). Het evolutiescherm staat in `geomonwidget.js` (`speelEvoluties`). 10 dec 2026: je team van 6 (`TEAM_MAX`, `teamVan`, `inTeam`, `opslagVan`, `teamGeomon`, `wisselTeam`): alleen je team leeft, vecht en wordt verzorgd; de rest slaapt in de opslag (het zevende vakje 📦 in de widget). Oefenen (11 dec 2026): `magOefenen(st, gebied)` (park of stad, minstens twee geomon met genoeg in hun buik, `kanOefenen`), `naOefenen(st, ids)` (geen ervaring of schade; blijer, hongeriger, viezer: `OEFEN`). |
| `geomongebied.js` | **In wat voor gebied sta je?** (1 dec 2026) `leesKaart(bytes)` leest het kaartje van één tegel (vakjes van ~100 m: water, stad, bos, platteland of onbekend) en `gebiedOp(kaart, lat, lon)` zoekt een plek op. De tegels zelf haalt `geomonwereld.js` op. (`laadKaart` is van vóór de tegels en wordt alleen nog in tests gebruikt.) |
| `geomonwinkels.js` | **Plekken in de buurt** (1 dec 2026, v3 2 dec): `leesWinkels` leest het lijstje van een tegel (supermarkten, drogisterijen, tankstations, restaurants, winkelcentra, kerkhoven), `dichtbij(winkels, lat, lon)` geeft de dichtstbijzijnde binnen 40 m, `dichtbijKerkhof` een kerkhof in de buurt, en `wildeAutomaat(lat, lon, gebiedVan, binnen)` een "zomaar"-plek: ongeveer één per km², altijd op dezelfde plek, door de telefoon zelf berekend (bruikbaar voor schatten of verrassingen in andere spellen). De tegels haalt `geomonwereld.js` op. |
| `geomonwereld.js` + `assets/geomon/kaart/` | **De kaart van Geomon in tegels** (2 dec 2026): de Benelux in tegels van ~20 x 20 km (gebieden + plekken per tegel, `index.json`). `maakWereld()` haalt alleen de tegel op waar je bent (en de buren als je binnen 500 m van de rand bent; met Databesparing niet), bewaart ze in de Cache API (`fibro-geomon-kaart`) tot hun code verandert, en kijkt hoogstens één keer per dag naar `index.json`. `gebied`, `winkelBij`, `kerkhofBij`, `klaar`, `veilig` (3 dec 2026: de lijst `onveilig` per tegel, met 30 m straal rond drukke wegen, spoor, groot water, industrie, kazernes en vliegvelden). Gemaakt door `tests/gen/geomon_gebieden.py` (Action Geomon-gebieden). In browsertests: `geomon_testkaart(ctx)` uit `proefhulp.py`. v2 (4 dec 2026): wegen en paden in wegtegels van ~5 x 5 km (`kaart/wegen/`), `bijWegen`/`wegen(lat, lon, straal)` (soort 1 drukke weg, 2 straat, 3 pad, 4 spoor), `leesWegen`, `wegtegelsBij`, en `plekkenBij` (alle automaatplekken in de buurt). v3 (4 dec 2026): parken als vlak in de wegtegels (soort 10) en gebouwen als rechthoekjes in gebouwtegels van ~2 x 2 km (`kaart/gebouwen/`): `bijGebouwen`, `gebouwen`, `gebouwenKlaar`, `leesGebouwen`, `gebouwtegelsBij`. Proefkaartje met wegen, een park en huizen: `tests/fixtures/geomon-wegen`. Sinds 11 dec 2026 `inPark(lat, lon)`: sta je binnen een parkvlak uit een geladen wegtegel (`binnenVlak`)? |
| `geomongevecht.js` | **Gevechten tussen geomon** (1 dec 2026): waarden per soort en level, drie aanvallen per soort (gewoon, sterk, speciaal: verzwakken of genezen), `speelBeurt` (de snelste eerst; vangen of vluchten), `computerKeuze`, `vangKans` (makkelijker als de wilde verzwakt is), `ervaring`, `speelRonde` voor twee spelers tegen elkaar (Geomon Arena), en wisselen (2 dec 2026): `speelBeurt` met `{ soort: 'wissel', vechter }` (kost je beurt), `stuurIn` (de volgende erin als de jouwe uitgeput is) en `vechter` (een vechter maken). Verdedigen (2 dec 2026): `{ soort: 'verdedig' }` gaat altijd eerst, halveert de schade (`VERDEDIG`) en laadt op (`lading`, tot `MAX_LADING`); de volgende aanval die raakt doet per lading `LADING_EXTRA` meer schade; `g.opgevangen` = wat het schild tegenhield. Types (2 dec 2026): `TYPES`, `TYPE_VAN`, `typeFactor` (super effectief, niet zo effectief, immuun voor je eigen type). Kisten (4 dec 2026): `kistGevecht(mijn, kist)`; een kist slaat niet terug en telt af (zie `geomonkist.js`). v7: een kist NAAST een wilde: `nieuwGevecht(mijn, wild, kist)`, `{ soort: 'aanval', id, doel: 'kist' }`, `kistActief`, `wildActief` (`gv.wildKlaar`: de wilde is al op, door tegen de kist), `kistErvaring`. v9: een kist open je met eigen acties (`KIST_ACTIES`: slaan, gooien, schudden, trekken; `kistSchade`), `{ soort: 'kist', actie }` en `{ soort: 'openen' }`; open kan in het gele stuk (`OPEN_GRENS`, `openGrens`, `kanOpenen`); helemaal leeg = `kapot`. Zonder DOM; levels en leven staan in `geomon.js` (`verdienXp`, `naGevecht`). v10: de wilde verdedigt soms (`computerVerdedigt`: vaak als jij opgeladen bent, soms als hij leven kwijt is, nooit twee keer achter elkaar). |
| `geomonsignalen.js` | **De signalen op de Geomon-radar** (4 dec 2026): 2 tot 4 signalen rond je (60-100 m; zwak/zeldzaam tot 200 m): geomon, kist, nest of (5 dec 2026) geneeskrachtige kruiden (alleen in het groen, `KRUIDEN_GEBIED`; in de stad dan een geomon). Alleen op veilige plekken (`wereld.veilig`), nooit in het water (bij het water: een waterdier op de kant). `bijwerken(staat, pos, wereld)` geeft `{ staat, raak }` (binnen `RAAK` = 40 m ben je er; bij een geomon pas binnen `RAAK_GEOMON` = 15 m, v4: `raakAfstand(signaal)`); `warmte`, `afstandTot`, `richtingTot`, `windstreek`, `verplaats`, `hint`. Vervangt "elke 100 m een geomon". Zonder DOM. v3 (9 dec 2026): een zorgkoffer (`koffer`, `KANS.koffer`, alleen in de stad: `KOFFER_GEBIED`) ligt net naast de muur van een gebouw (`bijGebouw(p, wereld)`: het dichtstbijzijnde gebouw binnen 40 m en een plek net buiten zijn rechthoekje). |
| `geomonradarscherm.js` + `assets/geomon/marker-<soort>.webp` | **Het radarscherm van Geomon** (4 dec 2026): een getekende spelwereld rond je (`tekenWereld`: gras, bos met bomen, water met golfjes, stad met echte gebouwen (anders zelfgetekende huisjes), parken als grasveld met losse bomen, wegen en paden (5 dec 2026: bovenop de gebouwen, wit met een donkere rand), rood waas = gevaar; vaste plekken voor bomen en huisjes; onderaan "Geomon is gemaakt met behulp van OpenStreetMap" met een link naar de licentie), ringen, zwaai, Marcels markers (geomon, kist, nest, automaat, kruiden) en een paneel met hint, afstand, windstreek, Volgen en koud-warm; tik op een automaat (5 dec 2026): welke automaat, bij welke plek, afstand en windstreek. v6 (5 dec 2026): een spelwereld met Marcels tegelset (`assets/geomon/wereld/`: naadloos gras, bos en water, vast op de wereld; in de stad tuinen (gazon met maaibanen en struiken) of, in een druk centrum, klinkers; bomen van bovenaf; gevaar als rode schuine strepen), schilddaken met pannen in elke maat (`pannenPatroon`), platte daken op grote gebouwen, asfalt met een witte streep, stoepen in de stad en een stenen kade langs het water; `laadTegels()` / `tegelsKlaar()`, zonder tegels zoals eerst. De wereld draait met je mee (kompas, op een iPhone met toestemming; anders de looprichting `richting`), de markers blijven rechtop; knop 🧭 = noord boven (`fibro_geomon_radar_noord`). `openRadarScherm({ tt, wereld, opSluit, opVolgen })` -> `werkBij({ pos, gebied, signalen, automaten, gevolgd, richting })`. v13 (9 dec 2026): avontuurlijke muziek in een lus (`assets/geomon/radar-avontuur.mp3`, gemaakt door `tests/gen/geomon_radarmuziek.py`; zonder internet de noten van het deuntje `geomonradar` via `titelmuziek.js`), knop 🔊/🔇 (`fibro_geomon_radar_muziek`); na een gevechtsdeuntje gaat hij vanzelf verder; `openRadarScherm({ muziek: false })` = stil (de demo op de startpagina). v14 (9 dec 2026): marker `koffer` (rode speld, `marker-koffer.webp`); kopen vanaf de radar: `openRadarScherm({ opAutomaat })`, een automaat met `hier: true` krijgt in het paneel 🛒 Kopen, en `werkBij({ automatenHier: n })` zet onder de radar de knop 🏧 Automaat(en); beide roepen `opAutomaat(automaat of null)`. Sinds 11 dec 2026 de knop ⚔️ Oefenen (`opOefen`, `werkBij({ oefenen })`). |
| `geomonsfeer.js` | **De sfeer op de Geomon-radar** (5 dec 2026): een bewegende laag op de wereld: vogeltjes, eendjes op het water, vlinders in het groen, wolkenschaduwen; dag en nacht naar de echte stand van de zon (`zonHoogte`, `dagdeel`: oranje gloed, 's nachts verlichte ramen en lantaarnpalen); het echte weer van het KNMI (v4, 12 dec 2026: `haalWeer` haalt via `weer-ophalen` het lijstje van alle KNMI-stations, gedeeld met de weer-widget en 10 minuten bewaard, en kiest op het toestel het dichtstbijzijnde station; je plek gaat nergens heen; verder dan 50 km of niet ingelogd = geen weer; `weerVanStation` = zon, bewolkt, mist, regen, sneeuw, onweer; `sfeerWeer` maakt er wolken in procent en wind in km/u van). `maakSfeer(canvas, { nu, beweging, weerDoek })` -> `zet({ n, plekken, weer, pos, hoek })`, `stop()`; met `weerDoek` (een doek dat niet meedraait) valt regen en sneeuw altijd van boven naar beneden over het scherm (v3); tekent hooguit 30 keer per seconde (`BEELD_MS`, batterij). De plekken komen uit `tekenWereld` (water, groen, lampen, huizen). Zonder beweging: alleen het licht. |
| `geomonveld.js` | **Het gevechtsveld van Geomon** (10 dec 2026): een echte achtergrond per omgeving (platteland, water, stad, bos, park, onbekend, kerkhof) en weer (zon, bewolkt, mist, regen, sneeuw, onweer, nacht), Marcels plaatjes uit Gemini in `assets/geomon/veld/<omgeving>-<weer>.webp` (staan in `VELD_PLAATJES`). Ontbreekt er een, dan het zonnige plaatje met het weer erover getekend (regen, sneeuw, mist, bliksem, grijs, donker); zonder plaatje de kleur van de omgeving. `kleedAan(veld, gebied, { pos })` (meteen, daarna met het weer van nu via `haalWeer`), `zetVeld`, `kiesVeld`, `veldWeer`, `VELD_CSS`. Sinds 11 dec 2026 ook `park` (Marcels stadspark): geomonwidget.js kiest het als je binnen een parkvlak staat (`veldGebied`, met `inPark` uit geomonwereld.js; testknop 🌳). Diepte in geomonwidget.js: klasse `gmv-diepte` (horizon op 40%, tegenstander achteraan en kleiner, jij groot vooraan, schaduwen; ook in de Geomon Arena) en liggend het veld links, de knoppen rechts. |
| `geomonweer.js` | **Bewegend weer** (10 dec 2026): `zetWeer(veld, { gebied, weer, nacht })` legt twee tekenlagen over een veld, een achter en een voor de figuren: mistslierten, regen met spatjes, dwarrelende sneeuw, onweer (bliksem en donder), sterren en vuurvliegjes; met zacht regen- of windgeluid. Stopt vanzelf als het veld weg is; rekening met "minder beweging" en geluid uit. `WEER_CSS`, `weerPlan` (zonder DOM). Gebruikt door `geomonveld.js`; ook bruikbaar voor andere spellen. Uitproberen: `?geomontest=1` en de knop 🌦️ op de widget. |
| `geomondubbel.js` | **Geomon 2 tegen 2** (10 dec 2026): de regels (geen DOM). Met 2 of meer fitte geomon de helft van de keren (`dubbelNu`): twee wilde, of een wilde met een kist. `nieuwDubbel(mijn[2], tegen[2])`, `speelDubbel(gv, [keuze1, keuze2])` (per geomon een aanval/verdedigen/kist-actie/openen met een `doel`; vangen en vluchten = de hele beurt), `vervang` (een uitgeputte vervangen), `ervaringDubbel`, `actief`, `tegenActief`, `mijnActief`. Gebruikt `doeAanval` uit geomongevecht.js. Het scherm: `dubbelGevecht` in geomonwidget.js (klassen `gmd-*`). Voor de Geomon Arena (twee spelers): `speelRondeDubbel(gv, keuzes1, keuzes2)` en de computer `computerKeuzesDubbel(gv, kant)`; in geomonarena-ui.js v7 kies je 1 tegen 1 of 2 tegen 2. |
| `geomonsamen.js` | **Geomon: samen lopen met een vriend** (10 dec 2026). Merkt zonder je plek te delen of een vriend bij je is (± 25 m): vakjes van 25 m, een SHA-256-code per vriendenpaar en per 5 minuten (`vakVan`, `vakCode`, `buurCodes`), via het afgeschermde kanaal per vriendenpaar (paren.js). `maakSamen({ ikId, verbinding, opWijziging })` -> `positie`, `metgezel`, `ikBaas` (kleinste id), `stuur`, `op`, `stop`. In geomonwidget.js: 👥-knop (`st.samen`, `G.zetSamen`), gedeelde signalen (`geomon-sig`, `geomon-raak`), uitnodiging (`geomon-uitnodiging`, `geomon-doemee`, `geomon-start`) en het samen-gevecht (`dubbelGevecht` met `samen`, berichten `geomon-keuze` en `geomon-ronde`). Test met een nagemaakte verbinding: `globalThis.__geomonSamenVerbinding` (proef417). |
| `geomongeluid.js` + `assets/geomon/geluid/*.mp3` | **Dierengeluidjes van de geomon** (10 dec 2026): `speelDier(soort, { wild })`, en `speelEffect('vliegjes' | 'maag' | 'water')` via de gedeelde geluidskaart (geluidmaker.js); een evolutie klinkt als zijn familie (`geluidVan`). Met code gemaakt door `tests/gen/geomon_dierengeluiden.py` (vrij te gebruiken). |
| `geomonmediteer.js` | **Mediteren** (6 dec 2026, Yogi): een geomon met `mediteert: true` en een plaatje `houdingen.spiek` zweeft met zijn ogen dicht, landt af en toe even (`gm-geland`) en spiekt met één oog. `mediteer(img, ballon, soort, { magNu })` geeft een stop-functie; werkt in de widget, het gevecht en de arena. Zonder beweging: niets. |
| `geomonkist.js` + `assets/geomon/kist-<id>.webp` (+ `kist-<id>-open.webp` en `kist-<id>-onderweg.webp` / `kist-<id>-onderweg-open.webp`) | **De kisten (lootboxen) van Geomon** (4 dec 2026): vier kisten (`KISTEN`: natuur, roestig, zorg, reis; Marcels plaatjes dicht, open en van voren voor onderweg, `plaatje(id, open, onderweg)`), `isKist` (zelden, `KIST_KANS` 1 op 25), `kiesKist(gebied)`, `kistVechter(id, level)` (een tegenstander voor `geomongevecht.js` zonder aanvallen die aftelt: `KIST_BEURTEN`), `kistNaast` (1 op 10 een kist naast een wilde geomon, `KIST_NAAST_KANS`), `buit(id, level)` (munten, spullen, soms zeldzaam of een ei) en `pakBuit(st, buit)` (in je tas; vol = blijft liggen). Het gevecht: `kistGevecht` in `geomongevecht.js` (v6: `klaar = 'weg'` als hij wegzakt). Zeldzame spullen (`zeldzaam: true`) en het ei (`isEi`, `broedUit`) staan in `geomon.js`. Vlees (4 dec 2026): versla je een wilde geomon, dan krijg je vlees per type (`vleesVan` en `VLEES_VAN_TYPE` in `geomongevecht.js`; kippenpoot, zalm, biefstuk in `ITEMS` met `vlees: true` en een `plaatje`, `assets/geomon/vlees-<id>.webp`); `stopInTas(st, id, n)` in `geomon.js`. Zonder DOM. Zorgkoffer (v4, 9 dec 2026): `KOFFER` (Marcels rode koffer `assets/geomon/koffer.webp`, en de radarspeld `marker-koffer.webp`; beide gemaakt door `tests/gen/geomon_koffer.py <tekening>`) en `kofferBuit(rnd)`: geneesmiddelen, soms een geneespil (`ITEMS.geneespil`, `koffer: true`, alleen uit een koffer), heel soms een wonderdrank; geen munten. In je tas met `pakBuit`. |
| `geomondemo.js` + `radar-demo.html` | **De Geomon-radar als demo** (8 dec 2026): de echte radar en kaart, stil op één plek (`#lat=..&lon=..` in het adres, anders het centrum van Utrecht: `STANDAARD`; buiten de kaart ook). Elke `WISSEL` ms nieuwe signalen en een gekozen signaal, gemeld aan de pagina eromheen (`postMessage` 'radar-signaal'). `plekUitAdres`, `geomonVoor(gebied)`. Op de startpagina in een telefoontje. De radar kreeg daarvoor `openRadarScherm({ vastNoord })` (noord boven zonder het te bewaren). |
| `geomonradar.js` | **Lopen meten met de GPS** (1 dec 2026): `maakTeller()` telt gelopen meters en geeft elke 100 m een seintje, met filters voor stilstaan (GPS die verspringt), onnauwkeurige metingen en de auto; `startRadar` zet de GPS aan en geeft een uitknop terug; `afstand`. |
| `profielmuziek.js` | Je profielnummer speelt vanzelf; stopt tijdens een spel (`fibro-spel-open` / `fibro-spel-dicht`). |

---

## 4. Vrienden, versleuteling en synchroniseren

| Bouwsteen | Wat het doet |
|---|---|
| `sharednotes.js`, `sharednotes-data.js` + `sql/sharednotes.sql` | **SharedNotes**: samen lijsten maken met expliciet gekozen vrienden, nummering, pijltjes, optionele checkbox, doorstrepen, volledige tekst in een dialoog en verwijderen. Alleen de beheerder ontvangt verwijderhistorie met de verwijderaar, kan die verbergen en terugzetten; thema staat vast na aanmaak. Thema's Supermarkt, Scrumboard en Bouwmarkt. Registratie in `widgets.js`; privé op Home. Server controleert iedere actie, blokkeert ongeldige vrienden, voorkomt verloren wijzigingen met lijstversies en herhaalde acties met aanvraag-id's. Pollt iedere vijf seconden zolang de widget zichtbaar is. Preview `tests/fixtures/sharednotes-preview.html`, browsertest `proef399.py`, database-regressie `tests/tools/sharednotes-database.mjs` (echte PostgreSQL met PGlite). Activeren vereist eerst toestemming voor de SQL. |
| `crypto.js` | Berichten versleutelen tussen twee mensen (ECDH + AES-GCM), herstelsleutel. Nieuwe herstelcodes hebben vier blokjes met elk vier goed te onderscheiden tekens (crypto.getRandomValues met rejection sampling); oude codes met drie blokjes blijven geldig. Geïnspireerd op Tijns readable_passwords en Crockfords leesbare groepering. |
| `groepsleutel.js` | Versleutelen voor een hele groep (ook bestanden: `versleutelGroepsBytes`). |
| `groepsrangen.js` + `sql/groep-rangen.sql` | **Optionele rangbadges in de groepschat**: 14 eigen, wapenloze rangtekens van Soldaat tot Generaal. Alleen de beheerder kiest per groepslid met een slider: 0 = geen rang, 14 = Soldaat, 1 = Generaal. De beheerder kiest of iedereen de badges ziet of alleen hijzelf. De server controleert beheerdersrechten én schermt privé ingestelde rangen via RLS af voor leden. Preview `tests/fixtures/groepsrangen-preview.html` en test `tests/ui/test-groepsrangen.mjs`. De SQL vereist toestemming voor productie. |
| `paren.js` | Een **afgeschermd kanaal per vriendenpaar**: alleen jullie twee (online, seintjes, typen). |
| `sync.js`, `syncbeurt.js` | Je profiel rechtstreeks van telefoon naar telefoon (en met welke vriend als eerste). `lokaleVriendNaam` = de naam die jij je vriend gaf. |
| `postbus.js` | Kleine profielupdates via de server voor als je vriend niet tegelijk online is (versleuteld). |
| `doorgeven.js`, `profielbundel.js`, `profielhandtekening.js` | Een profiel via een gezamenlijke vriend, met een handtekening zodat niemand iets verandert. |
| `p2pfoto.js`, `ice-config.js` | Bestanden rechtstreeks tussen telefoons (WebRTC); de STUN/TURN-servers. |
| `lijntjes.js` | Realtime-verbindingen openhouden na een netwerkwissel. |
| `onlinestip.js`, `heartbeat.js` | Wie is er online (het groene bolletje). |
| `vriendfotos.js`, `cache.js`, `opruimen.js` | Avatars van vrienden op het toestel, vriendcache, alles van een vriend weggooien. |
| `sleutelcontrole.js`, `slotuitleg.js` | De sleutel van een vriend controleren (QR of cijfers); uitleg bij het slotje. |
| SQL-hulpjes `spel_vriend` en `spel_speler_zichtbaar` (in `sql/spel-scores.sql`) | Op de server: zijn twee mensen echt vrienden en is iemand niet geblokkeerd. Gebruik ze voor elke lijst "met je vrienden". |

---

## 5. Chat, groep, bellen en stickers

| Bouwsteen | Wat het doet |
|---|---|
| `chatstatus.js`, `reacties.js`, `reply.js`, `smileys.js`, `chatvolgorde.js` | Typen en gelezen-vinkjes, reacties op berichten, antwoorden, smileys naar emoji, volgorde van de chatlijst. |
| `chat-screenshot-verzoek.js` + `chat-screenshot-verzoek.css` | Zichtbaar verzoek om geen screenshots te maken via het afgeschermde vriendenpaarkanaal. Ontvangstbevestiging, opnieuw delen bij verbinden en een schakelaar per gesprek, alleen voor deze geladen chatsessie. Geen technische screenshotblokkade. |
| `chat-privacy.js` + `chat-privacy.css` | Oogknop per chat: vervagen, vaste glaslaag, glas met automatisch het nieuwste bericht, of subtiele vervaging met gehusselde letters (alleen de weergave). In de handmatige laatste-berichtstanden onthult klikken/tikken alleen het nieuwste bericht; het vorige vervaagt zodra er een volgend bericht komt. Nieuwe berichten vallen buiten de vaste glasgrens. Gesprekswissels tonen geen oude privétekst. |
| `spraak.js`, `chatfotos.js` | Spraakberichtjes opnemen en afspelen; foto's uit de chat op het toestel bewaren. |
| `groepmedia.js`, `groepmuziek.js`, `groepbord.js`, `groeppiano.js` | In een groep: foto's en spraak, een gedeelde playlist, een tekenbord, een piano. Alles over het live-kanaal, niets in de database. |
| `bellen.js`, `groepbellen.js`, `bel-luisteraar.js`, `beltoon.js`, `belregel.js` | Bellen met één vriend of de groep, inkomende oproepen op elke pagina, beltoon, de regel "gemiste oproep" in de chat. |
| `stickervellen.js`, `stickerkeuze.js`, `eigenstickers.js`, `stickervakken.js`, `stickermaker.js`, `stickerkwast.js`, `onderwerp.js` | Stickervellen, de keuze in de chat, eigen stickers maken (knippen, kwast, onderwerp uitknippen). |
| `spelbericht.js`, `spelchat-crypto.js` | Een wolkje in een spel als je een bericht krijgt; versleutelde chat tijdens een spel. |
| `spelafspraak.js` | Kaarten in de chat na een gemiste spel-uitnodiging: 👤 Invite / ⏰ Tijd instellen, en een speltijd voorstellen, bevestigen of aanpassen (`kiesSpeltijd` is de tijdkiezer, `speltijdTekst` maakt "vandaag om 20:00"). Server: `sql/spel-afspraken.sql`, meldingen via `stuur-push` (`spel-tijd`, `spel-afgesproken`, `spel-nu`). |
| `speltijdwidget.js` | Bovenaan Home, vanzelf 15 minuten voor een afgesproken speltijd: aftellen, dan 🎮 Nu spelen (`chat.html?vriend=&speelNu=`) of 👋 Meedoen als je vriend net uitnodigde; een kwartier na de tijd weg. Ook `verseUitnodiging` en `afspraakNu` (gebruikt door de chat, zodat jullie niet allebei een eigen spel starten). |

---

## 6. De basis van de app (op elke pagina)

| Bouwsteen | Wat het doet |
|---|---|
| `supabase.js` | De verbinding met de server (één client; ook zonder internet snel). |
| `taal.js`, `taal-en.js` | `T('Nederlandse zin', { invul })` en de Engelse vertaling. Spellen uit Studio mogen hun Engels ook in `window.FIBRO_EN` zetten. |
| `huisregel.js`, `foutmelder.js` | Eerste script op elke pagina; fouten naar de server (Moderatie > Fouten). |
| `offline.js`, `verbinding.js`, `sessie.js` | Geen internet, server even weg, uitgelogd of alleen een hapering. |
| `service-worker.js`, `kastvullen.js` | Offline werken: elk bestand per `?v=` in de cache, en de cache vooraf vullen. Stickers, speelkaarten en (sinds 11 dec 2026) Geomon-plaatjes en -geluiden met een `?v=` staan in de mediakast (`IS_MEDIA`, `IS_GEOMON`, `isMedia`): één keer downloaden, ook zonder internet. Vervang je een Geomon-plaatje, verhoog dan zijn `?v=`. |
| `meldingen.js`, `meldingen-aan.js`, `pushmeldingen.js`, `pushnamen.js`, `ongelezen.js`, `chat-melding.js` | Buzz en meldingen op de pagina, meldingen aanzetten, pushkeuzes, namen in pushmeldingen, ongelezen tellers. `testMeldingenpaneel` herstelt het pushabonnement en toont op verzoek een lokale proefmelding; het is geen serverbezorgtest. |
| `appslot.js`, `passkey-kluis.js` | App op slot (Face ID, pincode); de sleutel in een passkey-kluis. |
| `herstel-herinnering.js` | **Herstel** (3 dec 2026): `maakNieuweHerstelcode(sb, uid)` (een nieuwe herstelcode met de sleutel op dit toestel, eerst `sleutelPastBij`, dan in `sleutel_kluis`), `codeVak(code, klaar)` (de code met Kopiëren en "Ik heb hem opgeschreven"), `openNieuweHerstelcode(sb, uid)` (☰ > Accountinstellingen) en het kaartje "Zet herstel aan" op Home (`toonHerstelKaart`). Browsertest: `proef389.py`. |
| `balk-vast.js`, `menuschuif.js`, `swipe.js` | De balk onderin, schuiven over het menu, vegen tussen pagina's. |
| `installatie.js`, `beginscherm.js`, `opslag.js`, `toestel.js` | De installatievraag vroeg opvangen; Stekky op mobiel of computer installeren en een icoon plaatsen, opslag beschermen, soort toestel melden. De browser of het besturingssysteem bepaalt of er echt een bureaubladicoon verschijnt. |
| `terugmelden.js`, `rapport.js`, `blokkade.js`, `persoonblok.js` | Fout of idee melden, iemand rapporteren, geblokkeerd account, zelf iemand blokkeren. |

---

## 7. Server (Supabase)

| Bouwsteen | Wat het doet |
|---|---|
| **Patroon voor een RPC** | `security definer`, `set search_path = pg_catalog, pg_temp`, eerst controleren wie je bent (zie `casino_ik` in `sql/casino-tokens.sql`), een tempo-grens per minuut, en `revoke all` op tabellen: alleen de functie mag erin. Herhaalbaar schrijven (`if not exists`, `create or replace`). |
| Edge functions in `supabase/functions/` | `stuur-push` (pushmeldingen), `rss-ophalen` (feeds via de server), `get-turn-credentials` (TURN-pasje), `fediverse` (inloggen bij Mastodon/PeerTube), `wachtwoord-reset`. |
| `supabase/functions/_shared/netwerk.js` | **Gedeeld door edge functions die zelf iets van internet halen** (11 dec 2026): `privéIp(ip)` zegt of een adres bij een eigen netwerk hoort (ook IPv6-vormen als `::ffff:7f00:1`, 6to4 en Teredo). `rss-ophalen` en `fediverse` gebruiken hem; een nieuwe functie die adressen van gebruikers ophaalt ook (en `redirect: "manual"`, elke stap opnieuw controleren). Bij het uitrollen de map `_shared` meesturen. Getest in `tests/security/test-prive-adressen.mjs`. |
| `sql/rechten-ronde3.sql` | **Database strakker en sneller** (11 dec 2026): `pg_temp` achteraan in het `search_path` van alle security definer-functies, geen TRUNCATE/TRIGGER/REFERENCES voor `anon` en `authenticated` (ook niet op nieuwe tabellen), de ongebruikte foto-opslag op slot (5 MB, alleen foto's), indexen bij zes verwijzingen en `(select auth.uid())` in twee leesregels. Onderaan een controle. |
| SQL-bestanden in `sql/` | Elk bestand eenmaal uitvoeren in Supabase. Het overzicht staat in [Alleen voor één onderdeel](#server-sql). |

---

## 8. Stekky Studio en de installeerscripts

| Bouwsteen | Wat het doet |
|---|---|
| `tests/tools/studio-spel-installeer.mjs` | Een spel in de app zetten (zie 1). |
| `tests/tools/studio-kaarten-installeer.mjs` | Een kaartset in de app zetten. |
| `tests/tools/studio-layout-installeer.mjs` | Een widget-layout in de app zetten. |
| `tests/tools/studio-scorebord-installeer.mjs` | De scorebordinstellingen in de app zetten. |
| `tests/tools/studio-installeer.mjs` | Een stickervel in de app zetten. |
| `studio-skin-ui.js`, `studio-skin.js`, `skinwidgets.js`, `tests/tools/studio-skin-installeer.mjs` | **🎨 Skin maken voor een widget** (3 dec 2026): kies de widget (`skinwidgets.js`: radio, muziekspeler), eventueel een prompt voor Gemini (`maakSkinPrompt`), je plaatje, en wijs elk vak aan door er een rechthoek over te slepen (iets ronds wordt vanzelf vierkant). Kleuren, namen (NL en EN), voorbeeld en nakijken in gewone woorden (`valideerSkinBestand`). Geeft `<widget>-<naam>.stekkyskin.json`; het installeerscript zet het plaatje als webp in `<widget>skins/`, de regel in `<widget>skins.js` en de Engelse naam in `taal-en.js`. Een nieuwe widget met skins: een `<widget>skins.js` met `WIDGET`, `VAK_UITLEG` en `KLEUR_UITLEG`, en een regel in `skinwidgets.js`. |
| `studio-knippen.js` | Plaatjes uit één grote plaat knippen (stickers, kaarten). Bruikbaar voor sprites van een platformspel. |
| `studio-geluid.js` | Een geluid opruimen en een kleine mp3 maken. |
| `studio-prompt.js` | Prompts voor Gemini die goed te knippen platen opleveren. |
| `spelmaker.js`, `studio-pakket.js` | De bestandsformaten van Studio (spel, stickerpakket) en het nakijken ervan. |

---

## 9. Tests en gereedschap

| Bouwsteen | Wat het doet |
|---|---|
| `tests/alle-tests.mjs` | Alle Node-tests. |
| `tests/tools/controleer-versies.mjs`, `tests/tools/verhoog-versies.mjs` | Elk veranderd script een nieuw `?v=`: controleren en ophogen (verhoog-versies zet sinds 11 dec 2026 ook overal hetzelfde nummer). |
| `tests/tools/klaar.mjs` | Klaar voor een pull request? Bijgewerkt met main, `?v=` repareren, alle Node-tests, en welke browsertests over jouw bestanden gaan. Met `--browser` draait het die browsertests ook. |
| `tests/tools/installeer-testomgeving.sh` | Zet Node-hulpjes, Playwright en Chrome klaar om alle tests zelf te draaien (Codex: "Setup script"). |
| `.github/workflows/weer-verwachting.yml` + `tests/gen/weer_verwachting.py` | De weerverwachting (vandaag, morgen, overmorgen) uit HARMONIE-AROME van het KNMI, vier keer per dag naar de branch `weer-data` (zie weerwidget.js). Op een claude/codex-branch naar `weer-data-proef`. `python3 tests/gen/weer_verwachting.py --zelftest` rekent een verzonnen dag na. Sleutel: geheim `KNMI_OPENDATA_SLEUTEL`, anders de openbare sleutel van het KNMI. |
| `.github/workflows/versienummers.yml` | Bij een PR uit deze repo: `?v=`-nummers vanzelf repareren, als commit terugzetten en de Tests opnieuw starten. |
| `tests/tools/proefhulp.py` | **Begin hier voor een nieuwe browsertest.** Het webservertje (`BASIS`), `check` en `klaar()`, `wacht`, `browser`/`context`, `nep_supabase(ctx, f)` (al het verkeer naar buiten dicht, Supabase naar jouw functie), `sessie(uid)` en `inloggen(ctx, s)`, `nieuwe_pagina` (vangt paginafouten), `lege_spelpagina` + `start_spel(q, bestand, opties)` (één spel-UI starten, met `'kanaal': [nr, naam]` voor 2 tot 6 spelers en `'solo': 'record:7'` voor arcade), `KANAAL`, `RUST`, `HAND` en `dubbeltik`. Bovenaan de proef: `import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))` en `from proefhulp import *`. Voorbeelden: `proef353.py` (inloggen, nep-Supabase, met 2 en 3 spelers) en `proef356.py` (drie spellen los gestart). |
| `tests/tools/proef*.py` | Browsertests. Nieuwe proeven gebruiken `proefhulp.py`; oudere hebben nog alles zelf (laat ze zo, tenzij je ze toch verandert). Gebruik `pg.wait_for_timeout`, geen `time.sleep`. |
| `tests/tools/browsertests.txt`, `tests/tools/browsertests.py` | De browsertests die op GitHub draaien, in 16 groepjes tegelijk (ongeveer 4 minuten). Een nieuwe proef = een regel erbij. Mislukt een proef, dan draait hij nog één keer; lukt het dan, dan heet hij "wankel" (waarschuwing, maar groen). |
| `tests/tools/sticker_rand.py` | Geeft een sticker (`.webp`) een nieuwe, gladde witte rand: zoekt het plaatje zelf, haalt de oude rafelige rand, grijze schaduw en beige restjes weg en legt er een even brede, ronde rand omheen. `python3 tests/tools/sticker_rand.py in.webp uit.webp [los]` (`los` haalt ook crème/beige weg, zoals bij vel Winter). Gebruikt voor de store-vellen f7 t/m f11 (1 dec 2026). |
| `tests/security/` | **Beveiligingstestset** (11 dec 2026, draait mee in `tests/alle-tests.mjs`): `test-geen-geheimen.mjs` (geen sleutels of wachtwoorden in de openbare repo), `test-huisregel-overal.mjs` (elke pagina een strenge Content-Security-Policy), `test-veilige-code.mjs` (geen `eval`, `document.write` alleen voor het lettertype, `rel="noopener"`, berichten tussen vensters alleen van onszelf, de service worker alleen GET van Stekky zelf), `test-sql-regels.mjs` (RLS bij elke tabel, `search_path` met `pg_temp`, geen gevaarlijke rechten), `test-edge-functions-veilig.mjs` (eigen inlogcontrole, geen SSRF, geen foutteksten terug), `test-workflows-veilig.mjs` (GitHub Actions zonder script injection) en `test-prive-adressen.mjs`. Plus de oudere tests in die map (versleuteling, wachtwoord-reset, push). |
| `tests/prestaties/` | **Snelheidstestset** (11 dec 2026): `test-groottes.mjs` (bovengrens per soort bestand: plaatje 700 KB, script 260 KB, ...) en `test-laden.mjs` (grote bibliotheken pas bij gebruik, hoogstens 110 KB blokkerende scripts per pagina, de service worker geeft scripts meteen uit de kast). In de browser: `proef423.py` (Home, startpagina en Koningsjacht: tijd, megabytes, lange taken). |
| `tests/tools/appbestanden.mjs` | Voor tests die over de hele app gaan: `appBestanden()` (wat op stekky.online komt), `eigenCode()` (zonder bibliotheken van anderen), `gevolgd()`, `lees`, `regelVan`, `BIBLIOTHEKEN`. |
| `tests/gen/naar_webp.py` | Een groot PNG-plaatje naar WebP dat er hetzelfde uitziet (meet het verschil, PSNR). `python3 tests/gen/naar_webp.py plaatje.png`. Gebruikt voor Koningsjacht en de schaakkamer (30 MB naar 3,5 MB). |
| `tests/tools/taalcheck.py` | Heeft elke Nederlandse tekst een Engelse vertaling? |
| `tests/tools/proef46.mjs`, `proef47.mjs`, `proef50.mjs`, `proef77.mjs`, `proef229.mjs`, `proef233.mjs`, `proef235.mjs`, `proef266.mjs`, `proef280.mjs`, `proef300.mjs`, `proef314.mjs` | Node-proeven (vooral de pushfunctie en de server). |

---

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
| Kleine hulpjes: `esc` (html veilig maken), de `T`-terugval, de `UUID`-controle, "wie is ingelogd" (`account()` / `accountId()` uit `sb-...-auth-token`) | In ruim tien bestanden elk | Eén *hulp.js*. |
| Naam van een vriend opzoeken (`vriend_naam_<ik>_<vriend>`) | `spelscores.js`, `scorebordwidget.js`, `casinowidget.js`, `koningsjacht-scores.js`, `neon-raiders-scores.js`, `nieuwbij.js` | Overal `lokaleVriendNaam` (`sync.js`) of één klein hulpje. |

## Wat nog ontbreekt

- **Een platformmotor** (springen, botsen, vijanden, camera, levels uit een bestand) en een leveleditor in Studio. `phaser.min.js` staat al in de app; `studio-knippen.js` kan sprites knippen.
- **De gedeelde *hulp.js*** uit de lijst hierboven.

---

## Alleen voor één onderdeel

Deze bestanden horen bij één spel, pagina of functie. Kijk erin als je aan dat onderdeel werkt; voor iets nieuws zijn ze
meestal niet nodig.

- **De startpagina (login.html, stekky.online):** `startpagina.js` (telefoontjes die door een Home scrollen, de game-demo's, "Nu registreren"; op de Nederlandse pagina heten Dammen, Vier op een rij en Boter-kaas-en-eieren Nederlands via `NL_NAMEN`; op de telefoon staan bovenaan de knoppen "Nu registreren" en "Bekijk Stekky eerst"; de vijf Homes laden pas bij de Profiel Showcase, en in de schuifrij alleen wat bijna in beeld is (`laadHome`)) en `startpagina.css`. De Geomon-radar komt uit `radar-demo.html` (`geomondemo.js`). De chat (`assets/landing/chat-kop/berichten/balk-<nl|en>.webp`) maakt `tests/gen/landing_chat.py` (de echte chat met een verzonnen, echt versleuteld gesprek tussen Sanne en Noor); de video van samen spelen (`assets/landing/samen-<nl|en>.webm/.mp4`) maakt `tests/gen/landing_samen.py` (het echte Four in a Row op twee telefoons via een spelkanaal, `tests/gen/landing-samen.html`, met hun foto in de webcamrondjes; ffmpeg nodig). De plaatjes van de Profiel Showcase (`assets/landing/profiel-<naam>-<nl|en>.webp`) maakt `tests/gen/landing_profielen.py`: de echte Home met vijf verzonnen profielen (Sanne, Daan, Noor, Mila, Sem), met foto's (Gemini, verzonnen mensen) en achtergronden uit `tests/gen/landing-bronnen/` (zie LEESMIJ.md daar). Met een achtergrond is de Home doorzichtig en legt de startpagina de achtergrond eronder (`data-achtergrond`). Andere widgets of uiterlijk? Draai het script opnieuw.
- **Pagina's (Home, profiel, vrienden):** `account.js`, `apk.js`, `eigennaam.js`, `herstel-herinnering.js`, `nieuwbij.js`, `naambouwer.js`, `registratie.js`, `login-sessie.js`, `profile-controls.js`, `profile-unsaved.js`, `timer-melding.js`, `vriendverzoek.js` (uitgeschakeld), `fibro.js` (oud prototype), `setup-shortcuts.js`, `shortcut-folder-store.js`, `device-shortcuts.js`, `foutgroepen.js` (Moderatie).
- **Geomon Arena** (vechten en ruilen met een vriend, fase 5 van Geomon): `geomonarena-ui.js`, `geomonarena.js` (de computer). v6 (9 dec 2026): Marcels arena als achtergrond (`.gar-achter` op het hele spel, `data-gebied=arena` op het gevechtsveld) en gevechtsmuziek tijdens het vechten (`assets/geomon/arena-gevecht.mp3`, deuntje `geomonarena` via `titelmuziek.js`, gemaakt door `tests/gen/geomon_arenamuziek.py`). Dezelfde muziek speelt bij een wilde geomon (deuntje `geomon` in `titelmuziek.js` heeft hem als `bestand`). v9 (11 dec 2026): bij 2 tegen 2 springt de aanvaller naar zijn doelwit (`dubbelSprong`, `dubbelAnim` uit `geomonwidget.js`, ook in de widget) en een verslagen geomon blijft weg (`.uit`). v8 (11 dec 2026): kies het veld bij Vechten (`ARENA_VELDEN`, `arenaVeld`, actie `veld`; neon, stadion, ruïne, canyon, stadspark; de eerste arena is weg; `assets/geomon/arena-*.webp`).
- **Widgets:** `geomonwidget.js` (de widget 🥚 Geomon), `mastodon.js`, `muziekwidget.js`, `peertube.js`, `fediverse.js`, `quiz.js`, `radio.js`, `radioskins.js`.
- **Chat en groep:** `chat-onlinegolf.js`, `groepenlijst.js`, `chess-layout.js`.
- **Stekky Studio (schermen):** `studio-ui.js`, `studio-kaarten-ui.js`, `studio-layout-ui.js`, `studio-scorebord-ui.js`, `studio-spel-ui.js`, `studio-pakketten.js`.
- **Tic-Tac-Toe, Four in a Row, Invaders:** `bke-ui.js`, `vieroprij-ui.js`, `invaders-ui.js`.
- **Pesten, Toepen, Black Jack, Eenendertigen:** `pesten-ui.js`, `toepen-ui.js`, `eenentwintigen-ui.js`, `eenendertigen-ui.js`.
- **Poker en Video Poker:** `pokertexasholdem-ui.js`, `videopoker-ui.js`.
- **Hoger of lager en de Fruitautomaat:** `hogerlager.js`, `hogerlager-ui.js`, `fruitautomaat-ui.js` (allebei ook als wachtspelletje: `maakHogerLager`, `maakFruitautomaat`). De Fruitautomaat heeft skins (`SKINS` in `fruitautomaat-ui.js`, plaatjes in `assets/fruitautomaat/`): een plaatje zonder tekst plus per vak (rollen, saldo, fiches, knoppen) waar het staat, in pixels van dat plaatje; de app zet de teksten erop.
- **Koningsjacht:** `koningsjacht-ui.js`, `koningsjacht-bier.js`, `koningsjacht-eindscene.js`, `koningsjacht-geluid.js`, `koningsjacht-kaarsen.js`, `koningsjacht-scene.js`, `koningsjacht-score-partij.js`, `koningsjacht-scoreboard.js`, `koningsjacht-scores.js`.
- **Schaken:** `schaak.js`, `schaken-ui.js`, `schaken-drie-ui.js`, `schaak-drie.js`, `schaak-drie-artwork.js`, `schaak-hint-hold.js`, `schaak-hint-uitleg.js`, `schaak-hint-weergave.js`, `schaak-paard-hold.js`, `schaak-paardroutes.js`, `schaak-paardroutes-ui.js`, `schaak-stukken.js`, `schaak-taal.js`, `schaak-taal-en.js`, `schaak-tafelklap.js`, `schaak-testmodus.js`, `schaak-ultra.js`, `schaak-ultra-focus.js`, `schaak-ultra-historie.js`, `schaak-ultra-lichess.js`, `schaak-ultra-swipe.js`, `schaak-wallpaper.js`, `schaak-wallpaper-depth.js`.
- **Dammen:** `dammen.js`, `dammen-ui.js`, `dammen-computer.js`, `dammen-geluid.js`, `dam-bot.js`.
- **Arcade:** `blockit-ui.js`, `blockit-computer.js`, `flappy-ui.js`, `flappy-geluid.js`, `pong-ui.js`, `neopaddle.js`, `neopaddle-levels.js`, `swarm-ui.js`, `ecto-ui.js` (Ghost Tag), `runner-gunner-ui.js`, `twin-snakes-ui.js`, `neon-raiders-ui.js`, `neon-raiders-input.js`, `neon-raiders-scores.js`, `neon-raiders-verder.js`.
- **Bibliotheken van anderen (niet aanpassen):** `supabase-lib.js`, `phaser.min.js`, `lame.min.js`, `qrcode.min.js`, `mediabunny.js` (zie `BIBLIOTHEKEN.txt`).
- **Gegenereerd (niet met de hand):** `titelstijl.js` (tests/gen/maak_titelstijl.py), `scoreborden.js`, `studio-kaarten.js`, `studio-layouts.js`, `studio-pakketten.js`, `studio-spellen.js` (de installeerscripts).

### Server (SQL)
Elk bestand in `sql/` hoort bij één onderdeel; de naam zegt waarbij.

- **Account en privacy:** `account-verwijderen.sql`, `mijn-gegevens-likes.sql`, `mijn-gegevens-postbus.sql`, `minimumleeftijd.sql`, `registratie-schakelaar.sql`, `passkey-kluis.sql`, `taal.sql`, `toon-online.sql`, `profielen-publiek-dicht.sql`, `profielrechten.sql`, `profielvelden.sql`, `profiel-versie.sql`, `profiel-post.sql`, `profiel-likes.sql`, `profiel-via-vrienden.sql`, `foto-etiketten.sql`.
- **Vrienden en blokkeren:** `vriendschap-rechten.sql`, `vriendverzoek-groep.sql`, `vriendverzoek-push.sql`, `uitnodiger-foto.sql`, `uitnodigingen-grens.sql`, `blokkeren.sql`, `blokkade-melding.sql`, `geblokkeerd-regels.sql`, `persoonlijk-blokkeren.sql`, `persoonlijk-blokkeren-2.sql`, `persoonlijk-blokkeren-3.sql`.
- **Chat en groep:** `berichten-bewaren.sql`, `berichten-verwijderen.sql`, `belregels.sql`, `gelezen-vinkjes.sql`, `ongelezen.sql`, `chat-melding-teller.sql`, `groepen.sql`, `groep-extra.sql`, `groep-geblokkeerd.sql`, `groep-onbekenden.sql`, `realtime-kanalen.sql`, `poll.sql`, `sharednotes.sql`.
- **Meldingen:** `pushmeldingen.sql`, `push-vanaf-server.sql`, `contact-push.sql`.
- **Spellen en Store:** `spel-scores.sql`, `spel-afspraken.sql` (speltijd afspreken, melding op de tijd), `koningsjacht-scores.sql`, `neon-raiders-scores.sql`, `schaken-drie-spelers.sql`, `casino-tokens.sql`, `videopoker.sql`, `casino-volwassen.sql`, `stekky-store.sql`, `stekky-store-iedereen.sql`.
- **Beheer en veiligheid:** `foutmeldingen.sql`, `terugmeldingen.sql`, `controle-alles.sql`, `database-groei.sql`, `fibro-plus-afschermen.sql`, `functies-afgeschermd.sql`, `rechten-ronde2.sql`, `rechten-ronde3.sql`.
