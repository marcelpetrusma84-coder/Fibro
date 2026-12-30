# proef527 (30 dec 2026, Marcel: "geef die spellen muziek"): muziek in Sprongbot, Elematter, Tanks of Freedom en OpenDuelyst
# (maakSpelMuziek in lusmuziek.js). Op de oude versie mislukt alles. Voor elk spel:
#  A. na de eerste tik speelt het eigen stuk, en er komt echt geluid uit
#  B. de extra laag komt en gaat op het goede moment (drums, golf en baas, de vijand aan zet, een generaal bijna verslagen)
#  C. ☰ > Muziek uitzetten: stil en onthouden; het spel dicht: stil, en de knop is weg; de regel staat bij de spelregels (ook Engels)
# python3 -I proef527.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

METER = """() => { const C = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === this.context.destination && !(this instanceof AnalyserNode)) { const c = this.context; if (!c.__m) { c.__m = c.createAnalyser(); c.__m.fftSize = 8192; C.call(c.__m, c.destination); (window.__alle ||= []).push(c.__m) } return C.call(this, c.__m, ...r) } return C.call(this, n, ...r) } }"""
HARD = "() => { let t = 0; for (const m of window.__alle || []) { const d = new Float32Array(8192); m.getFloatTimeDomainData(d); t += Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length) } return t }"
hard = lambda q: max((q.wait_for_timeout(250), q.evaluate(HARD))[1] for _ in range(6))
js = lambda x: 'null' if x is None else repr(x)
def open_(ctx, spel, vooraf=''):
    q = nieuwe_pagina(ctx, spel); q.add_init_script('(' + METER + ')();' + vooraf); q.goto(BASIS + 'spel.html?spel=%s&demo=1' % spel)
    wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop'); wacht(q, "() => !!window.__%s" % spel, 15000); q.wait_for_timeout(300); return q
def menu(q):
    q.click('#spelMenuKnop'); q.wait_for_timeout(150); return q.evaluate("() => { const b = document.querySelector('#spelMenuLijst [data-menu=eigen]'); return b && !b.hidden ? b.querySelector('.sm-tekst').textContent : '' }")

def sprongbot(q, laag):
    check(laag(None), 'B Sprongbot, het beginbord: nog geen drums'); q.click('.spb-start'); check(laag('drums'), 'B Sprongbot, je speelt: drums erbij')
    q.click('.spb-bouw'); check(laag(None), 'B Sprongbot, 🧱 bouwen (het spel staat stil): drums weg'); q.click('.spb-bouw'); check(laag('drums'), 'B Sprongbot, verder spelen: weer drums')
    q.evaluate("() => __sprongbot.einde()"); check(laag(None), 'B Sprongbot, game over: drums weg')
def elematter(q, laag):
    q.locator('.elw-laag .rij button').first.click(); check(laag(None), 'B Elematter, nog geen golf: alleen klokjes')
    q.evaluate("() => { const s = __elematter.spel(); s.levens = 9999; __elematter.E.startStop(s); __elematter.vooruit(60) }"); check(laag('golf'), 'B Elematter, er lopen wezens: trommels')
    q.evaluate("() => { __elematter.spel().vijanden[0].baas = true }"); check(laag('baas'), 'B Elematter, een baas: zware trommels')
    q.evaluate("() => { __elematter.E.startStop(__elematter.spel()) }"); check(laag(None), 'B Elematter, pauze: trommels weg')
def tanks(q, laag):
    q.evaluate("() => { __tanks.nieuw(0, 'normaal', true) }"); wacht(q, "() => __tanks.klaar() && !__tanks.bezig()", 15000); check(laag(None), 'B Tanks, jij bent aan zet: alleen de mars')
    q.evaluate("() => { __tanks.S.eindeBeurt(__tanks.spel()) }"); check(laag('vijand'), 'B Tanks, de vijand is aan zet: spannende trommels')
    q.evaluate("() => { __tanks.S.eindeBeurt(__tanks.spel()) }"); check(laag(None), 'B Tanks, jij weer: trommels weg')
