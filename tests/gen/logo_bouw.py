# Het Stekky-logo v5. python tests/gen/logo_bouw.py tests/gen .
import sys; sys.path.insert(0, sys.argv[1]); from logo_v5 import *
R=sys.argv[2]; A=R+'/android/app/src/main/res/'
gewoon=teken(1.0, True, 0.22)       # "any": afgeronde hoeken
vol=teken(1.0, True, 0.0)           # iPhone (rondt zelf af)
mask=teken(0.84, True, 0.0)         # maskable: alles binnen de veilige cirkel
mono=teken(1.15, False, 0, True)    # meldingsicoon Android: wit, doorzichtig
bewaar(gewoon, R+'/icon-192.png', 192); bewaar(gewoon, R+'/icon-512.png', 512)
bewaar(mask, R+'/icon-maskable-512.png', 512)
bewaar(vol, R+'/apple-touch-icon.png', 180)
bewaar(mono, R+'/icon-badge.png', 96)
open(R+'/icon.svg','w').write('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="v" x2="0" y2="1"><stop stop-color="#8f43db"/><stop offset=".4" stop-color="#752fb7"/><stop offset="1" stop-color="#130a2e"/></linearGradient>
  <filter id="s"><feGaussianBlur stdDeviation="9"/></filter></defs>
  <rect width="512" height="512" rx="112" fill="url(#v)"/>
  <g opacity=".55" filter="url(#s)"><rect x="87" y="105" width="164" height="164" rx="33"/><rect x="263" y="105" width="164" height="164" rx="33"/><rect x="87" y="281" width="164" height="164" rx="33"/><rect x="263" y="281" width="164" height="164" rx="33"/></g>
  <rect x="87" y="87" width="164" height="164" rx="33" fill="#fbf7ff"/>
  <rect x="263" y="87" width="164" height="164" rx="33" fill="#c28bff"/>
  <rect x="87" y="263" width="164" height="164" rx="33" fill="#f68bd9"/>
  <rect x="263" y="263" width="164" height="164" rx="33" fill="#481e77"/>
  <rect x="296" y="126" width="98" height="81" rx="20" fill="#44157c"/>
  <path d="M321 199l-5 25 36-25" fill="#44157c"/>
  <g fill="white"><circle cx="322" cy="164" r="5"/><circle cx="345" cy="164" r="5"/><circle cx="368" cy="164" r="5"/></g>
  <g fill="#5f197f"><circle cx="147" cy="316" r="18"/><circle cx="190" cy="323" r="17"/><rect x="116" y="343" width="60" height="40" rx="20"/><rect x="171" y="347" width="51" height="36" rx="18"/></g>
  <path d="M345 300l16 43 43 16-43 16-16 43-16-43-43-16 43-16z" fill="#f5d6ff"/>
  <text x="169" y="209" text-anchor="middle" font-family="Arial,sans-serif" font-size="134" font-weight="bold" fill="#46187e">S</text>
</svg>
''')
for d,m in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    bewaar(gewoon, A+'mipmap-'+d+'/ic_launcher.png', m)
for d,m in [('mdpi',82),('hdpi',123),('xhdpi',164),('xxhdpi',246),('xxxhdpi',328)]:
    bewaar(mask, A+'mipmap-'+d+'/ic_maskable.png', m)
for d,m in [('mdpi',24),('hdpi',36),('xhdpi',48),('xxhdpi',72),('xxxhdpi',96)]:
    bewaar(mono, A+'drawable-'+d+'/ic_notification_icon.png', m)
for d,m in [('mdpi',300),('hdpi',450),('xhdpi',600),('xxhdpi',900),('xxxhdpi',1200)]:
    bewaar(gewoon, A+'drawable-'+d+'/splash.png', m)
