// test-stil-blokkeren.mjs (31 dec 2026, dusty van Tweakers): wie je blokkeert, kan dat niet zien, en je komt niets te weten
// over de leeftijd van een vriend. Met de echte SQL in een kleine PostgreSQL (PGlite; op GitHub altijd, zelf: npm install
// --no-save --no-package-lock @electric-sql/pglite@0.6.1).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')

// ── De tekst van de SQL en de app ──
const vier = lees('sql/persoonlijk-blokkeren-4.sql')
assert.match(vier, /alter table public\.gepauzeerde_vriendschap enable row level security;\nrevoke all on public\.gepauzeerde_vriendschap from public, anon, authenticated;/)
assert.ok(!/set status = 'blocked'/.test(vier), 'geen status die de ander kan lezen')
for (const n of ['', '-2', '-3']) assert.match(lees('sql/persoonlijk-blokkeren' + n + '.sql'), /raise exception 'STOP: persoonlijk-blokkeren-4\.sql is nieuwer dan dit bestand/, 'versie' + n)
assert.match(lees('sql/controle-alles.sql'), /'persoonlijk-blokkeren-4\.sql'/)
for (const f of ['leeftijd.js', 'wachtspellen.js', 'chat.html', 'groepkaartspel.js', 'groep.html']) assert.ok(!/casino_mag_hier/.test(lees(f)), f + ' vraagt niets over de leeftijd van een ander')

let PGlite = null
try { ({ PGlite } = await import('@electric-sql/pglite')) } catch (e) { if (process.env.CI) throw e }
if (!PGlite) { console.log('test-stil-blokkeren: goed (zonder database: PGlite ontbreekt)'); process.exit(0) }

const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), [A, B, C, K, G] = [1, 2, 3, 4, 50].map(id)
const db = new PGlite()
await db.exec(`
create role anon; create role authenticated;
create schema auth; grant usage on schema auth to authenticated, anon;
create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table profiles(id uuid primary key references auth.users on delete cascade, username text, geblokkeerd boolean default false);
create table friendships(id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade, friend_id uuid not null references profiles(id) on delete cascade,
  status text default 'pending' check (status in ('pending', 'accepted', 'blocked')), created_at timestamptz default now(), unique (user_id, friend_id));
alter table friendships enable row level security; grant select, delete on friendships to authenticated;
create policy zien on friendships for select using (auth.uid() = user_id or auth.uid() = friend_id);
create policy weg on friendships for delete using (auth.uid() = user_id or auth.uid() = friend_id);
alter table profiles enable row level security; grant select on profiles to authenticated;
create policy vrienden on profiles for select using (auth.uid() = id or exists (select 1 from friendships f where f.user_id = profiles.id and f.friend_id = auth.uid() and f.status = 'accepted'));
create table groepen(id uuid primary key, naam text); create table groep_leden(groep_id uuid references groepen(id), user_id uuid references profiles(id) on delete cascade);
create function is_geblokkeerd(wie uuid) returns boolean language sql stable security definer set search_path = public as $$ select coalesce((select geblokkeerd from profiles where id = wie), false) $$;
create function ben_ik_geblokkeerd() returns boolean language sql stable security definer set search_path = public as $$ select is_geblokkeerd(auth.uid()) $$;
create function zijn_vrienden(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where user_id = a and friend_id = b and status = 'accepted') and exists (select 1 from friendships where user_id = b and friend_id = a and status = 'accepted') $$;
create table mijn_blokkades(blokkeerder_id uuid not null references profiles(id) on delete cascade, geblokkeerde_id uuid not null references profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (blokkeerder_id, geblokkeerde_id));
alter table mijn_blokkades enable row level security; grant select on mijn_blokkades to authenticated;
create policy eigen on mijn_blokkades for select using (blokkeerder_id = auth.uid());
`)
for (const [u, naam] of [[A, 'Anna'], [B, 'Bram'], [C, 'Cor'], [K, 'Kees']]) { await db.query('insert into auth.users(id) values ($1)', [u]); await db.query('insert into profiles(id, username) values ($1, $2)', [u, naam]) }
await db.query("insert into groepen values ($1, 'Spelavond')", [G]); for (const u of [A, B, C, K]) await db.query('insert into groep_leden values ($1, $2)', [G, u])
await db.exec(lees('sql/vriendverzoek-groep.sql'))
// de oude toestand: versie 3, met een vriendschap die al op 'blocked' stond
await db.exec(lees('sql/persoonlijk-blokkeren-3.sql'))
const OUD = '2026-10-01T12:00:00.000Z', vrienden = async (a, b, s = OUD) => { for (const [x, y] of [[a, b], [b, a]]) await db.query("insert into friendships(user_id, friend_id, status, created_at) values ($1, $2, 'accepted', $3)", [x, y, s]) }
const als = async (u, doe) => { await db.query("select set_config('test.uid', $1, false)", [u || '']); await db.exec('set role authenticated'); try { return await doe() } finally { await db.exec('reset role') } }
const rpc = (u, naam, ...args) => als(u, async () => (await db.query(`select * from public.${naam}(${args.map((_, i) => '$' + (i + 1)).join(', ')})`, args)).rows)
const een = async (u, naam, ...args) => Object.values((await rpc(u, naam, ...args))[0])[0]
const ziet = u => als(u, async () => [(await db.query('select user_id, friend_id, status, created_at from friendships order by 1, 2')).rows, (await db.query('select id from profiles order by 1')).rows, (await db.query('select * from mijn_blokkades')).rows])
const rijen = async () => (await db.query('select user_id, friend_id, status, created_at from friendships order by 1, 2')).rows
await vrienden(A, C); await rpc(A, 'blokkeer_persoon', C); assert.ok((await ziet(C))[0].some(r => r.status === 'blocked'), 'de oude versie: Cor zag dat hij geblokkeerd was')

