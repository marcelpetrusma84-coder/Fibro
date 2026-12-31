// proef50: de functie stuur-push (v151) met belmeldingen: 'oproep', 'oproep-video' en 'gemist', in de taal van
// de ontvanger, met de naam van de beller. Een oproep opent het belscherm (bellen.html?vriend=..&naam=..&inkomend=1,
// video: &video=1), leeft 45 s bij de pushdienst (TTL, urgency high); 'gemist' opent de chat, 1 dag, zelfde tag
// (oproep-<beller>) zodat hij de 'belt je'-melding vervangt. Bericht/buzz blijven precies zoals vroeger (zonder
// opties, zonder tag); proef46 moet ook nog slagen. Vreemde types ('__proto__') = bericht.
// Nodig: typescript (npm install typescript) in <map met node_modules>.
// node proef50.mjs <supabase/functions/stuur-push/index.ts> <map met node_modules>
import fs from 'node:fs'
import path from 'node:path'
import { zonderGedeeld } from './gedeeld-server.mjs'
import { createRequire } from 'node:module'
// 30 okt 2026: zonder argumenten (zoals in de testlijst: for f in $(find tests -name '*.mjs')) zoekt hij zelf
// supabase/functions/stuur-push/index.ts in deze repo, en typescript 5 in de opgegeven map, de repo of een map hoger.
// Geen (bruikbare) typescript: OVERGESLAGEN, met uitleg, en geen fout (het is gereedschap, geen onderdeel van Fibro).
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
let ts = null
for (const m of [process.argv[3], REPO, path.dirname(REPO), '.'].filter(Boolean)) {
  try { const t = createRequire(path.join(path.resolve(m), 'x.js'))('typescript'); if (t && t.ScriptTarget) { ts = t; break } } catch (e) {}
}
if (!ts) {
  console.log('proef50: OVERGESLAGEN - typescript 5 niet gevonden. Zo draai je hem wel: npm install typescript@5 in een map,')
  console.log('  dan: node tests/tools/proef50.mjs supabase/functions/stuur-push/index.ts <die map>')
  process.exit(0)
}
const bron = fs.readFileSync(process.argv[2] || path.join(REPO, 'supabase/functions/stuur-push/index.ts'), 'utf8')
let js = ts.transpileModule(bron, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
js = js.replace(/^import \{ createClient \} from "npm:@supabase\/supabase-js@2";$/m, 'const { createClient } = globalThis.__nep;')
       .replace(/^import webpush from "npm:web-push(@[0-9.]+)?";.*$/m, 'const webpush = globalThis.__nep.webpush;')
js = zonderGedeeld(js) // 31 dec 2026: _shared/blokkade.js en pushdienst.js
if (/^import /m.test(js)) throw new Error('import niet vervangen')

const A = 'aaaa', B = 'bbbb', C = 'cccc', G = 'gggg', D = 'dddd'
const DB = {
  blokkades: [], // 31 dec 2026: moderatie zet een blokkade hier (_shared/blokkade.js)
  push_log: [],  // 31 dec 2026: elke oproep pakt hier een plekje (hoogstens 10 per 10 minuten per vriend)
  tokens: { 'pas-a': A, 'pas-b': B, 'pas-c': C, 'pas-g': G, 'pas-d': D },
  friendships: [{ user_id: A, friend_id: B, status: 'accepted' }, { user_id: B, friend_id: A, status: 'accepted' },
                { user_id: A, friend_id: C, status: 'pending' }, { user_id: G, friend_id: B, status: 'accepted' }, { user_id: D, friend_id: A, status: 'accepted' }],
  profiles: [{ id: A, username: 'Marcel', taal: 'nl', geblokkeerd: false }, { id: B, username: 'Bram', taal: 'en', geblokkeerd: false },
             { id: C, username: null, taal: 'nl', geblokkeerd: false }, { id: G, username: 'Gerrit', taal: 'nl', geblokkeerd: true },
             { id: D, username: 'Jan & Piet?', taal: 'nl', geblokkeerd: false }],
  push_subscriptions: [{ id: 's1', user_id: B, subscription: { endpoint: 'b1' } }, { id: 's2', user_id: B, subscription: { endpoint: 'weg' } },
                       { id: 's3', user_id: A, subscription: { endpoint: 'a1' } }],
}
let verzonden = [], gewist = [], vragen = 0
function tabel(naam) {
  let rijen = (DB[naam] || []).slice(), wis = false, beperk = null, kolommen = '', enkel = false, erin = null
  const q = {
    select(k) { kolommen = k || ''; return q }, delete() { wis = true; return q },
    eq(k, v) { rijen = rijen.filter(r => r[k] === v); return q },
    in(k, l) { rijen = rijen.filter(r => l.includes(r[k])); return q },
    limit(n) { beperk = n; return q }, maybeSingle() { enkel = true; return q }, insert(x) { erin = x; return q },
    then(ok, f) {
      vragen++
      // Een tabel die hier niet staat, geeft een gewone databasefout (geen crash: dat gaf een heel lang foutverslag)
      if (!DB[naam]) return Promise.resolve({ data: null, error: { code: '42P01', message: 'bestaat niet: ' + naam } }).then(ok, f)
      if (erin) {
        const dubbel = DB[naam].some(r => r.message_id === erin.message_id)
        if (!dubbel) DB[naam].push(erin)
        return Promise.resolve({ error: dubbel ? { code: '23505' } : null }).then(ok, f)
      }
      if (naam === 'profiles' && globalThis.__zonderTaal && kolommen.includes('taal')) return Promise.resolve({ data: null, error: { code: '42703', message: 'column profiles.taal does not exist' } }).then(ok, f)
      if (wis) { gewist.push(...rijen.map(r => r.id)); DB[naam] = DB[naam].filter(r => !rijen.includes(r)) }
      let uit = beperk ? rijen.slice(0, beperk) : rijen
      if (kolommen) { const ks = kolommen.split(',').map(x => x.trim()); uit = uit.map(r => Object.fromEntries(ks.map(k => [k, r[k]]))) }
      return Promise.resolve({ data: enkel ? uit[0] || null : uit, error: null }).then(ok, f)
    },
  }
  return q
}
globalThis.__nep = {
  createClient: () => ({
    auth: { getUser: async (pas) => { vragen++; return DB.tokens[pas] ? { data: { user: { id: DB.tokens[pas] } }, error: null } : { data: { user: null }, error: { message: 'bad jwt' } } } },
    from: tabel,
  }),
  webpush: {
    setVapidDetails() {},
    async sendNotification(sub, payload, opties) {
      if (sub.endpoint === 'weg') { const e = new Error('gone'); e.statusCode = 410; throw e }
      const { timeout, ...rest } = opties || {}   // 31 dec 2026: elke melding heeft nu een tijdslimiet (pushdienst.js)
      verzonden.push([sub.endpoint, JSON.parse(payload), Object.keys(rest).length ? rest : undefined])
    },
  },
}
let handler
globalThis.Deno = { env: { get: k => 'x-' + k }, serve: h => { handler = h } }
await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))

