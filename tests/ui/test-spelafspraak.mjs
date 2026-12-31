// test-spelafspraak.mjs (2 dec 2026): gemiste spel-uitnodiging en speltijd afspreken (spelafspraak.js).
// In de browser: tests/tools/proef375.py. Server: tests/tools/proef300.mjs (stuur-push) en sql/spel-afspraken.sql.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
const M = await import('../../spelafspraak.js')
const B = 'bbbbbbbb-0000-4000-8000-000000000002', ID = '11111111-0000-4000-8000-000000000001'

// berichten lezen: alleen geldige kaarten
assert.deepEqual(M.leesSpelKaart('spelgemist:dammen:' + B), { soort: 'gemist', spel: 'dammen', van: B })
assert.deepEqual(M.leesSpelKaart('spelafspraak:' + ID), { soort: 'afspraak', id: ID })
for (const x of ['spelgemist:Dammen:' + B, 'spelgemist:dammen:x', 'spelafspraak:<b>', 'e2e:v2:abc', 'spelinvite:dammen:' + B + ':s', null, 42])
  assert.equal(M.leesSpelKaart(x), null, String(x))
assert.equal(M.spelKaartKort('spelgemist:dammen:' + B), '🎮 Gemiste spel-uitnodiging')
// 16 dec 2026: "Afspraak" in plaats van "Speltijd", want het kan nu ook een beltijd zijn
assert.equal(M.spelKaartKort('spelafspraak:' + ID), '🕒 Afspraak')
assert.equal(M.spelKaartKort('hallo'), null)

// tijd in woorden
const nu = new Date(2026, 11, 2, 13, 0)
assert.equal(M.speltijdTekst(new Date(2026, 11, 2, 20, 0), nu), 'vandaag om 20:00')
assert.equal(M.speltijdTekst(new Date(2026, 11, 3, 19, 30), nu), 'morgen om 19:30')
assert.match(M.speltijdTekst(new Date(2026, 11, 9, 20, 0), nu), /^wo 9 dec om 20:00$/)
assert.equal(M.speltijdTekst('onzin', nu), '')

// snelle tijden: vanavond alleen als het nog minstens een half uur weg is
const labels = t => M.snelleTijden(t).map(x => x.label)
assert.deepEqual(labels(nu), ['Over 30 min', 'Over 1 uur', 'Vanavond 20:00', 'Morgen 19:00', 'Morgen 20:00'])
assert.ok(!labels(new Date(2026, 11, 2, 19, 45)).includes('Vanavond 20:00'))
assert.equal(M.snelleTijden(new Date(2026, 11, 2, 13, 2)).find(x => x.label === 'Over 30 min').tijd.getMinutes(), 35)
for (const k of M.snelleTijden(nu)) assert.ok(M.geldigeTijd(k.tijd, nu), k.label)
assert.ok(!M.geldigeTijd(new Date(nu.getTime() + 30 * 1000), nu))
assert.ok(!M.geldigeTijd(new Date(nu.getTime() + 31 * 24 * 3600 * 1000), nu))

// wat de kaart laat zien
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const rij = (status, door, tijd) => ({ status, voorgesteld_door: door, tijd: tijd.toISOString() })
const later = new Date(nu.getTime() + 3600 * 1000)
assert.equal(M.kaartStaat(null, A, nu), 'weg')
assert.equal(M.kaartStaat(rij('voorgesteld', B, later), A, nu), 'bevestigen')
assert.equal(M.kaartStaat(rij('voorgesteld', A, later), A, nu), 'wacht')
assert.equal(M.kaartStaat(rij('voorgesteld', B, new Date(nu.getTime() - 1000)), A, nu), 'voorbij')
assert.equal(M.kaartStaat(rij('bevestigd', B, later), A, nu), 'afgesproken')
assert.equal(M.kaartStaat(rij('bevestigd', B, new Date(nu.getTime() + 4 * 60 * 1000)), A, nu), 'nu')
assert.equal(M.kaartStaat(rij('bevestigd', B, new Date(nu.getTime() - 30 * 60 * 1000)), A, nu), 'nu')
assert.equal(M.kaartStaat(rij('bevestigd', B, new Date(nu.getTime() - 2 * 3600 * 1000)), A, nu), 'voorbij')