await db.exec(vier); await db.exec(vier)   // herhaalbaar
assert.deepEqual((await ziet(C))[0], [], 'na de nieuwe versie niet meer')
for (const n of ['', '-2', '-3']) await assert.rejects(db.exec(lees('sql/persoonlijk-blokkeren' + n + '.sql')), /STOP/).finally(() => db.exec('rollback'))
assert.equal(await een(A, 'deblokkeer_persoon', C), true); assert.equal((await rijen()).length, 2, 'en deblokkeren maakt de oude vriendschap weer heel'); assert.ok((await rijen()).every(r => r.status === 'accepted' && r.created_at.toISOString() === OUD))
await db.query('delete from friendships')

// ── Blokkeren is voor de ander precies hetzelfde als verwijderen ──
await vrienden(A, B); const voor = await rijen()
await als(A, () => db.query('delete from friendships')); const verwijderd = await ziet(B), vraagNaVerwijderen = await een(B, 'vraag_vriend', A, G), lijstNaVerwijderen = (await rpc(B, 'mijn_vriendverzoeken')).map(r => [r.richting, r.wie])
await db.query('delete from vriendverzoeken'); await vrienden(A, B)
assert.equal(await een(A, 'blokkeer_persoon', B), true); assert.deepEqual(await ziet(B), verwijderd, 'Bram ziet hetzelfde als bij verwijderen')
assert.equal(await een(B, 'vraag_vriend', A, G), vraagNaVerwijderen); assert.deepEqual((await rpc(B, 'mijn_vriendverzoeken')).map(r => [r.richting, r.wie]), lijstNaVerwijderen, 'ook als hij opnieuw vrienden wil worden')
assert.equal(await een(B, 'vraag_vriend', A, G), 'verstuurd'); assert.deepEqual(lijstNaVerwijderen, [['uit', A]])
assert.deepEqual(await rpc(A, 'mijn_vriendverzoeken'), [], 'Anna ziet dat verzoek niet'); assert.equal((await rijen()).length, 0)
for (const u of [A, B, null]) await assert.rejects(als(u, () => db.query('select * from gepauzeerde_vriendschap')), e => e.code === '42501', 'de app kan er niet bij')
// Bram blokkeert Anna ook: ook daaruit merkt hij niets
assert.equal(await een(B, 'blokkeer_persoon', A), true); assert.equal((await ziet(B))[2].length, 1); assert.equal(await een(B, 'vraag_vriend', A, G), 'niet', 'wie zelf blokkeert, mag dat weten')
assert.equal(await een(A, 'deblokkeer_persoon', B), true); assert.equal((await rijen()).length, 0, 'Bram blokkeert Anna nog: nog geen vrienden')
assert.equal(await een(A, 'deblokkeer_persoon', B), false, 'er is niets meer om weg te halen'); assert.equal((await db.query('select count(*)::int n from gepauzeerde_vriendschap')).rows[0].n, 1)
assert.equal(await een(B, 'deblokkeer_persoon', A), true); assert.deepEqual(await rijen(), voor, 'de laatste haalt hem weg: weer vrienden, sinds dezelfde dag')
assert.deepEqual([await rpc(A, 'mijn_vriendverzoeken'), await rpc(B, 'mijn_vriendverzoeken')], [[], []], 'het oude verzoek is klaar'); assert.equal((await db.query('select count(*)::int n from gepauzeerde_vriendschap')).rows[0].n, 0)
// Verwijderen na blokkeren: nooit vanzelf weer vrienden
await rpc(A, 'blokkeer_persoon', B); await rpc(B, 'blokkeer_persoon', A); assert.equal(await een(A, 'verwijder_geblokkeerde', B), true); assert.equal(await een(A, 'verwijder_geblokkeerde', B), false)
assert.equal(await een(B, 'deblokkeer_persoon', A), true); assert.equal((await rijen()).length, 0)
// Wie nooit vrienden waren, worden dat niet door deblokkeren; en onzin
await rpc(A, 'blokkeer_persoon', C); await rpc(A, 'blokkeer_persoon', C); assert.equal(await een(A, 'deblokkeer_persoon', C), true); assert.equal((await rijen()).length, 0)
for (const [u, w] of [[A, A], [A, null], [A, id(99)]]) assert.equal(await een(u, 'blokkeer_persoon', w), false); await assert.rejects(rpc(null, 'blokkeer_persoon', B).then(r => { if (Object.values(r[0])[0] === false) throw new Error('nee') }), /nee/)
// Een verzoek van vóór de blokkade: Anna vroeg Bram, blokkeert hem, en Bram vraagt haar: geen vriendschap
assert.equal(await een(A, 'vraag_vriend', B, G), 'verstuurd'); await rpc(A, 'blokkeer_persoon', B); assert.equal(await een(B, 'vraag_vriend', A, G), 'verstuurd'); assert.equal((await rijen()).length, 0)
assert.deepEqual(await rpc(A, 'mijn_vriendverzoeken'), []); await rpc(A, 'deblokkeer_persoon', B); assert.deepEqual((await rpc(A, 'mijn_vriendverzoeken')).map(r => r.richting).sort(), ['in', 'uit'], 'na deblokkeren ziet Anna het verzoek wel'); assert.equal(await een(A, 'vraag_vriend', B, G), 'vrienden')
// Een account dat door een moderator geblokkeerd is, merkt een ander ook niet
await db.query('update profiles set geblokkeerd = true where id = $1', [K]); assert.equal(await een(A, 'vraag_vriend', K, G), 'verstuurd'); assert.ok((await rpc(A, 'mijn_vriendverzoeken')).some(r => r.wie === K && r.richting === 'uit'))
// Account weg: alles weg
await rpc(A, 'blokkeer_persoon', B); await db.query('delete from auth.users where id = $1', [B]); assert.equal((await db.query('select count(*)::int n from gepauzeerde_vriendschap')).rows[0].n, 0)

