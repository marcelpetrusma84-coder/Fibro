// leveleditor.js (v1, 16 dec 2026, Marcel) - de leveleditor voor platformspellen (zoals een "maker"-spel): tegels en
// objecten op een rooster zetten, op de telefoon én op de computer. Het rekenwerk staat in levelbewerk.js; het level is
// tekst voor de platformmotor (platformmotor.js). Gebruikt door Stekky Studio (studio-level-ui.js, 🧱 Leveleditor) en in
// een spel zelf (Sprongbot: 🛠️ Bouw je eigen level). Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden:
//   - Bovenaan de paarse balk (17 dec 2026, Marcel, zoals het menu van Stijl): BOUWEN (Speler, Start/Finish, Blokken,
//     Vijanden, Objecten, Obstakels: een tik opent een lade met de stenen van die groep, met de échte tekening),
//     GEREEDSCHAP (gum, ✋ schuiven, ↶ ↷, groter/kleiner) en LEVEL (⚙️: maat, en wat de host erin zet; ✓ Klaar).
//     Onder in het veld: wat je nu tekent, of het level klopt, en ▶ Uitproberen. De editor vult zijn houder helemaal:
//     de host maakt die houder schermvullend (levelmaker.js, studio-level-ui.js).
//   - Telefoon: tik of sleep met één vinger = tekenen; met twee vingers schuif je het level en zoom je in en uit.
//     Met ✋ schuif je ook met één vinger.
//   - Computer: linkermuisknop = tekenen, rechtermuisknop = gummen, middelste knop of spatie + slepen = schuiven,
//     scrollwiel = schuiven (Ctrl + scrollwiel = zoomen), Ctrl+Z / Ctrl+Y = ongedaan maken / opnieuw.
//   - ↶ ↷ ongedaan maken en opnieuw, ↔ en ↕ het level breder/smaller en hoger/lager.
//   - Onderaan zie je of het level klopt (een begin en een deur) en of de deur te halen is (`kanGehaald`, bijvoorbeeld
//     uitTeSpelen uit platformmotor.js). ▶ Uitproberen roept `opSpelen(kaart)` aan.
//
//   const ed = maakLevelEditor(houder, { kaart, palet, T, tekenTegel, kanGehaald, opSpelen, opVerander })
//     palet:      [{ teken: '#', naam: 'Muur', icoon: '🧱' }, ...]   (teken uit levelbewerk.js TEKENS)
//     tekenTegel: (ctx, teken, x, y, p, { tx, ty, raster }) => true als het spel hem zelf tekende (eigen plaatjes);
//                 anders tekent de editor een eenvoudige vorm
//     kanGehaald: kaart => true/false (mag even duren: de editor wacht tot je stopt met tekenen). Mag ook een Promise geven:
//                 (kaart, stop) => uitTeSpelenLos(...) rekent in stukjes, zodat een trage telefoon niet vastloopt; stop()
//                 zegt dat het antwoord niet meer nodig is (18 dec 2026)
//   Trage telefoon (18 dec 2026): bij schuiven, zoomen en tekenen hooguit één keer per beeldje tekenen; in de lichte stand
//   (lichtestand.js, window.stekkyLicht) een gewone scherpte in plaats van 2x.
//     speelTekst: de tekst op de speelknop (standaard ▶ Uitproberen)
//     vasteHoogte: het level is altijd zo hoog (geen ↕); thema: gaat mee naar tekenTegel (ed.zetThema(t) verandert het)
//     achtergrond: (ctx, b, h, schuif, thema) tekent de achtergrond van het spel achter het level
//     De tegels die je mag zetten komen uit het palet (plus leeg).
//   ed.kaart() -> rijen   ed.zet(rijen)   ed.vernietig()   ed.el
import * as L from './levelbewerk.js?v=1'

const T0 = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Gum': 'Eraser', 'Schuiven': 'Move', 'Ongedaan maken': 'Undo', 'Opnieuw': 'Redo', 'Breedte': 'Width', 'Hoogte': 'Height',
  '▶ Uitproberen': '▶ Try it', '✅ Klopt: het einde is te halen': '✅ All good: the end can be reached',
  '⚠️ Het einde is (nog) niet te halen': '⚠️ The end cannot be reached (yet)', 'Even kijken…': 'Checking…',
  'Zet een begin neer.': 'Place a start.', 'Zet een deur neer.': 'Place a door.', 'Er is meer dan één begin.': 'There is more than one start.',
  'Er is meer dan één deur.': 'There is more than one door.', 'Het level is te klein of te groot.': 'The level is too small or too big.',
  'Muur': 'Wall', 'Plank': 'Platform', 'Stekels': 'Spikes', 'Munt': 'Coin', 'Vijand': 'Enemy', 'Deur': 'Door', 'Begin': 'Start',
  'Twee vingers: schuiven en zoomen': 'Two fingers: move and zoom',
  'Decor': 'Decor', 'Nog geen decor: voeg het toe in Stekky Studio.': 'No decor yet: add it in Stekky Studio.',
  'Bewegend platform ↔': 'Moving platform ↔', 'Bewegend platform ↕': 'Moving platform ↕', 'Wegvallend platform': 'Falling platform', 'Ladder': 'Ladder', 'Trampoline': 'Trampoline', 'Superster': 'Super star', 'Extra leven': 'Extra life', 'Checkpoint': 'Checkpoint',
  'Bouwen': 'Build', 'Gereedschap': 'Tools', 'Camera aan in dit level': 'Camera on in this level', 'Camera uit in dit level': 'Camera off in this level', 'Level': 'Level', 'Klaar': 'Done', 'Vorige': 'Previous', 'Volgende': 'Next',
  'Inzoomen': 'Zoom in', 'Uitzoomen': 'Zoom out', 'Groter': 'Bigger', 'Kleiner': 'Smaller', 'Ongedaan': 'Undo',
  'Speler': 'Player', 'Start/Finish': 'Start/Finish', 'Blokken': 'Blocks', 'Vijanden': 'Enemies', 'Objecten': 'Objects', 'Obstakels': 'Obstacles',
  'Rechtermuisknop = gum · scrollwiel = schuiven · Ctrl + scrollwiel = zoomen': 'Right mouse button = eraser · scroll wheel = move · Ctrl + scroll wheel = zoom',
})

