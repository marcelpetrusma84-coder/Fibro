# chatcode.py (2 jan 2027): hetzelfde als chatcode.mjs, voor de browsertests. lees_chat(MAP) geeft chat.html met alle
# chatdeel-*.js erachter, dus een proef hoeft niet te weten in welk deel van de chat iets staat (chat.spelActief in een deel
# staat hier ook gewoon als spelActief).
#   import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
#   from chatcode import lees_chat
import glob, os, re


def lees_chat(map_):
    paden = [os.path.join(map_, 'chat.html')] + sorted(glob.glob(os.path.join(map_, 'chatdeel-*.js')))
    tekst = [open(p, encoding='utf-8').read() for p in paden]
    return '\n'.join(tekst[:1] + [re.sub(r'''(?<![\w.$'"`/-])chat\.(?!html\b)(?=[A-Za-z_])''', '', t) for t in tekst[1:]])
