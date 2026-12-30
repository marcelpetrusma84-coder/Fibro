# proef528 (30 dec 2026, Marcel: "laten we alles maken; alleen van Hoger of lager wil ik een wachtspel maken"): zes kleine spellen beter.
#  A. Sudoku: 💡 Hint zet het goede cijfer (en kost punten); 📅 Puzzel van de dag is op twee telefoons dezelfde, je tijd gaat
#     naar de server en staat naast die van je vriend, en je kunt hem maar één keer doen
#  B. 2048: ↶ neemt je zet terug (3 keer), en een nieuwe hoogste tegel is een feestje
#  C. Parity: 💡 wijst het goede vakje aan, zet je terug als het niet meer kan, en je krijgt sterren
#  D. Torenbouw: de streep van je vriend, "Nog 2 tot Tijn", en een feestje als je erover gaat; je hoogte gaat naar de server
#  E. Video Poker: een eigen titelscherm en muziek, en een feestje bij een goede hand; Torenbouw, Parity en Patience hebben ook muziek
#  F. Hoger of lager: niet meer in de Store; wel in de casino-widget (proef352) en als wachtspelletje, alleen bij de casinospellen: zonder tokens een reeks, met je langste reeks onthouden
#  G. alles past op 360 breed; Engels; geen paginafouten
# python3 -I proef528.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

IK, TIJN = 'aaaaaaaa-0000-4000-8000-000000000528', 'bbbbbbbb-0000-4000-8000-000000000528'
S = sessie(IK, 'Marcel'); SCORES = []   # wat er op de "server" staat: { spel, user_id, username, score }
def rij(r, i): return {'user_id': r['user_id'], 'run_id': r['run_id'], 'score': r['score'], 'niveau': '', 'played_at': '2026-12-30T10:00:00Z', 'username': r['username']}
def zet(spel, wie, naam, score): SCORES.append({'spel': spel, 'user_id': wie, 'username': naam, 'score': score, 'run_id': 'cccccccc-0000-4000-8000-%012d' % (len(SCORES) + 1)})
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    if '/rpc/spel_score_opslaan' in u: zet(body['p_spel'], IK, 'Marcel', body['p_score']); SCORES[-1]['run_id'] = body['p_run_id']; return route.fulfill(status=200, json=None)
    if '/rpc/spel_scorebord' in u:
        a = sorted([r for r in SCORES if r['spel'] == body['p_spel']], key=lambda r: -r['score'])[:10]
        return route.fulfill(status=200, json={'soort': 'punten', 'personal': [rij(r, i) for i, r in enumerate(a) if r['user_id'] == IK], 'friends': [rij(r, i) for i, r in enumerate(a)], 'global': None})
    return None
def ingelogd(b, breed=360, hoog=640):
    ctx = context(b, breed, hoog, has_touch=True); nep_supabase(ctx, supabase); inloggen(ctx, S); return ctx
def past(q, sel, wat):
    r = q.locator(sel).bounding_box(); w = q.viewport_size
    check(r and r['x'] >= -1 and r['x'] + r['width'] <= w['width'] + 1 and r['y'] + r['height'] <= w['height'] + 1, 'G %s past op %d x %d (%s)' % (wat, w['width'], w['height'], r and [round(v) for v in r.values()]))
tekst = lambda q, s: q.evaluate("s => (document.querySelector(s) || {}).innerText || ''", s)

