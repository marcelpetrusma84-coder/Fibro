// proef300 (2 dec 2026): stuur-push - spelafspraken na een gemiste uitnodiging (sql/spel-afspraken.sql, spelafspraak.js).
//  - 'spel-gemist' zet een kaart 'spelgemist:<spel>:<van>' in de chat van de ontvanger (hoogstens een per half uur)
//  - { afspraak_id }: een nieuwe tijd -> 'spel-tijd' naar wie moet bevestigen; bevestigd -> 'spel-afgesproken' naar allebei
//  - { afspraak_nu }: 'spel-nu' naar allebei, alleen rond de afgesproken tijd; elke stap hoogstens een keer
//  - tijd in woorden: vandaag / morgen / datum, in de taal van de ontvanger (Nederlandse tijd)
// Draait index.ts met een nep-database (zoals proef233). Zonder typescript: OVERGESLAGEN.
// node tests/tools/proef300.mjs [supabase/functions/stuur-push/index.ts] [map met node_modules]
import fs from 'node:fs'
import path from 'node:path'
import { zonderGedeeld } from './gedeeld-server.mjs'
import { createRequire } from 'node:module'
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
let ts = null
for (const m of [process.argv[3], REPO, path.dirname(REPO), '.'].filter(Boolean)) {
  try { const t = createRequire(path.join(path.resolve(m), 'x.js'))('typescript'); if (t && t.ScriptTarget) { ts = t; break } } catch (e) {}
}
if (!ts) {
  console.log('proef300: OVERGESLAGEN - typescript 5 niet gevonden. Zo draai je hem wel: npm install typescript@5 in een map,')
  console.log('  dan: node tests/tools/proef300.mjs supabase/functions/stuur-push/index.ts <die map>')
  process.exit(0)
}
const bron = fs.readFileSync(process.argv[2] || path.join(REPO, 'supabase/functions/stuur-push/index.ts'), 'utf8')
let js = ts.transpileModule(bron, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
js = js.replace(/^import \{ createClient \} from "npm:@supabase\/supabase-js@2";$/m, 'const { createClient } = globalThis.__nep;')
       .replace(/^import webpush from "npm:web-push(@[0-9.]+)?";.*$/m, 'const webpush = globalThis.__nep.webpush;')
js = zonderGedeeld(js) // 31 dec 2026: _shared/blokkade.js en pushdienst.js
if (/^import /m.test(js)) throw new Error('import niet vervangen')


const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000002', G = 'gggggggg-0000-4000-8000-000000000003', C = 'cccccccc-0000-4000-8000-000000000004'
const nu = () => new Date().toISOString(), oud = () => new Date(Date.now() - 5 * 60 * 1000).toISOString()
const M = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const DB = {
  tokens: { 'pas-a': A, 'pas-b': B },
  friendships: [{ user_id: A, friend_id: B, status: 'accepted' }, { user_id: B, friend_id: A, status: 'accepted' }, { user_id: G, friend_id: B, status: 'accepted' }],
  profiles: [{ id: A, username: 'Marcel', taal: 'nl', geblokkeerd: false }, { id: B, username: 'Bram', taal: 'en', geblokkeerd: false },
             { id: G, username: 'Gerrit', taal: 'nl', geblokkeerd: true }, { id: C, username: 'Cor', taal: 'nl', geblokkeerd: false }],
  push_subscriptions: [{ id: 's1', user_id: B, subscription: { endpoint: 'b1' } }, { id: 's3', user_id: A, subscription: { endpoint: 'a1' } }],
  messages: [], push_log: [],
}
let verzonden = []
function tabel(naam) {
  let rijen = (DB[naam] || []).slice(), beperk = null, kolommen = '', invoeg = null, enkel = false, volg = null
  const q = {
    select(k) { kolommen = k || ''; return q }, eq(k, v) { rijen = rijen.filter(r => r[k] === v); return q },
    in(k, l) { rijen = rijen.filter(r => l.includes(r[k])); return q }, gte(k, v) { rijen = rijen.filter(r => r[k] >= v); return q },
    order(k, o) { volg = [k, o && o.ascending === false ? -1 : 1]; return q }, limit(n) { beperk = n; return q },
    maybeSingle() { enkel = true; return q }, insert(r) { invoeg = r; return q }, delete() { return q },
    like(k, patroon) { const re = new RegExp('^' + patroon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$'); rijen = rijen.filter(r => re.test(r[k])); return q },
    or(expr) { const paren = [...expr.matchAll(/and\(sender_id\.eq\.([^,]+),receiver_id\.eq\.([^)]+)\)/g)].map(m => [m[1], m[2]]); rijen = rijen.filter(r => paren.some(([a, b]) => r.sender_id === a && r.receiver_id === b)); return q },
    then(ok, f) {
      if (invoeg) {
        if (!DB[naam]) return Promise.resolve({ data: null, error: { code: '42P01' } }).then(ok, f)
        if (naam === 'push_log' && DB.push_log.some(x => x.message_id === invoeg.message_id)) return Promise.resolve({ data: null, error: { code: '23505' } }).then(ok, f)
        DB[naam].push({ ...invoeg }); return Promise.resolve({ data: null, error: null }).then(ok, f)
      }
      if (volg) rijen.sort((a, b) => (a[volg[0]] < b[volg[0]] ? -1 : 1) * volg[1])
      let uit = beperk ? rijen.slice(0, beperk) : rijen
      if (kolommen) { const ks = kolommen.split(',').map(x => x.trim()); uit = uit.map(r => Object.fromEntries(ks.map(k => [k, r[k]]))) }
      return Promise.resolve({ data: enkel ? (uit[0] || null) : uit, error: null }).then(ok, f)
    },
  }
  return q
}
globalThis.__nep = {
  createClient: () => ({ auth: { getUser: async pas => DB.tokens[pas] ? { data: { user: { id: DB.tokens[pas] } }, error: null } : { data: { user: null }, error: {} } }, from: tabel }),
  webpush: { setVapidDetails() {}, async sendNotification(sub, payload) { verzonden.push([sub.endpoint, JSON.parse(payload)]) } },
}
let handler
globalThis.Deno = { env: { get: k => 'x-' + k }, serve: h => { handler = h } }
await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
let fout = 0
async function vraag(body, pas) {
  const h = { 'Content-Type': 'application/json' }; if (pas) h.Authorization = 'Bearer ' + pas
  const res = await handler(new Request('https://x/functions/v1/stuur-push', { method: 'POST', headers: h, body: JSON.stringify(body) }))
  return { status: res.status, data: await res.json() }
}
function check(naam, ok, info) { if (!ok) fout++; console.log((ok ? 'OK   ' : 'FOUT ') + naam + (info ? ' | ' + JSON.stringify(info) : '')) }
const bericht = (n, van, naar, inhoud, tijd = nu()) => { DB.messages.push({ id: M(n), sender_id: van, receiver_id: naar, content: inhoud, created_at: tijd }); return M(n) }



// vaste klok: woensdag 2 december 2026, 13:00 in Nederland
let NU = Date.UTC(2026, 11, 2, 12, 0, 0)
const echtNu = Date.now
Date.now = () => NU
const iso = ms => new Date(ms).toISOString()
const AF = '11111111-0000-4000-8000-000000000001'
let r

// 1. gemist: kaart in de chat van Bram, maar één keer
bericht(1, A, B, 'spelinvite:dammen:' + A + ':s1', iso(NU - 3 * 60 * 1000))
verzonden = []; r = await vraag({ receiver_id: B, type: 'spel-gemist', spel: 'dammen' }, 'pas-a')
let kaarten = DB.messages.filter(m => m.content === 'spelgemist:dammen:' + A)
check('gemist: melding en kaart in de chat (van Marcel aan Bram)', r.status === 200 && verzonden.length === 1 && kaarten.length === 1 && kaarten[0].sender_id === A && kaarten[0].receiver_id === B, [r, kaarten])
kaarten[0].created_at = iso(NU - 60 * 1000)
await vraag({ receiver_id: B, type: 'spel-gemist', spel: 'dammen' }, 'pas-a')
check('gemist: niet twee kaarten', DB.messages.filter(m => m.content === 'spelgemist:dammen:' + A).length === 1)
// geen vrienden (Cor): geen kaart
DB.tokens['pas-c'] = C; bericht(2, C, A, 'spelinvite:dammen:' + C + ':s2', iso(NU - 60 * 1000))
await vraag({ receiver_id: A, type: 'spel-gemist', spel: 'dammen' }, 'pas-c')
check('gemist: geen kaart tussen niet-vrienden', !DB.messages.some(m => m.content.startsWith('spelgemist:dammen:' + C)))

// 2. Bram stelt een tijd voor (vandaag 20:00 NL = 19:00 UTC): Marcel (nl) krijgt 'spel-tijd'
DB.spel_afspraken = [{ id: AF, spel: 'dammen', speler_a: B, speler_b: A, tijd: iso(Date.UTC(2026, 11, 2, 19, 0)), voorgesteld_door: B, status: 'voorgesteld', updated_at: iso(NU - 5000) }]
verzonden = []; r = await vraag({ afspraak_id: AF })
let p = verzonden[0] && verzonden[0][1]
check('voorstel: alleen Marcel, met tijd in woorden', verzonden.length === 1 && verzonden[0][0] === 'a1' && p.body === '🕒 Bram wil Draughts spelen: vandaag om 20:00. Kun je dan?' && p.type === 'spel-tijd', [r, verzonden])
check('voorstel: tik opent de chat met Bram, tag afspraak-<afzender>', p && p.url === '/Fibro/chat.html?vriend=' + B && p.tag === 'afspraak-' + B, p)
verzonden = []; r = await vraag({ afspraak_id: AF })
check('voorstel: maar één keer', verzonden.length === 0 && r.data.reden === 'al verstuurd', r)

// 3. Marcel kiest een andere tijd (morgen 19:30): Bram (en) moet bevestigen
Object.assign(DB.spel_afspraken[0], { tijd: iso(Date.UTC(2026, 11, 3, 18, 30)), voorgesteld_door: A, updated_at: iso(NU) })
verzonden = []; await vraag({ afspraak_id: AF })
p = verzonden[0] && verzonden[0][1]
check('andere tijd: Bram in het Engels, morgen', verzonden.length === 1 && verzonden[0][0] === 'b1' && p.body === '🕒 Marcel wants to play Draughts: tomorrow at 19:30. Can you make it?', verzonden)

// 4. Bram bevestigt: allebei 'spel-afgesproken', ieder met de naam van de ander
Object.assign(DB.spel_afspraken[0], { status: 'bevestigd', updated_at: iso(NU) })
verzonden = []; r = await vraag({ afspraak_id: AF })
const naarB = verzonden.find(v => v[0] === 'b1'), naarA = verzonden.find(v => v[0] === 'a1')
check('bevestigd: allebei een melding', r.status === 200 && verzonden.length === 2 && naarB && naarA, [r, verzonden])
check('bevestigd: teksten', naarA && naarA[1].body === '📅 Afgesproken: Draughts met Bram, morgen om 19:30' && naarB && naarB[1].body === "📅 It's a date: Draughts with Marcel, tomorrow at 19:30", verzonden.map(v => v[1].body))
verzonden = []; await vraag({ afspraak_id: AF })
check('bevestigd: maar één keer', verzonden.length === 0)

// 5. een oude wijziging (updated_at 10 minuten terug) of een tijd die voorbij is: niets
Object.assign(DB.spel_afspraken[0], { status: 'voorgesteld', tijd: iso(Date.UTC(2026, 11, 9, 19, 0)), updated_at: iso(NU - 10 * 60 * 1000) })
verzonden = []; r = await vraag({ afspraak_id: AF })
check('oude wijziging: niets', verzonden.length === 0 && r.data.reden === 'te oud', r)
Object.assign(DB.spel_afspraken[0], { updated_at: iso(NU) })
verzonden = []; await vraag({ afspraak_id: AF })
check('datum verder weg: dag en datum', verzonden[0] && verzonden[0][1].body === '🕒 Marcel wants to play Draughts: Wed 9 Dec at 20:00. Can you make it?', verzonden.map(v => v[1].body))

// 6. het is tijd: alleen bevestigd, alleen rond de tijd, allebei, maar één keer
Object.assign(DB.spel_afspraken[0], { status: 'bevestigd', tijd: iso(NU - 30 * 1000) })
verzonden = []; r = await vraag({ afspraak_nu: AF })
const nuA = verzonden.find(v => v[0] === 'a1'), nuB = verzonden.find(v => v[0] === 'b1')
check('het is tijd: allebei', verzonden.length === 2 && nuA[1].body === '🎮 Het is tijd voor Draughts met Bram!' && nuB[1].body === '🎮 Time for Draughts with Marcel!' && nuA[1].type === 'spel-nu', verzonden)
verzonden = []; await vraag({ afspraak_nu: AF })
check('het is tijd: maar één keer', verzonden.length === 0)
Object.assign(DB.spel_afspraken[0], { tijd: iso(NU - 20 * 60 * 1000) })
verzonden = []; r = await vraag({ afspraak_nu: AF })
check('het is tijd: niet meer na een kwartier', verzonden.length === 0 && r.data.reden === 'niet nu', r)
Object.assign(DB.spel_afspraken[0], { status: 'voorgesteld', tijd: iso(NU) })
verzonden = []; r = await vraag({ afspraak_nu: AF })
check('het is tijd: niet als het niet bevestigd is', verzonden.length === 0 && r.data.reden === 'niet bevestigd', r)

// 7. Spellen uitgezet: geen melding; rare id; de app mag deze soorten niet zelf vragen
Object.assign(DB.spel_afspraken[0], { status: 'voorgesteld', tijd: iso(NU + 3600 * 1000), voorgesteld_door: B, updated_at: iso(NU + 1) })
DB.chat_instellingen = [{ gebruiker_id: A, push_uit: ['spel'] }]
verzonden = []; await vraag({ afspraak_id: AF })
check('Spellen uitgezet: niets', verzonden.length === 0)
DB.chat_instellingen = []
const rr = [await vraag({ afspraak_id: 'x' }), await vraag({ afspraak_nu: '<b>' }), await vraag({ receiver_id: B, type: 'spel-nu' }, 'pas-a'), await vraag({ afspraak_id: '22222222-0000-4000-8000-000000000002' })]
check('rare id 400, app vraagt zelf 400, onbekende afspraak 404', rr.map(x => x.status).join() === '400,400,400,404', rr.map(x => x.status))

Date.now = echtNu
console.log(fout ? fout + ' FOUT' : 'ALLES GOED')
process.exit(fout ? 1 : 0)
