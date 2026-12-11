# landing_profielen.py (8 dec 2026, Marcel): de plaatjes voor "Profiel Showcase" op de startpagina (login.html).
#
# Opent de echte Home (index.html) van Stekky met vijf verzonnen profielen (Sanne, Daan, Noor, Mila en Sem), elk met eigen
# kleuren, avatar, mood en widgets, en maakt van elk een lange schermafbeelding. De startpagina laat die langzaam scrollen
# in een telefoontje. Zo zie je echte Stekky-widgets.
#
#   python3 tests/gen/landing_profielen.py            (vanuit de hoofdmap van de app)
#
# Foto's en achtergronden (v2, 8 dec 2026) staan in tests/gen/landing-bronnen/ (zie LEESMIJ.md daar):
#   <naam>-fotos.<jpg|png|webp>        een plaatje met 2 × 2 foto's (gemaakt met Gemini: verzonnen mensen). Linksboven =
#                                      de profielfoto; de foto's gaan in de foto-widget van dat profiel.
#   <naam>-achtergrond.<jpg|png|webp>  een achtergrond (bv. Unsplash of Pexels, vrij te gebruiken; bron in BRONNEN.md).
# Ontbreekt iets, dan krijgt dat profiel geen foto-widget of geen achtergrond (dan de kleur van het thema).
#
# Uit (assets/landing/):
#   profiel-<naam>-<nl|en>.webp   de Home, 390 px breed op dubbele scherpte (780 px), in het Nederlands en het Engels.
#                                 Met een achtergrond is het plaatje doorzichtig waar de achtergrond hoort: de startpagina
#                                 legt de achtergrond eronder, stil, net als in de app (de widgets schuiven eroverheen).
#   achtergrond-<naam>.webp       de achtergrond voor de startpagina (432 px breed: hij staat stil achter de Home).
# De menubalk onderin haalt het script weg: de startpagina tekent die zelf. Alles loopt op dit toestel: Supabase wordt
# nagemaakt, er gaat niets naar buiten. Nieuwe widget, foto of ander uiterlijk? Draai het script opnieuw.
import sys, os, io, base64
HIER = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path.insert(0, os.path.join(APP, 'tests', 'tools'))
sys.argv = [sys.argv[0], APP]
from proefhulp import *               # noqa: E402  (webservertje, nep-Supabase, inloggen)
from playwright.sync_api import sync_playwright   # noqa: E402
from PIL import Image, ImageOps       # noqa: E402

UIT = os.path.join(APP, 'assets', 'landing')
BRON = os.environ.get('LANDING_BRONNEN') or os.path.join(HIER, 'landing-bronnen')   # anders: om te proberen
BREED, SCHERPTE = 390, 2
MAX_HOOG = 2400      # zoveel van de Home (in css-pixels) komt in het plaatje: genoeg om een tijdje te scrollen


def data_url(pad):
    """een plaatje uit de app als avatar (data-URL, zoals een echte avatar)"""
    soort = 'webp' if pad.endswith('.webp') else 'png'
    with open(os.path.join(APP, pad), 'rb') as f:
        return 'data:image/%s;base64,%s' % (soort, base64.b64encode(f.read()).decode())


