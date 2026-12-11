// test-sql-regels.mjs (11 dec 2026, beveiligingstestset): de SQL-bestanden (sql/*.sql) volgen de vaste regels
// voor een veilige database. Wat in sql/ staat, is wat er op de server hoort (Supabase).
//  1. Elke nieuwe tabel krijgt RLS (row level security: wie mag welke rij zien) in hetzelfde bestand.
//  2. Elke functie met "security definer" (werkt met de rechten van de database) zet zelf search_path, en met
//     pg_temp achteraan. Staat pg_temp er niet in het bestand zelf, dan zet een later bestand het goed
//     (alter function ... set search_path = ..., pg_temp; zie rechten-ronde3.sql).
//  3. Geen "grant all" of "grant ... truncate" aan anon (bezoekers) of authenticated (ingelogde gebruikers), en geen
//     tabelrecht voor anon behalve lezen van iets openbaars (in Stekky: niets).
//  4. Een RLS-regel noemt nooit alleen "true" voor iedereen (using (true) / with check (true)) bij schrijven.
//  5. Leesregels gebruiken (select auth.uid()) in plaats van auth.uid() (sneller: één keer per vraag) - alleen voor
//     regels die in of na rechten-ronde3.sql zijn bijgewerkt; oudere bestanden worden niet allemaal herschreven.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'

const MAP = path.join(REPO, 'sql')
const bestanden = readdirSync(MAP).filter(f => f.endsWith('.sql')).sort()
const zonderCommentaar = t => t.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
const teksten = Object.fromEntries(bestanden.map(f => [f, zonderCommentaar(readFileSync(path.join(MAP, f), 'utf8'))]))
const alles = Object.values(teksten).join('\n')
const fout = []

