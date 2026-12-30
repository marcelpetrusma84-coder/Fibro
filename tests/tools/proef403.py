# proef403 (8 dec 2026, Marcel): de startpagina van stekky.online (login.html, startpagina.js, speldemo.js).
#  A. telefoon (390 px): de taalkeuze staat één keer, bovenin (niet in het inlogvak); het inlogvak komt direct na de uitleg
#  B. Profiel Showcase: vijf telefoontjes met een plaatje van een Home dat laadt en vanzelf naar beneden scrollt; een
#     achtergrond (data-achtergrond) staat stil achter de Home
#  C. Game demo's: een kaartje voor elk spel uit SOLO_SPELLEN; de knopjes Kaarten / Bord / Arcade filteren
#  D. een demo: titelscherm, het echte spel in een venster, klokje 2:00, alleen niveaus (geen vriend/groep/scores);
#     na 2 minuten gaat het venster dicht en vraagt de pagina om een account; Account aanmaken = Registreren, met de cursor
#     in "Je eigen naam"
#  E. zelf het venster sluiten (☰ > Spel verlaten): klokje weg, geen vraag
#  F. Geomon Arena als demo: drie oefen-geomon, dus je kunt meteen vechten
#  G. computer (1366 px): links Wat is Stekky, rechts het inlogvak, bovenin de links en "Nu registreren"
#  H. in het Engels: Profile Showcase, Play demo, de Engelse plaatjes; geen paginafouten
# 9 dec 2026: A controleert ook dat het bèta-label op één regel staat (stond eerst B-E-T-A onder elkaar).
# Op de oude versie mislukt B al (geen telefoontjes, geen demo's).
# python3 -I proef403.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

VENSTER = "() => !!document.querySelector('iframe.fibro-spelvenster')"
KLOK = "() => document.querySelector('.sd-klok')?.textContent || ''"
TIJD_VOORUIT = "s => { const echt = Date.now.bind(Date); Date.now = () => echt() + s * 1000 }"


def open_start(b, breed=390, hoog=844, taal='nl'):
    ctx = context(b, breed=breed, hoog=hoog, has_touch=breed < 600)
    nep_supabase(ctx, lambda r, u, body: None)
    inloggen(ctx, None, taal=taal)
    pg = nieuwe_pagina(ctx, 'start-%d-%s' % (breed, taal))
    pg.goto(BASIS + 'login.html')
    wacht(pg, "() => document.querySelectorAll('.l-menubalk span').length === 20", 8000)
    return pg


def naar_demos(pg):
    pg.evaluate("() => document.getElementById('demos').scrollIntoView()")
    return wacht(pg, "() => document.querySelectorAll('.l-demo').length > 15", 12000)


def start_demo(pg, spel):
    pg.click('.l-demo[data-spel=%s]' % spel)
    pg.wait_for_timeout(900)
    if not pg.evaluate(VENSTER): pg.mouse.click(195, 420)       # door het titelscherm tikken
    return wacht(pg, VENSTER, 6000) and wacht(pg, "() => !!document.querySelector('iframe.fibro-spelvenster').contentDocument?.querySelector('.niveau-btn, canvas, .gar-knop')", 8000)


def in_spel(pg, js):
    return pg.evaluate("() => { const d = document.querySelector('iframe.fibro-spelvenster').contentDocument; return (" + js + ")(d) }")


