-- SharedNotes (5 dec 2026). Eerst spel-scores.sql (vrienden- en blokkadecontrole).
-- Uitvoeren in Supabase vraagt vooraf toestemming. Dit bestand is herhaalbaar.
-- Alleen eigenaar en expliciet gekozen, nog steeds geaccepteerde vrienden hebben toegang.
-- Alle schrijfacties lopen onder een lijstslot, controleren de versie en zijn herhaalbaar per aanvraag-id.
begin;

create table if not exists public.sharednotes_lijsten (
  id uuid primary key,
  eigenaar uuid not null references public.profiles(id) on delete cascade,
  titel text not null check (length(titel) between 1 and 80),
  thema text not null default 'supermarkt' check (thema in ('supermarkt', 'scrumboard', 'bouwmarkt')),
  versie bigint not null default 0,
  bijgewerkt timestamptz not null default now()
);
-- Ook bestaande SharedNotes-installaties kunnen Bouwmarkt veilig als thema opslaan.
alter table public.sharednotes_lijsten drop constraint if exists sharednotes_lijsten_thema_check;
alter table public.sharednotes_lijsten add constraint sharednotes_lijsten_thema_check
  check (thema in ('supermarkt', 'scrumboard', 'bouwmarkt'));
create table if not exists public.sharednotes_deelnemers (
  lijst uuid not null references public.sharednotes_lijsten(id) on delete cascade,
  gebruiker uuid not null references public.profiles(id) on delete cascade,
  primary key (lijst, gebruiker)
);
create index if not exists sharednotes_deelnemer on public.sharednotes_deelnemers(gebruiker, lijst);
create table if not exists public.sharednotes_regels (
  id uuid primary key,
  lijst uuid not null references public.sharednotes_lijsten(id) on delete cascade,
  tekst text not null check (length(tekst) between 1 and 4000),
  positie integer not null,
  afvinkbaar boolean not null default true,
  klaar boolean not null default false,
  vervallen boolean not null default false,
  verwijderd_door uuid references public.profiles(id) on delete set null,
  verwijderd_op timestamptz,
  beheerder_verborgen boolean not null default false,
  check (not (klaar and vervallen)),
  check (afvinkbaar or not klaar)
);
alter table public.sharednotes_regels add column if not exists verwijderd_door uuid references public.profiles(id) on delete set null;
alter table public.sharednotes_regels add column if not exists verwijderd_op timestamptz;
alter table public.sharednotes_regels add column if not exists beheerder_verborgen boolean not null default false;
create index if not exists sharednotes_volgorde on public.sharednotes_regels(lijst, positie);
create table if not exists public.sharednotes_aanvragen (
  aanvraag uuid primary key,
  lijst uuid not null references public.sharednotes_lijsten(id) on delete cascade,
  gebruiker uuid not null references public.profiles(id) on delete cascade,
  tijd timestamptz not null default now()
);
create index if not exists sharednotes_tempo on public.sharednotes_aanvragen(gebruiker, tijd);
-- Een deelnemer kan niet zelf verwijderen. Hij vraagt de beheerder om toestemming.
create table if not exists public.sharednotes_verzoeken (
  id uuid primary key,
  lijst uuid not null references public.sharednotes_lijsten(id) on delete cascade,
  regel uuid not null references public.sharednotes_regels(id) on delete cascade,
  gebruiker uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'ja', 'nee')),
  behandeld_door uuid references public.profiles(id) on delete set null,
  behandeld_op timestamptz,
  tijd timestamptz not null default now(),
  unique (regel, gebruiker)
);
create index if not exists sharednotes_verzoek_open on public.sharednotes_verzoeken(lijst, status);
alter table public.sharednotes_lijsten enable row level security;
alter table public.sharednotes_deelnemers enable row level security;
alter table public.sharednotes_regels enable row level security;
alter table public.sharednotes_aanvragen enable row level security;
alter table public.sharednotes_verzoeken enable row level security;
revoke all on public.sharednotes_lijsten, public.sharednotes_deelnemers,
  public.sharednotes_regels, public.sharednotes_aanvragen, public.sharednotes_verzoeken
  from public, anon, authenticated;

