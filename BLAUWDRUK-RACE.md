# Blauwdruk: een racespel in 3D

*28 december 2026 (Marcel). Gemaakt uit **HexGP** (25 tot 28 dec 2026), dat begon als het open-source spel HexGL. Lees ook
[BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md) (wat elk arcadespel nodig heeft) en
[BLAUWDRUK-OVERNEMEN.md](BLAUWDRUK-OVERNEMEN.md) (de licentie en de bron).*

## In het kort

Een race = een **lijn** over de baan. Bijna alles rekent met die lijn: wie voorop ligt, waar de computer heen stuurt, waar
de power-ups liggen, waar je terugkomt na een ontploffing en hoe lang de klok loopt. Heb je de lijn, dan werkt de rest.

| Bestand | Wat het doet | Opnieuw te gebruiken? |
|---|---|---|
| `hexgl.js` | Alle rekenregels zonder scherm: punten, medailles, de dagelijkse uitdaging, power-ups, plaats in de race, garage, spookritten, spelsoorten | Ja, grotendeels los van 3D |
| `hexgl-banen.js` | De banen als een rijtje punten: `BANEN`, `zetBaan`, `LIJN`, `maakLijn`, `maakKaart`, `tempoFactor` | Ja |
| `hexgl-biomen.js` | Hoe een baan eruitziet, helemaal in code getekend: weg, randen, grond, bomen, lucht, sneeuw | Ja, met Three.js |
| `hexgl-blikvangers.js` | De grote blikvangers en de trucs: rotsboog, windringen, tempelpoort, lavafonteinen, tunnel onder water, magneettunnel | Ja, met Three.js |
| `hexgl-vormen.js` | Loopings, buizen, halve pijpen, kombochten, ringen en laadstroken | Ja, het rekendeel ook zonder Three.js |
| `hexgl-race.js` | Computerschepen, power-ups, raketten, mijnen en de schepen van vrienden | Ja |
| `hexgl-herstart.js` | Ontploffen en even later terug op de baan | Ja |
| `hexgl-spook.js` | Je rit opnemen en als spookschip laten meerijden | Ja |
| `hexgl-lak.js`, `hexgl-schepen.js` | Kleur, sticker en andere 3D-schepen | Bij een spel met schepen |
| `hexgl-neon.js` | De look Neon nacht en de effecten (lichtspoor, vonken, wijder beeld bij een boost) | Als voorbeeld |
| `hexgl-beeld.js` | Het eindbeeld: hoe scherp, de gloed van het neon, kleur per baan (`SFEER`), snelheidsvervaging, motorlicht op de weg | Ja, met Three.js |
| `hexgl-ui.js` | Alle schermen, laden, pauze, samen spelen | Als voorbeeld |
| `hexgl-baan.js` | De lijn van Neonstad, gemaakt uit een plaatje met `tests/gen/hexgl_baan.py` | Nee |
| `vendor/hexgl/` | De motor: Three.js (een oude versie, r50), de natuurkunde van het schip, de camera. Wat Stekky veranderde staat in `vendor/hexgl/LEESMIJ.txt` | Ja |

## Een nieuwe baan toevoegen aan HexGP

1. **De vorm** (`hexgl-banen.js`, `BANEN`): een regel met
   - `punten`: van boven gezien, `[x, z]` tussen -2700 en 2700, minstens een stuk of vijftien. Het eerste punt is de start;
     het tweede heeft dezelfde x en een grotere z. De baan sluit zichzelf en wordt vanzelf rond gemaakt.
   - `half`: de halve breedte. Neonstad is 40, de brede banen 82 tot 96.
   - `hoog`: heuvels, `[hoogte, hoe vaak per ronde, verschuiving]`. Vlak bij de start is het altijd vlak.
   - `boost`: waar de versnellingsstroken liggen (0 tot 1 = deel van de ronde).
   - `par`: hoe lang een nette ronde duurt `[Rustig, Snel]`, in ms. Vul eerst iets in; stap 5 meet het.
