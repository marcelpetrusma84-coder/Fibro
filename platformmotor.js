// platformmotor.js (v1, 15 dec 2026) - de platformmotor van Stekky: lopen, springen, botsen, stekels, munten, vijanden,
// een deur naar het volgende level en een camera. Gebruikt door Sprongbot (sprongbot.js); bruikbaar voor elk volgend
// platformspel (BOUWSTENEN.md, "Wat nog ontbreekt": de platformmotor).
//
// In gewone woorden:
//   - Een level is gewoon tekst: elke regel is een rij tegels. Zo maak je een nieuw level in een teksteditor:
//       #  muur of vloer            -  plank (je springt er van onderen doorheen en kunt erop staan)
//       ^  stekels (de punt wijst vanzelf van de muur af)
//       o  munt                     x  vijand (loopt heen en weer, draait om bij een muur of een rand; valt als er niets
//                                      onder hem is, staat stil op één losse tegel, stapt op bewegende platforms: 22 dec 2026)
//       D  de deur (het einde)      S  waar je begint          .  (of spatie) niks
//       B  een blok dat de speler zelf neerzette (vast, zoals een muur; zetBlok / haalBlok)
//     Nieuw (18 dec 2026, Marcel; voor het kale platformspel uit Studio; Sprongbot gebruikt ze niet):
//       m  bewegend platform heen en weer (een rij m's = één platform; keert om bij een muur)
//       M  bewegend platform op en neer (keert om bij een muur of plafond)   (je staat erop zoals op een plank en gaat mee)
//       w  wegvallend platform (sta je er een halve seconde op, dan valt het weg; na 3 seconden is het terug)
//       H  ladder (omhoog/omlaag = klimmen, springen = eraf; je kunt bovenop staan)
//       T  trampoline (erop vallen = heel hoog opveren)
//       p  superster (8 seconden sneller lopen en hoger springen)   h  extra leven (het spel telt het: gebeurt 'hart')
//       C  checkpoint (aanraken = hier begin je opnieuw na een val: maakWereld(lv, { start: w.checkpoint }))
//     Gebeurtenissen erbij: ster, hart, veer, checkpoint, valt (een platform valt weg), klim.
//     Wie onder uit het level valt, is af.
//   - 22 dec 2026 (Marcel, de knoppen uit platformknoppen.js): meer acties, alleen als het spel ze in de invoer geeft:
//       ren (vasthouden = sneller), dash (één druk = een korte stoot vooruit, ook in de lucht), slaan (vijanden vlak voor
//       je), schiet (kogels: w.kogels), zak (door een plank omlaag), glij (een sliding: vijanden omver), pak (een vijand oppakken, nog een keer =
//       gooien: raakt andere vijanden). Gebeurtenissen: dash, slag, schot, raak, zak, glij, pak, gooi, open.
//   - Soorten spellen (22 dec 2026, platformsoorten.js): maakWereld(lv, { snel, hoog, doel, auto }): harder lopen, hoger
//     springen, de deur pas open als alle munten of vijanden weg zijn (w.open), of vanzelf lopen (omkeren bij een muur).
//   - Alles is rekenen, zonder scherm, zodat het in een Node-test na te lopen is. De eenheid is één tegel.
//   - Fijn springen op een telefoon: je mag nog net springen als je al van een rand af bent (COYOTE), een sprong die je
//     iets te vroeg indrukt telt nog als je landt (BUFFER), en loslaten = minder hoog (KORT).
//   - Dubbel springen (Marcel, 15 dec 2026): in de lucht mag je één keer opnieuw springen (DUBBEL, iets minder hoog);
//     weer op de grond mag het weer. maakWereld(lv, { dubbel: false }) zet het uit.
//   - Het spel leest na elke stap `w.gebeurt` (munt, spring, land, stomp, dood, deur) voor geluid en trillen.
//
//   leesLevel(tekst | regels)              -> level { b, h, rijen, start, munten, vijanden, deur, stekels }
//   maakWereld(level, { tempo })           -> een nieuwe wereld (tempo 1 = gewoon, hoger = alles sneller)
//   stap(w, dt, { links, rechts, spring, omhoog, omlaag }) -> dezelfde wereld, dt seconden verder (dt hoogstens 0,05 s)
//                                            (omhoog/omlaag: alleen voor ladders)
//   camera(w, breed, hoog)                 -> { x, y } linksboven van wat je ziet (in tegels), binnen het level
//   isVast(level, tx, ty), tegel(level, tx, ty)
//   uitTeSpelen(level, { max })           -> true als je met de echte natuurkunde bij de deur kunt komen (zonder vijanden;
//                                            zoekt met korte stukjes lopen en springen). Voor de test van elk level.
//   magBlok(w, tx, ty) / zetBlok(w, tx, ty) / haalBlok(w, tx, ty) / wisselBlok(w, tx, ty)
//                                          -> zelf een blok neerzetten op een leeg vakje (niet op jezelf, een vijand,
//                                             een munt of de deur) en je eigen blok weer weghalen. Elke wereld heeft
//                                             zijn eigen kopie van de kaart: opnieuw beginnen = de blokken zijn weg.
//
// Het idee (een tegelkaart, stekels als smalle strook, de camera die meeloopt) komt uit phaser-platformer van
// remarkablegames (MIT, Menglin "Mark" Xu); de code hier is nieuw en gebruikt geen Phaser.

export const NATUUR = {
  zwaarte: 38,        // tegels per seconde² naar beneden
  maxVal: 18,         // hoogstens zo snel vallen
  sprong: 14.5,       // beginsnelheid van een sprong (bijna 3 tegels hoog)
  stompSprong: 11,    // opveren na een vijand
  loop: 6.5,          // hoogstens zo snel lopen
  versnel: 60,        // op de grond
  versnelLucht: 34,   // in de lucht
  rem: 55,            // stoppen als je loslaat
  COYOTE: 0.1, BUFFER: 0.13, KORT: 0.5, DUBBEL: 0.85,
  vijandLoop: 2,
}
// de acties van de knoppen (22 dec 2026)
export const ACTIE = { ren: 1.45, dashTijd: 0.16, dashSnel: 2.7, dashWacht: 0.7, slagTijd: 0.18, slagWacht: 0.35, slagVer: 1.3, kogel: 14, kogelTijd: 1.1, kogelWacht: 0.3, zakTijd: 0.18,
  glijTijd: 0.45, glijSnel: 1.6, glijWacht: 0.75, pakVer: 0.75, gooiX: 14, gooiY: 3.5 }
