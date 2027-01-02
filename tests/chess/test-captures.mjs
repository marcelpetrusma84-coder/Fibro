import assert from 'node:assert/strict'
import * as S from '../../schaak.js'
import { registreerSlag, veroverdePunten, stukSVG } from '../../schaak-stukken.js'
import { leesApp } from '../tools/chatcode.mjs'
function zet(s,van,naar,score,promotie) {
  const z=S.legaleZetten(s,...van).find(z=>z.naar[0]===naar[0]&&z.naar[1]===naar[1])
  assert(z);registreerSlag(s,z,score);S.voerZetUit(s,z,promotie)
}
let s=S.nieuweSpelStaat(),score={w:[],z:[]}
zet(s,[6,4],[4,4],score);zet(s,[1,3],[3,3],score);zet(s,[4,4],[3,3],score);zet(s,[0,3],[3,3],score)
assert.deepEqual(score,{w:['zP'],z:['wP']});assert.equal(veroverdePunten(score.w),1)
s=S.nieuweSpelStaat();score={w:[],z:[]}
for(const [a,b] of [[[6,4],[4,4]],[[1,0],[2,0]],[[4,4],[3,4]],[[1,3],[3,3]],[[3,4],[2,3]]])zet(s,a,b,score)
assert.deepEqual(score,{w:['zP'],z:[]});assert.equal(s.bord[3][3],null)
s=S.nieuweSpelStaat();s.bord=Array.from({length:8},()=>Array(8).fill(null));s.bord[7][4]='wK';s.bord[0][4]='zK';s.bord[1][0]='wP';s.bord[0][1]='zR';score={w:[],z:[]}
zet(s,[1,0],[0,1],score,'N');assert.equal(s.bord[0][1],'wN');assert.deepEqual(score.w,['zR']);assert.equal(veroverdePunten(score.w),5)
assert.equal(veroverdePunten(['zP','zN','zB','zR','zQ']),21)
for(const kleur of ['w','z']) for(const type of ['P','N','B','R','Q','K'])assert(stukSVG(kleur+type).includes('<svg'))
console.log('PASS: captures for both players; en passant; capture with promotion; points; all vector pieces')

// v265: animatie bij schaakmat (schaken-ui.js). v265b: slaan heeft geen eigen animatie meer (op verzoek van Marcel).
{
  const { readFileSync } = await import('node:fs')
  const ui = readFileSync(new URL('../../schaken-ui.js', import.meta.url), 'utf8')
  const assert = (await import('node:assert/strict')).default
  assert.ok(!/animeerSlag/.test(ui), 'geen slaan-animatie meer')
  assert.match(ui, /try \{ await animatie\.finished \} finally \{ animatie\.cancel\(\); bron\.style\.zIndex = '' \}/, 'een zet wacht alleen op zijn eigen beweging')
  assert.match(ui, /if \(stuk && matKleur && stuk === matKleur \+ 'K'\) vakje\.classList\.add\('sch-koning-mat'\)/, 'de koning blijft liggen')
  assert.match(ui, /if \(mat\) \{ \/\/ v265: eerst valt de koning om, dan SCHAAKMAT\n      const wacht = animeerSchaakmat\(volgendeKleur\)\n      checkmateTimers\.forEach\(clearTimeout\)/, 'SCHAAKMAT na de val, en opnieuw beginnen wist de wekker')
  console.log('PASS: animatie bij schaakmat, geen slaan-animatie')
}

// v265: schaken krijgt de webcamrondjes bovenin (zoals dammen); rode rand bij een verloren stuk
{
  const { readFileSync } = await import('node:fs')
  const assert = (await import('node:assert/strict')).default
  const chat = leesApp('chat.html')
  const ui = readFileSync(new URL('../../schaken-ui.js', import.meta.url), 'utf8')
  assert.match(chat, /\.\.\.Object\.fromEntries\(BEURTSPELLEN\.map\(spel => \[spel, 'groot'\]\)\)/)
  assert.match(chat, /overlay\.classList\.toggle\('sch-video-modus', toon && spelActief === 'schaken' && overlay\.classList\.contains\('fibro-test-mode'\)\)/, 'vakken alleen nog in de schaaktest')
  assert.match(chat, /\.spel-overlay\.dam-video-modus #spelInhoud \.sch-frame \{ width:/, 'het bord past onder de rondjes')
  assert.match(ui, /function meldGeslagen\(effect\) \{\n    if \(!effect \|\| !isVriendPartij\) return/)
  assert.equal((ui.match(/meldGeslagen\(slagEffect\)/g) || []).length, 2, 'eigen zet en zet van de vriend')
  assert.match(ui, /if \(!testMode\) cameraLayoutToggle\.closest\('label'\)\.hidden = true/)
  // v270: tegen een vriend geen oude schaakindeling meer (die maakte van de rondjes brede balken); alleen in de schaaktest
  assert.match(chat, /spelCameraLayout = fibroChessTest\?\.active \? mountChessLayout\(\{ root:document\.getElementById\('spelOverlay'\), cameraSelector:'\.spel-video-vak' \}\) : null/, 'rondjes naast elkaar, net als bij dammen')
  assert.match(chat, /spelActief === 'dammen' \|\| spelActief === 'schaken'\) return/, 'geen tweede webcamknop bij schaken')
  console.log('PASS: schaken met webcamrondjes')
}
