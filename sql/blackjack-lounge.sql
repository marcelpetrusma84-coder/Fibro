-- Eerst casino-tokens.sql en casino-volwassen.sql. De 18+-lounge deelt op de server
-- omdat een complete reeks overwinningen 500 tokens oplevert.
begin;

create table if not exists public.blackjack_lounge_spel (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sessie uuid not null,
  ronde uuid not null,
  doel integer not null check (doel between 2 and 10),
  niveau text not null,
  versie integer not null default 0,
  gewonnen integer not null default 0,
  winnaar integer,
  bonus integer not null default 0,
  stapel text[] not null,
  hand text[] not null,
  dealer text[] not null,
  laatste jsonb not null,
  tempominuut timestamptz not null default date_trunc('minute', now()),
  tempo integer not null default 0
);
alter table public.blackjack_lounge_spel add column if not exists bonusdag date;                          -- 31 dec 2026
alter table public.blackjack_lounge_spel add column if not exists bonusvandaag integer not null default 0;
alter table public.blackjack_lounge_spel enable row level security;
revoke all on public.blackjack_lounge_spel from public, anon, authenticated;

create or replace function public.blackjack_lounge_telling(kaarten text[], out totaal integer, out zacht boolean)
language plpgsql immutable
set search_path = pg_catalog, pg_temp
as $$
declare
  kaart text;
  waarde text;
  azen integer := 0;
begin
  totaal := 0;
  foreach kaart in array kaarten loop
    waarde := substr(kaart, 2);
    if waarde = 'A' then
      azen := azen + 1;
      totaal := totaal + 11;
    elsif waarde in ('B', 'V', 'H') then
      totaal := totaal + 10;
    else
      totaal := totaal + waarde::integer;
    end if;
  end loop;
  while totaal > 21 and azen > 0 loop
    totaal := totaal - 10;
    azen := azen - 1;
  end loop;
  zacht := azen > 0;
end;
$$;
revoke all on function public.blackjack_lounge_telling(text[]) from public, anon, authenticated;

