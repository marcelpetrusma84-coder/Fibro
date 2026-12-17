# proef461.py (17 dec 2026, Moderatie > Foutmeldingen: "switchTab is not defined" op profiel.html en "gaTerug is not
# defined" op chat.html): tikken op een knop voordat de module met zijn functie geladen is.
# De proefpagina (vkproef.html) heeft knoppen met onclick="doeIets(...)"; doeIets komt uit een module die pas binnenkomt
# als de proef dat zegt (zoals op een trage telefoon).
#   A  met vroegeknop.js: vroeg tikken geeft geen fout; als de module er is, gebeurt de laatste tik alsnog (één keer)
#   B  daarna werkt een tik gewoon meteen
#   C  een knop met een functie die er al is (gewoon script) werkt meteen, ook terwijl de module nog laadt
#   D  zonder vroegeknop.js (de oude versie): vroeg tikken geeft "doeIets is not defined"
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


def pagina(met):
    return ('<!DOCTYPE html><html><head><meta charset="UTF-8">'
            + ('<script src="vroegeknop.js?v=1"></script>' if met else '')
            + '<script>window.gedaan = []; window.direct = function (t) { window.gedaan.push("direct:" + t) }</script>'
            + '<script type="module" src="vkmodule.js"></script></head><body>'
            + '<button id="a" onclick="doeIets(\'a\')" style="width:200px;height:60px">A</button>'
            + '<button id="b" onclick="doeIets(\'b\')" style="width:200px;height:60px">B</button>'
            + '<button id="c" onclick="direct(\'c\')" style="width:200px;height:60px">C</button>'
            + '</body></html>')


MODULE = 'window.doeIets = function (t) { window.gedaan.push(t) }'


def opzet(ctx, met):
    wacht_op = []
    ctx.route(re.compile(r'.*/vkproef\.html.*'), lambda r: r.fulfill(status=200, content_type='text/html', body=pagina(met)))
    ctx.route(re.compile(r'.*/vkmodule\.js.*'), lambda r: wacht_op.append(r))  # nog niet: de module "laadt"
    return wacht_op


def laat_module_binnen(wacht_op):
    for r in wacht_op: r.fulfill(status=200, content_type='text/javascript', body=MODULE)


try:
    with sync_playwright() as p:
        b = browser(p)
        GEDAAN = "() => JSON.stringify(window.gedaan)"

        # ── A, B, C ── met vroegeknop.js
        ctx = context(b)
        wacht_op = opzet(ctx, True)
        q = nieuwe_pagina(ctx, 'A')
        q.goto(BASIS + 'vkproef.html', wait_until='commit')
        check(wacht(q, "() => !!document.getElementById('a')", 5000), 'A de knoppen staan er al')
        q.click('#a'); q.click('#b'); q.click('#b')
        check(q.evaluate("() => typeof window.doeIets") == 'undefined', 'A de module is er nog niet')
        check(q.evaluate(GEDAAN) == '[]', 'A nog niets gedaan (%s)' % q.evaluate(GEDAAN))
        q.click('#c')
        check(q.evaluate(GEDAAN) == '["direct:c"]', 'C een knop met een bestaande functie werkt meteen')
        check(wacht(q, "() => true", 100) and len(wacht_op) >= 1, 'A de module is aangevraagd')
        laat_module_binnen(wacht_op)
        check(wacht(q, "() => window.gedaan.length === 2", 5000), 'A de laatste tik gebeurt alsnog')
        q.wait_for_timeout(500)
        check(q.evaluate(GEDAAN) == '["direct:c","b"]', 'A alleen de laatste tik, één keer (%s)' % q.evaluate(GEDAAN))
        q.click('#a')
        check(q.evaluate(GEDAAN) == '["direct:c","b","a"]', 'B daarna werkt een tik meteen')
        ctx.close()
        check(not fouten, 'A geen paginafouten (%s)' % fouten[:3])

        # ── D ── zonder vroegeknop.js: de fout uit Moderatie
        ctx = context(b)
        wacht_op = opzet(ctx, False)
        q = ctx.new_page()
        oud = []
        q.on('pageerror', lambda e: oud.append(str(e)))
        q.goto(BASIS + 'vkproef.html', wait_until='commit')
        wacht(q, "() => !!document.getElementById('a')", 5000)
        q.click('#a')
        q.wait_for_timeout(300)
        check(any('doeIets is not defined' in f for f in oud), 'D zonder vroegeknop.js: "doeIets is not defined" (%s)' % oud[:1])
        laat_module_binnen(wacht_op)
        ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
