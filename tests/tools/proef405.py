# proef405 (8 dec 2026, Marcel): de startpagina: Geomon met de echte radar, de chat en samen spelen (login.html,
# startpagina.js, radar-demo.html, geomondemo.js).
#  A. Geomon: de radar laadt in het telefoontje (de echte kaart: wegen en gebouwen), stil op het centrum van Utrecht;
#     hij kiest een signaal en het kaartje ernaast laat zien wat je daar zou vinden
#  B. even later: nieuwe signalen (de radar wisselt vanzelf)
#  C. "Bekijk de radar bij jou in de buurt": je plek (nagemaakt: Amersfoort) gaat alleen afgerond in het adres van de
#     radar, de uitleg zegt dat hij op jouw plek staat
#  D. een plek buiten de kaart (Parijs): de radar valt terug op Utrecht en de uitleg zegt waarom
#  E. de chat: kop, gesprek en balk geladen; het gesprek scrollt vanzelf
#  F. samen spelen: de video speelt (stil, in een lus); minder beweging = niet vanzelf, wel met knoppen
#  G. in het Engels: Go outside and find geomon; geen paginafouten
# Op de oude versie mislukt A al (geen Geomon-blok).
# python3 -I proef405.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

RADAR = "() => document.getElementById('radarDemo').contentDocument"


def open_start(b, taal='nl', **extra):
    ctx = context(b, **extra)
    nep_supabase(ctx, lambda r, u, body: None)
    inloggen(ctx, None, taal=taal)
    pg = nieuwe_pagina(ctx, 'start-' + taal)
    pg.goto(BASIS + 'login.html')
    return pg


def naar(pg, id):
    pg.evaluate("id => document.getElementById(id).scrollIntoView()", id)


def radar_klaar(pg, ms=15000):
    return wacht(pg, "() => { const d = document.getElementById('radarDemo').contentDocument; const g = d && d.querySelector('.gmr'); return !!g && +g.dataset.wegen > 0 && d.querySelectorAll('.gmr-marker').length >= 2 }", ms)


with sync_playwright() as p:
    b = browser(p)

    # ── A, B ── de radar
    pg = open_start(b)
    naar(pg, 'geomon')
    check(radar_klaar(pg), 'A: de radar staat in het telefoontje, met wegen en signalen')
    st = pg.evaluate("() => document.getElementById('radarDemo').contentDocument.querySelector('.gmr-status').textContent")
    check('Actief' in st, 'A: de radar is actief (%s)' % st)
    check(pg.evaluate("() => !document.getElementById('radarDemo').src.includes('#')"), 'A: zonder plek: geen plek in het adres (Utrecht)')
    check(wacht(pg, "() => document.getElementById('vondstTitel').textContent !== 'Wat vind jij op de radar?'", 9000),
          'A: het kaartje laat zien wat je vindt (%s)' % pg.evaluate("() => document.getElementById('vondstTitel').textContent"))
    check(pg.evaluate("() => /\\d+ m/.test(document.getElementById('vondstTekst').textContent)"), 'A: met hoe ver het is')
    eerst = pg.evaluate("() => [...document.getElementById('radarDemo').contentDocument.querySelectorAll('.gmr-marker')].map(m => m.dataset.signaal).join()")
    check(wacht(pg, "e => [...document.getElementById('radarDemo').contentDocument.querySelectorAll('.gmr-marker')].map(m => m.dataset.signaal).join() !== '%s'" % eerst, 10000),
          'B: even later nieuwe signalen')
    pg.context.close()

    # ── C ── je eigen plek
    pg = open_start(b, geolocation={'latitude': 52.1561113, 'longitude': 5.3878266}, permissions=['geolocation'])
    naar(pg, 'geomon'); radar_klaar(pg)
    pg.click('#radarPlek')
    check(wacht(pg, "() => document.getElementById('radarDemo').src.endsWith('#lat=52.15611&lon=5.38783')", 5000),
          'C: je plek gaat afgerond in het adres van de radar (%s)' % pg.evaluate("() => document.getElementById('radarDemo').src.split('#')[1]"))
    check(radar_klaar(pg), 'C: de radar tekent jouw buurt')
    check('jouw plek' in pg.evaluate("() => document.getElementById('radarNoot').textContent"), 'C: de uitleg zegt dat hij op jouw plek staat')
    pg.context.close()

    # ── D ── buiten de kaart
    pg = open_start(b, geolocation={'latitude': 48.8566, 'longitude': 2.3522}, permissions=['geolocation'])
    naar(pg, 'geomon'); radar_klaar(pg)
    pg.click('#radarPlek')
    check(wacht(pg, "() => document.getElementById('radarNoot').textContent.includes('buiten de kaart')", 15000), 'D: Parijs ligt buiten de kaart: de uitleg zegt waarom')
    check(radar_klaar(pg), 'D: en de radar staat weer op Utrecht')

    # ── E ── de chat
    naar(pg, 'samen')
    check(wacht(pg, "() => [...document.querySelectorAll('.l-chatscherm img')].every(i => i.complete && i.naturalWidth === 780)", 8000), 'E: kop, gesprek en balk van de chat geladen')
    check(wacht(pg, "() => document.querySelector('.l-chatscherm .l-scherm').scrollTop > 20", 9000), 'E: het gesprek scrollt vanzelf')

    # ── F ── de video
    pg.evaluate("() => document.getElementById('samenVideo').scrollIntoView()")
    check(wacht(pg, "() => { const v = document.getElementById('samenVideo'); return /samen-nl\\.(webm|mp4)/.test(v.currentSrc) && !v.paused && v.muted && v.loop }", 8000),
          'F: de video van samen spelen speelt (stil, in een lus)')
    pg.context.close()
    pg = open_start(b, reduced_motion='reduce')
    pg.evaluate("() => document.getElementById('samenVideo').scrollIntoView()"); pg.wait_for_timeout(1500)
    check(pg.evaluate("() => { const v = document.getElementById('samenVideo'); return v.paused && v.controls }"), 'F: minder beweging: niet vanzelf, wel met knoppen')
    pg.context.close()

    # ── G ── Engels
    pg = open_start(b, taal='en')
    check(pg.evaluate("() => document.getElementById('geomonKop').textContent") == 'Go outside and find geomon', 'G: Go outside and find geomon')
    naar(pg, 'samen')
    check(wacht(pg, "() => document.querySelector('.l-chatkop').src.includes('chat-kop-en') && document.getElementById('samenVideo').poster.includes('samen-en')", 5000), 'G: de Engelse chat en video')
    pg.context.close()
    b.close()

klaar()
