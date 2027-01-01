import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
MAP=__import__('os').path.abspath(next((a for a in sys.argv[1:] if a!='mobiel'),'.'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
H.extensions_map={**H.extensions_map,'.mjs':'text/javascript','.js':'text/javascript'}
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=MAP)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/vendor/timbertopple/index.html'; fout=[]
def open_(p,w=1280,h=720,mob=False,dpr=1,kies='bouwen'):
    b=p.chromium.launch(args=['--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob,device_scale_factor=dpr); q=c.new_page()
    q.on('console',lambda m: m.type in('error','warning') and 'fonts.g' not in m.text and 'ERR_' not in m.text and 'GPU stall' not in m.text and fout.append(m.text[:600])); q.on('pageerror',lambda e:fout.append(str(e)[:600]))
    q.goto(URL,wait_until='domcontentloaded')
    try: q.wait_for_function("()=>document.body.classList.contains('klaar')",timeout=90000)
    except Exception as e: print('NIET KLAAR',fout[:5])
    if kies:
        try: q.evaluate("m=>__tt.begin(m)",kies)
        except Exception as e: print('BEGIN',str(e)[:300])
    q.wait_for_timeout(900); return b,q
