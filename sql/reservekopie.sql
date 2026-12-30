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

commit;