export const SPELER = { b: 0.68, h: 0.86 }
export const VIJAND = { b: 0.84, h: 0.66 }
const STEKEL = 0.42   // zo dik is de strook van een stekel die je raakt (van de 1 tegel)
// de nieuwe stenen (18 dec 2026)
export const EXTRA = { platformLoop: 2, platformDik: 0.35, wankelTijd: 0.5, wankelTerug: 3, klim: 3.8, veer: 1.55, ster: 8, sterLoop: 1.3, sterSprong: 1.18 }
const MAX_DT = 0.05, SUB = 1 / 120

export function leesLevel(bron) {
  const regels = (Array.isArray(bron) ? bron : String(bron || '').split('\n')).map(r => r.replace(/\s+$/, ''))
  while (regels.length && !regels[0]) regels.shift()
  while (regels.length && !regels[regels.length - 1]) regels.pop()
  const b = Math.max(1, ...regels.map(r => r.length)), h = Math.max(1, regels.length)
  const rijen = regels.map(r => r.padEnd(b, '.').replace(/ /g, '.').split(''))
  const lv = { b, h, rijen, start: { x: 1.5, y: h - 2 }, munten: [], vijanden: [], deur: null, stekels: [], platforms: [], items: [], checkpoints: [] }
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const c = rijen[y][x]
    if (c === 'm' || c === 'M') {   // een rij dezelfde letters = één bewegend platform
      let n = 0; while (x + n < b && rijen[y][x + n] === c) { rijen[y][x + n] = '.'; n++ }
      lv.platforms.push({ x, y, b: n, as: c === 'm' ? 'x' : 'y' })
    }
    else if (c === 'p' || c === 'h') { lv.items.push({ x: x + 0.5, y: y + 0.5, soort: c === 'p' ? 'ster' : 'hart' }); rijen[y][x] = '.' }
    else if (c === 'C') { lv.checkpoints.push({ x: x + 0.5, y: y + 1 }); rijen[y][x] = '.' }
    else if (c === 'S') { lv.start = { x: x + 0.5, y: y + 1 }; rijen[y][x] = '.' }
    else if (c === 'o') { lv.munten.push({ x: x + 0.5, y: y + 0.5 }); rijen[y][x] = '.' }
    else if (c === 'x') { lv.vijanden.push({ x: x + 0.5, y: y + 1 }); rijen[y][x] = '.' }
    else if (c === 'D') { lv.deur = { x: x + 0.5, y: y + 1 }; rijen[y][x] = '.' }
  }
  // stekels: de punt wijst van de muur af (muur onder = omhoog, links = naar rechts, ...)
  const vast = (x, y) => y >= 0 && y < h && x >= 0 && x < b && rijen[y][x] === '#'
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    if (rijen[y][x] !== '^') continue
    let r = 'op'
    if (vast(x, y + 1)) r = 'op'; else if (vast(x - 1, y)) r = 'rechts'; else if (vast(x + 1, y)) r = 'links'; else if (vast(x, y - 1)) r = 'neer'
    const vak = r === 'op' ? [x, y + 1 - STEKEL, 1, STEKEL] : r === 'neer' ? [x, y, 1, STEKEL]
      : r === 'rechts' ? [x, y, STEKEL, 1] : [x + 1 - STEKEL, y, STEKEL, 1]
    lv.stekels.push({ tx: x, ty: y, richting: r, vak: { x: vak[0] + 0.06, y: vak[1] + 0.04, b: vak[2] - 0.12, h: vak[3] - 0.08 } })
  }
  return lv
}

export const tegel = (lv, tx, ty) => (ty < 0 || ty >= lv.h || tx < 0 || tx >= lv.b) ? (ty >= lv.h ? '.' : '#') : lv.rijen[ty][tx]
export const isVast = (lv, tx, ty) => { const c = tegel(lv, tx, ty); return c === '#' || c === 'B' }   // links, rechts en boven = muur; onder = niks

// start (18 dec 2026): een checkpoint ({ x, y }) om na een val daar te beginnen
export function maakWereld(lv0, { tempo = 1, dubbel = true, start = null, snel = 1, hoog = 1, doel = 'deur', auto = false } = {}) {
  const lv = { ...lv0, rijen: lv0.rijen.map(r => r.slice()) }   // eigen kopie: blokken neerzetten raakt het level zelf niet
  const cp = start ? (lv.checkpoints || []).find(c => c.x === start.x && c.y === start.y) || null : null
  return {
    lv, tempo, dubbel, blokken: 0, tijd: 0, klaar: false, dood: false, gebeurt: [], munten: lv.munten.map(m => ({ ...m, weg: false })),
    vijanden: lv.vijanden.map(v => ({ x: v.x, y: v.y, vx: -1, vy: 0, dood: false, t: 0, grond: false, stil: false, plat: null, over: null, kijkT: 0, kijkNr: 0 })),
    speler: nieuweSpeler(cp ? { start: cp } : lv),
    platforms: (lv.platforms || []).map(p => ({ ...p, v: p.as === 'x' ? 1 : -1, dx: 0, dy: 0 })),
    items: (lv.items || []).map(i => ({ ...i, weg: false })),
    wankel: new Map(), weg: new Set(), checkpoint: cp, kogels: [], snel, hoog, doel, auto, open: doel === 'deur',
  }
}

