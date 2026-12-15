# Groepsinstellingen: Owner, rangen en besloten groep

De gewone route is **Chat → groep openen → tandwiel → Instellingen**.
Alleen de Owner ziet dit tandwiel. Dit werkt ook voor bestaande groepen.

- **Rangbadges instellen**: badges aan/uit, zichtbaar voor alleen Owner of iedereen, en per groepslid de rangslider.
- **Rollen beheren**: Owner behoudt het beheer. Een Contributor kan deelnemen zoals voorheen. Een Reader kan berichten lezen en akkoord geven, maar geen chatberichten, reacties of media plaatsen. Reader is in de database beveiligd; oudere clients krijgen bij versturen ook geen toegang.
- **Besloten groep**: klik **Akkoord vragen**. Iedere deelnemer krijgt bij het openen van de groep de vraag en een eigen aanklikbaar segment. Groen betekent akkoord. De Owner kan pas na ieders akkoord **Groep definitief besloten maken** kiezen. Leden kunnen niet namens iemand anders stemmen. Ledenwijzigingen tijdens de stemming maken de ronde ongeldig. Een besloten groep kan geen nieuwe leden krijgen; een lid kan wel zelf vertrekken.

## Database voor Marcel

Voer na `sql/groepen.sql` en `sql/groep-rangen.sql` de hele `sql/groep-rollen-besloten.sql` uit in Supabase SQL Editor (project `qmgatbphiplrfxrljtbe`). De gebruiker heeft toestemming gegeven om de update uit te voeren. Het ingelogde Supabase-account `valentijnpeters` heeft echter geen toegang tot het Stekky-project. Deze update is hier **niet op productie uitgevoerd**. Marcel kan hem uitvoeren of de benodigde projecttoegang verlenen.

Bestaande interne rollen `beheerder` en `lid` blijven behouden voor compatibiliteit met bestaande functies. In de interface heten die Owner en Contributor. De nieuwe interne waarde `lezer` heet Reader.

Zonder de database-update blijven de nieuwe instellingen zichtbaar, met een melding dat de serverfunctie nog niet beschikbaar is. Er wordt dan geen lokale schijnstemming of schijnrol opgeslagen.

## Controles

- `node tests/ui/test-groep-besloten.mjs`: eigen segment, unanimiteit, Owner-knoppen en eindstatus.
- `node tests/ui/test-groepsrangen.mjs`: de bestaande 14 rangbadges.
- `node tests/tools/groep-rollen-besloten-database.mjs` (PGlite vereist, eventueel `PGLITE_MODULE`): herhaalbare migratie, rechten, Reader-RLS, eigen stem, weigeren, unanimiteit en blokkeren van nieuwe leden.
- `proef277.py` navigeert door de echte groepspagina en controleert ranginstellingen, Reader en een akkoordronde met drie leden. Lokaal starten van Playwright is door Windows-piperechten geblokkeerd; die browserproef is hier dus niet als geslaagd afgetekend.
