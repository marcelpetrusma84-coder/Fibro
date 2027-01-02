# Blood AI: real browser WASM, four adapters, worker loading, offline reload and failure fallback.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, 360, 640)
    pg = lege_spelpagina(ctx, 'Blood AI')
    result = pg.evaluate("""async () => {
      const ai = await import('./blood-ai.js?v=1');
      const C = await import('./schaak.js?v=95');
      const B = await import('./solo-bord.js?v=4');
      const D = await import('./dammen.js?v=95');
      const DC = await import('./dammen-computer.js?v=1');
      const T = await import('./tanks.js?v=1');
      const U = await import('./duelyst.js?v=1');
      const c = C.nieuweSpelStaat(), d = D.nieuweSpelStaat();
      const before = JSON.stringify([c, d]);
      const chess = B.schaakKies(C, c, 'makkelijk');
      const draughts = DC.damKies(D, d, 'normaal', { tijdFactor: 0.02 });
      const t = T.nieuwSpel({ computer: [true, true] }), u = U.nieuwSpel({ zaad: 81 });
      U.omruilen(u, 0, []); U.omruilen(u, 1, []);
      const tank = T.computerZet(t), duel = U.computerZet(u, u.aan);
      return { status: ai.bloodStatus(),
        chess: C.alleLegaleZetten(c, c.aanZet).some(z => JSON.stringify(z) === JSON.stringify(chess)),
        draughts: D.alleZetten(d, d.aanZet).ketens.some(z => JSON.stringify(z) === JSON.stringify(draughts)),
        unchanged: before === JSON.stringify([c, d]),
        tanks: !!tank && !!T.doeZet(t, tank), duelyst: !!duel && !!U.doeZet(u, u.aan, duel) };
    }""")
    check(result['status']['versie'] == '0.0.30' and result['status']['fout'] is None, 'echte Blood WASM geladen')
    for game in ['chess', 'draughts', 'tanks', 'duelyst', 'unchanged']:
        check(result[game], game)
    worker = pg.evaluate("""async () => {
      const S = await import('./schaak.js?v=95');
      return await new Promise((resolve, reject) => {
        const w = new Worker(new URL('./schaak-worker.js?v=2', location.href), { type: 'module' });
        const timer = setTimeout(() => { w.terminate(); reject(Error('worker timeout')); }, 10000);
        w.onerror = e => { clearTimeout(timer); w.terminate(); reject(Error(e.message)); };
        w.onmessage = ({ data }) => { clearTimeout(timer); w.terminate(); resolve(!!data); };
        w.postMessage({ staat: S.nieuweSpelStaat(), niveau: 'makkelijk' });
      });
    }""")
    check(worker, 'schaakworker laadt Blood en antwoordt')
    dam_worker = pg.evaluate("""async () => {
      const D = await import('./dammen.js?v=95');
      return await new Promise((resolve, reject) => {
        const w = new Worker(new URL('./dammen-worker.js?v=1', location.href), { type: 'module' });
        const timer = setTimeout(() => { w.terminate(); reject(Error('dam worker timeout')); }, 10000);
        w.onerror = e => { clearTimeout(timer); w.terminate(); reject(Error(e.message)); };
        w.onmessage = ({ data }) => { clearTimeout(timer); w.terminate(); resolve(data.id === 7 && !!data.keten); };
        w.postMessage({ id: 7, staat: D.nieuweSpelStaat(), niveau: 'makkelijk' });
      });
    }""")
    check(dam_worker, 'damworker laadt Blood en bewaart vraagnummer')
    # A fresh page with the WASM request blocked must explicitly use the retained JS engines.
    blocked = lege_spelpagina(ctx, 'Blood fallback')
    blocked.route('**/stekky-ai.wasm*', lambda route: route.abort())
    fallback = blocked.evaluate("""async () => { const a = await import('./blood-ai.js?v=1'); return a.bloodStatus(); }""")
    check(fallback['versie'] is None and bool(fallback['fout']), 'ontbrekende WASM geeft zichtbare status en JS-terugval')
    cached = b.new_context(service_workers='allow')
    offline = lege_spelpagina(cached, 'Blood offline')
    offline.evaluate("""async () => {
      await navigator.serviceWorker.register('./service-worker.js');
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      const a = await import('./blood-ai.js?v=1');
      if (a.bloodStatus().versie !== '0.0.30') throw Error('Blood not loaded');
    }""")
    check(wacht(offline, "async () => (await caches.match(new URL('./blood/ai/stekky-ai.wasm?v=1', location.href))).ok"), 'WASM wordt bewaard door service worker')
    offline.goto(BASIS + 'manifest.json')
    cached.set_offline(True)
    status = offline.evaluate("""async () => (await import('./blood-ai.js?v=1')).bloodStatus()""")
    check(status['versie'] == '0.0.30' and status['fout'] is None, 'nieuwe module-instantie werkt zonder internet')
    b.close()
klaar()
