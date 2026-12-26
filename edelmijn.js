// edelmijn.js - de spelregels van Edelmijn ⛏️ (24 dec 2026, Marcel): een "drie op een rij" met edelstenen, diep in een
// mijn. Hoort bij edelmijn-ui.js (het scherm) en edelmijn-levels.js (de 30 levels). Zonder scherm, zodat het in Node te testen is.
//
// De basis (een bord zonder matches om mee te beginnen, rijen van 3 of meer vinden, stenen laten vallen en aanvullen,
// nagaan of een wissel een match geeft en of er nog zetten zijn) komt uit "match3" van remarkablegames
// (https://github.com/remarkablegames/match3, src/game.ts, MIT-licentie, Copyright (c) 2026 Menglin "Mark" Xu). Alles
// daarbovenop is nieuw voor Stekky: speciale stenen, obstakels, doelen per level, karretjes en schudden.
//
// The MIT License (MIT) - Copyright (c) 2026 Menglin "Mark" Xu <mark@remarkablemark.org>
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
// Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
// WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// In gewone woorden:
//   - Wissel twee stenen naast elkaar. 3 of meer van dezelfde kleur op een rij verdwijnen.
//   - 4 op een rechte rij geeft een boor (boort een hele rij of kolom weg), een L- of T-vorm geeft TNT (3 bij 3), en
//     5 op een rij geeft nucleair (wissel hem met een steen: alle stenen van die kleur verdwijnen).
//   - Een vierkant van 2 bij 2 geeft een vleermuis: gaat die af, dan raakt hij de vakjes ernaast en vliegt hij daarna naar
//     iets wat je nodig hebt voor je doel (26 dec 2026).
//   - Twee speciale stenen met elkaar wisselen geeft een dubbele klap; elk paar doet iets anders (COMBO hieronder).
//   - Obstakels: rotsblok (1 klap) en graniet (2 klappen) gaan kapot door een match ernaast of een ontploffing; een
//     steen in rots zit vast en komt los als hij zelf in een match zit (of door een ontploffing); een houten stut zet
//     een steen vast tot er een match naast zit (of een ontploffing); aarde onder een vakje graaf je weg met een match
//     of ontploffing op dat vakje; een mijnkarretje moet je naar beneden laten zakken.
//   - Elk level heeft doelen en een aantal zetten. Haal je de doelen, dan worden de zetten die over zijn bonuspunten.
//
//   - Goudkoorts (26 dec 2026): elke steen die weggaat vult de balk. Vol: je volgende 3 zetten tellen de punten dubbel.
//
//   nieuwSpel(level, rng)     een level beginnen
//   zet(spel, a, b, rng)      wissel vakje a en b ({x, y}); geeft { ok, spel, rondes } (rondes: wat er na elkaar gebeurt)
//   finale(spel, rng)         na een gehaald level: de zetten die over zijn worden boren en TNT die afgaan (alleen voor het oog)
//   doelenStand(spel)         hoe ver je bent met elk doel; gewonnen(spel), verloren(spel); kanZetten(spel)
//   sterren(spel)             0 tot 3 sterren (naar de punten)
export const KLEUREN = ['robijn', 'saffier', 'smaragd', 'topaas', 'amethist', 'barnsteen']
export const SPECIAAL = { boorH: 'boorH', boorV: 'boorV', tnt: 'tnt', nuke: 'nuke', vleermuis: 'vleermuis' }
// De dubbele klappen: welk paar geeft wat (de naam staat in ronde.combo, voor de melding en het geluid op het scherm)
export const COMBO = {
  'boor+boor': 'kruisboring',        // een hele rij én een hele kolom
  'boor+tnt': 'megaboor',            // drie rijen en drie kolommen
  'tnt+tnt': 'superdynamiet',        // 5 bij 5
  'boor+vleermuis': 'vliegendeboor', // de vleermuis brengt de boor naar je doel
  'tnt+vleermuis': 'luchtbom',       // de vleermuis laat TNT vallen op je doel
  'vleermuis+vleermuis': 'zwerm',    // drie vleermuizen
  'nuke': 'nucleair',                // nucleair met een gewone steen: alle stenen van die kleur
  'boor+nuke': 'borenregen',         // alle stenen van die kleur worden een boor
  'nuke+tnt': 'tntregen',            // alle stenen van die kleur worden TNT
  'nuke+vleermuis': 'vleermuisplaag', // alle stenen van die kleur worden een vleermuis
  'nuke+nuke': 'kernklap',           // het hele bord
}
const soortVan = sp => (sp === 'boorH' || sp === 'boorV' ? 'boor' : sp)

const PUNTEN = { steen: 10, blok: 30, korst: 20, stut: 20, aarde: 20, kar: 200, maak: { boorH: 50, boorV: 50, tnt: 80, nuke: 150, vleermuis: 40 }, zetOver: 150 }

