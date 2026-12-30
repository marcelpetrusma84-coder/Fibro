# proef526 (30 dec 2026, Marcel: "ik wil de muziek doen in Edelmijn"): lusmuziek.js in edelmijn-ui.js. Op de oude versie mislukt alles.
#  A. na de eerste tik speelt de muziek en komt er echt geluid uit; daarvoor nog niet
#  B. hoe dieper, hoe anders: level 1 boven, level 31 diep, level 61 hart; één stuk tegelijk in het geheugen
#  C. goudkoorts: de trommels erbij, en weer weg op de kaart
#  D. ☰ > Muziek uitzetten: stil en onthouden; weer aan; pauze = stil; geluid uit in ☰ = stil
#  E. het spel dicht: stil, en de knop is weg uit het menu; Engels; geen paginafouten
# python3 -I proef526.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

# luister mee op de uitgang: hoe hard klinkt het nu echt?
METER = """() => { const C = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === this.context.destination && !(this instanceof AnalyserNode)) { const c = this.context; if (!c.__m) { c.__m = c.createAnalyser(); c.__m.fftSize = 8192; C.call(c.__m, c.destination); (window.__alle ||= []).push(c.__m) } return C.call(this, c.__m, ...r) } return C.call(this, n, ...r) } }"""
HARD = "() => { let t = 0; for (const m of window.__alle || []) { const d = new Float32Array(8192); m.getFloatTimeDomainData(d); t += Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length) } return t }"
STAAT = "() => __mijn.muziek()"
hard = lambda q: max((q.wait_for_timeout(250), q.evaluate(HARD))[1] for _ in range(6))
def open_(ctx, vooraf=''):
    q = nieuwe_pagina(ctx, 'mijn'); q.add_init_script('(' + METER + ')();' + vooraf); q.goto(BASIS + 'spel.html?spel=edelmijn&demo=1')
    wacht(q, "() => !!document.getElementById('startKnop')", 10000); return q
def menu(q):
    q.click('#spelMenuKnop'); q.wait_for_timeout(150); return q.evaluate("() => { const b = document.querySelector('#spelMenuLijst [data-menu=eigen]'); return b && !b.hidden ? b.querySelector('.sm-tekst').textContent : '' }")
speelt = lambda q, naam, ms=15000: wacht(q, "() => __mijn.muziek().speelt === %s" % (repr(naam) if naam else 'null'), ms)

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 390, 844, has_touch=True); q = open_(ctx)
        # ── A ──
        q.click('#startKnop'); wacht(q, "() => !!window.__mijn", 10000); q.locator('.mijn-laag .rij button').first.click()
        goed = speelt(q, 'boven'); q.wait_for_timeout(2500); h = hard(q); check(goed and h > 0.005, 'A level 1: de muziek speelt, en er komt geluid uit (%.4f)' % h)
        # ── B ──
        for n, naam in ((31, 'diep'), (61, 'hart'), (30, 'boven')):
            q.evaluate("n => __mijn.begin(n)", n); goed = speelt(q, naam); s = q.evaluate(STAAT); check(goed and s['klaar'] == [naam], 'B level %d: %s (%s)' % (n, naam, s))
        # ── C ──
        q.evaluate("() => __mijn.begin(1)"); q.wait_for_timeout(300)
        q.evaluate("() => { const s = __mijn.spel(), M = __mijn.M; s.koorts = M.KOORTS.vol; s.koortsZetten = M.KOORTS.zetten + 1; const z = M.eenZet(s); return z && __mijn.zet(z.a || z[0], z.b || z[1]) }")
        check(wacht(q, "() => __mijn.muziek().laag === 'goud'", 15000), 'C goudkoorts: de trommels erbij (%s)' % q.evaluate(STAAT))
        q.evaluate("() => __mijn.begin(2)"); check(wacht(q, "() => __mijn.muziek().laag === null", 5000) and q.evaluate(STAAT)['speelt'] == 'boven', 'C een nieuw level: de trommels weg, de muziek speelt door')
        # ── D ──
        check(menu(q) == 'Muziek uitzetten', 'D ☰: Muziek uitzetten'); q.click('[data-menu=eigen]'); q.wait_for_timeout(2200)
        check(q.evaluate(STAAT)['speelt'] is None and hard(q) < 0.0005, 'D stil'); check(menu(q) == 'Muziek aanzetten', 'D ☰: Muziek aanzetten'); q.click('[data-menu=eigen]'); check(speelt(q, 'boven'), 'D weer aan')
        q.click('#spelMenuKnop'); q.click('[data-menu=pauze]'); check(speelt(q, None, 3000), 'D pauze: stil'); q.click('.sp-verder'); check(speelt(q, 'boven', 6000), 'D en weer verder'); q.wait_for_timeout(1500)
        q.click('#spelMenuKnop'); q.click('[data-menu=geluid]'); q.wait_for_timeout(900); check(hard(q) < 0.0005, 'D geluid uit in ☰: stil'); q.click('#spelMenuKnop'); q.click('[data-menu=geluid]')
        menu(q); q.click('[data-menu=eigen]'); q.wait_for_timeout(200); q.close()
        q = open_(ctx, "try { localStorage.setItem('fibro_taal', 'en') } catch (e) {} ;"); q.click('#startKnop'); wacht(q, "() => !!window.__mijn", 10000); q.locator('.mijn-laag .rij button').first.click(); q.wait_for_timeout(1500)
        check(q.evaluate(STAAT)['aan'] is False and q.evaluate(STAAT)['klaar'] == [], 'D onthouden: hij blijft uit, en haalt niets op'); check(menu(q) == 'Turn music on', 'E Engels')
        # ── E ──
        q.click('[data-menu=eigen]'); check(speelt(q, 'boven'), 'E weer aan'); q.wait_for_timeout(1500); q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }"); q.wait_for_timeout(2200)
        check(hard(q) < 0.0005 and q.evaluate("() => !window.fibroSpelItem"), 'E het spel dicht: stil, en de knop is weg'); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
