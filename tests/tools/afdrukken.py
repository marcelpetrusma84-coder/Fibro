# afdrukken.py (14 dec 2026, Marcel: "versienummers loslaten") - voor de browsertests op de gebouwde site.
# De bouwstap (tests/tools/bouw-site.mjs) zet achter elke verwijzing een vingerafdruk: 'geomon.js?v=25' wordt
# 'geomon.js?v=3fa9c01e2b'. Een proef die zelf 'geomon.js?v=25' laadt (om in de app te kijken), krijgt dan een tweede
# kopie van dat script en ziet de toestand van de pagina niet. Daarom zet dit bestand, als de proef op _site/ draait
# (daar staat vingerafdrukken.json), in alle JavaScript die een proef aan de browser geeft de nummers om naar de echte
# afdruk: pg.evaluate, wait_for_function, add_init_script (pagina, frame, context, locator). Op de gewone map
# verandert er niets. proefhulp.py laadt dit vanzelf; een proef zonder proefhulp zet bovenaan:
#   import os as _o, sys as _s; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__))); import afdrukken
import sys, os, re, json, functools
# 14 dec 2026 (Marcel: "versienummers loslaten"): draait de proef op de gebouwde site (_site/, met vingerafdrukken; zie
# tests/tools/bouw-site.mjs), dan zet dit in elke stuk JavaScript dat een proef aan de browser geeft 'x.js?v=5' om naar
# de echte vingerafdruk. Anders laadt de proef een tweede kopie van een script (een ander adres) en ziet hij de
# toestand van de pagina niet. Op de gewone map (zonder vingerafdrukken.json) verandert er niets.
_MAP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
_AFDRUKKEN = {}
try:
    with open(os.path.join(_MAP, 'vingerafdrukken.json'), encoding='utf-8') as _f: _AFDRUKKEN = json.load(_f)
except Exception: pass
_VERWIJZING = re.compile(r"(?<=['\"`(\s=/])((?:\.{1,2}/)?([A-Za-z0-9_\-./]*[A-Za-z0-9_\-]\.[A-Za-z0-9]{1,10}))\?v=(\d+)(?![\w.])")


def met_afdrukken(js):
    """'./geomon.js?v=25' -> './geomon.js?v=<afdruk>' (alleen als de proef op de gebouwde site draait)"""
    if not _AFDRUKKEN or not isinstance(js, str): return js
    def vervang(m):
        pad = re.sub(r'^(\./)+', '', m.group(2))
        a = _AFDRUKKEN.get(pad)
        return m.group(1) + '?v=' + a if a else m.group(0)
    return _VERWIJZING.sub(vervang, js)


if _AFDRUKKEN:
    import playwright.sync_api as _pw
    def _omzetten(klasse, naam, sleutel):
        oud = getattr(klasse, naam, None)
        if oud is None: return
        @functools.wraps(oud)
        def nieuw(self, *a, **k):
            if a: a = (met_afdrukken(a[0]),) + a[1:]
            if sleutel in k: k[sleutel] = met_afdrukken(k[sleutel])
            return oud(self, *a, **k)
        setattr(klasse, naam, nieuw)
    for _k in (_pw.Page, _pw.Frame):
        for _n in ('evaluate', 'evaluate_handle', 'wait_for_function', 'add_script_tag'):
            _omzetten(_k, _n, 'expression')
        _omzetten(_k, 'add_init_script', 'script')
    _omzetten(_pw.BrowserContext, 'add_init_script', 'script')
    for _k in (_pw.Locator, _pw.ElementHandle, _pw.JSHandle):
        for _n in ('evaluate', 'evaluate_all', 'evaluate_handle'):
            _omzetten(_k, _n, 'expression')
    for _n in ('evaluate', 'evaluate_handle'):
        _omzetten(_pw.Worker, _n, 'expression')