export const KOORTS = { vol: 60, zetten: 3, keer: 2 }   // zoveel stenen voor een volle balk, zoveel zetten, zoveel keer de punten

// ---- het bord ----
// cel: { gat, s: steen of null, blok: null | { soort: 'rots' | 'graniet', hp }, korst: 0..2, stut: bool, aarde: 0..2 }
// steen: { id, k: kleur (0..), sp: speciaal of null }  of  { id, kar: true }
// Leveltekst per vakje: . gewoon  # geen vakje  R rotsblok  G graniet  k steen in rots  K steen in dubbele rots
//                       s houten stut  c mijnkarretje
//         onder (aarde): . niets  a aarde  A dubbele aarde
const isVast = c => !c || c.gat || !!c.blok || c.korst > 0 || c.stut
const heeftKleur = s => s && !s.kar && Number.isInteger(s.k)

function willekeurigeKleur(spel, rng, behalve = []) {
  const n = spel.kleuren
  for (let poging = 0; poging < 20; poging++) {
    const k = Math.floor(rng() * n) % n
    if (!behalve.includes(k)) return k
  }
  return Math.floor(rng() * n) % n
}
const nieuweSteen = (spel, k, sp = null) => ({ id: ++spel.teller, k, sp })
const binnen = (spel, x, y) => x >= 0 && y >= 0 && x < spel.b && y < spel.h
export const cel = (spel, x, y) => (binnen(spel, x, y) ? spel.cellen[y * spel.b + x] : null)

export function nieuwSpel(level, rng = Math.random) {
  const rijen = level.rijen, h = rijen.length, b = rijen[0].length
  const spel = { nummer: level.nummer || 1, b, h, kleuren: level.kleuren || 5, zetten: level.zetten, punten: 0, teller: 0,
    doelen: level.doelen.map(d => ({ ...d })), stand: {}, karrenWacht: 0, karrenBord: 0, cellen: [], drempels: level.sterren || null, klaar: false,
    koorts: 0, koortsZetten: 0 }
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const t = rijen[y][x], o = level.onder ? level.onder[y][x] : '.'
    const c = { gat: t === '#', s: null, blok: null, korst: 0, stut: false, aarde: o === 'a' ? 1 : o === 'A' ? 2 : 0 }
    if (t === 'R') c.blok = { soort: 'rots', hp: 1 }
    if (t === 'G') c.blok = { soort: 'graniet', hp: 2 }
    if (t === 'k') c.korst = 1
    if (t === 'K') c.korst = 2
    if (t === 's') c.stut = true
    if (t === 'c') c.s = { id: ++spel.teller, kar: true }
    spel.cellen.push(c)
  }
  // stenen erin zonder rij van 3 (zoals createGrid in het origineel)
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const c = cel(spel, x, y)
    if (c.gat || c.blok || c.s) continue
    const niet = []
    const l1 = cel(spel, x - 1, y), l2 = cel(spel, x - 2, y), o1 = cel(spel, x, y - 1), o2 = cel(spel, x, y - 2)
    if (heeftKleur(l1?.s) && heeftKleur(l2?.s) && l1.s.k === l2.s.k) niet.push(l1.s.k)
    if (heeftKleur(o1?.s) && heeftKleur(o2?.s) && o1.s.k === o2.s.k) niet.push(o1.s.k)
    const lo = cel(spel, x - 1, y - 1)   // ook geen vierkant van 2 bij 2
    if (heeftKleur(l1?.s) && heeftKleur(o1?.s) && heeftKleur(lo?.s) && l1.s.k === o1.s.k && lo.s.k === l1.s.k) niet.push(l1.s.k)
    c.s = nieuweSteen(spel, willekeurigeKleur(spel, rng, niet))
  }
  const kar = spel.doelen.find(d => d.soort === 'kar')
  spel.karrenBord = spel.cellen.filter(c => c.s && c.s.kar).length
  if (kar) spel.karrenWacht = Math.max(0, kar.n - spel.karrenBord)
  for (const d of spel.doelen) spel.stand[sleutel(d)] = 0
  spel.begin = tellingen(spel)
  if (!kanZetten(spel)) schud(spel, rng)
  return spel
}

const sleutel = d => d.soort + (d.k !== undefined ? ':' + d.k : '')
function tellingen(spel) {
  let blok = 0, korst = 0, aarde = 0
  for (const c of spel.cellen) { if (c.blok) blok += c.blok.hp; korst += c.korst + (c.stut ? 1 : 0); aarde += c.aarde }
  return { blok, korst, aarde }
}

export function kopie(spel) {
  return { ...spel, doelen: spel.doelen.map(d => ({ ...d })), stand: { ...spel.stand },
    cellen: spel.cellen.map(c => ({ ...c, s: c.s ? { ...c.s } : null, blok: c.blok ? { ...c.blok } : null })) }
}

