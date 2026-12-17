# proef458 (16 dec 2026, Marcel): Geomon - soorten verblijf. Elke geomon kan in elk verblijf (G.VERBLIJVEN).
#  A. 🏠 Verblijf: het lege verblijf (mand), je geomon erin en het voorstukje erover (zijn voeten zitten erachter)
#  B. nog een keer op 🏠 Verblijf tikken = kies een verblijf; de doos kiezen = hij zit in de doos (en dat blijft bewaard)
#  C. 🌿 Vrij: het verblijf kleiner erachter, je geomon ervoor (geen voorstukje), ook in de kamer
#  A1. 17 dec 2026: het verblijf staat in een kamer (kamer.webp), met een schaduw op de vloer
#  A2. tikken op je geomon werkt ook als het voorstukje over hem heen ligt
#  D. een andere geomon heeft zijn eigen verblijf; de plaatjes laden; geen paginafouten
# Op de oude versie mislukt A (er was geen verblijf, alleen tralies).
# python3 -I proef458.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000458'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID


def mon(id, soort):
    return {'id': id, 'soort': soort, 'level': 7, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


STAND = """() => { const v = document.querySelector('.gmw-veld.met-verblijf'); if (!v) return null
  const t = v.querySelector('.gmw-thuis'), sp = v.querySelector('.gmw-sprong'), voor = v.querySelector('.gmw-voorstuk')
  const imgs = [...v.querySelectorAll('.gmw-thuis img')]
  return { verblijf: v.dataset.verblijf, hok: v.classList.contains('hok'), spInThuis: !!t && t.contains(sp), voor: !!voor,
    geladen: imgs.length > 0 && imgs.every(i => i.complete && i.naturalWidth > 0),
    voorBoven: voor ? +getComputedStyle(voor).zIndex > +getComputedStyle(sp).zIndex : null,
    thuisH: t ? t.getBoundingClientRect().height : 0, veldH: v.getBoundingClientRect().height } }"""

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    st = {'versie': 1, 'geomon': [mon('m1', 'kikker'), mon('m2', 'beer')], 'actief': 'm1', 'vrij': False, 'radar': False, 'munten': 0, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => !!document.querySelector('.gmw-veld.met-verblijf .gmw-thuis')", 15000), 'A. de widget toont een verblijf')
    wacht(pg, "() => [...document.querySelectorAll('.gmw-thuis img')].every(i => i.complete && i.naturalWidth > 0)", 8000)
    s = pg.evaluate(STAND)
    check(s and s['verblijf'] == 'mand' and s['hok'] and s['spInThuis'] and s['voor'] and s['voorBoven'], 'A. in de mand, met het voorstukje vóór je geomon ' + json.dumps(s))
    check(s and s['geladen'], 'A. de plaatjes van het verblijf laden')
    kamer = pg.evaluate("() => getComputedStyle(document.querySelector('.gmw-veld.hok.met-verblijf')).backgroundImage")
    check('kamer.webp' in kamer, 'A. 17 dec 2026: het verblijf staat in de kamer (' + kamer[-40:] + ')')
    pg.locator('.gmw-veld').screenshot(path='/tmp/proef458-mand.png')
    pg.click('.gmw-thuis .gmw-sprong', timeout=5000)   # het voorstukje mag het tikken niet tegenhouden
    check(wacht(pg, "() => !!document.querySelector('.gmw-menu')", 3000), 'A. tik op je geomon in het verblijf = het wolkje')
    pg.evaluate("() => document.querySelector('.gmw-menu')?.sluit?.()")

    pg.click('.gmw-wissel [data-modus=verblijf]')
    check(wacht(pg, "() => document.querySelectorAll('.gmw-verblijfkeuze button[data-verblijf]').length >= 2", 4000), 'B. nog een keer tikken = kies een verblijf')
    pg.click('.gmw-verblijfkeuze button[data-verblijf=doos]')
    check(wacht(pg, "() => document.querySelector('.gmw-veld')?.dataset.verblijf === 'doos' && !document.querySelector('.gmw-verblijfkeuze')", 4000), 'B. hij zit nu in de doos')
    bewaard = pg.evaluate("k => JSON.parse(localStorage.getItem(k)).geomon.find(g => g.id === 'm1').verblijf", SLEUTEL)
    check(bewaard == 'doos', 'B. de doos wordt bewaard (' + str(bewaard) + ')')
    wacht(pg, "() => [...document.querySelectorAll('.gmw-thuis img')].every(i => i.complete && i.naturalWidth > 0)", 8000)
    pg.locator('.gmw-veld').screenshot(path='/tmp/proef458-doos.png')

    pg.click('.gmw-wissel [data-modus=vrij]')
    check(wacht(pg, "() => { const v = document.querySelector('.gmw-veld.met-verblijf'); return v && !v.classList.contains('hok') }", 4000), 'C. vrij')
    s = pg.evaluate(STAND)
    check(s and s['verblijf'] == 'doos' and not s['spInThuis'] and not s['voor'] and s['thuisH'] < s['veldH'] * 0.8, 'C. het verblijf kleiner erachter, je geomon ervoor ' + json.dumps(s))
    kamer = pg.evaluate("() => getComputedStyle(document.querySelector('.gmw-veld.met-verblijf')).backgroundImage")
    check('kamer.webp' in kamer, 'C. 17 dec 2026: ook vrij in de kamer')
    pg.wait_for_timeout(300)
    pg.locator('.gmw-veld').screenshot(path='/tmp/proef458-vrij.png')

    # de beer (de andere geomon): die heeft zijn eigen verblijf (nog niets gekozen = de mand)
    pg.evaluate("k => { const s = JSON.parse(localStorage.getItem(k)); s.actief = 'm2'; s.vrij = false; localStorage.setItem(k, JSON.stringify(s)) }", SLEUTEL)
    pg.reload()
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=2000)
    except Exception: pass
    check(wacht(pg, "() => document.querySelector('.gmw-veld.met-verblijf')?.dataset.verblijf === 'mand' && document.querySelector('.gmw-sprong img')?.src.includes('beer')", 10000), 'D. de beer woont nog in de mand')
    b.close()
klaar()