create or replace function public.sharednotes_toegang(p_lijst uuid, p_gebruiker uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select public.spel_speler_zichtbaar(p_gebruiker) and exists (
    select 1 from public.sharednotes_lijsten l where l.id = p_lijst
      and public.spel_speler_zichtbaar(l.eigenaar)
      and (l.eigenaar = p_gebruiker or (
        public.spel_vriend(p_gebruiker, l.eigenaar) and exists (
          select 1 from public.sharednotes_deelnemers d where d.lijst = l.id and d.gebruiker = p_gebruiker)))
  );
$$;
revoke all on function public.sharednotes_toegang(uuid, uuid) from public, anon, authenticated;

create or replace function public.sharednotes_snapshot(p_lijst uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select jsonb_build_object('id', l.id, 'eigenaar', l.eigenaar, 'titel', l.titel,
    'thema', l.thema, 'versie', l.versie, 'bijgewerkt', l.bijgewerkt,
    'deelnemers', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'naam', p.username) order by p.username)
      from public.profiles p where p.id = l.eigenaar or (exists (
        select 1 from public.sharednotes_deelnemers d where d.lijst = l.id and d.gebruiker = p.id)
        and public.spel_vriend(l.eigenaar, p.id) and public.spel_speler_zichtbaar(p.id))), '[]'::jsonb),
    'regels', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'tekst', r.tekst,
      'afvinkbaar', r.afvinkbaar, 'klaar', r.klaar, 'vervallen', r.vervallen,
      'verwijderd_op', r.verwijderd_op, 'beheerder_verborgen', r.beheerder_verborgen,
      'verwijderd_door', r.verwijderd_door, 'verwijderd_naam',
        (select p.username from public.profiles p where p.id = r.verwijderd_door)) order by r.positie, r.id)
      from public.sharednotes_regels r where r.lijst = l.id
        and (r.verwijderd_op is null or l.eigenaar = auth.uid())), '[]'::jsonb),
    'verzoeken', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'regel', v.regel,
      'gebruiker', v.gebruiker, 'naam', (select p.username from public.profiles p where p.id = v.gebruiker),
      'status', v.status, 'tijd', v.tijd) order by v.tijd desc)
      from public.sharednotes_verzoeken v where v.lijst = l.id
        and (v.gebruiker = auth.uid() or l.eigenaar = auth.uid())), '[]'::jsonb))
  from public.sharednotes_lijsten l where l.id = p_lijst;
$$;
revoke all on function public.sharednotes_snapshot(uuid) from public, anon, authenticated;

create or replace function public.sharednotes_overzicht(p_ik uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if auth.uid() is null or p_ik is distinct from auth.uid() then
    raise exception 'Authentication required' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(public.sharednotes_snapshot(l.id) order by l.bijgewerkt desc, l.id)
    from public.sharednotes_lijsten l where public.sharednotes_toegang(l.id, auth.uid())), '[]'::jsonb);
end;
$$;

create or replace function public.sharednotes_vrienden(p_ik uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if auth.uid() is null or p_ik is distinct from auth.uid() or not public.spel_speler_zichtbaar(auth.uid()) then
    raise exception 'Authentication required' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'naam', p.username) order by p.username)
    from public.profiles p where public.spel_vriend(auth.uid(), p.id)
      and public.spel_speler_zichtbaar(p.id)), '[]'::jsonb);
end;
$$;

