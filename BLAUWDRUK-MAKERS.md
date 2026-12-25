# Blauwdruk: spellen van andere makers in de Stekky Store

*25 dec 2026, Marcel. **Dit is een plan. Er is nog niets van gebouwd of ingegaan.** De proefcode staat in
[`_losse-spellen/`](_losse-spellen) en komt niet online (een map met `_` ervoor slaat `bouw-site.mjs` over).
Lees ook [BOUWSTENEN.md](BOUWSTENEN.md).*

## In het kort

Andere makers mogen straks hun eigen spel in de Store zetten en houden daar alle rechten op. Stekky zelf blijft open.

| Soort spel | Licentie | Waar het draait |
|---|---|---|
| Spellen van Stekky zelf | AGPL-3.0-or-later, net als Stekky | In Stekky zelf |
| Open spellen van anderen | Hun eigen open licentie (met `bron` in de Store) | In Stekky zelf |
| Spellen van makers | De maker kiest | In een eigen afgesloten venster: een **los spel** |

## Losse spellen

Nu laadt `spel.html` elk spel in dezelfde pagina als je inlog. Voor eigen spellen is dat prima, voor code van een ander
niet. Een los spel draait daarom in een eigen afgesloten venster en praat alleen via de koppeling met Stekky. Zo kan het
geen gegevens van spelers lezen, en blijft de code van de maker gescheiden van de AGPL-code van Stekky.

- **Eigen adres.** `spellen.stekky.online`, met een eigen repo op GitHub Pages en een DNS-regel bij TransIP.
- **Afgesloten venster.** Een iframe met alleen `sandbox="allow-scripts"`. **Nooit `allow-same-origin` erbij:** dan kan
  het spel wel bij de opslag van zijn adres.
- **Geen internet.** Elke spelpagina krijgt een vaste CSP-regel die andere sites blokkeert (zie Tikrace).
- **Toestemming in Stekky.** `spel.html` en `chat.html` laten nu met `frame-src 'self'` alleen vensters van Stekky zelf
  toe. Het nieuwe adres moet erbij.

## De koppeling

Een maker zet `stekky-koppeling.js` in zijn spel. Dat bestand heeft de MIT-licentie, dus zijn spel hoeft daardoor niet
open te zijn. De kant van Stekky (`speelvenster.js`) controleert elk bericht.

| Wat het spel kan | In het spel | Grens |
|---|---|---|
| Zeggen dat het geladen is | `Stekky.klaar()` | |
| Starten | `Stekky.op('start', d => ...)` | Krijgt alleen `taal`, `speler` (1 of 2) en `spelers`. Geen naam, foto of accountnummer |
| Punten doorgeven | `Stekky.score(n)` | Tussen 0 en het hoogste dat per spel is afgesproken |
| Het potje is klaar | `Stekky.einde('gewonnen')` | `gewonnen`, `verloren`, `gelijk` of `klaar` |
| Voortgang bewaren en teruglezen | `await Stekky.bewaar(x)`, `await Stekky.laad()` | 100 kB per spel |
| Een bericht naar je medespeler | `Stekky.stuur(x)`, `Stekky.op('bericht', x => ...)` | 10 per seconde, 4 kB per bericht |
| Pauze en geluid | `Stekky.op('pauze' / 'verder' / 'geluid', ...)` | |

Een spel krijgt nooit de chat, de vriendenlijst, je plek of je geomon. Een los spel kan altijd een valse score sturen,
want de code draait op de telefoon van de speler: geef er dus nooit prijzen of geld op weg.

## De proefcode

| Bestand | Wat het is | Licentie |
|---|---|---|
| `_losse-spellen/speelvenster.js` | De kant van Stekky: opent het afgesloten venster en controleert de berichten | AGPL, net als Stekky |
| `_losse-spellen/tikrace/stekky-koppeling.js` | De koppeling die een maker in zijn spel zet | MIT |
| `_losse-spellen/tikrace/index.html` | Voorbeeldspel Tikrace: wie het eerst 20 keer tikt, wint. Alleen of met z'n tweeën | MIT |

`tests/tools/proef497.py` kijkt na dat zo'n spel niet bij de opslag, de pagina, het internet of een nieuw venster kan, dat
gekke scores en te veel berichten worden tegengehouden, en dat score, bewaren en samen spelen werken.

**Nog te doen:** testen op een iPhone en met een zwaar 3D-spel, het geluid uitzetten, melden dat je vriend weg is, en het
echte scorebord en spelkanaal aansluiten.

