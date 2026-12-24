// widgetgroepen.js (v1, 16 dec 2026, Marcel: "bij Stijl > Widgets de widgets indelen in social/widgets/games, zodat je
// niet door een lange lijst hoeft te scrollen").
//
// In gewone woorden: bovenaan Stijl > Widgets staan drie knoppen: Sociaal, Widgets en Games. Je ziet alleen de widgets
// van de knop die je kiest. De keuze blijft bewaard op dit toestel.
//   Sociaal  = wat je met je vrienden deelt (gastenboek, mood, foto's, poll, quiz, Mastodon, ...)
//   Widgets  = handige dingen op je Home (weer, klok, radio, RSS, countdown, layouts uit de Store, ...)
//   Games    = alle spellen, en widgets die een spel zijn (Geomon, Lucky Spin, Casino)
// Een nieuwe widget komt vanzelf bij Widgets. Hoort hij bij Sociaal, zet zijn id dan in SOCIAAL hieronder.
// Een spel (id 'spel_...') of een widget uit widgets.js met ookBijGames komt vanzelf bij Games.

export const GROEPEN = ['sociaal', 'widgets', 'games']
export const SOCIAAL = ['gastenboek', 'gastenboek_effen', 'mood', 'muziek', 'video', 'fotos', 'fotos2x2', 'fotosgroot',
  'fotosbanner', 'fotos1x3', 'fotosfeatured', 'fotosmasonry', 'fotoszwevend', 'poll', 'quiz', 'quote', 'vragen', 'links',
  'locatie', 'agenda', 'achievements', 'mastodon', 'peertube', 'opdekast']
const GAMES = ['casino', 'game']
const SLEUTEL = 'fibro_widgetgroep'

// Bij welke groep hoort deze widget? w = de regel uit widgets.js (mag leeg zijn)
export function groepVan(id, w = null) {
  id = String(id || '')
  if (id.startsWith('spel_') || GAMES.includes(id) || w?.ookBijGames) return 'games'
  if (SOCIAAL.includes(id)) return 'sociaal'
  return 'widgets'
}

export function bewaardeGroep(opslag = globalThis.localStorage) {
  try { const g = opslag?.getItem(SLEUTEL); return GROEPEN.includes(g) ? g : 'sociaal' } catch { return 'sociaal' }
}

// Laat alleen de lijst van groep g zien (de andere lijsten gaan dicht), en zet de goede knop aan.
export function kiesGroep(paneel, g, opslag = globalThis.localStorage) {
  if (!paneel || !GROEPEN.includes(g)) return
  for (const blok of paneel.querySelectorAll('[data-widgetgroep]')) blok.hidden = blok.dataset.widgetgroep !== g
  for (const knop of paneel.querySelectorAll('[data-groepknop]')) {
    const aan = knop.dataset.groepknop === g
    knop.classList.toggle('aan', aan)
    knop.setAttribute('aria-selected', aan ? 'true' : 'false')
    knop.tabIndex = aan ? 0 : -1
  }
  try { opslag?.setItem(SLEUTEL, g) } catch {}
}

// Een rij (widgetRij-...) in de lijst van zijn groep zetten. Geeft false als die lijst er niet is.
export function zetInGroep(paneel, rij, id, w = null) {
  const lijst = paneel?.querySelector('[data-widgetgroep="' + groepVan(id, w) + '"] .widget-list')
  if (!lijst || !rij) return false
  if (rij.parentNode !== lijst) lijst.appendChild(rij)
  return true
}

// De knoppen laten werken: tikken, en met de pijltjes naar links en rechts (voor een toetsenbord).
export function startWidgetGroepen(paneel, opslag = globalThis.localStorage) {
  if (!paneel) return
  const knoppen = [...paneel.querySelectorAll('[data-groepknop]')]
  for (const knop of knoppen) {
    knop.addEventListener('click', () => kiesGroep(paneel, knop.dataset.groepknop, opslag))
    knop.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const i = knoppen.indexOf(knop), n = knoppen[(i + (e.key === 'ArrowRight' ? 1 : knoppen.length - 1)) % knoppen.length]
      e.preventDefault(); n.click(); n.focus()
    })
  }
  kiesGroep(paneel, bewaardeGroep(opslag), opslag)
}