// ── De leeftijd van een vriend ──
const cas = lees('sql/casino-volwassen.sql'), stuk = (van, tot) => cas.slice(cas.indexOf(van), cas.indexOf(tot))
await db.exec('create table casino_geboortejaar(user_id uuid primary key, jaar integer)'); await db.query('insert into casino_geboortejaar values ($1, 1990), ($2, $3)', [A, C, new Date().getFullYear() - 16]); await vrienden(A, C)
await db.exec(stuk('create or replace function public.casino_volwassen(u uuid)', '-- De gewone controles van alle casinofuncties')); await db.exec(stuk('create or replace function public.casino_mag_hier(', '-- ── 3. Inzetten bij Black Jack'))
for (const [v, g] of [[null, null], [C, null], [id(99), null], [null, G], [null, id(98)]]) { assert.equal(await een(A, 'casino_mag_hier', v, g), true, 'Anna is 18+: altijd ja, wie de ander ook is'); assert.equal(await een(C, 'casino_mag_hier', v, g), false, 'Cor is onder de 18: altijd nee') }
await assert.rejects(rpc(A, 'casino_volwassen', C), e => e.code === '42501', 'dit kan de app niet vragen'); await assert.rejects(als(A, () => db.query('select * from casino_geboortejaar')), e => e.code === '42501')
await db.query('update profiles set geblokkeerd = true where id = $1', [A]); assert.equal(await een(A, 'casino_mag_hier', null, null), false)
console.log('test-stil-blokkeren: goed'); process.exit(0)