// ---- matches vinden (findMatches, maar dan met de groepen erbij voor de speciale stenen) ----
function runs(spel) {
  const uit = []
  const kleurOp = (x, y) => { const c = cel(spel, x, y); return c && !c.gat && !c.blok && heeftKleur(c.s) ? c.s.k : -1 }
  for (let y = 0; y < spel.h; y++) {
    let x = 0
    while (x < spel.b) {
      const k = kleurOp(x, y); let e = x + 1
      while (k >= 0 && e < spel.b && kleurOp(e, y) === k) e++
      if (k >= 0 && e - x >= 3) uit.push({ richting: 'H', k, cellen: [...Array(e - x)].map((_, i) => ({ x: x + i, y })) })
      x = e
    }
  }
  for (let x = 0; x < spel.b; x++) {
    let y = 0
    while (y < spel.h) {
      const k = kleurOp(x, y); let e = y + 1
      while (k >= 0 && e < spel.h && kleurOp(x, e) === k) e++
      if (k >= 0 && e - y >= 3) uit.push({ richting: 'V', k, cellen: [...Array(e - y)].map((_, i) => ({ x, y: y + i })) })
      y = e
    }
  }
  // vierkanten van 2 bij 2 (richting '2')
  for (let y = 0; y + 1 < spel.h; y++) for (let x = 0; x + 1 < spel.b; x++) {
    const k = kleurOp(x, y)
    if (k >= 0 && kleurOp(x + 1, y) === k && kleurOp(x, y + 1) === k && kleurOp(x + 1, y + 1) === k) {
      uit.push({ richting: '2', k, cellen: [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }] })
    }
  }
  return uit
}
// runs die een vakje delen horen bij één groep
function groepen(spel) {
  const rs = runs(spel), ouder = rs.map((_, i) => i)
  const vind = i => (ouder[i] === i ? i : (ouder[i] = vind(ouder[i])))
  const waar = new Map()
  rs.forEach((r, i) => r.cellen.forEach(p => { const s = p.y * spel.b + p.x; if (waar.has(s)) ouder[vind(i)] = vind(waar.get(s)); else waar.set(s, i) }))
  const g = new Map()
  rs.forEach((r, i) => { const w = vind(i); if (!g.has(w)) g.set(w, []); g.get(w).push(r) })
  return [...g.values()].map(rij => {
    const cellen = new Map()
    for (const r of rij) for (const p of r.cellen) cellen.set(p.y * spel.b + p.x, p)
    const rechte = rij.filter(r => r.richting !== '2')
    const langste = Math.max(0, ...rechte.map(r => r.cellen.length))
    const H = rij.some(r => r.richting === 'H'), V = rij.some(r => r.richting === 'V')
    let sp = null
    if (langste >= 5) sp = 'nuke'
    else if (H && V) sp = 'tnt'
    else if (langste === 4) sp = rechte.find(r => r.cellen.length === 4).richting === 'H' ? 'boorH' : 'boorV'
    else if (rechte.length < rij.length) sp = 'vleermuis'
    const kruis = H && V ? rij.filter(r => r.richting === 'H').flatMap(r => r.cellen).find(p => rij.some(r2 => r2.richting === 'V' && r2.cellen.some(q => q.x === p.x && q.y === p.y))) : null
    return { k: rij[0].k, cellen: [...cellen.values()], sp, kruis, midden: rechte.length ? rechte.find(r => r.cellen.length === langste).cellen[Math.floor(langste / 2)] : rij[0].cellen[0] }
  })
}
export const heeftMatch = (spel) => runs(spel).length > 0

// ---- wat een speciale steen raakt ----
function bereik(spel, sp, x, y, k) {
  const uit = []
  const voeg = (px, py) => { if (binnen(spel, px, py) && !cel(spel, px, py).gat) uit.push({ x: px, y: py }) }
  if (sp === 'boorH') for (let i = 0; i < spel.b; i++) voeg(i, y)
  if (sp === 'boorV') for (let i = 0; i < spel.h; i++) voeg(x, i)
  if (sp === 'tnt') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) voeg(x + dx, y + dy)
  if (sp === 'nuke') for (let j = 0; j < spel.h; j++) for (let i = 0; i < spel.b; i++) { const c = cel(spel, i, j); if (heeftKleur(c.s) && c.s.k === k) voeg(i, j) }
  if (sp === 'vleermuis') for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) voeg(x + dx, y + dy)
  if (sp === 'groot') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) voeg(x + dx, y + dy)
  if (sp === 'kruis') { for (let i = 0; i < spel.b; i++) voeg(i, y); for (let i = 0; i < spel.h; i++) voeg(x, i) }
  if (sp === 'kruis3') for (let d = -1; d <= 1; d++) { for (let i = 0; i < spel.b; i++) voeg(i, y + d); for (let i = 0; i < spel.h; i++) voeg(x + d, i) }
  if (sp === 'alles') for (let j = 0; j < spel.h; j++) for (let i = 0; i < spel.b; i++) voeg(i, j)
  return uit
}
// de kleur die het meest op het bord ligt (voor nucleair dat door een ontploffing afgaat)
function meesteKleur(spel) {
  const n = Array(spel.kleuren).fill(0)
  for (const c of spel.cellen) if (heeftKleur(c.s)) n[c.s.k]++
  return n.indexOf(Math.max(...n))
}

