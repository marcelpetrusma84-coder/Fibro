// Chat (v233): in de vriendenlijst staat het open slotje links van de belknop (Marcel, 30 oktober 2026).
import assert from 'node:assert/strict'
import { leesApp } from '../tools/chatcode.mjs'

const chat = leesApp('chat.html')
const rij = chat.slice(chat.indexOf('function tekenVriendenLijst'), chat.indexOf("container.querySelectorAll('.vriend-item')"))
const slot = rij.indexOf('slotKnopHtml('), bel = rij.indexOf('class="bel-knop"')
assert.ok(slot > 0 && bel > 0, 'slotje en belknop gevonden')
assert.ok(slot < bel, 'het slotje staat voor (links van) de belknop')
console.log('test-chat-slot: alles goed')