// Een functie in een SQL-tekst: naam, kop (alles buiten het lichaam) en of hij security definer is
export function functies(t) {
  const uit = []
  const re = /create\s+(?:or\s+replace\s+)?function\s+((?:public\.)?"?[\w]+"?)\s*\(([\s\S]*?)\$(\w*)\$[\s\S]*?\$\3\$([^;]*);/gi
  for (const m of t.matchAll(re)) {
    const kop = m[2] + ' ' + m[4]
    const sp = /set\s+search_path\s*(?:=|to)\s*([^\n;]*?)(?=\s+as\b|\s+language\b|\s+security\b|\s+stable\b|\s+volatile\b|\s+immutable\b|$|\n)/i.exec(kop)
    uit.push({ naam: m[1].replace(/^public\./, '').replace(/"/g, ''), definer: /security\s+definer/i.test(kop), searchPath: sp ? sp[1].trim() : null })
  }
  return uit
}

let aantalTabellen = 0, aantalDefiner = 0
for (const [f, t] of Object.entries(teksten)) {
  // 1
  for (const m of t.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?(\w+)"?/gi)) {
    aantalTabellen++
    const rls = new RegExp('alter\\s+table\\s+(?:if\\s+exists\\s+)?(?:only\\s+)?(?:public\\.)?"?' + m[1] + '"?\\s+enable\\s+row\\s+level\\s+security', 'i')
    if (!rls.test(t)) fout.push(f + ': tabel ' + m[1] + ' krijgt geen RLS (alter table ... enable row level security)')
  }
  // 2
  for (const fn of functies(t)) {
    if (!fn.definer) continue
    aantalDefiner++
    if (!fn.searchPath) { fout.push(f + ': security definer-functie ' + fn.naam + ' zet geen search_path'); continue }
    if (!/pg_temp/.test(fn.searchPath)) {
      const later = new RegExp('alter\\s+function\\s+(?:public\\.)?' + fn.naam + '\\s*\\([^)]*\\)\\s+set\\s+search_path\\s*(?:=|to)[^;]*pg_temp', 'i')
      if (!later.test(alles)) fout.push(f + ': security definer-functie ' + fn.naam + ' heeft geen pg_temp achteraan in search_path')
    }
  }
  // 3
  for (const m of t.matchAll(/grant\s+([\w\s,]+?)\s+on\s+(?:table\s+)?([\w.]+|all\s+tables\s+in\s+schema\s+\w+)\s+to\s+([\w\s,]+)/gi)) {
    const rechten = m[1].toLowerCase(), wie = m[3].toLowerCase()
    if (/\b(anon|authenticated|public)\b/.test(wie) && /\ball\b|truncate|trigger|references/.test(rechten))
      fout.push(f + ': grant ' + m[1].trim() + ' op ' + m[2] + ' aan ' + m[3].trim())
    if (/\banon\b/.test(wie) && !/^\s*select\s*$/.test(rechten) && !/function/i.test(m[0]))
      fout.push(f + ': anon (niet ingelogd) krijgt ' + m[1].trim() + ' op ' + m[2])
  }
  // 4
  for (const m of t.matchAll(/create\s+policy\s+("[^"]+"|\w+)\s+on\s+([\w.]+)([\s\S]*?);/gi)) {
    const romp = m[3].toLowerCase()
    const schrijven = /for\s+(insert|update|delete|all)/.test(romp) || !/for\s+select/.test(romp)
    if (schrijven && /(using|with\s+check)\s*\(\s*true\s*\)/.test(romp)) fout.push(f + ': regel ' + m[1] + ' op ' + m[2] + ' laat iedereen schrijven (true)')
  }
}

// 5: de regels die rechten-ronde3.sql sneller maakte, zijn ook in hun eigen bestand bijgewerkt (anders zet een
// herhaling van dat oude bestand ze weer terug)
for (const [f, regel] of [['koningsjacht-scores.sql', 'koningsjacht_read_own'], ['spel-scores.sql', 'spel_scores_eigen_lezen']]) {
  const m = new RegExp('create\\s+policy\\s+' + regel + '[\\s\\S]*?;', 'i').exec(teksten[f])
  assert.ok(m, f + ' maakt regel ' + regel)
  assert.match(m[0], /\(\s*select\s+auth\.uid\(\)\s*\)/i, f + ': ' + regel + ' gebruikt (select auth.uid())')
}

// rechten-ronde3.sql doet wat hij belooft
const r3 = teksten['rechten-ronde3.sql']
assert.ok(r3, 'sql/rechten-ronde3.sql bestaat')
assert.match(r3, /revoke\s+truncate,\s*trigger,\s*references\s+on\s+public\.%I\s+from\s+public,\s*anon,\s*authenticated/i)
assert.match(r3, /alter\s+default\s+privileges\s+in\s+schema\s+public\s+revoke\s+truncate/i)
assert.match(r3, /set\s+public\s*=\s*false/i, 'de foto-opslag gaat op slot')
assert.ok((r3.match(/^begin;/m) || []).length === 1 && /^commit;/m.test(r3), 'alles in één keer (begin ... commit)')
assert.match(readFileSync(path.join(MAP, 'controle-alles.sql'), 'utf8'), /'rechten-ronde3\.sql'/, 'controle-alles.sql kent rechten-ronde3.sql')

// De controle zelf werkt (een fout bestand wordt herkend)
const proef = functies(`create or replace function public.x(a int) returns int language sql security definer set search_path = public as $$ select 1 $$;
create function y() returns int language sql security definer as $f$ select 2 $f$;
create function z() returns int language sql stable as $$ select 3 $$;`)
assert.deepEqual(proef.map(f => [f.naam, f.definer, f.searchPath]), [['x', true, 'public'], ['y', true, null], ['z', false, null]])

assert.ok(aantalTabellen >= 30 && aantalDefiner >= 60, 'de controle vond genoeg tabellen (' + aantalTabellen + ') en functies (' + aantalDefiner + ')')
assert.deepEqual(fout, [], 'De SQL volgt de regels niet:\n  ' + fout.join('\n  '))
console.log('test-sql-regels: ' + bestanden.length + ' bestanden, ' + aantalTabellen + ' tabellen met RLS, ' + aantalDefiner + ' security definer-functies met een veilig search_path')
