// Handmatige databaseproef: node tests/tools/groep-rangen-database.mjs
// Vereist lokaal @electric-sql/pglite; raakt de echte Supabase-database niet.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create table public.groepen (id uuid primary key);
  create table public.groep_leden (
    groep_id uuid not null references public.groepen(id),
    user_id uuid not null,
    rol text not null,
    primary key (groep_id, user_id)
  );
  create function public.is_groepslid(p_groep uuid) returns boolean language sql stable security definer as $$
    select exists(select 1 from public.groep_leden where groep_id=p_groep and user_id=auth.uid())
  $$;
  grant select on public.groepen, public.groep_leden to authenticated;
`)
const sql = readFileSync(new URL('../../sql/groep-rangen.sql', import.meta.url), 'utf8')
await db.exec(sql)
await db.exec(sql) // tweede uitvoering moet veilig zijn

const groep = 'aaaaaaaa-0000-4000-8000-000000000001'
const ander = 'aaaaaaaa-0000-4000-8000-000000000002'
const admin = 'bbbbbbbb-0000-4000-8000-000000000001'
const lid = 'bbbbbbbb-0000-4000-8000-000000000002'
const vreemde = 'bbbbbbbb-0000-4000-8000-000000000003'
await db.exec(`
  insert into public.groepen(id) values ('${groep}'),('${ander}');
  insert into public.groep_leden(groep_id,user_id,rol) values
    ('${groep}','${admin}','beheerder'),('${groep}','${lid}','lid'),
    ('${ander}','${vreemde}','beheerder');
`)
const als = async id => { await db.query('select set_config($1,$2,false)', ['request.jwt.claim.sub',id]) }
const rpc = (naam, args) => db.query(`select public.${naam}(${args.map((_, i) => '$' + (i + 1)).join(',')})`, args)
await db.exec('set role authenticated')
await als(lid)
await assert.rejects(() => rpc('groep_rang_instellen',[groep,lid,3]), e => e.code === '42501')
await assert.rejects(() => rpc('groep_rangen_aanzetten',[groep,true]), e => e.code === '42501')
await assert.rejects(() => rpc('groep_rangen_zichtbaarheid',[groep,true]), e => e.code === '42501')

await als(admin)
await rpc('groep_rangen_aanzetten',[groep,true])
await rpc('groep_rang_instellen',[groep,admin,14])
await rpc('groep_rang_instellen',[groep,lid,8])
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,2)
await als(lid)
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,2)

await als(admin)
await rpc('groep_rangen_zichtbaarheid',[groep,true])
await als(lid)
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,0)
await als(vreemde)
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,0)
await als(admin)
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,2)
await rpc('groep_rang_instellen',[groep,lid,0])
assert.equal((await db.query('select * from public.groep_rangen')).rows.length,1)
await assert.rejects(() => rpc('groep_rang_instellen',[groep,admin,15]), e => e.code === '22023')
console.log('groep-rangen-database: beheerderrechten, privézicht en 0/14 grenzen goed')
