// test-geen-geheimen.mjs (11 dec 2026, beveiligingstestset): er staan geen geheimen in de repo.
// De repo is openbaar: alles wat hier staat, kan iedereen lezen. Deze test zoekt in ALLE bestanden die git volgt
// (ook tests en workflows) naar dingen die op een geheim lijken:
//  - een Supabase-sleutel met de rol service_role (die mag alles, ook langs de RLS-regels) of een sb_secret_-sleutel;
//    de openbare sleutel (anon / sb_publishable_) mag wel: die is bedoeld voor de app;
//  - privésleutels (BEGIN ... PRIVATE KEY), sleutels van AWS, GitHub, Stripe, Slack en Google;
//  - een database-adres met een wachtwoord erin, een VAPID-privésleutel (pushmeldingen), het TURN-geheim;
//  - bestanden die zelf een geheim zijn (.env, .pem, .key, .keystore, .jks, .p12).
// Vindt hij iets: haal het weg, en vervang het geheim (het staat ook in de geschiedenis van git).
import assert from 'node:assert/strict'
import { gevolgd, lees, regelVan } from '../tools/appbestanden.mjs'

const fout = []
const meld = (p, tekst, i, wat) => fout.push(p + ':' + regelVan(tekst, i) + ' ' + wat)

// 1. Bestanden die zelf een geheim zijn
for (const p of gevolgd())
  if (/(^|\/)\.env(\.|$)|\.(pem|key|keystore|jks|p12|pfx)$/i.test(p)) fout.push(p + ' (zo\'n bestand hoort niet in de repo)')

// 2. In de tekst
const PATRONEN = [
  [/sb_secret_[A-Za-z0-9_-]{10,}/g, 'geheime Supabase-sleutel (sb_secret_)'],
  [/-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/g, 'privésleutel'],
  [/\bAKIA[0-9A-Z]{16}\b/g, 'AWS-sleutel'],
  [/\bgh[pousr]_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{20,}/g, 'GitHub-token'],
  [/\b[sr]k_live_[A-Za-z0-9]{10,}/g, 'Stripe-sleutel'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/g, 'Slack-token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/g, 'Google-sleutel'],
  [/postgres(?:ql)?:\/\/[^\s:'"@/]+:(?![$%{<]|\[|\*{3})[^\s@'"]{6,}@/g, 'database-adres met wachtwoord'],
  [/vapid[_-]?priv(?:ate)?[_-]?key\s*[:=]\s*['"`][A-Za-z0-9_-]{40,}/gi, 'VAPID-privésleutel'],
  [/^\s*static-auth-secret\s*=\s*(?![$%\\])\S{8,}/gm, 'TURN-geheim (static-auth-secret)'],
]
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g

let bekeken = 0
for (const p of gevolgd()) {
  if (/\.(png|jpe?g|webp|gif|avif|ico|mp3|wav|ogg|webm|mp4|woff2?|ttf|otf|wasm|task|nnue|gz|zip|pbf|bin)$/i.test(p)) continue
  let tekst
  try { tekst = lees(p) } catch (e) { continue }
  if (tekst.includes('\0')) continue
  bekeken++
  for (const [re, wat] of PATRONEN) for (const m of tekst.matchAll(re)) meld(p, tekst, m.index, wat)
  for (const m of tekst.matchAll(JWT)) {
    let inhoud = null
    try { inhoud = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')) } catch (e) { continue }
    if (inhoud && (inhoud.role === 'service_role' || inhoud.role === 'supabase_admin'))
      meld(p, tekst, m.index, 'Supabase-sleutel met rol ' + inhoud.role)
  }
}

// 3. De patronen zelf werken (anders is "niets gevonden" niets waard)
const nep = {
  service: 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url') + '.abcdefghijkl',
  anon: 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url') + '.abcdefghijkl',
}
const vindt = s => PATRONEN.some(([re]) => new RegExp(re.source, re.flags).test(s)) ||
  [...s.matchAll(JWT)].some(m => JSON.parse(Buffer.from(m[1], 'base64url').toString()).role === 'service_role')
assert.ok(vindt(nep.service), 'een service_role-sleutel wordt herkend')
assert.ok(!vindt(nep.anon), 'de openbare anon-sleutel mag')
// (de voorbeelden in stukjes, anders vindt de test zichzelf)
assert.ok(vindt('postgres://postgres:' + 'Geheim123@db.x.supabase.co:5432/postgres'), 'database-adres met wachtwoord')
assert.ok(!vindt('postgres://postgres:$FIBRO_DB_WACHTWOORD@db.x.supabase.co'), 'een variabele is geen wachtwoord')
assert.ok(vindt('static-auth-secret=abcdef0123456789'), 'TURN-geheim')
assert.ok(!vindt('echo "static-auth-secret=$GEHEIM"') && !vindt("static-auth-secret=%s\\n"), 'TURN-geheim uit een variabele mag')
assert.ok(vindt('-----BEGIN ' + 'PRIVATE KEY-----'), 'privésleutel')

assert.ok(bekeken > 300, 'er zijn genoeg bestanden bekeken (' + bekeken + ')')
assert.deepEqual(fout, [], 'Mogelijke geheimen in de repo:\n  ' + fout.join('\n  '))
console.log('test-geen-geheimen: ' + bekeken + ' bestanden bekeken, geen geheimen gevonden')
