-- persoonlijk-blokkeren-4.sql (31 dec 2026, dusty van Tweakers): wie je blokkeert, kan dat echt niet zien.
-- Na sql/persoonlijk-blokkeren-3.sql en sql/vriendverzoek-groep.sql. Opnieuw uitvoeren kan geen kwaad.
--
-- In gewone woorden: bij blokkeren kreeg de vriendschap de status 'blocked', en die regel mocht de ander gewoon lezen.
-- Nu gaat de vriendschap echt weg, precies zoals bij verwijderen. Voor de ander is er dus geen verschil. Dat jullie
-- vrienden waren (en sinds wanneer) staat apart in gepauzeerde_vriendschap; daar komt de app niet bij. Haalt de laatste
-- van jullie zijn blokkade weg, dan zijn jullie weer vrienden. Koos je Verwijderen, dan niet.
begin;

create table if not exists public.gepauzeerde_vriendschap (
  een uuid not null references public.profiles(id) on delete cascade,
  twee uuid not null references public.profiles(id) on delete cascade,
  sinds timestamptz not null default now(),
  primary key (een, twee),
  check (een < twee)
);
create index if not exists gepauzeerde_vriendschap_twee on public.gepauzeerde_vriendschap (twee);
alter table public.gepauzeerde_vriendschap enable row level security;
revoke all on public.gepauzeerde_vriendschap from public, anon, authenticated;

create or replace function public.blokkeer_persoon(ander uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare mij uuid := auth.uid(); vriend_sinds timestamptz;
begin
  if mij is null or ander is null or ander = mij then return false; end if;
  if not exists (select 1 from profiles where id = ander) then return false; end if;

  insert into mijn_blokkades (blokkeerder_id, geblokkeerde_id)
  values (mij, ander) on conflict do nothing;

  select min(coalesce(f.created_at, now())) into vriend_sinds from friendships f
  where f.status in ('accepted', 'blocked')
    and ((f.user_id = mij and f.friend_id = ander) or (f.user_id = ander and f.friend_id = mij));
  if vriend_sinds is not null then
    insert into gepauzeerde_vriendschap (een, twee, sinds)
    values (least(mij, ander), greatest(mij, ander), vriend_sinds) on conflict do nothing;
    delete from friendships
    where (user_id = mij and friend_id = ander) or (user_id = ander and friend_id = mij);
  end if;
  return true;
end;
$function$;

create or replace function public.deblokkeer_persoon(ander uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare mij uuid := auth.uid(); vriend_sinds timestamptz;
begin
  if mij is null then return false; end if;
  delete from mijn_blokkades
  where blokkeerder_id = mij and geblokkeerde_id = ander;
  if not found then return false; end if;

  -- Weer vrienden, tenzij de ander jou ook blokkeerde
  if not exists (select 1 from mijn_blokkades
                 where blokkeerder_id = ander and geblokkeerde_id = mij) then
    delete from gepauzeerde_vriendschap
    where een = least(mij, ander) and twee = greatest(mij, ander)
    returning sinds into vriend_sinds;
    if vriend_sinds is not null then
      insert into friendships (user_id, friend_id, status, created_at)
      values (mij, ander, 'accepted', vriend_sinds), (ander, mij, 'accepted', vriend_sinds) on conflict do nothing;
      update vriendverzoeken set status = 'ja', beantwoord = now()
      where status = 'open' and ((van = mij and naar = ander) or (van = ander and naar = mij));
    end if;
  end if;
  return true;
end;
$function$;

create or replace function public.verwijder_geblokkeerde(ander uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare mij uuid := auth.uid();
begin
  if mij is null or ander is null then return false; end if;
  delete from mijn_blokkades where blokkeerder_id = mij and geblokkeerde_id = ander;
  if not found then return false; end if;
  delete from gepauzeerde_vriendschap
  where een = least(mij, ander) and twee = greatest(mij, ander);
  delete from friendships
  where (user_id = mij and friend_id = ander) or (user_id = ander and friend_id = mij);
  return true;
end;
$function$;

revoke execute on function public.blokkeer_persoon(uuid) from public, anon;
revoke execute on function public.deblokkeer_persoon(uuid) from public, anon;
revoke execute on function public.verwijder_geblokkeerde(uuid) from public, anon;
grant execute on function public.blokkeer_persoon(uuid) to authenticated;
grant execute on function public.deblokkeer_persoon(uuid) to authenticated;
grant execute on function public.verwijder_geblokkeerde(uuid) to authenticated;

-- Wie nu al geblokkeerd is: de vriendschap ook hier echt weg, en onthouden
insert into public.gepauzeerde_vriendschap (een, twee, sinds)
select least(f.user_id, f.friend_id), greatest(f.user_id, f.friend_id), min(coalesce(f.created_at, now()))
  from public.friendships f where f.status = 'blocked' and f.user_id <> f.friend_id
 group by 1, 2
on conflict do nothing;
delete from public.friendships where status = 'blocked';

commit;

-- Controle: verwacht 'rijen met status blocked: 0' en 'de app kan niet bij gepauzeerde_vriendschap: true'
select 'rijen met status blocked' as soort, count(*)::text as detail from public.friendships where status = 'blocked'
union all
select 'de app kan niet bij gepauzeerde_vriendschap',
       (not has_table_privilege('authenticated', 'public.gepauzeerde_vriendschap', 'select')
        and not has_table_privilege('anon', 'public.gepauzeerde_vriendschap', 'select'))::text;
