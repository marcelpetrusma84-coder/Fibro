# Blauwdruk: Geomon

*Gemaakt op 4 december 2026. Geomon is het GPS-spel in Stekky: je verzorgt een geomon, loopt naar buiten, volgt signalen op de radar en vindt wilde geomon, kisten, nesten, geneeskrachtige kruiden en (in de stad) zorgkoffers. Deze blauwdruk laat zien hoe de onderdelen in elkaar passen. Wat elk bestand precies kan, staat in [BOUWSTENEN.md](BOUWSTENEN.md) (hoofdstuk 3) en in het begin van elk bestand.*

## 1. Het spel in één rondje (de gameplay loop)

```
  verzorgen (Home)  ──►  radar aan, naar buiten  ──►  signaal kiezen en volgen (koud → warm)
        ▲                                                        │
        │                                              binnen 40 m: je bent er
        │                                                        ▼
  munten, eten, spullen  ◄──  winnen / vangen / kist open  ◄──  geomon, kist of nest
  (automaten, tas)              (gevecht, vlees, buit, ei)
```

- **Verzorgen:** Buik, Blij en Schoon zakken met de tijd. Een week een lege buik = je geomon overlijdt (geest op het kerkhof).
- **Lopen:** elke meter telt voor munten. De radar laat 2 tot 4 signalen zien op 60 tot 100 m (zwak of zeldzaam tot 200 m).
- **Ontmoeting:** een wilde geomon (soms met een kist ernaast), een kist alleen, of een nest met een ei. In het groen geneeskrachtige kruiden, in de stad een zorgkoffer bij een gebouw (geneesmiddelen).
- **Vangen (12 dec 2026):** een kartonnen doos valt op de wilde geomon (plof, stofwolk, wiebelen). Gelukt: klik, en de doos blijft dicht (geen digitaliseren meer). Te sterk: hij gooit de doos weg (`geomondoos.js`).
- **Het begin (15 dec 2026):** geen geomon (nog niet, of ze zijn overleden)? Dr. Geo vraagt je een geomon-ei te zoeken voor zijn onderzoek (🔊 voorlezen). Met de radar aan ligt er een nest vlak bij je. Het ei vang je altijd; het heeft eigen zwakke aanvallen, hoeft niet verzorgd te worden en komt uit als je ermee loopt: het eerste na 300 m, een ei uit een nest (je tas) na 1 km; een gewonnen gevecht telt als 50 m. Wat eruit komt is een verrassing. Het oude beginscherm met eieren is weg.
- **De soorten (15 dec 2026):** haan (platteland), kikker (water), beer (bos), schildpad (water, evolueert), draak (platteland), stekelwasbeer (stad), kusvis (water) en de zeldzame Yogi (overal).
- **Dr. Geo (12 dec 2026):** de laatste pagina van de widget (na je team en de opslag-doos): 📖 Geopedia (welke soorten je ving en zag), 💡 Handige tips en 👥 Samen spelen (samen lopen, Geomon Arena).
- **Belonen:** winnen geeft ervaring en vlees (welk vlees hangt af van het type), vangen geeft een nieuwe geomon, een kist geeft buit, een ei broedt uit.
- **Uitgeven:** munten bij de automaten (bij supermarkt, drogist, tankstation, of een wilde automaat), voor eten en zorgspullen. Staan er meer bij elkaar, dan kies je er een uit een lijstje; kopen kan ook vanaf de radar als je ervoor staat.
- **Samen:** Geomon Arena: vechten en ruilen met een vriend, of oefenen tegen de computer. In de Arena kun je niet levelen (geen ervaring, 13 dec 2026); de winnaar krijgt alleen munten.
- **Moe** (14 dec 2026): een vijfde balkje (paars; vol = moe). Vrij wordt hij langzaam moe, in zijn hok slaapt hij bij; spelen, penalty, oefenen en vechten maken moe. Vanaf 75 is hij moe (zwakker in een gevecht).
- **Slapen** (14 dec 2026): is hij moe, dan slaapt hij: je ziet zijn rug, hij staat stil (ook de kip zweeft dan niet), Z's bij zijn hoofd, en hij snurkt (af en toe vanzelf, en als je op hem tikt).
- **Tekeningetjes bij zijn hoofd** (14 dec 2026): alleen ✨ blij en 💤 moe (ook als hij in zijn hok slaapt) (geomonsymbool.js).
- **Dr. Geo praat** (14 dec 2026): bij Handige tips leest hij met 🔊 Lees voor zijn groet en alle tips voor (of één tip met 🔊), met een rustige, wat lage mannenstem van het toestel (voorlezer.js).
- **Spelen** (14 dec 2026): 🎾 Spelen in het wolkje = penalty's schieten in de woonkamer of de achtertuin, of ⚔️ Oefengevecht (twee van je eigen geomon, in het park; overal te kiezen). Jij schiet vijf keer links, midden of rechts; je geomon duikt zelf. Geen ervaring; wel blijer en wat hongeriger, en in de achtertuin nog blijer maar ook viezer.
- **Oefenen** (11 dec 2026): in een park of de stad via de radar (⚔️ Oefenen), en sinds 14 dec 2026 overal via 🎾 Spelen (dan in het park) twee van je eigen geomon tegen elkaar. Geen ervaring, munten of schade; wel blijer, hongeriger en viezer. In een park vecht je op Marcels stadspark.

