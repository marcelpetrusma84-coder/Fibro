-- apparaat-koppelen.sql (30 dec 2026, Marcel): 🔗 een ander apparaat koppelen met een QR-code en 4 cijfers.
-- 31 dec 2026: voor 12 uur, of 'altijd' voor je eigen pc (blijvend). Mag gewoon opnieuw: bestaande koppelingen blijven.
-- Plakken in Supabase > SQL Editor > Run. Alles of niets: gaat er iets mis, dan verandert er niets.
--
-- In gewone woorden:
--   1. Het andere apparaat (niet ingelogd) vraagt een koppeling aan: koppel_nieuw(). Het toont een QR-code.
--   2. Je telefoon (wel ingelogd) scant die: koppel_bekijk(), en na je tik op Koppelen: koppel_akkoord(). De TELEFOON krijgt
--      4 cijfers te zien. Het andere apparaat ziet ze niet.
--   3. Je typt de cijfers in op het andere apparaat. De edge function apparaat-koppelen controleert ze met koppel_code()
--      (hoogstens 3 pogingen, 1 minuut geldig, één keer) en geeft het apparaat dan een EIGEN inlogpas.
--   4. De twee apparaten zoeken elkaar met koppel_sein(); daarna gaat alles rechtstreeks en versleuteld (koppelen.js).
-- Een koppeling stopt na 12 uur, of als je hem op je telefoon of op het apparaat zelf stopt: dan gaat de sessie weg.
-- Koos je op je telefoon 'mijn eigen apparaat' (blijvend), dan stopt hij pas als je Stekky daar een jaar niet opent. Is die
-- pc alleen uitgelogd (bijvoorbeeld door een nieuw wachtwoord), dan blijft de regel staan: de pc weet dan dat hij niets
-- hoeft te wissen (koppel_toestand). Twee eigen toestellen praten met elkaar op het kanaal toestellen-<jouw account>.
-- De server bewaart nooit wat er wordt overgezet, en van de inlogpas niets. Verzoeken zijn na een uur weg.
begin;

create table if not exists public.koppel_verzoek (
  id               uuid primary key default gen_random_uuid(),
  kort             text not null unique,
  geheim_hash      text not null,
  publiek          text not null check (length(publiek) between 80 and 200),
  naam             text not null check (length(naam) between 1 and 60),
  ip_hash          text not null,
  gemaakt          timestamptz not null default now(),
  tot              timestamptz not null default now() + interval '2 minutes',
  status           text not null default 'wacht' check (status in ('wacht', 'code', 'bezig', 'klaar', 'dicht')),
  user_id          uuid references auth.users(id) on delete cascade,
  telefoon_publiek text check (telefoon_publiek is null or length(telefoon_publiek) between 80 and 200),
  code             text,
  code_tot         timestamptz,
  pogingen         integer not null default 0,
  sein_apparaat    text check (sein_apparaat is null or length(sein_apparaat) <= 40000),
  sein_telefoon    text check (sein_telefoon is null or length(sein_telefoon) <= 40000)
);
alter table public.koppel_verzoek add column if not exists blijvend boolean not null default false;
create index if not exists koppel_verzoek_ip on public.koppel_verzoek (ip_hash, gemaakt);
create index if not exists koppel_verzoek_user on public.koppel_verzoek (user_id);

create table if not exists public.gekoppeld_apparaat (
  id         uuid primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null unique,
  naam       text not null,
  gemaakt    timestamptz not null default now(),
  tot        timestamptz not null default now() + interval '12 hours'
);
alter table public.gekoppeld_apparaat add column if not exists blijvend boolean not null default false;
create index if not exists gekoppeld_apparaat_user on public.gekoppeld_apparaat (user_id);

-- Deze twee kregen er iets bij; de oude vorm moet eerst weg
drop function if exists public.koppel_akkoord(uuid, text);
drop function if exists public.koppel_lijst();

-- Niemand komt rechtstreeks bij de tabellen; alles gaat via de functies hieronder
alter table public.koppel_verzoek enable row level security;
alter table public.gekoppeld_apparaat enable row level security;
revoke all on public.koppel_verzoek, public.gekoppeld_apparaat from public, anon, authenticated;

create or replace function public.koppel_sessie() returns uuid
language sql stable set search_path = pg_catalog, pg_temp as $$
  select nullif(auth.jwt() ->> 'session_id', '')::uuid
$$;

-- Is de sessie waarmee je dit vraagt zelf een gekoppeld (geleend) apparaat?
create or replace function public.koppel_ben_ik_geleend() returns boolean
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select exists (select 1 from public.gekoppeld_apparaat g where g.session_id = public.koppel_sessie())
$$;

