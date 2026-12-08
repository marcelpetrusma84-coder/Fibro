# landing_samen.py (8 dec 2026, Marcel): de video "Samen spelen" voor de startpagina (login.html).
#
# Twee telefoons naast elkaar: Sanne en Noor spelen samen Four in a Row. Het is het echte spel (vieroprij-ui.js) met een
# spelkanaal tussen de twee telefoons (tests/gen/landing-samen.html), met de webcamrondjes zoals in de chat. In een rondje
# staat de foto van de speler (Gemini, verzonnen persoon): het is een nagespeeld potje, geen echte webcam.
# Het script speelt de zetten (Sanne wint met vier op een rij) en neemt alles op.
#
#   python3 tests/gen/landing_samen.py            (vanuit de hoofdmap van de app; ffmpeg nodig)
#
# Uit: assets/landing/samen-<nl|en>.webm (VP9) en .mp4 (H.264), zonder geluid, speelt in een lus; samen-<nl|en>.webp (het eerste
# beeld, voor als de video niet speelt of je minder beweging wilt).
import sys, os, io, base64, subprocess, tempfile, glob, shutil
HIER = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path.insert(0, os.path.join(APP, 'tests', 'tools'))
sys.argv = [sys.argv[0], APP]
from proefhulp import *               # noqa: E402
from playwright.sync_api import sync_playwright   # noqa: E402
from PIL import Image, ImageOps       # noqa: E402

UIT = os.path.join(APP, 'assets', 'landing')
BRON = os.path.join(HIER, 'landing-bronnen')
W, H = 720, 700
SCHAAL = 0.8
# Sanne (rood, begint) wint met vier op een rij in kolom 4; Noor (geel) zet ernaast
ZETTEN = [(1, 3), (2, 4), (1, 3), (2, 2), (1, 3), (2, 4), (1, 3)]


def portret(naam):
    im = ImageOps.exif_transpose(Image.open(os.path.join(BRON, naam + '-fotos.jpg'))).convert('RGB')
    w, h = im.size
    r = round(min(w, h) * 0.02)
    im = im.crop((r, r, w // 2 - r, h // 2 - r))
    im.thumbnail((240, 240), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=86)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


STUDIO = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
* { box-sizing:border-box; margin:0; padding:0 }
body { width:%(W)dpx; height:%(H)dpx; overflow:hidden; display:flex; gap:36px; justify-content:center; align-items:center;
  background:radial-gradient(circle at 50%% 30%%, #5b2a9a, #2a0f52 60%%, #1a0a2e); font-family:system-ui,sans-serif }
.toestel { position:relative; padding:8px; border-radius:36px; background:linear-gradient(145deg,#2b2236,#0d0a12);
  box-shadow:inset 0 0 0 2px #3a3046, 0 24px 50px rgba(10,2,22,.55) }
.toestel::before { content:''; position:absolute; z-index:3; top:14px; left:50%%; width:30%%; height:18px; transform:translateX(-50%%); background:#07050b; border-radius:999px }
.scherm { width:%(SW)dpx; height:%(SH)dpx; border-radius:28px; overflow:hidden; position:relative; background:#08040f }
iframe { width:360px; height:740px; border:0; transform:scale(%(S)s); transform-origin:0 0; position:absolute; left:0; top:0 }
</style></head><body>
<div class="toestel"><div class="scherm"><iframe id="t1" src="%(B)stests/gen/landing-samen.html?ik=1&%(Q)s"></iframe></div></div>
<div class="toestel"><div class="scherm"><iframe id="t2" src="%(B)stests/gen/landing-samen.html?ik=2&%(Q)s"></iframe></div></div>
</body></html>"""


def neem_op(b, taal, map_):
    from urllib.parse import urlencode
    q = urlencode({'foto1': portret('sanne'), 'foto2': portret('noor')})
    ctx = b.new_context(viewport={'width': W, 'height': H}, record_video_dir=map_, record_video_size={'width': W, 'height': H},
                        service_workers='block', locale='nl-NL', device_scale_factor=1)
    ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1).*'), lambda r: r.fulfill(status=204, body=''))
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: fouten.append(str(e)[:200]))
    pg.goto(BASIS + 'manifest.json')
    pg.evaluate("t => localStorage.setItem('fibro_taal', t)", taal)
    pg.goto(BASIS + 'tests/gen/landing-samen.html?ik=0')        # een pagina van de app zelf: de telefoons zijn iframes daarbinnen
    pg.evaluate("html => { document.open(); document.write(html); document.close() }",
                STUDIO % {'W': W, 'H': H, 'SW': round(360 * SCHAAL), 'SH': round(740 * SCHAAL), 'S': SCHAAL, 'Q': q, 'B': BASIS})
    pg.wait_for_function("() => ['t1', 't2'].every(id => document.getElementById(id).contentWindow?.__klaar)", timeout=20000)
    pg.wait_for_timeout(1800)
    start = time.time()
    for wie, kolom in ZETTEN:
        f = pg.frame_locator('#t%d' % wie)
        f.locator('.vor-kolom').nth(kolom).click()
        pg.wait_for_timeout(1500)
    pg.wait_for_timeout(4200)                                  # het einde laten zien (gewonnen / verloren)
    duur = time.time() - start
    pad = pg.video.path()
    ctx.close()
    return pad, duur


def maak_mp4(webm, duur, uit_mp4, uit_webp):
    # het begin (laden) eraf: alleen de laatste 'duur' seconden, plus een klein beetje
    lengte = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm]).decode().strip())
    begin = max(0, lengte - duur - 0.3)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '%.2f' % begin, '-i', webm, '-an', '-c:v', 'libx264', '-preset', 'veryfast',
                    '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', 'fps=30', uit_mp4], check=True)
    # ook als WebM (VP9): speelt ook in browsers zonder H.264 (zoals de Chromium van de browsertests)
    uit_webm = uit_mp4[:-4] + '.webm'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', uit_mp4, '-an', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1',
                    '-deadline', 'good', '-cpu-used', '4', uit_webm], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', uit_mp4, '-frames:v', '1', '-vf', 'select=eq(n\\,45)', '/tmp/samen-eerste.png'], check=True)
    Image.open('/tmp/samen-eerste.png').convert('RGB').save(uit_webp, 'WEBP', quality=80, method=6)
    for p in (uit_mp4, uit_webm, uit_webp): print('%-22s %4d kB' % (os.path.basename(p), os.path.getsize(p) // 1024))


if __name__ == '__main__':
    os.makedirs(UIT, exist_ok=True)
    with sync_playwright() as pw:
        b = browser(pw)
        for taal in ('nl', 'en'):
            map_ = tempfile.mkdtemp(prefix='samen_')
            webm, duur = neem_op(b, taal, map_)
            maak_mp4(webm, duur, os.path.join(UIT, 'samen-%s.mp4' % taal), os.path.join(UIT, 'samen-%s.webp' % taal))
            shutil.rmtree(map_, ignore_errors=True)
        b.close()
    if fouten: print('paginafouten:', fouten[:5])
