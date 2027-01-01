// Zoekt een plek waar het vliegtuig kan landen: 10 lang en 3 breed vlak, ruimte voor de vleugels, en vrij aan komen vliegen.
import { VORMEN } from './vormen.js?v=1'
import { BRUGGEN, STEIGER } from './bouwsels.js?v=1'

export function maakLandzoeker(wereld, blokken, voertuigen) {
  const B = 110, kaart = new Float32Array(B * B); let x0 = 0, z0 = 0   // de hoogtes rond het vliegtuig
  const op = (x, z) => x < x0 || z < z0 || x >= x0 + B || z >= z0 + B ? Infinity : kaart[(z - z0) * B + x - x0]
  function maakKaart(p) {
    x0 = Math.floor(p.x) - B / 2; z0 = Math.floor(p.z) - B / 2; for (let z = 0; z < B; z++) for (let x = 0; x < B; x++) kaart[z * B + x] = wereld.top(x0 + x, z0 + z)
    const dicht = (a, b, c, d, h) => { for (let x = Math.max(x0, Math.floor(a)); x <= Math.min(x0 + B - 1, Math.floor(b)); x++) for (let z = Math.max(z0, Math.floor(c)); z <= Math.min(z0 + B - 1, Math.floor(d)); z++) { const i = (z - z0) * B + x - x0; kaart[i] = Math.max(kaart[i], h) } }
    for (const b of blokken.lijst) { const r = Math.max(...VORMEN[b.vorm].maat) / 2; dicht(b.p.x - r, b.p.x + r - 0.01, b.p.z - r, b.p.z + r - 0.01, b.p.y + 0.51) }
    for (const { van, tot, z } of BRUGGEN) dicht(van, tot, z - 1.5, z + 1.49, 900); dicht(...STEIGER.x, ...STEIGER.z, 900)
    for (const v of voertuigen) if (v.naam !== 'vlieg') dicht(v.p.x - 1.7, v.p.x + 1.7, v.p.z - 1.7, v.p.z + 1.7, v.p.y + 1.91)
  }
  function goed(x, z, dx, dz, aanloop) {   // geeft de hoogte van de grond, of null
    const h = op(Math.floor(x), Math.floor(z)); if (h < -20 || h > 50 || h % 1) return null
    const bij = (a, s) => op(Math.floor(x + dx * a + dz * s), Math.floor(z + dz * a - dx * s))
    for (let a = 10; a >= 0; a--) { for (let s = -1; s <= 1; s += 0.5) if (bij(a, s) !== h) return null; if (bij(a, 2.2) > h || bij(a, -2.2) > h) return null }
    for (let a = 1; a <= aanloop; a++) for (const s of [0, 1.2, -1.2, 2.3, -2.3]) if (bij(-a, s) > h + Math.max(0, a * 0.33 - 0.35)) return null
    return h
  }
  return {
    zoek(p, yaw) {
      maakKaart(p); const fx = Math.sin(yaw), fz = Math.cos(yaw), richtingen = [[fx, fz]]; for (let i = 0; i < 8; i++) richtingen.push([Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)])
      let beste = null
      for (let x = Math.floor(p.x) - 20; x <= p.x + 20; x++) for (let z = Math.floor(p.z) - 20; z <= p.z + 20; z++) {
        const ax = x + 0.5 - p.x, az = z + 0.5 - p.z, voor = ax * fx + az * fz, d = Math.hypot(ax, az); if (d > 20 || d > 13 && voor < d * 0.75) continue   // dichtbij, of recht vooruit
        richtingen.forEach(([dx, dz], i) => {
          const kopt = dx * fx + dz * fz, zij = ax * fz - az * fx, recht = kopt > 0.95 && voor > 7 && Math.abs(zij) < 1.5; if (i === 0 && !recht) return
          const score = recht ? d * 0.5 : 18 + d + (1 - kopt) * 7; if (beste && score >= beste.score) return
          const aanloop = recht ? Math.min(20, Math.floor(d)) : 20
          const y = goed(x + 0.5, z + 0.5, dx, dz, aanloop); if (y !== null) beste = { x: x + 0.5, z: z + 0.5, y, dx, dz, aanloop: 28, score }
        })
      }
      if (beste) {   // hoe hoog moet hij blijven om onderweg geen boom of toren te raken?
        const ex = beste.x - beste.dx * beste.aanloop, ez = beste.z - beste.dz * beste.aanloop; let hoogst = beste.y + 5; const kijk = (a, b, r) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const h = op(Math.floor(a + x), Math.floor(b + z)); if (h < 50) hoogst = Math.max(hoogst, h) } }
        for (let t = 0; t <= 1; t += 0.1) kijk(p.x + (ex - p.x) * t, p.z + (ez - p.z) * t, 5); kijk(ex, ez, 7); beste.veilig = Math.min(19, hoogst + 1.9)
      }
      return beste
    },
  }
}
