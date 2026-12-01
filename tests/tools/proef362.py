# proef362 (1 dec 2026, Marcel): Poker krijgt een intro - Marcels plaatje "Gilded Age Poker" als titelscherm, met een
# eigen ragtime (titelmuziek.js, DEUNTJES.pokertexasholdem).
#  A. Poker heeft een titelscherm (heeftTitelscherm), en het plaatje laadt (assets/poker/intro.webp)
#  B. staande telefoon (390 x 844): het plaatje vult het hele scherm (1 dec 2026: zoals Marcels voorbeeld, het bord over de
#     hele breedte, in de hoogte uitgerekt); geen extra
#     titeltekst erover (die staat al op het plaatje), wel "Tik om te beginnen"
#  C. computer (1280 x 720): het hele plaatje in beeld
#  D. de muziek is het pokerdeuntje (1 dec 2026: Marcels "Gilded Spades", met de ragtime als reserve); tikken sluit het scherm; geen paginafouten
# Foto's: /tmp/proef362-telefoon.png en /tmp/proef362-computer.png. Op de oude versie mislukt A.
# python3 -I proef362.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
# de gemiddelde kleur van een strook (x0..x1 als deel van de breedte, op hoogte y)
STROOK = """([x0, x1, y]) => { const c = document.querySelector('.fibro-titelscherm canvas') || document.querySelector('canvas'); const x = c.getContext('2d')
    const d = x.getImageData(Math.round(c.width * x0), Math.round(c.height * y), Math.max(1, Math.round(c.width * (x1 - x0))), 1).data; let r = 0, g = 0, b = 0, n = d.length / 4
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2] } return [r / n, g / n, b / n] }"""
def open_titel(b, breed, hoog):
    ctx = context(b, breed, hoog)
    q = lege_spelpagina(ctx, 'titel %d' % breed)
    q.evaluate(r"""async () => { window.TS = await import('./titelscherm.js?v=1'); window.TM = await import('./titelmuziek.js?v=' + (await (await fetch('./titelscherm.js')).text()).match(/titelmuziek\.js\?v=(\d+)/)[1])   // dezelfde kopie als het titelscherm
        window.klaar = null; TS.toonTitelscherm({ spelId: 'pokertexasholdem', naam: "Poker Texas Hold'em" }).then(v => window.klaar = v) }""")
    q.wait_for_timeout(2600)
    return ctx, q
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx, q = open_titel(b, 390, 844)
        check(q.evaluate("() => TS.heeftTitelscherm('pokertexasholdem')"), 'A Poker heeft een titelscherm')
        maat = q.evaluate("""() => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok([0, 0]); i.src = './assets/poker/intro.webp?v=2' })""")
        check(maat[0] >= 1300 and abs(maat[0] / maat[1] - 16 / 9) < 0.05, 'A het plaatje laadt (%s)' % maat)
        q.screenshot(path='/tmp/proef362-telefoon.png')
        # het bord is donker (roodbruin) met goud; links en rechts van het midden op de hoogte van de titel is het plaatje
        # 1 dec 2026 (Marcel): staand vult het plaatje het hele scherm, van boven tot onder (geen donkere randen)
        randen = [q.evaluate(STROOK, [0.05, 0.95, y]) for y in (0.015, 0.985)]
        check(all(sum(c) / 3 > 45 for c in randen), 'B het plaatje vult het hele scherm, ook boven en onder (%s)' % [[round(v) for v in c] for c in randen])
        check(q.evaluate("() => TM.speeltNu()") == 'pokertexasholdem', 'D de muziek is het pokerdeuntje (%s)' % q.evaluate("() => TM.speeltNu()"))
        # 1 dec 2026: Marcels eigen muziek "Gilded Spades" (assets/poker/gilded-spades.mp3) laadt en is te ontleden
        mp3 = q.evaluate("""async () => { const d = TM.DEUNTJES.pokertexasholdem; if (!d.bestand) return null
            const r = await fetch(d.bestand); const b = await r.arrayBuffer(), n = b.byteLength, ac = new OfflineAudioContext(2, 44100, 44100)
            const buf = await ac.decodeAudioData(b); return [d.bestand, Math.round(buf.duration), n] }""")
        check(mp3 and 'gilded-spades.mp3' in mp3[0] and 70 <= mp3[1] <= 80 and 1000 < mp3[2] < 1500000, 'D de muziek is Gilded Spades (mp3, ongeveer 75 s, klein genoeg) (%s)' % mp3)
        bron = q.evaluate("async () => (await fetch('./titelscherm.js')).text()")
        check("if (scene.geenTitel) return tikTekst(t)" in bron, 'B geen extra titel over het plaatje, wel "Tik om te beginnen"')
        q.mouse.click(195, 400)
        check(wacht(q, "() => window.klaar === true", 4000), 'D tikken sluit het titelscherm')
        ctx.close()
        ctx, q = open_titel(b, 1280, 720)
        q.screenshot(path='/tmp/proef362-computer.png')
        hoeken = [q.evaluate(STROOK, [0.02, 0.06, 0.08]), q.evaluate(STROOK, [0.94, 0.98, 0.92])]
        check(all(sum(c) / 3 > 25 for c in hoeken), 'C computer: het hele plaatje, tot in de hoeken (%s)' % [[round(v) for v in c] for c in hoeken])
        ctx.close(); b.close()
except Exception as e:
    check(False, 'proef liep vast: %s' % e)
klaar()