export const MAX_BLOKKEN = 20
const binnen = (lv, tx, ty) => tx >= 0 && ty >= 0 && tx < lv.b && ty < lv.h
export function magBlok(w, tx, ty) {
  const lv = w.lv
  if (!binnen(lv, tx, ty) || lv.rijen[ty][tx] !== '.' || w.blokken >= MAX_BLOKKEN) return false
  const vak = { x: tx, y: ty, b: 1, h: 1 }
  if (raakt(vak, vakSpeler(w.speler))) return false
  if (w.vijanden.some(v => !v.dood && raakt(vak, vakVijand(v)))) return false
  if (w.munten.some(m => !m.weg && Math.floor(m.x) === tx && Math.floor(m.y) === ty)) return false
  const d = lv.deur
  if (d && Math.floor(d.x) === tx && (ty === Math.floor(d.y) - 1 || ty === Math.floor(d.y) - 2)) return false
  return true
}
export function zetBlok(w, tx, ty) {
  if (!magBlok(w, tx, ty)) return false
  w.lv.rijen[ty][tx] = 'B'; w.blokken++; return true
}
export function haalBlok(w, tx, ty) {
  if (!binnen(w.lv, tx, ty) || w.lv.rijen[ty][tx] !== 'B') return false
  w.lv.rijen[ty][tx] = '.'; w.blokken--; return true
}
// tik op een vakje: is het jouw blok, dan gaat het weg; is het leeg, dan komt er een blok. Geeft 'weg', 'neer' of ''.
export function wisselBlok(w, tx, ty) {
  if (haalBlok(w, tx, ty)) return 'weg'
  return zetBlok(w, tx, ty) ? 'neer' : ''
}

// een speler op de beginplek (ook om opnieuw te beginnen na een val, bij samen spelen)
export const nieuweSpeler = lv => ({ x: lv.start.x, y: lv.start.y, vx: 0, vy: 0, opGrond: true, kijk: 1, coyote: 0, buffer: 0,
  wasSpring: false, kort: false, dubbel: 1, t: 0, klimt: false, ster: 0, plat: null,
  dash: 0, dashWacht: 0, slag: 0, slagWacht: 0, schietWacht: 0, zak: 0, glij: 0, glijWacht: 0, draagt: null, blok: false, richt: 1, was: {} })
// een tegel zoals hij nu is: een weggevallen platform is even leeg
const tegelW = (w, tx, ty) => (w.weg.size && w.weg.has(tx + ',' + ty)) ? '.' : tegel(w.lv, tx, ty)

const raakt = (a, b) => a.x < b.x + b.b && a.x + a.b > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const vakSpeler = s => ({ x: s.x - SPELER.b / 2, y: s.y - SPELER.h, b: SPELER.b, h: SPELER.h })
const vakVijand = v => ({ x: v.x - VIJAND.b / 2, y: v.y - VIJAND.h, b: VIJAND.b, h: VIJAND.h })

// Een vak (x = midden, y = onderkant) door de tegels schuiven, eerst opzij en dan omhoog/omlaag.
function schuif(w, d, maat, dx, dy, { klimt = false, omlaag = false, zak = false } = {}) {
  const lv = w.lv, half = maat.b / 2, eps = 1e-6
  let blokX = false, grond = false, plafond = false, veer = false, plat = null
  d.x += dx
  const boven = Math.floor(d.y - maat.h + eps), onder = Math.floor(d.y - eps)
  if (dx > 0) {
    const tx = Math.floor(d.x + half - eps)
    for (let ty = boven; ty <= onder; ty++) if (isVast(lv, tx, ty)) { d.x = tx - half; blokX = true; break }
  } else if (dx < 0) {
    const tx = Math.floor(d.x - half + eps)
    for (let ty = boven; ty <= onder; ty++) if (isVast(lv, tx, ty)) { d.x = tx + 1 + half; blokX = true; break }
  }
  const oudY = d.y
  d.y += dy
  const links = Math.floor(d.x - half + eps), rechts = Math.floor(d.x + half - eps)
  if (dy > 0) {
    // de rij waar je voeten nu in zitten. Niet met eps: bij een heel klein stapje omlaag (een snelle pc, of het restje
    // van een frame) viel de vloer anders weg en ging 'op de grond' steeds aan en uit (15 dec 2026, Marcel: "gek")
    // eerst de bewegende platforms (18 dec 2026): alleen van boven, zoals een plank
    if (!zak) for (const p of w.platforms) {
      if (d.x + half > p.x && d.x - half < p.x + p.b && oudY <= p.y + 0.02 && d.y >= p.y) { d.y = p.y; grond = true; plat = p; break }
    }
    const ty = Math.floor(d.y - 1e-9)
    for (let tx = links; tx <= rechts && !grond; tx++) {
      const c = tegelW(w, tx, ty), vanBoven = oudY <= ty + eps
      // een plank houdt je alleen tegen als je er van boven op valt (ook: wegvallend platform, trampoline, bovenkant ladder)
      if (c === '#' || c === 'B' || (vanBoven && !(zak && c !== 'T') && (c === '-' || c === 'w' || c === 'T'
        || (c === 'H' && !klimt && !omlaag && tegel(lv, tx, ty - 1) !== 'H')))) { d.y = ty; grond = true; veer = c === 'T'; break }   // B: je eigen blokken (15 dec 2026)
    }
  } else if (dy < 0) {
    const ty = Math.floor(d.y - maat.h + eps)
    for (let tx = links; tx <= rechts; tx++) if (isVast(lv, tx, ty)) { d.y = ty + 1 + maat.h; plafond = true; break }
  }
  return { blokX, grond, plafond, veer, plat }
}
// een ladder waar je lijf (een stukje van) in zit, of waar je bovenop staat
const ladderBij = (w, s) => { const tx = Math.floor(s.x); for (let ty = Math.floor(s.y - SPELER.h + 1e-6); ty <= Math.floor(s.y - 1e-6); ty++) if (tegel(w.lv, tx, ty) === 'H') return true; return false }
const ladderOnder = (w, s) => tegel(w.lv, Math.floor(s.x), Math.floor(s.y + 1e-6)) === 'H'

