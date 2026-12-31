-- spel-afspraken.sql (2 dec 2026, Marcel): een speltijd afspreken na een gemiste spel-uitnodiging.
-- Plakken in Supabase > SQL Editor > Run. Alles of niets: gaat er iets mis, dan verandert er niets.
-- Opnieuw uitvoeren kan geen kwaad. Hoort bij spelafspraak.js en stuur-push (soorten spel-tijd, spel-afgesproken, spel-nu).
--
-- Zo werkt het:
--  1. Bram mist een uitnodiging van Marcel. In de chat staat dan een kaart (spelgemist:..., die zet stuur-push erin)
--     met 👤 Invite (meteen terug uitnodigen) en ⏰ Tijd instellen.
--  2. Bram kiest een tijd: spel_tijd_voorstellen(). Er komt een rij in spel_afspraken en een kaart in de chat
--     ('spelafspraak:<id>'). Marcel krijgt een pushmelding ("Bram wil Draughts spelen, vandaag om 20:00").
--  3. Marcel tikt ✅ Bevestigen (spel_tijd_bevestigen) of ⏰ Andere tijd (weer spel_tijd_voorstellen, nu door hem;
--     dan moet Bram bevestigen). Bij bevestigen krijgen ze allebei een melding "📅 Afgesproken".
--  4. Op de afgesproken tijd krijgen ze allebei "🎮 Het is tijd!" (pg_cron, elke minuut speltijd_meldingen()).
--
-- Alleen deze functies kunnen afspraken maken of veranderen (geen insert/update voor de app zelf), en alleen tussen
-- vrienden, niet als je geblokkeerd bent, met een tijd tussen nu + 1 minuut en over 30 dagen.
-- De meldingen gaan zoals altijd via stuur-push: de trigger stuurt alleen het id; stuur-push leest de rij zelf.
begin;

create extension if not exists pg_net with schema extensions;

create table if not exists public.spel_afspraken (
  id uuid primary key default gen_random_uuid(),
  spel text not null check (spel ~ '^[a-z][a-z0-9]{1,39}$'),
  speler_a uuid not null references auth.users(id) on delete cascade,   -- wie de eerste tijd voorstelde
  speler_b uuid not null references auth.users(id) on delete cascade,
  tijd timestamptz not null,
  voorgesteld_door uuid not null,                                       -- wie de huidige tijd koos (de ander bevestigt)
  status text not null default 'voorgesteld' check (status in ('voorgesteld', 'bevestigd')),
  herinnerd boolean not null default false,                             -- de melding "het is tijd" is verstuurd
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (speler_a <> speler_b),
  check (voorgesteld_door = speler_a or voorgesteld_door = speler_b)
);
create index if not exists spel_afspraken_a on public.spel_afspraken (speler_a);
create index if not exists spel_afspraken_b on public.spel_afspraken (speler_b);
create index if not exists spel_afspraken_tijd on public.spel_afspraken (tijd) where status = 'bevestigd' and not herinnerd;

alter table public.spel_afspraken enable row level security;
-- 31 dec 2026: hoe vaak de tijd het laatste uur veranderde (tegen spam)
alter table public.spel_afspraken add column if not exists keren integer not null default 0;
alter table public.spel_afspraken add column if not exists keren_sinds timestamptz not null default now();
revoke all on public.spel_afspraken from public, anon, authenticated;
grant select on public.spel_afspraken to authenticated;
drop policy if exists "Eigen spelafspraken lezen" on public.spel_afspraken;
create policy "Eigen spelafspraken lezen" on public.spel_afspraken
  for select to authenticated
  using ((select auth.uid()) = speler_a or (select auth.uid()) = speler_b);

-- Een tijd voorstellen: een nieuwe afspraak (p_afspraak leeg) of een andere tijd voor een bestaande.
-- Zet ook een kaart in de chat ('spelafspraak:<id>', van mij aan mijn vriend). Geeft het id van de afspraak terug.
create or replace function public.spel_tijd_voorstellen(p_vriend uuid, p_spel text, p_tijd timestamptz, p_afspraak uuid default null)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  ik uuid := auth.uid();
  r public.spel_afspraken;
  afspraak uuid;
begin
  if ik is null then raise exception 'niet ingelogd'; end if;
  if public.is_geblokkeerd(ik) then raise exception 'geblokkeerd'; end if;   -- 31 dec 2026: ook een blokkade door een moderator
  if p_vriend is null or p_vriend = ik then raise exception 'ongeldige vriend'; end if;
  if not exists (select 1 from public.friendships f where f.user_id = ik and f.friend_id = p_vriend and f.status = 'accepted') then
    raise exception 'geen vrienden';
  end if;
  if p_tijd is null or p_tijd < now() + interval '1 minute' or p_tijd > now() + interval '30 days' then
    raise exception 'ongeldige tijd';
  end if;
  if p_afspraak is null then
    if p_spel is null or p_spel !~ '^[a-z][a-z0-9]{1,39}$' then raise exception 'onbekend spel'; end if;
    -- tegen spam: hoogstens 20 nieuwe afspraken per uur
    if (select count(*) from public.spel_afspraken s where s.speler_a = ik and s.created_at > now() - interval '1 hour') >= 20 then
      raise exception 'te veel afspraken';
    end if;
    insert into public.spel_afspraken (spel, speler_a, speler_b, tijd, voorgesteld_door)
      values (p_spel, ik, p_vriend, p_tijd, ik)
      returning id into afspraak;
  else
    select * into r from public.spel_afspraken s where s.id = p_afspraak for update;
    if not found or ik not in (r.speler_a, r.speler_b) or p_vriend not in (r.speler_a, r.speler_b) then
      raise exception 'geen afspraak';
    end if;
    -- 31 dec 2026: elke andere tijd geeft een kaart en een melding, dus hoogstens 10 keer per uur per afspraak
    if r.keren_sinds > now() - interval '1 hour' and r.keren >= 10 then raise exception 'te veel afspraken'; end if;
    update public.spel_afspraken
       set tijd = p_tijd, voorgesteld_door = ik, status = 'voorgesteld', herinnerd = false, updated_at = now(),
           keren = case when r.keren_sinds > now() - interval '1 hour' then r.keren + 1 else 1 end,
           keren_sinds = case when r.keren_sinds > now() - interval '1 hour' then r.keren_sinds else now() end
     where id = r.id;
    afspraak := r.id;
  end if;
  insert into public.messages (sender_id, receiver_id, content) values (ik, p_vriend, 'spelafspraak:' || afspraak);
  return afspraak;