let fout = 0
async function proef(naam, body, pas, verwacht) {
  verzonden = []; gewist = []; vragen = 0
  const h = { 'Content-Type': 'application/json' }
  if (pas) h.Authorization = 'Bearer ' + pas
  const res = await handler(new Request('https://x/functions/v1/stuur-push', { method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body) }))
  const data = await res.json()
  const uit = { status: res.status, data, verzonden, gewist }
  const ok = verwacht(uit)
  if (!ok) fout++
  console.log((ok ? 'OK   ' : 'FOUT ') + naam + ' | ' + JSON.stringify({ status: res.status, data, verzonden, gewist, vragen }))
}
const p = u => u.verzonden[0] && u.verzonden[0][1], o = u => u.verzonden[0] && u.verzonden[0][2]
await proef('oproep naar Engelse vriend', { receiver_id: B, type: 'oproep' }, 'pas-a', u => u.status === 200 && u.verzonden.length === 1
  && p(u).body === '📞 Marcel is calling you' && p(u).title === 'Stekky' && p(u).type === 'oproep' && p(u).tag === 'oproep-' + A
  && p(u).url === '/Fibro/bellen.html?vriend=' + A + '&naam=Marcel&inkomend=1' && o(u).TTL === 45 && o(u).urgency === 'high')
