# Blauwdruk: torenverdediging

*28 december 2026 (Marcel). Gemaakt uit **Elematter** (24 dec 2026), naar het spel van Jack Rugile (MIT): vier elementen, 20 golven,
één kaart. Lees ook [BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md).*

## In het kort

Wezens lopen over een vaste weg naar iets kostbaars. Jij bouwt torens langs die weg. Torens schieten vanzelf; jouw keuze is **wat**,
**waar** en **wanneer**.

| Bestand | Wat het doet | Voor een nieuw spel |
|---|---|---|
| `elematter.js` | De regels, zonder scherm: weg, torens, wezens, kogels, golven, geld, punten | Lijsten veranderen, de rest blijft |
| `elematter-teken.js` | Gras, weg, torens, wezens, schoten, getekend met canvas | Vervangen: hier zit het thema |
| `elematter-ui.js` | Bouwen, upgraden, snelheid, geluid | Als voorbeeld |

Maak je een tweede torenspel, laat `elematter.js` dan eerst de weg, torens en golven als **level** meekrijgen. Nu staan ze vast in
het bestand. Kopieer de regels niet.

## De lijsten waar je aan draait

- **`PAD`**: de weg, als hoekpunten in vakjes. Het eerste punt ligt net buiten het veld. Een weg met veel bochten geeft torens meer
  tijd om te schieten, en is dus makkelijker.
- **`TORENS`**: per toren drie levels met prijs (`cst`), schade (`dmg`), bereik (`rng`) en wachttijd (`rte`, lager is sneller).
- **`GOLVEN`**: per golf `[soort, aantal, baas?]`. Na elke vijf golven een baas (20 keer zo sterk, half zo snel).
- **`maakVijand`**: hoeveel leven, snelheid en geld een wezen heeft. Dat groeit per golf.
- **`LEVENS`** (13) en **`START_SCHERVEN`** (500): waarmee je begint.

## Regels die goed werken

- **Steen, papier, schaar.** Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur, vuur
  tegen aarde. Zo is niet één toren altijd de beste.
- **Eén toren doet iets anders.** Water maakt wezens traag en kiest een willekeurig doel. De rest schiet op wie het verst is.
- **Een nieuwe soort langzaam brengen.** Een golf begint met bijna alles van één soort en een paar van de volgende.
- **Verkopen geeft 75% terug.** Een fout kost iets, maar je zit er niet aan vast.
- **"Volgende golf nu"** geeft een bonus die langzaam minder wordt. Wie durft, krijgt meer geld.
- **Punten:** 100 per gehaalde golf. Win je, dan komt er bij: 100 per leven dat over is, en je geld.

## Zo zit het in elkaar

- `stap(spel)` is één tik; er gaan er 60 in een seconde. Bij ×2 en ×3 doet het scherm er gewoon 2 of 3 per beeld. **De regels weten
  niets van snelheid**, dus het spel loopt altijd hetzelfde.
- `gebeurtenissen(spel)` geeft wat er gebeurde (schot, raak, dood, golf, leven kwijt). Daar hangen geluid, trillen en deeltjes aan.
- Een nieuw spel krijgt een dobbelsteen mee (`rng`). Dezelfde dobbelsteen geeft hetzelfde spel: handig voor de test.

## Op de telefoon

- **Het veld draait een kwartslag** als je de telefoon rechtop houdt (20 bij 15 wordt 15 bij 20). Zo blijven de vakjes groot genoeg
  om te tikken. Alleen het scherm draait (`naarScherm`, `vakVanScherm`); de regels merken er niets van.
- Tik op een vrij vakje = bouwen. Tik op een toren = upgraden of verkopen. Laat bij elke toren met streepjes zien wat hij kan.
- Het paneel mag niet over het vakje heen vallen waar je op tikte. Tik je onderin, dan komt het bovenaan.
- **Pas als je op ▶ drukt, begint golf 1.** Je kunt dus rustig eerst bouwen. Bouwen kan ook tijdens pauze.

## Wat er nog niet is (ideeën)

- Meer kaarten met elk een eigen weg, en een kaartscherm met sterren zoals bij Edelmijn
  ([BLAUWDRUK-DRIEOPEENRIJ.md](BLAUWDRUK-DRIEOPEENRIJ.md)).
- Eindeloos spelen na golf 20.
- Samen met een vriend: elk een kant van het veld, of wezens naar elkaar sturen.

## Testen

- Node: `tests/elematter/test-elematter.mjs`. Een eenvoudige computerspeler (`botZet`) moet alle golven halen. **Haalt hij het niet
  meer na een verandering, dan is het te moeilijk geworden.** Nu houdt hij 6 tot 8 van de 13 levens over. Houdt hij er na een
  verandering bijna 13 over, dan is het te makkelijk.
- Browser: `proef491` (bouwen, upgraden, verkopen, winnen, verliezen) en `proef511` (de knoppen van een toren).
