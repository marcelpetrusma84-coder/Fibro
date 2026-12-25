// duelyst-decks.js - je eigen decks voor OpenDuelyst ⚔️ (25 dec 2026, Marcel): bekijken, bouwen en bewaren.
// Een deck = een leger, een generaal (een van de drie) en 39 kaarten van dat leger of neutraal, max 3 dezelfde.
// Alle kaarten van de basisset zijn vrij te gebruiken (zoals in OpenDuelyst als je lokaal speelt).
// De decks staan in localStorage (fibro_duelyst_decks). Gebruikt door duelyst-ui.js.
import * as S from './duelyst.js?v=1'
import { KAARTEN, LEGERS, GENERAALS, VERZAMELING, DECK_GROOTTE, MAX_ZELFDE } from './duelyst-kaarten.js?v=1'

export const DECK_SLEUTEL = 'fibro_duelyst_decks'
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Mijn decks': 'My decks', 'Nieuw deck': 'New deck', 'Bewerken': 'Edit', 'Verwijderen': 'Delete', 'Terug': 'Back',
  'Kies een leger voor je deck': 'Choose a faction for your deck', 'Kies je generaal': 'Choose your General',
  'Alle kaarten': 'All cards', 'Mijn deck ({n})': 'My deck ({n})', 'Vul aan': 'Fill up', 'Bewaar': 'Save', 'Erbij': 'Add', 'Eraf': 'Remove',
  'Alles': 'All', 'Leger': 'Faction', 'Neutraal': 'Neutral', '{n} van {m} kaarten': '{n} of {m} cards', 'Klaar om te spelen': 'Ready to play',
  'Nog {n} kaarten nodig': '{n} more cards needed', 'Max {n} dezelfde': 'Max {n} of the same', 'Je deck is vol': 'Your deck is full',
  'Nog geen eigen decks. Maak er een!': 'No decks of your own yet. Make one!', 'Weet je zeker dat je "{naam}" wilt weggooien?': 'Are you sure you want to delete "{naam}"?',
  'Ja, weg ermee': 'Yes, delete it', 'Nee': 'No', 'Deck {n}': 'Deck {n}', 'Naam van je deck': 'Name of your deck', 'Bewaard!': 'Saved!',
  'Tik op een kaart om hem te bekijken.': 'Tap a card to look at it.', 'Minion': 'Minion', 'Spreuk': 'Spell', 'Artefact': 'Artifact',
})

export function leesDecks() {
  try { const l = JSON.parse(localStorage.getItem(DECK_SLEUTEL) || '[]'); return Array.isArray(l) ? l.filter(d => d && GENERAALS[d.leger] && Array.isArray(d.kaarten)) : [] } catch (e) { return [] }
}
export function bewaarDecks(lijst) { try { localStorage.setItem(DECK_SLEUTEL, JSON.stringify(lijst)) } catch (e) { } }
export const deckKlaar = d => S.deckFouten(d).length === 0