try:
    with sync_playwright() as p:
        b = browser(p); ctx = ingelogd(b)
        # ── A ── Sudoku
        q = lege_spelpagina(ctx, 'sudoku'); start_spel(q, 'sudoku-ui.js', {'solo': 'record:100'}); wacht(q, "() => !!window.__sudoku", 8000)
        q.evaluate("""() => { const S = __sudoku.S, { puzzel, oplossing } = S.maakPuzzel('makkelijk'); let s = S.nieuwSpel(puzzel, oplossing, 'makkelijk'); __sudoku.zet(s, 30) }""")
        for s, w in (('.sdk-kop', 'Sudoku, de balk'), ('.sdk-acties', 'Sudoku, de knoppen met Hint')): past(q, s, w)
        voor = q.evaluate("() => __sudoku.spel().bord.filter(c => !c).length"); q.click('.sdk-hint')
        na = q.evaluate("() => { const s = __sudoku.spel(); return [s.bord.filter(c => !c).length, s.hints, s.bord.every((c, i) => !c || c === s.oplossing[i])] }")
        check(na == [voor - 1, 1, True] and 'Hier hoort een' in tekst(q, '.sdk-tip'), 'A 💡 Hint: één goed cijfer erbij (%s, %s)' % (na, tekst(q, '.sdk-tip')))
        check(q.evaluate("() => { const S = __sudoku.S, s = __sudoku.spel(), v = { ...s, bord: s.oplossing }; return S.punten({ ...v, hints: 0 }, 100) > S.punten(v, 100) }"), 'A een hint kost punten')
        dag = q.evaluate("async () => { const V = await import('./vriendscore.js?v=1'); return [V.dagNr(), V.pakDag(V.dagNr(), 300), V.pakDag(V.dagNr() - 1, 60)] }")
        zet('sudoku-dag', TIJN, 'Tijn', dag[1]); zet('sudoku-dag', TIJN, 'Tijn', dag[2])
        q.click('.sdk-dag'); check('Wie is het snelst' in tekst(q, '.sdk-laag') and wacht(q, "() => document.querySelector('.sdk-dagen').innerText.includes('Tijn')", 8000), 'A 📅 de Puzzel van de dag met de tijden van vandaag: %s' % tekst(q, '.sdk-dagen').replace('\n', ' '))
        check(tekst(q, '.sdk-dagen').count('Tijn') == 1 and '5:00' in tekst(q, '.sdk-dagen'), 'A alleen de tijd van vandaag (niet die van gisteren)')
        q.locator('.sdk-laag button', has_text='Begin').click(); wacht(q, "() => __sudoku.dag() > 0 && getComputedStyle(document.querySelector('.sdk-laag')).display === 'none'", 20000)
        check(q.evaluate("() => __sudoku.werkt()") == 'worker', 'A de puzzel is op de achtergrond gemaakt (het scherm staat niet stil)')
        puzzel = q.evaluate("() => __sudoku.spel().puzzel.join('')")
        ctx2 = context(b, 390, 844, has_touch=True); r = lege_spelpagina(ctx2, 'sudoku2'); start_spel(r, 'sudoku-ui.js', {'solo': 'record:0'}); wacht(r, "() => !!window.__sudoku", 8000)
        r.click('.sdk-laag button:has-text("Puzzel van de dag")'); r.locator('.sdk-laag button', has_text='Begin').click(); wacht(r, "() => __sudoku.dag() > 0", 20000)
        check(len(puzzel) == 81 and r.evaluate("() => __sudoku.spel().puzzel.join('')") == puzzel, 'A op een andere telefoon is de puzzel van vandaag dezelfde'); ctx2.close()
        q.evaluate("() => { let s = __sudoku.spel(), S = __sudoku.S; const leeg = s.bord.map((c, i) => c ? -1 : i).filter(i => i >= 0); for (const i of leeg.slice(1)) s = S.zet(s, i, s.oplossing[i]); __sudoku.zet(s, 120, __sudoku.dag()) }")
        q.click('.sdk-hint'); check(wacht(q, "() => document.querySelector('.sdk-laag').innerText.includes('Jouw tijd: 2:3') && document.querySelector('.sdk-dagen').innerText.includes('Tijn')", 10000), 'A klaar: jouw tijd (2:30, met de hint) naast die van Tijn: %s' % tekst(q, '.sdk-laag').replace('\n', ' '))
        check(tekst(q, '.sdk-dagen').strip().startswith('1. Jij'), 'A jij staat bovenaan'); mijn = [x for x in SCORES if x['spel'] == 'sudoku-dag' and x['user_id'] == IK]
        check(len(mijn) == 1 and mijn[0]['score'] > dag[1], 'A je tijd ging één keer naar de server'); check(q.locator('.sdk-laag button', has_text='Begin').count() == 0, 'A en nog een keer kan niet'); q.close()
        # ── B ── 2048
        q = lege_spelpagina(ctx, '2048'); start_spel(q, 'tegels2048-ui.js', {'solo': 'record:100'}); wacht(q, "() => !!window.__tegels2048", 8000)
        BORD = "() => __tegels2048.spel().bord.map(r => r.map(t => t ? t.waarde : 0)).join('|')"
        q.evaluate("() => __tegels2048.zet({ bord: [[64, 0, 0, 0], [64, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 2]], punten: 10, terug: 3 })"); a = q.evaluate(BORD)
        past(q, '.t48-terug', '2048, ↶ Zet terug'); past(q, '.t48-bord', '2048, het bord'); check(q.locator('.t48-terug').is_disabled(), 'B nog niets om terug te nemen')
        q.evaluate("() => __tegels2048.schuif('links')"); check('128!' in tekst(q, '.fst-woord') and q.locator('canvas.fst').count() == 1, 'B een nieuwe hoogste tegel: een feestje'); check(q.evaluate(BORD) != a, 'B geschoven')
        q.click('.t48-terug'); check(q.evaluate(BORD) == a and q.evaluate("() => [__tegels2048.spel().terug, __tegels2048.spel().punten]") == [2, 10], 'B ↶ het bord en de punten van ervoor, nog 2 keer over')
        for _ in range(2): q.evaluate("() => __tegels2048.schuif('onder')"); q.click('.t48-terug')
        q.evaluate("() => __tegels2048.schuif('onder')"); check(q.locator('.t48-terug').is_disabled() and '(0)' in tekst(q, '.t48-terug'), 'B na 3 keer is het op'); q.close()
        # ── C ── Parity
        q = lege_spelpagina(ctx, 'parity'); q.evaluate("() => localStorage.setItem('fibro_parity_uitleg', '[1,51]')"); start_spel(q, 'parity-ui.js', {'solo': 'record:0'}); wacht(q, "() => !!window.__parity", 8000); q.evaluate("() => __parity.begin(1)")
        past(q, '.par-hint', 'Parity, 💡 Hint'); past(q, '.par-bord', 'Parity, het bord')
        STAP = "() => { const s = __parity.spel(), P = __parity.P, w = P.oplossing(s)[0], v = P.RICHTINGEN[w]; document.querySelector(`.par-cel[data-x=\"${s.x + v.x}\"][data-y=\"${s.y + v.y}\"]`).click() }"
        def los():
            for _ in range(40):
                if q.evaluate("() => __parity.P.gehaald(__parity.spel())"): break
                q.evaluate(STAP); q.wait_for_timeout(20)
            wacht(q, "() => getComputedStyle(document.querySelector('.par-laag')).display !== 'none'", 4000); return q.evaluate("() => (document.querySelector('.par-sterren') || {}).ariaLabel")
        s1 = los(); check(s1 == '3 / 3', 'C in één keer: 3 sterren (%s)' % s1); q.evaluate("() => __parity.begin(2)"); q.click('.par-hint')
        check(q.evaluate("() => { const s = __parity.spel(), w = __parity.P.oplossing(s)[0], v = __parity.P.RICHTINGEN[w], c = document.querySelector('.par-cel.wijs'); return !!c && +c.dataset.x === s.x + v.x && +c.dataset.y === s.y + v.y }"), 'C 💡 het goede vakje knippert')
        q.evaluate("() => { const P = __parity.P; for (let n = 0; n < 60 && P.oplossing(__parity.spel()); n++) { const s = __parity.spel(); document.querySelector(`.par-cel[data-x=\"${s.x ? 0 : 1}\"][data-y=\"${s.y}\"]`).click() } }")
        vast = q.evaluate("() => __parity.P.oplossing(__parity.spel())"); q.click('.par-hint'); check(vast is None and q.evaluate("() => !!__parity.P.oplossing(__parity.spel())") and 'teruggezet' in tekst(q, '.par-tip'), 'C vastgelopen: terug naar waar het nog kon (%s)' % tekst(q, '.par-tip'))
        s2 = los(); check(s2 == '2 / 3', 'C met 2 hints: 2 sterren (%s)' % s2); q.evaluate("() => __parity.begin(3)"); q.click('.par-kies'); check(q.evaluate("() => [...document.querySelectorAll('.par-levels small')].map(e => e.textContent).join()") == '★★★,★★', 'C de sterren staan bij de levels'); q.close()
        # ── D ── Torenbouw
        zet('torenbouw-hoogte', TIJN, 'Tijn', 3); zet('torenbouw-hoogte', TIJN, 'Tijn', 2)
        q = lege_spelpagina(ctx, 'toren'); start_spel(q, 'torenbouw-ui.js', {'solo': 'record:0', 'torenTest': {'stil': True}}); wacht(q, "() => window.__torenbouw && __torenbouw.geladen() && __torenbouw.strepen().length === 1", 15000)
        check(q.evaluate("() => __torenbouw.strepen()") == [{'naam': 'Tijn', 'score': 3}], 'D de hoogste toren van Tijn'); q.locator('.tbw-laag button').first.click()
        check(wacht(q, "() => document.querySelector('.tbw-nog').textContent === 'Nog 3 tot Tijn'", 5000), 'D "Nog 3 tot Tijn"'); past(q, '.tbw-nog', 'Torenbouw, het bordje')
        q.evaluate("() => { window.__fillText = []; const c = document.querySelector('.tbw canvas').getContext('2d'), f = c.fillText; c.fillText = function (t, ...r) { if (!window.__fillText.includes(t)) window.__fillText.push(t); return f.call(this, t, ...r) } }"); q.wait_for_timeout(400)
        check('Tijn · 3' in q.evaluate("() => window.__fillText"), 'D de streep van Tijn wordt getekend')
        gezien = False
        for _ in range(60):
            if q.evaluate("() => __torenbouw.verdiepingen()") >= 4: break
            q.evaluate("() => __torenbouw.spel().touchStartListener()"); q.wait_for_timeout(350); gezien = gezien or 'Hoger dan Tijn' in tekst(q, '.fst-woord')
        check(gezien, 'D eroverheen: "Hoger dan Tijn!"'); check(tekst(q, '.tbw-nog') == '', 'D niemand meer om in te halen')
        q.evaluate("() => { const s = __torenbouw.spel(), o = s.getVariable('GAME_USER_OPTION'); o.setGameFailed(3) }"); q.wait_for_timeout(800); m = [x for x in SCORES if x['spel'] == 'torenbouw-hoogte' and x['user_id'] == IK]
        check(len(m) == 1 and m[0]['score'] >= 4, 'D je hoogte gaat naar de server (%s)' % [x['score'] for x in m]); q.close(); ctx.close()
        # ── E ── muziek en het titelscherm
        ctx = context(b, 390, 844, has_touch=True)
        for spel, stuk, knop in (('videopoker', 'lounge', None), ('torenbouw', 'kraan', '.tbw-laag button'), ('patience', 'kaarten', '.pa-laag button')):
            q = nieuwe_pagina(ctx, spel); q.goto(BASIS + 'spel.html?spel=%s&demo=1' % spel); q.wait_for_timeout(1200)
            if spel == 'videopoker':
                check(q.evaluate("async () => { const m = await import('./titelscenes.js?v=12'); return m.SCENES.videopoker.teken !== m.SCENES.pesten.teken }") and q.locator('.fibro-titelscherm').count() == 1, 'E Video Poker heeft zijn eigen titelscherm')
                q.click('.fibro-titelscherm', position={'x': 180, 'y': 500})
            else:
                if q.locator('.fibro-titelscherm').count(): q.click('.fibro-titelscherm', position={'x': 180, 'y': 500})
                if q.locator('#startKnop').count(): q.click('#startKnop')
            wacht(q, "() => !!window.__%s" % spel, 15000)
            if knop: q.locator(knop).first.click()
            else: q.click('.vp-knop[data-naam=uitleg]'); q.click('.vp-regels button')
            check(wacht(q, "() => __%s.muziek().speelt === '%s'" % (spel, stuk), 15000), 'E %s: de muziek speelt' % spel); q.close()
        # ── F ── Hoger of lager
        for f in ('chat.html', 'groepkaartspel.js'):
            t = open(os.path.join(MAP, f), encoding='utf-8').read(); check('hogerLagerKnop' not in t and 'isCasinoSpel(' in t, 'F %s: bij een gewoon spel geen Hoger of lager in de wachtkamer' % f)
        q = nieuwe_pagina(ctx, 'store'); q.goto(BASIS + 'manifest.json')
        check(q.evaluate("async () => { const s = await import('./studio-spellen.js?v=92'); return s.studioSpel('hogerlager').wachtspel === true }") and q.evaluate("async () => { const r = await (await fetch('store.js')).text(); return r.includes('filter(s => !s.wachtspel)') }"), 'F Hoger of lager staat niet meer in de Store'); q.close()
        q = lege_spelpagina(ctx, 'wacht'); q.evaluate("async () => { await import('./taal.js').catch(() => {}); const m = await import('./wachtspellen.js?v=16'); m.wachtspelKnoppen(document.getElementById('spelInhoud')) }")
        q.click('.ws-knop[data-spel=hogerlager]'); check(wacht(q, "() => document.querySelector('.hl-saldo')?.textContent.startsWith('Reeks 0')", 10000), 'F in de wachtkamer: een reeks (%s)' % tekst(q, '.hl-saldo')); check('×' not in tekst(q, '.hl') and 'token' not in tekst(q, '.hl').lower(), 'F niets over tokens of uitbetalen')
        # de beste keuze (naar het midden), tot het mis gaat; dan staat je langste reeks erbij
        beste = 0
        for _ in range(60):
            w = q.evaluate("() => document.querySelector('.hl-nu').getAttribute('aria-label')"); hoog = any(x in w for x in ('aas', 'Aas', 'heer', 'vrouw', 'boer', '10', '9', '8'))
            q.click('.hl-knop[data-naam=%s]' % ('lager' if hoog else 'hoger')); q.wait_for_timeout(950); s = tekst(q, '.hl-saldo'); beste = int(s.split('beste ')[1])
            if 'Mis' in tekst(q, '.hl-melding') or 'record' in tekst(q, '.hl-melding'): break
        opgeslagen = q.evaluate("() => Number(localStorage.getItem('fibro_hogerlager_reeks') || 0)"); check(beste == opgeslagen and tekst(q, '.hl-knop[data-naam=hoger]') == 'Nog een keer', 'F mis: je langste reeks is onthouden (%d), en je kunt nog een keer' % beste)
        q.click('.hl-knop[data-naam=hoger]'); check(tekst(q, '.hl-saldo').startswith('Reeks 0'), 'F nog een keer: een nieuwe reeks'); q.click('.ws-dicht'); check(q.locator('.ws-knop[data-spel=hogerlager]').is_visible() and q.locator('.hl').count() == 0, 'F ✕: weer de knop'); q.close(); ctx.close()
        # ── G ── Engels
        ctx = context(b, 360, 640, has_touch=True); ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}"); q = nieuwe_pagina(ctx, 'en'); q.goto(BASIS + 'spel.html?spel=sudoku&demo=1'); q.wait_for_timeout(800)
        if q.locator('.fibro-titelscherm').count(): q.click('.fibro-titelscherm', position={'x': 180, 'y': 400})
        if q.locator('#startKnop').count(): q.click('#startKnop')
        wacht(q, "() => !!window.__sudoku", 10000); q.click('.sdk-laag button:has-text("Puzzle of the day")'); check('Who is the fastest?' in tekst(q, '.sdk-laag'), 'G Engels: %s' % tekst(q, '.sdk-laag').replace('\n', ' ')); ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
