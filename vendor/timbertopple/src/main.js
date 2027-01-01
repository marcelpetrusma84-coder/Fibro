// TimberTopple: alles starten, de knoppen en de spellus.
import { mist } from './taal.js?v=1'
import * as THREE from '../lib/three.module.js?v=1'
import { VORMEN, doos, rol } from './vormen.js?v=1'
import { KLEUREN, laadHout, houtmateriaal, Houtgroep, tijd, nacht } from './materialen.js?v=1'
import { maakNabeeld } from './nabeeld.js?v=1'
import { maakSfeer } from './sfeer.js?v=1'
import { Wereld } from './wereld.js?v=1'
import { maakNatuur, STAP, ZWAAR } from './natuurkunde.js?v=1'
import { Blokken, voorbeeld } from './blokken.js?v=1'
import { maakBouwen, stand } from './bouwen.js?v=1'
import { maakTokens } from './tokens.js?v=1'
import { maakCamera } from './camera.js?v=1'
import { maakTas } from './tas.js?v=1'
import { maakBeesten } from './beesten.js?v=1'
import { VEE, dierModel, DIEREN } from './dieren.js?v=1'
import { maakVijanden } from './vijanden.js?v=1'
import { maakBuit } from './buit.js?v=1'
import { vondst, KANT } from './spullen.js?v=1'
import { maakAutoModel, maakBootModel, maakVliegModel, samen } from './figuren.js?v=1'
import { maakKaart } from './kaart.js?v=1'
import { maakMolens } from './molens.js?v=1'
import { maakBouwsels } from './bouwsels.js?v=1'
import { maakLopen } from './lopen.js?v=1'
import { geluid, motor, bots, ontgrendel, stil, naGeluid } from './geluid.js?v=1'

const $ = id => document.getElementById(id), doek = $('doek'), BEWAAR = 'fibro_timbertopple_stand', BEWAAR_O = 'fibro_timbertopple_voortgang'   // zo gaan ze mee in de reservekopie (reservekopie.js)
// Berichten met Stekky (timbertopple-ui.js): dit spel draait daar in een venster. Los geopend werkt het ook.
const inStekky = parent !== window, zeg = b => { if (inStekky) parent.postMessage(b, location.origin) }; let pauze = false; document.body.classList.toggle('stekky', inStekky)
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches
const staat = { los: false, gereed: 'plaats', vorm: 'kubus', kleur: 'rood', draai: 0, kantel: 0, hand: null, tokens: 0, modus: 'bouwen', hoog: 3, ding: 'auto', begin: null }

