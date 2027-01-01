// Bouwen: aanwijzen, plaatsen, draaien, optillen en weghakken.
import * as THREE from '../lib/three.module.js?v=1'
import { VORMEN } from './vormen.js?v=1'
import { KLEURVAN } from './wereld.js?v=1'
import { KANT } from './spullen.js?v=1'
import { KLEUREN, Houtgroep, houtmateriaal } from './materialen.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), O = V(0, 1, 0), Zas = V(0, 0, 1), Q = () => new THREE.Quaternion()
export function stand(vorm, draai, kantel) {
  const q = Q().setFromAxisAngle(O, draai * Math.PI / 2)
  if (vorm === 'token') q.multiply(Q().setFromAxisAngle(V(1, 0, 0), kantel % 2 ? 0 : -Math.PI / 2))
  else q.multiply(Q().setFromAxisAngle(Zas, kantel * Math.PI / 2))
  return q
}
export function halveMaat(vorm, q) {
  const uit = V(0, 0, 0), h = VORMEN[vorm].maat
  for (let i = 0; i < 3; i++) { const v = V(i === 0 ? h[0] / 2 : 0, i === 1 ? h[1] / 2 : 0, i === 2 ? h[2] / 2 : 0).applyQuaternion(q); uit.x += Math.abs(v.x); uit.y += Math.abs(v.y); uit.z += Math.abs(v.z) }
  return uit
}
const raster = (w, h) => Math.round((w - h) * 2) / 2 + h