// het standaardpalet: alles wat de platformmotor kent
export const PALET = [
  { teken: '#', naam: 'Muur', icoon: '🧱' }, { teken: '-', naam: 'Plank', icoon: '➖' }, { teken: '^', naam: 'Stekels', icoon: '🔺' },
  { teken: 'o', naam: 'Munt', icoon: '🪙' }, { teken: 'x', naam: 'Vijand', icoon: '👾' }, { teken: 'S', naam: 'Begin', icoon: '🤖' },
  { teken: 'D', naam: 'Deur', icoon: '🚪' },
]
// 18 dec 2026 (Marcel): de nieuwe stenen van de platformmotor, voor het kale platformspel (sjabloon) en Studio.
// Sprongbot heeft ze niet (die tekent ze niet): een spel kiest zelf met EDITOR_PALET = [...PALET, ...PALET_EXTRA].
export const PALET_EXTRA = [
  { teken: 'm', naam: 'Bewegend platform ↔', icoon: '↔️' }, { teken: 'M', naam: 'Bewegend platform ↕', icoon: '↕️' },
  { teken: 'w', naam: 'Wegvallend platform', icoon: '🪵' }, { teken: 'H', naam: 'Ladder', icoon: '🪜' },
  { teken: 'T', naam: 'Trampoline', icoon: '🤸' }, { teken: 'p', naam: 'Superster', icoon: '⭐' }, { teken: 'h', naam: 'Extra leven', icoon: '💖' },
  { teken: 'C', naam: 'Checkpoint', icoon: '🚩' },
]

// ---- de groepen in de paarse balk (17 dec 2026, Marcel: zijn schets) ----
// Een item uit het palet hoort bij één of meer groepen (item.groep, of vanzelf aan de hand van zijn teken).
export const GROEPEN = [
  { id: 'speler', naam: 'Speler', icoon: '🏃' }, { id: 'doel', naam: 'Start/Finish', icoon: '🏁' },
  { id: 'blokken', naam: 'Blokken', icoon: '🧱' }, { id: 'vijanden', naam: 'Vijanden', icoon: '👾' },
  { id: 'objecten', naam: 'Objecten', icoon: '🪙' }, { id: 'obstakels', naam: 'Obstakels', icoon: '🔺' },
]
const VANZELF = { S: ['speler', 'doel'], D: ['doel'], '#': ['blokken'], '-': ['blokken'], b: ['blokken'],
  x: ['vijanden'], l: ['vijanden'], f: ['vijanden'], o: ['objecten'], O: ['objecten'], '^': ['obstakels'], '~': ['obstakels'], v: ['obstakels'],
  m: ['blokken'], M: ['blokken'], w: ['blokken'], H: ['blokken'], T: ['objecten'], p: ['objecten'], h: ['objecten'], C: ['doel'] }
export const groepenVan = item => [].concat(item.groep || VANZELF[item.teken] || ['blokken'])

function zetStijl() {
  if (document.getElementById('lvedStijl')) return
  const st = document.createElement('style'); st.id = 'lvedStijl'
  st.textContent = `
  .lved{position:relative;display:flex;flex-direction:column;gap:8px;width:100%;height:100%;min-height:0;color:#fff;font:14px system-ui,sans-serif;user-select:none;-webkit-user-select:none}
  .lved button{font:inherit;color:inherit;cursor:pointer}
  /* de paarse balk, zoals het menu van Stijl (profile-controls.css) */
  .lved-nav{flex:0 0 auto;padding:9px 6px 6px;border:1px solid rgba(225,200,255,.6);border-radius:19px;background:linear-gradient(145deg,rgba(78,51,105,.97),rgba(27,16,43,.98) 70%);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -2px 0 rgba(0,0,0,.35),0 7px 17px rgba(0,0,0,.35)}
  .lved-rail{display:flex;align-items:stretch;gap:6px;min-width:0}
  .lved-tabs{flex:1;min-width:0;display:flex;gap:12px;padding:0 3px 7px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:rgba(220,188,255,.7) rgba(0,0,0,.22);scroll-behavior:smooth}
  .lved-groep{display:flex;flex:none;flex-direction:column;gap:6px;padding-right:12px;border-right:1px solid rgba(225,200,255,.3)}
  .lved-groep:last-child{padding-right:0;border-right:0}
  .lved-groeplabel{color:#e5d5f4;font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;padding-left:3px}
  .lved-groepknoppen{display:flex;gap:6px}
  .lved-tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:68px;min-height:58px;padding:6px 8px 5px;border:1px solid transparent;border-radius:16px;background:transparent;font-size:12px;font-weight:500;white-space:nowrap}
  .lved-tab b{font-size:22px;line-height:1;font-weight:400}
  .lved-tab.aan{color:#c084fc;border-color:rgba(225,204,255,.28);background:linear-gradient(155deg,rgba(192,132,252,.23),rgba(192,132,252,.12));box-shadow:inset 0 1px 0 #ffffff17,0 3px 8px #0003}
  .lved-leeg{grid-column:1/-1;margin:6px 4px;color:#e5d5f4;font-size:14px}
  .lved-camera:not(.aan) b{opacity:.4;filter:grayscale(1)}
  .lved-tab:disabled{opacity:.3;cursor:default}
  .lved-tab:active:not(:disabled){transform:translateY(1px)}
  .lved-pijl{align-self:center;min-width:32px;min-height:52px;padding:0;border:1px solid rgba(225,200,255,.45);border-radius:10px;background:linear-gradient(145deg,#665075,#30213e);font-size:24px;line-height:1;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 3px 0 #140c20}
  .lved-pijl:disabled{opacity:.26;box-shadow:none;cursor:default}
  /* de lade onder de balk: de stenen van een groep, of de instellingen van het level */
  .lved-la{position:absolute;left:0;right:0;z-index:3;max-height:min(46vh,340px);overflow:auto;padding:12px;border:1px solid rgba(225,200,255,.45);border-radius:18px;background:rgba(27,16,43,.97);box-shadow:0 12px 28px rgba(0,0,0,.5)}
  .lved-la[hidden]{display:none}
  .lved-palet{display:flex;flex-wrap:wrap;gap:10px}
  .lved-item{display:flex;flex-direction:column;align-items:center;gap:6px;width:92px;padding:8px 6px;border:2px solid rgba(225,200,255,.25);border-radius:14px;background:#2b1050;font-size:12px;line-height:1.2;text-align:center}
  .lved-item canvas{width:56px;height:56px;image-rendering:pixelated}
  .lved-item.aan{border-color:#c084fc;background:#4a1d84}
  .lved-item[hidden]{display:none}
  .lved-paneel{display:flex;flex-direction:column;gap:10px}
  .lved-paneel[hidden]{display:none}
  .lved-acties{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .lved-maat{display:flex;align-items:center;gap:4px;background:#2b1050;border-radius:12px;padding:0 4px}
  .lved-maat button{min-width:44px;height:44px;border:0;background:transparent;font-size:20px}
  .lved-maat span{min-width:52px;text-align:center;font-size:14px}
  /* het veld vult de rest */
  .lved-veld{position:relative;flex:1 1 auto;min-height:160px;border-radius:14px;overflow:hidden;background:#12061f;touch-action:none}
  .lved-veld > canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .lved-tip{position:absolute;left:10px;top:8px;font-size:11px;opacity:.6;pointer-events:none}
  .lved-keuze{position:absolute;left:10px;bottom:52px;display:flex;align-items:center;gap:8px;height:44px;padding:0 12px 0 6px;border:1px solid rgba(225,200,255,.45);border-radius:22px;background:rgba(27,16,43,.88)}
  .lved-keuze canvas{width:32px;height:32px;image-rendering:pixelated}
  .lved-status{position:absolute;left:10px;bottom:10px;right:150px;min-height:32px;display:flex;align-items:center;padding:4px 12px;border-radius:16px;background:rgba(27,16,43,.85);font-size:13px;line-height:1.3;pointer-events:none}
  .lved-status.fout{color:#fca5a5}
  .lved-speel{position:absolute;right:10px;bottom:10px;height:52px;padding:0 20px;border:0;border-radius:16px;background:#8b3fd1;font-weight:800;font-size:16px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  `
  document.head.appendChild(st)
}

