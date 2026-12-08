# landing_profielen.py (8 dec 2026, Marcel): de plaatjes voor "Profiel Showcase" op de startpagina (login.html).
#
# Opent de echte Home (index.html) van Stekky met drie verzonnen profielen (Sanne, Daan en Noor), elk met eigen kleuren,
# avatar, mood en widgets, en maakt van elk een lange schermafbeelding. De startpagina laat die langzaam scrollen in een
# telefoontje. Zo zie je echte Stekky-widgets, zonder dat er iets van echte mensen in staat.
#
#   python3 tests/gen/landing_profielen.py            (vanuit de hoofdmap van de app)
#
# Uit: assets/landing/profiel-<naam>-<nl|en>.webp (390 px breed op dubbele scherpte = 780 px), in het Nederlands en het
# Engels. De menubalk onderin haalt het script weg: de startpagina tekent die zelf, stil over het scrollende plaatje.
# Alles loopt op dit toestel:
# Supabase wordt nagemaakt, er gaat niets naar buiten. Nieuwe widget of ander uiterlijk? Draai het script opnieuw.
import sys, os, json, io
HIER = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path.insert(0, os.path.join(APP, 'tests', 'tools'))
sys.argv = [sys.argv[0], APP]
from proefhulp import *               # noqa: E402  (webservertje, nep-Supabase, inloggen)
from playwright.sync_api import sync_playwright   # noqa: E402
from PIL import Image                 # noqa: E402

UIT = os.path.join(APP, 'assets', 'landing')
BREED, SCHERPTE = 390, 2
MAX_HOOG = 2400      # zoveel van de Home (in css-pixels) komt in het plaatje: genoeg om een tijdje te scrollen


def data_url(pad):
    """een plaatje uit de app als avatar (data-URL, zoals een echte avatar)"""
    import base64
    soort = 'webp' if pad.endswith('.webp') else 'png'
    with open(os.path.join(APP, pad), 'rb') as f:
        return 'data:image/%s;base64,%s' % (soort, base64.b64encode(f.read()).decode())


def mon(id, soort, level, **meer):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 88, 'blij': 92, 'schoon': 85, **meer}


def blok(id, icon, titel, w, h, **meer):
    return {'id': id, 'icon': icon, 'titel': titel, 'w': w, 'h': h, **meer}


def score(spel, soort, mijn, vriend_id, vriend, waarde, laatst):
    return {'spel': spel, 'soort': soort, 'mijn': mijn, 'laatst': laatst,
            'vriend': {'user_id': vriend_id, 'username': vriend, 'waarde': waarde}}


V1, V2, V3 = ('bbbbbbbb-0000-4000-8000-00000000000%d' % i for i in (1, 2, 3))