const rustig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export function maakBouwen({ scene, doek, camera, kijk, natuur, wereld, blokken, tokens, staat, spaanders, geluid, meld, onthoud, ververs, lopen, tas, buit, vondst, kisten, dieren, vijanden }) {
  const L = () => lopen(), BEREIK = 10
  const spookhout = houtmateriaal({ transparent: true, opacity: 0.78, depthWrite: true }), spoken = {}
  const spookPlaatje = new THREE.Mesh(blokken.plaatjeGeo, blokken.plaatjeMat); spookPlaatje.matrixAutoUpdate = false; spookPlaatje.visible = false; scene.add(spookPlaatje)
  const kader = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: 0xfff4dc })); kader.visible = false; scene.add(kader)
  const vlak = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), new THREE.MeshBasicMaterial({ color: 0xd8432f, transparent: true, opacity: 0.32, depthWrite: false })); kader.add(vlak)
  const kader2 = new THREE.LineSegments(kader.geometry, kader.material); kader2.visible = false; scene.add(kader2)
  const richt = new THREE.Raycaster(), punt = new THREE.Vector2(); let muis = null, doel = null, neer = null
  const straal = (x, y) => { const r = doek.getBoundingClientRect(); punt.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); richt.setFromCamera(punt, camera); return richt.ray }
  // Loop je rond, dan kun je alleen bij wat dichtbij is.
  const ver = p => L().S.aan && p.distanceTo(L().oog()) > BEREIK
  const wijs = (x, y) => {
    const s = straal(x, y), h = natuur.straal(s.origin, s.direction), a = tokens.raak(s.origin, s.direction, h ? h.t : 80)
    if (a) return ver(a.plek) ? { ver: true } : { appel: a }
    if (!h) return null
    if (h.auto) return { auto: true, body: h.body }
    const p = V(h.punt.x, h.punt.y, h.punt.z), n = V(h.n.x, h.n.y, h.n.z), blok = blokken.van(h.body)
    if (ver(p)) return { ver: true }
    const c = p.clone().addScaledVector(n, -0.5).floor()
    return { p, n, blok, vakje: h.body || h.bouwsel ? null : [c.x, Math.floor(p.y - n.y * 0.5), c.z] }
  }
  // Waar komt het blok terecht als je hier wijst?
  function plek(w, vorm) {
    if (!w || !w.p) return null
    if (vorm === 'token' && w.blok && w.blok.vorm !== 'token') return klikplek(w)
    if (vorm === 'ladder') {   // een ladder klikt vast op de zijkant van iets
      if (w.blok) return Math.abs(w.n.y) > 0.5 || VORMEN[w.blok.vorm].ding ? null : klikplek(w, 'ladder')
      if (Math.abs(w.n.y) > 0.5 || !w.vakje) return null
      const n = V(Math.round(w.n.x), 0, Math.round(w.n.z)), [x, y, z] = w.vakje, p = V(x + 0.5, y + 0.5, z + 0.5).addScaledVector(n, 0.575), q = Q().setFromUnitVectors(Zas, n); if (n.z < 0) q.setFromAxisAngle(O, Math.PI)
      return { p, q, ok: natuur.past('ladder', p, q), anker: w.vakje }
    }
    const q = stand(vorm, staat.draai, staat.kantel), h = halveMaat(vorm, q), p = w.p.clone(), n = w.n
    if (Math.abs(n.y) > 0.5) p.y += n.y > 0 ? h.y : -h.y
    else if (Math.abs(n.x) > Math.abs(n.z)) p.x += Math.sign(n.x) * (h.x + 0.01); else p.z += Math.sign(n.z) * (h.z + 0.01)
    p.x = raster(p.x, h.x); p.z = raster(p.z, h.z)
    if (Math.abs(n.y) <= 0.5) p.y = Math.max(p.y, Math.floor(p.y) + h.y)
    const begin = p.y
    p.y += 0.02; let k = 0; while (!natuur.past(vorm, p, q) && k++ < 14) p.y += 0.25
    const ok = k <= 14 && p.y - begin < 3.6 && p.y < 22
    if (ok) { const t = natuur.zakt(vorm, p, q); if (t >= 30) return null; p.y -= Math.max(0, t) }
    const weg = ok && natuur.bezet(vorm, p, q); return { p, q, ok: ok && !weg, weg }
  }
  // Een token klikt vast op de zijkant of bovenkant van een blok.
  function klikplek(w, vorm = 'token') {
    const b = w.blok, terug = b.q.clone().invert(), p = w.p.clone().sub(b.p).applyQuaternion(terug), n = w.n.clone().applyQuaternion(terug), maat = VORMEN[b.vorm].maat
    const as = ['x', 'y', 'z'].reduce((a, c) => Math.abs(n[c]) > Math.abs(n[a]) ? c : a, 'x'), recht = Math.abs(n[as]) > 0.98
    if (recht) { ['x', 'y', 'z'].forEach((a, i) => { if (a === as) return; const r = Math.max(0, maat[i] / 2 - (vorm === 'token' ? 0.42 : 0.5)); p[a] = Math.max(-r, Math.min(r, Math.round(Math.max(-r, Math.min(r, p[a])) * 2) / 2)) }) }
    const q = Q().setFromUnitVectors(Zas, n), op = O.clone().applyQuaternion(terug), nu = O.clone().applyQuaternion(q); op.addScaledVector(n, -op.dot(n))
    if (op.length() > 0.1) { op.normalize(); q.premultiply(Q().setFromAxisAngle(n, Math.atan2(nu.clone().cross(op).dot(n), nu.dot(op)))) }
    p.addScaledVector(n, vorm === 'token' ? 0.082 : 0.075)
    const wp = p.clone().applyQuaternion(b.q).add(b.p), wq = b.q.clone().multiply(q), vrij = !b.tokens.some(t => t.p.distanceTo(p) < 0.6)
    return { p: wp, q: wq, ok: vrij && natuur.past(vorm, wp, wq, b.body), op: b, lp: p, lq: q }
  }
  const inHand = () => staat.hand ? staat.hand.vorm : staat.gereed === 'plaats' ? staat.vorm : null
  function toonSpook(d, vorm, kleur) {
    for (const k in spoken) { spoken[k].leeg(); spoken[k].klaar() } spookPlaatje.visible = false
    if (!d) return
    const s = spoken[vorm] ||= new Houtgroep(scene, blokken.groep[vorm].geo, spookhout, 1), k = KLEUREN[kleur], m = new THREE.Matrix4().compose(d.p, d.q, V(1, 1, 1)); s.mesh.castShadow = false
    s.zet(m, d.ok ? k.hout : 0xd8432f, d.ok ? k.verf : 0xd8432f, 0.96, 1); s.klaar(); if (vorm === 'token') { spookPlaatje.matrix.copy(m); spookPlaatje.visible = true }
  }
  function toonKader(w) {
    kader.visible = false; if (!w || !w.p) return
    if (!w.blok && !w.vakje) return
    if (w.blok) { const h = VORMEN[w.blok.vorm].maat; kader.position.copy(w.blok.p); kader.quaternion.copy(w.blok.q); kader.scale.set(...h) } else { const [x, y, z] = w.vakje; kader.position.set(x + 0.5, y + 0.5, z + 0.5); kader.quaternion.identity(); kader.scale.setScalar(1) }
    vlak.visible = staat.gereed === 'weg'; kader.visible = true
  }
  const kleurNu = () => staat.hand ? staat.hand.kleur : staat.vorm === 'token' ? 'beuken' : VORMEN[staat.vorm].ding ? 'eiken' : staat.kleur
  function mik(x, y, tik) {
    const vorm = inHand(); doel = null; kader.visible = false
    if (vorm) { const w = wijs(x, y); doel = w && w.appel && !staat.hand ? null : plek(w, vorm); toonSpook(doel || (staat.hand && zweef()), vorm, kleurNu()) }
    else { toonSpook(null); if (!tik && (staat.gereed === 'weg' || staat.gereed === 'pak')) toonKader(wijs(x, y)) }
  }
  const afstand = () => Math.min(11 / Math.min(1, camera.aspect), camera.position.distanceTo(kijk.target) * 0.7)
  const zweef = () => L().S.aan ? (q => ({ p: L().draagplek(halveMaat(staat.hand.vorm, q)), q, ok: true }))(stand(staat.hand.vorm, staat.draai, staat.kantel)) : ({ p: V(0, -0.13, -1).multiplyScalar(afstand()).applyMatrix4(camera.matrixWorld), q: stand(staat.hand.vorm, staat.draai, staat.kantel), ok: true })
  function plaats() {
    const vorm = inHand(); if (!vorm || !doel) return false
    if (!doel.ok) { geluid('nee'); meld(doel.weg ? 'Hier staat iemand in de weg' : 'Hier past het niet'); return false }
    if (vorm === 'token' && !staat.hand && staat.tokens < 1) { geluid('nee'); meld('Tik eerst op een rode appel in de boom achterin'); return false }
    if (vorm !== 'token' && !staat.hand && !tas().heeft(vorm, kleurNu())) { geluid('nee'); meld(VORMEN[vorm].ding ? 'Die heb je niet. Kijk in je tas bij Maken.' : 'Je blokken zijn op. Hak er meer, of kies een andere kleur.'); return false }
    const h = staat.hand; L().kijkNaar(doel.p); L().zwaai()
    if (!h) { onthoud(); if (vorm !== 'token') tas().betaal(vorm, kleurNu()) }
    if (doel.op) { blokken.klikToken(doel.op, doel.lp, doel.lq, vorm); geluid(vorm === 'token' ? 'klaar' : 'plaats') } else { const b = blokken.voegToe(vorm, kleurNu(), doel.p, doel.q, h ? h.tokens : [], h ? h.zaad : undefined, { anker: doel.anker, inhoud: h?.inhoud }); if (!rustig) blokken.veer(b); geluid('plaats') }
    spaanders(doel.p.clone().setY(doel.p.y - halveMaat(vorm, doel.q).y), 5, [0xe3b77e], 0.7)
    staat.hand = null; if (!h && vorm === 'token' && --staat.tokens < 1) { staat.gereed = 'pak' }
    doel = null; toonSpook(null); blokken.maakWakker(); ververs(true); return true
  }
  function til(w) {   // optillen: een los blok, of een blokje uit het landschap
    if (!w || !w.p && !w.blok || staat.hand) return false
    if (!w.blok && !w.vakje) { geluid('nee'); meld('Dit bouwwerk staat vast'); return false }
    if (w.vakje && (wereld.soort(...w.vakje) === 16 || wereld.soort(...w.vakje) === 17)) { geluid('nee'); meld('Deze staat vast. Hak hem los, dan krijg je hem in je tas.'); return false }
    let hand
    if (w.blok) {
      const b = w.blok; onthoud()
      hand = { vorm: b.vorm, kleur: b.kleur, zaad: b.zaad, inhoud: b.inhoud, tokens: b.tokens.map(t => ({ p: t.p, q: t.q, vorm: t.vorm })) }
      let best = -1; for (let k = 0; k < 4; k++) for (let d = 0; d < 4; d++) { const g = Math.abs(stand(b.vorm, d, k).dot(b.q)); if (g > best + 0.01) { best = g; staat.draai = d; staat.kantel = k } }
      blokken.haalWeg(b)
    } else {
      const kleur = KLEURVAN[wereld.soort(...w.vakje)]
      if (!kleur) { geluid('nee'); meld('De onderste laag blijft liggen'); return false }
      onthoud(); hakVakje(w.vakje); hand = { vorm: 'kubus', kleur, tokens: [] }; staat.draai = staat.kantel = 0
    }
    if (w.p) L().kijkNaar(w.p); staat.hand = hand; kader.visible = false; geluid('til'); blokken.maakWakker(); ververs(true)
    return true
  }
  function hakVakje(c) {
    const r = wereld.hak(...c); if (!r) return false
    for (const [x, y, z] of r.weg) natuur.vakje(x, y, z)
    if (r.soort === 16) buit.strooi(V(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5), leeg(c))   // een kist: wat erin zat valt eruit
    for (const l of r.los) blokken.voegToe('kubus', l.kleur, V(l.x + 0.5, l.y + 0.5, l.z + 0.5), Q())
    if (r.los.length) meld(staat.los ? 'Daar gaat de boom!' : 'Dit zit los. Kies Test en het valt.')
    return true
  }
  const leeg = c => { const k = c.join(), i = kisten.get(k) || vondst(...c); kisten.set(k, {}); return i }
  // een kist of werkbank gebruiken. Geeft true als dat gebeurde.
  function gebruik(w) {
    if (!w || !w.p || staat.hand || staat.gereed === 'weg' || staat.gereed === 'pak') return false
    const s = w.blok ? { kist: 16, werkbank: 17 }[w.blok.vorm] : w.vakje ? wereld.soort(...w.vakje) : 0
    if (s === 16) { const k = w.vakje?.join(), b = w.blok; if (!b && !kisten.has(k)) kisten.set(k, vondst(...w.vakje)); tas().openKist({ inhoud: b ? b.inhoud : kisten.get(k), anders() { ververs(true) } }); return true }
    if (s === 17) { tas().vrij() ? meld('In Bouwen heb je alles al. Kijk in je tas.') : tas().toon('maken'); return true }
    return false
  }
  // ---- een rij, vloer of muur trekken tussen twee plekken
  function vul(w) {
    if (!w || !w.p) return; const c = w.p.clone().addScaledVector(w.n, 0.5).floor()
    if (!staat.begin) { staat.begin = c; kader2.position.set(c.x + 0.5, c.y + 0.5, c.z + 0.5); kader2.visible = true; geluid('til'); meld('Tik nu waar het moet eindigen'); return }
    const a = staat.begin, x = [Math.min(a.x, c.x), Math.max(a.x, c.x)], z = [Math.min(a.z, c.z), Math.max(a.z, c.z)], y0 = Math.min(a.y, c.y), h = Math.max(staat.hoog, Math.abs(a.y - c.y) + 1), lx = x[1] - x[0] + 1, lz = z[1] - z[0] + 1; staat.begin = null; kader2.visible = false
    if (lx * lz * h > 180) { geluid('nee'); meld('Dat is te groot. Maak het in stukken.'); return }
    onthoud(); const langs = lx >= lz, L1 = langs ? lx : lz, L2 = langs ? lz : lx, q0 = Q(), q1 = Q().setFromAxisAngle(O, Math.PI / 2); let n = 0
    for (let y = 0; y < h; y++) for (let k = 0; k < L2; k++) {   // zo min mogelijk blokken: lange balken, om en om
      let i = 0; while (i < L1) { let m = Math.min(i === 0 && (y + k) % 2 && L1 > 3 ? 2 : 3, L1 - i); for (; m > 0; m--) { const v = [0, 'kubus', 'balk2', 'balk3'][m], p = langs ? V(x[0] + i + m / 2, y0 + y + 0.5, z[0] + k + 0.5) : V(x[0] + k + 0.5, y0 + y + 0.5, z[0] + i + m / 2), q = langs ? q0 : q1; if (natuur.past(v, p, q) && !natuur.bezet(v, p, q)) { blokken.voegToe(v, staat.kleur, p, q); n++; break } } i += Math.max(1, m) }
    }
    geluid(n ? 'plaats' : 'nee'); if (!n) meld('Hier past het niet'); natuur.w.step(); ververs(true)
  }
  // ---- een kant-en-klaar bouwwerk neerzetten
  function kant(w) {
    if (!w || !w.p) return; const hoek = Q().setFromAxisAngle(O, staat.draai * Math.PI / 2), m = V(Math.round(w.p.x), Math.round(w.p.y * 4) / 4, Math.round(w.p.z)), delen = KANT[staat.ding].delen().map(([v, k, x, y, z, d, e]) => ({ v, k, p: V(x, y, z).applyQuaternion(hoek).add(m), q: stand(v, (d + staat.draai) % 4, e) }))
    if (delen.filter(d => natuur.past(d.v, d.p, d.q, undefined, 0.06) && !natuur.bezet(d.v, d.p, d.q)).length < delen.length) { const even = delen.map(d => ({ ...d, p: d.p.clone().add(V(0.5, 0, 0.5)) })); if (even.every(d => natuur.past(d.v, d.p, d.q, undefined, 0.06) && !natuur.bezet(d.v, d.p, d.q))) delen.splice(0, 99, ...even); else { geluid('nee'); meld(KANT[staat.ding].naam + ' past hier niet. Zoek een vlak en leeg stuk.'); return } }
    onthoud(); for (const d of delen) blokken.voegToe(d.v, d.k, d.p, d.q); geluid('klaar'); spaanders(m.clone().setY(m.y + 1), 20, [0xe3b77e, 0x9c6538], 1.6); ververs(true)
  }
  function haalWeg(w) {
    if (w && w.auto) return L().neemVoertuig(w.body)
    if (!w || !w.p) return false
    if (!w.blok && !w.vakje) { geluid('nee'); meld('Dit bouwwerk staat vast'); return false }
    L().kijkNaar(w.p); L().zwaai()
    if (w.blok) { onthoud(); spaanders(w.p, 9, [KLEUREN[w.blok.kleur].hout, KLEUREN[w.blok.kleur].verf ?? 0x9c6538], 1.1); const b = w.blok; if (b.inhoud && !tas().vrij()) buit.strooi(b.p, b.inhoud); tas().krijg(b.vorm, b.kleur); for (const t of b.tokens) tas().krijg(t.vorm, 'beuken'); blokken.haalWeg(b) }
    else { const s = wereld.soort(...w.vakje); if (s === 7 || !s) { geluid('nee'); meld('De onderste laag blijft liggen'); return false } onthoud(); if (!tas().vrij()) tas().geef(s === 16 ? 'kist' : s === 17 ? 'werkbank' : KLEURVAN[s], 1); hakVakje(w.vakje); spaanders(w.p, 10, [0xdcb079, s === 3 || s === 5 ? 0x6ba53f : 0x9c6538], 1.2) }
    geluid('hak'); kader.visible = false; blokken.maakWakker(); ververs(true); return true
  }
  function gooi(x, y) {
    const s = straal(x, y), loopt = L().S.aan, h = natuur.straal(s.origin, s.direction, 80, true), doelp = s.origin.clone().addScaledVector(s.direction, h ? h.t : 40)
    const p = loopt ? L().oog().add(doelp.clone().sub(L().oog()).setY(0).normalize().multiplyScalar(0.95)).add(V(0, 0.35, 0)) : s.origin.clone().addScaledVector(s.direction, 2.5), r = doelp.clone().sub(p), d = r.length(); r.normalize(); if (loopt) { L().kijkNaar(doelp); L().zwaai() }
    const kl = tas().vrij() ? 'eiken' : tas().aantal('beuken') >= tas().aantal('eiken') ? 'beuken' : 'eiken'; if (!tas().vrij() && !tas().neem(kl, 1)) { geluid('nee'); meld('Je hebt geen hout om te gooien. Hak eerst wat.'); return }
    const b = blokken.voegToe('rol', kl, p, Q().setFromUnitVectors(O, V(1, 0, 0).applyQuaternion(camera.quaternion)))
    b.bal = tas().vrij(); b.worp = 90; const v = 26, t = Math.min(1.2, d / v)
    b.body.setLinvel({ x: r.x * v, y: r.y * v + 10 * t, z: r.z * v }, true); b.body.enableCcd(true); geluid('gooi'); ververs(true)
  }
  function tik(x, y) {
    const w = wijs(x, y)
    if (!staat.hand && staat.gereed !== 'gooi' && vijanden().actief()) { const s = straal(x, y), v = vijanden().raak(s.origin, s.direction, w && w.p ? w.p.distanceTo(s.origin) : 40); if (v) { vijanden().tik(v); return } }
    if (!staat.hand && staat.gereed !== 'gooi') { const s = straal(x, y), d = dieren().raak(s.origin, s.direction, w && w.p ? w.p.distanceTo(s.origin) : 40); if (d) { if (ver(d.p)) meld('Loop er eerst naartoe'); else dieren().tik(d); return } }
    if (w && w.auto && !staat.hand && L().S.aan && staat.gereed !== 'gooi' && staat.gereed !== 'weg') { L().instappen(); return }
    if (w && w.ver && staat.gereed !== 'gooi') { meld('Dat is te ver weg. Loop er eerst naartoe.'); return }
    if (w && w.appel && !staat.hand && staat.gereed !== 'gooi') { tokens.maakAf(w.appel); return }
    if (gebruik(w)) return
    if (staat.gereed === 'vul') { vul(w); return }
    if (staat.gereed === 'kant') { kant(w); return }
    if (staat.gereed === 'dier') { if (w && w.p) dieren().zet(staat.ding, w.p); return }
    if (staat.gereed === 'rit') { if (w && w.p) { if (!tas().vrij() && !tas().aantal(staat.ding)) { geluid('nee'); meld('Die heb je nog niet. Maak hem bij een werkbank.') } else L().zetVoertuig(staat.ding, w.p) } return }
    if (staat.hand || staat.gereed === 'plaats') { mik(x, y, true); plaats(); return }
    if (staat.gereed === 'gooi') gooi(x, y); else if (staat.gereed === 'weg') haalWeg(w); else if (staat.gereed === 'pak' && til(w)) mik(x, y, true)
  }
  const muisje = e => e.pointerType === 'mouse', ruimte = e => muisje(e) ? 5 : 11
  const midden = () => { const r = doek.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  doek.addEventListener('pointerdown', e => {
    const l = L().S
    if (l.aan && l.rijdt) return
    if (l.slot) { if (e.button === 0) tik(...midden()); else if (e.button === 2 && !staat.hand) { const w = wijs(...midden()); if (w && w.ver) meld('Dat is te ver weg'); else haalWeg(w) } return }
    if (l.aan && muisje(e) && !l.geenSlot && e.button === 0) { try { const k = doek.requestPointerLock(); if (k && k.catch) k.catch(() => { l.geenSlot = true }) } catch { l.geenSlot = true } return }
    if (neer) { if (!neer.sleep) neer.veel = true; return }
    neer = { id: e.pointerId, x: e.clientX, y: e.clientY, knop: e.button }
    if (e.button === 0 && staat.gereed === 'pak' && !staat.hand && !l.aan) { const w = wijs(e.clientX, e.clientY); if (w && w.blok && til(w)) { neer.sleep = true; kijk.enabled = false; toonSpook({ ...zweefBoven(w), ok: true }, staat.hand.vorm, staat.hand.kleur) } }
  }, true)
  const zweefBoven = w => ({ p: w.blok.p.clone().add(V(0, 0.4, 0)), q: w.blok.q })
  addEventListener('pointermove', e => {
    if (L().S.slot) return
    if (neer && e.pointerId === neer.id) {
      if (Math.hypot(e.clientX - neer.x, e.clientY - neer.y) > ruimte(e)) neer.ver = true
      if (neer.sleep) { if (neer.ver) mik(e.clientX, e.clientY - (muisje(e) ? 0 : 46)); return }
      if (neer.ver) { kader.visible = false; return }
    }
    if (muisje(e) && !neer) { muis = e.target === doek ? [e.clientX, e.clientY] : null; if (muis && !L().S.rijdt) mik(...muis); else if (!sleepNieuw) { toonSpook(null); kader.visible = false } }
  })
  const los = e => {
    if (!neer || e.pointerId !== neer.id) return
    const n = neer; neer = null; kijk.enabled = true
    if (n.sleep) { if (n.ver && e.type === 'pointerup') plaats(); return }
    if (n.ver || n.veel || e.type !== 'pointerup') return
    if (n.knop === 0) tik(e.clientX, e.clientY); else if (n.knop === 2 && !staat.hand) haalWeg(wijs(e.clientX, e.clientY))
  }
  doek.addEventListener('wheel', e => { if (L().S.slot) wiel?.(Math.sign(e.deltaY)) }, { passive: true }); let wiel = null
  addEventListener('pointerup', los); addEventListener('pointercancel', los)
  doek.addEventListener('contextmenu', e => e.preventDefault())
  // Een blok uit de blokkendoos de wereld in slepen
  let sleepNieuw = null
  addEventListener('pointermove', e => { if (sleepNieuw && e.pointerId === sleepNieuw.id) { if (Math.hypot(e.clientX - sleepNieuw.x, e.clientY - sleepNieuw.y) > 12) sleepNieuw.ver = true; if (sleepNieuw.ver) mik(e.clientX, e.clientY - (muisje(e) ? 0 : 46)) } })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!sleepNieuw || e.pointerId !== sleepNieuw.id) return; const s = sleepNieuw; sleepNieuw = null; const boven = document.elementFromPoint(e.clientX, e.clientY) === doek; if (s.ver && n === 'pointerup' && boven) plaats(); else toonSpook(null) })
  return {
    wijs, plek, til, haalWeg, plaats, tik, mik, gooi,
    sleepUitDoos(e) { sleepNieuw = { id: e.pointerId, x: e.clientX, y: e.clientY } },
    set wiel(f) { wiel = f },
    opnieuwMikken() { if (L().S.slot) return; if (muis && !L().S.aan) mik(...muis); else if (staat.hand) toonSpook(zweef(), staat.hand.vorm, staat.hand.kleur) },
    vul, kant, gebruik, hakVakje,
    wis() { doel = null; kader2.visible = false; staat.begin = null; muis = null; toonSpook(null); kader.visible = false },
    stap() { if (L().S.slot && !L().S.rijdt) { mik(...midden()); return } if (muis && L().S.aan && !L().S.rijdt && !neer) { mik(...muis); return } if (staat.hand && !doel && !(neer && neer.sleep)) toonSpook(zweef(), staat.hand.vorm, staat.hand.kleur) },
  }
}
