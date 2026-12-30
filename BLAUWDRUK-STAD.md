# Blauwdruk: een stadsbouwspel

*28 december 2026 (Marcel). Gemaakt uit **Citera** (26 tot 28 dec 2026; heette eerst Stekstad), dat begon als het open-source
spel IsoCity. In de code heten sommige dingen nog `isocity` of `stekstad`. Lees ook
[BLAUWDRUK-OVERNEMEN.md](BLAUWDRUK-OVERNEMEN.md).*

## In het kort

Een stadsbouwspel heeft geen einde: je bouwt, de stad groeit vanzelf, en je speelt morgen verder. Het bestaat uit drie lagen.

| Laag | Waar | Wat |
|---|---|---|
| **De stad zelf** | `vendor/isocity/` | IsoCity, gebouwd tot één script. **Nooit met de hand aanpassen** |
| **Wat wij erin bouwden** | `tests/gen/isocity/` | Menu, tijdperken, weer, handel, lucht, klank en bezoek (`.tsx` en `.ts`), en `bouw.mjs` dat alles samenvoegt |
| **Het scherm eromheen** | `isocity-ui.js` | Startscherm, regels, geluid, record, het echte weer ophalen, berichten naar een vriend |

IsoCity draait in een eigen venster (iframe) binnen het scherm van Stekky. De twee praten met berichten: `{ stekky: '…' }` erin
en `{ stad: '…' }` eruit. De hele lijst staat bovenin `tests/gen/isocity/main.tsx`.

## De belangrijkste keuze: rekenen apart van tekenen

Elk onderdeel heeft een bestand met **alleen rekenwerk** in de hoofdmap. Dat is te testen zonder scherm, en een ander spel kan
het ook gebruiken.

| Rekenwerk | Scherm (in `tests/gen/isocity/`) | Wat het doet |
|---|---|---|
| `stadstijd.js` | `tijd.tsx`, `tijd.ts` | Tijdperken: steentijd, middeleeuwen, stoom, modern. Gebouwen wisselen één voor één; monumenten blijven staan |
| `stadsweer.js` | `weer.tsx`, `weer.ts` | Van echt weer naar een soort weer, en wat het met je stad doet |
| `stadshandel.js` | `handel.tsx`, `handel.ts` | Spullen maken, voertuigen kopen, handelen met buursteden |
| `stadslucht.js` | `lucht.tsx`, `eiland.ts` | De kleuren van de lucht op dit uur en met dit weer |
| `stadsklank.js` | `klank.tsx` | Muziek per tijdperk en het geluid van wat er in beeld is |
| `isocity.js` | `isocity-ui.js` | Mijlpalen (100, 250, 500 … inwoners) |

## Iets toevoegen

- **Een gebouw in het menu:** `TABS` in `menu.tsx`. De tekening en de prijs komen vanzelf uit het spel.
- **Een tijdperk:** `TIJDEN` (naam, het volgende tijdperk, vanaf hoeveel inwoners), `BLAD` (welke tekening bij welk gebouw), `NAMEN`
  (Nederlands en Engels) en wat er al bestaat (`NIET_M`, `NIET_S` of `WEL_O`), allemaal in `stadstijd.js`. Verder een blad met
  tekeningen, voertuigen in `stadshandel.js` en een muziekje in `stadsklank.js`.
- **Een voertuig:** `VOERTUIG` in `stadshandel.js`: prijs, hoeveel mee kan, hoeveel echte minuten, over weg, spoor, water of
  door de lucht, en wat het in het volgende tijdperk `wordt`.
- **Een gebouw dat ook spullen kost:** `KOST` in `stadshandel.js`.
- **Een soort weer:** `BEELD` en `INVLOED` in `stadsweer.js`, en de kleuren in `stadslucht.js`.

Veranderde je iets in `tests/gen/isocity/`, of in een van de `stads*.js` die daar gebruikt worden, bouw dan opnieuw. Hoe dat
moet, staat bovenin `tests/gen/isocity/bouw.mjs`. Het script stopt als een plek in de code van de maker veranderd is: dan weet
je het meteen.

## Eigen tekeningen (Gemini)

