# Server (Supabase)

*Hoort bij het pakhuis: [BOUWSTENEN.md](../../BOUWSTENEN.md).*

| Bouwsteen | Wat het doet |
|---|---|
| **Patroon voor een RPC** | `security definer`, `set search_path = pg_catalog, pg_temp`, eerst controleren wie je bent (zie `casino_ik` in `sql/casino-tokens.sql`), een tempo-grens per minuut, en `revoke all` op tabellen: alleen de functie mag erin. Herhaalbaar schrijven (`if not exists`, `create or replace`). |
| Edge functions in `supabase/functions/` | `stuur-push` (pushmeldingen), `rss-ophalen` (feeds via de server), `get-turn-credentials` (TURN-pasje), `fediverse` (inloggen bij Mastodon/PeerTube), `wachtwoord-reset`, `apparaat-koppelen` (4 cijfers controleren en een eigen inlogpas geven), `reservekopie-opruimen` (elke week oude reservekopieën weg). |
| `supabase/functions/_shared/netwerk.js` | **Gedeeld door edge functions die zelf iets van internet halen** (11 dec 2026): `privéIp(ip)` zegt of een adres bij een eigen netwerk hoort (ook IPv6-vormen als `::ffff:7f00:1`, 6to4 en Teredo). `rss-ophalen` en `fediverse` gebruiken hem; een nieuwe functie die adressen van gebruikers ophaalt ook (en `redirect: "manual"`, elke stap opnieuw controleren). Bij het uitrollen de map `_shared` meesturen. Getest in `tests/security/test-prive-adressen.mjs`. |
| `supabase/functions/_shared/blokkade.js` | **Is dit account nu geblokkeerd door een moderator?** (31 dec 2026) `isGeblokkeerd(supabase, id)` en `geblokkeerden(supabase, ids)`: dezelfde regel als `public.is_geblokkeerd()` in `sql/blokkeren.sql`, voor de serverfuncties. Een nieuwe serverfunctie met inloggen gebruikt hem ook. Getest in `tests/security/test-server-ronde-4.mjs`. |
| `supabase/functions/_shared/pushdienst.js` | **Een melding versturen zonder dat één telefoon de rest ophoudt** (31 dec 2026): `binnenTijd(belofte, ms)` (tijdslimiet), `samen(lijst, tegelijk, doe)` (een paar tegelijk) en `goedPushAdres(adres)` (alleen echte pushdiensten). Gebruikt door `stuur-push`. |
| `sql/rechten-ronde3.sql` | **Database strakker en sneller** (11 dec 2026): `pg_temp` achteraan in het `search_path` van alle security definer-functies, geen TRUNCATE/TRIGGER/REFERENCES voor `anon` en `authenticated` (ook niet op nieuwe tabellen), de ongebruikte foto-opslag op slot (5 MB, alleen foto's), indexen bij zes verwijzingen en `(select auth.uid())` in twee leesregels. Onderaan een controle. |
| SQL-bestanden in `sql/` | Elk bestand eenmaal uitvoeren in Supabase. Het overzicht staat in [Alleen voor één onderdeel](#server-sql). |

### Server (SQL)
Elk bestand in `sql/` hoort bij één onderdeel; de naam zegt waarbij.

- **Account en privacy:** `account-verwijderen.sql`, `mijn-gegevens-likes.sql`, `mijn-gegevens-postbus.sql`, `minimumleeftijd.sql`, `registratie-schakelaar.sql`, `passkey-kluis.sql`, `taal.sql`, `toon-online.sql`, `profielen-publiek-dicht.sql`, `profielrechten.sql`, `profielvelden.sql`, `profiel-versie.sql`, `profiel-post.sql`, `profiel-likes.sql`, `profiel-via-vrienden.sql`, `foto-etiketten.sql`.
- **Vrienden en blokkeren:** `vriendschap-rechten.sql`, `vriendverzoek-groep.sql`, `vriendverzoek-push.sql`, `uitnodiger-foto.sql`, `uitnodigingen-grens.sql`, `blokkeren.sql`, `blokkade-melding.sql`, `geblokkeerd-regels.sql`, `persoonlijk-blokkeren.sql`, `persoonlijk-blokkeren-2.sql`, `persoonlijk-blokkeren-3.sql`, `persoonlijk-blokkeren-4.sql` (31 dec 2026: blokkeren is voor de ander precies hetzelfde als verwijderen; de vriendschap wacht in `gepauzeerde_vriendschap`).
- **Chat en groep:** `berichten-bewaren.sql`, `berichten-verwijderen.sql`, `belregels.sql`, `gelezen-vinkjes.sql`, `ongelezen.sql`, `chat-melding-teller.sql`, `groepen.sql`, `groep-extra.sql`, `groep-geblokkeerd.sql`, `groep-onbekenden.sql`, `realtime-kanalen.sql`, `poll.sql`, `sharednotes.sql`.
- **Meldingen:** `pushmeldingen.sql`, `push-vanaf-server.sql`, `contact-push.sql`.
- **Spellen en Store:** `spel-scores.sql`, `spel-afspraken.sql` (speltijd afspreken, melding op de tijd), `koningsjacht-scores.sql`, `neon-raiders-scores.sql`, `schaken-drie-spelers.sql`, `casino-tokens.sql`, `videopoker.sql`, `casino-volwassen.sql`, `stekky-store.sql`, `stekky-store-iedereen.sql`.
- **Beheer en veiligheid:** `foutmeldingen.sql`, `terugmeldingen.sql`, `controle-alles.sql`, `database-groei.sql`, `fibro-plus-afschermen.sql`, `functies-afgeschermd.sql`, `rechten-ronde2.sql`, `rechten-ronde3.sql`.