# Drie verzonnen profielen. Namen, teksten en scores zijn bedacht; de widgets, skins en plaatjes komen uit de app.
PROFIELEN = [
    {
        'id': 'sanne', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a001',
        'profiel': {'username': 'ZonnigeKikker27', 'display_name': 'Sanne', 'bio': 'Geomon-jager 🐸 en altijd buiten',
                    'avatar_data': data_url('assets/geomon/kikker.webp'), 'offline_emoji': '🌿',
                    'offline_bericht': 'Op geomonjacht in het park',
                    'achtergrond_kleur': '#0f2a1f', 'accent_kleur': '#6ee7b7', 'accent_kleur2': '#a7f3d0', 'lettertype': '', 'animatie': ''},
        'naam': 'Sanne',
        'en': {'bio': 'Geomon hunter 🐸 and always outdoors', 'offline_bericht': 'Hunting geomon in the park'},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('geomon', '🥚', 'Geomon', 4, 4),
                    blok('radio', '📻', 'Radio', 4, 3), blok('spel_koningsjacht', '👑', 'Koningsjacht', 2, 1),
                    blok('spel_vieroprij', '🔴', 'Four in a Row', 2, 1),
                    blok('scorebord', '🏆', 'Scorebord', 4, 3), blok('sticker_f3-01', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('sticker_f6-01', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('spel_dammen', '⚫', 'Draughts', 2, 1)],
        'home': [blok('datum', '📅', 'Datum', 2, 1), blok('batterij', '🔋', 'Batterij', 2, 1), blok('klok', '🌍', 'Wereldklok', 4, 2)],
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
        'id': 'daan', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a002',
        'profiel': {'username': 'NeonDaan404', 'display_name': 'Daan', 'bio': 'Highscore gezocht. Kom maar op 🚀',
                    'avatar_data': data_url('stickers/f1/02.webp'), 'offline_emoji': '🎮',
                    'offline_bericht': 'Level 7 van Neon Raiders',
                    'achtergrond_kleur': '#070b24', 'accent_kleur': '#22d3ee', 'accent_kleur2': '#a78bfa', 'lettertype': '', 'animatie': ''},
        'naam': 'Daan',
        'en': {'bio': 'Looking for a high score. Bring it on 🚀', 'offline_bericht': 'Level 7 of Neon Raiders'},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('spel_shmup', '🚀', 'Neon Raiders', 2, 1),
                    blok('spel_schaken', '♟️', 'Chess', 2, 1), blok('scorebord', '🏆', 'Scorebord', 4, 3),
                    blok('radio', '📻', 'Radio', 4, 3), blok('spel_pacman', '👻', 'Ghost Tag', 2, 1),
                    blok('spel_breakout', '🟪', 'Block It', 2, 1), blok('quote', '✍️', 'Quote', 4, 2),
                    blok('spel_pinball', '🐍', 'Twin Snakes', 2, 1), blok('spel_endlessrunner', '🏃', 'Runner & Gunner', 2, 1)],
        'home': [blok('klok', '🌍', 'Wereldklok', 4, 2)],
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
        'id': 'noor', 'uid': 'aaaaaaaa-0000-4000-8000-00000000a003',
        'profiel': {'username': 'KnusseUil88', 'display_name': 'Noor', 'bio': 'Thee, kaartspellen en stickers ☕',
                    'avatar_data': data_url('stickers/f9/04.webp'), 'offline_emoji': '☕',
                    'offline_bericht': 'Wie doet er mee met Toepen?',
                    'achtergrond_kleur': '#2a0f24', 'accent_kleur': '#f9a8d4', 'accent_kleur2': '#fbcfe8', 'lettertype': '', 'animatie': ''},
        'naam': 'Noor',
        'en': {'bio': 'Tea, card games and stickers ☕', 'offline_bericht': 'Who wants to play Toepen?',
               'quote': {'tekst': 'Little things, big smiles.', 'grootte': 26, 'font': "'Dancing Script',cursive"}},
        'widgets': [blok('mood', '😊', 'Mood', 4, 1), blok('quote', '✍️', 'Quote', 4, 2),
                    blok('sticker_f6-11', '🎨', 'Sticker', 1, 1, geenHeader=True), blok('sticker_f4-01', '🎨', 'Sticker', 1, 1, geenHeader=True),
                    blok('spel_toepen', '✊', 'Toepen', 2, 1), blok('radio', '📻', 'Radio', 4, 3),
                    blok('geomon', '🥚', 'Geomon', 4, 4), blok('spel_pesten', '🃏', 'Pesten', 2, 1),
                    blok('spel_eenendertigen', '🃏', 'Eenendertigen', 2, 1), blok('scorebord', '🏆', 'Scorebord', 4, 3)],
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
]

# Alles wat niet bij een "gewone dag" op Home hoort (tips voor een nieuw account, meldingen, de opslagbalk) gaat weg,
# en de menubalk onderin komt los (die staat op de startpagina stil over het scrollende plaatje).
OPRUIMEN = """() => {
  for (const sel of ['#meldkaart', '#start-kaart-slot', '#herstelKaart', '.herstel-kaart', '#nieuwBij', '#opslagBalk',
      '.bottom-nav', '.fibro-toast', '.tip-beginscherm']) document.querySelectorAll(sel).forEach(e => e.remove())
  // de uitleg onder de radio noemt het (verzonnen) adres van de zender: niet nodig op een plaatje
  document.querySelectorAll('.rd-radio').forEach(r => { for (const e of r.querySelectorAll('div, p, span'))
    if (!e.children.length && /verbinding met|luistert via|connect to|listening via/.test(e.textContent)) e.remove() })
  document.documentElement.style.scrollBehavior = 'auto'
}"""


def maak(b, p, taal):
    uid = p['uid']
    en = p.get('en', {}) if taal == 'en' else {}
    profiel = {**p['profiel'], **{k: v for k, v in en.items() if k in ('bio', 'offline_bericht')}}
    s = sessie(uid, p['profiel']['username'])
    s['user']['created_at'] = '2026-06-01T00:00:00Z'     # geen "nieuw account"-kaartjes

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
    extra = {'fibro_widgets_profiel_' + uid: [{**w, 'volgorde': i, 'aan': True} for i, w in enumerate(p['widgets'])],
             'fibro_widgets_home_' + uid: [{**w, 'volgorde': i, 'aan': True} for i, w in enumerate(p.get('home', []))],
             'fibro_profiel_' + uid: {'naam': p['naam'], 'bio': profiel['bio']},
             'fibro_startkaart_klaar_' + uid: '1', 'fibro_tip_beginscherm': str(int(time.time() * 1000)),
             'fibro_muziek_auto': '0'}
    for k, v in p['opslag'].items(): extra[k.replace('{uid}', uid)] = v
    if 'quote' in en: extra['quote_' + uid] = en['quote']
    for vid, naam in ((V1, 'Daan'), (V2, 'Noor'), (V3, 'Sanne')): extra['vriend_naam_%s_%s' % (uid, vid)] = naam
    inloggen(ctx, s, taal=taal, extra=extra)
    pg = nieuwe_pagina(ctx, p['id'] + '-' + taal)
    pg.goto(BASIS + 'index.html')
    wacht(pg, "() => document.querySelectorAll('.widget-blok').length >= %d" % (len(p['widgets']) + len(p.get('home', []))), 20000)
    # de lettertypes van de quote (staan in lettertypen/, maar Home laadt ze niet vanzelf)
    pg.evaluate("""() => { for (const f of ['bebas-neue', 'dancing-script']) { const l = document.createElement('link')
        l.rel = 'stylesheet'; l.href = 'lettertypen/' + f + '.css?v=1'; document.head.append(l) } }""")
    # rustig naar beneden en weer terug, zodat alles wat pas tekent als je het ziet er ook staat
    hoog = pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0, hoog, 400): pg.evaluate('y => scrollTo(0, y)', y); pg.wait_for_timeout(150)
    pg.evaluate('scrollTo(0, 0)')
    pg.wait_for_timeout(3500)          # plaatjes, skins, scorebord en geomon laten verschijnen
    pg.evaluate('document.fonts.ready')
    return pg


def bewaar(png, naam, hoog=None):
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if hoog: im = im.crop((0, 0, im.width, min(im.height, hoog * SCHERPTE)))
    pad = os.path.join(UIT, naam)
    im.save(pad, 'WEBP', quality=78, method=6)
    print('%-28s %4d × %4d  %3d kB' % (naam, im.width, im.height, os.path.getsize(pad) // 1024))


os.makedirs(UIT, exist_ok=True)
with sync_playwright() as pw:
    b = browser(pw)
    for taal in ('nl', 'en'):
        for p in PROFIELEN:
            pg = maak(b, p, taal)
            pg.evaluate(OPRUIMEN)
            pg.wait_for_timeout(400)
            bewaar(pg.screenshot(full_page=True), 'profiel-%s-%s.webp' % (p['id'], taal), MAX_HOOG)
            pg.context.close()
    b.close()
if fouten: print('paginafouten:', fouten[:5])
