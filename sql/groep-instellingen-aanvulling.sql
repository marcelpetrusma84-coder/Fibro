-- Additive repair, applied after groep-rangen.sql and groep-rollen-besloten.sql.
-- Production: review and authorize first. No groups or member assignments are deleted.
begin;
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
