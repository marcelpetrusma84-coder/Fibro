// privacy.html (17 dec 2026): de privacyverklaring bestaat, is helemaal vertaald, en is te vinden bij het aanmelden,
// onderaan de inlogpagina, op Over Stekky en in het menu op Home.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const lees = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8')
const privacy = lees('privacy.html'), over = lees('over.html'), index = lees('index.html'), login = lees('login.html')

// 1. De pagina volgt de huisregels van de andere pagina's
assert.match(privacy, /<html lang="nl" data-taal/)
assert.equal(privacy.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0], over.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0], 'dezelfde huisregel als Over Stekky')
assert.match(privacy, /<script src="huisregel\.js\?v=\d+"><\/script>/, 'huisregel.js')
assert.match(privacy, /<script src="foutmelder\.js\?v=\d+"><\/script>/, 'foutmelder.js')
assert.match(privacy, /<script src="taal\.js\?v=\d+"><\/script>/, 'taal.js')
assert.match(privacy, /<meta name="viewport"/)
assert.doesNotMatch(privacy, /https?:\/\/(?!qmgatbphiplrfxrljtbe\.supabase\.co)/, 'geen externe adressen')

// 2. Elke zichtbare tekst heeft een Engelse versie
{
  const blok = privacy.match(/<script>\n(\/\/ 17 dec 2026[\s\S]*?)<\/script>/)[1]
  const w = {}
  new Function('window', blok)(w)
  const en = w.FIBRO_EN
  const teksten = [...privacy.matchAll(/<(\w+)[^>]*\bdata-t>([\s\S]*?)<\/\1>/g)].map(m => m[2].trim()).filter(Boolean)
  assert.ok(teksten.length >= 60, 'teksten gevonden')
  for (const t of teksten) assert.ok(typeof en[t] === 'string' && en[t].length > 0, 'Engels ontbreekt: ' + t)
}

// 3. Wat de wet (AVG) vraagt, staat erin
for (const z of ['Marcel Petrusma', 'fibro.contact@proton.me', 'artikel 6 lid 1', 'Autoriteit Persoonsgegevens',
  'Mijn gegevens downloaden', 'Account verwijderen', 'Stekky is vanaf 16 jaar', 'Supabase', 'Hoe lang Stekky je gegevens bewaart']) {
  assert.ok(privacy.includes(z), 'staat erin: ' + z)
}

// 4. Te vinden bij het aanmelden (nieuw tabblad), onderaan de inlogpagina, op Over Stekky en in het menu op Home
const LINK = 'Lees hier hoe Stekky met je gegevens omgaat: de <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent)">privacyverklaring</a>.'
for (const p of ['login.html', 'invite.html']) {
  const s = lees(p)
  assert.ok(s.includes('data-t>' + LINK + '</div>'), p + ': link naar de privacyverklaring bij het aanmelden')
  assert.ok(s.includes("'" + LINK + "': 'Read how {app} handles your data"), p + ': ook in het Engels')
}
assert.ok(login.includes('<a href="privacy.html" data-t>Privacy</a>'), 'onderaan de inlogpagina')
assert.ok(over.includes('<a href="privacy.html"'), 'Over Stekky verwijst naar de privacyverklaring')
assert.match(index, /item\(g, T\('\\u\{1F512\} Privacyverklaring'\), \(\) => \{ window\.location\.href = 'privacy\.html' \}\)/, 'menu op Home')
assert.ok(index.includes("'\\u{1F512} Privacyverklaring': '\\u{1F512} Privacy statement'"), 'menu op Home in het Engels')

console.log('test-privacy: alles goed')