// de bewegende platforms een stukje verder; wie erop staat gaat mee
function stapPlatforms(w, dt) {
  const s = w.speler, lv = w.lv
  for (const p of w.platforms) {
    const v = EXTRA.platformLoop * w.tempo * dt * p.v
    const vast = (tx, ty) => tx < 0 || tx >= lv.b || ty < 0 || ty >= lv.h || isVast(lv, tx, ty)
    if (p.as === 'x') {
      const nx = p.x + v, rand = v > 0 ? Math.floor(nx + p.b - 1e-6) : Math.floor(nx)
      if (vast(rand, Math.floor(p.y))) { p.v = -p.v; p.dx = 0 } else { p.x = nx; p.dx = v }
      p.dy = 0
    } else {
      const ny = p.y + v, rij = v < 0 ? Math.floor(ny) : Math.floor(ny + EXTRA.platformDik)
      let raak = ny < 0.5 || ny > lv.h - 0.5
      for (let tx = Math.floor(p.x); tx < Math.ceil(p.x + p.b) && !raak; tx++) if (vast(tx, rij)) raak = true
      if (raak) { p.v = -p.v; p.dy = 0 } else { p.y = ny; p.dy = v }
      p.dx = 0
    }
    if (s.plat === p && s.opGrond) {
      if (p.dx) schuif(w, s, SPELER, p.dx, 0)
      s.y += p.dy
    }
    for (const v of w.vijanden) if (v.plat === p && !v.dood && !v.over) {   // vijanden rijden ook mee (22 dec 2026)
      if (p.dx) schuif(w, v, VIJAND, p.dx, 0)
      const top = Math.floor(v.y + p.dy - VIJAND.h)   // tegen het plafond gedrukt: hij valt van het platform af
      if (p.dy < 0 && (isVast(lv, Math.floor(v.x - VIJAND.b / 2 + 0.01), top) || isVast(lv, Math.floor(v.x + VIJAND.b / 2 - 0.01), top))) { v.plat = null; v.y += 0.05 }
      else v.y += p.dy
    }
  }
}
// wegvallende platforms: een halve seconde erop = weg, 3 seconden later weer terug (als je er niet in staat)
function stapWankel(w, dt) {
  const s = w.speler
  if (s.opGrond && !s.plat) {
    const half = SPELER.b / 2, rij = Math.round(s.y)   // je voeten staan op de bovenkant van deze rij
    for (let tx = Math.floor(s.x - half + 1e-6); tx <= Math.floor(s.x + half - 1e-6); tx++) {
      const k = tx + ',' + rij
      if (tegel(w.lv, tx, rij) === 'w' && !w.weg.has(k) && !w.wankel.has(k)) w.wankel.set(k, { tx, ty: rij, t: 0, weg: false })
    }
  }
  for (const [k, e] of w.wankel) {
    e.t += dt
    if (!e.weg && e.t >= EXTRA.wankelTijd) { e.weg = true; e.t = 0; w.weg.add(k); w.gebeurt.push('valt') }
    else if (e.weg && e.t >= EXTRA.wankelTerug && !raakt({ x: e.tx, y: e.ty, b: 1, h: 1 }, vakSpeler(s))) { w.weg.delete(k); w.wankel.delete(k) }
  }
}

// een nieuwe druk op een actieknop (vasthouden telt één keer)
const druk = (s, inv, naam) => { const nu = !!inv[naam], nieuw = nu && !s.was[naam]; s.was[naam] = nu; return nieuw }

// slaan en schieten (22 dec 2026)
function stapActies(w, dt, inv) {
  const s = w.speler, half = SPELER.b / 2
  s.slag = Math.max(0, s.slag - dt); s.slagWacht = Math.max(0, s.slagWacht - dt); s.schietWacht = Math.max(0, s.schietWacht - dt)
  if (druk(s, inv, 'slaan') && !s.slagWacht) { s.slag = ACTIE.slagTijd; s.slagWacht = ACTIE.slagWacht; w.gebeurt.push('slag') }
  if (druk(s, inv, 'schiet') && !s.schietWacht) {
    s.schietWacht = ACTIE.kogelWacht
    w.kogels.push({ x: s.x + s.kijk * half, y: s.y - SPELER.h * 0.5, vx: s.kijk, t: 0 }); w.gebeurt.push('schot')
  }
  const raak = vak => { for (const v of w.vijanden) if (!v.dood && !v.vast && !v.gooi && raakt(vak, vakVijand(v))) { v.dood = true; v.t = 0; w.gebeurt.push('raak'); return true } return false }
  if (s.glij > 0) raak({ x: s.kijk > 0 ? s.x : s.x - half - 0.35, y: s.y - SPELER.h * 0.6, b: half + 0.35, h: SPELER.h * 0.6 })
  // pakken en gooien
  if (druk(s, inv, 'pak')) {
    if (s.draagt) { const v = s.draagt; s.draagt = null; v.vast = false; v.gooi = { vx: s.kijk * ACTIE.gooiX, vy: -ACTIE.gooiY, t: 0 }; v.x = s.x + s.kijk * 0.3; v.y = s.y - 0.2; w.gebeurt.push('gooi') }
    else {
      const vak = { x: s.kijk > 0 ? s.x : s.x - half - ACTIE.pakVer, y: s.y - SPELER.h, b: half + ACTIE.pakVer, h: SPELER.h + 0.1 }
      const v = w.vijanden.find(q => !q.dood && !q.vast && !q.gooi && raakt(vak, vakVijand(q)))
      if (v) { v.vast = true; s.draagt = v; w.gebeurt.push('pak') }
    }
  }
  if (s.draagt) { s.draagt.x = s.x; s.draagt.y = s.y - SPELER.h + 0.02 }
  for (const v of w.vijanden) if (v.gooi && !v.dood) {
    const g = v.gooi; g.t += dt; g.vy += NATUUR.zwaarte * 0.6 * dt; v.x += g.vx * dt; v.y += g.vy * dt
    if (raak(vakVijand(v)) || g.t > 2 || isVast(w.lv, Math.floor(v.x + Math.sign(g.vx) * 0.4), Math.floor(v.y - 0.3)) || (g.vy > 0 && isVast(w.lv, Math.floor(v.x), Math.floor(v.y)))) { v.dood = true; v.t = 0; w.gebeurt.push('raak') }
  }
  if (s.slag > 0) raak({ x: s.kijk > 0 ? s.x : s.x - half - ACTIE.slagVer, y: s.y - SPELER.h, b: half + ACTIE.slagVer, h: SPELER.h })
  if (w.kogels.length) w.kogels = w.kogels.filter(k => {
    k.t += dt; k.x += k.vx * ACTIE.kogel * dt
    return k.t < ACTIE.kogelTijd && !isVast(w.lv, Math.floor(k.x), Math.floor(k.y)) && !raak({ x: k.x - 0.15, y: k.y - 0.12, b: 0.3, h: 0.24 })
  })
}