// De deckbouwer. doos = het element van het spel; teken = { kaartCanvas(c, id, groot), generaal(c, id, maat) }.
// terug() wordt aangeroepen als je klaar bent.
export function openDecks({ doos, teken, terug, geluid = () => {} }) {
  let laag = doos.querySelector('.dd')
  if (!laag) {
    laag = document.createElement('div'); laag.className = 'dd'
    const stijl = document.createElement('style')
    stijl.textContent = `
      .dd{position:absolute;inset:0;z-index:6;background:#1a0a2e;display:flex;flex-direction:column;padding-top:58px;box-sizing:border-box;color:#fff}
      .dd-kop{display:flex;gap:6px;align-items:center;padding:0 8px 6px}
      .dd-kop h2{margin:0;font-size:19px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .dd-kop input{flex:1;min-width:0;font:inherit;font-weight:800;font-size:16px;background:#2a1450;color:#fff;border:0;border-radius:10px;padding:8px 10px}
      .dd button{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;min-height:44px;padding:0 12px}
      .dd button.grijs{background:#3a1d66}
      .dd button:disabled{opacity:.4}
      .dd-inhoud{flex:1;min-height:0;overflow:auto;padding:4px 8px 8px}
      .dd-lijst{display:grid;gap:8px;max-width:560px;margin:0 auto}
      .dd-rij{display:flex;gap:8px;align-items:center;background:#2a1450;border-radius:14px;padding:6px 8px}
      .dd-rij canvas{width:56px;height:56px;flex:none}
      .dd-rij .t{flex:1;min-width:0;line-height:1.3}
      .dd-rij .t small{display:block;opacity:.8}
      .dd-filter{display:flex;gap:5px;flex-wrap:nowrap;overflow-x:auto;padding:0 8px 6px;scrollbar-width:none}
      .dd-filter::-webkit-scrollbar{display:none}
      .dd-filter button{flex:none}
      .dd-filter button{min-height:36px;padding:0 10px;font-size:14px;background:#3a1d66}
      .dd-filter button.aan{background:#8b3fd1;box-shadow:0 0 0 2px #c084fc}
      .dd-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
      .dd-kaart{position:relative;height:108px;border-radius:10px;background:#2a1450;padding:0!important;min-height:0!important}
      .dd-kaart canvas{position:absolute;inset:0;width:100%;height:100%}
      .dd-kaart.kies{box-shadow:0 0 0 3px #c084fc}
      .dd-kaart .tel{position:absolute;right:4px;top:4px;background:#59d17a;color:#08210f;border-radius:9px;padding:1px 6px;font-size:13px;font-weight:900}
      .dd-info{background:#22103f;padding:6px 10px;font-size:13px;line-height:1.3;min-height:58px;display:flex;gap:8px;align-items:center}
      .dd-info .t{flex:1;min-width:0}
      .dd-onder{display:flex;gap:8px;padding:6px 8px 8px}
      .dd-onder button{flex:1;min-height:48px}
      .dd-stand{padding:0 8px 4px;font-size:13px;opacity:.9}
      .dd-stand.goed{color:#59d17a;opacity:1;font-weight:800}
      .dd-legers{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;max-width:560px;margin:0 auto}
      .dd-legers button{display:flex;flex-direction:column;align-items:center;padding:6px 6px 10px;background:#2a1450}
      .dd-legers canvas{width:84px;height:84px}
      .dd-legers small{display:block;font-weight:600;font-size:12px;opacity:.85}`
    laag.appendChild(stijl)
    const binnen = document.createElement('div'); binnen.className = 'dd-binnen'; binnen.style.cssText = 'display:contents'
    laag.appendChild(binnen)
    doos.appendChild(laag)
  }
  const binnen = laag.querySelector('.dd-binnen')
  laag.style.display = 'flex'
  const sluit = () => { laag.style.display = 'none'; binnen.innerHTML = ''; terug() }
  const knop = (tekst, f, cls = '', keus) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = tekst; if (cls) b.className = cls; if (keus) b.dataset.keus = keus; b.onclick = () => { geluid(); f() }; return b }
  const kop = (titel, terugF) => { const k = document.createElement('div'); k.className = 'dd-kop'; k.appendChild(knop('←', terugF, 'grijs', 'terug')); const h = document.createElement('h2'); h.textContent = titel; k.appendChild(h); return k }

  // ——— de lijst met decks ———
  function lijst() {
    binnen.innerHTML = ''
    binnen.appendChild(kop('🃏 ' + T('Mijn decks'), sluit))
    const inh = document.createElement('div'); inh.className = 'dd-inhoud'
    const l = document.createElement('div'); l.className = 'dd-lijst'
    const decks = leesDecks()
    if (!decks.length) { const p = document.createElement('p'); p.textContent = T('Nog geen eigen decks. Maak er een!'); p.style.textAlign = 'center'; l.appendChild(p) }
    decks.forEach((d, i) => {
      const r = document.createElement('div'); r.className = 'dd-rij'; r.dataset.deck = i
      r.style.boxShadow = `inset 4px 0 0 ${LEGERS[d.leger].kleur}`
      const c = document.createElement('canvas'); r.appendChild(c)
      const t = document.createElement('div'); t.className = 't'
      const klaar = deckKlaar(d)
      t.innerHTML = `<b></b><small>${T(LEGERS[d.leger].naam)} · ${KAARTEN[d.generaal].naam} · ${klaar ? '✅ ' + T('Klaar om te spelen') : T('{n} van {m} kaarten', { n: d.kaarten.length, m: DECK_GROOTTE - 1 })}</small>`
      t.querySelector('b').textContent = d.naam || T('Deck {n}', { n: i + 1 })
      r.appendChild(t)
      r.appendChild(knop('✏️', () => bewerk(i), 'grijs', 'bewerk'))
      r.appendChild(knop('🗑', () => weg(i), 'grijs', 'weg'))
      l.appendChild(r)
      requestAnimationFrame(() => teken.generaal(c, d.generaal, 56))
    })
    inh.appendChild(l); binnen.appendChild(inh)
    const o = document.createElement('div'); o.className = 'dd-onder'
    o.appendChild(knop('＋ ' + T('Nieuw deck'), kiesLeger, '', 'nieuw'))
    binnen.appendChild(o)
  }
  function weg(i) {
    const decks = leesDecks(), d = decks[i]
    binnen.innerHTML = ''
    binnen.appendChild(kop(T('Verwijderen'), lijst))
    const inh = document.createElement('div'); inh.className = 'dd-inhoud'
    const p = document.createElement('p'); p.style.textAlign = 'center'; p.textContent = T('Weet je zeker dat je "{naam}" wilt weggooien?', { naam: d.naam || T('Deck {n}', { n: i + 1 }) })
    inh.appendChild(p); binnen.appendChild(inh)
    const o = document.createElement('div'); o.className = 'dd-onder'
    o.appendChild(knop(T('Ja, weg ermee'), () => { decks.splice(i, 1); bewaarDecks(decks); lijst() }, '', 'ja'))
    o.appendChild(knop(T('Nee'), lijst, 'grijs', 'nee'))
    binnen.appendChild(o)
  }

  // ——— een nieuw deck: leger en generaal ———
  function kiesLeger() {
    binnen.innerHTML = ''
    binnen.appendChild(kop(T('Kies een leger voor je deck'), lijst))
    const inh = document.createElement('div'); inh.className = 'dd-inhoud'
    const r = document.createElement('div'); r.className = 'dd-legers'
    for (const l of LEGERS.slice(1)) {
      const b = knop('', () => kiesGeneraal(l.id), '', 'leger-' + l.id)
      b.style.boxShadow = `inset 0 -4px 0 ${l.kleur}`
      const c = document.createElement('canvas'); b.appendChild(c)
      const n = document.createElement('div'); n.innerHTML = `${T(l.naam)}<small>${T(l.uitleg[0])}</small>`; b.appendChild(n)
      r.appendChild(b)
      requestAnimationFrame(() => teken.generaal(c, GENERAALS[l.id][0], 84))
    }
    inh.appendChild(r); binnen.appendChild(inh)
  }
  function kiesGeneraal(leger) {
    binnen.innerHTML = ''
    binnen.appendChild(kop(T('Kies je generaal'), kiesLeger))
    const inh = document.createElement('div'); inh.className = 'dd-inhoud'
    const r = document.createElement('div'); r.className = 'dd-legers'
    for (const id of GENERAALS[leger]) {
      const b = knop('', () => { const decks = leesDecks(); decks.push({ naam: T('Deck {n}', { n: decks.length + 1 }), leger, generaal: id, kaarten: [] }); bewaarDecks(decks); bewerk(decks.length - 1) }, '', 'generaal-' + id)
      b.style.boxShadow = `inset 0 -4px 0 ${LEGERS[leger].kleur}`
      const c = document.createElement('canvas'); b.appendChild(c)
      const n = document.createElement('div'); n.innerHTML = `${KAARTEN[id].naam}<small></small>`; n.querySelector('small').textContent = T(KAARTEN[id].tekst[0]); b.appendChild(n)
      r.appendChild(b)
      requestAnimationFrame(() => teken.generaal(c, id, 84))
    }
    inh.appendChild(r); binnen.appendChild(inh)
  }

  // ——— een deck bewerken ———
  function bewerk(i) {
    const decks = leesDecks()
    const d = decks[i]
    let filterMana = 'alle', filterSoort = 'alles', alleenDeck = false, gekozen = null
    binnen.innerHTML = ''
    const k = document.createElement('div'); k.className = 'dd-kop'
    k.appendChild(knop('←', () => { bewaar(); lijst() }, 'grijs', 'terug'))
    const naam = document.createElement('input'); naam.value = d.naam || ''; naam.placeholder = T('Naam van je deck'); naam.maxLength = 30; naam.className = 'dd-naam'
    naam.oninput = () => { d.naam = naam.value }
    k.appendChild(naam); binnen.appendChild(k)
    const stand = document.createElement('div'); stand.className = 'dd-stand'; binnen.appendChild(stand)
    const filter = document.createElement('div'); filter.className = 'dd-filter'; binnen.appendChild(filter)
    const inh = document.createElement('div'); inh.className = 'dd-inhoud'; binnen.appendChild(inh)
    const info = document.createElement('div'); info.className = 'dd-info'; binnen.appendChild(info)
    const o = document.createElement('div'); o.className = 'dd-onder'; binnen.appendChild(o)
    const knopVul = knop(T('Vul aan'), () => { Object.assign(d, S.vulAan(d, Date.now() % 100000)); toon() }, 'grijs', 'vul')
    const knopBewaar = knop('💾 ' + T('Bewaar'), () => { bewaar(); geluid(); stand.textContent = T('Bewaard!') }, '', 'bewaar')
    o.appendChild(knopVul); o.appendChild(knopBewaar)
    const tel = id => d.kaarten.filter(x => x === id).length
    function bewaar() { const l = leesDecks(); l[i] = { ...d, kaarten: d.kaarten.slice() }; bewaarDecks(l) }
    function toonFilter() {
      filter.innerHTML = ''
      const f = (tekst, aan, fn, keus) => { const b = knop(tekst, fn, aan ? 'aan' : '', keus); filter.appendChild(b) }
      f(T('Alle kaarten'), !alleenDeck, () => { alleenDeck = false; toon() }, 'alle')
      f(T('Mijn deck ({n})', { n: d.kaarten.length }), alleenDeck, () => { alleenDeck = true; toon() }, 'deck')
      for (const m of ['alle', 0, 1, 2, 3, 4, 5, 6, '7+']) f(m === 'alle' ? '💧' : String(m), filterMana === m, () => { filterMana = m; toon() }, 'mana-' + m)
      for (const [s, t] of [['alles', T('Alles')], ['eenheid', T('Minion')], ['spreuk', T('Spreuk')], ['artefact', T('Artefact')], ['leger', T(LEGERS[d.leger].naam)], ['neutraal', T('Neutraal')]]) f(t, filterSoort === s, () => { filterSoort = s; toon() }, 'soort-' + s)
    }
    function toonInfo() {
      info.innerHTML = ''
      const t = document.createElement('div'); t.className = 't'
      if (!gekozen) { t.textContent = T('Tik op een kaart om hem te bekijken.'); info.appendChild(t); return }
      const kk = KAARTEN[gekozen]
      const stats = kk.soort === 'eenheid' ? ` · ⚔️${kk.atk} ❤️${kk.hp}` : ''
      t.innerHTML = `<b></b> · 💧${kk.mana}${stats} <small>(${tel(gekozen)}/${MAX_ZELFDE})</small><br><span></span>`
      t.querySelector('b').textContent = kk.naam; t.querySelector('span').textContent = T(kk.tekst[0]) || ''
      info.appendChild(t)
      const plus = knop('＋', () => voeg(gekozen, 1), '', 'erbij'), min = knop('−', () => voeg(gekozen, -1), 'grijs', 'eraf')
      plus.disabled = tel(gekozen) >= MAX_ZELFDE || d.kaarten.length >= DECK_GROOTTE - 1; min.disabled = tel(gekozen) === 0
      plus.setAttribute('aria-label', T('Erbij')); min.setAttribute('aria-label', T('Eraf'))
      info.appendChild(min); info.appendChild(plus)
    }
    function voeg(id, n) {
      if (n > 0) {
        if (d.kaarten.length >= DECK_GROOTTE - 1) { stand.textContent = T('Je deck is vol'); return }
        if (tel(id) >= MAX_ZELFDE) { stand.textContent = T('Max {n} dezelfde', { n: MAX_ZELFDE }); return }
        d.kaarten.push(id)
      } else { const j = d.kaarten.lastIndexOf(id); if (j >= 0) d.kaarten.splice(j, 1) }
      toon(false)
    }
    function toon(scroll = true) {
      const klaar = deckKlaar(d)
      stand.className = 'dd-stand' + (klaar ? ' goed' : '')
      stand.textContent = (klaar ? '✅ ' + T('Klaar om te spelen') : T('Nog {n} kaarten nodig', { n: DECK_GROOTTE - 1 - d.kaarten.length })) + ' · ' + T('{n} van {m} kaarten', { n: d.kaarten.length, m: DECK_GROOTTE - 1 })
      knopVul.disabled = d.kaarten.length >= DECK_GROOTTE - 1
      toonFilter(); toonInfo()
      let ids = VERZAMELING.filter(id => S.magInDeck(id, d.leger))
      if (alleenDeck) ids = ids.filter(id => tel(id) > 0)
      if (filterMana !== 'alle') ids = ids.filter(id => (filterMana === '7+' ? KAARTEN[id].mana >= 7 : KAARTEN[id].mana === filterMana))
      if (['eenheid', 'spreuk', 'artefact'].includes(filterSoort)) ids = ids.filter(id => KAARTEN[id].soort === filterSoort)
      if (filterSoort === 'leger') ids = ids.filter(id => KAARTEN[id].leger === d.leger)
      if (filterSoort === 'neutraal') ids = ids.filter(id => KAARTEN[id].leger === 0)
      ids.sort((a, b) => KAARTEN[a].mana - KAARTEN[b].mana || (KAARTEN[b].leger - KAARTEN[a].leger) || KAARTEN[a].naam.localeCompare(KAARTEN[b].naam))
      const oud = inh.scrollTop
      inh.innerHTML = ''
      const r = document.createElement('div'); r.className = 'dd-raster'
      for (const id of ids) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'dd-kaart' + (gekozen === id ? ' kies' : ''); b.dataset.id = id
        b.setAttribute('aria-label', KAARTEN[id].naam)
        const c = document.createElement('canvas'); b.appendChild(c)
        const n = tel(id); if (n) { const s = document.createElement('span'); s.className = 'tel'; s.textContent = n + '×'; b.appendChild(s) }
        b.onclick = () => { geluid(); if (gekozen === id) voeg(id, 1); else { gekozen = id; toon(false) } }
        r.appendChild(b)
        requestAnimationFrame(() => teken.kaartCanvas(c, id, true))
      }
      inh.appendChild(r)
      if (!scroll) inh.scrollTop = oud
    }
    toon()
  }
  lijst()
  return { lijst, bewerk }
}
