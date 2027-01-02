// test-chatdelen.mjs (2 jan 2027): de delen van de chat (chatdeel-*.js) passen bij chat.html.
//  - chat.html laadt elk deel, en elk deel zegt bovenaan wat het doet;
//  - een module die chat.html en een deel allebei gebruiken, heeft overal hetzelfde ?v=-nummer: anders laadt de browser hem
//    twee keer, met twee losse standen (bij p2pfoto.js zijn er dan bijvoorbeeld twee lijsten met verbindingen);
//  - een deel bewaart de stand van de chat niet (const { geselecteerdeVriend } = chat): die verandert als je een andere chat opent;
//  - elk deel blijft klein genoeg om in een keer te lezen.
import assert from 'node:assert/strict'
import { leesApp, chatDelen } from '../tools/chatcode.mjs'

const pagina = leesApp('chat.html', { delen: false }), delen = chatDelen()
assert.ok(delen.length >= 2, 'er zijn delen')
const versies = new Map()
const noteer = (bestand, tekst) => {
  for (const m of tekst.matchAll(/(?:from|import\()\s*'\.\/([\w-]+\.js)\?v=(\w+)'/g)) {
    if (!versies.has(m[1])) versies.set(m[1], new Map())
    versies.get(m[1]).set(m[2], bestand)
  }
}
noteer('chat.html', pagina)
const stand = [...pagina.matchAll(/^ {4}get (\w+)\(\) \{ return \1 \},$/gm)].map(m => m[1])
assert.ok(stand.includes('geselecteerdeVriend') && stand.includes('huidigeUser'), 'chat.html geeft de stand door met get')
for (const f of delen) {
  const t = leesApp(f)
  noteer(f, t)
  assert.ok(new RegExp("from '\\./" + f.replace('.', '\\.') + "\\?v=\\w+'").test(pagina) || pagina.includes("import('./" + f), 'chat.html laadt ' + f)
  assert.ok(t.startsWith('// ' + f + ' ('), f + ': begin met uitleg')
  assert.ok(t.split('\n').length <= 600, f + ': hoogstens 600 regels, anders nog een deel maken')
  for (const naam of stand) {
    assert.ok(!new RegExp('(?:const|let|var) \\{[^}]*\\b' + naam + '\\b[^}]*\\} = chat\\b|(?:const|let|var) ' + naam + ' = chat\\.').test(t), f + ': lees ' + naam + ' altijd via chat.' + naam)
  }
}
for (const [f, v] of versies) assert.equal(v.size, 1, f + ' wordt met verschillende nummers geladen: ' + JSON.stringify([...v]))
console.log('test-chatdelen: ' + delen.join(', ') + ' passen bij chat.html')
