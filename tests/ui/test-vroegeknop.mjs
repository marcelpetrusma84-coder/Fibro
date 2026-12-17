// node tests/ui/test-vroegeknop.mjs (17 dec 2026): vroegeknop.js staat op elke pagina met de foutmelder, direct erna
// en zonder async/defer (anders is hij er nog niet bij de eerste tik).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const paginas = []
for (const map of ['', 'spellen']) {
  for (const naam of fs.readdirSync(path.join(REPO, map))) {
    if (!naam.endsWith('.html')) continue
    const html = fs.readFileSync(path.join(REPO, map, naam), 'utf8')
    if (/<script src="(\.\.\/)?foutmelder\.js\?v=\d+"><\/script>/.test(html)) paginas.push([path.join(map, naam), html])
  }
}
assert.ok(paginas.length >= 15, 'pagina\'s met de foutmelder gevonden (' + paginas.length + ')')
for (const [naam, html] of paginas) {
  assert.match(html, /<script src="(\.\.\/)?foutmelder\.js\?v=\d+"><\/script>\n<script src="(\.\.\/)?vroegeknop\.js\?v=\d+"><\/script>/,
    naam + ' laadt vroegeknop.js direct na foutmelder.js, zonder async of defer')
}
for (const p of ['profiel.html', 'chat.html']) assert.ok(paginas.some(([n]) => n === p), p + ' heeft vroegeknop.js')
console.log('vroegeknop.js: ' + paginas.length + ' pagina\'s goed')
