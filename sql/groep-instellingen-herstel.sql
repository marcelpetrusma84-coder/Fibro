-- Zelfstandige herstelbundel: rangbadges, rollen en besloten groepen.
-- Gegenereerd met tests/tools/groep-instellingen-bouw.mjs; niet met de hand aanpassen.
-- Productie vereist expliciete toestemming. De bestaande groepen.sql moet aanwezig zijn.
begin;
-- Optionele rangbadges in groepschats. Alleen de huidige beheerder mag ze beheren.
-- Eerst uitvoeren in Supabase voordat de functie in de webapp beschikbaar is.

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


-- Na sql/groepen.sql en sql/groep-rangen.sql uitvoeren. Herhaalbaar.
-- Nieuwe rollen en akkoordrondes: alle writes via gecontroleerde RPCs.

-- Group roles: keep the legacy DB name `beheerder` for the owner so existing RPCs
-- remain compatible; the app labels it Owner. Reader is read-only for chat messages.
alter table public.groep_leden drop constraint if exists groep_leden_rol_check;
alter table public.groep_leden add constraint groep_leden_rol_check check (rol in ('beheerder', 'lid', 'lezer'));

drop policy if exists groep_berichten_sturen on public.groep_berichten;
create policy groep_berichten_sturen on public.groep_berichten for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_groepslid(groep_id)
    and not public.ben_ik_geblokkeerd()
    and expires_at <= now() + interval '32 days'
    and not exists (select 1 from public.groep_leden l where l.groep_id = groep_berichten.groep_id and l.user_id = auth.uid() and l.rol = 'lezer')
  );

drop policy if exists groep_berichten_weghalen on public.groep_berichten;
create policy groep_berichten_weghalen on public.groep_berichten for delete to authenticated
  using (sender_id = auth.uid() and public.is_groepslid(groep_id)
    and not exists (select 1 from public.groep_leden l where l.groep_id=groep_berichten.groep_id and l.user_id=auth.uid() and l.rol='lezer'));

create or replace function public.groep_lid_rol_instellen(p_groep uuid, p_lid uuid, p_rol text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not exists (
    select 1 from public.groep_leden where groep_id = p_groep and user_id = auth.uid() and rol = 'beheerder'
  ) then raise exception 'alleen owner' using errcode = '42501'; end if;
  if p_rol is null or p_rol not in ('lid','lezer') then raise exception 'ongeldige rol' using errcode = '22023'; end if;
  if p_lid = auth.uid() then raise exception 'ownerrol kan niet worden gewijzigd' using errcode = '42501'; end if;
  update public.groep_leden set rol = p_rol where groep_id = p_groep and user_id = p_lid and rol <> 'beheerder';
  if not found then raise exception 'groepslid niet gevonden' using errcode = '22023'; end if;
end $$;
revoke execute on function public.groep_lid_rol_instellen(uuid, uuid, text) from public, anon;
grant execute on function public.groep_lid_rol_instellen(uuid, uuid, text) to authenticated;

alter table public.groepen add column if not exists besloten boolean not null default false;
create table if not exists public.groep_besloten_voorstellen (
  groep_id uuid primary key references public.groepen(id) on delete cascade,
  actief boolean not null default true,
  afgerond boolean not null default false,
  gestart_door uuid references public.profiles(id) on delete set null,   -- 31 dec 2026: anders kon hij zijn account niet verwijderen
  gestart_op timestamptz not null default now(),
  afgerond_op timestamptz
);
create table if not exists public.groep_besloten_stemmen (
  groep_id uuid not null references public.groep_besloten_voorstellen(groep_id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  akkoord boolean not null,
  bijgewerkt_op timestamptz not null default now(),
  primary key (groep_id, user_id),
  foreign key (groep_id, user_id) references public.groep_leden(groep_id, user_id) on delete cascade
);
alter table public.groep_besloten_voorstellen enable row level security;
alter table public.groep_besloten_stemmen enable row level security;
drop policy if exists groep_besloten_voorstel_lezen on public.groep_besloten_voorstellen;
create policy groep_besloten_voorstel_lezen on public.groep_besloten_voorstellen for select to authenticated using (public.is_groepslid(groep_id));
drop policy if exists groep_besloten_stem_lezen on public.groep_besloten_stemmen;
create policy groep_besloten_stem_lezen on public.groep_besloten_stemmen for select to authenticated using (public.is_groepslid(groep_id));
revoke all on public.groep_besloten_voorstellen, public.groep_besloten_stemmen from public, anon, authenticated;
grant select on public.groep_besloten_voorstellen, public.groep_besloten_stemmen to authenticated;

create or replace function public.groep_besloten_status(p_groep uuid)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare resultaat jsonb;
begin
  if auth.uid() is null or not public.is_groepslid(p_groep) then raise exception 'geen toegang' using errcode = '42501'; end if;
  select jsonb_build_object(
    'besloten', g.besloten,
    'actief', coalesce(p.actief, false),
    'afgerond', coalesce(p.afgerond, false),
    'gestart_op', p.gestart_op,
    'stemmen', coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'akkoord',s.akkoord)) from public.groep_besloten_stemmen s where s.groep_id=p_groep), '[]'::jsonb),
    'aantal', (select count(*) from public.groep_leden l where l.groep_id=p_groep)
  ) into resultaat
  from public.groepen g left join public.groep_besloten_voorstellen p on p.groep_id=g.id where g.id=p_groep;
  return resultaat;
