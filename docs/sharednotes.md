# SharedNotes

De widget staat via `widgets.js` in de Store. Na toevoegen verschijnt hij op de eigen Home. Een lijst kan met maximaal twintig geaccepteerde vrienden worden gedeeld. Deelnemers lezen en bewerken dezelfde lijst. Alleen de eigenaar beheert deelnemers. Na intrekken van toegang, blokkeren of verbreken van de vriendschap weigert de server nieuwe lees- en schrijfverzoeken.

Regels zijn automatisch genummerd. De pijl omhoog staat links en de pijl omlaag staat helemaal rechts, zodat je op een telefoon niet snel de verkeerde raakt. De tekst blijft één regel met puntjes. Eén tik laat de regel als een journaalticker voorbijlopen; nog een tik stopt hem. Twee tikken (of dubbelklikken) openen de volledige tekst, bewerken, een afvinkvakje aan- of uitzetten, doorstrepen en verwijderen met bevestiging. Op een toetsenbord opent Enter meteen.

Supermarkt gebruikt een briefje met lijntjes en lokaal geladen Caveat-handschrift. Scrumboard toont dezelfde regels onder Open, Afgerond en Vervallen. Bouwmarkt gebruikt blauwdruklijnen, een werkbankpalet, veiligheidsgele nummering en een eigen gereedschapsillustratie. De nummering en pijlen blijven gebaseerd op de gehele lijst. De maker is beheerder en kiest het thema tijdens het aanmaken. Daarna staat het thema vast, ook voor de beheerder. Deelnemers bewerken regels, terwijl alleen de beheerder deelnemers kan toevoegen of verwijderen en de lijsttitel kan aanpassen. Deze rechten worden in de database gecontroleerd. De app haalt elke vijf seconden een nieuwe versie op zolang de pagina zichtbaar is. Een gesloten widget ruimt de timer op.

Het tandwiel in SharedNotes opent lokale instellingen voor lettertype (handschrift of standaard) en lettergrootte (klein, normaal of groot). Deze keuze geldt alleen voor de huidige browser en verandert het vaste lijstthema voor andere deelnemers niet. Het pictogram naast de titel maakt zichtbaar of de geselecteerde lijst gedeeld is. Bij nieuwe activiteit in een gedeelde lijst selecteert de widget die lijst; de laatst bekeken versie wordt per account op dit toestel bijgehouden.

Verwijderen bewaart de regel voor de beheerder. Deelnemers ontvangen verwijderde regels niet meer van de server. De beheerder ziet een apart gemarkeerde regel met de naam van de verwijderaar, kan deze voor zichzelf verbergen en via **Verwijderde regels** terugzien of terugzetten. Eigen verwijderingen zijn direct verborgen; verwijderen door iemand anders blijft eerst zichtbaar voor de beheerder. Alleen de beheerder kan herstellen of deze zichtbaarheid beheren. Verwijderde regels tellen niet mee bij de nummering en de voortgang. De bewaarlimiet is duizend regels inclusief verwijderhistorie per lijst.

Een deelnemer kan een regel niet zelf verwijderen. Klikt hij toch op **Verwijderen**, dan hoort en leest hij: “Sorry, you are not the master of this note.” Daarna kan hij toestemming vragen. De beheerder ziet het verzoek bovenaan de lijst, met de naam van de deelnemer en de regel, en kiest **Toestaan** of **Weigeren**. De deelnemer hoort en leest dan “Permission granted” of “Permission denied”. Na toestemming kan hij de regel verwijderen; na weigering blijft de regel staan. De stem gebruikt de Web Speech API van de browser, bij voorkeur een natuurlijke Engelse stem. Zonder stem op het toestel blijft de tekst gewoon zichtbaar.

## Server activeren

`sql/sharednotes.sql` uitvoeren vraagt vooraf toestemming van Marcel of Tijn. Voer het na `sql/spel-scores.sql` uit. Het gebruikt diens `spel_vriend` en `spel_speler_zichtbaar`. De migratie is herhaalbaar en heeft geen Edge Function nodig. Er is nog geen productieaanpassing uitgevoerd.

De tabelinhoud is afgeschermd voor rechtstreekse toegang, ook voor ingelogde gebruikers. Alleen de RPC's geven gecontroleerde toegang. Notitietekst wordt op de server opgeslagen en is in deze eerste versie niet end-to-end versleuteld. Delen is altijd een expliciete keuze in het venster Delen.

Schrijfacties controleren de lijstversie onder een database-slot. Bij een conflict wordt de nieuwste lijst opgehaald. Onzekere netwerkverzoeken kunnen met hetzelfde aanvraag-id opnieuw worden uitgevoerd. Daardoor wordt toevoegen of verplaatsen niet dubbel uitgevoerd wanneer alleen het antwoord verloren is gegaan. Verzoeken worden zeven dagen onthouden.

Maxima zijn dertig lijsten per eigenaar, tweehonderd regels per lijst, vierduizend tekens per regel en honderdtwintig wijzigingen per minuut per gebruiker. Titels hebben maximaal tachtig tekens.

## Bekijken en controleren

Open `tests/fixtures/sharednotes-preview.html` via de lokale webserver. De preview gebruikt uitsluitend verzonnen personen en gegevens in de lokale browseropslag. Met Bekijk als kun je toegang vóór en na delen bekijken. Een tweede tab kan dezelfde voorbeeldlijsten bewerken. Voorbeeld herstellen zet deze demonstratie terug.

- `node tests/ui/test-sharednotes.mjs` controleert de client, accountbinding, netwerkherhalingen en conflicten.
- `node tests/ui/test-widgets-lijst.mjs` controleert de aansluiting op Store en Home.
- `python -I tests/tools/proef399.py .` controleert de drie thema's en bewerkingen op 360 en 1280 pixels met Playwright. Deze test staat ook in `browsertests.txt`.
- `node tests/tools/sharednotes-database.mjs` voert de echte migratie tweemaal uit met PGlite (installeer zo nodig `npm install --no-save --no-package-lock @electric-sql/pglite@0.6.1`). Deze databasecontrole draait ook op GitHub. Getest zijn toegang vóór en na delen, weigeren van onbekenden, blokkades, intrekken van toegang, versies, identieke aanvraag-id's en de regelbewerkingen.

Hergebruikte bouwstenen zijn `sjabloon-widget.js`, het widgetregister, de lokale lettertypen en de bestaande vrienden- en blokkadecontrole. Er zijn geen wijzigingen aan bestaande chats of spellen nodig.
