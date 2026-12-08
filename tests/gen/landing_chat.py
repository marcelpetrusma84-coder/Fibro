# landing_chat.py (8 dec 2026, Marcel): het plaatje van de chat voor de startpagina (login.html, het blok "Samen").
#
# Opent de echte chat (chat.html) met een verzonnen gesprek tussen Sanne en Noor (de profielen van de Profiel Showcase,
# met hun Gemini-foto als avatar) en maakt er een lang plaatje van. De berichten zijn echt versleuteld, net als in de app:
# het script maakt voor allebei een sleutelpaar (crypto.js) en versleutelt elk bericht, dus de chat laat geen
# "niet versleuteld" zien. Supabase wordt nagemaakt; er gaat niets naar buiten.
#
#   python3 tests/gen/landing_chat.py            (vanuit de hoofdmap van de app)
#
# Uit (assets/landing/, 390 px breed op dubbele scherpte), elk in het Nederlands en het Engels:
#   chat-kop-<taal>.webp        de kop met Noor (staat op de startpagina stil bovenin het telefoontje)
#   chat-berichten-<taal>.webp  het hele gesprek (schuift langzaam voorbij)
#   chat-balk-<taal>.webp       de balk om te typen en het menu (stil onderin)
import sys, os, io, json, base64, time
HIER = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path.insert(0, os.path.join(APP, 'tests', 'tools'))
sys.argv = [sys.argv[0], APP]
from proefhulp import *               # noqa: E402
from playwright.sync_api import sync_playwright   # noqa: E402
from PIL import Image, ImageOps       # noqa: E402

UIT = os.path.join(APP, 'assets', 'landing')
BRON = os.path.join(HIER, 'landing-bronnen')
SANNE, NOOR = 'aaaaaaaa-0000-4000-8000-00000000a001', 'aaaaaaaa-0000-4000-8000-00000000a003'
BREED, HOOG, SCHERPTE = 390, 2600, 2

# (wie, minuten geleden, tekst NL, tekst EN). 'ik' = Sanne (die de chat bekijkt), 'zij' = Noor.
GESPREK = [
    ('zij', 190, 'Goeiemorgen! ☀️ Ben je vanavond ook online?', 'Good morning! ☀️ Are you online tonight too?'),
    ('ik', 188, 'Ja! Eerst nog even naar buiten, mijn radar staat vol signalen 🐸', 'Yes! Going outside first, my radar is full of signals 🐸'),
    ('zij', 187, 'Haha jij en je geomon. Vang je er een voor mij?', 'Haha you and your geomon. Catch one for me?'),
    ('ik', 186, 'Als het een beer is, is hij voor jou 🐻', 'If it is a bear, it is yours 🐻'),
    ('ik', 120, 'Net een kist opengebroken in het park: 18 munten en een donut 🍩', 'Just broke open a chest in the park: 18 coins and a donut 🍩'),
    ('zij', 118, 'Wauw! Hoe dan?', 'Wow! How?'),
    ('ik', 117, 'Twee keer gooien en dan trekken. Net niet kapot 😅', 'Threw it twice and then pulled. Almost broke it 😅'),
    ('zij', 116, 'fxsticker:f6-01', 'fxsticker:f6-01'),
    ('zij', 90, 'Ik heb Bruno net gevoerd en geborsteld, hij is weer helemaal blij', 'I just fed and brushed Bruno, he is totally happy again'),
    ('ik', 88, 'Lief! Kwak heeft vandaag al drie keer gevochten 💪', 'Cute! Kwak has already fought three times today 💪'),
    ('ik', 45, 'Zin in een potje Toepen straks? Daan doet ook mee', 'Up for a game of Toepen later? Daan is joining too'),
    ('zij', 44, 'Altijd! Om 20:00? Dan zet ik thee ☕', 'Always! At 8pm? I will make tea ☕'),
    ('ik', 43, 'Top! Met de webcam aan, dan zie ik je bluffen 😏', 'Great! With the webcam on, so I can see you bluff 😏'),
    ('zij', 42, 'Ik bluf nooit 😇', 'I never bluff 😇'),
    ('ik', 41, 'spelinvite:toepen', 'spelinvite:toepen'),
    ('zij', 12, 'Ik ben er klaar voor. Deze keer win ik!', 'I am ready. This time I win!'),
    ('ik', 11, 'Dat zeg je elke keer 😂', 'You say that every time 😂'),
    ('zij', 10, 'En nu meen ik het 😤🏆', 'And now I mean it 😤🏆'),
]