def duelyst(q, laag):
    q.evaluate("() => { const D = __duelyst, S = D.S, s = S.nieuwSpel({ decks: [S.computerDeck(1, 5), S.computerDeck(2, 6)], niveau: 'normaal', computer: [false, true] }); S.omruilen(s, 0, []); S.computerOmruilen(s, 1); s.computer = [false, false]; D.laad(s) }")
    wacht(q, "() => __duelyst.spel() && __duelyst.spel().fase === 'spel' && !__duelyst.bezig()", 20000); check(laag(None), 'B Duelyst, het begin: alleen koor en hoorns')
    q.evaluate("() => { const S = __duelyst.S, s = __duelyst.spel(), g = S.generaalVan(s, 1); g.schade = S.maxLeven(s, g) - 8 }"); check(laag('spanning'), 'B Duelyst, een generaal met 8 leven: trommels')
    q.evaluate("() => { const S = __duelyst.S, s = __duelyst.spel(); S.generaalVan(s, 1).schade = 0 }"); check(laag(None), 'B Duelyst, weer veilig: trommels weg')

HULP = {'sprongbot': '.spb-hulp', 'elematter': '.elw-hulp'}
try:
    with sync_playwright() as p:
        b = browser(p)
        for spel, stuk, doe in (('sprongbot', 'fabriek', sprongbot), ('elematter', 'kristal', elematter), ('tanks', 'mars', tanks), ('duelyst', 'arena', duelyst)):
            ctx = context(b, 390, 844, has_touch=True)   # elk spel met een schone telefoon
            q = open_(ctx, spel); M = "__%s.muziek()" % spel
            speelt = lambda x, ms=15000: wacht(q, "() => %s.speelt === %s" % (M, js(x)), ms)
            # ── A ──
            goed = speelt(stuk); q.wait_for_timeout(2500); h = hard(q); check(goed and h > 0.004, 'A %s: %s speelt, en er komt geluid uit (%.4f)' % (spel, stuk, h))
            # ── B ── (de laag blijft even hetzelfde, dus geen toeval)
            def laag(x):
                if not wacht(q, "() => %s.laag === %s" % (M, js(x)), 15000): return False
                q.wait_for_timeout(600); s = q.evaluate("() => " + M); return s['laag'] == x and s['speelt'] == stuk
            doe(q, laag)
            # ── C ──
            t = menu(q); check(t == 'Muziek uitzetten', 'C %s ☰: Muziek uitzetten (%s)' % (spel, t)); q.click('[data-menu=eigen]'); q.wait_for_timeout(2500); check(speelt(None) and hard(q) < 0.0005, 'C %s: stil' % spel); q.close()
            q = open_(ctx, spel, "try { localStorage.setItem('fibro_taal', 'en') } catch (e) {} ;"); q.wait_for_timeout(1000); s = q.evaluate("() => " + M)
            check(s['aan'] is False and s['klaar'] == [], 'C %s: onthouden dat hij uit staat, en hij haalt niets op' % spel); t = menu(q); check(t == 'Turn music on', 'C %s Engels (%s)' % (spel, t)); q.click('[data-menu=eigen]'); check(speelt(stuk), 'C %s: weer aan' % spel)
            if spel in HULP: q.evaluate("s => document.querySelector(s).click()", HULP[spel]); q.wait_for_timeout(200); check('Turn the music on or off with 🎵' in q.evaluate("() => document.getElementById('spelInhoud').innerText"), 'C %s: de muziek staat bij de spelregels' % spel)
            q.wait_for_timeout(1200); q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }"); q.wait_for_timeout(2500); check(hard(q) < 0.0005 and q.evaluate("() => !window.fibroSpelItem"), 'C %s dicht: stil, en de knop is weg' % spel); q.close(); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
