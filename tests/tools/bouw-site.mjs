// bouw-site.mjs (14 dec 2026, Marcel: "versienummers loslaten") - maakt de site die online gaat, met vingerafdrukken.
//
// In gewone woorden: de telefoon bewaart scripts, plaatjes en geluiden met een ?v= erachter, zodat Stekky snel opent en
// zonder internet werkt. Aan dat ?v= ziet hij dat er iets nieuws is. Vroeger moesten we die nummers met de hand (of met
// verhoog-versies.mjs) ophogen, en dat gaf steeds botsingen tussen pull requests. Nu niet meer: de nummers in de code
// doen er niet meer toe (laat ze staan; bij een nieuwe verwijzing schrijf je gewoon ?v=1). Deze bouwstap maakt een kopie
// van alles in _site/ en zet achter elke verwijzing naar een bestand een vingerafdruk van wat erin staat:
//   import ... from './geomon.js?v=25'   ->   './geomon.js?v=3fa9c01e2b'
// Verandert een bestand, dan verandert zijn vingerafdruk. En omdat de verwijzing in elk bestand dat hem gebruikt dan ook
// verandert, krijgt dat bestand ook een nieuwe (de hele ketting omhoog, vanzelf). Wat niet verandert, houdt zijn afdruk:
// dat hoeft de telefoon niet opnieuw op te halen.
//
// Wat het doet:
//   - alles kopiëren naar _site/ (behalve .git, node_modules, _site zelf, en net als vroeger op GitHub Pages: wat met een
//     punt of _ begint, behalve .well-known)
//   - in tekstbestanden (html, js, mjs, css, json, webmanifest, svg; niet *.min.js) elke verwijzing  <pad>?v=<getal>
//     waarvan het pad naar een echt bestand wijst (vanaf de map van dat bestand, of vanaf de hoofdmap) vervangen door
//     <pad>?v=<vingerafdruk>. Een pad dat in code aan elkaar geplakt wordt ('geluiden/' + naam + '.mp3?v=' + VERSIE)
//     blijft zoals het is: daar blijft het nummer met de hand (die veranderen bijna nooit).
//   - Stekky Studio (studio-spellen.js): het "v" van elk spel wordt de vingerafdruk van <id>-ui.js, <id>.js en
//     spelicoon/<id>.webp (spelBestand/regelBestand/spelIcoon plakken dat achter het pad)
//   - bestanden die elkaar over en weer gebruiken (een kringetje) krijgen samen één afdruk
//   - elke html-pagina krijgt direct na <head> een stempel <meta name="stekky-versie" content="<afdruk>"> (16 dec 2026,
//     voor nieuweversie.js: zo ziet de app dat er online een nieuwere versie van de pagina staat)
//   - het versienummer onderaan het menu (index.html, FIBRO_VERSIE en FIBRO_DATUM) wordt het nummer van de laatste pull
//     request en de datum daarvan (31 dec 2026: het stond al sinds oktober stil op v219)
//   - en schrijft _site/vingerafdrukken.json: { bestand: afdruk } (voor de browsertests, zie proefhulp.py)
// Gebruik:
//   node tests/tools/bouw-site.mjs                 bouwt _site/ (zo doen GitHub Pages, Netlify en de browsertests het)
//   node tests/tools/bouw-site.mjs --uit <map>     ergens anders heen
//   node tests/tools/bouw-site.mjs --controleer    alleen uitrekenen (niets schrijven) en zeggen of het klopt
//   import { bouw } from './bouw-site.mjs'          voor de tests: bouw({ bron, uit, schrijf })
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HIER = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HIER, '..', '..')
const OVERSLAAN = new Set(['.git', 'node_modules', '_site'])
// Net als GitHub Pages vroeger (Jekyll): wat met een punt of een liggend streepje begint, gaat niet online
// (behalve .well-known: daar staat assetlinks.json voor de Android-app, zie _config.yml)
const VERBORGEN = naam => (naam.startsWith('.') || naam.startsWith('_')) && naam !== '.well-known'
const TEKST = /\.(html|js|mjs|css|json|webmanifest|svg)$/i
const NIET_HERSCHRIJVEN = /\.min\.js$/i
// <pad>?v=<getal>: het pad begint na een aanhalingsteken, haakje, spatie of =, en heeft een extensie
export const VERWIJZING = /(?<=['"`(\s=])((?:\.{1,2}\/|\/)?[A-Za-z0-9_\-.%/]*[A-Za-z0-9_\-%]\.[A-Za-z0-9]{1,10})\?v=(\d+)(?![\w.])/g
const AFDRUK = 10
export const LIJSTJE = 'vingerafdrukken.json'

export const STEMPEL = 'stekky-versie'
// <meta name="stekky-versie" content="<afdruk>"> direct na de eerste <head>; een pagina zonder <head> blijft zoals ze is
export const metStempel = (html, afdruk) =>
  html.replace(/<head(?=[\s>])[^>]*>/i, kop => kop + '\n<meta name="' + STEMPEL + '" content="' + afdruk + '">')

// De versie: { nr, datum } uit de laatste commit ("... (#558)", datum 2026-12-31), op Netlify het nummer van de pull request.
export function versieUit({ onderwerp = '', datum = '', review = '' } = {}) {
  const nr = Number((/\(#(\d+)\)\s*$/.exec(onderwerp) || [])[1] || (/^\d+$/.test(review) ? review : 0))
  return { nr: nr > 0 ? nr : null, datum: /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : null }
}
export const metVersie = (html, v) => !v || !v.nr || !v.datum ? html
  : html.replace(/^const FIBRO_VERSIE = \d+$/m, 'const FIBRO_VERSIE = ' + v.nr).replace(/^const FIBRO_DATUM = '[\d-]+'$/m, "const FIBRO_DATUM = '" + v.datum + "'")
function versieVanNu() {
  try {
    const [onderwerp, datum] = execFileSync('git', ['log', '-1', '--format=%s%n%cs'], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')
    return versieUit({ onderwerp, datum, review: process.env.REVIEW_ID || '' })
  } catch (e) { return null }
}

const sha = (...delen) => { const h = crypto.createHash('sha256'); for (const d of delen) h.update(d); return h.digest('hex') }

function alleBestanden(bron) {
  const uit = []
  ;(function loop(d) {
    for (const naam of fs.readdirSync(d).sort()) {
      if (OVERSLAAN.has(naam) || VERBORGEN(naam)) continue
      const p = path.join(d, naam)
      const st = fs.lstatSync(p)
      if (st.isSymbolicLink()) continue
      if (st.isDirectory()) loop(p)
      else uit.push(path.relative(bron, p).split(path.sep).join('/'))
    }
  })(bron)
  return uit
}

// Naar welk bestand wijst dit pad (vanuit bestand 'van')? null als het geen bestand is.
function zoek(bestaat, van, pad) {
  let p = pad
  try { p = decodeURIComponent(pad) } catch (e) {}
  const kandidaten = p.startsWith('/') ? [p.slice(1)] : [path.posix.join(path.posix.dirname(van), p), path.posix.normalize(p.replace(/^\.\//, ''))]
  for (const k of kandidaten) if (!k.startsWith('..') && bestaat.has(k)) return k
  return null
}

// Studio-spellen: {"id":"x", ... "v":12 ...}
const STUDIO = 'studio-spellen.js'
const STUDIO_REGEL = /(\{"id":"([a-z0-9-]+)",[^\n]*?"v":)(\d+|"[0-9a-f]+")/g
const studioBestanden = id => [id + '-ui.js', id + '.js', 'spelicoon/' + id + '.webp']

export function bouw({ bron = REPO, uit = path.join(REPO, '_site'), schrijf = true, versie = null } = {}) {
  const lijst = alleBestanden(bron)
  const bestaat = new Set(lijst)
  const tekst = new Map()        // bestand -> inhoud (alleen tekstbestanden die we herschrijven)
  const afh = new Map()          // bestand -> [bestanden waar het naar verwijst]
  for (const f of lijst) {
    if (!TEKST.test(f) || NIET_HERSCHRIJVEN.test(f)) continue
    const s = fs.readFileSync(path.join(bron, f), 'utf8')
    tekst.set(f, s)
    const naar = new Set()
    for (const m of s.matchAll(VERWIJZING)) { const d = zoek(bestaat, f, m[1]); if (d && d !== f) naar.add(d) }
    if (f === STUDIO) for (const m of s.matchAll(STUDIO_REGEL)) for (const d of studioBestanden(m[2])) if (bestaat.has(d)) naar.add(d)
    afh.set(f, [...naar].sort())
  }

  const afdruk = new Map()       // bestand -> vingerafdruk
  const nieuw = new Map()        // bestand -> herschreven inhoud
  const binair = f => { if (!afdruk.has(f)) afdruk.set(f, sha(fs.readFileSync(path.join(bron, f))).slice(0, AFDRUK)); return afdruk.get(f) }
  const van = f => (tekst.has(f) ? afdruk.get(f) : binair(f))
  // herschrijf: elke verwijzing krijgt de afdruk (of de plaatshouder voor bestanden in hetzelfde kringetje)
  const herschrijf = (f, s, binnen = null) => {
    let t = s.replace(VERWIJZING, (heel, pad, getal) => {
      const d = zoek(bestaat, f, pad)
      if (!d) return heel
      if (d === f) return pad + '?v=' + (binnen ? '~' : getal)          // naar zichzelf: laten
      if (binnen?.has(d)) return pad + '?v=~' + d
      return pad + '?v=' + van(d)
    })
    if (f === STUDIO) t = t.replace(STUDIO_REGEL, (heel, voor, id) => {
      const delen = studioBestanden(id).filter(d => bestaat.has(d))
      if (!delen.length) return heel
      if (binnen && delen.some(d => binnen.has(d))) return voor + '"~"'
      return voor + '"' + sha(...delen.map(van)).slice(0, AFDRUK) + '"'
    })
    return t
  }

  // Tarjan: de kringetjes (sterk samenhangende groepen), in een volgorde waarin wat je gebruikt eerst komt
  let teller = 0
  const index = new Map(), laag = new Map(), opStapel = new Set(), stapel = [], groepen = []
  for (const start of [...tekst.keys()].sort()) {
    if (index.has(start)) continue
    const werk = [[start, 0]]
    index.set(start, teller); laag.set(start, teller); teller++; stapel.push(start); opStapel.add(start)
    while (werk.length) {
      const top = werk[werk.length - 1]
      const [v, i] = top
      const buren = (afh.get(v) || []).filter(d => tekst.has(d))
      if (i < buren.length) {
        top[1]++
        const w = buren[i]
        if (!index.has(w)) {
          index.set(w, teller); laag.set(w, teller); teller++; stapel.push(w); opStapel.add(w); werk.push([w, 0])
        } else if (opStapel.has(w)) laag.set(v, Math.min(laag.get(v), index.get(w)))
      } else {
        werk.pop()
        if (werk.length) { const ouder = werk[werk.length - 1][0]; laag.set(ouder, Math.min(laag.get(ouder), laag.get(v))) }
        if (laag.get(v) === index.get(v)) {
          const groep = []
          let w
          do { w = stapel.pop(); opStapel.delete(w); groep.push(w) } while (w !== v)
          groepen.push(groep.sort())
        }
      }
    }
  }

  let kringen = 0
  for (const groep of groepen) {
    if (groep.length === 1 && !(afh.get(groep[0]) || []).includes(groep[0])) {
      const f = groep[0]
      const t = herschrijf(f, tekst.get(f))
      nieuw.set(f, t); afdruk.set(f, sha(t).slice(0, AFDRUK))
      continue
    }
    // een kringetje: samen één afdruk (uit de inhoud van allemaal), en dan per bestand een eigen afdruk daarvan
    kringen++
    const binnen = new Set(groep)
    const samen = sha(...groep.map(f => f + '\0' + herschrijf(f, tekst.get(f), binnen) + '\0'))
    for (const f of groep) afdruk.set(f, sha(samen, f).slice(0, AFDRUK))
    for (const f of groep) nieuw.set(f, herschrijf(f, tekst.get(f)))
  }

  // 16 dec 2026: elke html-pagina krijgt een stempel met haar eigen vingerafdruk, direct na <head>. nieuweversie.js
  // vergelijkt die met de pagina online: anders, dan toont de app (iPhone-beginscherm) nog een oude kopie.
  for (const [f, t] of nieuw) if (/\.html$/i.test(f)) nieuw.set(f, metStempel(t, afdruk.get(f)))

  // Pas na de vingerafdrukken: een nieuw versienummer alleen maakt de pagina niet "nieuw"
  if (versie && nieuw.has('index.html')) nieuw.set('index.html', metVersie(nieuw.get('index.html'), versie))

  // controle: is er nog een verwijzing naar een bestand met een getal (dan klopt er iets niet)?
  const vergeten = []
  for (const [f, t] of nieuw) for (const m of t.matchAll(VERWIJZING)) {
    const d = zoek(bestaat, f, m[1])
    if (d && d !== f && m[2].length !== AFDRUK) vergeten.push(f + ': ' + m[0])   // (een afdruk kan toevallig alleen cijfers zijn)
  }

  let verwijzingen = 0
  for (const [f, t] of nieuw) verwijzingen += (t.match(/\?v=[0-9a-f]{10}\b/g) || []).length
  if (schrijf) {
    fs.rmSync(uit, { recursive: true, force: true })
    for (const f of lijst) {
      const doel = path.join(uit, f)
      fs.mkdirSync(path.dirname(doel), { recursive: true })
      if (nieuw.has(f)) fs.writeFileSync(doel, nieuw.get(f))
      else fs.copyFileSync(path.join(bron, f), doel)
    }
    // het lijstje met alle vingerafdrukken (voor de browsertests: proefhulp.py zet in een test 'x.js?v=5' om naar de
    // echte afdruk, zodat de test dezelfde kopie van een script gebruikt als de pagina)
    const lijstje = {}
    for (const f of [...afdruk.keys()].sort()) lijstje[f] = afdruk.get(f)
    fs.writeFileSync(path.join(uit, LIJSTJE), JSON.stringify(lijstje))
  }
  return { bestanden: lijst.length, herschreven: nieuw.size, verwijzingen, kringen, vergeten, afdruk, nieuw }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2)
  const i = a.indexOf('--uit')
  const uit = i >= 0 ? path.resolve(a[i + 1]) : path.join(REPO, '_site')
  const controleer = a.includes('--controleer')
  const t0 = Date.now()
  const r = bouw({ uit, schrijf: !controleer, versie: versieVanNu() })
  console.log(`${controleer ? 'Uitgerekend' : 'Gebouwd in ' + path.relative(REPO, uit) + '/'}: ${r.bestanden} bestanden, ` +
    `${r.verwijzingen} verwijzingen met een vingerafdruk, ${r.kringen} kringetjes (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
  if (r.vergeten.length) {
    console.log('FOUT: deze verwijzingen kregen geen vingerafdruk:\n  ' + r.vergeten.slice(0, 20).join('\n  '))
    process.exit(1)
  }
}
