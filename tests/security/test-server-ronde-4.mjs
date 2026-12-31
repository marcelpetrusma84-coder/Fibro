// test-server-ronde-4.mjs (31 dec 2026, lijst van dusty van Tweakers, ronde 4): de serverfuncties en de SQL.
//   - een blokkade door een moderator (tabel blokkades) telt nu overal
//   - een vriend kan geen onbeperkte meldingen sturen; wie online is, zie je niet aan het antwoord
//   - één trage of vreemde pushdienst houdt de rest van de groep niet op
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import * as blokkade from '../../supabase/functions/_shared/blokkade.js'
import * as push from '../../supabase/functions/_shared/pushdienst.js'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), A = id(1), B = id(2), MOD = id(3), T = id(4)
const straks = new Date(Date.now() + 36e5).toISOString(), net = new Date(Date.now() - 6e4).toISOString()

// ── Geldt een blokkade nu? ──
assert.equal(blokkade.geldtNu({ van: net, tot: null, opgeheven_op: null }), true); assert.equal(blokkade.geldtNu({ van: net, tot: straks }), true)
assert.equal(blokkade.geldtNu({ van: net, tot: net }), false, 'voorbij'); assert.equal(blokkade.geldtNu({ van: straks, tot: null }), false, 'nog niet begonnen')
assert.equal(blokkade.geldtNu({ van: net, tot: null, opgeheven_op: net }), false, 'opgeheven'); assert.equal(blokkade.geldtNu(null), false)

// ── Alleen echte pushdiensten ──
for (const goed of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/QG', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://db5p.notify.windows.com/w/?token=1']) assert.ok(push.goedPushAdres(goed), goed)
for (const fout of ['http://fcm.googleapis.com/x', 'https://example.com/x', 'https://fcm.googleapis.com.evil.nl/x', 'https://fcm.googleapis.com:8443/x', 'https://a:b@fcm.googleapis.com/x', 'https://notify.windows.com.nl/', 'https://127.0.0.1/', '', null, undefined, {}]) assert.ok(!push.goedPushAdres(fout), String(fout))

// ── Tegelijk, met een tijdslimiet ──
{ let nu = 0, meest = 0; const uit = await push.samen([1, 2, 3, 4, 5, 6, 7], 3, async x => { meest = Math.max(meest, ++nu); await new Promise(r => setTimeout(r, 5)); nu--; return x * 2 })
  assert.deepEqual(uit, [2, 4, 6, 8, 10, 12, 14]); assert.equal(meest, 3); assert.deepEqual(await push.samen([], 3, () => 1), []) }
await assert.rejects(push.binnenTijd(new Promise(() => {}), 20), /te traag/); assert.equal(await push.binnenTijd(Promise.resolve(5), 20), 5)

