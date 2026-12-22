# proef483 (22 dec 2026, Marcel): vijanden in het echte spel (platformmotor.js, via het sjabloon en platformspel.js):
#  A. een vijand in de lucht valt naar beneden en loopt daarna
#  B. een vijand op één losse tegel staat stil en kijkt soms de andere kant op (het plaatje draait om)
#  C. een vijand stapt op een bewegend platform en rijdt mee, en komt aan de overkant
# Op de oude versie bleef A in de lucht hangen, draaide B razendsnel heen en weer en bleef C op zijn eigen blok.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
KAART = ['....................', '....x...............', '....................', '.............x......', '.............-......', '....................', '......x.............', '.....##mm...###.....', '....................', 'S.#.................', '####################']
W = "document.querySelector('.proefvenster .sjp').sjpStand().w"
try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 740, 740); q = lege_spelpagina(ctx, 'sjabloonplatform')
        q.evaluate("k => import('./sjabloon-platform-ui.js?v=1').then(m => { m.speelLevelProef(document.body, { naam: 'Proef', kaart: k }, { beeld: { plaatjes: {}, decor: [] } }) })", KAART)
        check(wacht(q, "() => document.querySelector('.proefvenster .sjp')?.sjpStand && " + W, 8000), 'het spel start')
        q.evaluate("() => { window.__k = new Set(); window.__x = new Set(); window.__op = false; setInterval(() => { const v = " + W + ".vijanden; for (const z of v) if (z.y <= 4.01 && z.x > 12) { __k.add(z.vx); __x.add(z.x.toFixed(2)) } if (v.some(z => z.plat)) window.__op = true }, 30) }")
        check(wacht(q, "() => " + W + ".vijanden.some(v => v.x < 12 && v.y === 10)", 3000), 'A gevallen tot op de vloer')
        check(wacht(q, "() => window.__op", 20000), 'C op het bewegende platform gestapt')
        if os.environ.get('FOTO'): q.wait_for_timeout(700); q.screenshot(path=os.environ['FOTO'] + '/vijanden.png')
        check(wacht(q, "() => " + W + ".vijanden.some(v => v.x > 11.6 && v.y === 7)", 25000), 'C aan de overkant eraf gestapt')
        check(q.evaluate("() => window.__k.size === 2 && window.__x.size === 1"), 'B stilstaan op een losse tegel en omkijken')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
klaar()