// eenvoudige vormen in de kleuren van Stekky (als het spel geen eigen plaatje tekent)
export function tekenSimpel(ctx, c, x, y, p, raster, tx, ty) {
  if (c === '#') {
    const boven = !raster[ty - 1] || raster[ty - 1][tx] !== '#'
    ctx.fillStyle = '#351a63'; ctx.fillRect(x, y, p, p)
    ctx.fillStyle = '#2a1350'; ctx.fillRect(x, y + p * 0.85, p, p * 0.15)
    if (boven) { ctx.fillStyle = '#8b3fd1'; ctx.fillRect(x, y, p, p * 0.18) }
  } else if (c === '-') {
    ctx.fillStyle = '#6a2bab'; ctx.fillRect(x, y + p * 0.06, p, p * 0.28); ctx.fillStyle = '#c084fc'; ctx.fillRect(x, y, p, p * 0.16)
  } else if (c === '^') {
    ctx.fillStyle = '#e9e3ff'; ctx.beginPath()
    for (let i = 0; i < 3; i++) { ctx.moveTo(x + i * p / 3, y + p); ctx.lineTo(x + (i + 0.5) * p / 3, y + p * 0.35); ctx.lineTo(x + (i + 1) * p / 3, y + p) }
    ctx.fill()
  } else if (c === 'o') {
    ctx.fillStyle = '#b7791f'; ctx.beginPath(); ctx.arc(x + p / 2, y + p / 2, p * 0.3, 0, 7); ctx.fill()
    ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.arc(x + p / 2, y + p / 2, p * 0.21, 0, 7); ctx.fill()
  } else if (c === 'x') {
    ctx.fillStyle = '#ff5d7a'; ctx.beginPath(); ctx.roundRect(x + p * 0.08, y + p * 0.34, p * 0.84, p * 0.66, p * 0.25); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.fillRect(x + p * 0.3, y + p * 0.5, p * 0.12, p * 0.14); ctx.fillRect(x + p * 0.58, y + p * 0.5, p * 0.12, p * 0.14)
  } else if (c === 'D') {
    ctx.fillStyle = '#14532d'; ctx.fillRect(x + p * 0.05, y - p * 0.95, p * 0.9, p * 1.95)
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = Math.max(2, p * 0.08); ctx.strokeRect(x + p * 0.05, y - p * 0.95, p * 0.9, p * 1.95)
  } else if (c === 'S') {
    ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.roundRect(x + p * 0.16, y + p * 0.12, p * 0.68, p * 0.86, p * 0.16); ctx.fill()
    ctx.fillStyle = '#5ee7e0'; ctx.fillRect(x + p * 0.3, y + p * 0.32, p * 0.4, p * 0.16)
  } else tekenNieuweSteen(ctx, c, x, y, p)
}
// 18 dec 2026: de nieuwe stenen als eenvoudige vormen (ook in het sjabloonspel, zolang er geen plaatje is)
export function tekenNieuweSteen(ctx, c, x, y, p, { schud = 0, aan = false, pijl = true } = {}) {
  if (c === 'm' || c === 'M') {
    ctx.fillStyle = '#0e7490'; ctx.fillRect(x, y, p, p * 0.35); ctx.fillStyle = '#5ee7e0'; ctx.fillRect(x, y, p, p * 0.12)
    if (pijl) {   // in de bouwer: welke kant hij op gaat
      ctx.fillStyle = '#e0f2fe'; ctx.font = '700 ' + Math.round(p * 0.3) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(c === 'm' ? '↔' : '↕', x + p / 2, y + p * 0.62)
    }
  } else if (c === 'w') {
    const dx = schud ? Math.sin(schud * 60) * p * 0.05 : 0
    ctx.fillStyle = '#92400e'; ctx.fillRect(x + dx, y, p, p * 0.3); ctx.fillStyle = '#d97706'; ctx.fillRect(x + dx, y, p, p * 0.1)
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = Math.max(1, p * 0.04); ctx.beginPath(); ctx.moveTo(x + dx + p * 0.3, y + p * 0.05); ctx.lineTo(x + dx + p * 0.42, y + p * 0.28); ctx.moveTo(x + dx + p * 0.7, y + p * 0.08); ctx.lineTo(x + dx + p * 0.6, y + p * 0.28); ctx.stroke()
  } else if (c === 'H') {
    ctx.strokeStyle = '#d6a76c'; ctx.lineWidth = Math.max(2, p * 0.09); ctx.beginPath()
    ctx.moveTo(x + p * 0.22, y); ctx.lineTo(x + p * 0.22, y + p); ctx.moveTo(x + p * 0.78, y); ctx.lineTo(x + p * 0.78, y + p)
    for (const f of [0.2, 0.5, 0.8]) { ctx.moveTo(x + p * 0.22, y + p * f); ctx.lineTo(x + p * 0.78, y + p * f) }
    ctx.stroke()
  } else if (c === 'T') {
    ctx.fillStyle = '#334155'; ctx.fillRect(x + p * 0.1, y + p * 0.55, p * 0.08, p * 0.45); ctx.fillRect(x + p * 0.82, y + p * 0.55, p * 0.08, p * 0.45)
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(x + p * 0.02, y + p * 0.4, p * 0.96, p * 0.2, p * 0.1); ctx.fill()
    ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = Math.max(1, p * 0.05); ctx.beginPath(); ctx.moveTo(x + p * 0.25, y + p * 0.3); ctx.lineTo(x + p * 0.5, y + p * 0.12); ctx.lineTo(x + p * 0.75, y + p * 0.3); ctx.stroke()
  } else if (c === 'p') {
    ctx.fillStyle = '#facc15'; ctx.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.17 : 0.4) * p; ctx.lineTo(x + p / 2 + Math.cos(a) * r, y + p / 2 + Math.sin(a) * r) }
    ctx.closePath(); ctx.fill()
  } else if (c === 'h') {
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); const cx = x + p / 2, cy = y + p * 0.42, r = p * 0.17
    ctx.arc(cx - r, cy, r, Math.PI, 0); ctx.arc(cx + r, cy, r, Math.PI, 0); ctx.lineTo(cx, y + p * 0.82); ctx.closePath(); ctx.fill()
  } else if (c === 'C') {
    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(x + p * 0.3, y - p * 0.9, p * 0.08, p * 1.9)
    ctx.fillStyle = aan ? '#22c55e' : '#ef4444'; ctx.beginPath(); ctx.moveTo(x + p * 0.38, y - p * 0.9); ctx.lineTo(x + p * 0.9, y - p * 0.65); ctx.lineTo(x + p * 0.38, y - p * 0.4); ctx.closePath(); ctx.fill()
  } else return false
  return true
}

