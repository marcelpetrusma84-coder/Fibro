# Blauwdruk: een kaartgevecht met eigen decks

*28 december 2026 (Marcel). Gemaakt uit **OpenDuelyst** (24 en 25 dec 2026): zes legers, 299 kaarten, een speelbord en eigen decks. Het
komt uit het open-source spel OpenDuelyst (CC0). Voor gewone speelkaarten is er
[BLAUWDRUK-KAARTSPEL.md](BLAUWDRUK-KAARTSPEL.md); voor de beurten en het spelen met een vriend
[BLAUWDRUK-BEURTSPEL.md](BLAUWDRUK-BEURTSPEL.md).*

## In het kort

Je bouwt een deck, trekt kaarten, betaalt met mana en verslaat de generaal van de ander. Het moeilijke: elke kaart doet iets anders.
Daarom staan de kaarten **los van de regels**.

| Bestand | Wat het doet | Voor een nieuw spel |
|---|---|---|
| `duelyst.js` | De regels: beurten, mana, lopen, aanvallen, schade, en de computer | Als voorbeeld, veel is te gebruiken |
| `duelyst-kaartdata.js` | De vaste gegevens per kaart: naam, leger, mana, aanval, leven. Gemaakt door een script | Eigen lijst |
| `duelyst-kaarten.js` | Per kaart de Nederlandse tekst en wat hij doet | Eigen kaarten |
| `duelyst-decks.js` | De deckbouwer: filteren, erbij, eraf, vul aan, bewaren | Goed te gebruiken |
| `duelyst-plaatjes.js` | Waar de animaties van elke kaart staan. Gemaakt door een script | Eigen lijst |
| `duelyst-ui.js` | Het bord, je hand, animaties, online spelen | Als voorbeeld |
| `duelyst-lijn.js` | Online: wie mag welke kaarten zien, en mag deze zet van de ander? | Als voorbeeld |

Uit het pakhuis: `computerzoek.js` (de computer), `beurtnet.js` (online), `zaadje.js` (toeval), `spriteanimatie.js` (bewegende
figuren), `effecten.js` (zwevende getallen), `spellaag.js` en `potje.js`.

## Een kaart maken

Twee stappen: de gegevens in `RIJEN` (`duelyst-kaartdata.js`) en wat hij doet in `WERK` (`duelyst-kaarten.js`). De meeste kaarten zijn
maar één regel. Voorbeelden uit het spel:

```js
// alleen een sleutelwoord
faction1_azuritelion: { nl: 'Dubbel.', dubbel: true },
// een spreuk: waar mag hij op (doel), en wat doet hij (werk)
spell_afterglow: { nl: 'Geef een minion 3 leven terug.', doel: 'minion', werk: (A, p, x, y) => A.genees(A.op(x, y), 3) },
// iets dat gebeurt als er iets anders gebeurt (bij)
faction1_lightchaser: { nl: 'Als er iets genezen wordt, krijgt hij +1/+1.', bij: { genezen: (A, e) => A.buff(e, 1, 1) } },
// iets dat altijd geldt zolang hij er staat (aura)
faction1_elyxstormblade: { nl: '…', provoceer: true, aura: (A, b, e) => (e.speler === b.speler ? { snelheid: 1 } : null) },
```

`A` is de gereedschapskist (`duelyst.js`): `schade`, `genees`, `buff`, `trek`, `zetNeer`, `teleport`, `dood`, `kies` en meer. **Een kaart
verandert het spel alleen via `A`.** Dan werken de animaties, de andere kaarten en de computer vanzelf mee.

De hele lijst met sleutelwoorden en momenten staat bovenin `duelyst-kaarten.js`. Mist er iets, voeg dan een moment of een hulpje toe dat
ook een andere kaart kan gebruiken. Maak geen uitzondering voor één kaart in de regels.

## De stand is gewone JSON

