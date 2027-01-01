// De kaart: een klein rond kaartje dat meedraait, en een grote kaart van alles wat je hebt ontdekt.
import { STUK, stukNr, sleutel } from './wereld.js?v=1'
import { dorpenRond, dorpVak } from './dorpen.js?v=1'

const $ = id => document.getElementById(id), THUIS = { x: -1, z: 0 }
export function maakKaart({ wereld, lopen, meld, geluid, naar }) {
  const gezien = new Set(), ontdekt = new Set(); let zoom = 1, vuil = true, midden = null, klok = 0, laatst = '', bewaarOver = 0, BEWAAR = 'fibro_timbertopplekaart_stand'
const lees = () => { gezien.clear(); ontdekt.clear(); laatst = ''; try { const k = JSON.parse(localStorage.getItem(BEWAAR)); if (k) { (k.g || []).forEach(s => gezien.add(s)); (k.d || []).forEach(s => ontdekt.add(s)) } } catch { /* nog niets ontdekt */ } }; lees()
  const schrijf = () => { try { localStorage.setItem(BEWAAR, JSON.stringify({ g: [...gezien].slice(-9000), d: [...ontdekt] })) } catch { /* dan niet */ } }
  const klein = $('kaartje'), ck = klein.getContext('2d'), N = 132, vel = document.createElement('canvas'); vel.width = vel.height = N; const cv = vel.getContext('2d'), beeld = cv.createImageData(N, N), px = new Uint32Array(beeld.data.buffer)
  const waar = () => { const r = lopen.rit(); return r ? r.p : lopen.ik().p }
  function pijl(c, x, y, hoek, kleur, g = 7) { c.save(); c.translate(x, y); c.rotate(hoek); c.beginPath(); c.moveTo(0, -g); c.lineTo(g * 0.72, g * 0.8); c.lineTo(0, g * 0.35); c.lineTo(-g * 0.72, g * 0.8); c.closePath(); c.fillStyle = kleur; c.fill(); c.lineWidth = 2; c.strokeStyle = '#46280f'; c.stroke(); c.restore() }
  function teken(c, x, y, wat, g = 1) {   // huisje, dorp, vraagteken, voertuig
    c.save(); c.translate(x, y); c.scale(g, g); c.lineWidth = 2; c.strokeStyle = '#46280f'; c.lineJoin = 'round'
    if (wat === 'kasteel') { c.beginPath(); for (const [i, [a, b]] of [[-8, 7], [-8, -7], [-5, -7], [-5, -4], [-2, -4], [-2, -7], [2, -7], [2, -4], [5, -4], [5, -7], [8, -7], [8, 7]].entries()) i ? c.lineTo(a, b) : c.moveTo(a, b); c.closePath(); c.fillStyle = '#a9adb3'; c.fill(); c.stroke() }
    if (wat === 'thuis' || wat === 'dorp') { c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -8); c.lineTo(7, 0); c.lineTo(5, 0); c.lineTo(5, 7); c.lineTo(-5, 7); c.lineTo(-5, 0); c.closePath(); c.fillStyle = wat === 'thuis' ? '#c4423a' : '#e6b833'; c.fill(); c.stroke() }
    else if (wat === '?') { c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fillStyle = '#fff3dc'; c.fill(); c.stroke(); c.fillStyle = '#46280f'; c.font = '700 13px "Fredoka",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1) }
    else { c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fillStyle = wat; c.fill(); c.stroke() }
    c.restore()
  }
  const VOERTUIG = { auto: '#3a73ad', boot: '#f6e3c2', vlieg: '#c4423a' }
  function velVullen(p) {
    midden = [Math.floor(p.x), Math.floor(p.z)]; const x0 = midden[0] - N / 2, z0 = midden[1] - N / 2
    for (let a = stukNr(x0); a <= stukNr(x0 + N - 1); a++) for (let b = stukNr(z0); b <= stukNr(z0 + N - 1); b++) { const t = wereld.tegels.get(sleutel(a, b)); for (let i = 0; i < STUK; i++) for (let k = 0; k < STUK; k++) { const x = a * STUK + i - x0, z = b * STUK + k - z0; if (x >= 0 && z >= 0 && x < N && z < N) px[z * N + x] = t ? t[k * STUK + i] : 0xffb9d6e2 } }
    cv.putImageData(beeld, 0, 0)
  }
  function kleinTekenen() {
    const p = waar(), yaw = lopen.S.aan ? lopen.S.yaw : Math.PI, b = klein.width, m = b / 2, S = b / 104
    if (vuil || wereld.veranderd || !midden || Math.hypot(p.x - midden[0], p.z - midden[1]) > 5) { velVullen(p); vuil = wereld.veranderd = false }
    ck.clearRect(0, 0, b, b); ck.save(); ck.beginPath(); ck.arc(m, m, m - 4, 0, 7); ck.clip(); ck.translate(m, m); ck.rotate(yaw - Math.PI); ck.scale(S, S); ck.imageSmoothingEnabled = false; ck.drawImage(vel, midden[0] - N / 2 - p.x, midden[1] - N / 2 - p.z); ck.restore()
    const punt = (x, z, wat, g) => { const dx = x - p.x, dz = z - p.z, h = yaw - Math.PI, c = Math.cos(h), s = Math.sin(h); let a = (dx * c - dz * s) * S, e = (dx * s + dz * c) * S; const l = Math.hypot(a, e), r = m - 17; if (l > r) { a *= r / l; e *= r / l } teken(ck, m + a, m + e, wat, g) }
    for (const v of lopen.voertuigen) if (!v.afwezig && v !== lopen.rit() && Math.hypot(v.p.x - p.x, v.p.z - p.z) < 48) punt(v.p.x, v.p.z, VOERTUIG[v.naam], 1.2)
    for (const d of dorpenRond(p.x, p.z, 330)) punt(d.x, d.z, ontdekt.has(d.id) ? d.kasteel ? 'kasteel' : 'dorp' : '?', 1.35)
    punt(THUIS.x, THUIS.z, 'thuis', 1.35); pijl(ck, m, m, 0, '#fff', 11)
    ck.lineWidth = 7; ck.strokeStyle = '#deb67d'; ck.beginPath(); ck.arc(m, m, m - 4, 0, 7); ck.stroke(); ck.lineWidth = 2; ck.strokeStyle = '#8a5f3a'; ck.beginPath(); ck.arc(m, m, m - 8, 0, 7); ck.stroke()
    const h = yaw - Math.PI, nx = m + Math.sin(h) * (m - 12), ny = m - Math.cos(h) * (m - 12); ck.beginPath(); ck.arc(nx, ny, 11, 0, 7); ck.fillStyle = '#c4423a'; ck.fill(); ck.fillStyle = '#fff'; ck.font = '700 16px "Fredoka",system-ui'; ck.textAlign = 'center'; ck.textBaseline = 'middle'; ck.fillText('N', nx, ny + 1)
  }
  // ---- de grote kaart
  const groot = $('grotekaart'), cg = groot.getContext('2d'); let open = false, schuif = [0, 0], taak = 0
  function grootTekenen() {
    const B = groot.width, p = waar(), mx = p.x + schuif[0], mz = p.z + schuif[1], half = B / 2 * zoom, deel = Math.round(STUK / zoom); const nr = ++taak
    cg.fillStyle = '#d8bd90'; cg.fillRect(0, 0, B, B); cg.strokeStyle = '#c9ab7a'; cg.lineWidth = 1; for (let i = 0; i < B; i += 40) { cg.beginPath(); cg.moveTo(i, 0); cg.lineTo(i, B); cg.moveTo(0, i); cg.lineTo(B, i); cg.stroke() }
    const op = (x, z) => [(x - mx) / zoom + B / 2, (z - mz) / zoom + B / 2], rij = []
    for (let a = stukNr(mx - half); a <= stukNr(mx + half); a++) for (let b = stukNr(mz - half); b <= stukNr(mz + half); b++) if (gezien.has(sleutel(a, b))) rij.push([a, b])
    const stap = Math.max(1, zoom), img = cg.createImageData(deel, deel), ip = new Uint32Array(img.data.buffer)
    const punten = () => {
      cg.font = '700 14px "Fredoka",system-ui'; cg.textAlign = 'center'
      for (const d of dorpenRond(mx, mz, half * 1.5)) { const [x, y] = op(d.x, d.z), k = ontdekt.has(d.id); if (!k && Math.hypot(d.x - p.x, d.z - p.z) > 420 && !gezien.has(sleutel(stukNr(d.x), stukNr(d.z)))) continue; teken(cg, x, y, k ? d.kasteel ? 'kasteel' : 'dorp' : '?', 1.2); if (k) { cg.lineWidth = 4; cg.strokeStyle = '#fff3dc'; cg.strokeText(d.naam, x, y + 24); cg.fillStyle = '#46280f'; cg.fillText(d.naam, x, y + 24) } }
      teken(cg, ...op(THUIS.x, THUIS.z), 'thuis', 1.4); for (const v of lopen.voertuigen) if (!v.afwezig && v !== lopen.rit()) teken(cg, ...op(v.p.x, v.p.z), VOERTUIG[v.naam], 1.2); pijl(cg, ...op(p.x, p.z), Math.PI - lopen.S.yaw, '#fff', 11)
    }
    (function verder() {
      if (nr !== taak || !open) return; const t0 = performance.now()
      while (rij.length && performance.now() - t0 < 12) { const [a, b] = rij.pop(); let t = wereld.tegels.get(sleutel(a, b)); if (!t) { wereld.stuk(a, b); t = wereld.tegels.get(sleutel(a, b)) } for (let i = 0; i < deel; i++) for (let k = 0; k < deel; k++) ip[k * deel + i] = t[Math.min(19, k * stap | 0) * STUK + Math.min(19, i * stap | 0)]; const [x, y] = op(a * STUK, b * STUK); cg.putImageData(img, Math.round(x), Math.round(y)) }
      if (rij.length) setTimeout(verder, 0); else punten()
    })()
  }
  function lijst() {
    const p = waar(), r = [...ontdekt].map(s => dorpVak(...s.split(',').map(Number))).filter(Boolean).map(d => [Math.hypot(d.x - p.x, d.z - p.z), d]).sort((a, b) => a[0] - b[0]), e = $('plekken'); e.textContent = ''
    const knop = (tekst, f) => { const b = document.createElement('button'); b.textContent = tekst; b.addEventListener('click', () => { if (naar(...f)) sluit() }); e.append(b) }
    knop('Naar huis', [-1.2, 6.3, 'je bouwplaats']); for (const [, d] of r.slice(0, 12)) knop('Naar ' + d.naam, [d.x + (d.kasteel ? 0.5 : 3.5), d.z + (d.kasteel ? 24 : 3.5), d.naam])
    $('kaarttekst').textContent = r.length ? `Ontdekt: ${r.length} ${r.length === 1 ? 'plek' : 'plekken'}` : 'Nog niets ontdekt. Naar het westen ligt een dorp, naar het zuidoosten een kasteel.'
  }
  const sluit = () => { open = false; $('kaartvenster').close() }
  klein.addEventListener('click', () => { if (document.pointerLockElement) document.exitPointerLock(); open = true; schuif = [0, 0]; $('kaartvenster').showModal(); $('kaartvenster').scrollTop = 0; lijst(); grootTekenen() })
  $('kaartdicht').addEventListener('click', sluit); $('kaartvenster').addEventListener('close', () => { open = false })
  $('kaartin').addEventListener('click', () => { zoom = Math.max(1, zoom / 2); grootTekenen() }); $('kaartuit').addEventListener('click', () => { zoom = Math.min(10, zoom * 2); if (zoom === 8) zoom = 10; grootTekenen() })
  let sleep = null; groot.addEventListener('pointerdown', e => { sleep = [e.clientX, e.clientY]; groot.setPointerCapture(e.pointerId) }); groot.addEventListener('pointermove', e => { if (!sleep) return; const k = groot.width / groot.clientWidth * zoom; schuif[0] -= (e.clientX - sleep[0]) * k; schuif[1] -= (e.clientY - sleep[1]) * k; sleep = [e.clientX, e.clientY]; grootTekenen() }); for (const n of ['pointerup', 'pointercancel']) groot.addEventListener(n, () => { sleep = null })
  const api = {
    wereld(m) { BEWAAR = m === 'omvallen' ? 'fibro_timbertopplekaart_voortgang' : 'fibro_timbertopplekaart_stand'; lees() },
    gezien, ontdekt, toon: () => klein.click(),
    stap(dt) {
      klok -= dt; if (klok > 0) return; klok = 0.1; const p = waar(), a = stukNr(p.x), b = stukNr(p.z)
      if (a + ',' + b !== laatst) { laatst = a + ',' + b; let n = 0; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const s = sleutel(a + i, b + k); if (!gezien.has(s)) { gezien.add(s); n++ } } if (n) bewaarOver = 20; vuil = true }
      for (const d of dorpenRond(p.x, p.z, 32)) if (!ontdekt.has(d.id)) { ontdekt.add(d.id); schrijf(); api.naOntdekt?.(); geluid('klaar'); meld(`Je hebt ${d.naam} ontdekt!`) }
      if (bewaarOver && --bewaarOver === 0) schrijf()
      kleinTekenen()
    },
  }
  return api
}
