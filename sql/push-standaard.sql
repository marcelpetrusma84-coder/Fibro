-- push-standaard.sql (2 dec 2026): pushmeldingen rustiger. "🟢 Vriend komt online" en "❤️ Likes" staan voortaan
-- standaard UIT. Wie ze wil, zet ze zelf aan in ☰ > Pushmeldingen. De rest (berichten, bellen, spellen, vrienden,
-- buzz, gastenboek) blijft standaard aan.
-- Plakken in Supabase > SQL Editor > Run. Alles of niets: gaat er iets mis, dan verandert er niets. Nog een keer
-- uitvoeren kan geen kwaad: de bestaande keuzes worden maar EEN keer bijgewerkt (alleen zolang de oude standaard '{}'
-- er nog staat), dus wie daarna online of likes weer aanzette, houdt dat.
--
-- Zelfde lijst als STANDAARD_UIT in stuur-push en in pushmeldingen.js. Daar geldt ook: geen rij = deze standaard.
-- Bouwt voort op sql/pushmeldingen.sql (kolom chat_instellingen.push_uit en de functie zet_push).

begin;

-- 1. Een keer: iedereen die al een rij had krijgt online en like erbij (uit), en een nieuwe rij begint voortaan zo.
do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'chat_instellingen' and column_name = 'push_uit'
                and column_default = '''{}''::text[]') then
    update public.chat_instellingen
       set push_uit = (select coalesce(array_agg(distinct x order by x), '{}'::text[])
                         from unnest(push_uit || array['like', 'online']::text[]) as x),
           bijgewerkt = now();
    alter table public.chat_instellingen alter column push_uit set default '{like,online}';
  end if;
end
$$;

-- 2. zet_push: een nieuwe rij begint bij de standaard (online en like uit), niet meer bij "alles aan".
create or replace function public.zet_push(p_soort text, p_aan boolean)
returns text[]
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  uit text[];
begin
  if (select auth.uid()) is null then raise exception 'niet ingelogd'; end if;
  if p_soort is null or not (p_soort = any (array['buzz', 'spel', 'vriend', 'gastenboek', 'like', 'online'])) then
    raise exception 'onbekende soort melding';
  end if;
  insert into public.chat_instellingen (gebruiker_id, push_uit, bijgewerkt)
  values ((select auth.uid()), case when coalesce(p_aan, true) then array_remove(array['like', 'online']::text[], p_soort)
                                    else array_remove(array['like', 'online']::text[], p_soort) || p_soort end, now())
  on conflict (gebruiker_id) do update
    set push_uit = case when coalesce(p_aan, true)
                        then array_remove(public.chat_instellingen.push_uit, p_soort)
                        else array_remove(public.chat_instellingen.push_uit, p_soort) || p_soort end,
        bijgewerkt = now()
  returning push_uit into uit;
  return uit;
end
$$;
revoke execute on function public.zet_push(text, boolean) from public, anon;
grant execute on function public.zet_push(text, boolean) to authenticated;

commit;
