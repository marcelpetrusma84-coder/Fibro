-- Stekky: rechten ronde 3 - de database nog wat strakker en sneller (11 dec 2026)
--
-- Gevonden met de controle van Supabase (Advisors) en tests/security/test-sql-regels.mjs. Niets hiervan verandert wat
-- de app doet; het sluit alleen deuren die niemand nodig heeft.
--
-- 1. Functies met "security definer" (die met de rechten van de database werken) zoeken voortaan nooit eerst in de
--    tijdelijke map van degene die belt (pg_temp achteraan in search_path). Zo kan niemand een nagemaakte tabel of
--    functie onder een functie schuiven. Bij 39 functies stond pg_temp er nog niet achteraan.
-- 2. TRUNCATE (alles in één keer leeghalen), TRIGGER en REFERENCES mogen bezoekers (anon) en ingelogde gebruikers
--    (authenticated) op geen enkele tabel. De app gebruikt ze nooit. Let op: TRUNCATE gaat langs de RLS-regels heen,
--    dus dit recht hoort er nooit te zijn. Via de app kon het niet (PostgREST kent geen TRUNCATE), maar dicht is dicht.
-- 3. De foto-opslag (Wallpapers en chat-fotos) wordt niet gebruikt en is leeg. Hij gaat op slot (niet openbaar) en
--    neemt alleen nog foto's tot 5 MB aan, mocht hij later toch gebruikt worden.
-- 4. Sneller: indexen bij zes verwijzingen (foreign keys) zonder index, en twee leesregels die auth.uid() voortaan één
--    keer per vraag uitrekenen in plaats van één keer per rij.
--
-- Opnieuw uitvoeren kan geen kwaad. Voer je later een ouder bestand uit sql/ opnieuw uit (dat een van deze functies
-- opnieuw maakt), voer dan daarna ook dit bestand opnieuw uit. Onderaan een controle: verwacht overal 0 (of 'ok').

begin;

-- 1. search_path met pg_temp achteraan
alter function public.ben_ik_geblokkeerd() set search_path = public, pg_temp;
alter function public.ben_ik_moderator() set search_path = public, pg_temp;
alter function public.bericht_push() set search_path = pg_catalog, pg_temp;
alter function public.beta_overzicht() set search_path = public, pg_temp;
alter function public.blokkeer_persoon(ander uuid) set search_path = public, pg_temp;
alter function public.chat_melding_teller() set search_path = pg_catalog, pg_temp;
alter function public.chat_melding_teller_voor(p_gebruiker uuid) set search_path = pg_catalog, pg_temp;
alter function public.controleer_leeftijd() set search_path = public, pg_temp;
alter function public.controleer_nieuw_account() set search_path = public, pg_temp;
alter function public.deblokkeer_persoon(ander uuid) set search_path = public, pg_temp;
alter function public.gastenboek_push() set search_path = pg_catalog, pg_temp;
alter function public.gebruik_invite(token_in text, gebruiker uuid) set search_path = public, pg_temp;
alter function public.gelezen_door(p_vriend uuid) set search_path = pg_catalog, pg_temp;
alter function public.groep_bericht_push() set search_path = pg_catalog, pg_temp;
alter function public.handle_new_user() set search_path = pg_catalog, pg_temp;
alter function public.is_geblokkeerd(wie uuid) set search_path = public, pg_temp;
alter function public.maak_vriendschap_via_invite(token_in text) set search_path = public, pg_temp;
alter function public.mijn_blokkade() set search_path = public, pg_temp;
alter function public.mijn_geblokkeerden() set search_path = public, pg_temp;
alter function public.nieuw_via_uitnodiger(uitnodiger uuid) set search_path = public, pg_temp;
alter function public.online_push() set search_path = pg_catalog, pg_temp;
alter function public.profiel_like_push() set search_path = pg_catalog, pg_temp;
alter function public.profiel_like_tellers(p_eigenaar uuid) set search_path = pg_catalog, pg_temp;
alter function public.registratie_stand() set search_path = public, pg_temp;
alter function public.spel_afspraak_push() set search_path = pg_catalog, pg_temp;
alter function public.spel_tijd_bevestigen(p_afspraak uuid) set search_path = pg_catalog, pg_temp;
alter function public.spel_tijd_voorstellen(p_vriend uuid, p_spel text, p_tijd timestamp with time zone, p_afspraak uuid) set search_path = pg_catalog, pg_temp;
alter function public.speltijd_meldingen() set search_path = pg_catalog, pg_temp;
alter function public.stem_op_poll(eigenaar_in uuid, poll_id_in text, optie_in integer, aantal_opties integer) set search_path = public, pg_temp;
alter function public.tel_actieve_dag() set search_path = public, pg_temp;
alter function public.tel_toestel(soort_in text) set search_path = public, pg_temp;
alter function public.uitnodiger_van_invite(token_in text) set search_path = public, pg_temp;
alter function public.uitnodiging_push() set search_path = pg_catalog, pg_temp;
alter function public.uitnodiging_vol(token_in text) set search_path = public, pg_temp;
alter function public.valideer_invite(token_in text) set search_path = public, pg_temp;
alter function public.verwijder_geblokkeerde(ander uuid) set search_path = public, pg_temp;
alter function public.vriendverzoek_push() set search_path = pg_catalog, pg_temp;
alter function public.zet_herstelsleutel(hash_in text) set search_path = public, pg_temp;
alter function public.zet_registratie_stand(stand_in text) set search_path = public, pg_temp;