// ---- de vleermuis: waar vliegt hij heen? ----
// Eerst naar iets voor een doel dat nog niet af is (rots, stut, aarde, of onder een karretje), dan naar een steen in de
// kleur van een doel, dan naar een ander obstakel, en anders zomaar naar een steen. Nooit naar iets wat al geraakt is.
function vliegDoel(spel, gehad, rng) {
  const lijst = [[], [], [], []]
  const open = doelenStand(spel).filter(d => d.over > 0)
  const wil = soort => open.some(d => d.soort === soort)
  for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
    const c = cel(spel, x, y), s = y * spel.b + x
    if (c.gat || gehad.weg.has(s) || gehad.blok.has(s) || gehad.korst.has(s) || gehad.stut.has(s)) continue
    if (!c.blok && (!c.s || c.s.kar)) continue
    let onderKar = false
    if (wil('kar')) for (let z = y - 1; z >= 0; z--) if (cel(spel, x, z).s?.kar) { onderKar = true; break }
    const vast = c.korst > 0 || c.stut
    if ((c.blok && wil('blok')) || (vast && wil('korst')) || (c.aarde > 0 && wil('aarde')) || onderKar) lijst[0].push({ x, y })
    else if (!c.blok && !vast && open.some(d => d.soort === 'kleur' && d.k === c.s.k)) lijst[1].push({ x, y })
    else if (c.blok || vast || c.aarde > 0) lijst[2].push({ x, y })
    else lijst[3].push({ x, y })
  }
  const kies = lijst.find(l => l.length)
  return kies ? kies[Math.floor(rng() * kies.length) % kies.length] : null
}
// één vleermuis vliegt van (x, y) naar zijn doel; lading: null, 'boorH', 'boorV' of 'tnt' (gaat daar af)
function vlieg(spel, ronde, x, y, k, lading, gehad, rng) {
  const naar = vliegDoel(spel, gehad, rng)
  if (!naar) return
  ronde.vluchten.push({ x, y, k, naar, lading, golf: ronde.golf })
  ronde.golf++                          // wat hij daar raakt, gebeurt pas als hij aankomt
  if (lading) ronde.effecten.push({ soort: lading, x: naar.x, y: naar.y, k, golf: ronde.golf })
  for (const p of lading ? bereik(spel, lading, naar.x, naar.y, k) : [naar]) raak(spel, ronde, p.x, p.y, 'klap', gehad)
  ronde.golf--
}

// ---- raken: wat er met een vakje gebeurt ----
// soort: 'match' (zit zelf in een match), 'klap' (ontploffing of boor), 'naast' (een match ernaast)
function raak(spel, ronde, x, y, soort, gehad) {
  const c = cel(spel, x, y)
  if (!c || c.gat) return
  const s = y * spel.b + x
  if (c.blok) {
    if (soort === 'match') return
    if (gehad.blok.has(s)) return
    gehad.blok.add(s)
    c.blok.hp--
    ronde.blok.push({ x, y, soort: c.blok.soort, hp: c.blok.hp, golf: ronde.golf })
    spel.punten += PUNTEN.blok; tel(spel, 'blok', 1)
    if (c.blok.hp <= 0) c.blok = null
    return
  }
  if (soort === 'naast') {
    if (c.stut && !gehad.stut.has(s)) { gehad.stut.add(s); c.stut = false; ronde.stut.push({ x, y, golf: ronde.golf }); spel.punten += PUNTEN.stut; tel(spel, 'korst', 1) }
    return
  }
  if (gehad.weg.has(s)) return
  if (c.korst > 0) {                    // steen in rots: de rots breekt (een laag), de steen blijft
    if (gehad.korst.has(s)) return
    gehad.korst.add(s)
    c.korst--; ronde.korst.push({ x, y, over: c.korst, golf: ronde.golf }); spel.punten += PUNTEN.korst; tel(spel, 'korst', 1)
    graaf(spel, ronde, c, x, y)
    return
  }
  if (c.stut) {                         // een ontploffing breekt de stut, de steen blijft
    if (soort === 'match') return
    if (gehad.stut.has(s)) return
    gehad.stut.add(s); c.stut = false; ronde.stut.push({ x, y, golf: ronde.golf }); spel.punten += PUNTEN.stut; tel(spel, 'korst', 1)
    graaf(spel, ronde, c, x, y)
    return
  }
  if (!c.s || c.s.kar) return           // een karretje gaat niet kapot
  gehad.weg.add(s)
  const st = c.s
  ronde.weg.push({ x, y, id: st.id, k: st.k, sp: st.sp, golf: ronde.golf })
  spel.punten += PUNTEN.steen * ronde.keer
  tel(spel, 'kleur:' + st.k, 1)
  graaf(spel, ronde, c, x, y)
  c.s = null
  if (st.sp) ronde.afgaan.push({ x, y, sp: st.sp, k: st.k, golf: ronde.golf })   // een speciale steen gaat af
}
function graaf(spel, ronde, c, x, y) {
  if (c.aarde > 0) { c.aarde--; ronde.aarde.push({ x, y, over: c.aarde, golf: ronde.golf }); spel.punten += PUNTEN.aarde; tel(spel, 'aarde', 1) }
}
function tel(spel, sl, n) { if (sl in spel.stand) spel.stand[sl] += n }

