// hexgl-spook.js (25 dec 2026, Marcel) - het spookschip in HexGL 🏁: je rit opnemen, en een opgenomen rit (je eigen
// beste, of die van een vriend) als doorzichtig schip laten meerijden. De rekenregels (inpakken, uitpakken, tussen
// twee punten in) staan in hexgl.js (pakSpook, leesSpook, spookOp).
//
//   const opnemer = maakOpnemer(hexGL)   elk beeld opnemer.update(); na de finish opnemer.rit(ms, rondes, klasse)
//   const spook = maakSpookSchip(hexGL, spook, { naam, kleur })   elk beeld spook.update(); spook.stop()
// Beide rekenen met de tijd sinds Go! (raceKlok), dus ze lopen gelijk, ook met de pauze en met hexGL.versnel.
import * as H from './hexgl.js?v=1'
import { raceKlok, maakBordje, buigMee } from './hexgl-race.js?v=1'
import { BAAN, vormenVan } from './hexgl-banen.js?v=1'

export function maakOpnemer(hexGL) {
  const punten = []
  const schip = () => hexGL.components.shipControls
  function update() {
    const g = hexGL.gameplay; if (!g || g.step !== 4) return   // alleen tijdens de race
    const t = raceKlok(hexGL), c = schip(); if (!c) return
    while (punten.length * H.SPOOK_STAP <= t && punten.length < H.SPOOK_MAX) {
      const p = c.dummy.position, q = c.dummy.quaternion
      punten.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w])
    }
  }
  return {
    update,
    reset() { punten.length = 0 },
    aantal: () => punten.length,
    rit: (ms, rondes, klasse) => H.leesSpook(H.pakSpook({ ms, rondes, klasse, punten })),   // zoals hij bewaard wordt
    tekst: (ms, rondes, klasse) => H.pakSpook({ ms, rondes, klasse, punten }),
  }
}

export function maakSpookSchip(hexGL, spook, { naam = '', kleur = 0xc084fc } = {}) {
  const scene = hexGL.manager.get('game').scene, lib = hexGL.track.lib
  const mat = new THREE.MeshBasicMaterial({ map: lib.get('textures', 'ship.feisar.diffuse'), color: kleur, transparent: true, opacity: 0.45, depthWrite: false })
  const mesh = new THREE.Mesh(lib.get('geometries', 'ship.feisar'), mat)
  mesh.useQuaternion = true
  scene.add(mesh)
  const vormen = vormenVan(BAAN.id), plat = new THREE.Vector3(), draai = new THREE.Quaternion()
  const bord = maakBordje(mesh, '👻 ' + naam, kleur)
  function update() {
    const g = hexGL.gameplay
    // voor Go! staat het spook op de start; na zijn finish is het weg
    const t = !g ? 0 : g.step === 4 || g.step === 100 ? raceKlok(hexGL) : 0
    const p = H.spookOp(spook, t)
    mesh.visible = !!p; if (bord) bord.visible = !!p
    if (!p) return
    // op de brede banen op de hoogte van de baan van nu (29 dec 2026: die kregen schuine bochten, een sprong en een tunnel)
    const s = hexGL.components.shipControls, k = s && s.heightMap
    const y = k && k.zacht ? k.getPixelFBilinear(k.pixels.width / 2 + p[0] * s.heightPixelRatio, k.pixels.height / 2 + p[2] * s.heightPixelRatio) / s.heightScale + s.heightBias : 1e9
    plat.set(p[0], y < 16000 ? y : p[1], p[2]); draai.set(p[3], p[4], p[5], p[6])
    buigMee(vormen, mesh, plat, draai)   // in een looping of buis: op de goede plek (hexgl-vormen.js)
  }
  update()
  return {
    update, mesh, spook,
    stop() { scene.remove(mesh) },
  }
}