## 2. De onderdelen (wie praat met wie)

```
                         geomonwidget.js  (de widget 🥚 op Home: alles wat je ziet en tikt)
                                │
     ┌──────────────┬───────────┼───────────────┬──────────────────┬───────────────┐
     ▼              ▼           ▼               ▼                  ▼               ▼
 geomon.js    geomonradar.js  geomonsignalen.js  geomonradarscherm.js  geomongevecht.js  geomonkist.js
                                                 (+ geomonsfeer.js:
                                                  leven, licht, weer)
 (stand,      (GPS aan,       (signalen rond     (het radarscherm:     (gevechten,       (kisten en
 verzorgen,   meters tellen)  je, warm/koud)     getekende wereld,     kist-acties,      buit)
 tas, munten,                       │            markers, draait mee)  vlees)
 automaten)                         ▼                  │
                              geomonwereld.js  ◄───────┘
                              (de kaart in tegels: gebied, veilig, wegen, parken, gebouwen,
                               winkels, kerkhoven)
                                    ▲
                              geomongebied.js, geomonwinkels.js (oudere kaartjes en wilde automaten)

 geomonarena-ui.js + geomonarena.js   (Geomon Arena: met een vriend, of tegen de computer)
```

| Bestand | Rol | Heeft het scherm nodig? |
|---|---|---|
| `geomon.js` | De stand van je geomon, verzorgen, munten, tas, spullen (`ITEMS`), automaten, vangen, ruilen, overlijden, opslaan | Nee |
| `geomongevecht.js` | Gevechten: waarden, aanvallen, types, verdedigen (ook de wilde: `computerVerdedigt`), wisselen, vangkans; de kist als tegenstander (`KIST_ACTIES`: slaan, gooien, schudden, trekken); vlees (`vleesVan`) | Nee |
| `geomonkist.js` | De vier kisten, hun plaatjes (dicht, open, onderweg) en de buit | Nee |
| `geomonsignalen.js` | Signalen maken, bijwerken, raak, warmte, richting, windstreek, hint | Nee |
| `geomonwereld.js` | De kaart: haalt alleen de tegels op waar je bent, bewaart ze op de telefoon | Nee |
| `geomonradar.js` | De GPS aanzetten en meters tellen (met filters voor stilstaan en de auto) | Nee |
| `geomonradarscherm.js` | Het radarscherm over de hele app: getekende spelwereld (tegels, daken met pannen, asfalt, tuinen, kades), markers, paneel (ook een automaat kiezen), meedraaien; tekent alleen opnieuw als je echt verder bent, lichte stand voor zwakke telefoons | Ja |
| `geomonmediteer.js` | Yogi mediteert: zweeft met zijn ogen dicht, landt soms en spiekt met één oog | Ja |
| `geomonsfeer.js` | De bewegende laag op de radar: vogels, eendjes, vlinders, wolken; dag en nacht naar de zon; het echte weer (KNMI, dichtstbijzijnde station); hooguit 30 beelden per seconde, zuiniger als de telefoon het zwaar heeft | Ja |
| `geomonwidget.js` | De widget en alle schermen (verblijf, gevecht, kist, automaat, ei) | Ja |
| `geomonarena-ui.js`, `geomonarena.js` | Geomon Arena (spel in de chat) en de computerspeler | Ja / Nee |

