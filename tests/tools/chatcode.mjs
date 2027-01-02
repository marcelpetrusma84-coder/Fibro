// chatcode.mjs (2 jan 2027, Marcel: chat.html opknippen): een bestand van de app lezen in een test.
// chat.html wordt stap voor stap opgeknipt in chatdeel-<naam>.js (in de hoofdmap). Een test die nakijkt of iets "in de chat"
// staat, hoeft niet te weten in welk deel: leesApp('chat.html') geeft chat.html met alle delen erachter.
//   import { leesApp } from '../tools/chatcode.mjs'
//   leesApp('chat.html')   de pagina plus elk chatdeel-*.js. In een deel heet de stand van de chat chat.spelActief, in de
//                          pagina spelActief; hier staat overal spelActief, dus een test (ook een die nakijkt dat iets er
//                          NIET staat) werkt hetzelfde, waar de code ook staat
//   leesApp('solo.js')     gewoon dat ene bestand, letterlijk (ook leesApp('chatdeel-camera.js'))
//   chatDelen()            de namen van de delen
// Gaat je test echt alleen over de pagina zelf (de volgorde van scripts, de <head>)? Dan leesApp('chat.html', { delen: false }).
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const chatDelen = (map = REPO) => readdirSync(map).filter(f => /^chatdeel-[\w-]+\.js$/.test(f)).sort()
const zonderChat = t => t.replace(/(?<![\w.$'"`\/-])chat\.(?!html\b)(?=[A-Za-z_])/g, '')
export function leesApp(bestand, { delen = true, map = REPO } = {}) {
  const tekst = readFileSync(path.join(map, bestand), 'utf8')
  return bestand === 'chat.html' && delen ? [tekst, ...chatDelen(map).map(f => zonderChat(readFileSync(path.join(map, f), 'utf8')))].join('\n') : tekst
}
