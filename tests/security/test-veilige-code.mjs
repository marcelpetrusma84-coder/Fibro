// test-veilige-code.mjs (11 dec 2026, beveiligingstestset): de eigen code van de app (alle .js, .html en .css,
// zonder de ingepakte bibliotheken) gebruikt geen gevaarlijke bouwstukken.
//  1. Geen eval(), new Function() of setTimeout/setInterval met tekst: daarmee wordt tekst als code uitgevoerd.
//  2. document.write alleen voor het lettertype bovenaan een pagina, en dan alleen met een echte lettertypenaam
//     (letters, cijfers, spaties, komma's, aanhalingstekens). Zo kan een rare waarde in localStorage nooit HTML worden.
//     Eén uitzondering: taal.js laadt zo de Engelse woordenlijst (taal-en.js, een vast adres naast taal.js zelf).
//  3. Een link die in een nieuw venster opent (target="_blank") naar een andere site heeft rel="noopener": anders kan
//     die site jouw Stekky-venster ombuigen naar een nagemaakte inlogpagina.
//  4. Berichten tussen vensters (window.addEventListener('message')) worden alleen gelezen als ze van onze eigen
//     pagina komen (e.origin of e.source wordt gecontroleerd). Ook de service worker kijkt wie er praat.
//  5. Geen javascript:-links en geen onversleutelde http://-adressen naar andere sites.
//  6. De service worker raakt alleen GET-verzoeken van Stekky zelf aan (nooit Supabase, nooit andere sites), zodat
//     er nooit iets met een inlogpas in de cache belandt.
import assert from 'node:assert/strict'
import { eigenCode, lees, regelVan } from '../tools/appbestanden.mjs'

const bestanden = eigenCode()
assert.ok(bestanden.length > 250, 'genoeg eigen bestanden (' + bestanden.length + ')')
const fout = []
const meld = (p, t, i, wat) => fout.push(p + ':' + regelVan(t, i) + ' ' + wat)
// commentaar weg (grof, maar goed genoeg: we zoeken naar code, niet naar uitleg)
const zonderCommentaar = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length))

const LETTERTYPE_SLOT = /if \(f && \/\^\[\\w\\s,'"-\]\{1,160\}\$\/\.test\(f\)\)/
const ECHTE_LETTERTYPEN = ["'DM Sans', sans-serif", "'Press Start 2P Tekst', cursive", "Lobster, cursive", "'Bungee Shade',cursive"]
const RARE_WAARDEN = ['x}</style><script>alert(1)</script>', 'a;}body{background:url(//x.nl)}', '<img src=x onerror=alert(1)>']

for (const p of bestanden) {
  const ruw = lees(p), t = zonderCommentaar(ruw)

  // 1
  for (const m of t.matchAll(/(?<![\w.$])eval\s*\(|new\s+Function\s*\(|set(?:Timeout|Interval)\s*\(\s*['"`]/g))
    meld(p, t, m.index, 'tekst als code uitvoeren (' + m[0].trim() + ')')

  // 2
  for (const m of t.matchAll(/document\.write(?:ln)?\s*\(/g)) {
    const ervoor = t.slice(Math.max(0, m.index - 400), m.index)
    const woordenlijst = p === 'taal.js' && t.startsWith("document.write('<script src=\"' + new URL('taal-en.js?v=", m.index)
    if (!LETTERTYPE_SLOT.test(ervoor) && !woordenlijst) meld(p, t, m.index, 'document.write zonder de lettertype-controle')
  }

  // 3: in HTML-tags, in JS-objecten ({ target: '_blank' }) en bij a.target = '_blank'
  for (const m of t.matchAll(/<a\b[^>]*\btarget=["']?_blank[^>]*>/gi))
    if (/href=["']?https?:/i.test(m[0]) && !/noopener/i.test(m[0])) meld(p, t, m.index, 'link naar een andere site zonder rel="noopener"')
  for (const m of t.matchAll(/\.target\s*=\s*['"]_blank['"]/g)) {
    const buurt = t.slice(Math.max(0, m.index - 200), m.index + 200)
    if (!/noopener/.test(buurt)) meld(p, t, m.index, 'target=_blank zonder rel=noopener')
  }
  for (const m of t.matchAll(/window\.open\s*\(([^)]*)\)/g))
    if (/https?:|,\s*['"]_blank/.test(m[1]) && !/noopener/.test(m[1])) meld(p, t, m.index, 'window.open zonder noopener')

  // 4
  for (const m of t.matchAll(/(?:window|self|globalThis)\.addEventListener\(\s*['"]message['"]/g)) {
    const romp = t.slice(m.index, m.index + 400)
    if (!/\.origin\b|\.source\b/.test(romp)) meld(p, t, m.index, 'berichtenluisteraar zonder controle van e.origin of e.source')
  }

  // 5
  for (const m of t.matchAll(/['"`(]\s*javascript:/gi)) meld(p, t, m.index, 'javascript:-link')
  for (const m of t.matchAll(/(?:src|href|url)\s*[=(:]\s*['"`]?http:\/\/(?!127\.0\.0\.1|localhost|x\/|www\.w3\.org)/gi))
    meld(p, t, m.index, 'onversleuteld http://-adres')
}

// 2 (vervolg): de lettertype-controle laat echte lettertypen door en rare waarden niet
const slot = /^[\w\s,'"-]{1,160}$/
for (const w of ECHTE_LETTERTYPEN) assert.ok(slot.test(w), 'lettertype mag: ' + w)
for (const w of RARE_WAARDEN) assert.ok(!slot.test(w), 'geen lettertype: ' + w)
const { LETTERTYPES } = await import('../../lettertypes.js')
for (const l of LETTERTYPES) assert.ok(slot.test("'" + l.naam + "', " + l.val), 'elk lettertype uit lettertypes.js mag: ' + l.naam)

// 6
const sw = zonderCommentaar(lees('service-worker.js'))
const ophalen = sw.slice(sw.indexOf("addEventListener('fetch'"))
assert.ok(ophalen.length > 100, 'de service worker heeft een fetch-luisteraar')
assert.match(ophalen.slice(0, 300), /req\.method\s*!==\s*'GET'\)\s*return/, 'de service worker laat alles behalve GET met rust')
assert.match(ophalen.slice(0, 500), /url\.origin\s*!==\s*self\.location\.origin\)\s*return/, 'de service worker laat andere sites (Supabase) met rust')

// De controles zelf werken
assert.match(zonderCommentaar('const a = 1 // eval(x)'), /^const a = 1\s*$/)
assert.ok(/(?<![\w.$])eval\s*\(/.test(zonderCommentaar('x = eval("1")')))

assert.deepEqual(fout, [], 'Gevaarlijke code gevonden:\n  ' + fout.join('\n  '))
console.log('test-veilige-code: ' + bestanden.length + ' eigen bestanden, geen gevaarlijke bouwstukken')