**Vuistregel:** de rekenregels zitten in bestanden zonder scherm (die kun je met `node` testen); `geomonwidget.js` en `geomonradarscherm.js` tekenen alleen en roepen die regels aan.

## 3. De kaart: van OpenStreetMap naar je telefoon

```
 OpenStreetMap (Benelux)  ──►  tests/gen/geomon_gebieden.py  ──►  assets/geomon/kaart/
                               (GitHub Action "Geomon-gebieden")     index.json
                                                                     <ti>_<tj>.bin.gz + .json   gebied + plekken, tegel ~20 km
                                                                     wegen/...bin.gz             wegen en parken, tegel ~5 km
                                                                     gebouwen/...bin.gz          gebouwen, tegel ~2 km
```

- **Opnieuw maken:** de Action draait vanzelf als `geomon_gebieden.py` verandert op een `claude/...`-branch, en zet de nieuwe tegels op die branch. Een paar keer per jaar verversen is genoeg.
- **Op de telefoon:** `maakWereld()` haalt alleen de tegels rond je op en bewaart ze (Cache API). `index.json` kijkt hij hoogstens één keer per dag na. Een tegel wordt alleen opnieuw opgehaald als zijn code in `index.json` veranderd is.
- **Privacy:** je locatie gaat nergens heen; de telefoon rekent alles zelf uit.
- **Grootte (dec 2026):** alles samen ongeveer 120 MB op de server; een speler haalt maar een paar tegels op (meestal minder dan 1 MB).
- **Licentie:** © OpenStreetMap-bijdragers (ODbL). Commercieel mag, met naamsvermelding (`OSM_LINK` onderaan de radar, de Store-uitleg en `over.html#kaart`). Gemaakte kaarttegels vallen onder dezelfde licentie.
- **Veilig:** signalen komen nooit in het water, op drukke wegen, spoor, industrie, kazernes of vliegvelden (`wereld.veilig`).

## 4. Zo voeg je iets toe

**Een nieuwe geomon-soort**
1. `geomon.js`: een regel in `SOORTEN` (id, naam, naamEn, gebied, kleur, plaatje) en het plaatje `assets/geomon/<id>.webp`.
   Heb je een plaatje met vier houdingen (achter, voor, verdedigen, gewond)? Maak de plaatjes met
   `python3 tests/gen/geomon_houdingen.py <plaatje> <id>` en zet ze in `houdingen` (net als de haan, de beer, de kikker en Yogi). Witte kleren of een gekleurde achtergrond? Zet de id in `VULLEN` (dan wordt de achtergrond van buitenaf ingekleurd). Het script vindt de vier vakjes zelf; alleen een soort met een regel in `VLEUGELS` flappert met zijn vleugels. `zweeft: true` laat
   hem zweven als een ballonnetje (`zweeftIn: ['voor', 'achter']`: alleen in die houdingen). Zeldzaam? `zeldzaam: true` en
   `gebied: 'overal'` (zoals Yogi: zie `kiesOntmoeting`); `mediteert: true` met een plaatje `spiek` laat hem landen en spieken. In het gevecht zie je je eigen geomon van achteren en de tegenstander van voren.