function stapSpeler(w, dt, inv) {
  const s = w.speler, N = NATUUR, t = w.tempo
  const richting = (inv.rechts ? 1 : 0) - (inv.links ? 1 : 0)
  const ster = s.ster > 0 ? 1 : 0
  if (ster) s.ster = Math.max(0, s.ster - dt)
  // ladders (18 dec 2026): omhoog of omlaag bij een ladder = klimmen; springen = eraf
  const bij = ladderBij(w, s), onder = ladderOnder(w, s)
  if (!s.klimt && ((inv.omhoog && bij) || (inv.omlaag && (bij || (s.opGrond && onder))))) { s.klimt = true; s.vx = 0; s.vy = 0; s.dubbel = 1; s.plat = null; w.gebeurt.push('klim') }
  if (s.klimt && !bij && !(inv.omlaag && onder)) s.klimt = false
  if (s.klimt) {
    const nieuwK = inv.spring && !s.wasSpring && !inv.omhoog
    s.wasSpring = !!inv.spring
    if (nieuwK) { s.klimt = false; s.vy = -N.sprong * w.hoog * 0.75 * Math.sqrt(t); s.kort = true; w.gebeurt.push('spring') }
    else {
      if (richting) s.kijk = richting
      s.vx = richting * N.loop * 0.45 * t
      s.vy = ((inv.omlaag ? 1 : 0) - (inv.omhoog ? 1 : 0)) * EXTRA.klim * t
      const r = schuif(w, s, SPELER, s.vx * dt, s.vy * dt, { klimt: true })
      if (r.grond && s.vy > 0) { s.klimt = false; s.opGrond = true; s.vy = 0 } else s.opGrond = false
      return
    }
  }
  // dash: een korte stoot vooruit, recht (geen zwaarte); daarna even wachten
  s.dashWacht = Math.max(0, s.dashWacht - dt)
  if (druk(s, inv, 'dash') && !s.dashWacht) { s.dash = ACTIE.dashTijd; s.dashWacht = ACTIE.dashWacht; s.kort = true; w.gebeurt.push('dash') }
  if (s.dash > 0) {
    s.dash = Math.max(0, s.dash - dt)
    s.vx = s.kijk * N.loop * w.snel * ACTIE.dashSnel * t; s.vy = 0; s.wasSpring = !!inv.spring
    const r = schuif(w, s, SPELER, s.vx * dt, 0.001)
    s.opGrond = r.grond; s.plat = r.plat; s.coyote = 0
    if (r.blokX) s.dash = 0
    s.blok = r.blokX
    if (!s.dash) s.vx = s.kijk * N.loop * w.snel * t
    return
  }
  // zak: door een plank (of platform) heen omlaag
  s.zak = Math.max(0, s.zak - dt)
  if (druk(s, inv, 'zak') && s.opGrond && !isVast(w.lv, Math.floor(s.x), Math.floor(s.y + 1e-6))) { s.zak = ACTIE.zakTijd; s.opGrond = false; s.coyote = 0; s.plat = null; w.gebeurt.push('zak') }
  // glijden: op de grond een stukje hard vooruit
  s.glijWacht = Math.max(0, s.glijWacht - dt); s.glij = Math.max(0, s.glij - dt)
  if (druk(s, inv, 'glij') && s.opGrond && !s.glijWacht) { s.glij = ACTIE.glijTijd; s.glijWacht = ACTIE.glijWacht; w.gebeurt.push('glij') }
  const max = N.loop * w.snel * t * (s.glij > 0 ? ACTIE.glijSnel : 1) * (ster ? EXTRA.sterLoop : 1) * (inv.ren ? ACTIE.ren : 1)
  if (s.glij > 0) s.vx = s.kijk * max
  else if (richting) {
    s.kijk = richting
    s.vx += richting * (s.opGrond ? N.versnel : N.versnelLucht) * t * dt
    s.vx = Math.max(-max, Math.min(max, s.vx))
  } else {
    const rem = (s.opGrond ? N.rem : N.rem * 0.4) * t * dt
    s.vx = Math.abs(s.vx) <= rem ? 0 : s.vx - Math.sign(s.vx) * rem
  }
  // springen: indrukken telt even na (buffer), en net van een rand af mag nog (coyote)
  const nieuw = inv.spring && !s.wasSpring && !(inv.omhoog && bij)   // omhoog bij een ladder is klimmen, geen sprong
  s.wasSpring = !!inv.spring
  if (nieuw) s.buffer = N.BUFFER
  else s.buffer = Math.max(0, s.buffer - dt)
  s.coyote = s.opGrond ? N.COYOTE : Math.max(0, s.coyote - dt)
  if (s.buffer > 0 && s.coyote > 0) {
    s.vy = -N.sprong * w.hoog * Math.sqrt(t) * (ster ? EXTRA.sterSprong : 1); s.buffer = 0; s.coyote = 0; s.opGrond = false; s.kort = false; s.plat = null
    w.gebeurt.push('spring')
  } else if (s.buffer > 0 && nieuw && !s.opGrond && w.dubbel && s.dubbel > 0) {
    // dubbel springen: in de lucht nog één keer
    s.vy = -N.sprong * w.hoog * N.DUBBEL * Math.sqrt(t); s.buffer = 0; s.dubbel = 0; s.kort = false
    w.gebeurt.push('dubbel')
  }
  if (!inv.spring && s.vy < 0 && !s.kort) { s.vy *= N.KORT; s.kort = true }   // loslaten = minder hoog
  s.vy = Math.min(N.maxVal * Math.sqrt(t), s.vy + N.zwaarte * t * dt)
  const wasGrond = s.opGrond
  const r = schuif(w, s, SPELER, s.vx * dt, s.vy * dt, { omlaag: !!inv.omlaag, zak: s.zak > 0 })
  s.blok = r.blokX
  if (r.blokX) s.vx = 0
  if (r.plafond) s.vy = 0
  if (r.grond && r.veer) {   // trampoline: heel hoog opveren
    s.vy = -N.sprong * EXTRA.veer * Math.sqrt(t); s.opGrond = false; s.dubbel = 1; s.kort = true; s.plat = null; w.gebeurt.push('veer')
  }
  else if (r.grond) { s.vy = 0; s.opGrond = true; s.dubbel = 1; s.plat = r.plat; if (!wasGrond) w.gebeurt.push('land') }
  else { s.opGrond = false; s.plat = null }
  // nog steeds op de grond als we stilstaan? (schuif ziet dat alleen bij een beetje vallen; dat doet de zwaarte al)
}