with sync_playwright() as p:
    b = browser(p)

    # ── A ── telefoon
    pg = open_start(b)
    taal = pg.evaluate("() => [...document.querySelectorAll('[data-kies-taal]')].map(k => [k.textContent, k.getAttribute('aria-pressed'), !!k.closest('.card'), !!k.closest('.l-kop')])")
    check(taal == [['Nederlands', 'true', False, True], ['English', 'false', False, True]], 'A: taalkeuze één keer, bovenin (%s)' % taal)
    y = pg.evaluate("() => ['#watKop', '.card', '.l-punten'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top))")
    check(y[0] < y[1] < y[2], 'A: eerst de uitleg, dan het inlogvak, dan de punten (%s)' % y)
    check(pg.evaluate("() => document.querySelector('.beta-label').textContent.trim().toUpperCase()") == 'BÈTA', 'A: het label zegt BÈTA')
    hoog = pg.evaluate("() => Math.round(document.querySelector('.beta-label').getBoundingClientRect().height)")
    check(hoog < 24, 'A: het bèta-label staat op één regel, niet B-E-T-A onder elkaar (%s px hoog)' % hoog)
    check(not pg.evaluate("() => !!document.querySelector('input[type=email]')"), 'A: geen e-mailveld (Stekky vraagt geen e-mailadres)')

    # ── B ── Profiel Showcase
    pg.evaluate("() => document.getElementById('showcase').scrollIntoView()")
    pg.evaluate("() => document.querySelectorAll('.l-telefoons .l-scherm img').forEach(i => i.loading = 'eager')")
    # 11 dec 2026 (proef428): de Homes laden pas als ze (bijna) in beeld zijn; schuif de rij langs zodat alle vijf laden
    for x in range(0, 6):
        pg.evaluate("x => { const r = document.getElementById('telefoons'); r.scrollLeft = r.scrollWidth * x / 5 }", x)
        pg.wait_for_timeout(250)
    pg.evaluate("() => { document.getElementById('telefoons').scrollLeft = 0 }")
    check(wacht(pg, "() => [...document.querySelectorAll('.l-telefoons .l-scherm img')].filter(i => i.complete && i.naturalWidth === 780).length === 5", 25000),
          'B: vijf Homes geladen (780 px breed)')
    ag = pg.evaluate("() => [...document.querySelectorAll('.l-telefoon[data-achtergrond]')].map(f => [f.dataset.profiel, getComputedStyle(f.querySelector('.l-scherm')).backgroundImage.includes('achtergrond-' + f.dataset.profiel)])")
    check(all(x[1] for x in ag), 'B: een achtergrond staat stil achter de Home (%s)' % ag)
    check(pg.evaluate("() => [...document.querySelectorAll('.l-telefoons .l-scherm img')].every(i => i.src.includes('-nl.webp'))"), 'B: de Nederlandse plaatjes')
    check(wacht(pg, "() => document.querySelector('.l-scherm').scrollTop > 20", 9000), 'B: het eerste telefoontje scrollt vanzelf')
    check(pg.evaluate("() => document.querySelector('.l-menubalk').textContent") == 'HomeVriendenChatStoreProfiel', 'B: de menubalk van de app onderin (18 dec 2026: vijf knoppen, zoals de app)')

    # ── C ── de lijst met demo's
    check(naar_demos(pg), 'C: demo-kaartjes geladen')
    ids = pg.evaluate("() => [...document.querySelectorAll('.l-demo')].map(k => k.dataset.spel)")
    solo = pg.evaluate("async () => Object.entries((await import('./solo.js?v=372')).SOLO_SPELLEN).filter(([, s]) => !s.wachtspel).map(([id]) => id)")   # 30 dec 2026: een wachtspelletje (Hoger of lager) staat er bewust niet bij
    check(sorted(ids) == sorted(solo), 'C: elk spel dat je alleen speelt, behalve de wachtspelletjes (%d van %d)' % (len(ids), len(solo)))
    check(ids[0] == 'koningsjacht', 'C: Koningsjacht vooraan')
    check(pg.evaluate("() => document.querySelector('.l-demoknop').textContent") == '▶ Speel demo · 2:00', 'C: knop "Speel demo · 2:00"')
    pg.click('.l-filter button[data-soort=bord]')
    zicht = pg.evaluate("() => [...document.querySelectorAll('#demoLijst li')].filter(l => !l.hidden).map(l => l.dataset.soort)")
    check(zicht and set(zicht) == {'bord'} and 'schaken' in pg.evaluate("() => [...document.querySelectorAll('#demoLijst li:not([hidden]) .l-demo')].map(k => k.dataset.spel)"), 'C: Bord laat alleen bordspellen zien')
    pg.click('.l-filter button[data-soort=""]')
    check(pg.evaluate("() => [...document.querySelectorAll('#demoLijst li')].every(l => !l.hidden)"), 'C: Alles laat weer alles zien')

    # ── D ── een demo spelen tot de tijd op is
    check(start_demo(pg, 'dammen'), 'D: Dammen opent in een venster')
    check(wacht(pg, "() => /^⏱(2:00|1:59)Demo$/.test(document.querySelector('.sd-klok')?.textContent || '')", 3000), 'D: klokje 2:00 (%s)' % pg.evaluate(KLOK))
    knoppen = in_spel(pg, "d => [...d.querySelectorAll('.niveau-btn')].map(b => b.textContent.trim())")
    check(knoppen == ['Makkelijk', 'Normaal', 'Moeilijk', 'Expert'], 'D: alleen de niveaus, geen vriend/groep/delen/scores (%s)' % knoppen)
    pg.evaluate(TIJD_VOORUIT, 110)
    check(wacht(pg, "() => document.querySelector('.sd-klok')?.classList.contains('bijna')", 2000), 'D: de laatste seconden knippert het klokje')
    pg.evaluate(TIJD_VOORUIT, 15)
    check(wacht(pg, "() => !document.querySelector('iframe.fibro-spelvenster') && !document.querySelector('.sd-klok')", 3000), 'D: na 2 minuten is het venster dicht')
    check(wacht(pg, "() => document.getElementById('demoEinde').open", 2000), 'D: de vraag om een account')
    check('Dammen' in pg.evaluate("() => document.getElementById('demoEindeTekst').textContent") or 'Draughts' in pg.evaluate("() => document.getElementById('demoEindeTekst').textContent"), 'D: met de naam van het spel')
    pg.click('#demoEinde .l-ja')
    check(wacht(pg, "() => document.getElementById('panel-registreren').classList.contains('active') && !document.getElementById('demoEinde').open", 3000), 'D: Account aanmaken opent Registreren')
    check(wacht(pg, "() => document.activeElement?.id === 'reg-eigennaam'", 2000), 'D: de cursor staat in "Je eigen naam"')
    pg.context.close()

    # ── E ── zelf stoppen
    pg = open_start(b)
    naar_demos(pg)
    check(start_demo(pg, 'botkaaseiren'), 'E: Tic-Tac-Toe opent')
    pg.frame_locator('iframe.fibro-spelvenster').locator('.niveau-btn[data-niveau=normaal]').click()
    pg.wait_for_timeout(600)
    pg.evaluate("() => document.querySelector('iframe.fibro-spelvenster').contentWindow.spelTerug()")
    check(wacht(pg, "() => !document.querySelector('iframe.fibro-spelvenster') && !document.querySelector('.sd-klok')", 3000), 'E: venster en klokje weg')
    pg.evaluate(TIJD_VOORUIT, 200); pg.wait_for_timeout(700)
    check(not pg.evaluate("() => document.getElementById('demoEinde').open"), 'E: geen vraag als je zelf stopt')

    # ── F ── Geomon Arena
    check(start_demo(pg, 'geomonarena'), 'F: Geomon Arena opent')
    pg.frame_locator('iframe.fibro-spelvenster').locator('.niveau-btn[data-niveau=normaal]').click()
    check(wacht(pg, "() => /Vechten/.test(document.querySelector('iframe.fibro-spelvenster').contentDocument.body.innerText)", 6000), 'F: je kunt meteen vechten')
    st = pg.evaluate("() => JSON.parse(localStorage.getItem('fibro_geomon_lokaal'))")
    check(st and [g['soort'] for g in st['geomon']] == ['kikker', 'haan', 'beer'], 'F: drie oefen-geomon (alleen zonder account)')
    pg.context.close()

    # ── G ── computer
    pg = open_start(b, 1366, 860)
    vak = pg.evaluate("() => { const t = document.querySelector('#watKop').getBoundingClientRect(), k = document.querySelector('.card').getBoundingClientRect(); return [Math.round(t.left), Math.round(k.left), Math.round(k.top)] }")
    check(vak[0] < 300 and vak[1] > 700 and vak[2] < 200, 'G: links de uitleg, rechts het inlogvak bovenaan (%s)' % vak)
    check(pg.evaluate("() => [...document.querySelectorAll('.l-links a')].map(a => a.offsetParent !== null && a.textContent)") == ['Wat is Stekky?', 'Profiel Showcase', 'Geomon', "Game demo's"], 'G: de links bovenin')
    pg.click('.l-kopknop')
    check(wacht(pg, "() => document.getElementById('panel-registreren').classList.contains('active')", 2000), 'G: Nu registreren opent het tabblad Registreren')
    pg.context.close()

    # ── I ── je eigen achtergrond (van eerder inloggen op dit toestel): een vaste laag ter grootte van het scherm, niet
    #        uitgerekt over de hele lange pagina (dat ging mis op de iPhone, 8 dec 2026)
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, lambda r, u, body: None)
    q = ctx.new_page(); q.goto(BASIS + 'manifest.json')
    q.evaluate("""() => new Promise(k => { const r = indexedDB.open('FibroDB', 2)
      r.onupgradeneeded = e => e.target.result.createObjectStore('fotos', { keyPath: 'id' })
      r.onsuccess = e => { const tx = e.target.result.transaction('fotos', 'readwrite')
        tx.objectStore('fotos').put({ id: 'bg_wallpaper_x', data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==' })
        tx.oncomplete = k } })""")
    q.close()
    pg = nieuwe_pagina(ctx, 'wallpaper'); pg.goto(BASIS + 'login.html')
    check(wacht(pg, "() => !!document.getElementById('login-wallpaper')", 5000), 'I: je eigen achtergrond staat er')
    r = pg.evaluate("() => { const l = document.getElementById('login-wallpaper'), c = getComputedStyle(l), b = l.getBoundingClientRect(); return [c.position, Math.round(b.height), innerHeight, getComputedStyle(document.body).backgroundImage] }")
    check(r[0] == 'fixed' and r[1] == r[2] and r[3] == 'none', 'I: op een vaste laag zo hoog als het scherm, niet op de lange pagina (%s)' % r)
    pg.context.close()

    # ── H ── Engels
    pg = open_start(b, taal='en')
    check(pg.evaluate("() => document.querySelector('#showKop').previousElementSibling.textContent") == 'Profile Showcase', 'H: Profile Showcase')
    pg.evaluate("() => document.getElementById('showcase').scrollIntoView()")   # proef428: pas dan laden de Homes
    check(wacht(pg, "() => { const i = document.querySelector('.l-telefoons .l-scherm img'); return !!i.getAttribute('src') }", 6000)
          and pg.evaluate("() => [...document.querySelectorAll('.l-telefoons .l-scherm img')].filter(i => i.getAttribute('src')).every(i => i.src.includes('-en.webp'))"), 'H: de Engelse plaatjes')
    naar_demos(pg)
    check(pg.evaluate("() => document.querySelector('.l-demoknop').textContent") == '▶ Play demo · 2:00', 'H: Play demo · 2:00')
    pg.context.close()
    b.close()

klaar()
