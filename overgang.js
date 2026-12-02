// overgang.js (v1, 3 dec 2026, Marcel) - een knipper-overgang naar een ander scherm (zoals een gevecht dat begint).
//
// In gewone woorden: het hele scherm knippert drie keer wit en dan schuiven er van boven en onder zwarte balken
// dicht (lang), of het flitst één keer kort. Halverwege wordt klaar() aangeroepen: daar zet je het nieuwe scherm neer,
// zodat het tevoorschijn komt als de balken weg zijn. Wie "minder beweging" heeft aangezet krijgt alleen een rustige fade.
// Uit Geomon (de wilde geomon en de knop Vechten).
//
//   speelOvergang(klaar, { kort, klasse, kleur })
//     kort    false = lang (knipperen + balken, klaar na 860 ms), true = kort (één flits, klaar na 160 ms)
//     klasse  een extra klasse op het element (bijv. voor tests of eigen stijl)
//     kleur   de kleur van de korte flits (standaard het Stekky-paars #c084fc)
//   Geeft het element terug (het ruimt zichzelf op). Het element heeft data-overgang="lang" of "kort".
export const DUUR = { lang: { klaar: 860, weg: 1150 }, kort: { klaar: 160, weg: 320 } }

const STIJL = `
.sk-overgang{position:fixed;inset:0;z-index:9700;pointer-events:none;animation:sk-ov-flits .62s steps(1,end) forwards}
.sk-overgang::before,.sk-overgang::after{content:'';position:absolute;left:0;right:0;height:50%;background:#05010c;transform:scaleY(0)}
.sk-overgang::before{top:0;transform-origin:top;animation:sk-ov-balk .3s .55s ease-in forwards}
.sk-overgang::after{bottom:0;transform-origin:bottom;animation:sk-ov-balk .3s .55s ease-in forwards}
.sk-overgang[data-overgang=kort]{animation:sk-ov-kort .3s steps(1,end) forwards}
.sk-overgang[data-overgang=kort]::before,.sk-overgang[data-overgang=kort]::after{display:none}
@keyframes sk-ov-balk{to{transform:scaleY(1)}}
@keyframes sk-ov-flits{0%{background:#fff}15%{background:transparent}28%{background:#fff}43%{background:transparent}56%{background:#fff}71%,100%{background:transparent}}
@keyframes sk-ov-kort{0%{background:#fff}50%{background:var(--sk-ov-kleur,#c084fc)}100%{background:transparent}}
@keyframes sk-ov-rustig{from{opacity:1}to{opacity:0}}
@media (prefers-reduced-motion:reduce){.sk-overgang,.sk-overgang[data-overgang=kort]{animation:sk-ov-rustig .3s forwards;background:#05010c}.sk-overgang::before,.sk-overgang::after{display:none}}
`

function zetStijl() {
  if (typeof document === 'undefined' || document.getElementById('sk-overgang-stijl')) return
  const s = document.createElement('style'); s.id = 'sk-overgang-stijl'; s.textContent = STIJL
  document.head.append(s)
}

export function speelOvergang(klaar = () => {}, { kort = false, klasse = '', kleur = '' } = {}) {
  zetStijl()
  const soort = kort ? 'kort' : 'lang'
  const f = document.createElement('div')
  f.className = 'sk-overgang' + (klasse ? ' ' + klasse : '')
  f.dataset.overgang = soort
  if (kleur) f.style.setProperty('--sk-ov-kleur', kleur)
  document.body.append(f)
  setTimeout(() => { try { klaar() } catch (e) { console.warn(e) } }, DUUR[soort].klaar)
  setTimeout(() => f.remove(), DUUR[soort].weg)
  return f
}
