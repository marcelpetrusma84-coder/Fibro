# maak_spelicoon_31_videopoker.py (9 dec 2026) - spelicoon/eenendertigen.webp (een gouden 31 met harten aas, heer en tien:
# samen precies 31) en spelicoon/videopoker.webp (het scherm van een pokerautomaat met een royal flush).
# Tekent groot in Chromium (Playwright) en verkleint naar 128 x 128 met een doorzichtige achtergrond.
#   python3 tests/gen/maak_spelicoon_31_videopoker.py
import io, os
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
GROOT = 1024

DEFS = '''<defs>
<linearGradient id="paars" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b4be0"/><stop offset=".5" stop-color="#6a2bab"/><stop offset="1" stop-color="#2a1048"/></linearGradient>
<linearGradient id="goud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".42" stop-color="#ffd35c"/><stop offset=".55" stop-color="#eda922"/><stop offset="1" stop-color="#ffdf80"/></linearGradient>
<radialGradient id="scherm" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#1c7a55"/><stop offset="1" stop-color="#06291e"/></radialGradient>
<radialGradient id="rood" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a8f"/><stop offset=".6" stop-color="#e0243f"/><stop offset="1" stop-color="#8f0f25"/></radialGradient>
<filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#000" flood-opacity=".5"/></filter>
</defs>'''

def kaart(x, y, hoek, teken, soort, kleur, b=36, h=52):
    return (f'<g transform="translate({x} {y}) rotate({hoek})" filter="url(#s)">'
            f'<rect x="{-b/2}" y="{-h/2}" width="{b}" height="{h}" rx="4.5" fill="#fffdf6" stroke="#d9cdb0" stroke-width=".8"/>'
            f'<text x="{-b/2+3}" y="{-h/2+18}" font-family="DejaVu Sans" font-weight="bold" font-size="18" fill="{kleur}" textLength="{17 if len(teken) > 1 else 13}" lengthAdjust="spacingAndGlyphs">{teken}</text>'
            f'<text x="{-b/2+9.5}" y="{-h/2+33}" text-anchor="middle" font-family="DejaVu Sans" font-size="16" fill="{kleur}">{soort}</text></g>')

TEGEL = '<rect width="128" height="128" rx="28" fill="url(#paars)"/>'
ROOD, ZWART = '#d81f3c', '#1d1430'

EENENDERTIGEN = TEGEL + kaart(33, 45, -20, '10', '♥', ROOD, 42, 60) + kaart(64, 38, 0, 'K', '♥', ROOD, 42, 60) + kaart(95, 45, 20, 'A', '♥', ROOD, 42, 60) + '''
<g font-family="DejaVu Serif" font-weight="bold" font-size="82" text-anchor="middle" transform="translate(64 116)">
<text textLength="106" lengthAdjust="spacingAndGlyphs" fill="#1a0a2e" stroke="#1a0a2e" stroke-width="20" stroke-linejoin="round">31</text>
<text textLength="106" lengthAdjust="spacingAndGlyphs" fill="url(#goud)" stroke="#a86f0c" stroke-width="1.2">31</text></g>'''

VIDEOPOKER = TEGEL + '''<rect x="9" y="10" width="110" height="82" rx="13" fill="url(#goud)" filter="url(#s)"/>
<rect x="15" y="16" width="98" height="70" rx="8" fill="url(#scherm)" stroke="#4a2d05" stroke-width="1.5"/>
<g transform="translate(63.6 51) scale(.84) translate(-63 -52)">''' + ''.join(
    kaart(x, y, hoek, t, '♠', ZWART, 34, 50) for x, y, hoek, t in
    ((31, 58, -20, '10'), (47, 52, -10, 'J'), (63, 50, 0, 'Q'), (79, 52, 10, 'K'), (95, 58, 20, 'A'))) + '''</g>
<path d="M18 24 Q18 19 23 19 H105 Q110 19 110 24 V30 Q64 38 18 33 Z" fill="#fff" opacity=".13"/>''' + ''.join(
    f'<rect x="{x}" y="99" width="17" height="17" rx="5" fill="url(#goud)" stroke="#8a5a08" stroke-width="1"/>' for x in (12, 34, 56)) + '''
<circle cx="100" cy="107.500" r="13.500" fill="url(#goud)"/><circle cx="100" cy="107.500" r="10.500" fill="url(#rood)"/>'''

with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page(viewport={'width': GROOT, 'height': GROOT})
    for naam, tekening in (('eenendertigen', EENENDERTIGEN), ('videopoker', VIDEOPOKER)):
        pg.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{GROOT}" height="{GROOT}" viewBox="0 0 128 128">{DEFS}{tekening}</svg>')
        beeld = Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')
        uit = os.path.join(R, 'spelicoon', naam + '.webp')
        beeld.resize((128, 128), Image.LANCZOS).save(uit, 'WEBP', quality=92, method=6)
        print('spelicoon/' + naam + '.webp', os.path.getsize(uit), 'bytes')
    br.close()
