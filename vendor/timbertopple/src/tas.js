// De vijf vakjes onderin, de tas met tabbladen, dingen maken en kisten.
import { VORMEN, SPEELSET } from './vormen.js?v=1'
import { KLEUREN } from './materialen.js?v=1'
import { DIEREN, VEE } from './dieren.js?v=1'
import { PRIJS, NAMEN, RECEPTEN, KANT } from './spullen.js?v=1'

const $ = id => document.getElementById(id)
const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`
const GEREEDSCHAP = {
  weg: ['Hakken', '<path d="M5 20 15 10M7 7c4-4 10-3 13 3-3-2-5-2-7-1M11 5l6 6"/>'], pak: ['Pakken', '<path d="M8 13V6.500a1.500 1.500 0 0 1 3 0V11m0-1V5a1.500 1.500 0 0 1 3 0v6m0-4.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6c-3 0-4-1.500-6.500-6a1.500 1.500 0 0 1 2.500-1.500L8 14.500"/>'],
  gooi: ['Gooien', '<circle cx="15" cy="9" r="5"/><path d="M8 13l-4 4M10 16l-3 3M7 9 4 12"/>'], vul: ['Muur trekken', '<path d="M4 6h16v12H4zM4 12h16M10 6v6M15 12v6"/>'],
}
export const BEGIN = { bouwen: ['ger:weg', 'ger:pak', 'vorm:kubus', 'vorm:balk2', 'vorm:plank'], omvallen: ['ger:weg', 'ger:pak', 'vorm:kubus', 'ger:gooi', 'vorm:ladder'] }
export function maakTas({ staat, plaatjes, meld, geluid, bijBank, naKeuze, bewaar }) {
  let tab = 'blokken', open = false, kist = null
  const T = { voorraad: {}, vakjes: [...BEGIN.bouwen], vak: 2 }, vrij = () => staat.modus === 'bouwen'
  const aantal = k => k === 'appel' ? staat.tokens : k === 'hout' ? aantal('beuken') + aantal('eiken') : T.voorraad[k] || 0
  function geef(k, n = 1) { if (k === 'appel') staat.tokens += n; else T.voorraad[k] = (T.voorraad[k] || 0) + n; teken(); bewaar() }
  function neem(k, n = 1) { if (aantal(k) < n) return false; if (k === 'appel') staat.tokens -= n; else if (k === 'hout') { const a = Math.min(n, aantal('beuken')); T.voorraad.beuken = aantal('beuken') - a; if (n > a) T.voorraad.eiken = aantal('eiken') - n + a } else T.voorraad[k] -= n; teken(); bewaar(); return true }
  // wat kost deze vorm in deze kleur?
  const kost = (v, kl) => v === 'token' ? ['appel', 1] : VORMEN[v]?.ding ? [v, 1] : [kl, PRIJS[v] || 1]
  const info = s => { const [a, b] = s.split(':'); return a === 'ger' ? { naam: GEREEDSCHAP[b][0], beeld: svg(GEREEDSCHAP[b][1]) } : a === 'kant' ? { naam: KANT[b].naam, beeld: `<img src="${plaatjes()['kant_' + b]}" alt="" draggable="false">` } : a === 'dier' ? { naam: DIEREN[b].naam, beeld: `<img src="${plaatjes()['dier_' + b]}" alt="" draggable="false">` } : a === 'rit' ? { naam: NAMEN[b], beeld: `<img src="${plaatjes()[b]}" alt="" draggable="false">`, n: vrij() ? null : aantal(b) } : { naam: VORMEN[b].naam, beeld: `<img src="${plaatjes()[b]}" alt="" draggable="false">`, n: b === 'token' ? staat.tokens : vrij() ? null : Math.floor(aantal(kost(b, staat.kleur)[0]) / kost(b, staat.kleur)[1]) } }
  function kies(i) {   // dit vakje gebruiken
    T.vak = i; const [a, b] = T.vakjes[i].split(':'); staat.begin = null
    if (a === 'ger') staat.gereed = b; else if (a === 'vorm') { staat.gereed = 'plaats'; if (staat.vorm !== b) staat.kantel = 0; staat.vorm = b } else { staat.gereed = a; staat.ding = b }
    naKeuze(); teken()
  }
  function zet(s) { const i = T.vakjes.indexOf(s); if (i >= 0) kies(i); else { T.vakjes[T.vak] = s; kies(T.vak) } bewaar() }
  const knop = (s, extra = '') => { const k = info(s); return `<button class="ding${k.n === 0 ? ' op' : ''}" data-ding="${s}" ${extra}>${k.beeld}<span>${k.naam}</span>${k.n == null ? '' : `<b>${k.n}</b>`}</button>` }
  function teken() {
    $('vakjes').innerHTML = T.vakjes.map((s, i) => { const k = info(s); return `<button class="vakje${k.n === 0 ? ' op' : ''}" data-vak="${i}" aria-pressed="${i === T.vak && !staat.hand}" aria-label="${k.naam}">${k.beeld}<span>${k.naam}</span>${k.n == null ? '' : `<b>${k.n}</b>`}</button>` }).join('')
    const plaatsbaar = staat.hand || staat.gereed === 'plaats' || staat.gereed === 'kant', verf = !staat.hand && (staat.gereed === 'vul' || staat.gereed === 'plaats' && !VORMEN[staat.vorm].ding && staat.vorm !== 'token')
    $('draai').hidden = $('kantel').hidden = !plaatsbaar; if (staat.gereed === 'kant' && !staat.hand) $('kantel').hidden = true; $('kleurknop').hidden = !verf; $('kleurknop').style.setProperty('--k', KLEUREN[staat.kleur].toon); $('hoogte').hidden = staat.hand || staat.gereed !== 'vul'; $('hoogte').textContent = 'Hoogte ' + staat.hoog; $('legterug').hidden = !staat.hand
    if (open) tekenTas()
  }
  const TABS = () => vrij() ? [['blokken', 'Blokken'], ['kleuren', 'Kleuren'], ['kant', 'Kant-en-klaar'], ['spullen', 'Spullen'], ['ritten', 'Voertuigen'], ['dieren', 'Dieren']] : [['blokken', 'Blokken'], ['kleuren', 'Kleuren'], ['spullen', 'Spullen'], ['ritten', 'Voertuigen'], ['maken', 'Maken']]
  const naamVan = k => k === 'hout' ? 'hout' : NAMEN[k].toLowerCase()
  function tekenTas() {
    $('tabs').innerHTML = TABS().map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')
    const e = $('tasinhoud'); let h = ''
    if (tab === 'blokken') h = SPEELSET.map(v => knop('vorm:' + v)).join('')
    else if (tab === 'kleuren') h = Object.entries(KLEUREN).map(([k, v]) => `<button class="ding kleur" data-kleur="${k}" aria-pressed="${k === staat.kleur}"><i style="--k:${v.toon}"></i><span>${v.naam}</span>${vrij() ? '' : `<b>${aantal(k)}</b>`}</button>`).join('')
    else if (tab === 'kant') h = Object.keys(KANT).map(k => knop('kant:' + k)).join('')
    else if (tab === 'spullen') h = ['ger:weg', 'ger:pak', 'ger:gooi', ...(vrij() ? ['ger:vul'] : []), 'vorm:ladder', 'vorm:hek', 'vorm:kist', 'vorm:werkbank', 'vorm:token'].map(s => knop(s)).join('') + (vrij() ? '' : ['wiel', 'propeller', 'munt', 'hamer', 'goudhamer'].map(k => `<div class="ding los"><img src="${plaatjes()[k]}" alt=""><span>${NAMEN[k]}</span><b>${aantal(k)}</b></div>`).join(''))
    else if (tab === 'ritten') h = ['auto', 'boot', 'vlieg'].map(k => knop('rit:' + k)).join('') + `<p>${vrij() ? 'Kies een voertuig en tik waar je het wilt hebben.' : 'Maak een voertuig bij een werkbank. Zet het daarna neer waar je wilt.'}</p>`
    else if (tab === 'dieren') h = VEE.map(k => knop('dier:' + k)).join('') + '<p>Kies een dier en tik waar je het wilt hebben. Met Hakken haal je het weer weg.</p>'
    else if (tab === 'maken') { const bank = bijBank(); h = RECEPTEN.map((r, i) => [r, i]).sort((a, b) => !!a[0].bank - !!b[0].bank).map(([r, i]) => { const kan = (!r.bank || bank) && Object.entries(r.kost).every(([k, n]) => aantal(k) >= n); return `<button class="recept" data-maak="${i}" ${kan ? '' : 'aria-disabled="true"'}><img src="${plaatjes()[r.maakt]}" alt=""><span><strong>${NAMEN[r.maakt]}${r.n > 1 ? ' × ' + r.n : ''}</strong>${r.tekst ? `<small>${r.tekst}</small>` : ''}${Object.entries(r.kost).map(([k, n]) => `<em class="${aantal(k) >= n ? 'goed' : 'mist'}">${Math.min(aantal(k), 999)}/${n} ${naamVan(k)}</em>`).join('')}${r.bank && !bank ? '<em class="mist">alleen bij een werkbank</em>' : ''}</span></button>` }).join('') }
    e.className = tab; e.innerHTML = h
  }
  function toon(t) { tab = t && TABS().some(([k]) => k === t) ? t : TABS().some(([k]) => k === tab) ? tab : 'blokken'; open = true; if (document.pointerLockElement) document.exitPointerLock(); $('tas').hidden = false; document.body.classList.add('tasopen'); tekenTas() }
  function dicht() { open = false; $('tas').hidden = true; document.body.classList.remove('tasopen') }
  $('vakjes').addEventListener('click', e => { const b = e.target.closest('[data-vak]'); if (b && !staat.hand) { kies(+b.dataset.vak); geluid('til') } })
  $('tasknop').addEventListener('click', () => open ? dicht() : toon()); $('tasdicht').addEventListener('click', dicht)
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; tekenTas() } })
  $('tasinhoud').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return
    if (b.dataset.ding) { zet(b.dataset.ding); dicht(); geluid('til') }
    else if (b.dataset.kleur) { staat.kleur = b.dataset.kleur; const [a, v] = T.vakjes[T.vak].split(':'); if (!(a === 'ger' && v === 'vul') && !(a === 'vorm' && PRIJS[v])) { const i = T.vakjes.findIndex(s => PRIJS[s.split(':')[1]]); if (i >= 0) kies(i); else zet('vorm:kubus') } naKeuze(); teken(); dicht(); geluid('til') }
    else if (b.dataset.maak) { const r = RECEPTEN[+b.dataset.maak]; if (r.bank && !bijBank()) { geluid('nee'); meld('Ga eerst naast een werkbank staan'); return } if (!Object.entries(r.kost).every(([k, n]) => aantal(k) >= n)) { geluid('nee'); meld('Je hebt nog niet genoeg'); return } for (const [k, n] of Object.entries(r.kost)) neem(k, n); geef(r.maakt, r.n); geluid('klaar'); meld(`${NAMEN[r.maakt]} gemaakt!`); tekenTas() }
  })
  // ---- kisten: links je tas, rechts de kist
  function kistTekenen() {
    const lijst = (o, kant) => { const r = Object.entries(o).filter(([, n]) => n > 0); return r.length ? r.map(([k, n]) => `<button data-stuk="${k}" data-kant="${kant}"><i style="background-image:url(${plaatjes()[k]})"></i><span>${NAMEN[k]}</span><b>${n === Infinity ? '∞' : n}</b></button>`).join('') : '<p>Leeg</p>' }
    const mijn = vrij() ? Object.fromEntries(['beuken', 'eiken', 'rood', 'blauw', 'geel', 'groen', 'ladder', 'wiel', 'propeller', 'munt'].map(k => [k, Infinity])) : { ...T.voorraad, appel: staat.tokens }
    $('kisttas').innerHTML = lijst(mijn, 'tas'); $('kistin').innerHTML = lijst(kist.inhoud, 'kist')
  }
  function openKist(k) { kist = k; if (document.pointerLockElement) document.exitPointerLock(); kistTekenen(); $('kistvenster').showModal(); $('kistvenster').scrollTop = 0; geluid('plaats') }
  $('kistvenster').addEventListener('click', e => {
    const b = e.target.closest('[data-stuk]'); if (!b) return; const k = b.dataset.stuk, in_ = kist.inhoud
    if (b.dataset.kant === 'kist') { const n = in_[k]; delete in_[k]; if (!vrij()) geef(k, n) } else if (vrij()) in_[k] = (in_[k] || 0) + 10; else { const n = Math.min(10, aantal(k)); if (neem(k, n)) in_[k] = (in_[k] || 0) + n }
    geluid('til'); kist.anders(); kistTekenen(); bewaar()
  })
  $('kistalles').addEventListener('click', () => { for (const [k, n] of Object.entries(kist.inhoud)) { delete kist.inhoud[k]; if (!vrij()) geef(k, n) } geluid('klaar'); kist.anders(); kistTekenen(); bewaar() }); $('kistdicht').addEventListener('click', () => $('kistvenster').close())
  return { T, aantal, geef, neem, kost, kies, zet, teken, toon, dicht, openKist, open: () => open, vrij,
    heeft(v, kl) { if (v !== 'token' && vrij()) return true; const [k, n] = kost(v, kl); return aantal(k) >= n },
    betaal(v, kl) { if (v !== 'token' && vrij()) return true; return neem(...kost(v, kl)) },
    krijg(v, kl) { if (v !== 'token' && vrij()) return; geef(...kost(v, kl)) },
    laad(o) { T.voorraad = { ...(o?.voorraad || {}) }; T.vakjes = Array.isArray(o?.vakjes) && o.vakjes.length === 5 ? [...o.vakjes] : [...BEGIN[staat.modus]]; for (let i = 0; i < 5; i++) { const [a, b] = T.vakjes[i].split(':'); if (a === 'ger' ? !GEREEDSCHAP[b] : a === 'kant' ? !KANT[b] || !vrij() : a === 'vorm' ? !VORMEN[b] : a === 'dier' ? !DIEREN[b] || !vrij() : a !== 'rit') T.vakjes[i] = BEGIN[staat.modus][i] } kies(2) } }
}