async function start() {
  const beeld = new THREE.WebGLRenderer({ canvas: doek, antialias: true, powerPreference: 'high-performance' })
  // Telefoon: iets minder puntjes, minder ver kijken, en de schaduw van de wereld alleen opnieuw als er iets verandert.
  // Dat staat in drie standen. scherp = puntjes, zicht = hoe ver je kijkt, ver = vanaf waar we eenvoudiger tekenen, druk = hoeveel blokken tegelijk mogen bewegen.
  const STANDEN = {
    snel: { scherp: 1, mist: 20, zicht: 44, sprieten: 0, ver: 4, dieren: 14, mooi: 0, zweef: 0, licht: true, kaart: 1024, druk: 35, rust: 10 },
    normaal: { scherp: 1.6, mist: 30, zicht: 62, sprieten: 16, ver: 10, dieren: 24, mooi: 6, zweef: 50, licht: true, kaart: 2048, druk: 70, rust: 16 },
    mooi: { scherp: 2, mist: 42, zicht: 92, sprieten: 60, ver: 34, dieren: 40, mooi: 12, zweef: 140, licht: false, kaart: 2048, druk: 220, rust: 40 },
  }
  const keuze = { beeld: matchMedia('(pointer: coarse)').matches ? 'normaal' : 'mooi', teller: false }
  try { const k = JSON.parse(localStorage.getItem('fibro_timbertopple_beeld')); if (k && STANDEN[k.beeld]) Object.assign(keuze, { beeld: k.beeld, teller: !!k.teller, vijanden: k.vijanden !== false, trap: k.trap | 0 }) } catch { /* dan de gewone stand */ }
  // mooi = hoe fijn de donkere hoekjes zijn (0 = het beeld niet nabewerken), zweef = stuifmeel en vuurvliegjes
  let B = STANDEN[keuze.beeld], punten = Math.min(devicePixelRatio || 1, B.scherp)
  beeld.toneMapping = THREE.NeutralToneMapping; beeld.toneMappingExposure = 1.02
  beeld.shadowMap.enabled = true; beeld.shadowMap.type = THREE.PCFShadowMap; beeld.shadowMap.autoUpdate = false
  const scene = new THREE.Scene()
  const koepel = lucht(); scene.add(koepel); scene.fog = new THREE.Fog(0xdceaf0, B.mist, B.zicht); scene.environment = omgeving(beeld); scene.environmentIntensity = 0.62
  const zon = new THREE.DirectionalLight(0xffe9c8, 3.1); zon.position.set(-15, 26, 17); zon.target.position.set(-1, 0, -1); zon.castShadow = true
  zon.shadow.mapSize.set(B.kaart, B.kaart); Object.assign(zon.shadow.camera, { left: -23, right: 23, top: 22, bottom: -22, near: 1, far: 80 }); zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.035; zon.shadow.radius = 2.5
  const hemel = new THREE.HemisphereLight(0xcfe6ff, 0xb98a58, 0.75); scene.add(zon, zon.target, hemel)
  const wolken = maakWolken(scene), sterren = maakSterren(scene), nabeeld = maakNabeeld(beeld), sfeer = maakSfeer(scene, tijd)
  // ---- dag en nacht (alleen in Omvallen): f = hoe licht het is, a = hoe oranje de lucht is
  const KL = Object.fromEntries(Object.entries({ zonD: 0xffe9c8, zonN: 0x8fb0ff, laagD: 0xdceaf0, laagN: 0x2b3b60, hoogD: 0x7fb6e0, hoogN: 0x101a38, oranje: 0xf6a867, wolkD: 0xffffff, wolkN: 0x5a6a92 }).map(([k, v]) => [k, new THREE.Color(v)])); let lichtWas = -1
  const zachtjes = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
  function daglicht(uur) {
    const f = uur === null ? 1 : uur > 0.5 ? 1 - zachtjes((uur - 0.6) / 0.1) + zachtjes((uur - 0.95) / 0.05) * 0.5 : 0.5 + zachtjes(uur / 0.05) * 0.5, a = uur === null ? 0 : Math.max(0, 1 - Math.abs(uur - 0.645) / 0.06, uur > 0.5 ? 1 - Math.abs(uur - 1) / 0.05 : 1 - uur / 0.05), s = f * 1000 + a; if (Math.abs(s - lichtWas) < 2) return; lichtWas = s
    zon.intensity = 0.95 + 2.15 * f; zon.color.lerpColors(KL.zonN, KL.zonD, f).lerp(KL.oranje, a * 0.45); hemel.intensity = 0.62 + 0.13 * f; scene.environmentIntensity = 0.3 + 0.32 * f
    const u = koepel.material.uniforms; u.laag.value.lerpColors(KL.laagN, KL.laagD, f).lerp(KL.oranje, a * 0.6); u.hoog.value.lerpColors(KL.hoogN, KL.hoogD, f); u.nacht.value = nacht.value = nabeeld.nacht = Math.max(0, Math.min(1, 1.25 - f * 1.5)); u.avond.value = a; scene.fog.color.copy(u.laag.value); const w = wolken.children[0].material; w.color.lerpColors(KL.wolkN, KL.wolkD, f).lerp(KL.oranje, a * 0.3); w.emissiveIntensity = 0.28 * f; sterren.material.opacity = Math.max(0, 1 - f * 1.5); sterren.visible = f < 0.66; schaduw = true
  }

  await laadHout()
  const { camera, kijk, maat } = maakCamera(doek), materiaal = houtmateriaal()
  const wereld = new Wereld(scene, materiaal); wereld.rond({ x: 0, z: 0 }, 46, 99); const natuur = await maakNatuur(wereld), blokken = new Blokken(scene, natuur, materiaal)
  const snippers = maakSpaanders(scene, materiaal), spaanders = (p, n, k, h) => { if (rustig) return; snippers.gooi(p, n, k, h); if (h >= 0.5 && B.zweef) sfeer.stof(p, Math.min(9, 1 + n / 4), STOF.set(k[0]).lerp(WITTIG, 0.45).getHex(), Math.min(1.8, h), Math.min(1.5, 0.6 + h * 0.4)) }, STOF = new THREE.Color(), WITTIG = new THREE.Color(0xf3e6cf)
  let schaduw = true, meldKlok = 0
  const meld = (t, knop) => { const m = $('melding'); m.firstElementChild.textContent = t; const b = m.lastElementChild; b.hidden = !knop; if (knop) { b.textContent = knop[0]; b.onclick = () => { m.classList.remove('aan'); knop[1]() } } m.classList.add('aan'); clearTimeout(meldKlok); meldKlok = setTimeout(() => m.classList.remove('aan'), knop ? 9000 : 2600) }

  // ---- onthouden en terugzetten
  const vorige = []; let voorOmvallen = null
  const foto = () => ({ blokken: blokken.bewaar(), wereld: wereld.verschil(), tokens: staat.tokens })
  const onthoud = () => { if (staat.los) return; vorige.push(foto()); if (vorige.length > 40) vorige.shift() }
  function herstel(f) {
    staat.hand = null; for (const c of wereld.herstel(f.wereld)) natuur.vakje(...c)
    blokken.herstel(f.blokken); staat.tokens = f.tokens; bouwen.wis(); ververs(true)
  }
const kisten = new Map(); let opslaan = 0, bezig = false
  const extra = () => ({ ...lopen.stand(), dieren: beesten?.bewaar(), vijanden: vijanden?.bewaar(), voorraad: tas.T.voorraad, vakjes: tas.T.vakjes, kisten: Object.fromEntries(kisten), buit: buit.lijst.map(b => [b.wat, b.n, +b.p.x.toFixed(1), +b.p.y.toFixed(1), +b.p.z.toFixed(1)]) })
  function bewaarNu() { opslaan = 0; if (bezig || staat.hand || staat.modus === 'bouwen' && staat.los) return; try { localStorage.setItem(staat.modus === 'bouwen' ? BEWAAR : BEWAAR_O, JSON.stringify({ ...foto(), extra: extra() })) } catch { /* dan niet */ } }
  function schrijf() { if (staat.modus === 'omvallen') { if (!opslaan) opslaan = 3 } else bewaarNu() }
  function ververs(veranderd) {
    if (veranderd) { natuur.anders = true; natuur.w.step(); blokken.teken(); schaduw = true; schrijf() }
    knoppen()
  }
  const tokens = maakTokens({ scene, materiaal, wereld, blokken, camera, dicht: () => lopen.S.aan, spaanders, geluid, klaar() { staat.tokens++; if (!staat.los && !staat.hand) { staat.gereed = 'plaats'; staat.vorm = 'token'; staat.kantel = 0; meld('Appel klaar! Tik op een blok om hem erop te klikken.') } ververs(true) } })
  const tas = maakTas({ staat, plaatjes: () => plaatjes, meld, geluid, naKeuze() { bouwen?.wis(); knoppen() }, bewaar: () => { if (!bezig) schrijf() }, bijBank: () => staat.modus === 'bouwen' || bankDichtbij() }), buit = maakBuit({ scene, materiaal, wereld, pak: (k, n) => tas.geef(k, n), geluid, meld })
  function bankDichtbij() { const p = lopen.ik().p; if (blokken.lijst.some(b => b.vorm === 'werkbank' && b.p.distanceTo(p) < 5)) return true; const [a, b, c] = [p.x, p.y, p.z].map(Math.floor); for (let x = -4; x <= 4; x++) for (let y = -2; y <= 2; y++) for (let z = -4; z <= 4; z++) if (wereld.soort(a + x, b + y, c + z) === 17) return true; return false }
  wereld.naHak = v => blokken.losAnker(v)
  const bouwen = maakBouwen({ dieren: () => beesten, vijanden: () => vijanden, tas: () => tas, buit, vondst, kisten, scene, doek, camera, kijk, natuur, wereld, blokken, tokens, staat, spaanders, geluid, meld, onthoud, ververs, lopen: () => lopen })

  // ---- bouwen of omvallen
  let schud = 0, stilTeller = 0
  function zetStand(los) {
    if (los === staat.los) return
    if (staat.modus === 'omvallen') return
    if (staat.hand) { meld('Leg eerst je blok neer'); geluid('nee'); return }
    bouwen.wis()
    if (los) { onthoud(); voorOmvallen = foto(); staat.los = true; staat.gereed = 'gooi'; blokken.zetLos(true); stilTeller = 0; meld('Tik om te gooien. Slepen is rondkijken.') }
    else { schud = 0; blokken.zetLos(false); for (const b of blokken.lijst.filter(b => b.bal)) blokken.haalWeg(b); staat.los = false; tas.kies(tas.T.vak); meld('Alles staat stil.', ['Zet mijn bouwwerk terug', () => zetTerug()]) }
    ververs(true)
  }
  function zetTerug() { if (!voorOmvallen) return; if (staat.los) { blokken.zetLos(false); staat.los = false; tas.kies(tas.T.vak); schud = 0 } herstel(voorOmvallen); geluid('plaats') }

  // ---- knoppen
  let plaatjes = {}; const losse = { auto: [maakAutoModel(materiaal).groep, 2.1, 0.75, 0.6], boot: [maakBootModel(materiaal).groep, 1.9, 0.3, 0.6], vlieg: [maakVliegModel(materiaal).groep, 2.7, 1.1, 0.5], wiel: [maakAutoModel(materiaal).wielen[1].g, 0.62, 0, -0.6, true], propeller: [maakVliegModel(materiaal).prop, 0.95, 0, 0.3, true], hamer: [samen([[doos(0.1, 1.15, 0.1, 0.03, 2, 'y'), [0, -0.1, 0], 0x94643c], [doos(0.8, 0.36, 0.38, 0.06, 3), [0, 0.5, 0], 0xe3b77e], [doos(0.1, 0.38, 0.4, 0.03, 1), [0.3, 0.5, 0], 0x94643c], [doos(0.1, 0.38, 0.4, 0.03, 1), [-0.3, 0.5, 0], 0x94643c]], materiaal), 0.82, 0, 0.4], goudhamer: [samen([[doos(0.1, 1.15, 0.1, 0.03, 2, 'y'), [0, -0.1, 0], 0x94643c], [doos(0.8, 0.36, 0.38, 0.06, 3), [0, 0.5, 0], 0xe3b77e, 0xe0ad3c]], materiaal), 0.82, 0, 0.4], munt: [samen([[rol(0.4, 0.14, 0.05, 28), [0, 0, 0], 0xe3b77e, 0xe0ad3c, [Math.PI / 2, 0, 0]], [doos(0.2, 0.2, 0.2, 0.03, 2), [0, 0, 0], 0xe3b77e, 0xf0c860, [0, 0, Math.PI / 4]]], materiaal), 0.55, 0, 0.5] }
  for (const k of VEE) losse['dier_' + k] = [dierModel(k, materiaal), DIEREN[k].r * 0.86, DIEREN[k].diep || k === 'eend' ? 0.13 : DIEREN[k].hoog * 0.66, -0.6, true]
  for (const k in KANT) { const g = new THREE.Group(); for (const [v, kl, x, y, z, d, e] of KANT[k].delen()) { const h = samen([[VORMEN[v].geo(), [0, 0, 0], KLEUREN[kl].hout, KLEUREN[kl].verf]], materiaal); h.position.set(x, y, z); h.quaternion.copy(stand(v, d, e)); g.add(h) } losse['kant_' + k] = [g, k === 'toren' ? 4.9 : k === 'brug' || k === 'wei' ? 4.9 : 3.6, k === 'toren' ? 4 : k === 'brug' ? 0.8 : k === 'wei' ? 0 : 2.5, 0.5] }
  plaatjes = { ...maakPlaatjes(beeld, materiaal, scene.environment, blokken, undefined, losse), appel: '' }; plaatjes.appel = plaatjes.token
  for (const k in KLEUREN) plaatjes[k] = maakPlaatjes(beeld, materiaal, scene.environment, blokken, { draai: 0, kantel: 0 }, null, k).kubus
  function knoppen() {
    const l = lopen.S; for (const [n, a] of [['los', staat.los && staat.modus === 'bouwen'], ['omvallen', staat.modus === 'omvallen'], ['loopt', l.aan], ['rijdt', l.rijdt], ['vliegt', l.vliegt], ['zweeft', l.zweeft && !l.rijdt], ['lucht', l.lucht], ['zelf', l.zelf], ['laag', l.laag], ['geenplek', l.laag && !l.zelf && !l.plek]]) document.body.classList.toggle(n, !!a)
    $('kijken').textContent = l.aan ? 'Van bovenaf kijken' : 'Weer rondlopen'; $('ogen').textContent = l.ogen ? 'Achter het poppetje kijken' : 'Door de ogen kijken'; $('land').textContent = l.zelf ? 'Landt…' : l.plek ? 'Landen' : 'Landen kan hier niet'; $('autotekst').textContent = l.lucht || l.rijdt && l.duik ? 'Springen' : l.rijdt ? 'Uitstappen' : instap === 'af' ? 'Afstappen' : instap === 'paard' ? 'Op het paard' : 'Instappen'
    $('test').textContent = staat.los ? 'Stop test' : 'Test'; $('test').setAttribute('aria-pressed', staat.los)
    for (const b of document.querySelectorAll('[data-gereed]')) b.setAttribute('aria-pressed', staat.gereed === b.dataset.gereed)
    $('terug').disabled = !vorige.length || staat.los; tas.teken()
  }
  const klik = (id, f) => $(id).addEventListener('click', f)
  klik('test', () => zetStand(!staat.los)); klik('weerlopen', () => lopen.kies(true)); klik('inklap', () => { const d = document.body.classList.toggle('dicht'); $('inklap').setAttribute('aria-label', d ? 'Knoppen tonen' : 'Knoppen verbergen'); if (d) tas.dicht() })
  klik('hoogte', () => { staat.hoog = staat.hoog % 6 + 1; knoppen() })
  klik('terug', () => { if (staat.los || !vorige.length) return; herstel(vorige.pop()); geluid('til') })
  klik('leeg', () => { if (staat.los) zetTerug(); onthoud(); staat.hand = null; blokken.herstel([]); bouwen.wis(); ververs(true); meld('Alle losse blokken zijn weg.', ['Toch niet', () => $('terug').click()]) })
  // Omvallen helemaal opnieuw: de bewaarde wereld weg en opnieuw laden. 'Toch niet' zet hem terug.
  function opnieuw() { if (staat.hand) { meld('Leg eerst je blok neer'); return } bewaarNu(); const K = [BEWAAR_O, 'fibro_timbertopplekaart_voortgang'], oud = K.map(k => localStorage.getItem(k)), laad = s => { bezig = true; try { K.forEach((k, i) => s?.[i] ? localStorage.setItem(k, s[i]) : localStorage.removeItem(k)) } catch { /* dan niet */ } staat.modus = 'geen'; begin('omvallen') }; laad(null); meld('De wereld is weer als nieuw.', ['Toch niet', () => laad(oud)]) }
  klik('nieuw', () => { if (staat.modus === 'omvallen') { opnieuw(); return } if (staat.los) zetTerug(); onthoud(); herstel({ blokken: voorbeeld(), wereld: [], tokens: staat.tokens }); meld('De wereld is weer als nieuw.', ['Toch niet', () => $('terug').click()]) })
  klik('geluid', () => { stil.aan = !stil.aan; $('geluid').setAttribute('aria-pressed', !stil.aan); $('geluid').querySelector('span').textContent = stil.aan ? 'Geluid uit' : 'Geluid aan' })
  klik('menu', () => $('lijst').toggleAttribute('hidden')); $('lijst').addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('[data-blijf]')) $('lijst').hidden = true })
  klik('uitleg', () => { $('help').showModal(); $('help').scrollTop = 0 }); klik('sluit', () => $('help').close())
  const draai = () => { staat.draai = (staat.draai + 1) % 4; geluid('til'); bouwen.opnieuwMikken(); draaiPlaatjes() }, kantel = () => { staat.kantel = (staat.kantel + 1) % 4; geluid('til'); bouwen.opnieuwMikken(); draaiPlaatjes() }
  const draaiPlaatjes = () => { Object.assign(plaatjes, maakPlaatjes(beeld, materiaal, scene.environment, blokken, staat, null)); plaatjes.appel = plaatjes.token; tas.teken() }
  klik('draai', draai); klik('kantel', kantel); klik('kleurknop', () => tas.toon('kleuren'))
  for (const b of document.querySelectorAll('[data-gereed]')) b.addEventListener('click', () => { if (staat.hand) return; staat.gereed = b.dataset.gereed; bouwen.wis(); knoppen(); meld({ pak: 'Tik op een blok om het op te tillen, of sleep het', weg: 'Tik op een blokje om het weg te halen', gooi: 'Tik waar je wilt gooien' }[staat.gereed]) })
  klik('schud', () => { schud = 1.6; blokken.maakWakker() }); klik('herstel', zetTerug)
  klik('legterug', () => { if (!staat.hand) return; const f = staat.los ? null : vorige.pop(); if (f) herstel(f); else { const h = staat.hand; staat.hand = null; blokken.voegToe(h.vorm, h.kleur, { x: kijk.target.x, y: 10, z: kijk.target.z }, stand(h.vorm, 0, 0), h.tokens, h.zaad); bouwen.wis(); ververs(true) } })
  addEventListener('pointerdown', e => { ontgrendel(); if (!e.target.closest('#lijst,#menu')) $('lijst').hidden = true; if (tas.open() && e.target === doek) tas.dicht() }, true)
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) { if (e.key === 'z') { e.preventDefault(); $('terug').click() } return }
    const k = e.key.toLowerCase(); if (document.querySelector('dialog[open]')) return
    if (k === 'q') vijanden.sla(); else if (k === 'r') draai(); else if (k === 't') kantel(); else if (k === 'escape') staat.hand ? $('legterug').click() : bouwen.wis(); else if (k === 'e' && lopen.S.aan) lopen.S.rijdt ? lopen.uitstappen() : lopen.instappen(); else if (k === 'l' && lopen.S.lucht) lopen.land(); else if (k === 'v' && lopen.S.aan) $('ogen').click(); else if (k === 'c') lopen.wissel(); else if (k === 'm') $('kijken').click(); else if (k === 'k') kaart.toon(); else if (k === 'f' && !staat.hand) { tas.zet('ger:pak') } else if (k === 'g' && !staat.hand) tas.zet('ger:weg'); else if (k === 'i' || k === 'b') tas.open() ? tas.dicht() : tas.toon(); else if (k === 'enter' && e.target === document.body) zetStand(!staat.los)
    else if (/^[1-5]$/.test(k) && !staat.hand && (staat.modus === 'omvallen' || !staat.los)) { tas.kies(k - 1); bouwen.opnieuwMikken() }
  })

  // ---- begin
  let f = null; try { f = JSON.parse(localStorage.getItem(BEWAAR)) } catch { /* niets bewaard */ }
  if (!f || !Array.isArray(f.blokken) || !Array.isArray(f.wereld)) f = { blokken: voorbeeld(), wereld: [], tokens: 0 }
  let lopen = { S: { aan: false }, stand: () => ({}) }, instap = false, wasInstap = null, beesten = null, vijanden = null, tril = 0; bezig = true; tas.laad(f.extra); herstel({ tokens: 0, ...f }); for (const [k, i] of Object.entries(f.extra?.kisten || {})) kisten.set(k, i)
  maakBouwsels(scene, natuur, materiaal); natuur.w.step(); lopen = maakLopen({ dieren: () => beesten, tas: () => tas, licht: B.licht, scene, doek, camera, kijk, natuur, wereld, materiaal, staat, blokken, opnieuw: () => { schaduw = true }, omval() { if (staat.los) return; zetStand(true); meld('Botsing! Alles kan nu omvallen.', ['Zet alles terug', zetTerug]) }, meld, geluid, motor, spaanders, ververs, bouwen: () => bouwen }); kijk.enabled = false
  beesten = maakBeesten({ scene, materiaal, wereld, natuur, blokken, staat, lopen: () => lopen, spaanders, geluid, meld, tas: () => tas, bewaar: () => { if (!bezig) schrijf() } }); beesten.zetMax(B.dieren, !B.licht); vijanden = maakVijanden({ scene, materiaal, wereld, natuur, blokken, staat, lopen: () => lopen, beesten: () => beesten, buit, tas: () => tas, spaanders, geluid, meld, bewaar: () => { if (!bezig) schrijf() }, schud: n => { if (!rustig) tril = Math.max(tril, n) } }); vijanden.T.aan = keuze.vijanden !== false; vijanden.zetSchaduw(!B.licht); lopen.begin(f.extra); beesten.laad(f.extra?.dieren); bezig = false; bouwen.wiel = d => { if (staat.hand || staat.los && staat.modus === 'bouwen') return; tas.kies((tas.T.vak + d + 5) % 5) }
  for (const n of ['wissel', 'kijken', 'ogen', 'auto', 'land']) klik(n, () => { if (n === 'land') lopen.land(); else if (n === 'wissel') lopen.wissel(); else if (n === 'kijken') lopen.kies(!lopen.S.aan); else if (n === 'ogen') { lopen.S.ogen = !lopen.S.ogen; knoppen() } else lopen.S.rijdt ? lopen.uitstappen() : lopen.instappen() })
  const molens = maakMolens(scene, wereld, materiaal), kaart = maakKaart({ wereld, lopen, meld, geluid, naar: (...a) => { const k = lopen.naar(...a); schaduw = true; return k } })
  // ---- punten: wat je in Omvallen ontdekte en versloeg. Stekky rekent het om (timbertopple.js) en zet het op het scorebord
  const zegPunten = () => zeg({ timber: 'punten', tel: { ...vijanden.T.tel } }); vijanden.naTel = zegPunten; kaart.naOntdekt = () => { zeg({ timber: 'feest', wat: 'plek' }); if (staat.modus === 'omvallen') { vijanden.T.tel.plek = (vijanden.T.tel.plek || 0) + 1; zegPunten(); schrijf() } }
  addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin || !e.data) return; const b = e.data
    if (b.stekky === 'pauze') { pauze = !!b.aan; if (pauze) { bewaarNu(); motor(0); if (document.pointerLockElement) document.exitPointerLock() } } else if (b.stekky === 'geluid') { stil.stekky = !b.aan; if (!b.aan) motor(0) } else if (b.stekky === 'record') { $('record').hidden = !b.n; $('record').textContent = `Beste avontuur: ${Math.round(b.n).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'nl-NL')} punten` }
  })
  klik('beginhulp', () => $('uitleg').click())
  // ---- het startscherm: kies een van de twee werelden
  function begin(modus) {
    if (modus !== staat.modus) {
      if (!bezig) { bewaarNu(); if (staat.los && staat.modus === 'bouwen') zetTerug(); bewaarNu() } bezig = true; staat.hand = null; if (staat.los) { blokken.zetLos(false); staat.los = false }
      let f = null; try { f = JSON.parse(localStorage.getItem(modus === 'bouwen' ? BEWAAR : BEWAAR_O)) } catch { /* nieuw */ }
      if (!f || !Array.isArray(f.blokken) || !Array.isArray(f.wereld)) f = { blokken: modus === 'bouwen' ? voorbeeld() : [], wereld: [], tokens: 0 }
      staat.modus = modus; vorige.length = 0; voorOmvallen = null; kisten.clear(); for (const [k, i] of Object.entries(f.extra?.kisten || {})) kisten.set(k, i); buit.leeg(); for (const [w, n, x, y, z] of f.extra?.buit || []) { buit.leg({ x, y, z }, w, n); buit.lijst.at(-1).v.set(0, 0, 0) }
      tas.laad(f.extra); herstel({ tokens: 0, ...f }); lopen.begin(f.extra); beesten.laad(f.extra?.dieren); vijanden.laad(f.extra?.vijanden); kaart.wereld(modus); if (modus === 'omvallen') { blokken.zetLos(true); staat.los = true; stilTeller = 0 } bezig = false; if (modus === 'omvallen') staat.kleur = 'beuken'; tas.kies(2); ververs(true); schaduw = true
    }
    $('begin').hidden = true; document.body.classList.remove('kiest'); knoppen(); zeg({ timber: 'begin', modus }); zegPunten()
    meld(modus === 'bouwen' ? 'Bouw wat je wilt. Spring twee keer om te vliegen.' : 'Hak bomen om voor hout. Kijk in je tas bij Maken.')
  }
  klik('kiesbouw', () => begin('bouwen')); klik('kiesval', () => begin('omvallen')); klik('naarbegin', () => { if (staat.hand) { meld('Leg eerst je blok neer'); return } bewaarNu(); if (document.pointerLockElement) document.exitPointerLock(); tas.dicht(); $('begin').hidden = false; document.body.classList.add('kiest') })
  addEventListener('pagehide', bewaarNu); document.addEventListener('visibilitychange', () => { if (document.hidden) bewaarNu() })
  const pas = () => { const b = innerWidth, h = innerHeight; beeld.setPixelRatio(punten); beeld.setSize(b, h, false); maat(b, h) }
  addEventListener('resize', pas); pas()

  // ---- de spellus
  let stofT = 0, rijT = 0, vorig = performance.now(), over = 0, klok = 0, wakker = 0, tel6 = 0
  function stap() {
    if (schud > 0) { schud -= STAP; const k = Math.sin(schud * 21) * 0.42; for (const b of blokken.lijst) if (b.p.y < 30) { const m = b.body.mass(); b.body.applyImpulse({ x: k * m, y: Math.random() * 0.06 * m, z: Math.cos(schud * 17) * 0.3 * m }, true) } }
    if (staat.los) for (const b of blokken.lijst) if (!b.body.isSleeping()) natuur.drijf(b.body)
    lopen.stap(); natuur.w.step(natuur.gebeurt); natuur.anders = staat.los; lopen.naStap()
    natuur.gebeurt.drainCollisionEvents((h1, h2, aan) => {
      if (!aan) return
      const a = blokken.van(natuur.w.getCollider(h1)?.parent()), b = blokken.van(natuur.w.getCollider(h2)?.parent()), s = Math.max(a ? a.snel : 0, b ? b.snel : 0)
      if (s > 1.2) bots(s, Math.min(3, (a || b).body.mass()))
      if (s > 4.5 && !rustig && B.zweef && stofT <= 0) { stofT = 0.05; const k = a && a.snel >= s ? a : b; if (k) sfeer.stof(k.p, 4, 0xe6cfa6, Math.min(1.6, s * 0.14), 1.2) }   // een stofwolk als een blok hard neerkomt
    })
    for (const b of blokken.lijst) if (b.vorm === 'kist' && staat.los && staat.modus === 'omvallen' && !b.vast && b.snel > 1.5 && Object.keys(b.inhoud).length && new THREE.Vector3(0, 1, 0).applyQuaternion(b.q).y < 0.5) { buit.strooi(b.p, b.inhoud); b.inhoud = {}; meld('De kist is omgevallen!'); schrijf() }   // de spullen rollen eruit
    if (staat.los) { wakker = blokken.naStap(); if (++tel6 % 6 === 0 && schud <= 0) blokken.rust(lopen.S.aan ? lopen.ik().p : kijk.target, B.druk, B.rust, [...lopen.mensen.filter(m => Math.hypot(m.v.x, m.v.z) > 0.2).map(m => ({ p: m.p, straal: 2.6 })), ...lopen.voertuigen.filter(v => Math.abs(v.snel) > 0.3).map(v => ({ p: v.p, straal: 4.6 }))]) }
  }
  const ACHTER = new THREE.Vector3(), zonplek = new THREE.Vector3(999, 0, 0), richting = new THREE.Vector3(-14, 26, 17.6), zonrechts = new THREE.Vector3(0, 1, 0).cross(richting).normalize(), zonop = richting.clone().normalize().cross(zonrechts)
  function volgZon() {   // de schaduw gaat met je mee, in vaste sprongen zodat hij niet flikkert
    const b = lopen.S.aan ? camera.position.clone().add(new THREE.Vector3(Math.sin(lopen.S.yaw), 0, Math.cos(lopen.S.yaw)).multiplyScalar(13)) : kijk.target
    if (Math.hypot(b.x - zonplek.x, b.z - zonplek.z) < 5) return
    // verschuif precies hele schaduwpuntjes, dan blijven de randen stil
    const puntje = 46 / zon.shadow.mapSize.x, u = b.dot(zonrechts), v = b.dot(zonop); zonplek.set(b.x, 0, b.z)
    zon.target.position.copy(zonplek).addScaledVector(zonrechts, Math.round(u / puntje) * puntje - u).addScaledVector(zonop, Math.round(v / puntje) * puntje - v); zon.position.copy(zon.target.position).add(richting); zon.target.updateMatrixWorld(); schaduw = true
  }
  // Te zwaar voor dit apparaat? Dan per stap iets minder: eerst de donkere hoekjes, dan de gloed, dan minder scherp.
  // Helpt het allemaal niets (een telefoon in de spaarstand haalt nooit meer dan 30), dan zetten we alles terug.
  let som = 0, n = 0, eerste = 0, trap = 0, klaarMeten = false, getipt = false
  function zetTrap(t) {
    trap = t; nabeeld.hoekjes = t < 1; nabeeld.aan = B.mooi > 0 && t < 2; nabeeld.sterk(B.mooi || 6); sfeer.aantal(rustig || t > 2 ? 0 : B.zweef)
    punten = Math.max(1, Math.min(devicePixelRatio || 1, B.scherp) - Math.max(0, t - 2) * 0.3); pas()
  }
  function klaarMet(t) { zetTrap(t); klaarMeten = true; keuze.trap = t; toonKeuze() }
  function meetTempo(dt) {
    if (klaarMeten || document.hidden || dt > 0.3) return
    som += dt; if (++n < 90) return
    const gem = som / n; som = n = 0; eerste ||= gem
    if (gem < 0.0195) { klaarMet(trap); return }
    if (trap < 2 || punten > 1.01) { zetTrap(B.mooi ? trap + 1 : Math.max(3, trap + 1)); return }
    if (gem > eerste * 0.93) klaarMet(0); else klaarMet(trap)
    if (gem > 0.037 && keuze.beeld !== 'snel' && !getipt) { getipt = true; meld('Loopt het niet soepel?', ['Zet beeld op Snel', () => zetBeeld('snel')]) }
  }
  let telN = 0, telT = 0
  function zetBeeld(naam) {
    keuze.beeld = naam; B = STANDEN[naam]; som = n = eerste = 0; klaarMeten = false; camera.far = 0
    if (zon.shadow.mapSize.x !== B.kaart) { zon.shadow.mapSize.set(B.kaart, B.kaart); zon.shadow.map?.dispose(); zon.shadow.map = null }
    lopen.zetLicht(B.licht); beesten.zetMax(B.dieren, !B.licht); vijanden.zetSchaduw(!B.licht); schaduw = true; keuze.trap = 0; zetTrap(0); toonKeuze()
  }
  function toonKeuze() {
    for (const b of document.querySelectorAll('[data-beeld]')) b.setAttribute('aria-pressed', b.dataset.beeld === keuze.beeld)
    $('teller').hidden = !keuze.teller; $('telknop').textContent = keuze.teller ? 'Teller uitzetten' : 'Teller aanzetten'; $('telknop').setAttribute('aria-pressed', keuze.teller)
    try { localStorage.setItem('fibro_timbertopple_beeld', JSON.stringify(keuze)) } catch { /* dan niet */ }
  }
  const vijandTekst = () => { $('vijanden').textContent = keuze.vijanden === false ? 'Vijanden aanzetten' : 'Vijanden uitzetten'; $('vijanden').setAttribute('aria-pressed', keuze.vijanden !== false) }; vijandTekst()
  klik('vijanden', () => { keuze.vijanden = keuze.vijanden === false; vijanden.zetAan(keuze.vijanden); vijandTekst(); toonKeuze(); meld(keuze.vijanden ? 'Er zijn weer vijanden. Bij je bouwplaats ben je veilig.' : 'Er zijn geen vijanden meer') })
  $('sla').addEventListener('pointerdown', e => { e.preventDefault(); ontgrendel(); vijanden.sla() })
  for (const b of document.querySelectorAll('[data-beeld]')) b.addEventListener('click', () => zetBeeld(b.dataset.beeld))
  klik('telknop', () => { keuze.teller = !keuze.teller; $('teller').textContent = '…'; telN = 0; telT = performance.now(); toonKeuze() }); toonKeuze()
  function lus(nu) {
    if (pauze) { vorig = nu; requestAnimationFrame(lus); return }
    const dt = Math.min(0.1, (nu - vorig) / 1000); vorig = nu; klok += dt
    { over += dt; let n = 0; while (over >= STAP && n++ < 5) { stap(); over -= STAP } if (n >= 5) over = 0 }
    if (staat.los) {
      if (wakker && !opslaan && staat.modus === 'omvallen') opslaan = 5
      stilTeller = wakker ? 0 : stilTeller + 1
      if (stilTeller < 3) { blokken.teken(Math.min(1, over / STAP)); schaduw = true }
    }
    if (lopen.S.aan) { lopen.teken(dt, over / STAP, klok); if (!B.licht) schaduw = true } else { lopen.teken(dt, over / STAP, klok); kijk.update(); if (!B.licht && lopen.beweegt()) schaduw = true }
    beesten.stap(dt); vijanden.stap(dt); daglicht(staat.modus === 'omvallen' ? vijanden.T.uur : null); if (tril > 0) { tril -= dt; camera.position.y += Math.sin(klok * 70) * tril * 0.22; camera.position.x += Math.cos(klok * 61) * tril * 0.12 } instap = lopen.S.aan && (lopen.S.rijdt ? 'uit' : lopen.dichtbij()); if (instap !== wasInstap) { wasInstap = instap; $('auto').hidden = !instap; knoppen() }
    { const p = lopen.S.aan ? (lopen.rit() || lopen.ik()).p : kijk.target; if (wereld.rond(p, B.zicht + (lopen.S.aan ? 14 : 30), dt > 0.045 ? 1 : 2)) schaduw = true; molens.stap(dt, p, B.zicht); kaart.stap(dt) }
    wereld.dunUit(camera.position, B.sprieten, B.ver)
    // van bovenaf kijk je verder weg, dus dan schuift de mist mee
    const verder = lopen.S.aan ? 0 : 34, eind = B.zicht + verder; if (camera.far !== eind + 4) { camera.far = eind + 4; scene.fog.near = B.mist + verder; scene.fog.far = eind; camera.updateProjectionMatrix() }
    koepel.scale.setScalar(camera.far / 160); volgZon(); koepel.position.copy(camera.position); sterren.position.copy(camera.position); sterren.scale.setScalar(camera.far / 160)
    if (opslaan && (opslaan -= dt) <= 0) bewaarNu(); buit.stap(dt, lopen.S.aan && !lopen.S.rijdt ? lopen.ik().p : null)
    tokens.stap(dt); snippers.stap(dt); if (tokens.bezig() && !B.licht) schaduw = true
    if (!rustig) { tijd.value = klok; wolken.position.set(camera.position.x + Math.sin(klok * 0.02) * 6, 0, camera.position.z) }
    bouwen.stap()
    if (blokken.stapVeer(dt)) { blokken.teken(staat.los ? Math.min(1, over / STAP) : 1); schaduw = true }
    stofT -= dt; rijT -= dt; if (!rustig && B.zweef && rijT <= 0 && lopen.S.aan) {   // stof achter de auto en het paard
      const r = lopen.rit(), m = lopen.ik(); if (r ? r.naam === 'auto' && Math.abs(r.snel) > 6 : m.paard && m.grond && Math.hypot(m.v.x, m.v.z) > 5) { rijT = 0.07; const p = (r || m).p, k = r ? ACHTER.set(0, 0, -1.7 * Math.sign(r.snel)).applyQuaternion(r.q) : ACHTER.set(0, 0, 0); sfeer.stof({ x: p.x + k.x, y: p.y - (r ? 0.5 : 0.8), z: p.z + k.z }, 1, 0xe0c79c, 0.6, r ? 1.5 : 1) }
    }
    sfeer.stap(dt, camera.position, doek.height, nacht.value, 1 - nacht.value * 0.72)
    if (schaduw) { beeld.shadowMap.needsUpdate = true; schaduw = false }
    wolken.visible = lopen.S.aan; nabeeld.wazig = lopen.S.aan ? 0 : 1;   // van bovenaf hangen de wolken voor het beeld
    nabeeld.teken(scene, camera)
    meetTempo(dt)
    if (keuze.teller) { telN++; if (nu - telT > 500) { const s = Math.round(telN * 1000 / (nu - telT)); $('teller').textContent = `${s} beelden per seconde` + (staat.los ? `, ${wakker} blokken bewegen` : ''); telN = 0; telT = nu } }
    requestAnimationFrame(lus)
  }
  zetTrap(keuze.trap || 0)
  // ---- een getal dat opspringt als je een vijand raakt, en een feestje als je een eindbaas verslaat of iets ontdekt
  const OP = new THREE.Vector3(); vijanden.naTref = (c, n) => { OP.copy(c).project(camera); if (OP.z > 1) return; const s = document.createElement('span'); s.className = 'klap' + (rustig ? ' stil' : ''); s.textContent = '−' + n; s.style.left = (OP.x + 1) * 50 + '%'; s.style.top = (1 - OP.y) * 50 + '%'; document.body.append(s); setTimeout(() => s.remove(), 700) }
  vijanden.naBaas = s => zeg({ timber: 'feest', wat: s })
  knoppen(); requestAnimationFrame(t => { vorig = t; lus(t); document.body.classList.add('klaar'); zeg({ timber: 'klaar' }) })
  naGeluid(n => { const k = { knal: [30, 40, 60], klaar: [15, 30, 15], nee: 25, hak: 12, plons: 20, gooi: 10 }[n]; if (k) zeg({ timber: 'tril', k }) })
  window.__tt = { mist, pauze: () => pauze, begin, beesten, vijanden, daglicht, nabeeld, sfeer, trap: () => trap, meetTempo, tas, buit, kisten, bewaarNu,  kaart, molens, zetBeeld, keuze, punten: () => punten, lopen, plaatjes, staat, blokken, wereld, natuur, bouwen, tokens, zetStand, zetTerug, stap, foto, herstel, camera, kijk, beeld, scene, vorige, ververs, wakker: () => wakker, THREE, stand }
}

