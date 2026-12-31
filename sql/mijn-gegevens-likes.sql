-- mijn-gegevens-likes.sql (4 nov 2026, v258): 'Mijn gegevens downloaden' laat ook de likes zien die je gaf en kreeg
-- (sql/profiel-likes.sql). Eerst profiel-likes.sql uitvoeren. Verder precies gelijk aan sql/mijn-gegevens-postbus.sql.
-- 31 dec 2026 (lijst van dusty van Tweakers): ook groepen, spellen, casino, SharedNotes, speltijden, vriendverzoeken,
-- chatinstellingen, gekoppelde apparaten en je reservekopie. Bij een spel dat nog loopt staan de kaarten die je nog niet mag
-- zien er niet in. Voegt iemand een tabel met gegevens over personen toe, zet hem dan ook hier.
-- Plakken in Supabase > SQL Editor > Run.
create or replace function public.mijn_gegevens()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare mij uuid := auth.uid();
begin
  if mij is null then raise exception 'Niet ingelogd'; end if;
  return jsonb_build_object(
    'uitleg', 'Alles wat Stekky op de server over jou bewaart. Berichten zijn op de server versleuteld; de app zet de leesbare tekst erbij als dat op dit toestel kan.',
    'gemaakt_op', now(),
    'account', (select jsonb_build_object('id', u.id, 'email', u.email, 'aangemaakt_op', u.created_at, 'laatst_ingelogd_op', u.last_sign_in_at)
                  from auth.users u where u.id = mij),
    'profiel', (select to_jsonb(p) from profiles p where p.id = mij),
    'vriendschappen', coalesce((select jsonb_agg(to_jsonb(f)) from friendships f where f.user_id = mij or f.friend_id = mij), '[]'::jsonb),
    'berichten', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at) from messages m where m.sender_id = mij or m.receiver_id = mij), '[]'::jsonb),
    'reacties', coalesce((select jsonb_agg(to_jsonb(r)) from reacties r where r.user_id = mij), '[]'::jsonb),
    'gastenboek', coalesce((select jsonb_agg(to_jsonb(g) order by g.created_at) from guestbook_entries g where g.profile_id = mij or g.author_id = mij), '[]'::jsonb),
    'uitnodigingen', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at) from invite_tokens i where i.created_by = mij or i.used_by = mij), '[]'::jsonb),
    'gelezen_tot', coalesce((select jsonb_agg(to_jsonb(l)) from laatst_gelezen l where l.gebruiker_id = mij), '[]'::jsonb),
    'door_jou_geblokkeerd', coalesce((select jsonb_agg(to_jsonb(b)) from mijn_blokkades b where b.blokkeerder_id = mij), '[]'::jsonb),
    'blokkades_door_moderator', coalesce((select jsonb_agg(to_jsonb(b) - 'door' - 'opgeheven_door') from blokkades b where b.gebruiker_id = mij), '[]'::jsonb),
    'meldingen_door_jou', coalesce((select jsonb_agg(to_jsonb(r)) from rapporten r where r.melder_id = mij), '[]'::jsonb),
    'pushmeldingen', coalesce((select jsonb_agg(to_jsonb(s)) from push_subscriptions s where s.user_id = mij), '[]'::jsonb),
    'poll_stemmen', coalesce((select jsonb_agg(to_jsonb(s)) from poll_stemmers s where s.stemmer_id = mij), '[]'::jsonb),
    'poll_uitslagen', coalesce((select jsonb_agg(to_jsonb(t)) from poll_tellers t where t.eigenaar_id = mij), '[]'::jsonb),
    'verborgen_berichten', coalesce((select jsonb_agg(to_jsonb(v)) from verborgen_berichten v where v.gebruiker_id = mij), '[]'::jsonb),
    'sleutel_kluis', coalesce((select jsonb_agg(to_jsonb(k)) from sleutel_kluis k where k.user_id = mij), '[]'::jsonb),
    'passkey_kluis', coalesce((select jsonb_agg(to_jsonb(k)) from passkey_kluis k where k.user_id = mij), '[]'::jsonb),
    'terugmeldingen', coalesce((select jsonb_agg(to_jsonb(tm) order by tm.created_at) from public.terugmeldingen tm where tm.user_id = mij), '[]'::jsonb),
    'profiel_postbus', coalesce((select jsonb_agg(to_jsonb(pp) order by pp.bijgewerkt) from public.profiel_post pp where pp.afzender = mij or pp.ontvanger = mij), '[]'::jsonb),
    'profiel_likes', coalesce((select jsonb_agg(to_jsonb(pl) order by pl.created_at) from public.profiel_likes pl where pl.liker = mij or pl.eigenaar = mij), '[]'::jsonb),
    'chat_instellingen', coalesce((select jsonb_agg(to_jsonb(c)) from public.chat_instellingen c where c.gebruiker_id = mij), '[]'::jsonb),
    'vriendverzoeken', coalesce((select jsonb_agg(to_jsonb(v) order by v.created_at) from public.vriendverzoeken v where v.van = mij or v.naar = mij), '[]'::jsonb),
    'groepen', coalesce((select jsonb_agg(to_jsonb(l) || jsonb_build_object('naam', g.naam, 'soort', g.soort) order by l.created_at)
                           from public.groep_leden l join public.groepen g on g.id = l.groep_id where l.user_id = mij), '[]'::jsonb),
    'groepsberichten_van_jou', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from public.groep_berichten b where b.sender_id = mij), '[]'::jsonb),
    'groepen_gelezen_tot', coalesce((select jsonb_agg(to_jsonb(l)) from public.groep_gelezen l where l.user_id = mij), '[]'::jsonb),
    'speltijden', coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at) from public.spel_afspraken a where a.speler_a = mij or a.speler_b = mij), '[]'::jsonb),
    'spelscores', coalesce((select jsonb_agg(to_jsonb(s) order by s.played_at) from public.spel_scores s where s.user_id = mij), '[]'::jsonb),
    'scores_neon_raiders', coalesce((select jsonb_agg(to_jsonb(s) order by s.played_at) from public.neon_raiders_scores s where s.user_id = mij), '[]'::jsonb),
    'scores_koningsjacht', coalesce((select jsonb_agg(to_jsonb(s) order by s.played_at) from public.koningsjacht_scores s where s.user_id = mij), '[]'::jsonb),
    'schaken_met_drie', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from public.chess_three_sessions s where s.host_id = mij or mij = any (s.player_ids)), '[]'::jsonb),
    'casino', jsonb_build_object(
      'geboortejaar', (select c.jaar from public.casino_geboortejaar c where c.user_id = mij),
      'saldo', (select to_jsonb(c) from public.casino_saldo c where c.user_id = mij),
      'inzetten', coalesce((select jsonb_agg(to_jsonb(c) order by c.geplaatst) from public.casino_inzetten c where c.user_id = mij), '[]'::jsonb),
      'video_poker', coalesce((select jsonb_agg(case when v.afgerond is null then to_jsonb(v) - 'kaarten' else to_jsonb(v) end order by v.gedeeld) from public.videopoker_rondes v where v.user_id = mij), '[]'::jsonb),
      'hoger_lager', coalesce((select jsonb_agg(case when h.afgerond is null then to_jsonb(h) - 'volgende' else to_jsonb(h) end order by h.gedeeld) from public.hogerlager_rondes h where h.user_id = mij), '[]'::jsonb),
      'fruitautomaat', coalesce((select jsonb_agg(to_jsonb(f) order by f.gedraaid) from public.fruitautomaat_rondes f where f.user_id = mij), '[]'::jsonb),
      'black_jack_lounge', (select to_jsonb(b) - 'stapel' - 'dealer' from public.blackjack_lounge_spel b where b.user_id = mij)),
    'sharednotes', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('regels', coalesce((select jsonb_agg(to_jsonb(r) order by r.positie) from public.sharednotes_regels r
                                                 where r.lijst = s.id and (r.verwijderd_op is null or s.eigenaar = mij)), '[]'::jsonb)) order by s.bijgewerkt)
                               from public.sharednotes_lijsten s
                              where s.eigenaar = mij or exists (select 1 from public.sharednotes_deelnemers d where d.lijst = s.id and d.gebruiker = mij)), '[]'::jsonb),
    'sharednotes_verzoeken', coalesce((select jsonb_agg(to_jsonb(v) order by v.tijd) from public.sharednotes_verzoeken v where v.gebruiker = mij), '[]'::jsonb),
    'store_downloads', coalesce((select jsonb_agg(to_jsonb(d) order by d.created_at) from public.store_downloads d where d.user_id = mij), '[]'::jsonb),
    'online_meldingen', coalesce((select jsonb_agg(to_jsonb(o) order by o.tijd) from public.online_meldingen o where o.ontvanger = mij), '[]'::jsonb),
    'gekoppelde_apparaten', coalesce((select jsonb_agg(to_jsonb(k) - 'session_id' order by k.gemaakt) from public.gekoppeld_apparaat k where k.user_id = mij), '[]'::jsonb),
    'reservekopie', coalesce((select jsonb_agg(jsonb_build_object('naam', o.name, 'gemaakt', o.created_at, 'bijgewerkt', o.updated_at, 'bytes', o.metadata->'size')) from storage.objects o
                                where o.bucket_id = 'reservekopie' and (storage.foldername(o.name))[1] = mij::text), '[]'::jsonb),
    'personen', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'public_key', p.public_key))
                            from profiles p
                           where p.id <> mij and p.id in (
                                 select case when m.sender_id = mij then m.receiver_id else m.sender_id end
                                   from messages m where m.sender_id = mij or m.receiver_id = mij
                                 union
                                 select case when f.user_id = mij then f.friend_id else f.user_id end
                                   from friendships f where f.user_id = mij or f.friend_id = mij
                                 union
                                 select case when g.profile_id = mij then g.author_id else g.profile_id end
                                   from guestbook_entries g where g.profile_id = mij or g.author_id = mij)), '[]'::jsonb)
  );
end
$function$;