-- 2. Geen TRUNCATE, TRIGGER of REFERENCES voor bezoekers en gebruikers (alle tabellen, ook toekomstige)
do $$
declare t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p') loop
    execute format('revoke truncate, trigger, references on public.%I from public, anon, authenticated', t.relname);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 3. Foto-opslag op slot, alleen foto's tot 5 MB
update storage.buckets
   set public = false,
       file_size_limit = 5 * 1024 * 1024,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
 where id in ('Wallpapers', 'chat-fotos');

-- 4a. Indexen bij verwijzingen zonder index
create index if not exists sharednotes_aanvragen_lijst_idx on public.sharednotes_aanvragen (lijst);
create index if not exists sharednotes_lijsten_eigenaar_idx on public.sharednotes_lijsten (eigenaar);
create index if not exists sharednotes_regels_verwijderd_door_idx on public.sharednotes_regels (verwijderd_door);
create index if not exists sharednotes_verzoeken_behandeld_door_idx on public.sharednotes_verzoeken (behandeld_door);
create index if not exists sharednotes_verzoeken_gebruiker_idx on public.sharednotes_verzoeken (gebruiker);
create index if not exists vriendverzoeken_groep_id_idx on public.vriendverzoeken (groep_id);

-- 4b. auth.uid() één keer per vraag (in plaats van per rij)
alter policy koningsjacht_read_own on public.koningsjacht_scores using (user_id = (select auth.uid()));
alter policy spel_scores_eigen_lezen on public.spel_scores using (user_id = (select auth.uid()));

commit;

-- Controle: verwacht overal 0 of 'ok'.
select 'security definer zonder pg_temp' as wat, count(*)::text as uitkomst
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosecdef
   and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%pg_temp%')
union all
select 'tabellen met TRUNCATE/TRIGGER/REFERENCES voor anon of authenticated', count(distinct table_name)::text
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated')
   and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES')
union all
select 'openbare foto-opslag', count(*)::text from storage.buckets where id in ('Wallpapers', 'chat-fotos') and public
union all
select 'leesregels met auth.uid() per rij',
       count(*)::text from pg_policies
 where schemaname = 'public' and policyname in ('koningsjacht_read_own', 'spel_scores_eigen_lezen')
   and qual !~* 'select auth\.uid'
union all
select 'indexen', case when count(*) = 6 then 'ok' else count(*)::text || ' van 6' end
  from pg_indexes where schemaname = 'public' and indexname in (
    'sharednotes_aanvragen_lijst_idx', 'sharednotes_lijsten_eigenaar_idx', 'sharednotes_regels_verwijderd_door_idx',
    'sharednotes_verzoeken_behandeld_door_idx', 'sharednotes_verzoeken_gebruiker_idx', 'vriendverzoeken_groep_id_idx');
