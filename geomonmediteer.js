// geomonmediteer.js (v1, 6 dec 2026, Marcel) - Yogi mediteert: hij zweeft met zijn ogen dicht, en af en toe landt hij
// even op de grond en spiekt hij met één oog. Daarna sluit hij zijn oog weer en zweeft hij verder.
//
// Voor elke soort met mediteert: true (geomon.js) en een plaatje houdingen.spiek. Werkt op elk plaatje dat in een
// "ballon" zweeft (de widget op Home, het gevecht, de arena).
//   const stop = mediteer(img, ballon, soort, { magNu })   magNu(): mag hij nu landen? (bv. alleen in de houding 'voor')
// Met "minder beweging" aan op je telefoon doet hij niets (dan zweeft hij ook niet).
// Voor tests: mediteer(..., { eerste: 50, wacht: [100, 100] }) en het plaatje krijgt data-mediteert = 'zweeft' | 'geland' | 'spiekt'.

const CSS = `
.gm-geland{animation:none!important;transform:translateY(5%);transition:transform .6s ease-in}
@media (prefers-reduced-motion:reduce){.gm-geland{transform:none;transition:none}}
`
function zetCss() {
  if (typeof document === 'undefined' || document.getElementById('gm-mediteer-css')) return
  const s = document.createElement('style'); s.id = 'gm-mediteer-css'; s.textContent = CSS; document.head.append(s)
}

export function mediteer(img, ballon, soort, { magNu = () => true, eerste = null, wacht = [9000, 17000], land = 650, spiek = 1300 } = {}) {
  if (!img || !ballon || !soort?.mediteert || !soort.houdingen?.spiek) return () => {}
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {} } catch (e) {}
  zetCss()
  const voor = soort.houdingen.voor || soort.plaatje
  // het spiek-plaatje alvast laden, zodat het meteen klaar is
  try { const p = new Image(); p.src = soort.houdingen.spiek } catch (e) {}
  let klok = 0, weg = false
  const zet = t => { img.dataset.mediteert = t }
  const later = (f, ms) => { klok = setTimeout(() => { if (weg || !img.isConnected) return; f() }, ms) }
  const volgende = (ms = wacht[0] + Math.random() * (wacht[1] - wacht[0])) => later(landen, ms)
  function landen() {
    if (!magNu() || !ballon.classList.contains('zweeft')) { volgende(); return }
    zet('geland'); ballon.classList.add('gm-geland')
    later(() => {
      zet('spiekt'); img.src = soort.houdingen.spiek                // één oog open: even kijken
      later(() => {
        if (magNu()) img.src = voor                                  // oog weer dicht
        zet('zweeft'); ballon.classList.remove('gm-geland')          // en weer omhoog
        volgende()
      }, spiek)
    }, land)
  }
  zet('zweeft')
  volgende(eerste ?? undefined)
  return () => { weg = true; clearTimeout(klok); ballon.classList.remove('gm-geland') }
}
