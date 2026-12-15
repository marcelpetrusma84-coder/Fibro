import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite')
const db = new PGlite()
await db.exec(`
create role anon; create role authenticated;
create schema auth; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table profiles(id uuid primary key);
create table groepen(id uuid primary key);
create table groep_leden(groep_id uuid references groepen(id) on delete cascade,user_id uuid references profiles(id),rol text not null check(rol in ('beheerder','lid')),primary key(groep_id,user_id));
create table groep_berichten(id uuid primary key default gen_random_uuid(),groep_id uuid references groepen(id),sender_id uuid references profiles(id),content text, expires_at timestamptz default now()+interval '31 days');
alter table groep_berichten enable row level security;
grant select on groep_leden, groepen to authenticated; grant select, insert, delete on groep_berichten to authenticated;
create function public.is_groepslid(g uuid) returns boolean language sql stable security definer as $$select exists(select 1 from groep_leden where groep_id=g and user_id=auth.uid())$$;
create function public.ben_ik_geblokkeerd() returns boolean language sql stable as $$select false$$;
`)
const sql = readFileSync(new URL('../../sql/groep-rollen-besloten.sql',import.meta.url),'utf8')
await db.exec(sql); await db.exec(sql)
const g='00000000-0000-4000-8000-000000000001', owner='00000000-0000-4000-8000-000000000002', lid='00000000-0000-4000-8000-000000000003', buiten='00000000-0000-4000-8000-000000000004'
await db.query('insert into profiles values($1),($2),($3)',[owner,lid,buiten]); await db.query('insert into groepen values($1,false)',[g])
await db.query("insert into groep_leden values($1,$2,'beheerder'),($1,$3,'lid')",[g,owner,lid])
const als=async id=>{await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id])}
const rpc=(naam,args)=>db.query(`select public.${naam}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as waarde`,args)
await als(lid)
await assert.rejects(()=>rpc('groep_lid_rol_instellen',[g,owner,'lezer']),e=>e.code==='42501')
await assert.rejects(()=>rpc('groep_besloten_start',[g]),e=>e.code==='42501')
await als(owner); await rpc('groep_lid_rol_instellen',[g,lid,'lezer'])
await als(lid); await assert.rejects(()=>db.query('insert into groep_berichten(groep_id,sender_id,content) values($1,$2,$3)',[g,lid,'test']),e=>e.code==='42501')
await als(owner); await rpc('groep_besloten_start',[g]); await rpc('groep_besloten_stem',[g,true])
await assert.rejects(()=>rpc('groep_besloten_finaliseer',[g]),e=>e.code==='22023')
await als(buiten); await assert.rejects(()=>rpc('groep_besloten_status',[g]),e=>e.code==='42501')
await als(lid); await rpc('groep_besloten_stem',[g,true]); await rpc('groep_besloten_stem',[g,false])
await als(owner); await assert.rejects(()=>rpc('groep_besloten_finaliseer',[g]),e=>e.code==='22023')
await als(lid); await rpc('groep_besloten_stem',[g,true]); await als(owner)
assert.equal((await rpc('groep_besloten_finaliseer',[g])).rows[0].waarde.besloten,true)
await db.exec('reset role'); await assert.rejects(()=>db.query("insert into groep_leden values($1,$2,'lid')",[g,buiten]),e=>e.code==='42501')
await als(owner); await rpc('groep_lid_rol_instellen',[g,lid,'lid'])
await als(lid); await db.query('insert into groep_berichten(groep_id,sender_id,content) values($1,$2,$3)',[g,lid,'weer meedoen'])
console.log('PASS: SQL herhaalbaar; ownerrechten, Reader RLS, eigen stem, weigeren, unanimiteit, besloten ledenlijst en Contributor-herstel')
await db.close()
