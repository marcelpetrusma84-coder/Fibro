// speluitnodiging.js — globale spel-uitnodiging op elke pagina (v143: ook in het Engels)
//
// v98: wat er via het kanaal binnenkomt (naam, speltype, ids) kan van iedereen
// komen. Het gaat daarom alleen als tekst de pagina in, nooit als HTML, en
// wordt netjes gecodeerd in het adres van de chat gezet. Namen van de spellen
// gelijk aan die in de chat, met Ghost Tag en Twin Snakes erbij.
import { supabase } from './supabase.js?v=95'
import { houOpen } from './lijntjes.js?v=1'
import { isNieuwsteSpelSessie } from './spelsessie.js?v=1'
import { STUDIO_SPELLEN } from './studio-spellen.js?v=46' // 25 nov 2026: spellen uit Stekky Studio

const SPEL_INFO = {
  botkaaseiren: { icon: '⭕', naam: 'Tic-Tac-Toe' },
  vieroprij: { icon: '🔴', naam: 'Four in a Row' },
  pesten: { icon: '🃏', naam: 'Pesten' },
  toepen: { icon: '✊', naam: 'Toepen' },
  eenentwintigen: { icon: '♠️', naam: 'Gilded Age Black Jack' },
  koningsjacht: { icon: '👑', naam: 'Koningsjacht' },
  schaken: { icon: '♟️', naam: 'Chess' },
  schakendrie: { icon: '♟️♟️♟️', naam: 'Three-player chess' },
  dammen: { icon: '⚫', naam: 'Draughts' },
  pong: { icon: '🏓', naam: 'Neo Paddle' },
  flappybird: { icon: '🦇', naam: 'Flapper' },
  spaceinvaders: { icon: '👾', naam: 'Space Invaders' },
  swarm: { icon: '🪲', naam: 'The Swarm' },
  shmup: { icon: '🚀', naam: 'Neon Raiders' },
  endlessrunner: { icon: '🏃', naam: 'Runner & Gunner' },
  breakout: { icon: '🟪', naam: 'Block It' },
  pacman: { icon: '👻', naam: 'Ghost Tag' },
  pinball: { icon: '🐍', naam: 'Twin Snakes' }
}
for (const s of STUDIO_SPELLEN) SPEL_INFO[s.id] = { icon: s.icoon, naam: s.naam[0] } // 25 nov 2026

let kanaal = null
let timer = null
let huidigeUserId = null

export async function startSpelUitnodigingLuisteraar() {
  if (window.location.pathname.includes('chat.html')) return
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return
  huidigeUserId = session.user.id
  if (kanaal) kanaal.stop()
  // v131: via houOpen (lijntjes.js): gaat weer open als de server het sluit
  kanaal = houOpen('speluitnodiging-' + session.user.id, () => supabase
    .channel('speluitnodiging-' + session.user.id, { config: { broadcast: { self: false }, private: true } })
    .on('broadcast', { event: 'speluitnodiging' }, (msg) => {
      const p = (msg && msg.payload) || {}
      toonPopup(p.van, p.vanNaam, p.vanAvatar, p.spelType, p.sessieId, p.players)
    }))
}

// Een id of sessienummer: tekst of getal, niet leeg en niet absurd lang.
function alsId(v) {
  if (typeof v === 'number' && Number.isFinite(v)) v = String(v)
  if (typeof v !== 'string') return null
  v = v.trim()
  return v && v.length <= 100 ? v : null
}

function maak(tag, stijl, tekst) {
  const el = document.createElement(tag)
  if (stijl) el.style.cssText = stijl
  if (tekst != null) el.textContent = tekst
  return el
}

function toonPopup(vanId, vanNaam, vanAvatar, spelType, sessieId, players = null) {
  vanId = alsId(vanId)
  sessieId = alsId(sessieId)
  if (!vanId || !sessieId) return
  if (typeof spelType !== 'string' || !/^[a-z0-9]{1,30}$/.test(spelType)) return
  if (!isNieuwsteSpelSessie(huidigeUserId, vanId, sessieId)) return
  const T = window.T || (s => s)
  const naam = String(vanNaam || T('Iemand')).slice(0, 40)
  const oud = document.getElementById('globaalSpelPopup')
  if (oud) oud.remove()
  if (timer) clearTimeout(timer)
  const info = SPEL_INFO[spelType] || { icon: '🎮', naam: spelType }
  const popup = maak('div', 'position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:10000;background:#1e1e2e;border:1px solid rgba(255,255,255,0.15);border-radius:16px;padding:16px 20px;box-shadow:0 8px 32px rgba(0,0,0,0.5);display:flex;flex-direction:column;align-items:center;gap:10px;max-width:90%;min-width:260px;')
  popup.id = 'globaalSpelPopup'
  const regel = maak('div', 'color:white;font-size:15px;text-align:center;')
  regel.append(maak('strong', '', naam), T(' nodigt je uit!'))
  const knoppen = maak('div', 'display:flex;gap:10px;margin-top:6px;')
  const ja = maak('button', 'background:#4caf50;color:white;border:none;border-radius:16px;padding:8px 18px;font-size:14px;font-weight:bold;cursor:pointer;', T('Spelen'))
  const nee = maak('button', 'background:rgba(255,255,255,0.1);color:#aaa;border:none;border-radius:16px;padding:8px 18px;font-size:14px;cursor:pointer;', T('Weigeren'))
  ja.id = 'gspAccepteer'; nee.id = 'gspWeiger'
  knoppen.append(ja, nee)
  const detail = spelType === 'schakendrie' ? T('Three-player chess · starts from the opening position') : info.naam
  popup.append(maak('div', 'font-size:40px;', info.icon), regel, maak('div', 'color:#aaa;font-size:13px;', detail), knoppen)
  document.body.appendChild(popup)
  ja.onclick = async () => {
    if (spelType === 'schakendrie') {
      const roster = Array.isArray(players) && players.length === 3 && players.every(id => typeof id === 'string' && id.length <= 100) && new Set(players).size === 3 ? players : null
      if (!roster || !roster.includes(huidigeUserId) || !roster.includes(vanId)) return popup.remove()
      const accepted = supabase.channel('speluitnodiging-' + vanId, { config:{ private:true } })
      const sent = await accepted.send({ type:'broadcast', event:'schaken-drie-accepted', payload:{ host:vanId, invited:huidigeUserId, players:roster, sessieId } })
      await supabase.removeChannel(accepted)
      if (sent !== 'ok') return
      const q = new URLSearchParams({ spelVriend: vanId, spelType, sessieId, starterId: vanId, players:JSON.stringify(roster) })
      window.location.href = 'chat.html?' + q.toString()
      return
    }
    const q = new URLSearchParams({ spelVriend: vanId, spelType, sessieId, starterId: vanId })
    window.location.href = 'chat.html?' + q.toString()
  }
  nee.onclick = () => popup.remove()
  timer = setTimeout(() => { const p = document.getElementById('globaalSpelPopup'); if (p) p.remove() }, 30000)
}
