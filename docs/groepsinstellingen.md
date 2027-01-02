# Groepsinstellingen: Owner, rangen en besloten groep

De gewone route is **Chat → groep openen → tandwiel → Instellingen**.
Iedereen die lid is van de groep ziet dit tandwiel op telefoon en pc. Owners kunnen instellingen wijzigen; Contributors en Readers kunnen ze bekijken. Dit werkt ook voor bestaande groepen.

- **Rangbadges instellen**: badges aan/uit, zichtbaar voor alleen Owner of iedereen, en per groepslid de rangslider.
- **Rollen beheren**: Owner behoudt het beheer. Een Contributor kan deelnemen zoals voorheen. Een Reader kan berichten lezen en akkoord geven, maar geen chatberichten, reacties of media plaatsen. Reader is in de database beveiligd; oudere clients krijgen bij versturen ook geen toegang.
- **Besloten groep**: klik **Akkoord vragen**. Iedere deelnemer krijgt bij het openen van de groep de vraag en een eigen aanklikbaar segment. Groen betekent akkoord. De Owner kan pas na ieders akkoord **Groep definitief besloten maken** kiezen. Leden kunnen niet namens iemand anders stemmen. Ledenwijzigingen tijdens de stemming maken de ronde ongeldig. Een besloten groep kan geen nieuwe leden krijgen; een lid kan wel zelf vertrekken.

## Database-update

Een Owner kan de paarse groepskaart in de chatlijst drie seconden ingedrukt houden. Dan verschijnt **Wilt u de groep verwijderen?** met **Ja / Nee**. Nee of Escape annuleert. Ja verwijdert de groep, leden, berichten, rangen en akkoordgegevens voor iedereen. Alleen na serverbevestiging verdwijnt de kaart. De server controleert opnieuw de actuele Owner-rol; Readers en Contributors mogen dit niet. Dit is opgenomen in dezelfde SQL-herstelbundel voor Marcel.

De schema-uitbreiding staat in `sql/groep-instellingen-aanvulling.sql`. Voor een schone, herhaalbare installatie is `sql/groep-instellingen-herstel.sql` de samengestelde bundel van de rangtabellen, rollen/besloten groep en deze uitbreiding. Voer de bundel uit na `sql/groepen.sql` in de Supabase SQL Editor van project `qmgatbphiplrfxrljtbe`.

De live server was gecontroleerd en mist de rangtabel/-kolommen en de nieuwe RPC. Daarom tonen de clients nu een concrete melding dat de database-update nodig is, houden ze writes uit en geven ze een herlaadknop. De productie-SQL is nog niet uitgevoerd: het beschikbare Supabase-account heeft geen toegang tot dit project. Ook na deployment moet de browserproef tegen de echte projectfuncties slagen voordat dit live gedrag als hersteld geldt.

De stem-RPC's dragen een UUID per akkoordronde; oude of achtergebleven verzoeken kunnen daardoor geen volgende stemming afronden. De lijst met deelnemers wordt met de serverronde vergeleken. Realtime broadcastbeleid wordt door Supabase bij kanaalverbinding gecachet; de app heropent het kanaal na een rolverandering, terwijl de database-RLS de opgeslagen chatberichten blijft afdwingen.

Bestaande interne rollen `beheerder` en `lid` blijven behouden voor compatibiliteit met bestaande functies. In de interface heten die Owner en Contributor. De nieuwe interne waarde `lezer` heet Reader.

Zonder de database-update blijven de nieuwe instellingen zichtbaar, met een melding dat de serverfunctie nog niet beschikbaar is. Er wordt dan geen lokale schijnstemming of schijnrol opgeslagen.

## Controles

- `node tests/ui/test-groep-besloten.mjs`: eigen segment, unanimiteit, Owner-knoppen en eindstatus.
- `node tests/ui/test-groepsrangen.mjs`: de bestaande 14 rangbadges.
- `node tests/tools/groep-rollen-besloten-database.mjs` (PGlite vereist, eventueel `PGLITE_MODULE`): herhaalbare migratie, rechten, Reader-RLS, eigen stem, weigeren, unanimiteit en blokkeren van nieuwe leden.
- `tests/tools/proef277.py` navigeert door de echte groepspagina en controleert pc-instellingen, ranginstellingen, Reader en een akkoordronde met drie leden.
- `node tests/groep/test-groepsbeleid.mjs` controleert Blood/WASM-integriteit, randwaarden, rollen, begrensde requests en SQL-bundelconsistentie.
- `node tests/groep/test-groepsdatabase.mjs` draait de herhaalbare migratie tegen PGlite en controleert rollen, privébadges, rondeverloop en Reader-RLS.