function lucht() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    uniforms: { laag: { value: new THREE.Color(0xdceaf0) }, hoog: { value: new THREE.Color(0x7fb6e0) }, nacht: { value: 0 }, avond: { value: 0 } }, fragmentShader: `varying vec3 p; uniform vec3 laag, hoog; uniform float nacht, avond;
      void main(){ vec3 r = normalize(p); float h = r.y; vec3 c = mix(laag, hoog, smoothstep(-.02, .55, h));
        float z = dot(r, normalize(vec3(-14., 15., 17.6))), dag = 1. - nacht; c += vec3(1., .86, .6) * (pow(max(z, 0.), 9.) * .16 + pow(max(z, 0.), 90.) * .35) * dag; c = mix(c, vec3(5., 4.4, 3.1), smoothstep(.9972, .9982, z) * dag);   // de zon
        c += vec3(1., .42, .12) * avond * exp(-abs(h) * 7.) * (.35 + .65 * max(0., dot(normalize(r.xz + 1e-4), normalize(vec2(-1., .35)))));   // avondrood
        vec3 m = normalize(vec3(.5, .34, -.72)); float a = dot(r, m); c += vec3(.3, .42, .75) * pow(max(a, 0.), 60.) * .5 * nacht; float schijf = smoothstep(.9975, .9983, a) * (1. - .28 * smoothstep(.9989, .9993, dot(r, normalize(m + vec3(.012, .016, 0.)))) - .2 * smoothstep(.9992, .9996, dot(r, normalize(m + vec3(-.02, -.012, 0.))))); c = mix(c, vec3(2.1, 2.05, 1.8), schijf * nacht);   // de maan
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))
  m.renderOrder = -1; m.frustumCulled = false; return m
}
function omgeving(beeld) {
  const s = new THREE.Scene(), bol = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 c = mix(vec3(.62,.46,.3), vec3(.95,.93,.86), smoothstep(-.25,.08,p.y)); c = mix(c, vec3(.42,.68,.95), smoothstep(.05,.8,p.y)); c += vec3(6.,5.,3.6) * smoothstep(.96,.995,dot(normalize(p), normalize(vec3(-.45,.78,.5)))); gl_FragColor = vec4(c, 1.); }' }))
  s.add(bol); const g = new THREE.PMREMGenerator(beeld), t = g.fromScene(s, 0.03).texture; g.dispose(); return t
}
function maakSterren(scene) {
  const p = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, y = 0.08 + Math.random() * 0.9, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 140, y * 140, Math.sin(a) * r * 140) }
  const s = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: 0xfff3d6, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); s.frustumCulled = false; s.visible = false; scene.add(s); return s
}
function maakWolken(scene) {
  const wolk = [[0, 0, 0, 3.4, 0.9, 1.5], [0.3, 0.7, 0, 2, 0.9, 1.2], [-0.4, 1.2, 0, 1, 0.8, 0.9], [2, 0.1, 0.1, 1.4, 0.7, 1.1], [-2, 0, 0, 1.2, 0.6, 1]]
  const plekken = [[-25, 17, -42], [-7, 20, -52], [14, 18, -44], [36, 21, -46], [-54, 19, -24], [54, 18, -16], [-20, 21, 46], [22, 19, 50], [2, 23, 4], [-30, 22, 14], [32, 24, 12], [56, 20, 26]], m = new THREE.Matrix4(), q = new THREE.Quaternion()
  const w = new THREE.InstancedMesh(doos(1, 1, 1, 0.1, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0xdfe8ee, emissiveIntensity: 0.28, fog: false }), wolk.length * plekken.length); let i = 0
  for (const [x, y, z] of plekken) for (const [a, b, c, d, e, f] of wolk) w.setMatrixAt(i++, m.compose(new THREE.Vector3(x + a * 1.5, y + b * 1.3, z + c), q, new THREE.Vector3(d * 1.5, e * 1.4, f * 1.5)))
  w.frustumCulled = false; const g = new THREE.Group(); g.add(w); scene.add(g); return g
}
function maakSpaanders(scene, materiaal) {
  const groep = new Houtgroep(scene, doos(0.16, 0.045, 0.08, 0.012, 1), materiaal, 90), lijst = [], m = new THREE.Matrix4(), s = new THREE.Vector3(); groep.mesh.castShadow = false
  const r = () => Math.random() * 2 - 1
  return {
    gooi(p, n, kleuren, hard) { for (let i = 0; i < n && lijst.length < 88; i++) lijst.push({ p: new THREE.Vector3(p.x + r() * 0.25, p.y + r() * 0.1, p.z + r() * 0.25), v: new THREE.Vector3(r() * 2.4 * hard, (1.6 + Math.random() * 3) * hard, r() * 2.4 * hard), q: new THREE.Quaternion().random(), d: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(r(), r(), r()).normalize(), 0.22), t: 0.6 + Math.random() * 0.4, k: kleuren[i % kleuren.length], z: i }) },
    stap(dt) {
      if (!lijst.length && !groep.mesh.count) return
      groep.leeg()
      for (let i = lijst.length - 1; i >= 0; i--) { const d = lijst[i]; d.t -= dt; if (d.t <= 0) { lijst.splice(i, 1); continue } d.v.y -= ZWAAR * 0.6 * dt; d.p.addScaledVector(d.v, dt); d.q.multiply(d.d); groep.zet(m.compose(d.p, d.q, s.setScalar(Math.min(1, d.t * 3))), d.k, undefined, 1, d.z) }
      groep.klaar()
    },
  }
}
// Kleine foto's van de echte blokken voor op de knoppen.
let fotodoek
function maakPlaatjes(beeld, materiaal, env, blokken, staat = { draai: 0, kantel: 0 }, losse, kleur) {
  const n = 128, s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), doel = new THREE.WebGLRenderTarget(n, n, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(n * n * 4), uit = {}
  s.environment = env; s.environmentIntensity = 0.8; const l = new THREE.DirectionalLight(0xffeed2, 3); l.position.set(-3, 6, 5); s.add(l); c.position.set(5, 6, 9); c.lookAt(0, 0, 0)
  fotodoek ||= document.createElement('canvas'); fotodoek.width = fotodoek.height = n; const g = fotodoek.getContext('2d')
  const tint = { kubus: 'rood', plank: 'geel', balk2: 'blauw', balk3: 'beuken', rol: 'groen', boog: 'beuken', dak: 'rood', token: 'beuken' }
  const knip = (r, naam) => {
    c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); beeld.setRenderTarget(doel); beeld.setClearColor(0, 0); beeld.clear(); beeld.render(s, c); beeld.readRenderTargetPixels(doel, 0, 0, n, n, px); beeld.setRenderTarget(null)
    const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = ((n - 1 - y) * n + x) * 4, b = (y * n + x) * 4, al = px[a + 3] / 255 || 1; for (let i = 0; i < 3; i++) d.data[b + i] = Math.min(255, px[a + i] / al); d.data[b + 3] = px[a + 3] } g.putImageData(d, 0, 0); uit[naam] = fotodoek.toDataURL()
  }
  for (const k in losse || {}) { const [o, r, y, draai, los] = losse[k], w = new THREE.Group(); if (los) { o.removeFromParent(); o.position.set(0, 0, 0) } o.position.y -= y; w.add(o); w.rotation.y = draai; s.add(w); w.updateMatrixWorld(true); knip(r, k); s.remove(w) }
  for (const v in VORMEN) {
    if (kleur && v !== 'kubus') continue
    if (VORMEN[v].ding && !losse) continue
    const h = new Houtgroep(s, blokken.groep[v].geo, materiaal, 1), k = KLEUREN[kleur || tint[v] || 'eiken'], m = new THREE.Matrix4(), q = v === 'token' || VORMEN[v].ding ? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, 0)) : stand(v, staat.draai, staat.kantel)
    m.makeRotationFromQuaternion(q); h.zet(m, k.hout, k.verf, 0.96, 5); h.klaar()
    const extra = v === 'token' && new THREE.Mesh(blokken.plaatjeGeo, blokken.plaatjeMat); if (extra) { extra.applyMatrix4(m); s.add(extra) }
    knip({ kubus: 0.95, rol: 0.95, token: 0.66, dak: 1.25, balk2: 1.3, plank: 1.25, ladder: 0.75, kist: 0.78, werkbank: 0.9 }[v] || 1.7, v); s.remove(h.mesh); h.mesh.geometry.dispose(); if (extra) s.remove(extra)
  }
  doel.dispose(); return uit
}
start().catch(e => { console.error(e); const l = $('laden'); l.classList.add('fout'); l.querySelector('p').textContent = 'Het spel start niet op dit apparaat. Zet je browser op de nieuwste versie en probeer het opnieuw.' })