2. `geomongevecht.js`: waarden in `BASIS`, aanvallen in `AANVALLEN`, het type in `TYPE_VAN` (en zo nodig `VLEES_VAN_TYPE`).
   Kan hij evolueren? Zet `evolueert: { naar, level }` bij de eerste vorm en `van` bij de volgende (zoals de schildpad:
   Schildvuist op level 16, Schildridder op 32). Een geëvolueerde vorm kom je niet als eerste geomon of uit een ei tegen;
   een wilde op een hoog level is meteen de sterkere vorm (`vormOpLevel`). Na het gevecht zie je hem veranderen. Een
   grijze of beige achtergrond met een verloop? Zet de id in `KLEUR` in `geomon_houdingen.py`.
3. Engelse teksten in `taal-en.js`; tests in `tests/ui/test-geomon*.mjs`.

**Een nieuwe kist**
1. `geomonkist.js`: een regel in `KISTEN`, het gebied waar hij voorkomt in `kiesKist`, en vier plaatjes: `kist-<id>.webp`, `-open`, `-onderweg`, `-onderweg-open`.
2. Buit aanpassen in `buit()`; test in `tests/ui/test-geomon-kist.mjs`.

**Een nieuw spul (eten, zorg, zeldzaam, vlees)**
1. `geomon.js`: een regel in `ITEMS` (wat het doet, prijs, eventueel `plaatje`).
2. Verkoopt een automaat het? Zet het in `AUTOMATEN`. Is het buit? In `geomonkist.js`.

**Een nieuw soort signaal of marker**
1. `geomonsignalen.js`: de kans in `KANS` en een `hint`.
2. `geomonradarscherm.js`: een marker `assets/geomon/marker-<soort>.webp` (via `markerAdres`).
3. `geomonwidget.js`: wat er gebeurt als je er bent (`signaalRaak`).

**Iets nieuws in de sfeer (een dier, een soort weer, een lichtje)**
1. `geomonsfeer.js`: in `vulAan` hoeveel er zijn (en wanneer: dag of nacht, droog of nat), in `teken` hoe het beweegt.
2. Heeft het een plek nodig (zoals eendjes op het water)? Geef die mee in `plekken` aan het eind van `tekenWereld`.
3. Een stukje in `proef402` (de laag geeft `data-leven`, `data-weer` en `data-dagdeel`).

**Het uiterlijk van de wereld (tegels en daken)**
1. Naadloze structuren staan in `assets/geomon/wereld/` (256 x 256): `TEGEL` (welk plaatje bij welk gebied) en `TEGEL_M` (hoeveel meter één tegel is) in `geomonradarscherm.js`.
2. Daken tekent `tekenDak` zelf (schilddak met `pannenPatroon`); de stad wordt tuin of plein (klinkers) naar hoe vol het daar staat.
3. Laden de plaatjes niet, dan tekent de radar zoals vroeger (`tegelsKlaar()`). Test: `proef401`.

**Iets nieuws op de kaart (bijvoorbeeld bankjes of speeltuinen)**
1. `tests/gen/geomon_gebieden.py`: uit OpenStreetMap halen en in een tegel zetten (kijk hoe `Wegen` en `Gebouwen` het doen).
2. `geomonwereld.js`: inlezen; `geomonradarscherm.js`: tekenen in `tekenWereld`.
3. Een kleine proefkaart in `tests/fixtures/geomon-wegen/` en een test in `tests/ui/test-geomon-wegen.mjs`.
4. Let op de grootte: kleine tegels, alleen wat de speler echt ziet.

## 5. Testen

- **Zonder scherm (node):** `tests/ui/test-geomon.mjs`, `-gevecht`, `-kist`, `-vlees`, `-signalen`, `-wereld`, `-wegen`, `-radar`, `-automaten`, `-overlijden`, `-arena`, `-sfeer`.
- **In de browser:** `proef369` tot en met `proef402` (zie `tests/tools/browsertests.txt`). Ze gebruiken een nagemaakte GPS (`window.__gps(lat, lon, nauwkeurigheid, tijd)`) en een kleine testkaart (`geomon_testkaart` in `proefhulp.py`). Het kompas doe je na met een `deviceorientationabsolute`-event (zie `proef394`).
- **Testknoppen in de app:** met `fibro_geomon_kist` in localStorage (`altijd` of `naast`) verschijnen 🧰 en ⚔️🧰, om meteen een kist te krijgen.