create or replace function public.sharednotes_maken(p_id uuid, p_titel text, p_thema text, p_ik uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if auth.uid() is null or p_ik is distinct from auth.uid() or not public.spel_speler_zichtbaar(auth.uid()) then
    raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('sharednotes:' || auth.uid()::text, 0));
  if exists (select 1 from public.sharednotes_lijsten where id = p_id and eigenaar = auth.uid()) then
    return public.sharednotes_snapshot(p_id); end if;
  if (select count(*) from public.sharednotes_lijsten where eigenaar = auth.uid()) >= 30 then
    raise exception 'List limit reached' using errcode = '54000'; end if;
  if p_id is null or p_titel is null or length(btrim(p_titel)) not between 1 and 80
     or p_thema is null or p_thema not in ('supermarkt', 'scrumboard', 'bouwmarkt') then
    raise exception 'Invalid list' using errcode = '22023'; end if;
  insert into public.sharednotes_lijsten(id, eigenaar, titel, thema) values (p_id, auth.uid(), btrim(p_titel), p_thema);
  return public.sharednotes_snapshot(p_id);
end;
$$;

create or replace function public.sharednotes_wijzigen(
  p_lijst uuid, p_versie bigint, p_aanvraag uuid, p_actie jsonb, p_ik uuid
)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  l public.sharednotes_lijsten%rowtype;
  r public.sharednotes_regels%rowtype;
  buur public.sharednotes_regels%rowtype;
  soort text := p_actie->>'soort';
  ids uuid[];
  doel uuid;
  waarde boolean;