end
$$;
revoke execute on function public.spel_tijd_voorstellen(uuid, text, timestamptz, uuid) from public, anon;
grant execute on function public.spel_tijd_voorstellen(uuid, text, timestamptz, uuid) to authenticated;

-- De tijd van de ander bevestigen. Zet ook een kaart in de chat. Daarna krijgen ze allebei een melding.
create or replace function public.spel_tijd_bevestigen(p_afspraak uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  ik uuid := auth.uid();
  r public.spel_afspraken;
  ander uuid;
begin
  if ik is null then raise exception 'niet ingelogd'; end if;
  if public.is_geblokkeerd(ik) then raise exception 'geblokkeerd'; end if;   -- 31 dec 2026: ook een blokkade door een moderator
  select * into r from public.spel_afspraken s where s.id = p_afspraak for update;
  if not found or ik not in (r.speler_a, r.speler_b) then raise exception 'geen afspraak'; end if;
  ander := case when ik = r.speler_a then r.speler_b else r.speler_a end;
  if r.status = 'bevestigd' then return r.id; end if;      -- al bevestigd (twee keer tikken): niets doen
  if r.voorgesteld_door = ik then raise exception 'de ander moet bevestigen'; end if;
  if r.tijd < now() then raise exception 'te laat'; end if;
  if not exists (select 1 from public.friendships f where f.user_id = ik and f.friend_id = ander and f.status = 'accepted') then
    raise exception 'geen vrienden';
  end if;
  update public.spel_afspraken set status = 'bevestigd', updated_at = now() where id = r.id;
  insert into public.messages (sender_id, receiver_id, content) values (ik, ander, 'spelafspraak:' || r.id);
  return r.id;
end
$$;
revoke execute on function public.spel_tijd_bevestigen(uuid) from public, anon;
grant execute on function public.spel_tijd_bevestigen(uuid) to authenticated;

-- Melding bij een nieuw voorstel en bij bevestigen (stuur-push { afspraak_id })
create or replace function public.spel_afspraak_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform net.http_post(
      url := 'https://qmgatbphiplrfxrljtbe.supabase.co/functions/v1/stuur-push',
      body := jsonb_build_object('afspraak_id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 10000
    );
  exception when others then
    null; -- een melding mag nooit de afspraak tegenhouden
  end;
  return new;
end
$$;
revoke execute on function public.spel_afspraak_push() from public, anon, authenticated;

drop trigger if exists spel_afspraak_push on public.spel_afspraken;
create trigger spel_afspraak_push
  after insert or update of status, tijd, voorgesteld_door on public.spel_afspraken
  for each row
  execute function public.spel_afspraak_push();

-- Elke minuut: is het tijd voor een bevestigde afspraak? Dan allebei een melding (stuur-push { afspraak_nu }).
-- Hoogstens een keer (herinnerd), en niet meer als de tijd al een kwartier voorbij is. Oude afspraken (een week na
-- de tijd) gaan weg; de kaart in de chat zegt dan "voorbij".
create or replace function public.speltijd_meldingen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  for r in
    update public.spel_afspraken
       set herinnerd = true
     where status = 'bevestigd' and not herinnerd and tijd <= now() and tijd > now() - interval '15 minutes'
    returning id
  loop
    begin
      perform net.http_post(
        url := 'https://qmgatbphiplrfxrljtbe.supabase.co/functions/v1/stuur-push',
        body := jsonb_build_object('afspraak_nu', r.id),
        headers := jsonb_build_object('Content-Type', 'application/json'),
        timeout_milliseconds := 10000
      );
    exception when others then
      null;
    end;
  end loop;
  delete from public.spel_afspraken where tijd < now() - interval '7 days';
end
$$;
revoke execute on function public.speltijd_meldingen() from public, anon, authenticated;

select cron.unschedule('stekky-speltijd') where exists (select 1 from cron.job where jobname = 'stekky-speltijd');
select cron.schedule('stekky-speltijd', '* * * * *', $$select public.speltijd_meldingen()$$);

commit;

-- Controle (vijf keer true)
select
  to_regclass('public.spel_afspraken') is not null as tabel_bestaat,
  to_regprocedure('public.spel_tijd_voorstellen(uuid, text, timestamptz, uuid)') is not null as voorstellen_bestaat,
  to_regprocedure('public.spel_tijd_bevestigen(uuid)') is not null as bevestigen_bestaat,
  exists (select 1 from pg_trigger where tgname = 'spel_afspraak_push' and tgrelid = 'public.spel_afspraken'::regclass) as trigger_staat,
  exists (select 1 from cron.job where jobname = 'stekky-speltijd') as elke_minuut_gepland;
