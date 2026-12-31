// beurtnet.js - een beurtspel online met een vriend (25 dec 2026, Marcel). Het protocol van BLAUWDRUK-BEURTSPEL.md
// ('zet', 'vraag-stand', 'stand', 'opnieuw') als bouwsteen, zoals OpenDuelyst het gebruikt: bij elke zet gaat de HELE
// stand mee (raakt er een bericht zoek, dan klopt het daarna toch), plus wat er gebeurde (voor de animaties). Berichten
// worden één voor één afgehandeld, ook als het tonen (een animatie) even duurt.
// Zitten er geheimen in de stand (kaarten in je hand)? Zet er dan delerkanaal.js tussen, zoals OpenDuelyst (duelyst-ui.js).
//
//   const net = maakBeurtNet(spelKanaal, {
//     ontvang(staat, { gebeurd, nieuw, volgend, stand, bericht })   een nieuwere stand van de ander (mag async zijn)
//        nieuw = een ander potje dan nu (spelId anders); volgend = precies de zet na de jouwe (dan kun je hem afspelen);
//        stand = het kwam als antwoord op 'vraag-stand' (jij liep achter); bericht = het hele bericht (bv. bericht.einde)
//     huidig()      jouw stand nu (of null); die stuurt hij terug als de ander achterloopt
//     pakIn(staat)  wat er van de stand mee moet (standaard alles); bv. s => ({ ...s, gebeurd: [] })
//     sleutel       de naam van de stand in het bericht (standaard 'staat')
//     wachtIk()     true als jij op de ander wacht: dan vraagt hij elke 3 s de stand op (zonder: dat doe je zelf)
//     levend()      false = het spel is dicht: dan stopt hij (bv. () => doos.isConnected)
//     opnieuw(spelId, bericht)   de ander begint een nieuw potje (zonder: geen 'opnieuw' afhandelen)
//   })
//   net.stuurZet(staat, gebeurd, extra)  jouw zet sturen (nr gaat één omhoog); extra = meer velden (bv. { einde: true })
//   net.begin(staat, { minimaal }) een nieuw potje: nieuw spelId (minstens minimaal), nr 0, en meteen sturen
//   net.opnieuw()                 jij wilt nog een keer: nieuw spelId, 'opnieuw' sturen; geeft het spelId
//   net.vraagStand()              zelf de stand opvragen;  net.stuur(event, payload), net.on(event, fn) voor eigen berichten
//   net.nr, net.spelId, net.zet(spelId, nr)   de tellers;  net.stop()
//   net.mis(n)                    voor een browsertest: de volgende n zetten "raken zoek"; net.gemist = hoeveel er zoek raakten
export function maakBeurtNet(spelKanaal, { ontvang, huidig = () => null, pakIn = s => s, sleutel = 'staat', wachtIk = null,
  levend = () => true, opnieuw = null, elke = 3000 } = {}) {
  let nr = 0, spelId = 0, rij = Promise.resolve(), zoek = 0, gemist = 0, gestopt = false
  const stuur = (event, payload) => { try { spelKanaal.send({ type: 'broadcast', event, payload }) } catch (e) { } }
  const on = (event, fn) => { try { spelKanaal.on('broadcast', { event }, m => { if (!gestopt) fn((m && m.payload) || {}, m) }) } catch (e) { } }
  const nieuwer = (id, n) => id > spelId || (id === spelId && n > nr)
  function verwerk(p, gebeurd, stand = false) {
    rij = rij.then(async () => {
      if (!p || p[sleutel] == null || !nieuwer(p.spelId ?? 0, p.nr ?? 0)) return
      const nieuw = (p.spelId ?? 0) !== spelId, volgend = !nieuw && p.nr === nr + 1
      spelId = p.spelId ?? 0; nr = p.nr ?? 0
      await ontvang(JSON.parse(JSON.stringify(p[sleutel])), { gebeurd: gebeurd || [], nieuw, volgend, stand, bericht: p })
    }).catch(() => { })
    return rij
  }
  on('zet', p => { if (zoek > 0) { zoek--; gemist++; return } verwerk(p, p.gebeurd) })
  on('stand', p => verwerk(p, [], true))
  on('vraag-stand', p => {
    const s = huidig()
    if (s && (spelId > (p.spelId ?? 0) || (spelId === (p.spelId ?? 0) && nr > (p.nr ?? 0)))) stuur('stand', { [sleutel]: pakIn(s), nr, spelId })
  })
  if (opnieuw) on('opnieuw', p => { const id = p.spelId || spelId + 1; if (id > spelId) { spelId = id; nr = 0; opnieuw(id, p) } })
  const timer = wachtIk ? setInterval(() => {
    if (gestopt || !levend()) { net.stop(); return }
    if (wachtIk()) stuur('vraag-stand', { spelId, nr })
  }, elke) : null
  const net = {
    stuur, on,
    stuurZet(staat, gebeurd = [], extra = {}) { nr++; stuur('zet', { ...extra, [sleutel]: pakIn(staat), gebeurd, nr, spelId }) },
    begin(staat, { minimaal = 0 } = {}) { spelId = Math.max(Date.now(), spelId + 1, minimaal); nr = 0; net.stuurZet(staat, []); return spelId },
    opnieuw() { spelId = Math.max(Date.now(), spelId + 1); nr = 0; stuur('opnieuw', { spelId }); return spelId },
    vraagStand() { stuur('vraag-stand', { spelId, nr }) },
    get nr() { return nr }, get spelId() { return spelId },
    zet(id, n) { spelId = id; nr = n },
    wachtrij: () => rij,
    mis(n) { zoek = n }, get gemist() { return gemist },
    stop() { gestopt = true; if (timer) clearInterval(timer) },
  }
  return net
}
