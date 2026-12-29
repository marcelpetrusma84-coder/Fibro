// hexgl-race.js - racen tegen de computer en power-ups in HexGL 🏁 (25 dec 2026, Marcel). De rekenregels staan in
// hexgl.js, de lijn over de baan in hexgl-baan.js. Dit bestand doet de 3D-kant (THREE en bkcore van vendor/hexgl/).
//
//   const race = maakRace(hexGL, { computers, niveau, powerups, toeval, opMelding, opPowerup, opGeraakt })
//   hexGL.extra = race     (HexGL roept dan elk beeld race.update(dt) aan, na het schip van de speler)
//   race.reset()           aan het begin van elke race (de schepen naar de start)
//   race.gebruik()         de speler gebruikt zijn power-up (knop of spatie)
//   race.stand()           [{ id, naam, kleur, afstand, binnen, kapot, ik }] op volgorde (1e eerst)
//   race.plaats()          jouw plaats (1 = eerste)
//   race.uitslag(ms)       aan het eind: de volgorde met (geschatte) tijden
//   race.automaat(aan)     ook jouw schip rijdt vanzelf (voor de browsertest)
//   race.stop()            alles weghalen (dicht, of een tijdrit)
//
// Samen met een vriend (25 dec 2026): vrienden: [{ id, naam, kleur }] en opStuur(bericht). Elke telefoon rekent alleen
// zijn eigen schip (en zijn computerschepen); het schip van de vriend volgt wat zijn telefoon stuurt:
//   race.standBericht()    jouw plek, om ongeveer 15 keer per seconde te sturen (snel)
//   race.ontvang(bericht)  van de vriend: 's' = zijn plek; 'raak' (raket op jou), 'storing', 'mijn' (een mijn op de
//                          baan), 'binnen' { ms }, 'kapot'
// Wat jij met een power-up bij je vriend doet, gaat als bericht (opStuur) naar hem: zijn telefoon past het toe.
//
// Met de groep (25 dec 2026): elk schip heeft een id (de zetel). Een bericht zegt van wie het is (van) en voor wie
// (naar; zonder naar: voor iedereen). De gastheer rijdt ook de computerschepen (computerIds) en stuurt hun plek mee
// (race.computerBerichten()); de anderen zien die als een vriend.
//
// Een computerschip is een eigen ShipControls (dezelfde natuurkunde: boost-stroken, botsen tegen de rand, schild) dat
// over de lijn stuurt: het kijkt een stukje vooruit (verder als het harder gaat) en stuurt naar dat punt, met een eigen
// baantje links of rechts. In scherpe bochten remt het met de luchtrem. De schepen gaan door elkaar heen (eerlijk bij
// een trage verbinding later, en geen gedoe op de smalle baan).
import { LIJN, LENGTE, BAAN, vormenVan } from './hexgl-banen.js?v=1'
import * as H from './hexgl.js?v=1'
import { lakDoek } from './hexgl-lak.js?v=1'
import { modelMesh, zetVlam } from './hexgl-schepen.js?v=1'