2. **Het landschap** (`hexgl-biomen.js`), alles met hetzelfde id: de kleuren in `BIOMEN`, wat er langs de weg staat in
   `PLANTEN`, bijzondere plekken in `PLEK`, en de heuvels eromheen in `wild`. Een nieuw soort boom of rots komt in `DINGEN`.
3. **De teksten:** de naam en de uitleg ook in het Engels in `hexgl-ui.js`.
4. **De vorm nakijken:** `node tests/hexgl/test-hexgl-banen.mjs`. Hij zegt het als een bocht te scherp is, de baan te dicht
   langs zichzelf komt, te steil is of niet op de kaart past. (Pas ook het aantal banen in die test aan.)
5. **Rijden:** zet het id in `tests/tools/proef519.py` (bij de lijst van het menu en bij de banen die hij rijdt). Die rijdt een ronde, vliegt in alle richtingen tegen de rand en zegt
   hoeveel ms een ronde kost: dat is `par` voor Rustig. Snel is bij de brede banen ongeveer 0,74 keer zo lang.

**Een brug of kruising kan niet:** de kaart kent per plek maar één hoogte. Een looping of een buis kan wel: het spel rekent
dan door op de platte kaart en `hexgl-vormen.js` buigt de weg, het schip en de camera (zie hieronder).

## Trucs en blikvangers (29 december 2026)

Allemaal los te kiezen, als een regel bij de baan in `BANEN` (`hexgl-banen.js`):

| Truc | Regel | Wat het doet |
|---|---|---|
| Schuine bochten | `kantel: 0.17` | hoe scherper de bocht, hoe schuiner; vanzelf vlak bij de start en een splitsing |
| Splitsing | `zijweg: { van, tot, half, rek, boost }` | een tweede, smallere weg. Hij moet ongeveer even lang zijn als de hoofdweg; de computer rijdt de hoofdweg |
| Sprong | `sprong: { op, lang, hoog, gat }` | een schans en een stuk zonder wegdek. Je haalt hem altijd |
| Tunnel onder water | `duik: { op, lang, diep }` | alleen bij Koraalbaai (de zee en het glas staan in `hexgl-biomen.js` en `hexgl-blikvangers.js`) |
| Zijwind | `wind: { van, tot, kracht, ringen }` | duwt je opzij tussen de ringen |
| Lavafonteinen | `geisers: [ … ]` | door de ring vliegen als hij spuit = een duw |
| Ringen | `poorten: [ … ]` | door de ring vliegen = altijd een duw (Ruimtedok) |
| Vormen | `vormen: [{ soort, van, tot }]` | `looping`, `buis`, `pijp` of `kom`, van en tot in punten van de lijn |
| Kleine schans | `schansen: [{ op, lang, hoog, gat }]` | zoals de sprong, maar zonder kloof; op in punten van de lijn |
| Mikringen | `hoepels: [{ bij, opzij, zweef }]` | een gele ring naast het midden: raak je hem, dan krijg je een duw |
| Laadstrook | `laad: [{ van, tot, opzij }]` | een groene strook die je schild oplaadt |

- **Vormen (29 december 2026):** een looping heeft een bijna recht stuk van ongeveer 30 punten nodig, een buis of halve pijp 35 tot 40,
  een kombocht precies de lengte van een scherpe bocht (steeds dezelfde kant op). Niet op een splitsing, sprong, duik of versnelling.
  De magneet stuurt de bocht mee, dus computerschepen remmen er niet. In een dichte buis is er geen rand: wie over het plafond
  gaat, komt op de kaart aan de andere kant terug. Zet je iets in de wereld neer dat op de weg ligt, reken de plek dan om met
  `vormenVan(id).plek(x, y, z)`; een schip dat je zelf tekent zet je neer met `buigMee` (`hexgl-race.js`).