1. Neem het originele blad (5 kolommen) als voorbeeld en laat Gemini het opnieuw tekenen, met een **felroze achtergrond**, alles
   op dezelfde plek en **geen water of grond** onder gebouwen die het spel zelf neerzet.
2. Zet het in `tests/gen/isocity/stijl/bron/` en draai `stijl.py`. Die haalt het roze weg en zet elk gebouw even breed en op
   dezelfde plek als het origineel. Dan staat het in het spel meteen goed op zijn vakje.
3. Grond, voertuigen, lucht en steentijd hebben elk een eigen script (`stijl_grond.py`, `stijl_voertuigen.py`,
   `stijl_lucht.py`, `steentijd.py`).
4. Opnieuw bouwen. `bouw.mjs` neemt jouw blad in plaats van het origineel.

## Regels die goed werken

- **Jij kiest** wanneer je naar het volgende tijdperk gaat. Het gebeurt niet vanzelf.
- **Echt weer op gewone snelheid, spelweer bij doorspoelen.** Anders regent het een heel speljaar. Het echte weer komt van het KNMI.
- **Handelen duurt echte minuten.** Doorspoelen helpt niet, dus je komt later terug. Een schip duurt langer, maar neemt meer mee.
- **Eén soort spullen is elke dag extra geld waard**, en elke stad heeft iets anders te ruilen.
- **Een oude stad blijft werken.** Elk onderdeel heeft een functie die een stand nakijkt (`schoonTijd`, `schoonHandel`,
  `schoonWeer`): iets onbekends wordt gewoon.

## Samen spelen

Bij elkaar op bezoek of samen bouwen, rechtstreeks van telefoon naar telefoon (`spelnet.js`, `bezoek.tsx`):

- De stad is van de **eigenaar** en draait op zijn telefoon. De gast ziet een kopie en bewaart niets.
- Bouwt de gast iets, dan is dat een **verzoek**. De telefoon van de eigenaar kijkt het na. Zo helpt valsspelen niet.
- De eigenaar moet eerst ja zeggen, en bepaalt met 👷 of de gast mag bouwen. Slopen en geld kan een gast nooit.
- Eén keer de hele stad sturen, daarna elke 2 seconden alleen de vakjes die veranderd zijn.
- Op bezoek zie je het weer van je vriend, maar **niet zijn plaats**.

## Let op (hier ging het mis)

- **Bewaren in een eigen databank** (IndexedDB, `opslag.ts`), niet in localStorage. Een grote stad duwt er anders de rest uit.
- **Bewaar ook bij pauze en als je weggaat** (`stekky-bewaar`), niet alleen om de paar seconden.
- **Zuinig tekenen:** de lucht doet 12 beelden per seconde, en niets als er geen lucht te zien is. Zet hem ook stil bij "minder
  beweging" en op trage telefoons (`lichtestand.js`).
- **Geluid speelt in de pagina, niet in het venster**, want daar zit de geluidskaart die na een tik open mag.
- **Knoppen van een ander spel zijn te klein.** Citera heeft daarom een eigen menu: onderin vijf grote knoppen met een naam.
  Sinds 30 dec 2026 ook op de computer: dan staat de strook met kaartjes meteen open en zijn er sneltoetsen.
- **Een lijst regels leest niemand.** Een nieuwe speler krijgt een uitleg in stappen (`stadsuitleg.js`): zelf doen, de goede knop licht op, en
  hij gaat vanzelf verder. Wegklikken mag altijd; hij staat in het ☰-menu (`window.fibroSpelItem`) en weet waar je was.

## Een heel ander bouwspel maken

`stadsweer.js`, `stadslucht.js` en `stadsklank.js` kun je zo meenemen. Voor `stadstijd.js` en `stadshandel.js` verander je de
lijsten. Voor een klein bouwspel hoef je geen heel spel over te nemen: begin dan met [BLAUWDRUK-ARCADE.md](BLAUWDRUK-ARCADE.md) en
houd de stand als gewone JSON.

## Testen

- Node: `tests/isocity/` (één test per rekenbestand).
- Browser: `proef509` (bouwen en bewaren), `proef510` (samen), `proef514` (weer), `proef515` (tijdperken), `proef516` (handelen),
  `proef517` (lucht) en `proef518` (klank).
