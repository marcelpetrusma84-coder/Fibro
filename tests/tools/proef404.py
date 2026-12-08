# proef404 (8 dec 2026, Marcel): Wereldklok, Datum en Batterij weer beschikbaar (tijdwidgets.js, widgets.js).
#  A. de Store: bij Widgets staan Wereldklok, Datum en Batterij
#  B. op Home (aangezet, in de indeling van je profiel): de klok met steden en tijden, de datum van vandaag, de batterij
#  C. Steden beheren: Londen erbij, Tokio eraf, Klaar = bewaard (dezelfde sleutel als vroeger: wereldklok_steden)
#  D. een oude indeling van Home (fibro_widgets_home_<uid>) tekent ze nog steeds
#  E. in het Engels: World clock, Date, Battery; geen paginafouten
# Op de oude versie mislukt A al (ze stonden nergens meer om aan te zetten).
# python3 -I proef404.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000404'
S = sessie(UID)
W = lambda id, t, w, h, i: {'id': id, 'icon': '•', 'titel': t, 'w': w, 'h': h, 'volgorde': i, 'aan': True}
DRIE = [W('klok', 'Wereldklok', 4, 2, 0), W('datum', 'Datum', 2, 1, 1), W('batterij', 'Batterij', 2, 1, 2)]


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def pagina(b, adres, taal='nl', extra=None):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    inloggen(ctx, S, taal=taal, extra=extra or {})
    pg = nieuwe_pagina(ctx, adres + '-' + taal)
    pg.goto(BASIS + adres)
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=2500)
    except Exception: pass
    return pg


with sync_playwright() as p:
    b = browser(p)

    # ── A ── de Store
    pg = pagina(b, 'store.html')
    wacht(pg, "() => !!document.querySelector('[data-soort=widget]')", 15000)
    pg.click('[data-soort=widget]')
    check(wacht(pg, "() => ['klok', 'datum', 'batterij'].every(id => !!document.querySelector('.item[data-id=' + id + ']'))", 8000),
          'A: Wereldklok, Datum en Batterij staan in de Store bij Widgets')
    pg.context.close()

    # ── B ── op Home
    pg = pagina(b, 'index.html', extra={'fibro_widgets_profiel_' + UID: DRIE})
    check(wacht(pg, "() => document.querySelectorAll('#profiel-sectie .tdw-rij').length === 3", 12000), 'B: de klok met drie steden')
    steden = pg.evaluate("() => [...document.querySelectorAll('.tdw-stad')].map(e => e.textContent)")
    check(steden == ['Amsterdam', 'New York', 'Tokio'], 'B: zonder keuze Amsterdam, New York en Tokio (%s)' % steden)
    check(all(len(t) >= 5 and t[2] == ':' for t in pg.evaluate("() => [...document.querySelectorAll('.tdw-tijd')].map(e => e.firstChild.textContent)")), 'B: elke stad een tijd (uu:mm)')
    dag = pg.evaluate("() => document.querySelector('#profiel-sectie .tdw-groot')?.textContent")
    check(dag == str(pg.evaluate("new Date().getDate()")), 'B: de datum van vandaag (%s)' % dag)
    check(wacht(pg, "() => /^(\\d+%|N\\/A)$/.test(document.querySelector('.tdw-batt')?.textContent || '')", 4000), 'B: de batterij (%s)' % pg.evaluate("() => document.querySelector('.tdw-batt')?.textContent"))

    # ── C ── steden beheren
    pg.click('.tdw-knop')
    pg.check('.tdw-keuze input[value=Londen]'); pg.uncheck('.tdw-keuze input[value=Tokio]')
    pg.click('.tdw-knop.klaar')
    steden = pg.evaluate("() => [...document.querySelectorAll('.tdw-stad')].map(e => e.textContent)")
    check(steden == ['Amsterdam', 'Londen', 'New York'], 'C: Londen erbij, Tokio eraf (%s)' % steden)
    check(pg.evaluate("() => localStorage.getItem('wereldklok_steden')") == '["Amsterdam","Londen","New York"]', 'C: bewaard in wereldklok_steden')
    pg.context.close()

    # ── D ── een oude indeling van Home
    pg = pagina(b, 'index.html', extra={'fibro_widgets_home_' + UID: DRIE, 'wereldklok_steden': ['Sydney']})
    check(wacht(pg, "() => document.querySelector('#home-sectie .tdw-stad')?.textContent === 'Sydney' && !!document.querySelector('#home-sectie .tdw-batt')", 12000),
          'D: in een oude indeling van Home nog steeds (met de steden van vroeger)')
    pg.context.close()

    # ── E ── Engels
    pg = pagina(b, 'index.html', taal='en', extra={'fibro_widgets_profiel_' + UID: DRIE})
    wacht(pg, "() => !!document.querySelector('.tdw-batt')", 12000)
    titels = pg.evaluate("() => [...document.querySelectorAll('#profiel-sectie .widget-blok')].map(b => b.textContent).join(' ')")
    check(all(t in titels.upper() for t in ['WORLD CLOCK', 'DATE', 'BATTERY']), 'E: World clock, Date, Battery')
    check('Manage cities' in titels and 'Tokyo' in titels, 'E: Manage cities, Tokyo')
    pg.context.close()
    b.close()

klaar()
