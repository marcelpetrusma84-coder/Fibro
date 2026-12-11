// test-huisregel-overal.mjs (11 dec 2026, beveiligingstestset): elke pagina van de app heeft een strenge huisregel
// (Content-Security-Policy). De huisregel zegt de browser wat een pagina mag laden en waarheen hij mag praten. Komt er
// ooit toch een kwaadaardig stukje tekst als HTML op een pagina, dan houdt de huisregel het grootste deel tegen.
// Per pagina (elk .html-bestand van de app):
//  - er is precies één huisregel, in de <head>-kant van de pagina (vóór het eerste <script src>);
//  - default-src 'self', object-src 'none', base-uri 'self' en form-action 'self';
//  - scripts alleen van Stekky zelf: geen 'unsafe-eval', geen andere sites, geen * of https: in script-src;
//    ('wasm-unsafe-eval' mag: dat is alleen voor WebAssembly, zoals de schaakcomputer);
//  - nergens een kale * en nergens http: (onversleuteld);
//  - connect-src (waarheen de pagina praat) zonder * en zonder "elke https-site".
import assert from 'node:assert/strict'
import { appBestanden, lees } from '../tools/appbestanden.mjs'

const paginas = appBestanden().filter(p => p.endsWith('.html'))
assert.ok(paginas.length >= 15, 'genoeg pagina\'s gevonden (' + paginas.length + ')')

function regels(csp) {
  const uit = {}
  for (const deel of csp.split(';')) {
    const [naam, ...waarden] = deel.trim().split(/\s+/)
    if (naam) uit[naam.toLowerCase()] = waarden
  }
  return uit
}

const fout = []
for (const p of paginas) {
  const html = lees(p)
  const metas = [...html.matchAll(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=(["'])(.*?)\1/gis)]
  if (metas.length !== 1) { fout.push(p + ': ' + metas.length + ' huisregels (verwacht 1)'); continue }
  const eersteScript = html.search(/<script[^>]+src=/i)
  if (eersteScript >= 0 && metas[0].index > eersteScript) fout.push(p + ': de huisregel staat pas na een <script src>')
  const r = regels(metas[0][2])
  const heeft = (naam, waarde) => (r[naam] || []).includes(waarde)
  if (!heeft('default-src', "'self'")) fout.push(p + ": default-src 'self' ontbreekt")
  if (!heeft('object-src', "'none'")) fout.push(p + ": object-src 'none' ontbreekt")
  if (!heeft('base-uri', "'self'") && !heeft('base-uri', "'none'")) fout.push(p + ": base-uri 'self' ontbreekt")
  if (!heeft('form-action', "'self'") && !heeft('form-action', "'none'")) fout.push(p + ": form-action 'self' ontbreekt")
  const scripts = r['script-src'] || r['default-src'] || []
  for (const w of scripts)
    if (!["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'blob:'].includes(w) && !/^'(nonce|sha256)-/.test(w))
      fout.push(p + ': script-src staat ' + w + ' toe')
  for (const [naam, waarden] of Object.entries(r)) {
    if (waarden.includes('*')) fout.push(p + ': ' + naam + ' staat alles (*) toe')
    if (waarden.some(w => w === 'http:' || /^http:\/\//.test(w))) fout.push(p + ': ' + naam + ' staat onversleuteld http toe')
  }
  if ((r['connect-src'] || []).includes('https:')) fout.push(p + ': connect-src staat elke https-site toe')
}

// De controle zelf werkt
assert.deepEqual(regels("default-src 'self'; object-src 'none'")['object-src'], ["'none'"])

assert.deepEqual(fout, [], 'Huisregels die niet streng genoeg zijn:\n  ' + fout.join('\n  '))
console.log('test-huisregel-overal: ' + paginas.length + ' pagina\'s, allemaal met een strenge huisregel')
