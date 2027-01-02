import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
try {
  await db.exec(`create role anon;create role authenticated;create schema auth;
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table profiles(id uuid primary key);create table groepen(id uuid primary key);
    create table groep_leden(groep_id uuid references groepen(id) on delete cascade,user_id uuid references profiles(id),rol text not null check(rol in('beheerder','lid')),primary key(groep_id,user_id));
    create table groep_berichten(id uuid primary key default gen_random_uuid(),groep_id uuid references groepen(id) on delete cascade,sender_id uuid references profiles(id),content text,expires_at timestamptz default now()+interval '31 days');
    alter table groep_berichten enable row level security;
    grant select on groepen,groep_leden to authenticated;grant select,insert,delete on groep_berichten to authenticated;
    create function is_groepslid(g uuid) returns boolean language sql stable security definer as $$select exists(select 1 from groep_leden where groep_id=g and user_id=auth.uid())$$;
    create function ben_ik_geblokkeerd() returns boolean language sql stable as $$select false$$;
    create schema realtime; create table realtime.messages(extension text);
    alter table realtime.messages enable row level security; grant usage on schema realtime to authenticated; grant insert on realtime.messages to authenticated;
    create function realtime.topic() returns text language sql stable as $$select current_setting('test.topic',true)$$;
    create policy existing_insert on realtime.messages for insert to authenticated with check(true);`)
  const sql=readFileSync(new URL('../../sql/groep-instellingen-herstel.sql',import.meta.url),'utf8')
  await db.exec(sql);await db.exec(sql)
  const g='00000000-0000-4000-8000-000000000001',owner='00000000-0000-4000-8000-000000000002',member='00000000-0000-4000-8000-000000000003',other='00000000-0000-4000-8000-000000000004'
  await db.query('insert into profiles values($1),($2),($3)',[owner,member,other]);await db.query('insert into groepen(id)values($1)',[g])
  await db.query("insert into groep_leden values($1,$2,'beheerder'),($1,$3,'lid')",[g,owner,member])
  const as=async id=>{await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.query("select set_config('test.topic',$1,false)",['groep-'+g])}
  const rpc=async(name,args)=> (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`,args)).rows[0].value
  await as(other);await assert.rejects(()=>rpc('groep_instellingen_status',[g]),e=>e.code==='42501')
  await as(member);await assert.rejects(()=>rpc('groep_rang_instellen',[g,member,1]),e=>e.code==='42501')
  await assert.rejects(()=>rpc('groep_lid_rol_instellen',[g,member,'lezer']),e=>e.code==='42501')
  await as(owner);await rpc('groep_rangen_aanzetten',[g,true]);await rpc('groep_rang_instellen',[g,member,14]);await rpc('groep_rang_instellen',[g,owner,1])
  assert.equal((await rpc('groep_instellingen_status',[g])).rangen.length,2)
  await rpc('groep_rangen_zichtbaarheid',[g,true]);await as(member)
  assert.equal((await rpc('groep_instellingen_status',[g])).rangen.length,0,'security-definer snapshot lekt geen privébadges')
  await as(owner);await rpc('groep_rang_instellen',[g,member,0]);await assert.rejects(()=>rpc('groep_rang_instellen',[g,member,15]),e=>e.code==='22023')
  await assert.rejects(()=>rpc('groep_lid_rol_instellen',[g,owner,'lezer']),e=>e.code==='42501')
  await rpc('groep_lid_rol_instellen',[g,member,'lezer']);await as(member)
  await assert.rejects(()=>db.query('insert into groep_berichten(groep_id,sender_id,content)values($1,$2,$3)',[g,member,'reader']),e=>e.code==='42501')
  await assert.rejects(()=>db.query("insert into realtime.messages values('broadcast')"),e=>e.code==='42501')
  await db.query("insert into realtime.messages values('presence')")
  assert.equal(await rpc('groep_realtime_schrijven',['ander-kanaal','broadcast']),true,'andere kanalen worden niet aangetast')
  await as(owner);const first=await rpc('groep_besloten_start',[g]);const token=first.ronde_id
  await rpc('groep_besloten_stem_ronde',[g,token,true]);await assert.rejects(()=>rpc('groep_besloten_finaliseer_ronde',[g,token]),e=>e.code==='22023')
  await as(member);await rpc('groep_besloten_stem_ronde',[g,token,false]);await as(owner)
  await assert.rejects(()=>rpc('groep_besloten_finaliseer_ronde',[g,token]),e=>e.code==='22023')
  await db.exec('reset role');await db.query("insert into groep_leden values($1,$2,'lid')",[g,other]);await as(owner)
  assert.equal((await rpc('groep_besloten_status',[g])).actief,false,'lidwissel maakt oude ronde ongeldig')
  const second=await rpc('groep_besloten_start',[g]);assert.notEqual(second.ronde_id,token)
  await assert.rejects(()=>rpc('groep_besloten_stem_ronde',[g,token,true]),e=>e.code==='22023')
  await assert.rejects(()=>rpc('groep_besloten_stem',[g,true]),e=>e.code==='22023','oude clients kunnen geen andere ronde bevestigen')
  for(const id of [owner,member,other]) {await as(id);await rpc('groep_besloten_stem_ronde',[g,second.ronde_id,true])}
  await as(member);await assert.rejects(()=>rpc('groep_besloten_finaliseer_ronde',[g,second.ronde_id]),e=>e.code==='42501')
  await as(owner);assert.equal((await rpc('groep_besloten_finaliseer_ronde',[g,second.ronde_id])).besloten,true)
  await db.exec('reset role');await db.query('delete from groep_leden where groep_id=$1 and user_id=$2',[g,other])
  await assert.rejects(()=>db.query("insert into groep_leden values($1,$2,'lid')",[g,other]),e=>e.code==='42501')
  await as(owner);await rpc('groep_lid_rol_instellen',[g,member,'lid']);await as(member)
  await db.query('insert into groep_berichten(groep_id,sender_id,content)values($1,$2,$3)',[g,member,'contributor'])
  await db.query("insert into realtime.messages values('broadcast')")
  await as(other);await assert.rejects(()=>rpc('groep_verwijderen',[g]),e=>e.code==='42501','niet-lid mag geen groep verwijderen')
  await as(member);await assert.rejects(()=>rpc('groep_verwijderen',[g]),e=>e.code==='42501','Contributor mag geen groep verwijderen')
  await as(owner);await rpc('groep_lid_rol_instellen',[g,member,'lezer']);await as(member)
  await assert.rejects(()=>rpc('groep_verwijderen',[g]),e=>e.code==='42501','Reader mag geen groep verwijderen')
  await db.exec('set role anon');await assert.rejects(()=>rpc('groep_verwijderen',[g]),e=>e.code==='42501','anoniem heeft geen execute-recht')
  await as(owner);assert.equal(await rpc('groep_verwijderen',[g]),true,'Owner verwijdert ook een besloten groep')
  await db.exec('reset role')
  for(const table of ['groepen','groep_leden','groep_berichten','groep_rangen','groep_besloten_voorstellen','groep_besloten_stemmen'])
    assert.equal((await db.query(`select count(*)::int as n from ${table}`)).rows[0].n,0,table+' wordt atomair opgeruimd')
  await as(owner);await assert.rejects(()=>rpc('groep_verwijderen',[g]),e=>e.code==='42501','verdwenen groep kan niet nogmaals worden verwijderd')
  console.log('groepsdatabase: bundel herhaalbaar, privébadges, Owner/Reader, RLS en realtime, ronde-identiteit, unanimiteit, lidwissels en besloten groep goed')
} finally { await db.close() }
