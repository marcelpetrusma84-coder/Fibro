// Rondkijken: slepen = draaien, twee vingers of rechtermuisknop = schuiven, knijpen of scrollen = dichterbij.
import * as THREE from '../lib/three.module.js?v=1'
import { OrbitControls } from '../lib/OrbitControls.js?v=1'

export function maakCamera(doek) {
  const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 220), kijk = new OrbitControls(camera, doek)
  kijk.enableDamping = true; kijk.dampingFactor = 0.12; kijk.minDistance = 5; kijk.maxDistance = 48
  kijk.maxPolarAngle = 1.5; kijk.minPolarAngle = 0.15; kijk.rotateSpeed = 0.75
  kijk.addEventListener('change', () => { const t = kijk.target; const m = kijk.midden; t.x = Math.max(m.x - 30, Math.min(m.x + 30, t.x)); t.y = Math.max(0, Math.min(14, t.y)); t.z = Math.max(m.z - 30, Math.min(m.z + 30, t.z)) })
  kijk.midden = { x: 0, z: 0 }   // het midden waar je van bovenaf omheen kijkt
  let eerst = true
  return {
    camera, kijk,
    maat(b, h) {
      camera.aspect = b / h; camera.fov = eerst ? 38 : camera.fov + 0.001; camera.updateProjectionMatrix()
      if (eerst) { eerst = false; const ver = Math.min(44, Math.max(23, 15 / Math.min(1.15, b / h) + 7)); kijk.target.set(-1.2, 2.3, -0.6); camera.position.set(0.12, 0.4, 1).normalize().multiplyScalar(ver).add(kijk.target); kijk.update() }
    },
  }
}