// ---- vijanden (22 dec 2026, Marcel) ----
// Ze lopen heen en weer en draaien om bij een muur of een rand. Staat er niets onder, dan vallen ze (uit het level = weg).
// Kunnen ze geen kant op (één losse tegel), dan staan ze stil en kijken af en toe de andere kant op. Komt er een bewegend
// platform tegen de rand waar ze staan, dan stappen ze erop, rijden mee, en stappen er bij een andere rand weer af.
const VH = VIJAND.b / 2
const vlak = (a, b) => Math.abs(a - b) < 0.09   // even hoog genoeg om over te stappen
// is er een muur op x, op de hoogte van deze vijand? (gemeten vanaf de tegel waar hij op staat, ook als een platform nét verschilt)
const muurBij = (w, v, x) => { const y = Math.abs(v.y - Math.round(v.y)) < 0.09 ? Math.round(v.y) : v.y; return isVast(w.lv, Math.floor(x), Math.floor(y - 0.01)) }
// kan een vijand op deze tegel staan?
function draagt(w, tx, ty) {
  const c = tegelW(w, tx, ty)
  return c === '#' || c === 'B' || c === '-' || c === 'w' || c === 'T' || (c === 'H' && tegel(w.lv, tx, ty - 1) !== 'H')
}
const tegelBij = (w, v, x) => vlak(v.y, Math.round(v.y)) && draagt(w, Math.floor(x), Math.round(v.y))
const platformBij = (w, v, x) => w.platforms.find(p => x >= p.x && x <= p.x + p.b && vlak(p.y, v.y)) || null
const WACHTVER = 5   // zoveel tegels ver kijkt hij uit naar een platform (of naar de grond, als hij erop staat)
// komt er een platform naar deze rand toe? Dan wacht hij even
const platformKomt = (w, x, y, r) => w.platforms.some(p => p.as === 'x'
  ? vlak(p.y, y) && p.v === -r && (r > 0 ? p.x > x && p.x - x < WACHTVER : p.x + p.b < x && x - p.x - p.b < WACHTVER)
  : x + r * 0.2 >= p.x && x + r * 0.2 <= p.x + p.b && Math.abs(p.y - y) < WACHTVER && Math.sign(y - p.y) === p.v)
// en op een platform: brengt het hem zo naar vaste grond aan deze kant?
function grondKomt(w, v, r) {
  const p = v.plat, rand = r > 0 ? p.x + p.b : p.x
  if (p.as === 'x') {
    if (p.v !== r) return false
    for (let n = 0; n <= WACHTVER; n++) { const tx = Math.floor(rand + r * (n + 0.1)); if (isVast(w.lv, tx, Math.round(p.y) - 1)) return false; if (draagt(w, tx, Math.round(p.y))) return true }
    return false
  }
  const tx = Math.floor(rand + r * 0.2)
  for (let n = 0; n <= WACHTVER; n++) { const ty = p.v > 0 ? Math.ceil(p.y - 0.05) + n : Math.floor(p.y + 0.05) - n; if (draagt(w, tx, ty) && !isVast(w.lv, tx, ty - 1)) return true }
  return false
}
// steeds hetzelfde "toeval" (voor elke vijand anders), zodat samen spelen en testen kloppen
const toeval = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + 7) * 43758.5453; return n - Math.floor(n) }

