-- reservekopie.sql (30 dec 2026, Marcel): 💾 een versleutelde reservekopie van je geomon, eigen levels, Citera en potjes.
-- Plakken in Supabase > SQL Editor > Run. Alles of niets.
--
-- In gewone woorden: een dichte opslagbak met voor iedereen hoogstens twee bestandjes: <jouw account>/1 en <jouw account>/2
-- (de nieuwste kopie en die van daarvoor), elk hoogstens 512 kB. Samen dus nooit meer dan 1 MB per persoon. Alleen jij kunt
-- bij jouw twee bestandjes. Wat erin zit, is op je telefoon versleuteld (reservekopie.js): de server kan het niet lezen.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('reservekopie', 'reservekopie', false, 524288, array['application/octet-stream'])
  on conflict (id) do update set public = false, file_size_limit = 524288, allowed_mime_types = array['application/octet-stream'];

drop policy if exists "reservekopie eigen lezen" on storage.objects;
drop policy if exists "reservekopie eigen maken" on storage.objects;
drop policy if exists "reservekopie eigen vervangen" on storage.objects;
drop policy if exists "reservekopie eigen weggooien" on storage.objects;

create policy "reservekopie eigen lezen" on storage.objects for select to authenticated
  using (bucket_id = 'reservekopie' and name in ((select auth.uid())::text || '/1', (select auth.uid())::text || '/2'));
create policy "reservekopie eigen maken" on storage.objects for insert to authenticated
  with check (bucket_id = 'reservekopie' and name in ((select auth.uid())::text || '/1', (select auth.uid())::text || '/2'));
create policy "reservekopie eigen vervangen" on storage.objects for update to authenticated
  using (bucket_id = 'reservekopie' and name in ((select auth.uid())::text || '/1', (select auth.uid())::text || '/2'))
  with check (bucket_id = 'reservekopie' and name in ((select auth.uid())::text || '/1', (select auth.uid())::text || '/2'));
create policy "reservekopie eigen weggooien" on storage.objects for delete to authenticated
  using (bucket_id = 'reservekopie' and name in ((select auth.uid())::text || '/1', (select auth.uid())::text || '/2'));

-- Welke kopieën mogen weg? Een jaar niet vernieuwd en in die tijd Stekky ook niet geopend, of het account bestaat niet meer.
-- Alleen de edge function reservekopie-opruimen mag dit vragen; die gooit ze echt weg.
create or replace function public.reservekopie_oud() returns table (naam text)
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select o.name from storage.objects o
    left join auth.users u on u.id::text = split_part(o.name, '/', 1)
    where o.bucket_id = 'reservekopie' and (u.id is null or (
      coalesce(o.updated_at, o.created_at) < now() - interval '1 year'
      and coalesce(u.last_sign_in_at, u.created_at) < now() - interval '1 year'
      and not exists (select 1 from auth.sessions s where s.user_id = u.id
        and greatest(s.updated_at, s.refreshed_at at time zone 'utc') > now() - interval '1 year')))
    limit 500
$$;
revoke all on function public.reservekopie_oud() from public, anon, authenticated;
grant execute on function public.reservekopie_oud() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.schedule('stekky-reservekopie-opruimen', '17 4 * * 1', $c$select net.http_post(
      url := 'https://qmgatbphiplrfxrljtbe.supabase.co/functions/v1/reservekopie-opruimen', body := '{}'::jsonb,
      headers := '{"Content-Type":"application/json"}'::jsonb)$c$);
  end if;
end $$;

commit;