// ── stuur-push zelf, met een nep-Supabase ──
const js = stripTypeScriptTypes(lees('supabase/functions/stuur-push/index.ts').replace(/^import .*$/gm, ''))
function server(db, wie, { traag = [] } = {}) {
  const verstuurd = [], sloten = new Set(); let handler
  const tabel = naam => {
    let r = (db[naam] || []).slice(), enkel = false, erin = null
    const q = { select: () => q, eq: (k, v) => (r = r.filter(x => x[k] === v), q), in: (k, v) => (r = r.filter(x => v.includes(x[k])), q), gte: (k, v) => (r = r.filter(x => x[k] >= v), q), like: () => q, or: () => q, order: () => q,
      limit: n => (r = r.slice(0, n), q), maybeSingle: () => (enkel = true, q), delete: () => q, insert: x => (erin = x, q),
      then(ok) { if (naam === 'push_log' && erin) { const bezet = sloten.has(erin.message_id); sloten.add(erin.message_id); return ok({ error: bezet ? { code: '23505' } : null }) } if (erin) (db[naam] ||= []).push(erin); ok({ data: enkel ? r[0] || null : r, error: null }) } }
    return q
  }
  const omgeving = { ...blokkade, ...push, PUSH_MS: 60, createClient: () => ({ auth: { getUser: async () => ({ data: { user: wie ? { id: wie } : null } }) }, from: tabel, rpc: async () => ({ data: null, error: {} }) }),
    Deno: { env: { get: () => 'x' }, serve: f => { handler = f } },
    webpush: { setVapidDetails() {}, sendNotification: (sub, payload) => traag.includes(sub.endpoint) ? new Promise(() => {}) : (verstuurd.push([sub.endpoint.split('/').pop(), JSON.parse(payload).type]), Promise.resolve()) } }
  new Function(...Object.keys(omgeving), js)(...Object.values(omgeving))
  return { verstuurd, roep: async b => { const r = await handler({ method: 'POST', json: async () => b, headers: { get: () => 'Bearer pas' } }); return [r.status, JSON.parse(await r.text())] } }
}
const tel = (n, wie, dienst = 'https://fcm.googleapis.com/') => ({ id: id(100 + n), user_id: wie, subscription: { endpoint: dienst + 'tel' + n } })
const db = () => ({ profiles: [A, B, MOD, T].map(x => ({ id: x, username: x.slice(-1), taal: 'nl', online_status: true, toon_online: true, laatst_gezien: new Date().toISOString() })),
  friendships: [{ user_id: A, friend_id: B, status: 'accepted' }, { user_id: B, friend_id: A, status: 'accepted' }], push_subscriptions: [tel(1, B)], messages: [], blokkades: [], mijn_blokkades: [], chat_instellingen: [], online_meldingen: [] })
{ // bellen: tien keer in 10 minuten, daarna even niet
  const s = server(db(), A); let uit; for (let i = 0; i < 12; i++) uit = await s.roep({ receiver_id: B, type: i % 2 ? 'oproep' : 'oproep-video' })
  assert.equal(s.verstuurd.length, 10); assert.deepEqual(uit, [429, { ok: false, reden: 'even wachten' }])
  assert.deepEqual((await s.roep({ receiver_id: B, type: 'bericht' }))[1].reden, 'geen bericht'); assert.equal((await s.roep({ receiver_id: B, type: 'buzz' }))[1].reden, 'geen bericht')
  assert.equal((await s.roep({ receiver_id: B, type: 'groepspel' }))[0], 400); assert.equal(s.verstuurd.length, 10) }
{ // geblokkeerd door een moderator: geen meldingen
  const d = db(); d.blokkades.push({ gebruiker_id: A, van: net, tot: null, opgeheven_op: null }); const s = server(d, A)
  assert.deepEqual(await s.roep({ receiver_id: B, type: 'oproep' }), [403, { ok: false, reden: 'geblokkeerd' }]); assert.equal(s.verstuurd.length, 0)
  d.blokkades[0].opgeheven_op = net; assert.equal((await s.roep({ receiver_id: B, type: 'oproep' }))[0], 200); assert.equal(s.verstuurd.length, 1) }
{ // is iemand online? Het antwoord zegt niets
  const d = db(); d.profiles[1].online_status = false; const s = server(d, null), antwoorden = []
  for (const x of [A, B, id(77)]) antwoorden.push(JSON.stringify(await s.roep({ online_id: x }))); assert.equal(new Set(antwoorden).size, 1, antwoorden.join(' ')); assert.equal(antwoorden[0], '[200,{"ok":true}]') }
{ // een groep: één dienst antwoordt nooit, één adres is geen pushdienst; de rest krijgt gewoon zijn melding
  const d = db(), G = id(50); d.groep_berichten = [{ id: id(60), groep_id: G, sender_id: A, stil: false, created_at: new Date().toISOString() }]
  d.groep_leden = [A, MOD, T, B].map(user_id => ({ groep_id: G, user_id })); d.push_subscriptions = [tel(3, MOD), tel(4, T, 'https://eigen-server.nl/'), tel(1, B)]
  const s = server(d, null, { traag: ['https://fcm.googleapis.com/tel3'] }), begin = Date.now(); assert.equal((await s.roep({ groep_bericht_id: id(60) }))[0], 200)
  assert.deepEqual(s.verstuurd, [['tel1', 'groep']]); assert.ok(Date.now() - begin < 3000, 'niet eindeloos wachten') }

// ── De andere serverfuncties en de SQL ──
for (const f of ['get-turn-credentials', 'rss-ophalen', 'fediverse', 'weer-ophalen']) { const s = lees('supabase/functions/' + f + '/index.ts'); assert.match(s, /if \(await isGeblokkeerd\(supabase, uid\)\) return/, f); assert.ok(!/profiel\.geblokkeerd/.test(s), f) }
const afspraak = lees('sql/spel-afspraken.sql'); assert.equal(afspraak.split('public.is_geblokkeerd(ik)').length, 3); assert.match(afspraak, /r\.keren >= 10 then raise exception 'te veel afspraken'/)
assert.match(lees('sql/groepen.sql'), /after delete on public\.groep_leden for each row execute function public\.groep_na_weggaan\(\)/)
for (const f of ['sql/blokkeren.sql', 'sql/database-groei.sql']) assert.ok(!/moderator leest"[^;]*gebruiker_id/.test(lees(f)), f + ': wie blokkeerde, zien alleen moderators')
assert.match(lees('sql/chat-melding-teller.sql'), /mijn_blokkades mb\s+where mb\.blokkeerder_id = p_gebruiker/)
const mijn = lees('sql/mijn-gegevens-likes.sql'); for (const k of ['groepen', 'groepsberichten_van_jou', 'speltijden', 'spelscores', 'casino', 'sharednotes', 'vriendverzoeken', 'chat_instellingen', 'gekoppelde_apparaten', 'reservekopie']) assert.ok(mijn.includes("'" + k + "',"), k)
assert.match(mijn, /to_jsonb\(b\) - 'stapel' - 'dealer'/); assert.match(mijn, /to_jsonb\(h\) - 'volgende'/)
for (const f of ['database-groei', 'groepen', 'blokkeren', 'profielrechten', 'poll', 'registratie-schakelaar', 'mijn-gegevens-postbus', 'account-verwijderen', 'profiel-post', 'rechten-ronde2']) assert.match(lees('sql/' + f + '.sql'), /raise exception 'STOP: [a-z0-9-]+\.sql is nieuwer dan dit bestand/, f)
console.log('test-server-ronde-4: goed')
process.exit(0)
