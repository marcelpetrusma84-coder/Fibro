# proef482 (22 dec 2026, Marcel): de gedeelde basis van de platformspellen (platformspel.js, platformregels.js). Twee spellen
# worden echt geïnstalleerd (in een kopie) en gespeeld:
#  A. elk spel start met zijn eigen naam, knoppen, soort en levels (vroeger heette elk startscherm "Springer")
#  B. ze lopen los van elkaar: eigen levels op je toestel, de score naar het scorebord
#  C. één verandering in de basis zit meteen in allebei
#  D. in het Engels staat de Engelse naam op het startscherm
# Op de oude versie mislukt A (de naam) en C (elk spel had een eigen kopie).
import sys, os, json, subprocess, tempfile, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

MAAK = """import { writeFileSync } from 'node:fs'
globalThis.window = {}
const [,, repo, uit] = process.argv
const P = await import(repo + '/platformpakket.js'), G = await import(repo + '/platformsoorten.js'), { maakSpel } = await import(repo + '/spelmaker.js')
const PNG = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
for (const [id, nl, en, icoon, soort] of [['kikkersprong', 'Kikkersprong', 'Frog Jump', '🐸', 'klim'], ['ridderren', 'Ridderren', 'Knight Run', '🛡️', 'zwaard']]) {
  const c = Object.assign(P.nieuwConcept(), { stijl: G.stijlVan(soort), besturing: G.besturingVan(soort), levels: [G.levelVan(soort)] })
  const spel = maakSpel({ soort: 'arcade', platform: true, naam: nl, naamEn: en, icoon, uitleg: 'Loop en spring door het level.', uitlegEn: 'Walk and jump through the level.', regels: 'Loop en spring, en ga door de deur aan het einde.', met: { vriend: false }, spraak: 'uit', plaatje: PNG, id })
  writeFileSync(uit + '/' + id + '.json', JSON.stringify(P.maakPakket(c, spel)))
}"""
S = "document.querySelector('.sjp').sjpStand()"
tmp = tempfile.mkdtemp(prefix='proef482_')
try:
    kopie = os.path.join(tmp, 'app'); os.mkdir(kopie)
    for n in os.listdir(MAP):
        if n not in ('.git', 'node_modules', '_site', 'studio-spellen.js', 'spelicoon', 'spellen', 'assets'): os.symlink(os.path.join(MAP, n), os.path.join(kopie, n))
    shutil.copy(os.path.join(MAP, 'studio-spellen.js'), kopie)
    for m in ('spelicoon', 'spellen', 'assets'): os.mkdir(os.path.join(kopie, m))
    open(os.path.join(tmp, 'maak.mjs'), 'w').write(MAAK)
    uit = subprocess.run(['node', os.path.join(tmp, 'maak.mjs'), MAP, tmp], capture_output=True, text=True)
    for i in ('kikkersprong', 'ridderren'):
        uit = subprocess.run(['node', os.path.join(MAP, 'tests/tools/studio-platform-installeer.mjs'), os.path.join(tmp, i + '.json'), '--map', kopie], capture_output=True, text=True)
        check(uit.returncode == 0, 'het spel %s is geïnstalleerd (%s)' % (i, (uit.stdout + uit.stderr).strip()[-160:]))
        check(os.path.getsize(os.path.join(kopie, i + '-ui.js')) < 6000, '%s-ui.js is dun (%d bytes)' % (i, os.path.getsize(os.path.join(kopie, i + '-ui.js'))))
    with sync_playwright() as p:
        b = browser(p)
        def open_spel(i, taal='nl', basis=None):
            ctx = context(b, 360, 740, has_touch=True)
            def geef(route):
                n = route.request.url.split('?')[0].split('/')[-1]
                if basis and n == 'platformspel.js':
                    s = open(os.path.join(MAP, n), encoding='utf-8').read(); return route.fulfill(status=200, content_type='text/javascript', body=basis(s))
                f = os.path.join(kopie, n)
                return route.fulfill(status=200, content_type='text/javascript', body=open(f, encoding='utf-8').read())
            for n in ('kikkersprong', 'ridderren'): ctx.route('**/%s*.js*' % n, geef)
            ctx.route('**/studio-spellen.js*', geef)
            if basis: ctx.route('**/platformspel.js*', geef)
            q = lege_spelpagina(ctx, i); q.evaluate("() => import('./studio-spellen.js?v=1')")
            if taal == 'en':   # taal.js wist deze lege testpagina: zoek de Engelse woorden hier zelf op
                q.evaluate("i => { window.T = (s, v) => String(window.FIBRO_EN[s] || s).replace(/\\{(\\w+)\\}/g, (m, k) => v && k in v ? v[k] : m); return import('./' + i + '-ui.js?v=1').then(m => m.start({})) }", i)
            else: start_spel(q, i + '-ui.js?v=1', {'solo': 'record:7'})
            wacht(q, "() => document.querySelector('.sjp')?.sjpStand", 5000)
            return ctx, q
        for i, naam, icoon, doel, knop in (('kikkersprong', 'Kikkersprong', '🐸', 'munten', 'omhoog'), ('ridderren', 'Ridderren', '🛡️', 'vijanden', 'slaan')):
            ctx, q = open_spel(i)
            check(q.inner_text('.sjp-titel') == naam and q.inner_text('#spelTitelBar') == icoon + ' ' + naam, 'A %s: de eigen naam op het startscherm en de balk (%s)' % (i, q.inner_text('.sjp-titel')))
            q.click('.sjp-start'); q.wait_for_timeout(300)
            check(q.evaluate("() => " + S + ".w.doel") == doel and q.locator('.pk-knop[data-knop=%s]' % knop).count() == 1, 'A %s: de eigen soort en knoppen' % i)
            q.evaluate("() => { const s = " + S + "; s.levens = 1; s.w.speler.y = 99 }")
            check(wacht(q, "() => window.__scores && window.__scores.length === 1", 4000), 'B %s: de score gaat naar het scorebord' % i)
            ctx.close()
            ctx, q = open_spel(i, basis=lambda s: s.replace(">❓</button>'", ">🆕</button>'"))
            check(q.inner_text('.sjp-hulp') == '🆕', 'C %s: een verandering in de basis zit er meteen in' % i)
            ctx.close()
        ctx, q = open_spel('ridderren', 'en')
        check(q.inner_text('.sjp-titel') == 'Knight Run', 'D in het Engels: %s' % q.inner_text('.sjp-titel'))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'de proef liep vast: %r' % e)
finally:
    shutil.rmtree(tmp, ignore_errors=True)
klaar()