// Een computerschip of vriend (25 dec 2026, op Marcels telefoon waren ze onzichtbaar, alleen de naambordjes):
// geen MeshLambertMaterial meer (dat tekende de iPhone niet), maar hetzelfde soort materiaal als jouw schip
// (MeshBasicMaterial), met een eigen lak in zijn kleur (hexgl-lak.js) en een motorvlam erachter, net als jij.
const lakkenPerLib = new WeakMap()   // per keer laden (een nieuwe kwaliteit = een nieuwe bibliotheek en een nieuw WebGL)
function hexKleur(k, f = 1) { const c = [k >> 16 & 255, k >> 8 & 255, k & 255].map(v => Math.round(Math.min(255, v * f))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('') }
export function schipMateriaal(lib, kleur) {
  if (!lakkenPerLib.has(lib)) lakkenPerLib.set(lib, new Map())
  const lakken = lakkenPerLib.get(lib)
  if (lakken.has(kleur)) return lakken.get(kleur)
  const orig = lib.get('textures', 'ship.feisar.diffuse')
  let map = orig
  try {
    const doek = lakDoek(orig.image, { id: 'tegen-' + kleur, hoofd: hexKleur(kleur), tweede: hexKleur(kleur, 0.28), accent: '#ffffff' }, { id: 'geen', teken: '' })
    map = new THREE.Texture(doek); map.needsUpdate = true
  } catch (e) { map = orig }
  const mat = new THREE.MeshBasicMaterial({ map })
  lakken.set(kleur, mat)
  return mat
}
export function maakTegenSchip(hexGL, kleur, model = null) {
  const lib = hexGL.track.lib
  // 25 dec 2026: elke tegenstander een ander schip (hexgl-schepen.js), met de paarse delen in zijn kleur
  const mesh = model ? modelMesh(hexGL, model, kleur) : new THREE.Mesh(lib.get('geometries', 'ship.feisar'), schipMateriaal(lib, kleur))
  try {   // de motorvlam, zoals bij jouw schip (Cityscape.js: 0, 0.665, -3.8)
    const vlamMat = (hexGL.track.materials && hexGL.track.materials.booster) || new THREE.MeshBasicMaterial({ map: lib.get('textures', 'booster.diffuse'), transparent: true })
    const vlam = new THREE.Mesh(lib.get('geometries', 'booster'), vlamMat)
    vlam.position.set(0, 0.665, -3.8); vlam.depthWrite = false
    const gloed = new THREE.Sprite({ map: lib.get('textures', 'booster.sprite'), blending: THREE.AdditiveBlending, useScreenCoordinates: false, color: 0xffffff })
    gloed.scale.set(0.02, 0.02, 0.02); gloed.mergeWith3D = false
    vlam.add(gloed); mesh.add(vlam)
    if (model) zetVlam(mesh, lib, model)
  } catch (e) { }
  return mesh
}

// een schip dat zelf niet rekent (een vriend, een spookschip) op zijn plek zetten: p en q op de platte kaart (hexgl-vormen.js)
export function buigMee(vormen, mesh, p, q) {
  const s = vormen.lijst.length ? vormen.stand(p) : null
  if (!s) { mesh.position.set(p.x, p.y, p.z); mesh.quaternion.copy(q); return }
  const R = s.R, m = new THREE.Matrix4(R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1), k = new THREE.Quaternion(); k.setFromRotationMatrix(m)
  mesh.position.set(...s.plek); mesh.quaternion.multiply(k, q)
}

// een schip zichtbaar of niet, met zijn kinderen (de motorvlam, het model); het naambordje regelt de race zelf
// (Three.js r50: een kind is niet vanzelf onzichtbaar als zijn ouder het is)
export function toon(mesh, aan) { mesh.visible = aan; for (const k of mesh.children) if (!k.isBord) toon(k, aan) }

// een naambordje (THREE.Sprite) boven een schip: de naam in wit, met de kleur van het schip eronder
export function maakBordje(mesh, naam, kleur) {
  try {
    const doek = document.createElement('canvas'); doek.width = 256; doek.height = 64
    const g = doek.getContext('2d'), hex = '#' + ('00000' + (kleur >>> 0).toString(16)).slice(-6)
    g.font = '900 34px Audiowide, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const w = Math.min(248, g.measureText(naam).width + 34)
    g.fillStyle = 'rgba(26,10,46,0.78)'; g.fillRect(128 - w / 2, 8, w, 48)
    g.fillStyle = hex; g.fillRect(128 - w / 2, 52, w, 4)
    g.fillStyle = '#fff'; g.fillText(naam, 128, 32)
    const tex = new THREE.Texture(doek); tex.needsUpdate = true
    const sp = new THREE.Sprite({ map: tex, useScreenCoordinates: false, color: 0xffffff })
    sp.scale.set(0.03, 0.0075, 1); sp.position.set(0, 3.5, 0)
    sp.isBord = true; mesh.add(sp)
    return sp
  } catch (e) { return null }
}
// de tijd sinds Go! (de klok van HexGL begint opnieuw bij Go! en bij de finish: daarna tellen we door)
export function raceKlok(hexGL) { const g = hexGL.gameplay; if (!g) return 0; return g.step === 100 ? (g.finishTime || 0) + g.timer.time.elapsed : g.step === 4 ? g.timer.time.elapsed : 0 }

export function maakRace(hexGL, { computers = 3, niveau = 'normaal', powerups = true, toeval = Math.random, opMelding = () => {}, opPowerup = () => {}, opGeraakt = () => {},
  vrienden = [], opStuur = () => {}, computerIds = null, computerNamen = null, stuurComputers = false, mijnId = 'ik', ikOpzij = 0, herstart = null, uitschakel = false, opUit = () => {}, modellen = [] } = {}) {
  // de baan van nu (hexgl-banen.js); ruim = hoeveel breder hij is dan Neonstad (de schepen en blokken verder uit elkaar)
  const N = LIJN.length, ruim = BAAN.half / 40
  // in een vorm (hexgl-vormen.js) stuurt de magneet de bocht mee: daar hoeft niemand te remmen
  const vormen = vormenVan(BAAN.id), STRAAL = H.bochtStralen(LIJN).map((r, i) => vormen.bij(i) ? 1e5 : r)
  const zet = (mesh, x, y, z) => mesh.position.set(...vormen.plek(x, y, z))   // van de platte kaart naar waar het echt is
  const track = hexGL.track, lib = track.lib
  const spel = hexGL.manager.get('game'), scene = spel.scene
  const speler = hexGL.components.shipControls
  const nv = H.NIVEAU[niveau] || H.NIVEAU.normaal
  // de tijd sinds Go! (de klok van HexGL begint opnieuw bij Go! en bij de finish: daarna tellen we door)
  const klok = () => raceKlok(hexGL)
  const objecten = []   // alles wat we in de scène zetten (om weer weg te halen)
  const voeg = m => { scene.add(m); objecten.push(m); return m }

  // een naambordje boven een schip (zo zie je wie het is, ook van ver)
  const bordjes = []
  function bordje(mesh, naam, kleur) { const sp = maakBordje(mesh, naam, kleur); if (sp) bordjes.push(sp); return sp }

  // ——— de schepen ———
  const schepen = []
  const ikSchip = { id: 'ik', naam: null, ctrl: speler, ik: true, index: 0, ronde: 0, binnen: null, kapot: false, item: null, effect: {} }
  schepen.push(ikSchip)
  for (let i = 0; i < computers; i++) {
    const kleur = H.COMPUTER_KLEUREN[i % H.COMPUTER_KLEUREN.length]
    const mesh = voeg(maakTegenSchip(hexGL, kleur, modellen.length ? modellen[i % modellen.length] : null))
    const ctrl = new bkcore.hexgl.ShipControls({ document: document.createElement('div'), controlType: 0, computer: true, restart() {} })
    for (const k of ['airResist', 'airDrift', 'thrust', 'airBrake', 'maxSpeed', 'boosterSpeed', 'boosterDecay', 'angularSpeed', 'airAngularSpeed', 'rollAngle', 'shieldDamage', 'collisionSpeedDecrease', 'collisionSpeedDecreaseCoef', 'rollLerp', 'driftLerp', 'angularLerp']) ctrl[k] = (hexGL.basisSchip || speler)[k]   // de klasse, niet jouw schip uit de garage
    ctrl.maxSpeed = (hexGL.basisSchip || speler).maxSpeed * nv.tempo * (0.985 + 0.03 * toeval())
    ctrl.shieldDamage = speler.shieldDamage * 0.6   // een computerschip gaat minder snel kapot aan de rand
    ctrl.collisionMap = speler.collisionMap; ctrl.collisionPixelRatio = speler.collisionPixelRatio; ctrl.collisionDetection = true
    ctrl.heightMap = speler.heightMap; ctrl.heightPixelRatio = speler.heightPixelRatio; ctrl.heightBias = speler.heightBias; ctrl.heightScale = speler.heightScale
    ctrl.control(mesh)
    ctrl.auto = { steer: 0, gas: false, left: false, right: false }
    const naam = (computerNamen && computerNamen[i]) || H.COMPUTER_NAMEN[i % H.COMPUTER_NAMEN.length]
    const bord = bordje(mesh, naam, kleur)
    if (herstart) herstart.koppel(ctrl)   // omploffen en terug op de baan
    schepen.push({ bord, id: computerIds ? String(computerIds[i]) : 'c' + i, naam, kleur, ctrl, mesh, ik: false, index: 0, ronde: 0, binnen: null, kapot: false,
      item: null, effect: {}, baan: (i % 2 ? 1 : -1) * (3 + 4 * Math.floor(i / 2)) * ruim * (ruim > 1 ? 1.6 : 1), denk: 0, ruis: 0 })
  }
  // ——— de vrienden: een schip dat volgt wat zijn telefoon stuurt ———
  for (const v of vrienden) {
    const kleur = v.kleur || 0xc084fc
    const mesh = voeg(maakTegenSchip(hexGL, kleur))
    mesh.useQuaternion = true
    toon(mesh, false)
    const plat = new THREE.Vector3(), draai = new THREE.Quaternion()   // op de platte kaart; het schip zelf buigt mee met de weg
    const bord = bordje(mesh, v.naam, kleur)
    schepen.push({ bord, id: v.id, naam: v.naam, kleur, vriend: true, mesh, draai, ctrl: { dummy: { position: plat }, speed: 0, shield: 1 }, ik: false, index: 0, ronde: 0,
      binnen: null, kapot: false, item: null, effect: {}, doel: null })
  }
  const vriendVan = id => schepen.find(s => s.vriend && s.id === id)
  let automaat = false
  speler.auto = null

  // ——— de blokken met power-ups ———
  const blokken = []
  const blokGeo = new THREE.CubeGeometry(9, 9, 9)
  if (powerups) for (const p of H.powerupPlekken(N, ruim > 1 ? 80 : 100, 60, Math.round(14 * ruim))) {
    const [x, y, z, , helling = 0] = LIJN[p.index], [zx, zz] = H.zijkant(LIJN, p.index)
    const mesh = voeg(new THREE.Mesh(blokGeo, new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.8 })))
    const plat = { x: x + zx * p.baan, z: z + zz * p.baan }; zet(mesh, plat.x, y + 10 + helling * p.baan, plat.z)
    blokken.push({ ...p, mesh, plat, terug: 0 })
  }
  const raketten = [], mijnen = []
  let afgevuurd = 0, ikGebruikt = 0   // ikGebruikt: hoeveel power-ups jij deze race gebruikte (de dagelijkse uitdaging)   // hoeveel raketten er weg zijn gevlogen (voor de browsertest: een raket die meteen raakt, is al weg)
  const raketGeo = new THREE.CubeGeometry(2.5, 2.5, 9), mijnGeo = new THREE.SphereGeometry(4, 8, 6), schildGeo = new THREE.SphereGeometry(9, 12, 10)

  // ——— hulpjes ———
  const yawVan = ctrl => { const q = ctrl.dummy.quaternion, v = new THREE.Vector3(0, 0, 1); q.multiplyVector3(v); return Math.atan2(v.x, v.z) }
  const afstandVan = s => H.afstand(s.ronde, s.index, N)
  const rondes = () => hexGL.maxLaps || 1
  function beschermd(s) { return s.effect.schild > klok() }
  function raak(s, door) {
    if (s.binnen != null || s.kapot || (herstart && !s.vriend && herstart.bezig(s.ctrl))) return
    if (s.vriend) { opStuur({ t: door === 'storing' ? 'storing' : 'raak', door, naar: s.id }); return }   // zijn telefoon past het toe
    if (beschermd(s)) { if (s.ik) opMelding('🛡️'); return }
    s.ctrl.speed *= 0.25; s.ctrl.boost = 0
    s.ctrl.shield = Math.max(s.ik ? 0.02 : 0.05, s.ctrl.shield - 0.12)
    if (s.ik) { opGeraakt(door); try { bkcore.Audio.play('crash') } catch (e) { } }
  }
  function gebruikItem(s) {
    const item = s.item; if (!item) return
    s.item = null
    if (s.ik) { opPowerup(null); ikGebruikt++ }
    const t = klok()
    if (item === 'boost') { s.ctrl.boost = s.ctrl.boosterSpeed * 1.6; if (s.ik) try { bkcore.Audio.play('boost') } catch (e) { } }
    else if (item === 'reparatie') s.ctrl.shield = s.ctrl.maxShield
    else if (item === 'schild') {
      s.effect.schild = t + H.POWERUPS.schild.duur
      if (!s.bol) { s.bol = voeg(new THREE.Mesh(schildGeo, new THREE.MeshBasicMaterial({ color: 0x8be9ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending }))) }
      s.bol.visible = true
    } else if (item === 'raket') {
      // naar het eerste schip vóór je (binnen het bereik); anders vliegt hij gewoon vooruit
      const mijn = afstandVan(s)
      let doel = null, dd = Infinity
      for (const o of schepen) { if (o === s || o.binnen != null || o.kapot) continue; const d = afstandVan(o) - mijn; if (d > 0 && d < H.POWERUPS.raket.bereik / 40 && d < dd) { dd = d; doel = o } }
      const mesh = voeg(new THREE.Mesh(raketGeo, new THREE.MeshBasicMaterial({ color: 0xffa040 })))
      raketten.push({ van: s, doel, pos: mijn + 1, mesh, tot: t + 4000, baan: s.baan || 0 }); afgevuurd++
    } else if (item === 'mijn') {
      const p = s.ctrl.dummy.position
      const mesh = voeg(new THREE.Mesh(mijnGeo, new THREE.MeshBasicMaterial({ color: 0xff3355 })))
      zet(mesh, p.x, p.y + 3, p.z)
      mijnen.push({ van: s, mesh, x: p.x, z: p.z, vanaf: t + 800, tot: t + H.POWERUPS.mijn.duur })
      if (vrienden.length && (s.ik || stuurComputers)) opStuur({ t: 'mijn', van: s.ik ? undefined : s.id, x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z) })
    } else if (item === 'storing') {
      const mijn = afstandVan(s)
      for (const o of schepen) if (o !== s && Math.abs(afstandVan(o) - mijn) * 40 < H.POWERUPS.storing.bereik && !beschermd(o)) {
        if (o.vriend) { raak(o, 'storing'); continue }
        o.effect.storing = t + H.POWERUPS.storing.duur
        if (o.ik) opGeraakt('storing')
      }
    }
    if (s.ik) opMelding(H.POWERUPS[item].icoon)
  }

  // ——— de computer: sturen over de lijn ———
  function stuurComputer(s, dt) {
    const c = s.ctrl, a = c.auto, p = c.dummy.position
    if (!c.active) { a.gas = false; a.steer = 0; a.left = a.right = false; c.key.backward = false; return }
    const gestoord = s.effect.storing > klok()
    s.denk -= dt
    if (s.denk <= 0) { s.denk = 30 + 60 * toeval(); s.ruis = (toeval() - 0.5) * 2 * nv.slordig }
    // hoe hard mag het: kijk vooruit naar de scherpste bocht (met de luchtrem draai je het snelst)
    const draai = c.angularSpeed + c.airAngularSpeed, bochtTempo = nv.bocht || 0.9
    // elastiek: ver vóór jou wat zachter, ver achter jou wat harder (niet met de groep: daar rijden meer mensen)
    let doelTempo = c.maxSpeed * (s.ik || vrienden.length ? 1 : H.elastiek(afstandVan(s) - afstandVan(ikSchip), nv.elastiek))
    for (let k = 1; k <= 12; k++) doelTempo = Math.min(doelTempo, STRAAL[(s.index + k) % N] * draai * bochtTempo + k * 0.06)
    // sturen naar een punt een stukje vooruit (op je eigen baantje, in een bocht dichter naar het midden)
    const vooruit = 1 + Math.round(c.speed * 0.3)
    const i = (s.index + vooruit) % N, [zx, zz] = H.zijkant(LIJN, i), breed = Math.max(0, LIJN[i][3] - 22)
    const baan = Math.max(-breed, Math.min(breed, s.baan * Math.min(1, STRAAL[i] / 900)))
    const fout = H.stuurFout(yawVan(c), p.x, p.z, LIJN[i][0] + zx * baan, LIJN[i][2] + zz * baan) + s.ruis * 0.25
    a.steer = Math.max(-1, Math.min(1, -fout * 3.5)) * (gestoord ? 0.4 : 1)
    const scherp = STRAAL[(s.index + 2) % N] * c.angularSpeed < c.speed * 0.95 && Math.abs(fout) > 0.06
    a.left = scherp && fout > 0
    a.right = scherp && fout < 0
    a.gas = c.speed < doelTempo
    c.key.backward = c.speed > doelTempo + 0.35
    // power-ups slim gebruiken (een makkelijke computer wacht vaak te lang of doet het op een raar moment)
    if (!s.ik && s.item && toeval() < 0.02 * nv.slim * dt + 0.002 * dt) {
      const mijn = afstandVan(s), voor = schepen.some(o => o !== s && afstandVan(o) - mijn > 0 && afstandVan(o) - mijn < 50), achter = schepen.some(o => o !== s && mijn - afstandVan(o) > 0 && mijn - afstandVan(o) < 25)
      const goed = { raket: voor, mijn: achter, boost: !scherp, schild: true, reparatie: c.shield < 0.6, storing: voor || achter }[s.item]
      if (goed || toeval() > nv.slim) gebruikItem(s)
    }
  }
  function stuurAutomaat(s, dt) {   // voor de test: ook jouw schip rijdt vanzelf, zonder fouten
    if (!speler.auto) speler.auto = { steer: 0, gas: false, left: false, right: false }
    s.ruis = 0; s.denk = 1e9; s.baan = 0
    stuurComputer(s, dt)
  }

  // ——— elk beeld ———
  function update(dt) {
    const t = klok()
    for (const s of schepen) {
      const c = s.ctrl
      if (s.bord) s.bord.visible = s.mesh.visible && !s.kapot   // het naambordje met het schip mee (kapot: weg)
      if (s.vriend) { volgVriend(s, dt); if (s.bord) s.bord.visible = s.mesh.visible; continue }
      if (!s.ik) {
        // (stil na een ontploffing: hexgl-herstart.js zet hem straks terug; ook als jij net omplofte rijden ze door)
        c.active = s.binnen == null && !s.kapot && (speler.active || !!(herstart && herstart.bezig(speler))) && !(herstart && herstart.bezig(c))
        if (s.binnen != null && !s.kapot) { c.auto.gas = false }
        stuurComputer(s, dt)
        c.update(dt)
        if (c.destroyed && !s.kapot) { s.kapot = true; opMelding('💥 ' + s.naam); if (stuurComputers) opStuur({ t: 'kapot', van: s.id }) }
      } else if (automaat) stuurAutomaat(s, dt)
      // waar op de lijn
      const p = c.dummy.position, nieuw = H.dichtstbij(LIJN, p.x, p.z, s.index)
      s.ronde += H.rondeStap(s.index, nieuw, N); s.index = nieuw
      if (!s.ik && s.binnen == null && s.ronde >= rondes()) { s.binnen = t; opMelding('🏁 ' + s.naam); if (stuurComputers) opStuur({ t: 'binnen', van: s.id, ms: t }) }
      // blokken oppakken
      if (powerups && !s.item && s.binnen == null) for (const b of blokken) {
        if (b.terug > t) continue
        const dx = b.plat.x - p.x, dz = b.plat.z - p.z
        if (dx * dx + dz * dz < 15 * 15) {
          b.terug = t + 4000; b.mesh.visible = false
          const volgorde = H.rangorde(schepen.map(o => ({ id: o.id, afstand: afstandVan(o), binnen: o.binnen, kapot: o.kapot })))
          s.item = H.kiesPowerup(toeval, volgorde.indexOf(s.id) + 1, schepen.length)
          if (s.ik) opPowerup(s.item)
          break
        }
      }
      // effecten
      if (s.bol) { s.bol.visible = beschermd(s); if (s.bol.visible) zet(s.bol, p.x, p.y + 1, p.z) }
      if (s.effect.storing > t) c.speed = Math.min(c.speed, c.maxSpeed * 0.8)
    }
    for (const b of blokken) { if (!b.mesh.visible && b.terug <= t) b.mesh.visible = true; b.mesh.rotation.y += 0.04 * dt; b.mesh.rotation.x += 0.025 * dt }
    // uitschakelrace: heeft de eerste een ronde af, dan valt de laatste af
    if (uitschakel) {
      const mee = schepen.filter(o => !o.uit)
      const eerste = Math.max(...mee.map(o => o.ronde))
      if (mee.length > 1 && eerste > uitGeteld) {
        uitGeteld = eerste
        const id = H.uitschakelLaatste(mee.map(o => ({ id: o.id, ver: afstandVan(o) }))), weg = schepen.find(o => o.id === id)
        weg.uit = mee.length; weg.kapot = true
        if (!weg.ik) { weg.ctrl.active = false; toon(weg.mesh, false); if (weg.bord) weg.bord.visible = false; if (herstart) herstart.los(weg.ctrl) }
        opUit(weg, mee.length)   // mee.length = zijn plaats
      }
    }
    // raketten vliegen over de lijn naar hun doel
    for (let k = raketten.length - 1; k >= 0; k--) {
      const r = raketten[k]
      r.pos += 0.55 * dt
      const doelAf = r.doel ? afstandVan(r.doel) : Infinity
      if (r.doel && r.pos >= doelAf) { raak(r.doel, 'raket'); r.tot = 0 }
      if (r.tot <= t) { scene.remove(r.mesh); raketten.splice(k, 1); continue }
      const i = Math.floor(r.pos) % N, f = r.pos % 1, a = LIJN[i], b = LIJN[(i + 1) % N], [zx, zz] = H.zijkant(LIJN, i)
      zet(r.mesh, a[0] + (b[0] - a[0]) * f + zx * r.baan, a[1] + (b[1] - a[1]) * f + 6 + (a[4] || 0) * r.baan, a[2] + (b[2] - a[2]) * f + zz * r.baan)
      r.mesh.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2])
    }
    for (let k = mijnen.length - 1; k >= 0; k--) {
      const m = mijnen[k]
      let weg = m.tot <= t
      if (!weg && m.vanaf <= t) for (const s of schepen) {
        if (s.vriend) continue   // die rekent zijn eigen telefoon
        const p = s.ctrl.dummy.position, dx = m.x - p.x, dz = m.z - p.z
        if (dx * dx + dz * dz < 12 * 12) { raak(s, 'mijn'); weg = true; break }
      }
      if (weg) { scene.remove(m.mesh); mijnen.splice(k, 1) }
    }
  }

  // het schip van de vriend schuift vloeiend naar zijn laatst ontvangen plek
  function volgVriend(s, dt) {
    const d = s.doel; if (!d || s.binnen != null || s.kapot) { toon(s.mesh, false); return }   // binnen of kapot: van de baan
    toon(s.mesh, true)
    const f = Math.min(1, 0.5 * dt)
    const p = s.ctrl.dummy.position
    if (Math.hypot(d.x - p.x, d.z - p.z) > 120) p.set(d.x, d.y, d.z)   // over het plafond van een buis: op de kaart een sprong naar de andere kant
    p.x += (d.x - p.x) * f; p.y += (d.y - p.y) * f; p.z += (d.z - p.z) * f
    s.draai.slerpSelf(d.q, f); buigMee(vormen, s.mesh, p, s.draai)
    if (s.bol) { s.bol.visible = s.effect.schild > klok(); if (s.bol.visible) s.bol.position.copy(s.mesh.position) }
  }
  function ontvang(m) {
    if (!m || typeof m !== 'object') return
    const t = klok()
    if (m.t === 'raak' || m.t === 'storing') {   // voor mij, of voor een computerschip dat ik rijd
      const doel = m.naar == null || m.naar === 'vriend' ? ikSchip : schepen.find(o => !o.vriend && (o.id === String(m.naar) || (o.ik && mijnId === String(m.naar))))
      if (!doel) return
      if (m.t === 'storing') { if (!beschermd(doel)) { doel.effect.storing = t + H.POWERUPS.storing.duur; if (doel.ik) opGeraakt('storing') } }
      else raak(doel, m.door === 'mijn' ? 'mijn' : 'raket')
      return
    }
    const s = m.van != null ? vriendVan(String(m.van)) : schepen.find(o => o.vriend); if (!s) return
    if (m.t === 's' && [m.x, m.y, m.z, m.a, m.b, m.c, m.d].every(Number.isFinite)) {
      const eerst = !s.doel
      s.doel = { x: m.x, y: m.y, z: m.z, q: new THREE.Quaternion(m.a, m.b, m.c, m.d) }
      if (eerst) { s.ctrl.dummy.position.set(m.x, m.y, m.z); s.draai.copy(s.doel.q); buigMee(vormen, s.mesh, s.ctrl.dummy.position, s.draai) }
      if (Number.isInteger(m.i) && m.i >= 0 && m.i < N) s.index = m.i
      if (Number.isInteger(m.r)) s.ronde = m.r
      s.effect.schild = m.sch ? t + 400 : 0
      if (m.sch && !s.bol) s.bol = voeg(new THREE.Mesh(schildGeo, new THREE.MeshBasicMaterial({ color: 0x8be9ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending })))
    } else if (m.t === 'mijn' && [m.x, m.y, m.z].every(Number.isFinite)) {
      const mesh = voeg(new THREE.Mesh(mijnGeo, new THREE.MeshBasicMaterial({ color: 0xff3355 })))
      zet(mesh, m.x, m.y + 3, m.z)
      mijnen.push({ van: s, mesh, x: m.x, z: m.z, vanaf: t, tot: t + H.POWERUPS.mijn.duur })
    } else if (m.t === 'binnen' && Number.isFinite(m.ms)) { s.binnen = m.ms; opMelding('🏁 ' + s.naam) }
    else if (m.t === 'kapot') { s.kapot = true; opMelding('💥 ' + s.naam) }
    else if (m.t === 'boem') { if (herstart && s.mesh) herstart.boem(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z); opMelding('💥 ' + s.naam) }
  }
  // de gastheer: de plek van zijn computerschepen voor de anderen
  function computerBerichten() {
    const r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4
    return schepen.filter(s => !s.ik && !s.vriend).map(s => { const p = s.ctrl.dummy.position, q = s.ctrl.dummy.quaternion
      return { t: 's', van: s.id, x: r1(p.x), y: r1(p.y), z: r1(p.z), a: r4(q.x), b: r4(q.y), c: r4(q.z), d: r4(q.w), i: s.index, r: s.ronde, sch: beschermd(s) ? 1 : 0 } })
  }
  function standBericht() {
    const p = speler.dummy.position, q = speler.dummy.quaternion, r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4
    return { t: 's', x: r1(p.x), y: r1(p.y), z: r1(p.z), a: r4(q.x), b: r4(q.y), c: r4(q.z), d: r4(q.w), i: ikSchip.index, r: ikSchip.ronde, sch: beschermd(ikSchip) ? 1 : 0 }
  }
  function startPlek(k) {   // het startrooster: om je heen (H.STARTROOSTER); met de groep vóór de spelers, twee naast elkaar
    const sp = track.spawn
    if (!vrienden.length && k < H.STARTROOSTER.length) { const [x, z] = H.STARTROOSTER[k]; return new THREE.Vector3(sp.x + x, sp.y, sp.z + z) }
    const rij = 1 + Math.floor(k / 2), kant = k % 2 ? -1 : 1
    return new THREE.Vector3(sp.x + kant * 14, sp.y, sp.z + rij * 30)
  }
  let uitGeteld = 0   // uitschakelrace: na hoeveel rondes van de eerste er al iemand af is
  function reset() {
    const t = klok(); ikGebruikt = 0; uitGeteld = 0
    if (herstart) herstart.reset()
    for (const r of raketten) scene.remove(r.mesh)
    for (const m of mijnen) scene.remove(m.mesh)
    raketten.length = 0; mijnen.length = 0
    for (const b of blokken) { b.terug = 0; b.mesh.visible = true }
    schepen.forEach((s, k) => {
      s.ronde = 0; s.binnen = null; s.kapot = false; s.uit = 0; s.item = null; s.effect = {}
      if (s.mesh && !s.vriend) toon(s.mesh, true)
      if (herstart && !s.ik && !s.vriend) herstart.koppel(s.ctrl)
      if (s.bol) s.bol.visible = false
      if (s.vriend) { s.doel = null; s.index = 0; s.ronde = 0; toon(s.mesh, false); return }
      if (s.ik && ikOpzij) s.ctrl.dummy.position.x += ikOpzij   // met de groep: niet allemaal op dezelfde plek
      if (!s.ik) {
        s.ctrl.reset(startPlek(k - 1), track.spawnRotation)
        s.ctrl.active = false
      }
      s.index = H.dichtstbij(LIJN, s.ctrl.dummy.position.x, s.ctrl.dummy.position.z)
      if (s.index > N / 2) s.ronde = -1   // wie net vóór de streep begint, moet er eerst nog overheen
    })
    opPowerup(null); void t
  }
  function stand() {
    const volgorde = H.rangorde(schepen.map(o => ({ id: o.id, afstand: afstandVan(o), binnen: o.binnen, kapot: o.kapot })))
    return volgorde.map(id => { const s = schepen.find(o => o.id === id); return { id, naam: s.naam, kleur: s.kleur, afstand: afstandVan(s), binnen: s.binnen, kapot: s.kapot, ik: s.ik } })
  }
  function uitslag(ms, kapot = false) {
    ikSchip.binnen = kapot ? null : ms; ikSchip.kapot = kapot
    // wie nog niet binnen is: geschat met zijn snelheid tot nu toe
    for (const s of schepen) if (!s.ik && !s.vriend && s.binnen == null && !s.kapot) {
      const af = Math.max(1, afstandVan(s)), over = rondes() * N - af
      s.geschat = true
      s.binnen = Math.max(ms + 100, klok() + over * (klok() / af))
      if (stuurComputers) opStuur({ t: 'binnen', van: s.id, ms: Math.round(s.binnen) })   // met de groep: de anderen horen het ook
    }
    return stand().map(r => ({ ...r, geschat: !!(schepen.find(o => o.id === r.id) || {}).geschat }))
  }
  function stop() {
    hexGL.extra = null
    for (const m of objecten) scene.remove(m)
    for (const r of raketten) scene.remove(r.mesh)
    for (const m of mijnen) scene.remove(m.mesh)
    for (const s of schepen) if (!s.ik && !s.vriend) { try { s.ctrl.release() } catch (e) { } }
    speler.auto = null
  }

  reset()
  return {
    update, reset, stand, uitslag, uitGeteld: () => uitGeteld, stop, schepen, LENGTE, ontvang, standBericht, computerBerichten,
    vriendKlaar: () => schepen.filter(s => s.vriend).every(s => s.binnen != null || s.kapot),
    gebruik: () => gebruikItem(ikSchip),
    item: () => ikSchip.item,
    geefItem: item => { ikSchip.item = item; opPowerup(item) },   // voor de test
    gebruikt: () => ikGebruikt,
    projectielen: () => ({ raketten: raketten.length, afgevuurd, mijnen: mijnen.length, blokken: blokken.length }),
    plaats: () => stand().findIndex(r => r.ik) + 1,
    automaat(aan) { automaat = !!aan; if (!aan) speler.auto = null },
  }
}