## 6. Vaste getallen (om aan te draaien)

| Wat | Waar | Nu |
|---|---|---|
| Afstand van een signaal | `geomonsignalen.js` `MIN`/`MAX`, zwak `ZWAK_*` | 60-100 m, zwak 120-200 m |
| Je bent er (kist, nest, kruiden, zorgkoffer) / bij een wilde geomon | `RAAK` / `RAAK_GEOMON` | 40 m / 15 m (je moet echt bij de pootafdruk staan) |
| Aantal signalen | `AANTAL` / `MAX_AANTAL` | 3 / 4 |
| Kans op kist / nest / kruiden / zorgkoffer / zwak signaal | `KANS` | 14% / 3% / 12% (alleen in het groen) / 12% (alleen in de stad, bij een gebouw) / 10% |
| Wat in een zorgkoffer zit | `geomonkist.js` `KOFFER` | 2 geneesmiddelen, 35% een geneespil (leven +50), 5% een wonderdrank |
| Wat kruiden doen | `geomon.js` `ITEMS.kruiden.doet` | leven +40 |
| Bereik van de radar | `geomonradarscherm.js` `BEREIK` | 125 m |
| Het weer opnieuw ophalen / verste KNMI-station | `weerwidget.js` `VERS_MS` / `geomonsfeer.js` `MAX_KM` | 10 minuten / 50 km |
| Beelden per seconde van de bewegende laag | `geomonsfeer.js` `BEELD_MS` | hooguit 30 |
| Tuin of plein in de stad | `tekenWereld` (deel van de grond dat gebouw is) | meer dan 42% = plein (klinkers) |
| Kist naast een wilde geomon | `geomonkist.js` `KIST_NAAST_KANS` | 1 op 10 |
| Beurten voor een kist | `KIST_BEURTEN` | 8 |
| Kist open te maken onder | `geomongevecht.js` `OPEN_GRENS` | 20% van de balk |
| Overlijden na lege buik | `geomon.js` `STERF_NA_UREN` | 168 uur (een week) |
| Evolueren (de schildpad) | `geomon.js` `SOORTEN[].evolueert` | Schildvuist op level 16, Schildridder op level 32 |
| Moe: per uur vrij / in het hok / moe vanaf / na een gevecht | `geomon.js` `MOE_PER_UUR` / `MOE_GRENS` / `MOE_NA_GEVECHT` | +2 / -10 / 75 / +3 (spelen +4, penalty +4 of +6, oefenen +6) |
| Penalty: wat het doet per plek | `geomon.js` `PENALTY_PLEKKEN` | woonkamer blij +15, buik -3, moe +4 / achtertuin blij +25, buik -4, schoon -8, moe +6 |
| Oefenen: wat het doet / waar / te veel honger onder | `geomon.js` `OEFEN` / `OEFEN_GEBIEDEN` / `OEFEN_MIN_BUIK` | blij +15, buik -5, schoon -5, moe +6 / park en stad / buik 15 |
| Zakken per uur (vrij; in het hok de helft) / verliezen | `ZAKT_PER_UUR` / `BLIJ_NA_VERLIES` | buik 2,5, blij 2, schoon 1,5 (14 dec 2026: de balans; vol tot honger ~30 uur vrij, ~60 uur in het hok) / blij -8 |
| Meters Buik, Blij, Schoon / maximaal level / tas | `MAX` / `MAX_LEVEL` / `MAX_IN_TAS` | 100 / 50 / 99 |

## 7. Ideeën voor later (nog niet gebouwd)

- Een echte iPhone-app (App Store) zodat de iPhone de kompastoestemming voor altijd onthoudt.
- De kaart op een eigen opslag (bijvoorbeeld Cloudflare R2) als er veel spelers komen.
- Meer op de kaart: speeltuinen, bankjes, uitkijkpunten als plekken voor nesten of automaten.