create or replace function public.koppel_opruimen() returns void
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  delete from auth.sessions s using public.gekoppeld_apparaat g where s.id = g.session_id and g.tot < now();
  delete from public.gekoppeld_apparaat g where g.tot < now()
    or (not g.blijvend and not exists (select 1 from auth.sessions s where s.id = g.session_id));
  delete from public.koppel_verzoek where gemaakt < now() - interval '1 hour';
end $$;

-- 1. Het andere apparaat vraagt een koppeling aan (nog niet ingelogd)
create or replace function public.koppel_nieuw(p_publiek text, p_naam text) returns jsonb
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  tekens constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_ip text; v_kort text := ''; v_geheim text; v_bytes bytea; v_rij public.koppel_verzoek; i integer;
begin
  if p_publiek is null or p_publiek !~ '^[A-Za-z0-9+/=]{80,200}$' then raise exception 'ongeldig'; end if;
  v_ip := encode(sha256(convert_to(coalesce(split_part(
    coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1), ''), 'UTF8')), 'hex');
  if (select count(*) from public.koppel_verzoek where ip_hash = v_ip and gemaakt > now() - interval '10 minutes') >= 20 then
    raise exception 'te-vaak';
  end if;
  -- twee uuid's: 30 willekeurige bytes van de server (de vaste bytes van een uuid slaan we over)
  v_bytes := sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8'));
  for i in 0..7 loop v_kort := v_kort || substr(tekens, 1 + ((get_byte(v_bytes, i * 2) * 256 + get_byte(v_bytes, i * 2 + 1)) % 31), 1); end loop;
  v_geheim := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.koppel_verzoek (kort, geheim_hash, publiek, naam, ip_hash)
    values (v_kort, encode(sha256(convert_to(v_geheim, 'UTF8')), 'hex'), p_publiek,
            coalesce(nullif(left(regexp_replace(coalesce(p_naam, ''), '[^[:alnum:] .()/-]', '', 'g'), 60), ''), '?'), v_ip)
    returning * into v_rij;
  return jsonb_build_object('id', v_rij.id, 'kort', v_rij.kort, 'geheim', v_geheim, 'seconden', 120);
end $$;

-- Hoe staat het ermee? Alleen voor het apparaat dat de koppeling aanvroeg (het geheim)
create or replace function public.koppel_stand(p_id uuid, p_geheim text) returns jsonb
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select coalesce((
    select jsonb_build_object('status', case
        when v.status = 'wacht' and v.tot < now() then 'verlopen'
        when v.status = 'code' and v.code_tot < now() then 'verlopen'
        else v.status end,
      'seconden', greatest(0, floor(extract(epoch from (case when v.status = 'code' then v.code_tot else v.tot end) - now()))))
    from public.koppel_verzoek v
    where v.id = p_id and v.geheim_hash = encode(sha256(convert_to(coalesce(p_geheim, ''), 'UTF8')), 'hex')
  ), jsonb_build_object('status', 'dicht'))
$$;

-- 2. De telefoon bekijkt wat hij scande (er is dan nog niets gekoppeld)
create or replace function public.koppel_bekijk(p_kort text) returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, pg_temp as $$
declare v public.koppel_verzoek;
begin
  if auth.uid() is null then raise exception 'niet-ingelogd'; end if;
  if public.koppel_ben_ik_geleend() then raise exception 'geleend'; end if;
  select * into v from public.koppel_verzoek where kort = p_kort and status = 'wacht' and tot > now();
  if not found then return null; end if;
  return jsonb_build_object('id', v.id, 'publiek', v.publiek, 'naam', v.naam);
end $$;

-- ... en zegt ja: alleen de telefoon krijgt de 4 cijfers. p_blijvend = 'dit is mijn eigen apparaat', hoogstens 5 per persoon.
create or replace function public.koppel_akkoord(p_id uuid, p_publiek text, p_blijvend boolean default false) returns jsonb
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v_code text; v_b bytea; v_n integer;
begin
  if auth.uid() is null then raise exception 'niet-ingelogd'; end if;
  if public.koppel_ben_ik_geleend() then raise exception 'geleend'; end if;
  if p_publiek is null or p_publiek !~ '^[A-Za-z0-9+/=]{80,200}$' then raise exception 'ongeldig'; end if;
  if (select count(*) from public.koppel_verzoek where user_id = auth.uid() and gemaakt > now() - interval '1 hour') >= 15 then
    raise exception 'te-vaak';
  end if;
  if p_blijvend and (select count(*) from public.gekoppeld_apparaat where user_id = auth.uid() and blijvend and tot > now()) >= 5 then
    raise exception 'te-veel';
  end if;
  v_b := sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8'));
  v_code := lpad(((get_byte(v_b, 0)::bigint * 16777216 + get_byte(v_b, 1) * 65536 + get_byte(v_b, 2) * 256 + get_byte(v_b, 3)) % 10000)::text, 4, '0');
  update public.koppel_verzoek set status = 'code', user_id = auth.uid(), telefoon_publiek = p_publiek,
      code = v_code, code_tot = now() + interval '1 minute', pogingen = 0, blijvend = coalesce(p_blijvend, false)
    where id = p_id and status = 'wacht' and tot > now();
  get diagnostics v_n = row_count;
  if v_n = 0 then return null; end if;
  return jsonb_build_object('code', v_code, 'seconden', 60);