export function maakLevelEditor(houder, { kaart, palet = PALET, T = T0, tekenTegel = null, kanGehaald = null, opSpelen = null, opVerander = null, speelTekst = '', vasteHoogte = 0, thema = '', achtergrond = null, levelPaneel = null, opKlaar = null, camera = null, decor = null } = {}) {
  const tekens = L.tekensVan(palet)
  zetStijl()
  const el = document.createElement('div'); el.className = 'lved'
  el.innerHTML = '<nav class="lved-nav"><div class="lved-rail"><button type="button" class="lved-pijl lved-pijl-l" aria-label="' + T('Vorige') + '">‹</button>'
    + '<div class="lved-tabs" role="toolbar"></div><button type="button" class="lved-pijl lved-pijl-r" aria-label="' + T('Volgende') + '">›</button></div></nav>'
    + '<div class="lved-la" hidden><div class="lved-palet"></div><div class="lved-paneel" hidden><div class="lved-extra"></div><div class="lved-acties lved-maten"></div></div></div>'
    + '<div class="lved-veld"><canvas></canvas><div class="lved-tip"></div>'
    + '<button type="button" class="lved-keuze"><canvas width="64" height="64"></canvas><span></span></button>'
    + '<div class="lved-status" aria-live="polite"></div>' + (opSpelen ? '<button type="button" class="lved-speel"></button>' : '') + '</div>'
  houder.append(el)
  const veld = el.querySelector('.lved-veld'), canvas = veld.querySelector('canvas'), ctx = canvas.getContext('2d')
  const statusEl = el.querySelector('.lved-status'), la = el.querySelector('.lved-la'), tabsEl = el.querySelector('.lved-tabs')
  const paletEl = el.querySelector('.lved-palet'), paneel = el.querySelector('.lved-paneel'), maatEl = el.querySelector('.lved-maten')
  const keuzeEl = el.querySelector('.lved-keuze')
  const muis = !!(window.matchMedia && matchMedia('(pointer: fine)').matches)
  el.querySelector('.lved-tip').textContent = muis ? T('Rechtermuisknop = gum · scrollwiel = schuiven · Ctrl + scrollwiel = zoomen') : T('Twee vingers: schuiven en zoomen')

  let raster = L.naarRaster(kaart && kaart.length ? kaart : L.leegLevel())
  const gesch = L.maakGeschiedenis(150)
  let gekozen = (palet.find(x => x.teken === '#') || palet[0]).teken, gereedschap = 'teken'   // teken | gum | hand
  let p = 32, camX = 0, camY = 0, dpr = 1, wijs = null, open = null   // open: welke groep (of 'level') in de lade staat
  const B = () => raster[0].length, H = () => raster.length
  // 18 dec 2026 (Marcel): DECOR (alleen in Stekky Studio, het kale platformspel): wolken, bomen, gras op een vakje, achter of
  // vóór de speler; je loopt er niet tegenaan. decor = { soorten: [{ id, naam, voor }], tekenStuk(ctx, id, x, y, P), lijst:
  // [{ d, x, y }], opVerander(lijst) }. Het decor gaat mee in ongedaan maken.
  let decorLijst = decor ? (decor.lijst || []).map(d => ({ d: d.d, x: d.x, y: d.y })) : null
  let gekozenDecor = decor && decor.soorten && decor.soorten[0] ? decor.soorten[0].id : null
  const DECOR_REGEL = '\u0001'
  const stand = () => decorLijst ? [...api.kaart(), DECOR_REGEL + JSON.stringify(decorLijst)] : api.kaart()
  const herstel = r => {
    if (decorLijst && r.length && String(r[r.length - 1]).startsWith(DECOR_REGEL)) { decorLijst = JSON.parse(r[r.length - 1].slice(1)); r = r.slice(0, -1) }
    raster = L.naarRaster(r)
  }
  const decorOp = (tx, ty) => decorLijst ? decorLijst.findIndex(d => d.x === tx && d.y === ty) : -1
  const decorSoort = id => (decor && decor.soorten || []).find(s => s.id === id) || null

  // ---- de paarse balk ----
  const knop = (ouder, inhoud, titel, klik, klas = '') => {
    const k = document.createElement('button'); k.type = 'button'; k.innerHTML = inhoud; k.title = titel; k.setAttribute('aria-label', titel)
    if (klas) k.className = klas
    k.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); klik() }); ouder.append(k); return k
  }
  const groep = (label) => {
    const g = document.createElement('div'); g.className = 'lved-groep'
    g.innerHTML = '<span class="lved-groeplabel"></span><div class="lved-groepknoppen"></div>'
    g.firstChild.textContent = label; tabsEl.append(g); return g.lastChild
  }
  const tab = (ouder, icoon, naam, klik, extraKlas = '') => knop(ouder, '<b>' + icoon + '</b><span></span>', naam, klik, 'lved-tab ' + extraKlas)
  const metNaam = (k, naam) => { k.querySelector('span').textContent = naam; return k }
  const bouwen = groep(T('Bouwen'))
  const groepTabs = GROEPEN.filter(g => palet.some(x => groepenVan(x).includes(g.id)))
    .map(g => { const k = metNaam(tab(bouwen, g.icoon, T(g.naam), () => openLa(g.id)), T(g.naam)); k.dataset.groep = g.id; return k })
  if (decor) { const k = metNaam(tab(bouwen, '🌳', T('Decor'), () => openLa('decor'), 'lved-decortab'), T('Decor')); k.dataset.groep = 'decor'; groepTabs.push(k) }
  const gereed = groep(T('Gereedschap')); gereed.classList.add('lved-acties')
  const gumKnop = metNaam(tab(gereed, '🧽', T('Gum'), () => { kies('gum'); sluitLa() }), T('Gum'))
  const handKnop = metNaam(tab(gereed, '✋', T('Schuiven'), () => { kies('hand'); sluitLa() }), T('Schuiven'))
  const terugKnop = metNaam(tab(gereed, '↶', T('Ongedaan maken'), ongedaan), T('Ongedaan'))
  const vooruitKnop = metNaam(tab(gereed, '↷', T('Opnieuw'), opnieuw), T('Opnieuw'))
  metNaam(tab(gereed, '＋', T('Inzoomen'), () => zoom(1.25, canvas.width / 2, canvas.height / 2)), T('Groter'))
  metNaam(tab(gereed, '－', T('Uitzoomen'), () => zoom(0.8, canvas.width / 2, canvas.height / 2)), T('Kleiner'))
  const levelGroep = groep(T('Level'))
  const levelKnop = metNaam(tab(levelGroep, '⚙️', T('Level'), () => openLa('level')), T('Level'))
  // 18 dec 2026 (Marcel): 📹 op de balk: mag de camera aan in dit level (samen rustig lopen, spelcamera.js)
  // camera = { aan, opWissel(aan) }; zetCamera(aan) zet het knopje (bij een ander level)
  let cameraAan = !!(camera && camera.aan), cameraKnop = null
  const toonCamera = () => { if (!cameraKnop) return; cameraKnop.classList.toggle('aan', cameraAan); cameraKnop.setAttribute('aria-pressed', String(cameraAan))
    cameraKnop.title = cameraAan ? T('Camera aan in dit level') : T('Camera uit in dit level') }
  if (camera) { cameraKnop = metNaam(tab(levelGroep, '📹', T('Camera'), () => { cameraAan = !cameraAan; toonCamera(); camera.opWissel && camera.opWissel(cameraAan) }, 'lved-camera'), T('Camera')); toonCamera() }
  let klaarKnop = null
  if (opKlaar) klaarKnop = metNaam(tab(levelGroep, '✓', T('Klaar'), () => opKlaar(api.kaart()), 'lved-klaar'), T('Klaar'))
  // pijltjes: de balk opzij schuiven
  const pijlL = el.querySelector('.lved-pijl-l'), pijlR = el.querySelector('.lved-pijl-r')
  const pijlen = () => { pijlL.disabled = tabsEl.scrollLeft <= 2; pijlR.disabled = tabsEl.scrollLeft + tabsEl.clientWidth >= tabsEl.scrollWidth - 2 }
  pijlL.onclick = () => { tabsEl.scrollLeft -= tabsEl.clientWidth * 0.7; setTimeout(pijlen, 350) }
  pijlR.onclick = () => { tabsEl.scrollLeft += tabsEl.clientWidth * 0.7; setTimeout(pijlen, 350) }
  tabsEl.addEventListener('scroll', pijlen, { passive: true })
  setTimeout(pijlen, 0)

  // ---- de lade: de stenen van een groep (met de échte tekening), of het level ----
  function tekenPlaatje(c, teken) {
    const g = c.getContext('2d'), z = c.width, ruim = teken === 'D' || teken === 'C' ? 0.5 : 0.75, q = Math.round(z * ruim)
    g.clearRect(0, 0, z, z)
    const rij = Array(3).fill(L.LEEG); const rs = [rij.slice(), rij.slice(), rij.slice()]; rs[1][1] = teken
    const x = (z - q) / 2, y = teken === 'D' || teken === 'C' ? z / 2 : (z - q) / 2
    if (!(tekenTegel && tekenTegel(g, teken, x, y, q, { tx: 1, ty: 1, raster: rs, thema }))) tekenSimpel(g, teken, x, y, q, rs, 1, 1)
  }
  const items = palet.map(x => {
    const k = knop(paletEl, '<canvas width="64" height="64"></canvas><span></span>', T(x.naam), () => { kies('teken', x.teken); sluitLa() }, 'lved-item')
    k.querySelector('span').textContent = T(x.naam); k.dataset.teken = x.teken; k.groepen = groepenVan(x); return k
  })
  // het decor in de lade (of een uitleg als er nog geen decor is)
  function tekenDecorPlaatje(c, id) {
    const g = c.getContext('2d'), z = c.width, s = decorSoort(id); g.clearRect(0, 0, z, z)
    if (!s || !decor.tekenStuk) return
    const maat = Math.max(1, s.maat || 1), P = z * 0.8 / maat
    decor.tekenStuk(g, id, (z - P) / 2, z * 0.9 - P, P)
  }
  const decorItems = !decor ? [] : (decor.soorten || []).map(s => {
    const k = knop(paletEl, '<canvas width="64" height="64"></canvas><span></span>', s.naam, () => { kies('decor', null, s.id); sluitLa() }, 'lved-item lved-decor')
    k.querySelector('span').textContent = s.naam + (s.voor ? ' ⬆' : ''); k.dataset.decor = s.id; k.groepen = ['decor']; return k
  })
  if (decor && !decorItems.length) { const leeg = document.createElement('p'); leeg.className = 'lved-leeg'; leeg.textContent = T('Nog geen decor: voeg het toe in Stekky Studio.'); leeg.groepen = ['decor']; paletEl.append(leeg); decorItems.push(leeg) }
  const plaatjes = () => { items.forEach(k => tekenPlaatje(k.querySelector('canvas'), k.dataset.teken)); decorItems.forEach(k => k.dataset.decor && tekenDecorPlaatje(k.querySelector('canvas'), k.dataset.decor)); keuzeTonen() }
  function openLa(wat) {
    if (open === wat && !la.hidden) { sluitLa(); return }
    open = wat; la.hidden = false
    paneel.hidden = wat !== 'level'; paletEl.hidden = wat === 'level'
    items.forEach(k => { k.hidden = wat === 'level' || !k.groepen.includes(wat) })
    decorItems.forEach(k => { k.hidden = wat !== 'decor' })
    groepTabs.forEach(k => k.classList.toggle('aan', k.dataset.groep === wat)); levelKnop.classList.toggle('aan', wat === 'level')
    la.style.top = (el.querySelector('.lved-nav').offsetHeight + 6) + 'px'
    plaatjes()
  }
  function sluitLa() { la.hidden = true; open = null; groepTabs.forEach(k => k.classList.remove('aan')); levelKnop.classList.remove('aan') }
  // de maat van het level staat bij ⚙️ Level
  const maatKnop = (titel, wat) => {
    const doos = document.createElement('div'); doos.className = 'lved-maat'
    knop(doos, '−', titel + ' −', () => maat(wat, -1))
    const s = document.createElement('span'); doos.append(s)
    knop(doos, '+', titel + ' +', () => maat(wat, 1))
    doos.title = titel; maatEl.append(doos); return s
  }
  const breedEl = maatKnop(T('Breedte'), 'b'), hoogEl = maatKnop(T('Hoogte'), 'h')
  if (vasteHoogte) hoogEl.parentElement.style.display = 'none'   // een spel met een vaste hoogte (Runner & Gunner)
  if (levelPaneel) levelPaneel(el.querySelector('.lved-extra'))   // de plek van de host: naam, gebied, levels
  const speelKnop = el.querySelector('.lved-speel')
  if (speelKnop) { speelKnop.textContent = speelTekst || T('▶ Uitproberen'); speelKnop.onclick = () => { sluitLa(); opSpelen(api.kaart()) } }
  keuzeEl.addEventListener('click', e => { e.stopPropagation(); if (gereedschap === 'decor') { openLa('decor'); return } if (gereedschap !== 'teken') return; const g = groepenVan(palet.find(x => x.teken === gekozen) || {}); openLa(g[0]) })

  function keuzeTonen() {
    const c = keuzeEl.querySelector('canvas'), naam = keuzeEl.querySelector('span')
    if (gereedschap === 'teken') { c.hidden = false; tekenPlaatje(c, gekozen); const it = palet.find(x => x.teken === gekozen); naam.textContent = it ? T(it.naam) : '' }
    else if (gereedschap === 'decor') { c.hidden = false; tekenDecorPlaatje(c, gekozenDecor); const s = decorSoort(gekozenDecor); naam.textContent = s ? s.naam : '' }
    else { c.hidden = true; naam.textContent = gereedschap === 'gum' ? '🧽 ' + T('Gum') : '✋ ' + T('Schuiven') }
  }
  function kies(soort, teken, decorId) {
    if (soort === 'decor' && !decorSoort(decorId || gekozenDecor)) soort = 'teken'
    gereedschap = soort; if (teken) gekozen = teken; if (decorId) gekozenDecor = decorId
    items.forEach(k => k.classList.toggle('aan', soort === 'teken' && k.dataset.teken === gekozen))
    decorItems.forEach(k => k.classList.toggle('aan', soort === 'decor' && k.dataset.decor === gekozenDecor))
    gumKnop.classList.toggle('aan', soort === 'gum'); handKnop.classList.toggle('aan', soort === 'hand')
    veld.style.cursor = soort === 'hand' ? 'grab' : 'crosshair'
    keuzeTonen()
  }
  function knoppen() {
    terugKnop.disabled = !gesch.kanOngedaan(); vooruitKnop.disabled = !gesch.kanOpnieuw()
    breedEl.textContent = '↔ ' + B(); hoogEl.textContent = '↕ ' + H()
  }

  // ---- veranderen ----
  let controleKlok = 0, controleNr = 0
  function veranderd() {
    knoppen(); teken()
    const rijen = api.kaart()
    if (opVerander) opVerander(rijen)
    if (decor && decor.opVerander) decor.opVerander(decorLijst.map(d => ({ ...d })))
    const fouten = L.controleer(rijen, { tekens })
    clearTimeout(controleKlok)
    if (fouten.length) { status(fouten.map(f => T(f)).join(' '), true); return }
    if (!kanGehaald) { status('✅', false); return }
    status(T('Even kijken…'), false)
    const nr = ++controleNr
    const oud = () => nr !== controleNr || !el.isConnected
    const toon = ok => { if (!oud()) status(ok ? T('✅ Klopt: het einde is te halen') : T('⚠️ Het einde is (nog) niet te halen'), !ok) }
    controleKlok = setTimeout(() => {
      if (oud()) return
      let ok; try { ok = kanGehaald(rijen, oud) } catch (e) { ok = false }
      if (ok && typeof ok.then === 'function') ok.then(toon, () => toon(false)); else toon(ok)
    }, 450)
  }
  function status(t, fout) { statusEl.textContent = t; statusEl.classList.toggle('fout', !!fout); el.dataset.status = fout ? 'fout' : 'goed' }
  function ongedaan() { const r = gesch.ongedaan(stand()); if (r) { herstel(r); veranderd() } }
  function opnieuw() { const r = gesch.opnieuw(stand()); if (r) { herstel(r); veranderd() } }
  function maat(wat, d) {
    const stap = wat === 'b' ? 5 : 1
    const nb = wat === 'b' ? B() + d * stap : B(), nh = wat === 'h' ? H() + d : H()
    const nieuw = L.veranderMaat(raster, nb, nh)
    if (nieuw.length === H() && nieuw[0].length === B()) return
    gesch.bewaar(stand()); if (wat === 'h') camY += (nieuw.length - H()) * p
    if (decorLijst) { const dy = nieuw.length - H(); decorLijst = decorLijst.map(d => ({ ...d, y: d.y + dy })).filter(d => d.x < nieuw[0].length && d.y >= 0 && d.y < nieuw.length) }   // bovenaan erbij of eraf
    raster = nieuw; houdBinnen(); veranderd()
  }

  // ---- tekenen ----
  // tijdens schuiven, zoomen en tekenen met de vinger of muis: hooguit één keer per beeldje (een trage telefoon krijgt
  // anders meer tekenwerk dan hij aankan, en dan schokt het)
  let perBeeld = false, beeldGevraagd = 0
  function teken() {
    if (perBeeld && typeof requestAnimationFrame === 'function') {
      if (!beeldGevraagd) beeldGevraagd = requestAnimationFrame(() => { beeldGevraagd = 0; tekenNu() })
      return
    }
    if (beeldGevraagd) { cancelAnimationFrame(beeldGevraagd); beeldGevraagd = 0 }
    tekenNu()
  }
  function tekenNu() {
    const b = canvas.width, h = canvas.height
    ctx.fillStyle = '#12061f'; ctx.fillRect(0, 0, b, h)
    const x0 = -camX, y0 = -camY
    ctx.fillStyle = '#1a0a2e'; ctx.fillRect(x0, y0, B() * p, H() * p)
    if (achtergrond) {   // de achtergrond van het spel (bijvoorbeeld het gebied van Runner & Gunner), alleen achter het level
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, B() * p, H() * p); ctx.clip(); ctx.translate(x0, y0)
      try { achtergrond(ctx, B() * p, H() * p, 0, thema) } catch (e) {}
      ctx.restore()
    }
    // rooster
    ctx.strokeStyle = 'rgba(192,132,252,.12)'; ctx.lineWidth = 1; ctx.beginPath()
    for (let x = 0; x <= B(); x++) { const sx = Math.round(x0 + x * p) + 0.5; ctx.moveTo(sx, y0); ctx.lineTo(sx, y0 + H() * p) }
    for (let y = 0; y <= H(); y++) { const sy = Math.round(y0 + y * p) + 0.5; ctx.moveTo(x0, sy); ctx.lineTo(x0 + B() * p, sy) }
    ctx.stroke()
    const tx0 = Math.max(0, Math.floor(camX / p)), ty0 = Math.max(0, Math.floor(camY / p))
    const tx1 = Math.min(B() - 1, Math.floor((camX + b) / p)), ty1 = Math.min(H() - 1, Math.floor((camY + h) / p) + 1)
    const later = []
    const tekenDecor = voor => { if (!decorLijst || !decor.tekenStuk) return; for (const d of decorLijst) { const s = decorSoort(d.d); if (s && !!s.voor === voor) decor.tekenStuk(ctx, d.d, Math.floor(x0 + d.x * p), Math.floor(y0 + d.y * p), Math.ceil(p)) } }
    tekenDecor(false)
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const c = raster[ty][tx]; if (c === L.LEEG) continue
      if (c === 'D' || c === 'S' || c === 'x' || c === 'C') { later.push([c, tx, ty]); continue }   // die steken uit: als laatste
      const x = Math.floor(x0 + tx * p), y = Math.floor(y0 + ty * p)
      if (!(tekenTegel && tekenTegel(ctx, c, x, y, Math.ceil(p), { tx, ty, raster, thema }))) tekenSimpel(ctx, c, x, y, Math.ceil(p), raster, tx, ty)
    }
    for (const [c, tx, ty] of later) {
      const x = Math.floor(x0 + tx * p), y = Math.floor(y0 + ty * p)
      if (!(tekenTegel && tekenTegel(ctx, c, x, y, Math.ceil(p), { tx, ty, raster, thema }))) tekenSimpel(ctx, c, x, y, Math.ceil(p), raster, tx, ty)
    }
    tekenDecor(true)
    // de onderkant: daar val je eruit
    ctx.fillStyle = 'rgba(255,93,122,.35)'; ctx.fillRect(x0, y0 + H() * p, B() * p, Math.max(2, p * 0.08))
    if (wijs && gereedschap !== 'hand') {
      ctx.strokeStyle = gereedschap === 'gum' ? '#fca5a5' : '#fff'; ctx.lineWidth = 2
      ctx.strokeRect(x0 + wijs.tx * p + 1, y0 + wijs.ty * p + 1, p - 2, p - 2)
    }
  }
  function grootte() {
    pijlen()
    const r = veld.getBoundingClientRect(), oudDpr = dpr
    dpr = scherpte()
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr))
    p = p / oudDpr * dpr
    houdBinnen(); teken()
  }
  function scherpte() { return window.stekkyLicht && window.stekkyLicht.aan ? 1 : Math.min(2, window.devicePixelRatio || 1) }
  function houdBinnen() {
    const marge = p * 2
    camX = Math.max(-marge, Math.min(B() * p - canvas.width + marge, camX))
    camY = Math.max(-marge, Math.min(H() * p - canvas.height + marge, camY))
    if (B() * p + 2 * marge < canvas.width) camX = (B() * p - canvas.width) / 2
    if (H() * p + 2 * marge < canvas.height) camY = (H() * p - canvas.height) / 2
  }
  function zoom(f, cx, cy) {   // cx, cy in canvaspixels
    const np = Math.max(14 * dpr, Math.min(72 * dpr, p * f)); if (np === p) return
    const wx = (cx + camX) / p, wy = (cy + camY) / p
    p = np; camX = wx * p - cx; camY = wy * p - cy; houdBinnen(); teken()
  }

  // ---- vingers en muis ----
  const vingers = new Map()   // id -> { x, y } in canvaspixels
  let streek = null, schuif = null, knijp = null
  const plek = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr } }
  const vak = q => ({ tx: Math.floor((q.x + camX) / p), ty: Math.floor((q.y + camY) / p) })
  function verf(van, naar, wat) {
    let ander = false
    if (streek.decor || streek.gumDecor) {   // decor neerzetten of weghalen (de stenen blijven)
      for (const [tx, ty] of L.lijn(van.tx, van.ty, naar.tx, naar.ty)) {
        if (!raster[ty] || tx < 0 || tx >= B()) continue
        const i = decorOp(tx, ty)
        if (streek.decor ? (i >= 0 && decorLijst[i].d === streek.decor) : i < 0) continue
        if (!streek.bewaard) { gesch.bewaar(stand()); streek.bewaard = true }
        if (i >= 0) decorLijst.splice(i, 1)
        if (streek.decor) decorLijst.push({ d: streek.decor, x: tx, y: ty })
        ander = true
      }
      if (ander) veranderd(); else teken()
      return
    }
    for (const [tx, ty] of L.lijn(van.tx, van.ty, naar.tx, naar.ty)) {
      if (!raster[ty] || tx < 0 || tx >= B()) continue
      if (raster[ty][tx] === wat) continue
      if (!streek.bewaard) { gesch.bewaar(stand()); streek.bewaard = true }
      if (L.zet(raster, tx, ty, wat, tekens)) ander = true
      if (L.UNIEK.includes(wat)) break   // een begin of deur: één vakje
    }
    if (ander) veranderd(); else teken()
  }
  let spatie = false
  veld.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('button')) return   // de knoppen in het veld (keuze, ▶)
    if (!la.hidden) sluitLa()
    e.preventDefault()
    try { veld.setPointerCapture(e.pointerId) } catch (x) {}
    const q = plek(e); vingers.set(e.pointerId, q)
    if (vingers.size === 2) {   // tweede vinger: niet tekenen, maar schuiven en zoomen
      if (streek && streek.bewaard) { const r = gesch.ongedaan(stand()); if (r) { herstel(r); veranderd() } }
      streek = null
      const [a, b] = [...vingers.values()]
      knijp = { afstand: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
      return
    }
    if (vingers.size > 2) return
    const hand = gereedschap === 'hand' || e.button === 1 || spatie
    if (hand) { schuif = { x: q.x, y: q.y }; veld.style.cursor = 'grabbing'; return }
    const gum = e.button === 2 || gereedschap === 'gum'
    const wat = gum ? L.LEEG : gekozen
    const v = vak(q); streek = { wat, laatst: v, bewaard: false }
    if (gum && decorOp(v.tx, v.ty) >= 0) streek.gumDecor = true   // gummen op decor: eerst het decor weg
    else if (!gum && gereedschap === 'decor') streek.decor = gekozenDecor
    verf(v, v, wat)
  })
  veld.addEventListener('pointermove', e => { perBeeld = true; try { beweeg(e) } finally { perBeeld = false } })
  function beweeg(e) {
    const q = plek(e)
    if (!vingers.has(e.pointerId)) { if (e.pointerType === 'mouse') { wijs = vak(q); teken() } return }
    vingers.set(e.pointerId, q)
    if (knijp && vingers.size >= 2) {
      const [a, b] = [...vingers.values()]
      const afstand = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      camX -= mx - knijp.mx; camY -= my - knijp.my
      if (knijp.afstand > 10) zoom(afstand / knijp.afstand, mx, my)
      knijp = { afstand, mx, my }; houdBinnen(); teken(); return
    }
    if (schuif) { camX -= q.x - schuif.x; camY -= q.y - schuif.y; schuif = q; houdBinnen(); teken(); return }
    if (streek) { const v = vak(q); if (v.tx !== streek.laatst.tx || v.ty !== streek.laatst.ty) { verf(streek.laatst, v, streek.wat); streek.laatst = v } }
    if (e.pointerType === 'mouse') { wijs = vak(q); teken() }
  }
  const los = e => {
    vingers.delete(e.pointerId)
    if (vingers.size < 2) knijp = null
    if (!vingers.size) { streek = null; schuif = null; kies(gereedschap) }
  }
  veld.addEventListener('pointerup', los); veld.addEventListener('pointercancel', los)
  veld.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !vingers.size) { wijs = null; teken() } })
  veld.addEventListener('contextmenu', e => e.preventDefault())
  veld.addEventListener('wheel', e => {
    e.preventDefault()
    const q = plek(e)
    perBeeld = true
    try {
      if (e.ctrlKey || e.metaKey) zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, q.x, q.y)
      else { camX += (e.shiftKey ? e.deltaY : e.deltaX) * dpr; camY += (e.shiftKey ? 0 : e.deltaY) * dpr; houdBinnen(); teken() }
    } finally { perBeeld = false }
  }, { passive: false })
  // gaat de lichte stand pas later aan (na het meten), dan ook hier de gewone scherpte
  const licht = () => { if (el.isConnected) grootte() }
  window.addEventListener('stekky-licht', licht)
  const toets = e => {
    if (!el.isConnected || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return
    if (e.key === ' ') { spatie = e.type === 'keydown'; if (e.type === 'keydown') e.preventDefault(); return }
    if (e.type !== 'keydown') return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? opnieuw() : ongedaan() }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); opnieuw() }
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      camX += ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0) * p * 2; camY += ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0) * p * 2
      houdBinnen(); teken()
    }
  }
  window.addEventListener('keydown', toets); window.addEventListener('keyup', toets)
  const ro = new ResizeObserver(grootte); ro.observe(veld)

  const api = {
    el,
    kaart: () => L.naarRijen(raster),
    zet(rijen, { wisGeschiedenis = true, decor: nieuwDecor } = {}) {
      raster = L.naarRaster(rijen && rijen.length ? rijen : L.leegLevel())
      if (decorLijst) decorLijst = (nieuwDecor || []).map(d => ({ d: d.d, x: d.x, y: d.y }))
      if (wisGeschiedenis) gesch.wis()
      camX = 0; camY = H() * p - canvas.height + p; houdBinnen(); veranderd()
    },
    kies: teken => kies('teken', teken),
    kiesDecor: id => kies('decor', null, id), decor: () => decorLijst ? decorLijst.map(d => ({ ...d })) : null,
    zetThema(t) { thema = t || ''; teken(); if (!la.hidden) plaatjes(); else keuzeTonen() },
    openLa: wat => openLa(wat), sluitLa: () => sluitLa(), get klaarKnop() { return klaarKnop },
    zetCamera: aan => { cameraAan = !!aan; toonCamera() }, get cameraAan() { return cameraAan },
    // waar een vakje op het scherm staat (css-pixels in het veld; voor tests)
    plekVan: (tx, ty) => ({ x: ((tx + 0.5) * p - camX) / dpr, y: ((ty + 0.5) * p - camY) / dpr }),
    vernietig() { ro.disconnect(); clearTimeout(controleKlok); controleNr++; if (beeldGevraagd) cancelAnimationFrame(beeldGevraagd); window.removeEventListener('stekky-licht', licht); window.removeEventListener('keydown', toets); window.removeEventListener('keyup', toets); el.remove() },
  }
  kies('teken', gekozen)
  grootte(); api.zet(L.naarRijen(raster))
  // eigen plaatjes van het spel komen misschien nog binnen: de eerste seconden af en toe opnieuw tekenen
  if (tekenTegel) { let n = 0; const klok = setInterval(() => { if (!el.isConnected || ++n > 15) clearInterval(klok); else teken() }, 400) }
  return api
}