// de chat gebruikt het; het overzicht van chats ook; Engelse teksten bestaan
const c = lees('chat.html'), idx = lees('index.html'), en = lees('taal-en.js') + lees('spelafspraak.js') /* 16 dec 2026: eigen Engels in de module */, m = lees('spelafspraak.js')
assert.match(c, /from '\.\/spelafspraak\.js\?v=\d+'/)
assert.match(c, /!isBelregel\(content\) && !isSpelKaart\(content\)\)/)   // geen 'niet versleuteld' bij een kaart
assert.match(c, /if \(spelKaart\) \{/)
assert.match(idx, /spelKaartKort\(inh\)\?spelKaartKort\(inh\)/)
for (const [, zin] of m.matchAll(/T\('([^']+)'/g)) assert.ok(en.includes(JSON.stringify(zin) + ':') || en.includes("'" + zin + "':"), 'Engels voor: ' + zin)

// server: de SQL zet kaarten in de chat en roept stuur-push aan; stuur-push kent de soorten
const sql = lees('sql/spel-afspraken.sql'), f = lees('supabase/functions/stuur-push/index.ts')
assert.match(sql, /'spelafspraak:' \|\| afspraak/)
assert.match(sql, /'spelafspraak:' \|\| r\.id/)
assert.match(sql, /jsonb_build_object\('afspraak_id', new\.id\)/)
assert.match(sql, /jsonb_build_object\('afspraak_nu', r\.id\)/)
assert.match(sql, /cron\.schedule\('stekky-speltijd', '\* \* \* \* \*'/)
assert.match(sql, /revoke all on public\.spel_afspraken from public, anon, authenticated;\ngrant select on public\.spel_afspraken to authenticated;/)
for (const soort of ['"spel-tijd"', '"spel-afgesproken"', '"spel-nu"']) assert.ok(f.includes('  ' + soort + ': {'), soort)
assert.match(f, /if \(gemist && !\(await isGeblokkeerd\(supabase, afzender\)\)\) await zetGemistKaart\(supabase, afzender, receiver_id, spel\)/)
// 16 dec 2026: beltijd na een gemiste oproep (proef455)
assert.deepEqual(M.BEL_SPELLEN, ['bellen', 'videobellen'])
assert.ok(M.isBelAfspraak('bellen') && M.isBelAfspraak('videobellen') && !M.isBelAfspraak('dammen'))
for (const spel of M.BEL_SPELLEN) assert.match(spel, /^[a-z][a-z0-9]{1,39}$/) // past in spel_afspraken (geen nieuwe SQL)
assert.deepEqual(M.belInfo('bellen'), { icon: '📞', naam: 'Bellen' })
assert.deepEqual(M.belInfo('videobellen'), { icon: '📹', naam: 'Videobellen' })
assert.equal(M.belInfo('dammen'), null)
assert.match(c, /if \(belGemist && !belOud\) \{/)
assert.match(c, /maakBelGemistKaart\(\{ video: bericht\.content\.startsWith\('oproep:gemist:v'\) \}, spelKaartCtx\(tijd\)\)/)
assert.match(c, /bel: \(\) => \{ const v = geselecteerdeVriend; if \(v\) window\.location\.href = 'bellen\.html\?vriend='/)
for (const soort of ['"bel-tijd"', '"bel-afgesproken"', '"bel-nu"']) assert.ok(f.includes('  ' + soort + ': {'), soort)
assert.match(f, /const pre = isBelAfspraak\(a\.spel\) \? "bel-" : "spel-"/)
assert.match(f, /ALLEEN_SERVER\.add\("bel-tijd"\)\.add\("bel-afgesproken"\)\.add\("bel-nu"\)/)
console.log('spelafspraak: ok')
