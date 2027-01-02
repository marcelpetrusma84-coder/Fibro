# Afspraken voor AI-assistenten (Codex, Claude) – Stekky, voorheen Fibro

> Dezelfde afspraken staan in CLAUDE.md (voor Claude). Pas je de ene aan, pas dan de andere ook aan.
> Marcel en Tijn werken allebei met een AI (Claude en Codex): werk op een eigen branch en spreek af wie waaraan werkt.

## Wie beslist
- Eigenaar: **Marcel**. Hij is geen programmeur: schrijf in eenvoudig Nederlands.
- **Merge nooit** zonder dat **Marcel of Tijn** "Merge" zegt. Zij beslissen.
- Deploys en migraties naar productie (Supabase): eerst toestemming vragen. Lukt het niet vanaf hier, geef dan de SQL
  of de stappen, zodat ze het zelf kunnen doen.

## Werkwijze
- Branch `codex/...` (Codex) of `claude/...` (Claude) vanaf `origin/main` → PR → testversie op Netlify:
  `deploy-preview-<nr>--stately-llama-4b380e.netlify.app`.
- Wacht met mergen tot alle controles op GitHub goed zijn (Tests (Node), Browsertests, apk).
- Tests: `node tests/alle-tests.mjs`. Browsertests: `tests/tools/proef*.py`, een nieuwe begint met
  `tests/tools/proefhulp.py` (zie docs/bouwstenen/tests-gereedschap.md) en krijgt een regel in
  `tests/tools/browsertests.txt`, dan draait hij op GitHub mee (in 16 groepjes tegelijk, `tests/tools/browsertests.py`).
- Een nieuwe functie of reparatie krijgt bij voorkeur een browsertest die op de oude versie misgaat.
- **Voor elke pull request (en na elke nieuwe commit erin): `node tests/tools/klaar.mjs`.** Dat haalt main op en zegt of
  je bijgewerkt bent, bouwt de site (`tests/tools/bouw-site.mjs`), draait alle Node-tests en noemt de browsertests die
  over jouw bestanden gaan. Pas als het "KLAAR" zegt: PR.
  Kan je omgeving Chrome draaien, gebruik dan `node tests/tools/klaar.mjs --browser`: dat draait die browsertests ook
  echt. Eenmalig klaarzetten: `bash tests/tools/installeer-testomgeving.sh` (in Codex: bij "Setup script").
- **Werk in deze repo** (`marcelpetrusma84-coder/Fibro`), niet in een eigen kopie (fork). Dan blijft je branch dicht bij
  main en kan een ander je PR bijwerken.
- **`?v=`-nummers: niet meer ophogen** (sinds 14 dec 2026). Bij het online zetten (GitHub Pages, de testversies op
  Netlify en de browsertests op GitHub) zet `tests/tools/bouw-site.mjs` achter elke verwijzing een vingerafdruk van de
  inhoud: verandert een bestand, dan krijgt het (en alles wat het gebruikt) vanzelf een nieuwe. Laat de nummers in de
  code staan; bij een nieuwe verwijzing schrijf je gewoon `?v=1`. Alleen een pad dat in code aan elkaar geplakt wordt
  (`'geluiden/' + naam + '.mp3?v=' + VERSIE`) heeft nog een eigen nummer met de hand.
- **Iets bewust veranderd waar een test op let** (een volgorde, naam, kleur, knop)? Pas die test aan in **dezelfde**
  pull request en schrijf in de PR waarom. Een test uitzetten of weghalen mag niet zonder Marcel.

## Vaste keuzes (zonder te vragen)
Marcel stuurt meestal alleen een idee. Dit geldt dan altijd, tenzij hij iets anders zegt. Twijfel je over iets anders
(welke spelregels, welke variant), vraag het dan kort.
- **Elk spel:** in de Stekky Store en op Home; Nederlands én Engels (ook de naam en de uitleg in de Store); de knop ❓ met
  de spelregels; ↻ Opnieuw spelen na afloop; geluid en trillen; het ☰-spelmenu; een eigen spelicoon (zonder plaatje
  maak je er een).
- **Tegen de computer:** altijd, met makkelijk, normaal en moeilijk (behalve een automaat of arcadespel: daar speel je
  alleen).