def avatar(naam):
    im = ImageOps.exif_transpose(Image.open(os.path.join(BRON, naam + '-fotos.jpg'))).convert('RGB')
    w, h = im.size
    r = round(min(w, h) * 0.02)
    im = im.crop((r, r, w // 2 - r, h // 2 - r))
    im.thumbnail((256, 256), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=86)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


def maak(b, taal):
    nu = int(time.time() * 1000)
    ctx = context(b, breed=BREED, hoog=HOOG, has_touch=True, device_scale_factor=SCHERPTE)
    ctx.grant_permissions(['notifications'])
    # sleutels en versleutelde berichten maken op een pagina van de app zelf (crypto.js)
    q = ctx.new_page(); q.goto(BASIS + 'manifest.json')
    gemaakt = q.evaluate("""async ([gesprek, ik, zij, nu, taal]) => {
        const C = await import('./crypto.js?v=182')
        const a = await C.genereerKeypair(), b = await C.genereerKeypair()
        const echt = Date.now, uit = []
        let n = 1
        for (const [wie, min, nl, en] of gesprek) {
          const t = nu - min * 60000, van = wie === 'ik' ? ik : zij, naar = wie === 'ik' ? zij : ik
          Date.now = () => t
          const blob = (taal === 'en' ? en : nl) === 'spelinvite:toepen' ? 'spelinvite:toepen:' + van + ':' + '9f1c2e7a4b6d8e0f1a2b3c4d5e6f7a8b' : await C.versleutel(taal === 'en' ? en : nl, wie === 'ik' ? a.privateKeyB64 : b.privateKeyB64,
            wie === 'ik' ? b.publicKeyB64 : a.publicKeyB64, { soort: 'bericht', van, naar })
          Date.now = echt
          uit.push({ id: 'cccccccc-0000-4000-8000-' + String(n++).padStart(12, '0'), sender_id: van, receiver_id: naar, content: blob,
            created_at: new Date(t).toISOString(), gelezen: true, gelezen_op: new Date(t + 30000).toISOString() })
        }
        return { a, b, berichten: uit.reverse() } }""", [GESPREK, SANNE, NOOR, nu, taal])
    q.evaluate("""([id, data]) => new Promise(k => { const r = indexedDB.open('FibroDB', 2)
      r.onupgradeneeded = e => e.target.result.createObjectStore('fotos', { keyPath: 'id' })
      r.onsuccess = e => { const tx = e.target.result.transaction('fotos', 'readwrite'); tx.objectStore('fotos').put({ id: 'vriend_avatar_' + id, data }); tx.oncomplete = k } })""", [NOOR, avatar('noor')])
    q.close()
    s = sessie(SANNE, 'ZonnigeKikker27')
    noor = {'id': NOOR, 'username': 'KnusseUil88', 'display_name': 'Noor', 'avatar_url': '☕', 'avatar_data': avatar('noor'),
            'public_key': gemaakt['b']['publicKeyB64'], 'online_status': True, 'toon_online': True,
            'laatst_gezien': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    sanne = {'id': SANNE, 'username': 'ZonnigeKikker27', 'display_name': 'Sanne', 'avatar_url': '🐸', 'avatar_data': avatar('sanne'),
             'public_key': gemaakt['a']['publicKeyB64']}

    def supabase(route, u, body):
        m = route.request.method
        if '/auth/v1/user' in u: return route.fulfill(status=200, json=s['user'])
        if '/rest/v1/friendships' in u:
            return route.fulfill(status=200, json=[{'user_id': SANNE, 'friend_id': NOOR, 'status': 'accepted', 'profiles': noor}])
        if '/rest/v1/profiles' in u and m == 'GET':
            enkel = 'vnd.pgrst.object' in (route.request.headers.get('accept') or '')
            p = noor if NOOR in u else sanne
            return route.fulfill(status=200, json=p if enkel else ([noor] if ('in.' in u or NOOR in u) else [sanne]))
        if '/rest/v1/messages' in u and m == 'GET':
            return route.fulfill(status=200, json=gemaakt['berichten'])
        if '/functions/v1/' in u: return route.fulfill(status=200, json={})
        return None

    nep_supabase(ctx, supabase)
    inloggen(ctx, s, taal=taal, extra={'fibro_privkey_' + SANNE: gemaakt['a']['privateKeyB64'],
                                       'fibro_profiel_' + SANNE: {'naam': 'Sanne'},
                                       'vriend_naam_%s_%s' % (NOOR, SANNE): 'Noor', 'vriend_naam_%s_%s' % (SANNE, NOOR): 'Noor'})
    pg = nieuwe_pagina(ctx, 'chat-' + taal)
    pg.goto(BASIS + 'chat.html?vriend=' + NOOR)
    wacht(pg, "() => document.querySelectorAll('#messages .msg-row, #messages [class*=msg]').length >= %d" % len(GESPREK), 20000)
    pg.wait_for_timeout(2500)
    return pg


MATEN = """() => { const b = e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)] }
  const m = document.getElementById('messages'), rijen = [...m.children].filter(e => e.offsetHeight > 0)
  return { kop: b(document.querySelector('.top-bar')), eind: Math.max(...rijen.map(e => b(e)[1])), balk: b(document.querySelector('.input-wrap')),
    nav: b(document.querySelector('.bottom-nav')) } }"""


def bewaar(im, naam):
    pad = os.path.join(UIT, naam)
    im.save(pad, 'WEBP', quality=80, method=6)
    print('%-26s %4d × %4d  %3d kB' % (naam, im.width, im.height, os.path.getsize(pad) // 1024))


if __name__ == '__main__':
    os.makedirs(UIT, exist_ok=True)
    with sync_playwright() as pw:
        b = browser(pw)
        for taal in ('nl', 'en'):
            pg = maak(b, taal)
            pg.evaluate("() => document.querySelectorAll('#meldkaart, .fibro-toast').forEach(e => e.remove())")
            m = pg.evaluate(MATEN)
            im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
            k = SCHERPTE
            kop_onder = m['kop'][1] + 8
            # de kop (stil bovenin), het gesprek (schuift) en onderaan de balk om te typen met het menu (stil onderin)
            bewaar(im.crop((0, 0, im.width, kop_onder * k)), 'chat-kop-%s.webp' % taal)
            bewaar(im.crop((0, kop_onder * k, im.width, (m['eind'] + 24) * k)), 'chat-berichten-%s.webp' % taal)
            bewaar(im.crop((0, (m['balk'][0] - 8) * k, im.width, min(im.height, (m['nav'][1] + 10) * k))), 'chat-balk-%s.webp' % taal)
            pg.context.close()
        b.close()
    if fouten: print('paginafouten:', fouten[:5])