// ---- vallen en aanvullen (applyGravity, maar met vaste vakjes en karretjes) ----
function val(spel, ronde, rng) {
  const vallen = []
  for (let x = 0; x < spel.b; x++) {
    // van onder naar boven, in stukken: een vast vakje is de bodem van het stuk erboven
    let y = spel.h - 1
    while (y >= 0) {
      const onder = y
      let top = y
      while (top >= 0 && !isVast(cel(spel, x, top))) top--
      // het stuk loopt van top+1 tot onder (top = het vaste vakje erboven, of -1 = de bovenkant)
      let schrijf = onder
      for (let z = onder; z > top; z--) {
        const c = cel(spel, x, z)
        if (!c.s) continue
        if (z !== schrijf) {
          const d = cel(spel, x, schrijf)
          d.s = c.s; c.s = null
          vallen.push({ id: d.s.id, van: { x, y: z }, naar: { x, y: schrijf } })
        }
        schrijf--
      }
      // aanvullen: nieuwe stenen komen van boven het stuk binnen, achter elkaar
      let i = 0
      for (let z = schrijf; z > top; z--, i++) {
        const d = cel(spel, x, z)
        let st
        // een nieuw karretje: altijd als er geen meer op het bord staat, anders soms (hoogstens 2 tegelijk)
        const magKar = top === -1 && spel.karrenWacht > 0 && i === 0 && !karInKolom(spel, x) && (karenOpBord(spel) === 0 || (karenOpBord(spel) < 2 && rng() < 0.25))
        if (magKar) { st = { id: ++spel.teller, kar: true }; spel.karrenWacht-- }
        else st = nieuweSteen(spel, willekeurigeKleur(spel, rng))
        d.s = st
        vallen.push({ id: st.id, van: { x, y: top - i }, naar: { x, y: z }, nieuw: true })
      }
      y = top - 1
      while (y >= 0 && isVast(cel(spel, x, y))) y--
    }
  }
  ronde.val.push(...vallen)
}
const karInKolom = (spel, x) => { for (let y = 0; y < spel.h; y++) { const c = cel(spel, x, y); if (c.s && c.s.kar) return true } return false }
const karenOpBord = (spel) => spel.cellen.filter(c => c.s && c.s.kar).length
// het onderste vakje van een kolom (een karretje dat daar staat is binnen)
function bodem(spel, x) { for (let y = spel.h - 1; y >= 0; y--) { const c = cel(spel, x, y); if (!c.gat) return y } return -1 }
function karrenBinnen(spel, ronde) {
  let n = 0
  for (let x = 0; x < spel.b; x++) {
    const y = bodem(spel, x)
    const c = y >= 0 ? cel(spel, x, y) : null
    if (c && c.s && c.s.kar) {
      ronde.karren.push({ x, y, id: c.s.id })
      c.s = null; n++
      spel.punten += PUNTEN.kar; tel(spel, 'kar', 1)
    }
  }
  return n
}

// ---- een zet ----
// golf: 0 = meteen, 1 = als de eerste vleermuis aankomt, 2 = als een vleermuis die daar geraakt is weer aankomt, enzovoort.
// vluchten: de vleermuizen { x, y, k, naar, lading, golf }; combo: de naam uit COMBO; verandert: stenen die bij een
// "regen" eerst in een speciale steen veranderen { id, sp }.
function nieuweRonde(keer) { return { keer, golf: 0, vluchten: [], combo: null, verandert: [], weg: [], blok: [], korst: [], stut: [], aarde: [], afgaan: [], effecten: [], nieuweSpeciaal: [], val: [], karren: [], bord: null } }

