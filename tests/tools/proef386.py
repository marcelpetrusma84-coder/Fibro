# proef386 (3 dec 2026, Marcel): de gedeelde geluidmaker (geluidmaker.js) in de echte browser.
#  A. kaartspellen, Dammen, Flappy Friends en Mollen meppen op één pagina: ze maken allemaal geluid (tonen en ruis)
#  B. en ze delen één geluidskaart (AudioContext); vroeger maakte elk zijn eigen
#  C. geen paginafouten (Geluid aan/uit in het ☰-spelmenu test proef291 al)
# Op de oude versie mislukt B (vier geluidskaarten).
# python3 -I proef386.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

# Tel geluidskaarten en tonen/ruis (zonder het echte geluid te veranderen)
TELLER = """() => {
  const Echt = window.AudioContext || window.webkitAudioContext
  window.__kaarten = []; window.__tonen = 0; window.__ruis = 0
  class Geteld extends Echt {
    constructor(...a) { super(...a); window.__kaarten.push(this) }
    createOscillator() { window.__tonen++; return super.createOscillator() }
    createBufferSource() { window.__ruis++; return super.createBufferSource() }
  }
  window.AudioContext = Geteld; window.webkitAudioContext = Geteld
}"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b)
        q = lege_spelpagina(ctx, 'geluid')
        q.evaluate(TELLER)
        vs = q.evaluate("""async () => {
          const bron = async f => (await (await fetch('./' + f)).text())
          const v = (tekst, naam) => (tekst.match(new RegExp(naam.replace('.', '\\\\.') + '\\\\?v=(\\\\d+)')) || [])[1]
          const solo = await bron('solo.js'), dam = await bron('dammen-ui.js'), flap = await bron('flappy-ui.js'), chat = await bron('chat.html')
          const kh = (await bron('pesten-ui.js')).match(/kaartspel-hulp\\.js\\?v=(\\d+)/)?.[1]
          return { kaart: kh, dam: v(dam, 'dammen-geluid.js'), flap: v(flap, 'flappy-geluid.js'), mol: v(chat, 'mollenmeppen.js') }
        }""")
        check(all(vs.values()), 'A: de adressen van de vier geluidsbestanden gevonden (%s)' % vs)
        uit = q.evaluate("""async (vs) => {
          const kaart = await import('./kaartspel-hulp.js?v=' + vs.kaart)
          const dam = await import('./dammen-geluid.js?v=' + vs.dam)
          const flap = await import('./flappy-geluid.js?v=' + vs.flap)
          const mol = await import('./mollenmeppen.js?v=' + vs.mol)
          kaart.kaartGeluid.schud(); kaart.kaartGeluid.win()
          dam.geluid.zet(1, 1); dam.geluid.winst()
          const f = flap.maakGeluid(); f.flap(); f.punt()
          const h = document.createElement('div'); document.body.append(h); mol.molKnop(h)
          h.querySelector('button').click()                     // Mollen meppen zet het geluid open (iPhone)
          await new Promise(r => setTimeout(r, 300))
          h.querySelector('*')?._mol?.stop?.()
          return { t: window.__tonen, r: window.__ruis, kaarten: window.__kaarten.length }
        }""", vs)
        check(uit['t'] >= 12 and uit['r'] >= 10, 'A: tonen (%d) en ruis (%d) van kaarten, Dammen en Flappy' % (uit['t'], uit['r']))
        check(uit['kaarten'] == 1, 'B: één gedeelde geluidskaart (%d)' % uit['kaarten'])
        ctx.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