end $$;

create or replace function public.groep_besloten_start(p_groep uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not exists (select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder') then raise exception 'alleen owner' using errcode = '42501'; end if;
  if (select besloten from public.groepen where id=p_groep for update) then raise exception 'groep is al besloten' using errcode = '22023'; end if;
  if exists (select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief) then return public.groep_besloten_status(p_groep); end if;
  insert into public.groep_besloten_voorstellen(groep_id,actief,afgerond,gestart_door,gestart_op,afgerond_op)
    values(p_groep,true,false,auth.uid(),now(),null)
    on conflict(groep_id) do update set actief=true,afgerond=false,gestart_door=auth.uid(),gestart_op=now(),afgerond_op=null;
  delete from public.groep_besloten_stemmen where groep_id=p_groep;
  return public.groep_besloten_status(p_groep);
end $$;

create or replace function public.groep_besloten_stem(p_groep uuid, p_akkoord boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not public.is_groepslid(p_groep) then raise exception 'geen toegang' using errcode = '42501'; end if;
  perform 1 from public.groepen where id=p_groep for update;
  if not exists (select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief and not afgerond) then raise exception 'er loopt geen akkoordronde' using errcode = '22023'; end if;
  insert into public.groep_besloten_stemmen(groep_id,user_id,akkoord,bijgewerkt_op) values(p_groep,auth.uid(),coalesce(p_akkoord,false),now())
    on conflict(groep_id,user_id) do update set akkoord=excluded.akkoord, bijgewerkt_op=now();
  return public.groep_besloten_status(p_groep);
end $$;

create or replace function public.groep_besloten_finaliseer(p_groep uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare totaal integer; ja integer;
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not exists (select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder') then raise exception 'alleen owner' using errcode = '42501'; end if;
  perform 1 from public.groepen where id=p_groep for update;
  if not exists (select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief and not afgerond) then raise exception 'er loopt geen akkoordronde' using errcode = '22023'; end if;
  select count(*) into totaal from public.groep_leden where groep_id=p_groep;
  select count(*) into ja from public.groep_besloten_stemmen where groep_id=p_groep and akkoord;
  if totaal < 1 or ja <> totaal then raise exception 'iedereen moet akkoord geven' using errcode = '22023'; end if;
  update public.groepen set besloten=true where id=p_groep;
  update public.groep_besloten_voorstellen set actief=false, afgerond=true, afgerond_op=now() where groep_id=p_groep and actief;
  return public.groep_besloten_status(p_groep);
end $$;

revoke execute on function public.groep_besloten_status(uuid), public.groep_besloten_start(uuid), public.groep_besloten_stem(uuid,boolean), public.groep_besloten_finaliseer(uuid) from public, anon;
grant execute on function public.groep_besloten_status(uuid), public.groep_besloten_start(uuid), public.groep_besloten_stem(uuid,boolean), public.groep_besloten_finaliseer(uuid) to authenticated;

-- Ook oude clients kunnen na finaliseren geen nieuw lid toevoegen. Bij ledenwissels
-- tijdens de stemming vervalt de ronde; de owner vraagt opnieuw akkoord aan de nieuwe groep.
create or replace function public.groep_besloten_leden_wijziging()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare g uuid; gesloten boolean;
begin
  g := case when tg_op='DELETE' then old.groep_id else new.groep_id end;
  select besloten into gesloten from public.groepen where id=g for update;
  if tg_op='INSERT' and gesloten then raise exception 'deze groep is definitief besloten' using errcode='42501'; end if;
  update public.groep_besloten_voorstellen set actief=false where groep_id=g and actief;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
revoke execute on function public.groep_besloten_leden_wijziging() from public, anon, authenticated;
drop trigger if exists groep_besloten_leden_wijziging on public.groep_leden;
create trigger groep_besloten_leden_wijziging before insert or delete on public.groep_leden
for each row execute function public.groep_besloten_leden_wijziging();


-- Additive repair, applied after groep-rangen.sql and groep-rollen-besloten.sql.
-- Production: review and authorize first. No groups or member assignments are deleted.

alter table public.groep_besloten_voorstellen add column if not exists ronde_id uuid not null default gen_random_uuid();

create or replace function public.groep_instellingen_status(p_groep uuid)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g public.groepen; eigenaar boolean;
begin
  if auth.uid() is null or not public.is_groepslid(p_groep) then raise exception 'geen toegang' using errcode='42501'; end if;
  select * into g from public.groepen where id=p_groep;
  select exists(select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder') into eigenaar;
  return jsonb_build_object('versie',2,'rollen_beschikbaar',true,'besloten_beschikbaar',true,
    'rangen_aan',g.rangen_aan,'rangen_alleen_beheerder',g.rangen_alleen_beheerder,
    'rangen',case when not g.rangen_alleen_beheerder or eigenaar then
      coalesce((select jsonb_agg(jsonb_build_object('user_id',r.user_id,'rang',r.rang)) from public.groep_rangen r where r.groep_id=p_groep),'[]'::jsonb)
      else '[]'::jsonb end);
end $$;

create or replace function public.groep_besloten_status(p_groep uuid)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_groepslid(p_groep) then raise exception 'geen toegang' using errcode='42501'; end if;
  return (select jsonb_build_object('besloten',g.besloten,'actief',coalesce(p.actief,false),'afgerond',coalesce(p.afgerond,false),
    'ronde_id',p.ronde_id,'gestart_op',p.gestart_op,
    'leden_ids',coalesce((select jsonb_agg(l.user_id order by l.user_id) from public.groep_leden l where l.groep_id=p_groep),'[]'::jsonb),
    'stemmen',coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'akkoord',s.akkoord)) from public.groep_besloten_stemmen s where s.groep_id=p_groep),'[]'::jsonb),
    'aantal',(select count(*) from public.groep_leden l where l.groep_id=p_groep))
    from public.groepen g left join public.groep_besloten_voorstellen p on p.groep_id=g.id where g.id=p_groep);
end $$;

create or replace function public.groep_besloten_start(p_groep uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not exists(select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder') then raise exception 'alleen owner' using errcode='42501'; end if;
  if (select besloten from public.groepen where id=p_groep) then raise exception 'groep is al besloten' using errcode='22023'; end if;
  if exists(select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief) then return public.groep_besloten_status(p_groep); end if;
  insert into public.groep_besloten_voorstellen(groep_id,actief,afgerond,gestart_door,gestart_op,afgerond_op,ronde_id)
    values(p_groep,true,false,auth.uid(),now(),null,gen_random_uuid())
    on conflict(groep_id) do update set actief=true,afgerond=false,gestart_door=auth.uid(),gestart_op=now(),afgerond_op=null,ronde_id=gen_random_uuid();
  delete from public.groep_besloten_stemmen where groep_id=p_groep;
  return public.groep_besloten_status(p_groep);
end $$;

create or replace function public.groep_besloten_stem_ronde(p_groep uuid,p_ronde uuid,p_akkoord boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not public.is_groepslid(p_groep) then raise exception 'geen toegang' using errcode='42501'; end if;
  if not exists(select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief and not afgerond and ronde_id=p_ronde) then raise exception 'akkoordronde gewijzigd' using errcode='22023'; end if;
  insert into public.groep_besloten_stemmen(groep_id,user_id,akkoord,bijgewerkt_op) values(p_groep,auth.uid(),coalesce(p_akkoord,false),now())
    on conflict(groep_id,user_id) do update set akkoord=excluded.akkoord,bijgewerkt_op=now();
  return public.groep_besloten_status(p_groep);
end $$;

create or replace function public.groep_besloten_finaliseer_ronde(p_groep uuid,p_ronde uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare totaal integer; ja integer;
begin
  perform 1 from public.groepen where id=p_groep for update;
  if auth.uid() is null or not exists(select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder') then raise exception 'alleen owner' using errcode='42501'; end if;
  if not exists(select 1 from public.groep_besloten_voorstellen where groep_id=p_groep and actief and not afgerond and ronde_id=p_ronde) then raise exception 'akkoordronde gewijzigd' using errcode='22023'; end if;
  select count(*) into totaal from public.groep_leden where groep_id=p_groep;
  select count(*) into ja from public.groep_besloten_stemmen s join public.groep_leden l on l.groep_id=s.groep_id and l.user_id=s.user_id where s.groep_id=p_groep and s.akkoord;
  if totaal<1 or ja<>totaal then raise exception 'iedereen moet akkoord geven' using errcode='22023'; end if;
  update public.groepen set besloten=true where id=p_groep;
  update public.groep_besloten_voorstellen set actief=false,afgerond=true,afgerond_op=now() where groep_id=p_groep;
  return public.groep_besloten_status(p_groep);
end $$;

-- Old clients cannot accidentally vote for, or finalize, a different membership round.
create or replace function public.groep_besloten_stem(p_groep uuid,p_akkoord boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin raise exception 'ververs de groep om deze akkoordronde te zien' using errcode='22023'; end $$;
create or replace function public.groep_besloten_finaliseer(p_groep uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin raise exception 'ververs de groep om deze akkoordronde te zien' using errcode='22023'; end $$;

revoke execute on function public.groep_instellingen_status(uuid),public.groep_besloten_stem_ronde(uuid,uuid,boolean),public.groep_besloten_finaliseer_ronde(uuid,uuid) from public,anon;
grant execute on function public.groep_instellingen_status(uuid),public.groep_besloten_stem_ronde(uuid,uuid,boolean),public.groep_besloten_finaliseer_ronde(uuid,uuid) to authenticated;

-- An additional restrictive policy: existing policies for other topics stay intact.
create or replace function public.groep_realtime_schrijven(onderwerp text,soort text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select case when soort='broadcast' and onderwerp ~ '^groep-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then not exists(
    select 1 from public.groep_leden where groep_id=substring(onderwerp from 7)::uuid and user_id=auth.uid() and rol='lezer') else true end;
$$;
revoke execute on function public.groep_realtime_schrijven(text,text) from public,anon;
grant execute on function public.groep_realtime_schrijven(text,text) to authenticated;
do $$ begin
  if to_regclass('realtime.messages') is not null then
    execute 'drop policy if exists groep_reader_broadcast on realtime.messages';
    execute 'create policy groep_reader_broadcast on realtime.messages as restrictive for insert to authenticated with check (public.groep_realtime_schrijven(realtime.topic(),extension))';
  end if;
end $$;
-- Owner deletes the whole group; foreign keys remove members, messages, ranks and votes atomically.
create or replace function public.groep_verwijderen(p_groep uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'niet ingelogd' using errcode='42501'; end if;
  perform 1 from public.groepen where id=p_groep for update;
  perform 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid() and rol='beheerder' for update;
  if not found then raise exception 'alleen de Owner kan de groep verwijderen' using errcode='42501'; end if;
  delete from public.groepen where id=p_groep;
  return true;
end $$;
revoke execute on function public.groep_verwijderen(uuid) from public, anon;
grant execute on function public.groep_verwijderen(uuid) to authenticated;
notify pgrst,'reload schema';

commit;