def als_data(im, max_zijde, kwaliteit=85):
    """een PIL-plaatje als JPEG-data-URL, zoals de app foto's bewaart (fotoData: hoogstens 600 px, of 900 bij groot)"""
    im = im.convert('RGB')
    im.thumbnail((max_zijde, max_zijde), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=kwaliteit, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


def bron(naam):
    for ext in ('jpg', 'jpeg', 'png', 'webp'):
        p = os.path.join(BRON, naam + '.' + ext)
        if os.path.exists(p): return p
    return None


def knip_fotos(pad):
    """2 × 2 foto's uit één plaatje (Gemini): vier vierkante stukken, zonder de witte lijnen ertussen"""
    im = ImageOps.exif_transpose(Image.open(pad)).convert('RGB')
    w, h = im.size
    rand = round(min(w, h) * 0.02)          # de witte lijnen en een randje eromheen
    uit = []
    for rij in range(2):
        for kol in range(2):
            x0, y0 = kol * w // 2, rij * h // 2
            vak = im.crop((x0 + rand, y0 + rand, x0 + w // 2 - rand, y0 + h // 2 - rand))
            z = min(vak.size)                  # vierkant uit het midden
            vx, vy = (vak.width - z) // 2, (vak.height - z) // 2
            uit.append(vak.crop((vx, vy, vx + z, vy + z)))
    return uit


def mon(id, soort, level, **meer):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 88, 'blij': 92, 'schoon': 85, **meer}


def blok(id, icon, titel, w, h, **meer):
    return {'id': id, 'icon': icon, 'titel': titel, 'w': w, 'h': h, **meer}


def score(spel, soort, mijn, vriend_id, vriend, waarde, laatst):
    return {'spel': spel, 'soort': soort, 'mijn': mijn, 'laatst': laatst,
            'vriend': {'user_id': vriend_id, 'username': vriend, 'waarde': waarde}}


V1, V2, V3, V4, V5 = ('bbbbbbbb-0000-4000-8000-00000000000%d' % i for i in range(1, 6))
VRIENDEN = ((V1, 'Daan'), (V2, 'Noor'), (V3, 'Sanne'), (V4, 'Mila'), (V5, 'Sem'))
FOTO = {   # foto-widgets: de widget, de sleutel in FibroDB en welke van de vier foto's erin komen (0 = linksboven = profielfoto)
    '2x2': (blok('fotos_2x2', '🖼️', 'Foto grid 2×2', 2, 2), 'pfoto_2x2_', [1, 2, 3, 0]),
    'banner': (blok('fotos_banner', '🎞️', 'Foto strip', 4, 1), 'pfoto_banner_', [1, 2, 3, 0]),
    'zwevend': (blok('fotos_zwevend', '📌', 'Zwevende Polaroids', 4, 3, geenHeader=True), 'pfoto_zwevend_', [1, 2, 3]),
    '1x3': (blok('fotos_1x3', '📸', 'Portret strip', 2, 3), 'pfoto_1x3_', [1, 2, 3]),
    'groot': (blok('fotos_groot', '🌅', 'Grote foto', 4, 2), 'pfoto_groot_', [1]),
}

# Vijf verzonnen profielen. Namen, teksten en scores zijn bedacht; de widgets, skins en plaatjes komen uit de app.
# 'foto': welke foto-widget het profiel krijgt als er foto's zijn, en na welke widget hij komt. Zet een smalle widget (2 breed)
# naast smalle widgets, anders blijft er een gat naast staan.
PROFIELEN = [
    {
        'id': 'sanne', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a001', 'naam': 'Sanne',
        'profiel': {'username': 'ZonnigeKikker27', 'display_name': 'Sanne', 'bio': 'Geomon-jager 🐸 en altijd buiten',
                    'avatar_data': data_url('assets/geomon/kikker.webp'), 'offline_emoji': '🌿',
                    'offline_bericht': 'Op geomonjacht in het park',
                    'achtergrond_kleur': '#0f2a1f', 'accent_kleur': '#6ee7b7', 'accent_kleur2': '#a7f3d0', 'lettertype': '', 'animatie': ''},
        'en': {'bio': 'Geomon hunter 🐸 and always outdoors', 'offline_bericht': 'Hunting geomon in the park'},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('datum', '📅', 'Datum', 2, 1), blok('batterij', '🔋', 'Batterij', 2, 1),
                    blok('klok', '🌍', 'Wereldklok', 4, 2), blok('geomon', '🥚', 'Geomon', 4, 4),
                    blok('radio', '📻', 'Radio', 4, 3), blok('spel_koningsjacht', '👑', 'Koningsjacht', 2, 1),
                    blok('spel_vieroprij', '🔴', 'Four in a Row', 2, 1),
                    blok('scorebord', '🏆', 'Scorebord', 4, 3), blok('sticker_f3-01', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('sticker_f6-01', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('spel_dammen', '⚫', 'Draughts', 2, 1)],
        'foto': ('2x2', 'radio'), 'fototitel': ('Buiten 🌲', 'Outdoors 🌲'),
        'opslag': {
            'fibro_geomon_{uid}': {'versie': 1, 'geomon': [mon('g1', 'kikker', 12, naam='Kwak'), mon('g2', 'haan', 7)],
                                   'actief': 'g1', 'vrij': True, 'radar': False, 'munten': 140, 'tas': {}},
            'radio_{uid}': {'zenders': [{'naam': 'Bosgeluiden FM', 'url': 'https://radio.invalid/bos.mp3', 'land': 'NL'},
                                        {'naam': 'Lofi Café', 'url': 'https://radio.invalid/lofi.mp3', 'land': 'NL'}],
                            'skin': 'natuur'},
            'wereldklok_steden': ['Amsterdam', 'Tokio', 'New York'],
        },
        'scores': [score('dammen', 'winst', 9, V1, 'Daan', 6, '2026-12-07T19:00:00Z'),
                   score('vieroprij', 'winst', 14, V2, 'Noor', 15, '2026-12-06T19:00:00Z'),
                   score('flappybird', 'punten', 48, V1, 'Daan', 31, '2026-12-05T19:00:00Z')],
    },
    {
        'id': 'daan', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a002', 'naam': 'Daan',
        'profiel': {'username': 'NeonDaan404', 'display_name': 'Daan', 'bio': 'Highscore gezocht. Kom maar op 🚀',
                    'avatar_data': data_url('stickers/f1/02.webp'), 'offline_emoji': '🎮',
                    'offline_bericht': 'Level 7 van Neon Raiders',
                    'achtergrond_kleur': '#070b24', 'accent_kleur': '#22d3ee', 'accent_kleur2': '#a78bfa', 'lettertype': '', 'animatie': ''},
        'en': {'bio': 'Looking for a high score. Bring it on 🚀', 'offline_bericht': 'Level 7 of Neon Raiders'},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('spel_shmup', '🚀', 'Neon Raiders', 2, 1),
                    blok('spel_schaken', '♟️', 'Chess', 2, 1), blok('scorebord', '🏆', 'Scorebord', 4, 3),
                    blok('radio', '📻', 'Radio', 4, 3), blok('spel_pacman', '👻', 'Ghost Tag', 2, 1),
                    blok('spel_breakout', '🟪', 'Block It', 2, 1), blok('quote', '✍️', 'Quote', 4, 2),
                    blok('spel_pinball', '🐍', 'Twin Snakes', 2, 1), blok('spel_endlessrunner', '🏃', 'Runner & Gunner', 2, 1),
                    blok('klok', '🌍', 'Wereldklok', 4, 2)],
        'foto': ('banner', 'mood'), 'fototitel': ('Game night 🍕', 'Game night 🍕'),
        'opslag': {
            'radio_{uid}': {'zenders': [{'naam': 'Synthwave 24/7', 'url': 'https://radio.invalid/synth.mp3', 'land': 'NL'},
                                        {'naam': 'Arcade Beats', 'url': 'https://radio.invalid/arcade.mp3', 'land': 'NL'}],
                            'skin': 'neon'},
            'quote_{uid}': {'tekst': 'GAME ON. ALTIJD.', 'grootte': 34, 'font': "'Bebas Neue',cursive"},
            'wereldklok_steden': ['Amsterdam', 'Tokio', 'Los Angeles'],
        },
        'scores': [score('shmup', 'punten', 48200, V2, 'Noor', 31950, '2026-12-08T07:00:00Z'),
                   score('pacman', 'punten', 3120, V3, 'Sanne', 3480, '2026-12-07T21:00:00Z'),
                   score('schaken', 'winst', 22, V3, 'Sanne', 9, '2026-12-07T18:00:00Z'),
                   score('breakout', 'punten', 9870, V2, 'Noor', 4410, '2026-12-06T18:00:00Z'),
                   score('endlessrunner', 'punten', 1532, V3, 'Sanne', 1532, '2026-12-05T18:00:00Z')],
    },
    {
        'id': 'noor', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a003', 'naam': 'Noor',
        'profiel': {'username': 'KnusseUil88', 'display_name': 'Noor', 'bio': 'Thee, kaartspellen en stickers ☕',
                    'avatar_data': data_url('stickers/f9/04.webp'), 'offline_emoji': '☕',
                    'offline_bericht': 'Wie doet er mee met Toepen?',
                    'achtergrond_kleur': '#2a0f24', 'accent_kleur': '#f9a8d4', 'accent_kleur2': '#fbcfe8', 'lettertype': '', 'animatie': ''},
        'en': {'bio': 'Tea, card games and stickers ☕', 'offline_bericht': 'Who wants to play Toepen?',
               'quote': {'tekst': 'Little things, big smiles.', 'grootte': 26, 'font': "'Dancing Script',cursive"}},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('quote', '✍️', 'Quote', 4, 2),
                    blok('sticker_f6-11', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('sticker_f4-01', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('spel_toepen', '✊', 'Toepen', 2, 1), blok('radio', '📻', 'Radio', 4, 3),
                    blok('geomon', '🥚', 'Geomon', 4, 4), blok('spel_pesten', '🃏', 'Pesten', 2, 1),
                    blok('spel_eenendertigen', '🃏', 'Eenendertigen', 2, 1), blok('scorebord', '🏆', 'Scorebord', 4, 3)],
        'foto': ('zwevend', 'quote'), 'fototitel': ('Thuis ☕', 'Home ☕'),
        'opslag': {
            'quote_{uid}': {'tekst': 'Kleine dingen, grote glimlach.', 'grootte': 26, 'font': "'Dancing Script',cursive"},
            'radio_{uid}': {'zenders': [{'naam': 'Zondagochtend', 'url': 'https://radio.invalid/zondag.mp3', 'land': 'NL'}],
                            'skin': 'candy'},
            'fibro_geomon_{uid}': {'versie': 1, 'geomon': [mon('g1', 'beer', 9, naam='Bruno')], 'actief': 'g1', 'vrij': False,
                                   'radar': False, 'munten': 60, 'tas': {}},
        },
        'scores': [score('toepen', 'winst', 17, V1, 'Daan', 11, '2026-12-08T08:00:00Z'),
                   score('pesten', 'winst', 12, V3, 'Sanne', 12, '2026-12-07T20:00:00Z'),
                   score('botkaaseiren', 'winst', 30, V1, 'Daan', 28, '2026-12-04T20:00:00Z')],
    },
    {
        'id': 'mila', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a004', 'naam': 'Mila',
        'profiel': {'username': 'VinylVos21', 'display_name': 'Mila', 'bio': 'Muziek aan, wereld uit 🎧',
                    'avatar_data': data_url('stickers/f5/08.webp'), 'offline_emoji': '🎧',
                    'offline_bericht': 'Nieuwe plaat ontdekt!',
                    'achtergrond_kleur': '#2a1405', 'accent_kleur': '#fdba74', 'accent_kleur2': '#fcd34d', 'lettertype': '', 'animatie': ''},
        'en': {'bio': 'Music on, world off 🎧', 'offline_bericht': 'Found a new record!',
               'quote': {'tekst': 'Turn it up!', 'grootte': 30, 'font': "'Pacifico',cursive"},
               'aftel': {'bericht': 'Festival 🎪', 'datum': '2027-07-03', 'tijd': '12:00'}},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('radio', '📻', 'Radio', 4, 3),
                    blok('sticker_f5-08', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('sticker_f3-07', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('spel_flappybird', '🦇', 'Flapper', 2, 1), blok('spel_swarm', '🪲', 'The Swarm', 2, 1),
                    blok('afteltimer', '⏳', 'Afteltimer', 4, 2),
                    blok('quote', '✍️', 'Quote', 4, 2), blok('scorebord', '🏆', 'Scorebord', 4, 3)],
        'foto': ('1x3', 'radio'), 'fototitel': ('Festivalzomer 🎶', 'Festival summer 🎶'),
        'opslag': {
            'radio_{uid}': {'zenders': [{'naam': 'Indie Mix', 'url': 'https://radio.invalid/indie.mp3', 'land': 'NL'},
                                        {'naam': 'Vinyl Classics', 'url': 'https://radio.invalid/vinyl.mp3', 'land': 'NL'},
                                        {'naam': 'Festival Live', 'url': 'https://radio.invalid/festival.mp3', 'land': 'NL'}],
                            'skin': 'graffiti'},
            'quote_{uid}': {'tekst': 'Zet hem harder!', 'grootte': 30, 'font': "'Pacifico',cursive"},
            'aftel_{uid}': {'bericht': 'Festival 🎪', 'datum': '2027-07-03', 'tijd': '12:00'},
        },
        'scores': [score('flappybird', 'punten', 77, V5, 'Sem', 64, '2026-12-08T09:00:00Z'),
                   score('swarm', 'punten', 12400, V1, 'Daan', 15800, '2026-12-07T19:30:00Z'),
                   score('pong', 'winst', 8, V5, 'Sem', 5, '2026-12-06T16:00:00Z')],
    },
    {
        'id': 'sem', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a005', 'naam': 'Sem',
        'profiel': {'username': 'SurfendeHaan30', 'display_name': 'Sem', 'bio': 'Strand, fiets en een potje Koningsjacht 🌊',
                    'avatar_data': data_url('stickers/f3/11.webp'), 'offline_emoji': '🏄',
                    'offline_bericht': 'Klaar voor het weekend',
                    'achtergrond_kleur': '#082f49', 'accent_kleur': '#7dd3fc', 'accent_kleur2': '#bae6fd', 'lettertype': '', 'animatie': ''},
        'en': {'bio': 'Beach, bike and a game of Koningsjacht 🌊', 'offline_bericht': 'Ready for the weekend',
               'aftel': {'bericht': 'Surf trip 🏄', 'datum': '2027-05-14', 'tijd': '08:00'}},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('afteltimer', '⏳', 'Afteltimer', 4, 2), blok('klok', '🌍', 'Wereldklok', 4, 2),
                    blok('geomon', '🥚', 'Geomon', 4, 4), blok('spel_koningsjacht', '👑', 'Koningsjacht', 2, 1),
                    blok('spel_endlessrunner', '🏃', 'Runner & Gunner', 2, 1), blok('radio', '📻', 'Radio', 4, 3),
                    blok('sticker_f3-11', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('sticker_f11-05', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('spel_vieroprij', '🔴', 'Four in a Row', 2, 1), blok('scorebord', '🏆', 'Scorebord', 4, 3)],
        'foto': ('groot', 'mood'), 'fototitel': ('Zondag aan zee 🌊', 'Sunday by the sea 🌊'),
        'opslag': {
            'aftel_{uid}': {'bericht': 'Surftrip 🏄', 'datum': '2027-05-14', 'tijd': '08:00'},
            'fibro_geomon_{uid}': {'versie': 1, 'geomon': [mon('g1', 'haan', 15, naam='Kuifje'), mon('g2', 'kikker', 6)],
                                   'actief': 'g1', 'vrij': True, 'radar': False, 'munten': 210, 'tas': {}},
            'radio_{uid}': {'zenders': [{'naam': 'Beach Radio', 'url': 'https://radio.invalid/beach.mp3', 'land': 'NL'},
                                        {'naam': 'Surf Rock', 'url': 'https://radio.invalid/surf.mp3', 'land': 'NL'}],
                            'skin': 'onderwater'},
            'wereldklok_steden': ['Amsterdam', 'Sydney', 'Kaapstad'],
        },
        'scores': [score('koningsjacht', 'winst', 6, V3, 'Sanne', 4, '2026-12-08T06:30:00Z'),
                   score('endlessrunner', 'punten', 2210, V1, 'Daan', 1532, '2026-12-07T17:00:00Z'),
                   score('vieroprij', 'winst', 11, V4, 'Mila', 11, '2026-12-05T20:00:00Z')],
    },
]

# Alles wat niet bij een "gewone dag" op Home hoort (tips voor een nieuw account, meldingen, de opslagbalk) gaat weg,
# en de menubalk onderin komt los (die staat op de startpagina stil over het scrollende plaatje).
OPRUIMEN = """() => {
  for (const sel of ['#meldkaart', '#start-kaart-slot', '#herstelKaart', '.herstel-kaart', '#nieuwBij', '#opslagBalk',
      '.bottom-nav', '.fibro-toast', '.tip-beginscherm']) document.querySelectorAll(sel).forEach(e => e.remove())
  // de uitleg onder de radio noemt het (verzonnen) adres van de zender: niet nodig op een plaatje
  document.querySelectorAll('.rd-radio').forEach(r => { for (const e of r.querySelectorAll('div, p, span'))
    if (!e.children.length && /verbinding met|luistert via|connect to|listening via/.test(e.textContent)) e.remove() })
  // de knopjes om een foto te wissen of anders te passen horen bij bewerken, niet bij laten zien
  document.querySelectorAll('.foto-widget button').forEach(b => { if (/^[×⊞⊡]$/.test(b.textContent.trim())) b.remove() })
  document.documentElement.style.scrollBehavior = 'auto'
}"""
# Met een achtergrond: de laag met de foto weg en alles erachter doorzichtig. De startpagina legt de achtergrond er zelf
# onder, stil (zoals in de app), en de widgets (half doorzichtig, zie thema.js) schuiven eroverheen.
DOORZICHTIG = """() => {
  for (const id of ['fibro-wallpaper', 'wallpaper-bg']) document.getElementById(id)?.remove()
  const s = document.createElement('style'); s.textContent = 'html,body{background:transparent!important}'; document.head.append(s)
}"""
# Foto's in de opslag van de app zetten (FibroDB, zoals index.html: { id, data })
IN_DB = """recs => new Promise((klaar, fout) => { const r = indexedDB.open('FibroDB', 2)
  r.onupgradeneeded = e => { const db = e.target.result; if (!db.objectStoreNames.contains('fotos')) db.createObjectStore('fotos', { keyPath: 'id' }) }
  r.onerror = () => fout('FibroDB'); r.onsuccess = e => { const db = e.target.result, tx = db.transaction('fotos', 'readwrite')
    for (const [id, data] of recs) tx.objectStore('fotos').put({ id, data })
    tx.oncomplete = () => klaar(recs.length); tx.onerror = () => fout('opslaan') } })"""
LETTERS = ['bebas-neue', 'dancing-script', 'pacifico', 'great-vibes', 'lora', 'playfair-display', 'courier-prime']


def maak(b, p, taal):
    uid = p['uid']
    en = p.get('en', {}) if taal == 'en' else {}
    profiel = {**p['profiel'], **{k: v for k, v in en.items() if k in ('bio', 'offline_bericht')}}
    s = sessie(uid, profiel['username'])
    s['user']['created_at'] = '2026-06-01T00:00:00Z'     # geen "nieuw account"-kaartjes

    # foto's en achtergrond (als ze er zijn)
    db, extra_titel = [], {}
    widgets = list(p['widgets'])
    fotos = p.get('_fotos')
    if fotos and p.get('foto'):
        soort, na = p['foto']
        w, sleutel, welke = FOTO[soort]
        plek = next((i + 1 for i, x in enumerate(widgets) if x['id'] == na), 1)
        widgets.insert(plek, w)
        groot = 900 if soort == 'groot' else 600
        for i, nr in enumerate(welke): db.append((sleutel + str(i) + '_' + uid, als_data(fotos[nr], groot)))
        titel = p.get('fototitel')
        if titel: extra_titel = {sleutel + 'titel_' + uid: titel[1] if taal == 'en' else titel[0]}
        profiel['avatar_data'] = als_data(fotos[0], 320, 88)
    if p.get('_achtergrond'):
        db.append(('bg_wallpaper_' + uid, als_data(p['_achtergrond'], 1080)))
        # met een foto erachter: de blokken in de kleur van het thema, voor 75% dicht (Stijl > Blokken in de app,
        # blokstijl.js), anders zijn de widgets op een drukke foto slecht te lezen
        extra_titel['fibro_blokstijl'] = {'kleur': p['profiel']['achtergrond_kleur'], 'doorzicht': 75, 'hoek': 14, 'kantel': False}

    def supabase(route, u, body):
        if '/auth/v1/user' in u: return route.fulfill(status=200, json=s['user'])
        if '/rest/v1/profiles' in u and ('id=eq.' + uid) in u:
            return route.fulfill(status=200, json={'id': uid, **profiel, 'toon_online': True, 'taal': taal})
        if '/rpc/spel_scores_overzicht' in u: return route.fulfill(status=200, json=p['scores'])
        return None

    ctx = context(b, breed=BREED, hoog=844, has_touch=True, device_scale_factor=SCHERPTE)
    ctx.grant_permissions(['notifications'])
    nep_supabase(ctx, supabase)
    ctx.add_init_script("Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })")
    extra = {'fibro_widgets_profiel_' + uid: [{**w, 'volgorde': i, 'aan': True} for i, w in enumerate(widgets)],
             'fibro_widgets_home_' + uid: [{**w, 'volgorde': i, 'aan': True} for i, w in enumerate(p.get('home', []))],
             'fibro_profiel_' + uid: {'naam': p['naam'], 'bio': profiel['bio']},
             'fibro_startkaart_klaar_' + uid: '1', 'fibro_tip_beginscherm': str(int(time.time() * 1000)),
             'fibro_muziek_auto': '0'}
    for k, v in p['opslag'].items(): extra[k.replace('{uid}', uid)] = v
    extra.update(extra_titel)
    if 'quote' in en: extra['quote_' + uid] = en['quote']
    if 'aftel' in en: extra['aftel_' + uid] = en['aftel']
    for vid, naam in VRIENDEN: extra['vriend_naam_%s_%s' % (uid, vid)] = naam
    inloggen(ctx, s, taal=taal, extra=extra)
    if db:
        q = ctx.new_page(); q.goto(BASIS + 'manifest.json'); q.evaluate(IN_DB, db); q.close()
    pg = nieuwe_pagina(ctx, p['id'] + '-' + taal)
    pg.goto(BASIS + 'index.html')
    wacht(pg, "() => document.querySelectorAll('.widget-blok').length >= %d" % (len(widgets) + len(p.get('home', []))), 20000)
    # de lettertypes van de quote (staan in lettertypen/, maar Home laadt ze niet vanzelf)
    pg.evaluate("""fs => { for (const f of fs) { const l = document.createElement('link')
        l.rel = 'stylesheet'; l.href = 'lettertypen/' + f + '.css?v=1'; document.head.append(l) } }""", LETTERS)
    # rustig naar beneden en weer terug, zodat alles wat pas tekent als je het ziet er ook staat
    hoog = pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0, hoog, 400): pg.evaluate('y => scrollTo(0, y)', y); pg.wait_for_timeout(150)
    pg.evaluate('scrollTo(0, 0)')
    pg.wait_for_timeout(3500)          # plaatjes, skins, scorebord, foto's en geomon laten verschijnen
    pg.evaluate('document.fonts.ready')
    return pg


def bewaar(png, naam, hoog=None, doorzichtig=False):
    im = Image.open(io.BytesIO(png)).convert('RGBA' if doorzichtig else 'RGB')
    if hoog: im = im.crop((0, 0, im.width, min(im.height, hoog * SCHERPTE)))
    pad = os.path.join(UIT, naam)
    im.save(pad, 'WEBP', quality=78, method=6)
    print('%-28s %4d × %4d  %3d kB  %s' % (naam, im.width, im.height, os.path.getsize(pad) // 1024, im.mode))
    return im.size


if __name__ == '__main__':
    os.makedirs(UIT, exist_ok=True)
    for p in PROFIELEN:
        f, a = bron(p['id'] + '-fotos'), bron(p['id'] + '-achtergrond')
        p['_fotos'] = knip_fotos(f) if f else None
        p['_achtergrond'] = ImageOps.exif_transpose(Image.open(a)).convert('RGB') if a else None
        doel = os.path.join(UIT, 'achtergrond-%s.webp' % p['id'])
        if p['_achtergrond']:
            ag = p['_achtergrond'].copy(); ag.thumbnail((432, 936), Image.LANCZOS); ag.save(doel, 'WEBP', quality=74, method=6)  # 11 dec 2026: kleiner, het is maar een achtergrond
        elif os.path.exists(doel): os.remove(doel)
        print('%-6s foto\'s: %-3s achtergrond: %s' % (p['id'], 'ja' if f else 'nee', 'ja' if a else 'nee'))

    maten = {}
    with sync_playwright() as pw:
        b = browser(pw)
        alleen = os.environ.get('LANDING_ALLEEN', '').split(',')   # om te proberen: LANDING_ALLEEN=sanne,sem
        for taal in ('nl', 'en'):
            for p in PROFIELEN:
                if alleen != [''] and p['id'] not in alleen: continue
                pg = maak(b, p, taal)
                pg.evaluate(OPRUIMEN)
                if p['_achtergrond']: pg.evaluate(DOORZICHTIG)
                pg.wait_for_timeout(400)
                maten[(p['id'], taal)] = bewaar(pg.screenshot(full_page=True, omit_background=bool(p['_achtergrond'])),
                                                'profiel-%s-%s.webp' % (p['id'], taal), MAX_HOOG, bool(p['_achtergrond']))
                pg.context.close()
        b.close()
    print('maten (nl):', {k[0]: v for k, v in maten.items() if k[1] == 'nl'})
    if fouten: print('paginafouten:', fouten[:5])