begin
  if auth.uid() is null or p_ik is distinct from auth.uid() then
    raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('sharednotes:' || auth.uid()::text, 0));
  select * into l from public.sharednotes_lijsten where id = p_lijst for update;
  if not found or not public.sharednotes_toegang(p_lijst, auth.uid()) then
    raise exception 'Access denied' using errcode = '42501'; end if;
  if exists (select 1 from public.sharednotes_aanvragen
    where aanvraag = p_aanvraag and lijst = p_lijst and gebruiker = auth.uid()) then
    return public.sharednotes_snapshot(p_lijst); end if;
  if p_versie is distinct from l.versie then
    raise exception 'List changed' using errcode = '40001'; end if;
  if p_aanvraag is null or p_actie is null or jsonb_typeof(p_actie) <> 'object' or soort is null then
    raise exception 'Invalid action' using errcode = '22023'; end if;
  if (select count(*) from public.sharednotes_aanvragen where gebruiker = auth.uid()
    and tijd > now() - interval '1 minute') >= 120 then
    raise exception 'Too many changes' using errcode = '54000'; end if;

  if soort = 'delen' then
    if l.eigenaar <> auth.uid() then raise exception 'Owner only' using errcode = '42501'; end if;
    if jsonb_typeof(p_actie->'vrienden') is distinct from 'array' or jsonb_array_length(p_actie->'vrienden') > 20 then
      raise exception 'Invalid friends' using errcode = '22023'; end if;
    select coalesce(array_agg(distinct value::uuid), '{}'::uuid[]) into ids
      from jsonb_array_elements_text(p_actie->'vrienden');
    foreach doel in array ids loop
      if not public.spel_vriend(auth.uid(), doel) or not public.spel_speler_zichtbaar(doel) then
        raise exception 'Friends only' using errcode = '42501'; end if;
    end loop;
    delete from public.sharednotes_deelnemers where lijst = p_lijst;
    insert into public.sharednotes_deelnemers(lijst, gebruiker) select p_lijst, unnest(ids);
  elsif soort = 'lijst' then
    if l.eigenaar <> auth.uid() then raise exception 'Owner only' using errcode = '42501'; end if;
    -- Het thema is een keuze bij aanmaken. Het blijft voor alle deelnemers hetzelfde.
    if p_actie ? 'thema' then raise exception 'Theme is fixed' using errcode = '42501'; end if;
    if p_actie ? 'titel' then
      if length(btrim(p_actie->>'titel')) not between 1 and 80 or p_actie->>'titel' is null then
        raise exception 'Invalid title' using errcode = '22023'; end if;
      update public.sharednotes_lijsten set titel = btrim(p_actie->>'titel') where id = p_lijst;
    end if;
  elsif soort = 'toevoegen' then
    if p_actie->>'tekst' is null or length(btrim(p_actie->>'tekst')) not between 1 and 4000 then
      raise exception 'Invalid text' using errcode = '22023'; end if;
    if (select count(*) from public.sharednotes_regels where lijst = p_lijst and verwijderd_op is null) >= 200
       or (select count(*) from public.sharednotes_regels where lijst = p_lijst) >= 1000 then
      raise exception 'Item limit reached' using errcode = '54000'; end if;
    insert into public.sharednotes_regels(id, lijst, tekst, positie, afvinkbaar)
      select (p_actie->>'id')::uuid, p_lijst, btrim(p_actie->>'tekst'), coalesce(max(positie), 0) + 1,
        coalesce((p_actie->>'afvinkbaar')::boolean, true) from public.sharednotes_regels where lijst = p_lijst;
  elsif soort = 'verzoeken' then
    -- Een deelnemer mag niet zelf verwijderen en vraagt het de beheerder.
    if l.eigenaar = auth.uid() then raise exception 'Owner does not request' using errcode = '22023'; end if;
    if p_actie->>'regel' is null or p_actie->>'verzoek' is null then
      raise exception 'Invalid request' using errcode = '22023'; end if;
    select * into r from public.sharednotes_regels where lijst = p_lijst and id = (p_actie->>'regel')::uuid;
    if not found or r.verwijderd_op is not null then raise exception 'Item missing' using errcode = '40001'; end if;
    insert into public.sharednotes_verzoeken(id, lijst, regel, gebruiker)
      values ((p_actie->>'verzoek')::uuid, p_lijst, r.id, auth.uid())
      -- 31 dec 2026: zei de beheerder nee, dan mag je het na een uur nog een keer vragen
      on conflict (regel, gebruiker) do update
        set id = excluded.id, status = 'open', behandeld_door = null, behandeld_op = null, tijd = clock_timestamp()
        where sharednotes_verzoeken.status = 'nee' and sharednotes_verzoeken.behandeld_op < clock_timestamp() - interval '1 hour';
    if not found and exists (select 1 from public.sharednotes_verzoeken where regel = r.id and gebruiker = auth.uid() and status = 'nee') then
      raise exception 'Asked too soon' using errcode = '54000'; end if;
  elsif soort = 'beslissen' then
    if l.eigenaar <> auth.uid() then raise exception 'Owner only' using errcode = '42501'; end if;
    waarde := (p_actie->>'waarde')::boolean;
    if waarde is null or p_actie->>'verzoek' is null then
      raise exception 'Invalid decision' using errcode = '22023'; end if;
    update public.sharednotes_verzoeken set status = case when waarde then 'ja' else 'nee' end,
      behandeld_door = auth.uid(), behandeld_op = clock_timestamp()
      where id = (p_actie->>'verzoek')::uuid and lijst = p_lijst and status = 'open';
    if not found then raise exception 'Request missing' using errcode = '40001'; end if;
  else
    select * into r from public.sharednotes_regels where lijst = p_lijst and id = (p_actie->>'id')::uuid;
    if not found then raise exception 'Item missing' using errcode = '40001'; end if;
    if r.verwijderd_op is not null and soort not in ('herstellen', 'verbergen') then
      raise exception 'Item deleted' using errcode = '40001'; end if;
    case soort
      when 'tekst' then
        if p_actie->>'tekst' is null or length(btrim(p_actie->>'tekst')) not between 1 and 4000 then
          raise exception 'Invalid text' using errcode = '22023'; end if;
        update public.sharednotes_regels set tekst = btrim(p_actie->>'tekst') where id = r.id;
      when 'klaar' then
        waarde := (p_actie->>'waarde')::boolean;
        if waarde is null or not r.afvinkbaar then raise exception 'Invalid checkbox' using errcode = '22023'; end if;
        update public.sharednotes_regels set klaar = waarde, vervallen = case when waarde then false else vervallen end where id = r.id;
      when 'vervallen' then
        waarde := (p_actie->>'waarde')::boolean;
        if waarde is null then raise exception 'Invalid cancellation' using errcode = '22023'; end if;
        update public.sharednotes_regels set vervallen = waarde, klaar = case when waarde then false else klaar end where id = r.id;
      when 'afvinkbaar' then
        waarde := (p_actie->>'waarde')::boolean;
        if waarde is null then raise exception 'Invalid checkbox' using errcode = '22023'; end if;
        update public.sharednotes_regels set afvinkbaar = waarde, klaar = case when waarde then klaar else false end where id = r.id;
      when 'verwijderen' then
        if l.eigenaar <> auth.uid() and not exists (
          select 1 from public.sharednotes_verzoeken
          where regel = r.id and gebruiker = auth.uid() and status = 'ja') then
          raise exception 'Owner only' using errcode = '42501'; end if;
        update public.sharednotes_regels set verwijderd_op = clock_timestamp(), verwijderd_door = auth.uid(),
          beheerder_verborgen = (auth.uid() = l.eigenaar) where id = r.id;
        delete from public.sharednotes_verzoeken where regel = r.id;
      when 'verbergen' then
        if l.eigenaar <> auth.uid() then raise exception 'Owner only' using errcode = '42501'; end if;
        waarde := (p_actie->>'waarde')::boolean;
        if waarde is null or r.verwijderd_op is null then raise exception 'Invalid deleted item' using errcode = '22023'; end if;
        update public.sharednotes_regels set beheerder_verborgen = waarde where id = r.id;
      when 'herstellen' then
        if l.eigenaar <> auth.uid() then raise exception 'Owner only' using errcode = '42501'; end if;
        if r.verwijderd_op is null then raise exception 'Item is not deleted' using errcode = '22023'; end if;
        if (select count(*) from public.sharednotes_regels where lijst = p_lijst and verwijderd_op is null) >= 200 then
          raise exception 'Item limit reached' using errcode = '54000'; end if;
        update public.sharednotes_regels set verwijderd_op = null, verwijderd_door = null, beheerder_verborgen = false where id = r.id;
        delete from public.sharednotes_verzoeken where regel = r.id;
      when 'verplaatsen' then
        if p_actie->>'richting' not in ('omhoog', 'omlaag') or p_actie->>'richting' is null then
          raise exception 'Invalid direction' using errcode = '22023'; end if;
        if p_actie->>'richting' = 'omhoog' then
          select * into buur from public.sharednotes_regels where lijst = p_lijst and verwijderd_op is null and positie < r.positie order by positie desc limit 1;
        else
          select * into buur from public.sharednotes_regels where lijst = p_lijst and verwijderd_op is null and positie > r.positie order by positie limit 1;
        end if;
        if buur.id is not null then
          update public.sharednotes_regels set positie = case when id = r.id then buur.positie else r.positie end where id in (r.id, buur.id);
        end if;
      else raise exception 'Invalid action' using errcode = '22023';
    end case;
  end if;
  update public.sharednotes_lijsten set versie = versie + 1, bijgewerkt = clock_timestamp() where id = p_lijst;
  insert into public.sharednotes_aanvragen(aanvraag, lijst, gebruiker) values (p_aanvraag, p_lijst, auth.uid());
  delete from public.sharednotes_aanvragen where gebruiker = auth.uid() and tijd < now() - interval '7 days';
  return public.sharednotes_snapshot(p_lijst);
end;
$$;

revoke all on function public.sharednotes_overzicht(uuid), public.sharednotes_vrienden(uuid),
  public.sharednotes_maken(uuid,text,text,uuid), public.sharednotes_wijzigen(uuid,bigint,uuid,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.sharednotes_overzicht(uuid), public.sharednotes_vrienden(uuid),
  public.sharednotes_maken(uuid,text,text,uuid), public.sharednotes_wijzigen(uuid,bigint,uuid,jsonb,uuid) to authenticated;
commit;