- **Huiden (29 december 2026):** wegdek, rots, ijs, sneeuw, lava, tempelsteen, koraal en de rest zijn naadloze plaatjes die Marcel
  zelf maakte (`vendor/hexgl/textures.banen/`). Per baan één vel van 2 bij 2: linksboven het wegdek, daarna drie texturen.
  `tests/gen/hexgp_texturen.py` knipt de vellen en maakt ze naadloos; vuur, aarde en menuplaatjes komen uit `hexgp_huiden.py`.
  Een baan pakt vanzelf `weg-<baan>`; `'dok=maanwand'` in `BIOMEN` geeft een vorm een ander plaatje op die baan. Een vorm krijgt er een met
  `g.met('rots')`, en `g.glas()` geeft een doorzichtig deel. Een huid is altijd 512 bij 512: een iPhone herhaalt een ander formaat niet.
- **Reclameborden (29 december 2026):** `hexgl-reclame.js`. Per baan een plaatje van 2 bij 4 borden met verzonnen merken
  (Marcel, Gemini; `tests/gen/hexgp_reclame.py` knipt ze). Het spel zoekt zelf plekken naast de weg waar je het bord goed ziet
  aankomen. Bestaat een naam echt, zet hem dan bij `sla`: dan hangt dat bord er niet.
- **Vering en hoge heuvels (30 december 2026):** zet `golven: [[punt, hoogte], …]` in een baan (alle negen hebben het) en de baan krijgt hoge
  heuvels, zwaartekracht, vering en een losse camera (`hexgl-veer.js`, `ShipControls.veren`, `CameraChase.losser`). Vuistregels:
  steilste hoek = 1,57 × hoogteverschil ÷ (punten × 40), dus 30 graden is ongeveer 14,7 hoogte per punt; korte bulten van 8 punten en 100 hoog laten je
  vliegen. Houd het vlak bij de start, een looping, een buis en een halve pijp. Vlak ook bij een splitsing, schans, sprong
  en duik. Bergaf ga je harder en bergop zachter; stel per baan `veer: { omlaag }` zo af dat de rondetijd bij `par` blijft
  (`proef532` controleert dat). `zwaar` is de zwaartekracht: op de maan de helft, dus daar zweef je lang.
- **Hologrammen (29 december 2026):** `hexgl-hologram.js`, op Neonstad (alleen Neon nacht), Ruimtedok, Maanbasis en Marskloof. Vier
  plaatjes per baan op een zwarte achtergrond (Marcel, Gemini; `tests/gen/hexgp_holo.py`). Zwart is doorzichtig, want het licht telt op.
  Tegen een lichte lucht (Marskloof) wordt dat wit: zet daar `gewoon: true` en maak het plaatje met een doorzichtige achtergrond.
- **Binnen rijden** (Ruimtedok): `binnen: true` in `BIOMEN` laat de grond weg; de romp loopt met de lijn mee (`station` in
  `hexgl-blikvangers.js`). De baan moet dan overal minstens 700 van zichzelf af blijven.
- **Hoe het eruitziet** staat in `hexgl-blikvangers.js`: per baan één functie, met `Bouw` (`balk`, `buis`, `blok`, `stapel`).
- **Versnelling niet op een splitsing leggen**, en een splitsing niet over een checkpoint (0, 1/3 en 2/3 van de ronde).
- **Neonstad** is sinds 29 december 2026 even breed als de andere banen. De weg loopt nog precies waar hij liep, en een
  ronde met de automaat duurt even lang als eerst (daar liggen de versnellingsstroken op afgesteld). Zo blijven de records
  en medailles eerlijk. De gebouwen van HexGL schuiven vanzelf opzij (`verplaatsGebouwen`). De magneettunnel is alleen te zien.

## Wat een baan prettig maakt

- **Breed en ruim.** Een bocht met een straal onder 400 is lastig zonder remmen. Neonstad heeft 200, de brede banen 427 en meer.
- **Zie op tijd waar je heen gaat.** Pijlborden staan vanzelf aan de buitenkant van scherpere bochten.
- **De rand is niet het einde.** Op de brede banen loopt de rand langzaam af en zet `duwTerug` je schip meteen terug op de
  rand. Zo val je nooit van de baan.

## Eerlijke punten

