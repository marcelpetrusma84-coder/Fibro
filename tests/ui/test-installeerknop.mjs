// 21 dec 2026 (Marcel): Stekky installeren in alle bekende browsers op Android en de pc (beginscherm.js).
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const lees = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8')
globalThis.window = { matchMedia: () => ({ matches: false }) }
const { browserSoort } = await import(new URL('../../beginscherm.js', import.meta.url))
const A = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) '
const W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'
for (const [ua, wat, extra] of [
  [A + 'Chrome/158.0.0.0 Mobile Safari/537.36', 'chrome'],
  [A + 'Chrome/158.0.0.0 Mobile Safari/537.36', 'brave', { brave: {} }],
  [A + 'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36', 'samsung'],
  [A + 'Chrome/158.0.0.0 Mobile Safari/537.36 EdgA/158.0.0.0', 'edge'],
  [A + 'Chrome/150.0.0.0 Mobile Safari/537.36 OPR/92.0.0.0', 'opera'],
  ['Mozilla/5.0 (Android 16; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0', 'firefox'],
  ['Mozilla/5.0 (Linux; Android 16; Pixel 8; wv) AppleWebKit/537.36 Version/4.0 Chrome/158.0.0.0 Mobile Safari/537.36 Instagram 400.0', 'inapp'],
  [W, 'chrome'], [W + ' Edg/158.0.0.0', 'edge'], [W + ' OPR/125.0.0.0', 'opera'], [W + ' Vivaldi/7.5', 'vivaldi'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0', 'firefox'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', 'safari'],
  ['iets onbekends', 'anders'],
]) assert.equal(browserSoort({ userAgent: ua, ...extra }), wat, ua)
delete globalThis.window
for (const p of ['login.html', 'over.html']) {
  const s = lees(p)
  assert.match(s, /installatie\.js\?v=1/, p)
  assert.match(s, /id="installeerKnop"/, p)
  assert.match(s, /maakInstalleerKnop\(/, p)
}
console.log('ok: installeerknop, browser herkennen')

// 21 dec 2026 (Marcel): in wat gebruikers zien heet de app Stekky, niet Fibro (interne namen en herstelcodes blijven)
const uitleg = lees('beginscherm.js')
assert.doesNotMatch(uitleg, /'fibro'|stekky\.app\b/, 'de tekeningen tonen stekky.online')
assert.match(lees('account.js'), /'stekky-gegevens-'/)
assert.match(lees('chat.html'), /'stekky-foto-'/)
console.log('ok: de naam Stekky in tekeningen en downloads')