const nieuwGehad = () => ({ blok: new Set(), korst: new Set(), stut: new Set(), weg: new Set() })

// Wat er gebeurt als je a en b wisselt; geeft hetzelfde terug als niets mag
export function zet(oud, a, b, rng = Math.random) {
  const ca = cel(oud, a.x, a.y), cb = cel(oud, b.x, b.y)
  const naast = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1
  if (oud.klaar || !naast || !ca || !cb || isVast(ca) || isVast(cb) || !ca.s || !cb.s || oud.zetten <= 0) return { ok: false, spel: oud, rondes: [] }
  const spel = kopie(oud)
  const A = cel(spel, a.x, a.y), B = cel(spel, b.x, b.y)
  const sa = A.s, sb = B.s
  A.s = sb; B.s = sa
  const r0 = nieuweRonde(1), gehad = nieuwGehad()
  // twee speciale stenen, of nucleair met een steen: een extra klap, ook zonder match
  const spA = !sa.kar && sa.sp, spB = !sb.kar && sb.sp
  let combo = false
  if ((spA && spB) || ((spA === 'nuke' || spB === 'nuke') && !sa.kar && !sb.kar)) {
    combo = true
    const plek = b
    const soorten = [soortVan(spA), soortVan(spB)].filter(Boolean).sort().join('+')
    const vleer = soorten.includes('vleermuis') && !soorten.includes('nuke')
    let gebied, effect = null
    r0.combo = COMBO[soorten]
    if (soorten === 'nuke+nuke') { gebied = bereik(spel, 'alles', plek.x, plek.y); effect = 'alles' }
    else if (soorten.includes('nuke')) {
      const ander = spA === 'nuke' ? sb : sa
      gebied = bereik(spel, 'nuke', plek.x, plek.y, ander.k); effect = 'nuke'
      if (ander.sp) {   // nucleair met een boor, TNT of vleermuis: alle stenen van die kleur worden zo'n steen en gaan af
        for (const p of gebied) {
          const c = cel(spel, p.x, p.y)
          if (c === A || c === B || c.korst || c.stut || c.s.sp === 'nuke') continue
          c.s.sp = soortVan(ander.sp) === 'boor' ? (rng() < 0.5 ? 'boorH' : 'boorV') : ander.sp
          r0.verandert.push({ id: c.s.id, sp: c.s.sp })
        }
      }
    }
    else if (vleer) gebied = bereik(spel, 'vleermuis', plek.x, plek.y)
    else if (soorten === 'tnt+tnt') { gebied = bereik(spel, 'groot', plek.x, plek.y); effect = 'groot' }
    else if (soorten === 'boor+tnt') { gebied = bereik(spel, 'kruis3', plek.x, plek.y); effect = 'kruis3' }
    else { gebied = bereik(spel, 'kruis', plek.x, plek.y); effect = 'kruis' }
    // de twee gewisselde stenen zelf gaan op in de klap (en gaan niet nog een keer af)
    for (const [c, p] of [[A, a], [B, b]]) if (c.s && !c.s.kar) {
      gehad.weg.add(p.y * spel.b + p.x); r0.weg.push({ x: p.x, y: p.y, id: c.s.id, k: c.s.k, sp: c.s.sp, golf: 0 }); spel.punten += PUNTEN.steen; tel(spel, 'kleur:' + c.s.k, 1); graaf(spel, r0, c, p.x, p.y); c.s = null
    }
    if (effect) r0.effecten.push({ soort: effect, x: plek.x, y: plek.y, golf: 0 })
    for (const p of gebied) raak(spel, r0, p.x, p.y, 'klap', gehad)
    if (vleer) {
      const lading = [spA, spB].find(sp => sp !== 'vleermuis') || null
      const k = (spA === 'vleermuis' ? sa : sb).k
      for (let i = 0; i < (lading ? 1 : 3); i++) vlieg(spel, r0, plek.x, plek.y, k, lading, gehad, rng)
    }
  } else if (!heeftMatch(spel)) {
    return { ok: false, spel: oud, rondes: [] }
  }
  spel.zetten--
  const inKoorts = spel.koortsZetten > 0
  spel.koortsStart = false
  const rondes = speelUit(spel, r0, gehad, rng, { a, b, eerste: !combo, keerPunten: inKoorts ? KOORTS.keer : 1, begin: oud.punten })
  // de goudkoorts-balk: elke steen telt; is hij vol, dan begint de goudkoorts bij de volgende zet
  if (inKoorts) spel.koortsZetten--
  else {
    spel.koorts = Math.min(KOORTS.vol, spel.koorts + rondes.reduce((t, o) => t + o.weg.length, 0))
    if (spel.koorts >= KOORTS.vol && !gewonnen(spel) && spel.zetten > 0) { spel.koorts = 0; spel.koortsZetten = KOORTS.zetten; spel.koortsStart = true }
  }
  // klaar: gewonnen? dan worden de zetten die over zijn bonuspunten
  if (gewonnen(spel)) { spel.bonus = spel.zetten * PUNTEN.zetOver; spel.punten += spel.bonus; spel.klaar = true }
  else if (spel.zetten <= 0) spel.klaar = true
  else if (!kanZetten(spel)) { schud(spel, rng); spel.geschud = true; if (rondes.length) rondes[rondes.length - 1].geschud = true }
  return { ok: true, spel, rondes }
}

