// Database-regressie: echte PostgreSQL-regels, lokaal en in GitHub CI.
// npm install --no-save --no-package-lock @electric-sql/pglite@0.6.1
import { createRequire } from 'node:module'
import path from 'node:path'
const { PGlite } = createRequire(path.resolve(process.argv[2] || '.', 'package.json'))('@electric-sql/pglite')
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = new URL('../../', import.meta.url)
const db = new PGlite()
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create table public.profiles(id uuid primary key,username text,geblokkeerd boolean default false);
  create table public.friendships(user_id uuid,friend_id uuid,status text);
  create table public.mijn_blokkades(blokkeerder_id uuid,geblokkeerde_id uuid);
  create table public.blokkades(gebruiker_id uuid,opgeheven_op timestamptz,van timestamptz,tot timestamptz);
`)
const scores = readFileSync(new URL('sql/spel-scores.sql',root),'utf8')
await db.exec(scores.slice(scores.indexOf('create or replace function public.spel_vriend'), scores.indexOf('-- Opslaan.')))
const sql = readFileSync(new URL('sql/sharednotes.sql',root),'utf8')
await db.exec(sql)
await db.exec(sql) // migration is repeatable
const owner='aaaaaaaa-0000-4000-8000-000000000001', friend='aaaaaaaa-0000-4000-8000-000000000002', stranger='aaaaaaaa-0000-4000-8000-000000000003'
const id='bbbbbbbb-0000-4000-8000-000000000001'
await db.exec(`insert into profiles(id,username) values ('${owner}','Owner'),('${friend}','Friend'),('${stranger}','Stranger');
  insert into friendships values ('${owner}','${friend}','accepted'),('${friend}','${owner}','accepted');`)
async function as(user) { await db.query(`select set_config('request.jwt.claim.sub',$1,false)`,[user]) }
async function rpc(name,args){const params=args.map((_,i)=>'$'+(i+1)).join(',');return (await db.query(`select public.${name}(${params}) as data`,args)).rows[0].data}
await as(owner)
let l=await rpc('sharednotes_maken',[id,'Boodschappen','supermarkt',owner]); assert.equal(l.versie,0)
const op = (list,actie,who=owner,request=crypto.randomUUID())=>rpc('sharednotes_wijzigen',[list.id,list.versie,request,actie,who])
const item=crypto.randomUUID(),request=crypto.randomUUID()
l=await op(l,{soort:'toevoegen',id:item,tekst:'Tomaten',afvinkbaar:true},owner,request)
assert.equal(l.regels.length,1); assert.equal(l.regels[0].tekst,'Tomaten')
const duplicate=await op({...l,versie:0},{soort:'toevoegen',id:item,tekst:'Tomaten'},owner,request)
assert.equal(duplicate.regels.length,1)
await assert.rejects(()=>op({...l,versie:0},{soort:'klaar',id:item,waarde:true}),e=>e.code==='40001')
await as(friend)
assert.deepEqual(await rpc('sharednotes_overzicht',[friend]),[])
await assert.rejects(()=>op(l,{soort:'klaar',id:item,waarde:true},friend),e=>e.code==='42501')
await as(owner)
await assert.rejects(()=>op(l,{soort:'delen',vrienden:[stranger]}),e=>e.code==='42501')
l=await op(l,{soort:'delen',vrienden:[friend]})
await as(friend)
assert.equal((await rpc('sharednotes_overzicht',[friend])).length,1)
l=await op(l,{soort:'klaar',id:item,waarde:true},friend);assert.equal(l.regels[0].klaar,true)
l=await op(l,{soort:'vervallen',id:item,waarde:true},friend);assert.equal(l.regels[0].klaar,false);assert.equal(l.regels[0].vervallen,true)
await assert.rejects(()=>op(l,{soort:'delen',vrienden:[]},friend),e=>e.code==='42501')
await assert.rejects(()=>rpc('sharednotes_overzicht',[owner]),e=>e.code==='42501')
await as(owner)
const item2=crypto.randomUUID()
l=await op(l,{soort:'toevoegen',id:item2,tekst:'Brood'})
l=await op(l,{soort:'verplaatsen',id:item2,richting:'omhoog'}); assert.equal(l.regels[0].id,item2)
await as(friend)
// Een deelnemer mag niet zelf verwijderen en vraagt eerst toestemming.
await assert.rejects(()=>op(l,{soort:'verwijderen',id:item},friend),e=>e.code==='42501')
const verzoek=crypto.randomUUID()
l=await op(l,{soort:'verzoeken',regel:item,verzoek},friend)
assert.equal(l.verzoeken.length,1); assert.equal(l.verzoeken[0].status,'open')
await as(owner)
l=(await rpc('sharednotes_overzicht',[owner]))[0]
assert.equal(l.verzoeken.length,1); assert.equal(l.verzoeken[0].naam,'Friend')
l=await op(l,{soort:'beslissen',verzoek,waarde:true}); assert.equal(l.verzoeken[0].status,'ja')
await as(friend)
l=(await rpc('sharednotes_overzicht',[friend]))[0]
assert.equal(l.verzoeken[0].status,'ja')
l=await op(l,{soort:'verwijderen',id:item},friend); assert.equal(l.regels.length,1)
assert.equal(JSON.stringify(await rpc('sharednotes_overzicht',[friend])).includes(item),false)
await assert.rejects(()=>op(l,{soort:'herstellen',id:item},friend),e=>e.code==='42501')
await assert.rejects(()=>op(l,{soort:'verbergen',id:item,waarde:true},friend),e=>e.code==='42501')
await as(owner)
l=(await rpc('sharednotes_overzicht',[owner]))[0]
assert.equal(l.regels.length,2)
assert.equal(l.regels.find(r=>r.id===item).verwijderd_naam,'Friend')
assert.equal(l.regels.find(r=>r.id===item).beheerder_verborgen,false)
l=await op(l,{soort:'verbergen',id:item,waarde:true})
assert.equal(l.regels.find(r=>r.id===item).beheerder_verborgen,true)
l=await op(l,{soort:'herstellen',id:item})
assert.equal(l.regels.find(r=>r.id===item).verwijderd_op,null)
await as(friend)
assert.equal((await rpc('sharednotes_overzicht',[friend]))[0].regels.length,2)
await as(owner)
l=await op(l,{soort:'verwijderen',id:item})
assert.equal(l.regels.find(r=>r.id===item).beheerder_verborgen,true)

// Een geweigerd verzoek: de deelnemer hoort en leest het antwoord, maar de regel blijft staan.
await as(friend)
const verzoek2=crypto.randomUUID()
l=await op(l,{soort:'verzoeken',regel:item2,verzoek:verzoek2},friend)
await as(owner)
l=(await rpc('sharednotes_overzicht',[owner]))[0]
l=await op(l,{soort:'beslissen',verzoek:verzoek2,waarde:false})
assert.equal(l.verzoeken.find(v=>v.id===verzoek2).status,'nee')
await as(friend)
l=(await rpc('sharednotes_overzicht',[friend]))[0]
assert.equal(l.verzoeken.find(v=>v.id===verzoek2).status,'nee')
await assert.rejects(()=>op(l,{soort:'verwijderen',id:item2},friend),e=>e.code==='42501')
await as(owner)
l=(await rpc('sharednotes_overzicht',[owner]))[0]

await assert.rejects(()=>op(l,{soort:'lijst',thema:'scrumboard'}),e=>e.code==='42501')
assert.equal(l.thema,'supermarkt')
await as(friend)
await assert.rejects(()=>op(l,{soort:'lijst',thema:'scrumboard'},friend),e=>e.code==='42501')
await assert.rejects(()=>op(l,{soort:'lijst',titel:'Overgenomen'},friend),e=>e.code==='42501')
await as(owner)
l=await op(l,{soort:'lijst',titel:'Nieuwe titel'});assert.equal(l.titel,'Nieuwe titel')
await db.exec(`insert into mijn_blokkades values ('${owner}','${friend}');`)
await as(friend)
assert.deepEqual(await rpc('sharednotes_overzicht',[friend]),[])
await db.exec('delete from mijn_blokkades')
await as(owner);l=await op(l,{soort:'delen',vrienden:[]})
await as(friend);assert.deepEqual(await rpc('sharednotes_overzicht',[friend]),[])
await db.exec('set role authenticated')
await assert.rejects(()=>db.exec('select * from public.sharednotes_regels'),e=>e.code==='42501')
await assert.rejects(()=>db.query('select public.sharednotes_snapshot($1)',[id]),e=>e.code==='42501')
await db.exec('reset role')
await as(owner)
const bouwmarkt=await rpc('sharednotes_maken',['bbbbbbbb-0000-4000-8000-000000000002','Werkplaats','bouwmarkt',owner])
assert.equal(bouwmarkt.thema,'bouwmarkt')
assert.equal(bouwmarkt.titel,'Werkplaats')
console.log('PASS SQL: herhaalbare migratie; afgeschermde toegang; vrienden en blokkades; versies en herhalingen; regels; vast thema; verwijderhistorie, verbergen en herstellen alleen voor de beheerder.')
await db.close()