- **Samen:** kaartspellen met 2 tot 6 spelers (tegen de computer, met een vriend én in de groepschat), beurtspellen met
  z'n tweeën; beurtklok van 30 seconden; reacties (emoji) aan.
- **Scorebord:** altijd. Winnen tegen de computer telt per niveau; arcade telt punten (top 10).
- **Casino-tokens:** alleen bij casinospellen (gokken, inzetten, een automaat) en alleen tegen de computer. Betaalt het
  meer dan 2× uit, dan deelt de server (zoals Video Poker). Tokens zijn speelgeld: nooit te koop en nooit in te wisselen.
- **Widgets:** in de Store (`widgets.js`). Persoonlijk (jouw scores, jouw tokens) = alleen op je eigen Home.
- **Uiterlijk:** de kleuren van Stekky (zie Techniek); werkt op een telefoon van 360 px breed; grote knoppen.
- **Effecten:** kijk bij elk spel dat je maakt, overneemt of verbetert zelf welke effecten erbij horen en bouw ze meteen in,
  zonder te vragen: volg [BLAUWDRUK-EFFECTEN.md](BLAUWDRUK-EFFECTEN.md) (`spelgevoel.js`). Schrijf in de PR welke je koos.
- **Klaar:** tests (Node en een browsertest), nieuwe bouwstenen in docs/bouwstenen/, een PR met in gewone woorden wat er
  veranderd is. SQL voor productie: eerst vragen.
- **Begin met het sjabloon** van de goede soort (docs/bouwstenen/nieuw-spel.md, "Sjablonen") en met wat er in het pakhuis staat.
- **Een spel uit open source overnemen:** volg [BLAUWDRUK-OVERNEMEN.md](BLAUWDRUK-OVERNEMEN.md) (welke licentie mag, de
  bron in de Store, `--eigen-code`) en gebruik voor het scherm de bouwstenen (`spellaag.js`, `potje.js`, `canvasmaat.js`).

## Het pakhuis (BOUWSTENEN.md)
- **Lees eerst [BOUWSTENEN.md](BOUWSTENEN.md)** voordat je iets nieuws bouwt: de korte inhoudsopgave. Lees daarna
  **alleen het onderwerp dat je nodig hebt** in `docs/bouwstenen/`, niet alles. Zoeken op een woord:
  `node tests/tools/pakhuis.mjs geluid`. Staat wat je nodig hebt er al, gebruik het
  (of breid het uit, met een test). Bouw niets opnieuw dat er al is.
- Iets nieuws gebouwd dat later bruikbaar is? Zet het in het bestand van het goede onderwerp in
  `docs/bouwstenen/` (niet in de inhoudsopgave). Alleen voor één spel of pagina? Dan in `docs/bouwstenen/onderdelen.md`. `tests/ui/test-bouwstenen.mjs` controleert dat elk script, SQL-bestand, edge function en
  installeerscript erin staat.
- Werk je aan iets uit "Dubbel werk", voeg het dan eerst samen tot één bouwsteen.
- In de PR: onder "Bouwstenen" welke je hergebruikte en welke er nieuw bij kwamen.

## Techniek
- GitHub Pages onder `/Fibro/`, straks op het eigen domein `https://stekky.online/` (in de hoofdmap). Schrijf
  adressen daarom relatief (`chat.html`, `new URL('invite.html', import.meta.url)`), nooit `/Fibro/...` of
  `github.io`. PWA met service worker die per `?v=` cachet (de vingerafdruk van `bouw-site.mjs`, zie Werkwijze).
- Supabase-project `qmgatbphiplrfxrljtbe`. Edge function `stuur-push` (verify_jwt false).
- Teksten: `taal.js` + `taal-en.js` (de Nederlandse zin is de sleutel; in het Engels `{app}` voor de appnaam).
  (Een hoger `?v=` hoeft niet meer.)
- Interne namen (`fibro_`-sleutels, FibroDB, FIBRO-codes) blijven bewust "fibro".
- Kleurstijl: knoppen `#8b3fd1` met witte letters, achtergrond app `#1a0a2e`, lichte accenten `#c084fc`.
  Inloggen/uitnodiging/tikscherm en het app-icoon: verloop `#8b3fd1` → `#6a2bab` → `#1a0a2e`.
- App-icoon: `tests/gen/logo_bouw.py` (tekent alle formaten opnieuw).