function stapVijand(w, v, nr, dt) {
  v.t += dt
  // bezig met overstappen: vlot van de rand op het platform, of andersom
  if (v.over) {
    const o = v.over, y = o.p ? o.p.y : o.y
    o.t += dt
    if (o.t < 0.6 && Math.abs(y - v.y) < 0.6) {
      const doel = o.p ? (o.r > 0 ? o.p.x : o.p.x + o.p.b) + o.r * Math.min(VH + 0.06, o.p.b / 2) : o.x
      v.x += Math.sign(doel - v.x) * Math.min(Math.abs(doel - v.x), 5.5 * dt); v.y = y; v.vy = 0; v.grond = true; v.plat = o.p
      if (Math.abs(doel - v.x) < 0.01) v.over = null
      return
    }
    v.over = null
  }
  // vallen: staat er iets onder hem?
  v.vy = Math.min(NATUUR.maxVal, v.vy + NATUUR.zwaarte * dt)
  const val = schuif(w, v, VIJAND, 0, v.vy * dt)
  v.grond = val.grond
  if (!val.grond) {
    v.plat = null; v.stil = true
    if (v.y - VIJAND.h > w.lv.h + 0.5) { v.dood = true; v.gevallen = true; v.t = 0 }
    return
  }
  v.vy = 0
  // hij rijdt mee met een platform als zijn midden erop staat, of als er verder niets onder hem is
  v.plat = val.plat && (Math.abs(v.x - val.plat.x - val.plat.b / 2) <= val.plat.b / 2 || !(tegelBij(w, v, v.x - VH + 0.02) || tegelBij(w, v, v.x + VH - 0.02))) ? val.plat : null
  const r = Math.sign(v.vx); v.stil = !r
  if (!r) return
  const verder = (kant, extra) => { const x = v.x + kant * (VH + extra); return !muurBij(w, v, x) && !!(tegelBij(w, v, x) || platformBij(w, v, x)) }
  const klem = !verder(1, 0.3) && !verder(-1, 0.3)
  // overstappen kan alleen aan de rand van waar hij nu op staat
  for (const kant of klem ? [r, -r] : [r]) {
    const x = v.x + kant * (VH + 0.05), voet = klem ? (v.plat ? (kant > 0 ? v.plat.x + v.plat.b : v.plat.x) : (kant > 0 ? Math.floor(v.x) + 1 : Math.floor(v.x))) + kant * 0.08 : x + kant * 0.07   // wat speling: een platform draait soms een haartje vóór de rand om
    if (muurBij(w, v, voet)) continue
    const p = platformBij(w, v, voet)
    if (!v.plat && p && !tegelBij(w, v, voet)) { v.vx = kant; v.stil = true; v.over = { p, r: kant, t: 0 }; return }
    if (v.plat && tegelBij(w, v, voet)) { v.vx = kant; v.over = { p: null, r: kant, t: 0, y: Math.round(v.y), x: (kant > 0 ? v.plat.x + v.plat.b : v.plat.x) + kant * (VH + 0.1) }; return }
  }
  if (klem) {   // geen kant op: stil staan en af en toe omkijken
    v.stil = true; v.kijkT -= dt
    if (v.kijkT <= 0) { v.kijkNr++; v.kijkT = 0.8 + toeval(nr, v.kijkNr) * 2.4; if (v.kijkNr > 1) v.vx = -r }
    return
  }
  v.kijkT = 0; v.kijkNr = 0
  if (!verder(r, 0.05)) {
    const rand = v.x + r * (VH + 0.05)
    if (v.plat ? grondKomt(w, v, r) : !muurBij(w, v, rand) && platformKomt(w, rand, v.y, r)) { v.stil = true; return }
    v.vx = -r
    if (!verder(-r, 0.05)) return
  }
  schuif(w, v, VIJAND, Math.sign(v.vx) * NATUUR.vijandLoop * w.tempo * dt, 0)
}
function stapVijanden(w, dt) {
  w.vijanden.forEach((v, nr) => {
    if (v.dood) { v.t += dt; return }
    if (v.vast || v.gooi) { v.over = v.plat = null; v.vy = 0; return }
    stapVijand(w, v, nr, dt)
  })
}

function botsingen(w) {
  const s = w.speler, vs = vakSpeler(s)
  if (s.y - SPELER.h > w.lv.h + 0.5) { w.dood = 'val'; return }
  for (const k of w.lv.stekels) if (raakt(vs, k.vak)) { w.dood = 'stekel'; return }
  for (const m of w.munten) {
    if (m.weg) continue
    if (Math.abs(m.x - s.x) < 0.3 + SPELER.b / 2 && Math.abs(m.y - (s.y - SPELER.h / 2)) < 0.3 + SPELER.h / 2) { m.weg = true; w.gebeurt.push('munt') }
  }
  for (const i of w.items) {   // superster en extra leven (18 dec 2026)
    if (i.weg) continue
    if (Math.abs(i.x - s.x) < 0.3 + SPELER.b / 2 && Math.abs(i.y - (s.y - SPELER.h / 2)) < 0.3 + SPELER.h / 2) {
      i.weg = true
      if (i.soort === 'ster') s.ster = EXTRA.ster
      w.gebeurt.push(i.soort)
    }
  }
  for (const c of w.lv.checkpoints || []) {   // checkpoint: hier begin je na een val
    if (w.checkpoint === c) continue
    if (Math.abs(c.x - s.x) < 0.5 && s.y > c.y - 1.6 && s.y - SPELER.h < c.y) { w.checkpoint = c; w.gebeurt.push('checkpoint') }
  }
  for (const v of w.vijanden) {
    if (v.dood || v.vast || v.gooi || !raakt(vs, vakVijand(v))) continue
    // erop springen: je valt en je voeten zitten in de bovenste helft van de vijand
    if (s.vy > 0 && s.y <= v.y - VIJAND.h * 0.45) {
      v.dood = true; v.t = 0; s.vy = -NATUURSPRONG(w); s.kort = true; s.dubbel = 1; w.gebeurt.push('stomp')
    } else { w.dood = 'vijand'; return }
  }
  if (!w.open && (w.doel === 'munten' ? w.munten : w.vijanden).every(x => x.weg || x.dood)) { w.open = true; w.gebeurt.push('open') }
  const d = w.lv.deur
  if (d && w.open && Math.abs(d.x - s.x) < 0.45 && s.y > d.y - 1.2 && s.y - SPELER.h < d.y) { w.klaar = true; w.gebeurt.push('deur') }
}
const NATUURSPRONG = w => NATUUR.stompSprong * Math.sqrt(w.tempo)

export function stap(w, dt, invoer = {}) {
  if (!w) return w
  w.gebeurt = []
  if (w.klaar || w.dood) return w
  dt = Math.max(0, Math.min(MAX_DT, Number(dt) || 0))
  let rest = dt
  while (rest > 1e-9 && !w.klaar && !w.dood) {
    const d = Math.min(SUB, rest)
    rest -= d; w.tijd += d; w.speler.t += d
    if (w.platforms.length) stapPlatforms(w, d)
    if (w.auto) {   // vanzelf lopen; tegen een muur = omkeren
      const s = w.speler
      if (s.blok && s.opGrond) { s.richt = -s.richt; s.blok = false; s.glij = 0 }
      invoer = { ...invoer, links: s.richt < 0, rechts: s.richt > 0 }
    }
    stapSpeler(w, d, invoer)
    if (w.wankel.size || w.speler.opGrond) stapWankel(w, d)
    stapActies(w, d, invoer)
    stapVijanden(w, d)
    botsingen(w)
  }
  if (w.dood) w.gebeurt.push('dood')
  return w
}

