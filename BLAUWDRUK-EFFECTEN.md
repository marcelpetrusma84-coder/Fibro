# Blauwdruk: de juiste effecten in elk spel

*31 december 2026. Marcel wil dat de AI per spel zelf kijkt welke effecten nodig zijn en ze meteen inbouwt. Hij hoeft
niets af te vinken. Dit geldt voor een nieuw spel, een overgenomen spel en een spel dat je verbetert.*

## Zo doe je het

1. Kijk wat het spel al heeft (zoek in de code op schudden, deeltjes, vonken, bloom, mist, trillen). Bouw niets dubbel.
2. Kies hieronder de soort spel. Bouw eerst alles uit **Altijd**, daarna uit **Eerst**. **Daarna** alleen als het spel
   soepel blijft.
3. Meet voor en na. Zakt het onder de 50 beelden per seconde op een telefoon, dan gaat het laatste effect er weer uit of
   alleen naar de mooie stand.
4. Schrijf in de PR welke effecten je koos, welke je oversloeg en waarom. Werk de tabel "Stand per spel" bij.

## Altijd, in elk spel

- Bij elke actie een geluid en een beweging; bij een klap ook kort trillen.
- Een groot moment (winnen, record, game over) ziet er anders uit dan een gewone zet: `feestje.js` of `nagloei`.
- **Rustig:** bij "minder beweging" (ook de lichte stand, `lichtestand.js`) niet schudden, niet stilstaan en weinig
  deeltjes. Nooit snel achter elkaar flitsen (hoogstens 3 keer per seconde).
- Een effect verandert nooit de regels, de punten of waar iets is. Samen met een vriend: nooit stilstaan (`sta`).

## Per soort spel

| Soort | Eerst | Daarna | Niet doen |
|---|---|---|---|
| Platformspel | stof bij springen en landen, pletten en uitrekken, spat en heel even stil bij een vijand, achtergrond die langzamer meeschuift | wiegend gras, een eigen kleursfeer per level | zware schaduwen |
| Arcade | deeltjes, schudden, strepen achter wat snel gaat, nagloei bij game over | gloed op neon | stilstaan tijdens snel ontwijken |
| Racen in 3D | breder beeld bij boost, vonken langs de rand, snelheidsstrepen, beeld dat vanzelf minder scherp wordt als het hapert | mist, gloed, glimmend metaal | schudden dat het sturen lastig maakt |
| Schieten in 3D | vlekken op muren, deeltjes, geluid met richting, een schaduwvlek onder elk figuur, herhaalde dingen in één keer tekenen | reliëf op muren, lichtrandje om figuren, omvallende figuren | bewegingsonscherpte |
| Stad bouwen | herhaalde dingen in één keer tekenen, weer, rook en lichtjes, een plofje bij bouwen | water, wolkenschaduw | schudden bij gewoon bouwen |
| Drie op een rij | stenen die pletten bij het landen, deeltjes, opspringende punten, schok bij een grote klap | gloed bij een lange combo | flitsen |
| Torens | deeltjes bij raak, schok als je een leven verliest of een baas valt, strepen achter schoten | gloed, sfeer per golf | schudden bij elk schot |
| Kaart, bord en casino | soepel schuiven en omdraaien, een feestje bij winst | lichte schaduw onder een opgepakte kaart | schudden, stilstaan |
| Geomon en gevechten | pletten bij een klap, opspringende schade, schok bij een zware aanval, weer en dag of nacht | lichtrandje om het figuur | effecten over de knoppen heen |

## Alleen in 3D: telefoon en computer

Een 3D-spel krijgt een lichte en een mooie stand, die het spel zelf kiest (voorbeeld: `hexgl-soepel.js`).

- **Telefoon:** herhaalde dingen in één keer tekenen (instancing), simpeler modellen in de verte, vooraf berekend licht,
  een schaduwvlek, kleine plaatjes.
- **Alleen de mooie stand:** zachte schaduwen, live donkere hoekjes (ambient occlusion), spiegelingen, zichtbare
  zonnestralen en bewegingsonscherpte.

## Bouwstenen

- `spelgevoel.js`: schudden, heel even stil, pletten, deeltjes, nagloei; `platformGebeurtenis` voor de platformmotor.
- `effecten.js`: opspringende getallen en eigen korte effecten. `feestje.js`: papiersnippers en een groot woord.
- `geluidmaker.js`: geluid. `platformbeeld.js`: hoe een platformspel eruitziet.

## Stand per spel (1 januari 2027)

| Spel | Stand |
|---|---|
| Sprongbot, platformspellen uit Studio | stof, pletten, spat, schok en nagloei erbij |
| Torenbouw | schok bij een misser erbij; had al een feestje |
| Elematter | schok bij een verloren leven en bij een baas erbij; had al deeltjes |
| Arcade-sjabloon | vonken, schok en nagloei erbij: elk nieuw arcadespel begint ermee |
| HexGP | 31 dec 2026: scherper beeld op de telefoon, gloed op het neon, kleur per baan, snelheidsvervaging bij een boost, motorlicht op de weg, snippers bij winst (`hexgl-beeld.js`) |
| TimberTopple | 1 jan 2027: donkere hoekjes tussen de blokken, gloed, wolkenschaduw, glinsterend water, zon, maan en avondrood, ramen die 's avonds branden, vuurvliegjes, stof, een blok dat opveert, getallen bij een klap, breder beeld bij snelheid, een feestje bij een eindbaas (`nabeeld.js`, `sfeer.js`). Hapert het, dan gaan de zware effecten vanzelf uit |
| Edelmijn, Neon Raiders, The Swarm, Ecto, Twin Snakes | hadden al schudden en deeltjes, niets bij gedaan |
| 2048 | tegels ploffen al; schudden past niet bij een puzzel |
| OpenDuelyst, Tanks of Freedom | flitsen en opspringende getallen zitten erin; een schok bij een zware klap kan nog |
| Citera, Geomon, Runner & Gunner, Flapper | nog nalopen |
| Beast Blast | staat niet in deze map; 31 dec 2026: schaduwvlek, pootafdruk, schok, confetti, nieuwe luchten, licht en reliëf |