create or replace function public.blackjack_lounge(
  p_sessie uuid, p_ronde uuid, p_actie text, p_versie integer, p_doel integer, p_niveau text,
  p_expected_user uuid
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  me uuid := public.casino_ik(p_expected_user);
  s public.blackjack_lounge_spel%rowtype;
  delen boolean := p_actie = 'deel';
  afronden boolean;
  kaart text;
  mijn_totaal integer;
  dealer_totaal integer;
  dealer_zacht boolean;
  grens integer;
  aantal integer;
  minuut timestamptz := date_trunc('minute', now());
begin
  if p_sessie is null or p_ronde is null or p_actie is null or p_actie not in ('deel', 'pak', 'blijf')
    or p_versie is null or p_versie < 0 or p_doel is null or p_doel not between 2 and 10
    or p_niveau is null or p_niveau not in ('makkelijk', 'normaal', 'moeilijk') then
    raise exception 'Invalid blackjack lounge action';
  end if;

  perform pg_advisory_xact_lock(hashtext('blackjack_lounge'), hashtext(me::text));
  select * into s from public.blackjack_lounge_spel where user_id = me;
  if s.sessie = p_sessie and s.ronde = p_ronde then
    -- Een opnieuw verstuurd verzoek leest de huidige stand terug.
    if delen or p_versie < s.versie or s.winnaar is not null then
      afronden := false;
    elsif p_versie = s.versie then
      s.versie := s.versie + 1;
      if p_actie = 'pak' then
        aantal := cardinality(s.stapel);
        kaart := s.stapel[aantal];
        s.stapel := s.stapel[1:aantal - 1];
        s.hand := array_append(s.hand, kaart);
        select totaal into mijn_totaal from public.blackjack_lounge_telling(s.hand);
        s.laatste := jsonb_build_object('soort', case when mijn_totaal > 21 then 'dood' else 'pak' end,
          'wie', 1, 'kaarten', array[kaart], 'totaal', mijn_totaal, 'eenentwintig', mijn_totaal = 21);
        afronden := mijn_totaal >= 21;
      else
        s.laatste := jsonb_build_object('soort', 'stop', 'wie', 1, 'kaarten', '[]'::jsonb);
        afronden := true;
      end if;
    else
      raise exception 'Invalid blackjack lounge revision';
    end if;
  elsif delen then
    if s.sessie = p_sessie and (s.winnaar is null or s.doel <> p_doel or s.niveau <> p_niveau or s.gewonnen >= s.doel) then
      raise exception 'Invalid blackjack lounge round';
    end if;
    s.tempo := case when s.tempominuut = minuut then s.tempo + 1 else 1 end;
    if s.tempo > 20 then raise exception 'Too many blackjack rounds'; end if;
    s.tempominuut := minuut;
    s.gewonnen := case when s.sessie = p_sessie then s.gewonnen else 0 end;
    s.user_id := me;
    s.sessie := p_sessie;
    s.ronde := p_ronde;
    s.doel := p_doel;
    s.niveau := p_niveau;
    s.versie := 0;
    s.winnaar := null;
    s.bonus := 0;
    s.bonusvandaag := coalesce(s.bonusvandaag, 0);
    select array_agg(kleur || waarde order by random()) into s.stapel
      from unnest(array['h','r','k','s']) as kleuren(kleur)
      cross join unnest(array['2','3','4','5','6','7','8','9','10','B','V','H','A']) as waarden(waarde);
    s.hand := array[s.stapel[1], s.stapel[3]];
    s.dealer := array[s.stapel[2], s.stapel[4]];
    s.stapel := s.stapel[5:52];
    s.laatste := jsonb_build_object('soort', 'deel', 'wie', 0, 'kaarten', '[]'::jsonb);
    select totaal = 21 into afronden from public.blackjack_lounge_telling(s.hand);
  else
    raise exception 'Blackjack lounge round not found';
  end if;

  if afronden then
    select totaal into mijn_totaal from public.blackjack_lounge_telling(s.hand);
    select totaal, zacht into dealer_totaal, dealer_zacht from public.blackjack_lounge_telling(s.dealer);
    while mijn_totaal <= 21 and cardinality(s.stapel) > 0 loop
      grens := case
        when s.niveau = 'makkelijk' then 13 + floor(random() * 6)::integer
        when s.niveau = 'moeilijk' and ((dealer_totaal = 17 and dealer_zacht) or cardinality(s.hand) >= 4) then 18
        else 17 end;
      exit when dealer_totaal >= grens;
      aantal := cardinality(s.stapel);
      s.dealer := array_append(s.dealer, s.stapel[aantal]);
      s.stapel := s.stapel[1:aantal - 1];
      select totaal, zacht into dealer_totaal, dealer_zacht from public.blackjack_lounge_telling(s.dealer);
    end loop;
    s.winnaar := case when mijn_totaal > 21 then 2 when dealer_totaal > 21 or mijn_totaal > dealer_totaal then 1
      when mijn_totaal < dealer_totaal then 2 else 0 end;
    if s.winnaar = 1 then
      s.gewonnen := s.gewonnen + 1;
      if s.gewonnen = s.doel then
        perform public.casino_bij(me);
        -- 31 dec 2026: 50 tokens per kledingstuk (10 stuks = 500, zoals eerst) en hoogstens 1000 per dag. Eerst was het
        -- altijd 500, ook bij 2 stuks, zonder grens.
        if s.bonusdag is distinct from current_date then s.bonusdag := current_date; s.bonusvandaag := 0; end if;
        select greatest(0, least(50 * s.doel, 1000 - s.bonusvandaag, 1000000000 - saldo)) into s.bonus from public.casino_saldo where user_id = me;
        s.bonusvandaag := s.bonusvandaag + s.bonus;
        update public.casino_saldo set saldo = saldo + s.bonus, bijgewerkt = now() where user_id = me;
      end if;
    end if;
  end if;

  insert into public.blackjack_lounge_spel select s.*
    on conflict (user_id) do update set
      sessie = s.sessie, ronde = s.ronde, doel = s.doel, niveau = s.niveau, versie = s.versie,
      gewonnen = s.gewonnen, winnaar = s.winnaar, bonus = s.bonus, stapel = s.stapel,
      hand = s.hand, dealer = s.dealer, laatste = s.laatste, tempominuut = s.tempominuut, tempo = s.tempo,
      bonusdag = s.bonusdag, bonusvandaag = s.bonusvandaag;
  return jsonb_build_object(
    'versie', s.versie, 'hand', s.hand, 'ander', case when s.winnaar is not null then s.dealer end,
    'anderAantal', cardinality(s.dealer), 'stapelAantal', cardinality(s.stapel),
    'winnaar', s.winnaar, 'laatste', s.laatste, 'gewonnen', s.gewonnen, 'bonus', s.bonus);
end;
$$;
revoke all on function public.blackjack_lounge(uuid, uuid, text, integer, integer, text, uuid) from public, anon, authenticated;
grant execute on function public.blackjack_lounge(uuid, uuid, text, integer, integer, text, uuid) to authenticated;

commit;