end $$;

-- De telefoon kijkt of de cijfers al zijn ingetypt
create or replace function public.koppel_voortgang(p_id uuid) returns jsonb
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select coalesce((select jsonb_build_object('status', case when v.status = 'code' and v.code_tot < now() then 'verlopen' else v.status end)
    from public.koppel_verzoek v where v.id = p_id and v.user_id = auth.uid()), jsonb_build_object('status', 'dicht'))
$$;

create or replace function public.koppel_afbreken(p_id uuid) returns void
language sql security definer set search_path = pg_catalog, pg_temp as $$
  update public.koppel_verzoek set status = 'dicht', code = null
    where id = p_id and user_id = auth.uid() and status in ('code', 'bezig')
$$;

-- 3. De cijfers controleren (alleen de edge function mag dit). Elke poging telt meteen, ook als er twee tegelijk komen.
create or replace function public.koppel_code(p_id uuid, p_geheim text, p_code text) returns jsonb
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v public.koppel_verzoek;
begin
  update public.koppel_verzoek set pogingen = pogingen + 1
    where id = p_id and status = 'code' and code_tot > now() and pogingen < 3
      and geheim_hash = encode(sha256(convert_to(coalesce(p_geheim, ''), 'UTF8')), 'hex')
    returning * into v;
  if not found then return jsonb_build_object('uitslag', 'verlopen'); end if;
  if p_code is not distinct from v.code then
    update public.koppel_verzoek set status = 'bezig', code = null where id = p_id;
    return jsonb_build_object('uitslag', 'goed', 'user_id', v.user_id, 'telefoon_publiek', v.telefoon_publiek);
  end if;
  if v.pogingen >= 3 then
    update public.koppel_verzoek set status = 'dicht', code = null where id = p_id;
    return jsonb_build_object('uitslag', 'op');
  end if;
  return jsonb_build_object('uitslag', 'fout', 'over', 3 - v.pogingen);
end $$;

-- De nieuwe sessie vastleggen (alleen de edge function). Mislukt dit, dan geeft de functie de inlogpas niet af.
create or replace function public.koppel_vastleggen(p_id uuid, p_sessie uuid) returns timestamptz
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v_tot timestamptz;
begin
  insert into public.gekoppeld_apparaat (id, user_id, session_id, naam, blijvend, tot)
    select v.id, v.user_id, p_sessie, v.naam, v.blijvend, now() + case when v.blijvend then interval '1 year' else interval '12 hours' end
      from public.koppel_verzoek v
      join auth.sessions s on s.id = p_sessie and s.user_id = v.user_id
      where v.id = p_id and v.status = 'bezig'
    returning tot into v_tot;
  if v_tot is null then raise exception 'niet-vastgelegd'; end if;
  update public.koppel_verzoek set status = 'klaar' where id = p_id;
  return v_tot;
end $$;

-- 4. Elkaar vinden: ieder zet zijn eigen seintje klaar en krijgt dat van de ander terug
create or replace function public.koppel_sein(p_id uuid, p_sein text default null) returns text
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v public.koppel_verzoek; v_apparaat boolean;
begin
  select * into v from public.koppel_verzoek where id = p_id and user_id = auth.uid() and status = 'klaar';
  if not found then return null; end if;
  v_apparaat := exists (select 1 from public.gekoppeld_apparaat g where g.id = p_id and g.session_id = public.koppel_sessie());
  if not v_apparaat and public.koppel_ben_ik_geleend() then return null; end if;
  if v_apparaat then
    if p_sein is not null then update public.koppel_verzoek set sein_apparaat = p_sein where id = p_id; end if;
    return v.sein_telefoon;
  end if;
  if p_sein is not null then update public.koppel_verzoek set sein_telefoon = p_sein where id = p_id; end if;
  return v.sein_apparaat;
end $$;

-- 5. De lijst op je telefoon, stoppen, en: mag dit apparaat nog?
create or replace function public.koppel_lijst() returns table (id uuid, naam text, gemaakt timestamptz, tot timestamptz, blijvend boolean, ingelogd boolean)
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select g.id, g.naam, g.gemaakt, g.tot, g.blijvend, s.id is not null from public.gekoppeld_apparaat g
    left join auth.sessions s on s.id = g.session_id
    where g.user_id = auth.uid() and g.tot > now() and not public.koppel_ben_ik_geleend()
      and (g.blijvend or s.id is not null)
    order by g.gemaakt desc