## Voorstel: aanvulling op de licentie

> ⚠️ **Dit is een voorstel en geldt nog niet.** Nu geldt alleen [LICENTIE.md](LICENTIE.md). De aanvulling kan pas ingaan
> als iedereen die aan de code meeschreef akkoord is: artikel 7 van de AGPL laat je alleen extra toestemming geven voor
> code die van jou is.

**Nederlands**

> **Extra toestemming voor losse spellen.** Als extra toestemming onder artikel 7 van de AGPL-3.0 mag je Stekky tonen en
> doorgeven samen met losse spellen. Een los spel draait in een eigen afgesloten venster, praat alleen via de
> Stekky-koppeling met Stekky en bevat verder geen code van Stekky.
>
> Een los spel valt niet onder de AGPL. De maker kiest zelf de licentie. De code van Stekky blijft vallen onder de
> AGPL-3.0-or-later. De Stekky-koppeling (`stekky-koppeling.js`) en het voorbeeldspel vallen onder de MIT-licentie.

**English (proposal, not in force)**

> **Additional permission for standalone games.** As an additional permission under section 7 of the GNU AGPL version 3,
> you may display and convey Stekky together with standalone games. A standalone game runs in its own sandboxed frame,
> communicates with Stekky only through the Stekky connector, and contains no other Stekky code.
>
> A standalone game is not covered by the AGPL. Its maker chooses the licence. Stekky's own code remains licensed under
> AGPL-3.0-or-later. The Stekky connector (`stekky-koppeling.js`) and the example game are licensed under the MIT License.

Let ook hierop:

- `CONTRIBUTING.md` zegt nu dat elke bijdrage onder de AGPL valt. Zet er dan bij dat dit voor de code van Stekky geldt, en
  niet voor losse spellen.
- Een spel dat met Stekky Studio is gemaakt, bevat code van Stekky en valt dus onder de AGPL.
- Open spellen die in Stekky zelf draaien, moeten bij de AGPL passen. MIT, BSD, Apache-2.0, zlib, CC0, MPL-2.0, GPL-3.0 en
  AGPL-3.0 passen. Alleen GPL-2.0, of alles met "niet-commercieel", past niet.

## Voorstel: afspraken met makers

> ⚠️ **Dit is een voorstel en geldt nog niet.** Laat het nakijken door een jurist voordat het gebruikt wordt.

1. **Wie.** Deze afspraak is tussen jou, de maker, en Marcel, de eigenaar van Stekky. Je bent minstens 16 jaar. Voor alles
   met geld ben je minstens 18.
2. **Je spel blijft van jou.** Je houdt alle rechten en kiest zelf de licentie. Je mag je spel ook ergens anders uitbrengen.
3. **Wat Stekky mag.** Stekky mag je spel bewaren, laten spelen en laten zien in de app en op de website, ook met
   schermafbeeldingen. Stekky mag kleine technische aanpassingen doen zodat het blijft werken. Stekky betaalt hier niets
   voor en mag je spel niet aan anderen doorverkopen.
4. **Wat jij belooft.** Je hebt het spel zelf gemaakt, of je hebt toestemming voor alles wat erin zit. Je geeft een lijst
   van plaatjes, muziek, lettertypes en code van anderen, met hun licentie. AI gebruiken mag.
5. **Geen bekende figuren of merken.** Je gebruikt geen namen, figuren of logo's van anderen zonder toestemming.
6. **Wat niet mag.** Geen haat, seks of oproepen tot geweld. Geen reclame. Geen gokken en geen lootboxen voor echt geld.
   Geen gegevens van spelers verzamelen. Geen verborgen code.
7. **Keuren.** Stekky bekijkt je spel en elke nieuwe versie voordat die online komt. Stekky mag nee zeggen en legt uit
   waarom.
8. **Weghalen.** Je mag je spel altijd laten weghalen, en dan is het binnen 14 dagen uit de Store. Stekky mag een spel
   weghalen als het deze afspraken breekt, en meldt je de reden. Bij gevaar of een klacht over rechten kan dat meteen.
9. **Je naam.** Bij je spel staan je naam of makersnaam, je licentie en een link als je dat wilt.
10. **Geld.** Je mag een link naar je eigen steunpagina zetten. Stekky houdt daar niets van in. Je regelt zelf je
    belasting. Steunen geeft geen voordeel in het spel.