// Na een gehaald level: hoogstens 'max' gewone stenen worden een boor of TNT en gaan samen af, met alles wat er al lag.
// De punten staan dan al vast (spel.bonus): dit is alleen het vuurwerk. Geeft { start: [{ x, y, id, sp }], rondes }.
export function finale(oud, rng = Math.random, max = 10) {
  const spel = kopie(oud)
  const los = []
  for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) { const c = cel(spel, x, y); if (!isVast(c) && heeftKleur(c.s) && !c.s.sp) los.push({ x, y }) }
  const start = []
  for (let i = 0; i < Math.min(max, oud.zetten) && los.length; i++) {
    const [p] = los.splice(Math.floor(rng() * los.length) % los.length, 1), s = cel(spel, p.x, p.y).s
    s.sp = ['boorH', 'boorV', 'tnt'][Math.floor(rng() * 3) % 3]
    start.push({ ...p, id: s.id, sp: s.sp })
  }
  const r0 = nieuweRonde(1), gehad = nieuwGehad()
  for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) if (cel(spel, x, y).s?.sp) raak(spel, r0, x, y, 'klap', gehad)
  return { start, rondes: r0.weg.length || r0.korst.length || r0.stut.length ? speelUit(spel, r0, gehad, rng, { door: true, hoogstens: 3, begin: oud.punten }) : [] }
}

// Speelt uit wat er na een zet gebeurt en geeft de rondes. door: ook doorgaan als de doelen gehaald zijn (finale).
function speelUit(spel, r0, gehad, rng, { a = null, b = null, eerste = false, keerPunten = 1, begin = 0, door = false, hoogstens = 60 }) {
  const rondes = []
  let vorige = begin
  // de rondes: matches weg, speciale stenen erbij, afgaan, vallen, karretjes, opnieuw zolang er matches zijn
  let ronde = r0, keer = 1
  for (let veilig = 0; veilig < hoogstens; veilig++) {
    const gs = groepen(spel).filter(g => g.cellen.some(p => !cel(spel, p.x, p.y).stut))
    if (!gs.length && !ronde.weg.length && !ronde.afgaan.length && !ronde.blok.length && !ronde.korst.length && !ronde.stut.length) break
    for (const g of gs) {
      // waar komt de speciale steen: op het vakje dat je wisselde, anders op het kruispunt of het midden
      let plek = null
      if (g.sp) {
        const kies = [eerste ? b : null, eerste ? a : null, g.kruis, g.midden].filter(Boolean)
        plek = kies.find(p => g.cellen.some(q => q.x === p.x && q.y === p.y) && !cel(spel, p.x, p.y).korst && !cel(spel, p.x, p.y).stut) || g.cellen.find(p => !cel(spel, p.x, p.y).korst && !cel(spel, p.x, p.y).stut) || null
      }
      for (const p of g.cellen) {
        if (plek && p.x === plek.x && p.y === plek.y) continue
        raak(spel, ronde, p.x, p.y, 'match', gehad)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) raak(spel, ronde, p.x + dx, p.y + dy, 'naast', gehad)
      }
      if (plek) {
        const c = cel(spel, plek.x, plek.y)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) raak(spel, ronde, plek.x + dx, plek.y + dy, 'naast', gehad)
        const oude = c.s
        if (oude && oude.sp) ronde.afgaan.push({ x: plek.x, y: plek.y, sp: oude.sp, k: oude.k, golf: 0 })   // een oude speciale steen op die plek gaat eerst af
        ronde.weg.push({ x: plek.x, y: plek.y, id: oude.id, k: oude.k, sp: oude.sp, wordt: g.sp, golf: 0 })
        tel(spel, 'kleur:' + g.k, 1); spel.punten += PUNTEN.steen * ronde.keer + PUNTEN.maak[g.sp]
        graaf(spel, ronde, c, plek.x, plek.y)
        c.s = nieuweSteen(spel, g.k, g.sp)
        gehad.weg.add(plek.y * spel.b + plek.x)
        ronde.nieuweSpeciaal.push({ x: plek.x, y: plek.y, id: c.s.id, k: g.k, sp: g.sp })
      }
    }
    eerste = false
    // speciale stenen die geraakt zijn, gaan af (en kunnen weer andere laten afgaan)
    // vleermuizen kiezen hun doel pas als al het andere geweest is, dan vliegen ze niet naar iets wat al weg is
    const nog = ronde.afgaan
    ronde.afgaan = []
    while (nog.length) {
      const i = Math.max(0, nog.findIndex(f => f.sp !== 'vleermuis'))
      const [f] = nog.splice(i, 1)
      const k = f.sp === 'nuke' ? meesteKleur(spel) : f.k
      ronde.golf = f.golf
      if (f.sp !== 'vleermuis') ronde.effecten.push({ soort: f.sp, x: f.x, y: f.y, k, golf: f.golf })
      for (const p of bereik(spel, f.sp, f.x, f.y, k)) raak(spel, ronde, p.x, p.y, 'klap', gehad)
      if (f.sp === 'vleermuis') vlieg(spel, ronde, f.x, f.y, f.k, null, gehad, rng)
      nog.push(...ronde.afgaan.splice(0))
    }
    ronde.golf = 0
    // vallen, karretjes binnen, nog eens vallen
    val(spel, ronde, rng)
    while (karrenBinnen(spel, ronde)) val(spel, ronde, rng)
    ronde.bord = momentopname(spel)
    // wat deze ronde opleverde (in de goudkoorts dubbel)
    spel.punten += (spel.punten - vorige) * (keerPunten - 1)
    ronde.punten = spel.punten - vorige; vorige = spel.punten
    rondes.push(ronde)
    if (!door && gewonnen(spel)) break
    if (!heeftMatch(spel)) break
    keer++
    ronde = nieuweRonde(keer)
    gehad.blok.clear(); gehad.korst.clear(); gehad.stut.clear(); gehad.weg.clear()
  }
  return rondes
}

