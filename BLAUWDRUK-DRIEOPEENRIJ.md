# Blauwdruk: drie op een rij

*28 december 2026 (Marcel). Gemaakt uit **Edelmijn** (24 tot 28 dec 2026): edelstenen in een mijn, 90 levels. De basis komt uit
match3 van remarkablegames (MIT). Lees ook [BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md).*

## In het kort

| Bestand | Wat het doet | Voor een nieuw spel |
|---|---|---|
| `edelmijn.js` | De regels, zonder scherm: wisselen, matches, speciale stenen, obstakels, doelen, schudden | Bijna helemaal te gebruiken |
| `edelmijn-levels.js` | De levels als tekst, en de punten voor 2 en 3 sterren | Nieuwe levels schrijven |
| `edelmijn-teken.js` | Hoe alles eruitziet | Vervangen: hier zit het thema |
| `edelmijn-ui.js` | De kaart, vegen en tikken, animaties, geluid, winnen en verliezen | Als voorbeeld |

**Een nieuw thema** (koekjes, sterren, bloemen) is dus vooral een ander tekenbestand, andere namen en andere levels. Maak je een
tweede spel met dezelfde regels, zet de regels dan eerst in een gedeeld bestand. Kopieer ze niet.

## De regels

| Match | Je krijgt | Wat hij doet |
|---|---|---|
| 4 op een rechte rij | Boor | Een hele rij of kolom weg |
| L of T | TNT | 3 bij 3 weg |
| 5 op een rij | Nucleair | Alle stenen van één kleur |
| Vierkant van 2 bij 2 | Vleermuis | De vakjes ernaast, en dan vliegt hij naar iets wat je nodig hebt |

- **Elk paar speciale stenen** geeft een eigen klap (`COMBO`). Dat is het leukste deel van het spel.
- **Goudkoorts** (`KOORTS`): 60 stenen vullen de balk, daarna tellen 3 zetten dubbel.
- **Geen zet meer?** Dan schudt het bord vanzelf (`schud`). Je verliest nooit door pech met het bord.
- **Zetten over?** Dat zijn bonuspunten, met vuurwerk (`finale`).

`zet(spel, a, b, rng)` verandert het oude spel niet. Je krijgt een nieuwe stand terug met `rondes`: een lijst van wat er stap voor
stap gebeurde. Het scherm speelt die lijst af. Zo staan regels en animaties los van elkaar.

## Een level maken

Een level is een regel in `LEVELS`: de rijen, het aantal zetten, de doelen en eventueel aarde (`onder`) en het aantal kleuren.

| Teken | Betekent | | Teken | Betekent |
|---|---|---|---|---|
| `.` | gewoon vakje | | `k` | steen in rots |
| `#` | geen vakje | | `K` | steen in dubbele rots |
| `R` | rotsblok (1 klap) | | `s` | houten stut |
| `G` | graniet (2 klappen) | | `c` | mijnkarretje |

Aarde staat in `onder`: `a` is één laag, `A` is dubbel. Doelen: `kleur` (zoveel stenen), `blok` (alle rotsen), `korst` (alle
stenen los), `aarde` (alles weg) en `kar` (karretjes naar beneden).

- **Geen gat midden in een kolom als er karretjes zijn.** Daar blijft een karretje op staan.
- **Minder kleuren is makkelijker.** De eerste levels hebben er 4, gewoon is 5, moeilijk is 6.
- **Eén nieuw ding per level** in het begin: eerst rotsen, dan aarde, dan karretjes. Daarna pas mengen.
- **Begin elk stuk met twee makkelijkere levels.** Edelmijn heeft negen stukken van tien (`STUKKEN`).

## Hoe moeilijk? Laat het meten

Raad niet hoeveel zetten een level nodig heeft. De computerspeler in `tests/edelmijn/test-edelmijn.mjs` kiest steeds de zet die het
meest helpt. Laat hem een level een paar honderd keer spelen (elke keer een ander zaadje) en kijk:

- **Zetten:** in level 31 haalt hij ongeveer 9 van de 10 potjes, in level 90 ongeveer 2 van de 3. Daartussen loopt het langzaam op.
- **Sterren** (`STERREN`): 2 sterren is wat hij in de helft van zijn potjes haalt, 3 sterren in 15 van de 100.
- **Meet opnieuw als je een regel verandert.** Door de vleermuis en de goudkoorts kreeg iedereen ineens meer punten.

De gewone test eist alleen dat elk level minstens één keer te halen is. Het meten zelf doe je met een klein eigen scriptje.

## Zo voelt het goed

- Vegen én tikken, en op de computer pijltjes met Enter.
- Een hint na 6 seconden niets doen. Een zet zonder match glijdt terug en kost niets.
- Iets laten gebeuren bij elke klap: punten die opspringen, stenen die naar je doel vliegen, een schuddend bord, COMBO ×3.
- **Maar rustig als het moet:** bij "minder beweging" en op trage telefoons (`lichtestand.js`) niet schudden en geen flitsen.
- Vuurwerk moet je kunnen **overslaan**.
- **Muziek** (`lusmuziek.js`): een stuk per deel van de mijn, extra trommels bij de goudkoorts, en zachter bij een harde klap. Gebruik dezelfde
  vijf tonen als de popgeluiden (`ladder`), dan klinkt een match nooit vals. Aan en uit met 🎵 in het ☰-menu.

## Eigen plaatjes

Eén blad met alles erop (`assets/edelmijn/stenen.webp`, vakken van 160 pixels), gelezen met `platformatlas.js`. Het script is
`tests/gen/edelmijn_plaatjes.py`. Zolang het blad laadt, tekent het spel de stenen zelf. Geef elke kleur ook een **eigen vorm**: dan
kan iemand die kleuren slecht ziet het ook spelen.

## Bewaren en scorebord

Je voortgang staat op je toestel (`potje.js`). Op het scorebord komt je totaal: de beste punten van elk level bij elkaar. Zo is een
oud level opnieuw spelen ook nuttig. Voeg nieuwe levels **achteraan** toe, dan blijven de sterren van spelers kloppen.

## Testen

- Node: `tests/edelmijn/test-edelmijn.mjs` (elke regel, en of elk level te halen is).
- Browser: `proef490` (spelen, winnen, verliezen, de kaart) en `proef508` (vleermuis, dubbele klappen, goudkoorts, vuurwerk).
