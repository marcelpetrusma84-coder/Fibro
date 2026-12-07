-- Optionele rangbadges in groepschats. Alleen de huidige beheerder mag ze beheren.
-- Eerst uitvoeren in Supabase voordat de functie in de webapp beschikbaar is.
begin;

alter table public.groepen add column if not exists rangen_aan boolean not null default false;
alter table public.groepen add column if not exists rangen_alleen_beheerder boolean not null default false;

create table if not exists public.groep_rangen (
  groep_id uuid not null,
  user_id uuid not null,
  rang smallint not null check (rang between 1 and 14),
  primary key (groep_id, user_id),
  foreign key (groep_id, user_id) references public.groep_leden(groep_id, user_id) on delete cascade
);

alter table public.groep_rangen enable row level security;
drop policy if exists groep_rangen_lezen on public.groep_rangen;
create policy groep_rangen_lezen on public.groep_rangen for select to authenticated
  using (public.is_groepslid(groep_id) and (
    not coalesce((select g.rangen_alleen_beheerder from public.groepen g where g.id = groep_rangen.groep_id), false)
    or exists (select 1 from public.groep_leden l where l.groep_id = groep_rangen.groep_id and l.user_id = auth.uid() and l.rol = 'beheerder')
  ));
revoke all on public.groep_rangen from public, anon, authenticated;
grant select on public.groep_rangen to authenticated;

create or replace function public.groep_rangen_aanzetten(p_groep uuid, p_aan boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.groep_leden
    where groep_id = p_groep and user_id = auth.uid() and rol = 'beheerder'
  ) then raise exception 'alleen de beheerder' using errcode = '42501'; end if;
  update public.groepen set rangen_aan = coalesce(p_aan, false) where id = p_groep;
end $$;

create or replace function public.groep_rangen_zichtbaarheid(p_groep uuid, p_alleen_beheerder boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.groep_leden
    where groep_id = p_groep and user_id = auth.uid() and rol = 'beheerder'
  ) then raise exception 'alleen de beheerder' using errcode = '42501'; end if;
  update public.groepen set rangen_alleen_beheerder = coalesce(p_alleen_beheerder, false) where id = p_groep;
end $$;

create or replace function public.groep_rang_instellen(p_groep uuid, p_lid uuid, p_rang integer)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.groep_leden
    where groep_id = p_groep and user_id = auth.uid() and rol = 'beheerder'
  ) then raise exception 'alleen de beheerder' using errcode = '42501'; end if;
  if p_rang is null or p_rang < 0 or p_rang > 14 then
    raise exception 'ongeldige rang' using errcode = '22023';
  end if;
  if not exists (select 1 from public.groep_leden where groep_id = p_groep and user_id = p_lid) then
    raise exception 'geen groepslid' using errcode = '22023';
  end if;
  if p_rang = 0 then
    delete from public.groep_rangen where groep_id = p_groep and user_id = p_lid;
  else
    insert into public.groep_rangen (groep_id, user_id, rang) values (p_groep, p_lid, p_rang)
    on conflict (groep_id, user_id) do update set rang = excluded.rang;
  end if;
end $$;

revoke execute on function public.groep_rangen_aanzetten(uuid, boolean), public.groep_rangen_zichtbaarheid(uuid, boolean), public.groep_rang_instellen(uuid, uuid, integer) from public, anon;
grant execute on function public.groep_rangen_aanzetten(uuid, boolean), public.groep_rangen_zichtbaarheid(uuid, boolean), public.groep_rang_instellen(uuid, uuid, integer) to authenticated;

commit;