Er zitten **geen functies in de stand**. Krijgt een eenheid tijdelijk iets bijzonders, dan staat er een naam (`werking: 'lionheart'`) die
naar `WERKINGEN` wijst. Daardoor kun je de stand bewaren, naar een vriend sturen en kopiëren voor de computer. Leven rekenen we als
`maxLeven - schade`, dan gaat genezen en versterken nooit door elkaar.

Het toeval zit ook in de stand (`zaad`, met `zaadje.js`): een kopie doet precies hetzelfde.

## De computer

`besteZet` (`computerzoek.js`) probeert elke zet op een kopie en kiest de beste. Jij geeft twee dingen:

- `alleZetten`: wat kan er nu? Bij heel veel plekken alleen de beste paar, anders duurt het te lang (`plekkenSlim`).
- `waarde`: hoe goed sta ik ervoor? Leven van de generaals, wat er op het bord staat, wat de ander volgende beurt kan doen, en je hand.

Makkelijk kiest met wat toeval soms iets slechters. Moeilijk speelt de rest van de beurt vooruit. **De computer gebruikt dezelfde
functies als jij**, dus hij kan niet valsspelen en kent een nieuwe kaart meteen.

## Decks

- Een deck = een leger, een generaal en 39 kaarten van dat leger of neutraal, hoogstens 3 dezelfde (`deckFouten`).
- **Vul aan** (`vulAan`) maakt een half deck af. Dat helpt wie nog niet weet wat goed is.
- Geef een **kant-en-klaar deck** per leger. Niemand wil eerst 39 kaarten kiezen.
- Alle kaarten zijn vrij. Je hoeft niets te kopen of open te maken.

## Online met een vriend

Speler 1 houdt de echte stand bij (sinds 31 dec 2026). Speler 2 stuurt zijn deck, en daarna alleen wat hij wil doen. De telefoon van
speler 1 kijkt of het mag, doet het, en stuurt terug wat speler 2 mag zien: het veld, zijn eigen kaarten en wat er gebeurde (voor de
animatie). De hand en het deck van speler 1 gaan nooit over de lijn. Daar zorgen drie bouwstenen voor:

- `delerkanaal.js`: speler 1 voert uit, speler 2 vraagt. Raakt er een bericht zoek, dan komt het vanzelf goed.
- `duelyst-lijn.js`: welke kaarten zijn geheim, en mag deze zet?
- `beurtnet.js`: de volgorde van de berichten, en de stand opvragen als je wacht.

Twee dingen om te weten: de telefoon van speler 1 kent alle kaarten (iemand moet delen), en speler 2 kan alleen iets doen als speler 1
het spel open heeft. Sluit speler 1 het spel, dan gaat het potje verder zodra hij het weer opent. Wil je eerst rechtstreeks verbinden
en de server als reserve, zet er dan `p2pkanaal.js` tussen, zoals Tanks of Freedom doet (`tanks-ui.js`).

## Animaties

De regels zetten alles wat er gebeurt in een lijst (`gebeurtenissen`): lopen, aanval, schade, dood, genezen, kaart gespeeld. Het scherm speelt
die één voor één af. Zo ziet de zet van de computer, van je vriend en van jezelf er precies hetzelfde uit.

## Klein beginnen

OpenDuelyst ging in drie stappen, en dat werkte goed:

1. **Eén startdeck per leger**, tegen de computer en samen op één telefoon.
2. **Alle kaarten en de deckbouwer.**
3. **Online met een vriend.**

Voor een eigen spel: begin met twee legers en ongeveer 15 kaarten per leger. Speel dat eerst een paar dagen.

## Testen

- Node: `tests/duelyst/test-duelyst.mjs`. De drie belangrijkste controles: **elke kaart op een vol veld spelen met alle mogelijke doelen**,
  de computer tegen zichzelf tot er een winnaar is, en een kopie via JSON die gewoon verder speelt.
- Node: `tests/duelyst/test-duelyst-lijn.mjs`: hele potjes online, en nakijken dat er geen kaart te veel over de lijn gaat.
- Browser: `proef495` (tegen de computer en samen), `proef496` (online, ook met een gemist bericht) en `proef549` (geheime kaarten).