await proef('videooproep naar Nederlandse vriend', { receiver_id: A, type: 'oproep-video' }, 'pas-b', u => u.verzonden.length === 1
  && p(u).body === '📹 Bram belt je (video)' && p(u).url === '/Fibro/bellen.html?vriend=' + B + '&naam=Bram&inkomend=1&video=1'
  && p(u).tag === 'oproep-' + B && o(u).TTL === 45)
await proef('videooproep in het Engels', { receiver_id: B, type: 'oproep-video' }, 'pas-a', u => p(u).body === '📹 Marcel is video calling you')
await proef('gemiste oproep (Nederlands): opent de chat, 1 dag, zelfde tag', { receiver_id: A, type: 'gemist' }, 'pas-b', u => u.verzonden.length === 1
  && p(u).body === '📵 Gemiste oproep van Bram' && p(u).url === '/Fibro/chat.html' && p(u).tag === 'oproep-' + B && p(u).type === 'gemist'
  && o(u).TTL === 86400 && o(u).urgency === 'normal')
await proef('gemiste oproep (Engels)', { receiver_id: B, type: 'gemist' }, 'pas-a', u => p(u).body === '📵 Missed call from Marcel')
await proef('naam met & en ? veilig in het adres', { receiver_id: A, type: 'oproep' }, 'pas-d', u => p(u).body === '📞 Jan & Piet? belt je'
  && p(u).url === '/Fibro/bellen.html?vriend=' + D + '&naam=Jan%20%26%20Piet%3F&inkomend=1')
await proef('bericht: zoals vroeger (geen opties, geen tag)', { receiver_id: B }, 'pas-a', u => o(u) === undefined && !('tag' in p(u))
  // 18 nov 2026 (PR #216, Tijn): een chatbericht krijgt ook de ontvanger en zijn taal mee (gezamenlijke teller in service-worker.js)
  && JSON.stringify(p(u)) === JSON.stringify({ title: 'Stekky', body: 'You have a new message 💬', url: '/Fibro/chat.html', type: 'bericht', ontvanger: B, taal: 'en' }))
await proef('buzz: zoals vroeger', { receiver_id: B, type: 'buzz' }, 'pas-a', u => o(u) === undefined && !('tag' in p(u)) && p(u).type === 'buzz')
await proef('vreemd type (__proto__) = bericht', { receiver_id: B, type: '__proto__' }, 'pas-a', u => u.status === 200 && p(u).type === 'bericht')
await proef('vreemd type (constructor) = bericht', { receiver_id: B, type: 'constructor' }, 'pas-a', u => u.status === 200 && p(u).type === 'bericht')
await proef('oproep naar geen-vriend: geweigerd', { receiver_id: C, type: 'oproep' }, 'pas-a', u => u.status === 403 && !u.verzonden.length)
await proef('oproep van geblokkeerd account: geweigerd', { receiver_id: B, type: 'oproep' }, 'pas-g', u => u.status === 403 && !u.verzonden.length)
await proef('oproep zonder inlogpas: geweigerd', { receiver_id: B, type: 'oproep' }, null, u => u.status === 401 && !u.verzonden.length)
globalThis.__zonderTaal = true
await proef('zonder kolom taal: oproep in het Nederlands', { receiver_id: B, type: 'oproep' }, 'pas-a', u => u.verzonden.length >= 1 && u.verzonden.every(v => v[1].body === '📞 Marcel belt je'))
globalThis.__zonderTaal = false
const opties = await handler(new Request('https://x/', { method: 'OPTIONS' }))
console.log(opties.status === 200 && opties.headers.get('Access-Control-Allow-Origin') === '*' ? 'OK   OPTIONS' : (fout++, 'FOUT OPTIONS'))
console.log(fout ? fout + ' FOUT' : 'ALLES GOED')
process.exit(fout ? 1 : 0)
