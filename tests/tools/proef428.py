# proef428 (11 dec 2026, Marcel): de startpagina laadt de vijf Homes (samen ongeveer 2 MB) pas als je in de buurt van
# de Profiel Showcase komt, en in de schuifrij alleen de telefoontjes die (bijna) in beeld zijn (startpagina.js v4).
#  A. telefoon (390 px), net binnen: nog geen enkele Home of achtergrond opgehaald
#  B. naar de Profiel Showcase: Sanne (de eerste) laadt, Sem (de laatste, ver naar rechts) nog niet
#  C. de rij naar rechts schuiven: dan laadt Sem ook, met zijn achtergrond, en zijn Home schuift weer vanzelf
#  D. computer (1366 px): bij de Profiel Showcase laden alle vijf (ze staan naast elkaar)
# Op de oude versie mislukt A (alle Homes meteen).
# python3 -I proef428.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright


def open_start(b, breed, hoog):
    ctx = context(b, breed=breed, hoog=hoog, has_touch=breed < 600)
    nep_supabase(ctx, lambda r, u, body: None)
    inloggen(ctx, None, taal='nl')
    pg = nieuwe_pagina(ctx, 'start428-%d' % breed)
    pg.opgehaald = []
    pg.on('request', lambda r: pg.opgehaald.append(r.url) if '/assets/landing/profiel-' in r.url or '/assets/landing/achtergrond-' in r.url else None)
    pg.goto(BASIS + 'login.html')
    wacht(pg, "() => document.querySelectorAll('.l-menubalk span').length === 20", 8000)
    pg.wait_for_timeout(1200)
    return pg


def geladen(pg, naam):
    return pg.evaluate("n => { const i = document.querySelector('.l-telefoon[data-profiel=\"' + n + '\"] .l-scherm img'); return !!(i && i.getAttribute('src') && i.complete && i.naturalWidth > 0) }", naam)


with sync_playwright() as p:
    b = browser(p)

    # ── A ── telefoon, net binnen
    pg = open_start(b, 390, 844)
    check(pg.opgehaald == [], 'A: bij binnenkomst nog geen Home of achtergrond opgehaald (%s)' % [u.split('/')[-1] for u in pg.opgehaald])

    # ── B ── naar de Profiel Showcase
    pg.evaluate("() => document.getElementById('showcase').scrollIntoView()")
    check(wacht(pg, "() => { const i = document.querySelector('.l-telefoon[data-profiel=\"sanne\"] .l-scherm img'); return i.complete && i.naturalWidth > 0 }", 6000), 'B: de Home van Sanne laadt')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.l-telefoon[data-profiel=\"sanne\"] .l-scherm')).backgroundImage.includes('achtergrond-sanne')"), 'B: met haar achtergrond')
    pg.wait_for_timeout(800)
    check(not any('profiel-sem' in u for u in pg.opgehaald), 'B: de Home van Sem (ver naar rechts) nog niet (%s)' % [u.split('/')[-1].split('?')[0] for u in pg.opgehaald])

    # ── C ── de rij naar rechts
    pg.evaluate("() => { const r = document.getElementById('telefoons'); r.scrollLeft = r.scrollWidth }")
    check(wacht(pg, "() => { const i = document.querySelector('.l-telefoon[data-profiel=\"sem\"] .l-scherm img'); return !!i.getAttribute('src') && i.complete && i.naturalWidth > 0 }", 6000), 'C: na het schuiven laadt Sem')
    check(any('achtergrond-sem' in u for u in pg.opgehaald), 'C: met zijn achtergrond')
    stand = pg.evaluate("() => document.querySelector('.l-telefoon[data-profiel=\"sem\"] .l-scherm').scrollTop")
    pg.wait_for_timeout(3500)
    check(pg.evaluate("() => document.querySelector('.l-telefoon[data-profiel=\"sem\"] .l-scherm').scrollTop") > stand, 'C: en zijn Home schuift vanzelf')
    pg.context.close()

    # ── D ── computer
    pg = open_start(b, 1366, 860)
    pg.evaluate("() => document.getElementById('showcase').scrollIntoView()")
    check(wacht(pg, "() => [...document.querySelectorAll('#telefoons .l-scherm img')].every(i => i.getAttribute('src') && i.complete && i.naturalWidth > 0)", 8000), 'D: op de computer laden alle vijf')
    pg.context.close()
    b.close()

klaar()