$$;

-- Vanaf je telefoon: elk apparaat van jou. Vanaf een gekoppeld apparaat: alleen zichzelf.
create or replace function public.koppel_stop(p_id uuid) returns boolean
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare v_sessie uuid;
begin
  delete from public.gekoppeld_apparaat g where g.id = p_id and g.user_id = auth.uid()
    and (g.session_id = public.koppel_sessie() or not public.koppel_ben_ik_geleend())
    returning g.session_id into v_sessie;
  if v_sessie is null then return false; end if;
  delete from auth.sessions s where s.id = v_sessie;
  update public.koppel_verzoek set status = 'dicht', code = null where koppel_verzoek.id = p_id;
  return true;
end $$;

-- Een eigen apparaat dat je gebruikt, blijft: het jaar begint dan opnieuw (hoogstens één keer per 5 dagen iets schrijven)
create or replace function public.koppel_geldig(p_id uuid) returns boolean
language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
begin
  update public.gekoppeld_apparaat g set tot = now() + interval '1 year'
    where g.id = p_id and g.user_id = auth.uid() and g.session_id = public.koppel_sessie() and g.blijvend
      and g.tot > now() and g.tot < now() + interval '360 days';
  return exists (select 1 from public.gekoppeld_apparaat g join auth.sessions s on s.id = g.session_id
    where g.id = p_id and g.user_id = auth.uid() and g.session_id = public.koppel_sessie() and g.tot > now());
end $$;

-- Voor een eigen apparaat dat niet meer is ingelogd: 'weg' = gestopt (of het account bestaat niet meer), dan wist het alles.
-- 'uitgelogd' = alleen de inlogpas is weg: niets wissen. Zonder inlog te vragen; het nummer is niet te raden en zegt verder niets.
create or replace function public.koppel_toestand(p_id uuid) returns text
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select coalesce((select case when exists (select 1 from auth.sessions s where s.id = g.session_id) then 'goed' else 'uitgelogd' end
    from public.gekoppeld_apparaat g where g.id = p_id and g.blijvend and g.tot > now()), 'weg')
$$;

revoke all on function public.koppel_sessie(), public.koppel_ben_ik_geleend(), public.koppel_opruimen(),
  public.koppel_nieuw(text, text), public.koppel_stand(uuid, text), public.koppel_bekijk(text), public.koppel_akkoord(uuid, text, boolean),
  public.koppel_voortgang(uuid), public.koppel_afbreken(uuid), public.koppel_toestand(uuid), public.koppel_code(uuid, text, text),
  public.koppel_vastleggen(uuid, uuid), public.koppel_sein(uuid, text), public.koppel_lijst(), public.koppel_stop(uuid),
  public.koppel_geldig(uuid) from public, anon, authenticated;
grant execute on function public.koppel_nieuw(text, text), public.koppel_stand(uuid, text), public.koppel_toestand(uuid) to anon, authenticated;
grant execute on function public.koppel_bekijk(text), public.koppel_akkoord(uuid, text, boolean), public.koppel_voortgang(uuid),
  public.koppel_afbreken(uuid), public.koppel_sein(uuid, text), public.koppel_lijst(), public.koppel_stop(uuid),
  public.koppel_geldig(uuid) to authenticated;
grant execute on function public.koppel_code(uuid, text, text), public.koppel_vastleggen(uuid, uuid) to service_role;

-- Je eigen toestellen zoeken elkaar op een eigen kanaal; alleen jij kunt erin, en wat er langskomt is versleuteld (eigentoestel.js)
do $$
begin
  if to_regclass('realtime.messages') is not null then
    drop policy if exists stekky_eigen_toestellen_lezen on realtime.messages;
    drop policy if exists stekky_eigen_toestellen_sturen on realtime.messages;
    create policy stekky_eigen_toestellen_lezen on realtime.messages for select to authenticated
      using (extension = 'broadcast' and (select realtime.topic()) = 'toestellen-' || (select auth.uid())::text);
    create policy stekky_eigen_toestellen_sturen on realtime.messages for insert to authenticated
      with check (extension = 'broadcast' and (select realtime.topic()) = 'toestellen-' || (select auth.uid())::text);
  end if;
end $$;

-- Elke 5 minuten: verlopen koppelingen uitloggen en oude verzoeken weg
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('stekky-koppelingen-opruimen', '*/5 * * * *', 'select public.koppel_opruimen()');
  end if;
end $$;

commit;