11. **Als iemand klaagt.** Zegt iemand dat jouw spel zijn werk kopieert, dan los jij dat op. Stekky mag het spel zolang
    weghalen.
12. **Geen garantie.** Stekky is een bètaversie. Het kan uitvallen, en Stekky belooft geen aantal spelers.
13. **Veranderen.** Verandert deze afspraak, dan hoor je dat minstens 30 dagen van tevoren. Ben je het er niet mee eens,
    dan haal je je spel weg.
14. **Recht.** Op deze afspraak is Nederlands recht van toepassing.

Akkoord vastleggen: de maker vinkt aan "Ik heb de afspraken gelezen en ga akkoord". Bewaar de datum, zijn naam en de versie
van de tekst.

## Controlelijst per spel

- [ ] De maker is akkoord en is minstens 16 jaar
- [ ] Er is een licentie, en een lijst van alles wat van anderen is
- [ ] De naam en de plaatjes lijken niet op een bekend spel of merk
- [ ] Het spel draait in het afgesloten venster, zonder internet
- [ ] Het werkt op een iPhone, een Android-telefoon en een computer
- [ ] Er zit geen gokken, reclame of verborgen code in
- [ ] De hoogste score die kan, is afgesproken
- [ ] De uitleg staat er in het Nederlands en het Engels

## Bouwopdrachten

Geef deze één voor één aan Claude of Codex, in deze volgorde.

### 1. Losse spellen en de koppeling

```text
Lees BLAUWDRUK-MAKERS.md en de proefcode in _losse-spellen/. Bouw dat spellen van andere makers in een afgesloten venster
draaien (iframe met alleen sandbox="allow-scripts") op spellen.stekky.online. Begin met de proefcode. Sluit het aan op het
bestaande scorebord, het spelkanaal met een vriend, de pauze en het geluid. Zet Tikrace erin als voorbeeldspel, alleen
zichtbaar voor mij. Breid proef497 uit. Leg me in gewone taal uit wat ik zelf bij TransIP en GitHub moet instellen.
```

### 2. De licentie

```text
Zet de aanvulling uit BLAUWDRUK-MAKERS.md in LICENTIE.md, in het Nederlands en het Engels. Pas CONTRIBUTING.md aan: de AGPL
geldt voor code van Stekky, niet voor losse spellen. Merge pas als iedereen die aan de code meeschreef "Akkoord" onder de
pull request heeft gezet.
```

### 3. Een pagina voor makers

```text
Maak een pagina "Maak een spel voor Stekky", in het Nederlands en het Engels, in de stijl van Stekky. Gebruik
BLAUWDRUK-MAKERS.md. Op de pagina staan: wat je krijgt als maker, de afspraken met een vakje om akkoord te gaan, het
voorbeeldspel om te downloaden, de opdracht voor de AI van de maker, en hoe je je spel instuurt. Bewaar bij een akkoord de
datum en de versie van de tekst. Zet bij elk los spel in de Store een knop "Dit spel melden".
```

### 4. De steunknop

```text
Zet in de Store bij een los spel een knop "Steun de maker", alleen als de maker een eigen https-link heeft opgegeven. Laat na
een tik eerst zien dat je Stekky verlaat en naar welke site je gaat. Er loopt geen geld via Stekky en steunen geeft geen
voordeel in het spel.
```

### De opdracht die een maker aan zijn eigen AI geeft

```text
Maak een spel voor de Stekky Store. Het is één map met index.html en alle plaatjes en geluiden erbij. Het spel mag niets van
internet halen en geen localStorage gebruiken.

Gebruik stekky-koppeling.js en het voorbeeldspel Tikrace dat ik je geef:
- roep Stekky.klaar() aan als het spel geladen is, en begin pas bij het bericht 'start'
- geef punten door met Stekky.score() en het einde met Stekky.einde()
- bewaar voortgang met Stekky.bewaar() en Stekky.laad()
- voor twee spelers: Stekky.stuur() en het bericht 'bericht'
- stop het spel en het geluid bij 'pauze', en ga door bij 'verder'

Het moet goed werken op een telefoon (vanaf 360 pixels breed) met aanraken, en op een computer. Alle teksten in het
Nederlands en het Engels. Gebruik alleen plaatjes, muziek en lettertypes die ik mag gebruiken, en maak een lijst met de
licentie van elk onderdeel. Geen bekende figuren of merken.

Mijn idee voor het spel: ...
```