export function momentopname(spel) {
  return spel.cellen.map(c => ({ gat: c.gat, s: c.s ? { ...c.s } : null, blok: c.blok ? { ...c.blok } : null, korst: c.korst, stut: c.stut, aarde: c.aarde }))
}

// ---- doelen ----
export function doelenStand(spel) {
  return spel.doelen.map(d => {
    const tot = d.soort === 'blok' ? spel.begin.blok : d.soort === 'korst' ? spel.begin.korst : d.soort === 'aarde' ? spel.begin.aarde : d.n
    const gedaan = Math.min(tot, spel.stand[sleutel(d)] || 0)
    return { ...d, tot, gedaan, over: Math.max(0, tot - gedaan) }
  })
}
export const gewonnen = (spel) => doelenStand(spel).every(d => d.over === 0)
export const verloren = (spel) => !gewonnen(spel) && spel.zetten <= 0

// ---- zijn er nog zetten (hasValidMoves) en schudden ----
export function kanZetten(spel) { return !!eenZet(spel) }
export function eenZet(spel) {
  for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const a = { x, y }, b = { x: x + dx, y: y + dy }
    const ca = cel(spel, a.x, a.y), cb = cel(spel, b.x, b.y)
    if (!ca || !cb || isVast(ca) || isVast(cb) || !ca.s || !cb.s) continue
    const sa = ca.s, sb = cb.s
    if (!sa.kar && !sb.kar && ((sa.sp && sb.sp) || sa.sp === 'nuke' || sb.sp === 'nuke')) return [a, b]
    ca.s = sb; cb.s = sa
    const ja = heeftMatch(spel)
    ca.s = sa; cb.s = sb
    if (ja) return [a, b]
  }
  return null
}
export function schud(spel, rng = Math.random) {
  const los = spel.cellen.filter(c => !isVast(c) && c.s && !c.s.kar)
  for (let poging = 0; poging < 200; poging++) {
    const stenen = los.map(c => c.s)
    for (let i = stenen.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)) % (i + 1); [stenen[i], stenen[j]] = [stenen[j], stenen[i]] }
    los.forEach((c, i) => { c.s = stenen[i] })
    if (!heeftMatch(spel) && kanZetten(spel)) return true
  }
  // lukt het niet: nieuwe kleuren
  for (let poging = 0; poging < 200; poging++) {
    for (const c of los) c.s = nieuweSteen(spel, willekeurigeKleur(spel, rng))
    if (!heeftMatch(spel) && kanZetten(spel)) return true
  }
  return false
}

// ---- sterren: naar de punten (de drempels staan bij het level, anders een schatting) ----
export function drempels(spel) {
  if (spel.drempels) return spel.drempels
  const basis = 1000 + spel.doelen.length * 600
  return [basis, Math.round(basis * 1.8), Math.round(basis * 2.6)]
}
export function sterren(spel) {
  if (!gewonnen(spel)) return 0
  const [een, twee, drie] = drempels(spel)
  return spel.punten >= drie ? 3 : spel.punten >= twee ? 2 : 1
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