// Wat je ziet: het venster (breed × hoog tegels) rond de speler, iets meer ruimte boven dan onder, binnen het level.
export function camera(w, breed, hoog, { onder = 0.62 } = {}) {
  const s = w.speler, lv = w.lv
  let x = s.x - breed / 2, y = s.y - hoog * onder
  x = breed >= lv.b ? (lv.b - breed) / 2 : Math.max(0, Math.min(lv.b - breed, x))
  y = hoog >= lv.h ? (lv.h - hoog) / 2 : Math.max(0, Math.min(lv.h - hoog, y))
  return { x, y }
}

// Kan een speler (zonder vijanden) bij de deur komen? Zoeken met korte stukjes besturen: lopen (links, stil, rechts),
// springen (niet, kort, half, lang) en hoe lang. Elke plek op de grond waar je komt is een nieuw beginpunt.
export function uitTeSpelen(lv, opties = {}) {
  const zoek = zoekDeur(lv, opties)
  let r = zoek.next(); while (!r.done) r = zoek.next()
  return r.value
}
// 18 dec 2026 (Marcel: "werkt mijn level builder ook op trage telefoons?"): dezelfde controle, maar in stukjes van een paar
// milliseconden, zodat het scherm niet vastloopt op een trage telefoon. Geeft een Promise met true/false.
// stop: () => true als het antwoord niet meer nodig is (de editor is alweer veranderd); dan wordt het false.
export function uitTeSpelenLos(lv, { stop = null, ...opties } = {}) {
  const zoek = zoekDeur(lv, opties)
  return new Promise(klaar => {
    const ronde = () => {
      if (stop && stop()) return klaar(false)
      const eind = Date.now() + 8
      let r
      do r = zoek.next(); while (!r.done && Date.now() < eind)
      if (r.done) klaar(r.value); else setTimeout(ronde, 0)
    }
    ronde()
  })
}
// ren / dash (22 dec 2026): het spel heeft die knop, dus zoek ook met rennen en met een dash hoog in de sprong
function * zoekDeur(lv, { max = 5e6, dubbel = true, ren = false, dash = false, snel = 1, hoog = 1, auto = false } = {}) {
  if (!lv || !lv.deur) return false
  const begin = maakWereld({ ...lv, vijanden: [] }, { dubbel, snel, hoog, auto })
  // 18 dec 2026: de nieuwe stenen hebben eigen stand (platforms, wegvallers, items) die mee moet in de kopie
  const kopie = w => {
    const k = { ...w, vijanden: [], platforms: w.platforms.map(p => ({ ...p })), items: w.items.map(i => ({ ...i })), weg: new Set(w.weg),
      wankel: new Map([...w.wankel].map(([a, e]) => [a, { ...e }])) }
    k.speler = { ...w.speler, was: { ...w.speler.was }, plat: w.speler.plat ? k.platforms[w.platforms.indexOf(w.speler.plat)] : null }
    return k
  }
  const sleutel = w => Math.round(w.speler.x * 4) + ',' + Math.round(w.speler.y * 4) + (w.speler.klimt ? 'k' : '') + (w.auto && w.speler.richt < 0 ? '<' : '') + (w.speler.ster > 0 ? '*' : '')
    + (w.platforms.length ? '|' + w.platforms.map(p => Math.round(p.x * 2) + ',' + Math.round(p.y * 2) + (p.v > 0 ? '+' : '-')).join(';') : '')
  const ladders = lv.rijen.some(r => r.includes('H'))
  const acties = []
  for (const r of auto ? [1] : [-1, 0, 1]) for (const sp of [0, 0.08, 0.2, 0.5]) for (const duur of [0.15, 0.4, 0.8]) acties.push({ r, sp, duur })
  if (ren) for (const r of [-1, 1]) for (const sp of [0.2, 0.5]) for (const duur of [0.4, 0.8]) acties.push({ r, sp, duur, ren: 1 })
  if (dash) for (const r of [-1, 1]) for (const sp of [0.08, 0.5]) acties.push({ r, sp, duur: 0.8, dash: 0.3 })
  if (ladders) for (const r of [-1, 0, 1]) { acties.push({ r, sp: 0, duur: 1.2, op: 1 }); acties.push({ r, sp: 0, duur: 1.2, neer: 1 }) }
  const gezien = new Set([sleutel(begin)]); let rij = [begin], n = 0
  while (rij.length && n < max) {
    const volgende = []
    for (const w0 of rij) for (const a of acties) {
      const w = kopie(w0); let t = 0
      while (t < 3) {
        const inv = { links: a.r < 0 && t < a.duur + 1, rechts: a.r > 0 && t < a.duur + 1, spring: a.sp > 0 && t < a.sp, omhoog: !!a.op && t < a.duur, omlaag: !!a.neer && t < a.duur, ren: !!a.ren, dash: !!a.dash && t >= a.dash }
        if (t >= a.duur && a.sp === 0 && w.speler.opGrond) break
        stap(w, 1 / 60, inv); t += 1 / 60; n++
        if (w.dood || w.klaar) break
        if (t > a.duur && (w.speler.opGrond || w.speler.klimt) && t > a.sp + 0.05) break
      }
      if (w.klaar) return true
      if (w.dood || (!w.speler.opGrond && !w.speler.klimt)) continue
      const k = sleutel(w); if (gezien.has(k)) continue
      gezien.add(k); volgende.push(w)
      yield   // even ruimte voor het scherm (alleen uitTeSpelenLos gebruikt dat)
    }
    rij = volgende
  }
  return false
}