`tempoFactor(id, klasse)` zegt hoe lang een ronde duurt tegenover Neonstad. Punten, medailles en Tegen de klok gaan daardoor:
even goed gereden = even veel punten. Spookschepen en records van de spelsoorten worden **per baan** bewaard
(`perBaan` in `hexgl-ui.js`); Neonstad houdt de oude naam, zodat niemand iets kwijtraakt.

## Tegen de computer

- Een computerschip gebruikt **dezelfde natuurkunde** als jij. Het kijkt een stukje vooruit op de lijn, stuurt daarheen en
  remt voor de scherpste bocht die eraan komt (`stuurComputer` in `hexgl-race.js`).
- `NIVEAU` in `hexgl.js`: topsnelheid, hoe strak hij de bocht neemt, hoe slordig hij stuurt en hoe slim hij power-ups gebruikt.
- **Elastiek** (`elastiek`): ver vóór je gaat hij wat zachter, ver achter je wat harder. Zonder dat zie je de anderen niet meer.
- **Start tussen de anderen** (`STARTROOSTER`) en zet een naambordje boven elk schip. Pas daarna voelde het als een race.
- De schepen rijden door elkaar heen. Dat is ook eerlijk als je samen speelt met een trage verbinding.

## Samen spelen

- **Met een vriend:** `spelnet.js`, ongeveer 15 keer per seconde je plek. **Met de groep** (2 tot 6): het groepskanaal, 4 keer
  per seconde. Het schip van de ander schuift vloeiend naar zijn laatste plek.
- **Elke telefoon rekent alleen zijn eigen schip.** Raak je iemand, dan krijgt hij een bericht en past zijn telefoon het toe.
- De computerschepen rijden bij de groep op de telefoon van de gastheer.
- Wie de race kiest, kiest ook de klasse en de baan. Pas als iedereen geladen heeft, is het Go!
- Pauze kan samen niet: de klok van de ander loopt door.

## Wat het leuk houdt

Medailles (brons, zilver, goud), een dagelijkse uitdaging die voor iedereen hetzelfde is (`zaadje.js` met de datum), een
hangar met twaalf schepen die meteen vrij zijn (draaiend in 3D, `hexgl-hangar.js`), spookritten van jezelf en je vrienden, en vier spelsoorten: uitschakelen, overleven,
tegen de klok en kampioenschap. Ze gebruiken allemaal dezelfde race; alleen het einde is anders.

## Let op (hier ging het mis)

- **iPhone:** `MeshLambertMaterial` tekende daar niets. Gebruik `MeshBasicMaterial` en stop het licht in de kleuren.
- **Onzichtbaar:** in deze Three.js is een kind niet vanzelf onzichtbaar als zijn ouder dat is (`toon` in `hexgl-race.js`).
- **Ultra:** met veel gloed wordt een lichte baan helemaal wit. Eigen banen (`eigenBaan`) krijgen daarom minder gloed.
- **Scherpte:** tot 31 december 2026 tekende HexGP één puntje per schermpunt; op een iPhone is dat maar een negende van het scherm. Let daar bij elk
  3D-spel op (`puntjes` in `hexgl-beeld.js`). Een nieuwe baan krijgt ook een regel in `SFEER`; laat lichte banen weinig gloeien.
- **Lucht als kubus:** zet `flipY = false`, anders staat hij op zijn kop.
- **De telefoon:** begint op kwaliteit Middel. Bomen en rotsen zijn samen maar een paar vormen, dat scheelt veel.
- **Het id blijft `hexgl`**, ook al heet het spel HexGP. Anders zijn scores en medailles weg.

## Testen

- Node: `tests/hexgl/test-hexgl.mjs` (de regels) en `tests/hexgl/test-hexgl-banen.mjs` (de banen).
- Browser: `proef498` tot en met `proef505`, `proef507`, `proef519` en `proef520`.
- **Reken stap voor stap, zonder te tekenen** (zoals `RIJ` in `proef519.py`): een hele ronde kost dan een paar tellen. Of zet
  `hexGL.versnel` hoger. `race.automaat(true)` laat ook jouw schip vanzelf rijden.
- Of het soepel loopt, zie je alleen op een echte telefoon.
