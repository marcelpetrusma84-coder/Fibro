// reservekopie-ui.js (30 dec 2026, Marcel): het scherm 💾 Reservekopie in ☰ > Accountinstellingen. De regels staan in reservekopie.js.
import * as K from './reservekopie.js?v=1'
import { maakVel, knop as gewoneKnop, alinea, zetAan } from './account.js?v=7'
import { haalPrivateKeyOp } from './crypto.js?v=183'
import { heeftHerstelAan, openNieuweHerstelcode } from './herstel-herinnering.js?v=4'
import { deeltHome, heeftHome, isTweedeToestel, volgtHome, laatVolgen, haalMerkjeWeg } from './tweedetoestel.js?v=1'

// Engels hier en niet in taal-en.js: dit scherm is maar af en toe nodig
Object.assign(window.FIBRO_EN = window.FIBRO_EN || {}, {
  "💾 Reservekopie": "💾 Backup",
  "Raak je je telefoon kwijt, dan krijg je hiermee je geomon, eigen levels, Citera-stad en potjes terug, en je Home met je widgets, naam en bio. Foto's, muziek en video gaan niet mee.": "If you lose your phone, this gets back your geomon, your own levels, your Citera city and your saved games, and your Home with your widgets, name and bio. Photos, music and video are not included.",
  "🔒 De kopie wordt op je telefoon versleuteld. Stekky kan hem niet lezen. Hij is hoogstens 1 MB.": "🔒 The copy is encrypted on your phone. {app} can't read it. It is 1 MB at most.",
  "<b>Je spellen en je Home zijn voortaan veilig.</b> Stekky bewaart elke dag een kopie op de server: je geomon, levels, Citera-stad en potjes, en je Home met je widgets, naam en bio. Versleuteld: niemand anders kan hem lezen. Foto's, muziek en video gaan niet mee.": "<b>Your games and your Home are safe from now on.</b> {app} saves a daily copy on the server: your geomon, levels, Citera city and saved games, and your Home with your widgets, name and bio. Encrypted: nobody else can read it. Photos, music and video are not included.",
  "<b>Je Home gaat voortaan ook mee in je reservekopie.</b> Je widgets met hun tekst, je naam en je bio. Zo krijg je je Home terug op een nieuwe telefoon of op je computer. Versleuteld: niemand anders kan hem lezen. Foto's, muziek en video gaan niet mee.": "<b>Your Home is now part of your backup too.</b> Your widgets with their text, your name and your bio. So you can get your Home back on a new phone or on your computer. Encrypted: nobody else can read it. Photos, music and video are not included.",
  "Liever niet": "Rather not", "Je Home gaat niet mee. Aanzetten kan bij ☰ > Accountinstellingen > 💾 Reservekopie.": "Your Home is not included. You can turn it on at ☰ > Account settings > 💾 Backup.",
  "Je Home ook meenemen": "Include your Home too", "✓ Je Home gaat mee vanaf de volgende kopie.": "✓ Your Home is included from the next copy on.",
  "✓ Vanaf de volgende kopie gaat je Home niet meer mee. In de kopieën hieronder kan hij nog zitten.": "✓ Your Home is no longer included from the next copy on. The copies below may still contain it.",
  "📱 Dit toestel laat de Home van je andere toestel zien. Dat andere toestel maakt de reservekopieën.": "📱 This device shows the Home from your other device. That other device makes the backups.",
  "Ik gebruik nu alleen dit toestel": "I only use this device now",
  "Dan zien je vrienden voortaan de Home van dit toestel, zonder de foto's van je andere toestel. En dit toestel maakt voortaan de reservekopieën. Klopt dat?": "Then your friends will see the Home of this device from now on, without the photos of your other device. And this device will make the backups from now on. Is that right?",
  "Gebruik je je andere toestel ook nog?": "Do you still use your other device?",
  "Ja, ik gebruik ze allebei": "Yes, I use both", "Nee, alleen dit toestel": "No, only this device",
  "Allebei: hier zie je een kopie van je Home. Veranderen doe je op je andere toestel, en je geomon blijven daar. Voor je vrienden verandert er niets.": "Both: here you see a copy of your Home. You change it on your other device, and your geomon stay there. Nothing changes for your friends.",
  "Alleen dit toestel: je vrienden zien voortaan de Home van dit toestel. Je foto's en muziek zet je er zelf weer op.": "Only this device: your friends will see the Home of this device from now on. You add your photos and music again yourself.",
  "je Home (widgets: {n}), met je naam en bio": "your Home (widgets: {n}), with your name and bio",
  "Prima": "Fine", "Uitzetten": "Turn off", "Meer uitleg": "Learn more",
  "✅ <b>Gelukt!</b> Je vindt het terug bij ☰ > Accountinstellingen > 💾 Reservekopie.": "✅ <b>Done!</b> You can find it at ☰ > Account settings > 💾 Backup.",
  "Uitgezet. Er gaat niets naar de server. Aanzetten kan bij ☰ > Accountinstellingen > 💾 Reservekopie.": "Turned off. Nothing goes to the server. You can turn it on at ☰ > Account settings > 💾 Backup.",
  "🔐 <b>Nog één ding.</b> Zonder herstelcode kun je de kopie op een nieuwe telefoon niet openen.": "🔐 <b>One more thing.</b> Without a recovery code you can't open the copy on a new phone.",
  "Later": "Later",
  "💾 <b>Er staat een reservekopie voor je klaar.</b> Wil je hem bekijken en terugzetten op dit toestel?": "💾 <b>There's a backup waiting for you.</b> Do you want to view it and restore it on this device?", "Nu niet": "Not now",
  "Elke dag vanzelf een kopie": "Make a copy every day", "Aan": "On", "Uit": "Off", "Nu een kopie maken": "Make a copy now", "Even kijken…": "Checking…", "Bezig…": "Working…",
  "Op de server": "On the server", "Nog geen kopie.": "No copy yet.", "Bekijken": "View", "Alle kopieën weggooien": "Delete all copies",
  "Alle kopieën op de server weggooien? Wat op je telefoon staat, blijft.": "Delete all copies on the server? What is on your phone stays.",
  "✓ De kopieën zijn weg.": "✓ The copies are gone.", "✓ Kopie gemaakt ({kb} kB).": "✓ Copy made ({kb} kB).",
  "Dit paste er niet bij: {wat}.": "This didn't fit: {wat}.", "Er is nog niets om te bewaren.": "There is nothing to save yet.",
  "⚠️ Je gegevens zijn te groot voor een kopie.": "⚠️ Your data is too big for a copy.",
  "⚠️ De kopie van vandaag is niet gemaakt: er mist opeens iets op dit toestel. Klopt dat, maak dan zelf een kopie. Anders kun je hieronder terugzetten.": "⚠️ Today's copy was not made: something is suddenly missing on this device. If that's right, make a copy yourself. Otherwise you can restore below.",
  "⚠️ De kopie van vandaag is niet gemaakt: een ander toestel van jou maakte een nieuwere kopie. Kies welke je wilt houden.": "⚠️ Today's copy was not made: another device of yours made a newer copy. Choose which one to keep.",
  "Er staat al een kopie op de server. Nieuwe telefoon? Zet die dan eerst terug. Toch doorgaan en een nieuwe kopie maken van dit toestel?": "There is already a copy on the server. New phone? Then restore that one first. Continue anyway and make a new copy of this device?",
  "⚠️ Op dit toestel staat je sleutel niet. Zet die eerst terug met je herstelcode of Face ID (inloggen > Herstel). Daarna kun je je kopie openen.": "⚠️ Your key isn't on this device. Restore it first with your recovery code or Face ID (log in > Recover). Then you can open your copy.",
  "⚠️ Je hebt nog geen herstelcode of Face ID-herstel. Zonder kun je de kopie op een nieuwe telefoon niet openen.": "⚠️ You don't have a recovery code or Face ID recovery yet. Without it you can't open the copy on a new phone.",
  "🔐 Herstelcode maken": "🔐 Make a recovery code", "Kopie van {tijd}": "Copy from {tijd}", "Hierin zit:": "It contains:",
  "Terugzetten vervangt wat er nu op dit toestel staat van de aangevinkte onderdelen. Dat kun je niet ongedaan maken.": "Restoring replaces what this device has now for the ticked parts. You can't undo this.",
  "Terugzetten": "Restore", "Terug": "Back", "✓ Teruggezet! Stekky gaat opnieuw open…": "✓ Restored! Reopening {app}…",
  "⚠️ Deze kopie is met een andere sleutel gemaakt en kan hier niet open.": "⚠️ This copy was made with a different key and can't be opened here.",
  "⚠️ Terugzetten lukte niet helemaal. Probeer het nog een keer.": "⚠️ Restoring didn't fully work. Try again.",
  "⚠️ Dit kan nog niet: de server is nog niet bijgewerkt.": "⚠️ Not possible yet: the server hasn't been updated.",
  "📴 Geen internet. Probeer het later opnieuw.": "📴 No internet. Try again later.", "Dit lukte niet. Probeer het later opnieuw.": "This didn't work. Try again later.",
  "{n} geomon": "{n} geomon", "eigen levels: {n}": "own levels: {n}", "je stad in Citera": "your Citera city", "potjes en voortgang": "saved games and progress", "Studio-spellen: {n}": "Studio games: {n}"
})
const T = (s, v) => (window.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))
function knop(tekst, soort) { const k = gewoneKnop(tekst, soort); if (soort === 'hoofd') { k.style.background = '#8b3fd1'; k.style.color = '#ffffff' } return k }
const NAAM = { geomon: n => T('{n} geomon', { n }), home: n => T('je Home (widgets: {n}), met je naam en bio', { n }), levels: n => T('eigen levels: {n}', { n }), citera: () => T('je stad in Citera'), voortgang: () => T('potjes en voortgang'), studio: n => T('Studio-spellen: {n}', { n }) }
const zonderAantal = { geomon: 'geomon', home: 'Home', levels: 'levels', citera: 'Citera', voortgang: 'potjes', studio: 'Studio' }
const noem = ids => ids.map(id => zonderAantal[id] || id).join(', ')
const tijd = t => new Date(t).toLocaleString(window.T?.locale || 'nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
function foutTekst(e) {
  const t = String(e?.message || e) + (e?.statusCode || '')
  if (/andere-sleutel/.test(t)) return T('⚠️ Deze kopie is met een andere sleutel gemaakt en kan hier niet open.')
  if (/bucket not found|row-level security/i.test(t)) return T('⚠️ Dit kan nog niet: de server is nog niet bijgewerkt.')
  if (navigator.onLine === false || /Failed to fetch|Load failed|network/i.test(t)) return T('📴 Geen internet. Probeer het later opnieuw.')
  return T('Dit lukte niet. Probeer het later opnieuw.')
}

// Het kaartje op Home. Eerst uitleg, met Prima en Uitzetten; pas daarna gaat er iets naar de server (reservekopie.js)
export async function toonKopieKaart(plek, supabase, uid) {
  if (!plek || !uid || document.getElementById('meldkaart') || document.getElementById('herstelkaart') || document.getElementById('kopiekaart')) return null
  const wat = await K.watOpHome(supabase, uid)
  if (!wat || document.visibilityState !== 'visible') return null
  const kaart = document.createElement('div'); kaart.id = 'kopiekaart'; kaart.setAttribute('role', 'note')
  kaart.style.cssText = 'margin:8px 0 4px;padding:14px;border-radius:14px;border:1px solid rgba(192,132,252,0.55);background:#2a1740;color:#f3e8ff;font-size:14px;line-height:1.5'
  const toon = (html, ...knoppen) => {
    const t = document.createElement('div'); t.innerHTML = html // vaste zinnen uit dit bestand, nooit iets van een gebruiker
    const rij = document.createElement('div'); rij.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px'
    for (const k of knoppen) { k.style.width = 'auto'; k.style.flex = '1 1 120px'; rij.append(k) }
    kaart.replaceChildren(t, rij)
  }
  const doe = (tekst, soort, id, fn) => { const k = knop(tekst, soort); k.id = id; if (!soort) k.style.color = '#f3e8ff'; k.onclick = fn; return k }
  const weg = () => kaart.remove()
  if (wat === 'terugzetten') {
    toon(T('💾 <b>Er staat een reservekopie voor je klaar.</b> Wil je hem bekijken en terugzetten op dit toestel?'),
      doe(T('Bekijken'), 'hoofd', 'kaartBekijk', () => { weg(); openReservekopie(supabase, uid) }), doe(T('Nu niet'), '', 'kaartNiet', weg))
  } else if (wat === 'home') { // 31 dec 2026: wie al een kopie had, zei daar ja op toen je Home er nog niet bij zat
    toon(T('<b>Je Home gaat voortaan ook mee in je reservekopie.</b> Je widgets met hun tekst, je naam en je bio. Zo krijg je je Home terug op een nieuwe telefoon of op je computer. Versleuteld: niemand anders kan hem lezen. Foto\'s, muziek en video gaan niet mee.'),
      doe(T('Prima'), 'hoofd', 'kaartPrima', () => {
        K.zetStand(uid, { home: true, tijd: 0, poging: 0 }) // meteen een kopie, dan kun je hem op je andere toestel ophalen
        K.vanzelf(supabase, uid).catch(e => console.warn('[reservekopie]', e))
        toon(T('✅ <b>Gelukt!</b> Je vindt het terug bij ☰ > Accountinstellingen > 💾 Reservekopie.')); setTimeout(weg, 5000)
      }),
      doe(T('Liever niet'), '', 'kaartUit', () => { K.zetStand(uid, { home: false }); toon(T('Je Home gaat niet mee. Aanzetten kan bij ☰ > Accountinstellingen > 💾 Reservekopie.')); setTimeout(weg, 6000) }),
      doe(T('Meer uitleg'), '', 'kaartMeer', () => { location.href = 'privacy.html#reservekopie' }))
    K.zetStand(uid, { homeGezien: Date.now() })
  } else {
    toon(T('<b>Je spellen en je Home zijn voortaan veilig.</b> Stekky bewaart elke dag een kopie op de server: je geomon, levels, Citera-stad en potjes, en je Home met je widgets, naam en bio. Versleuteld: niemand anders kan hem lezen. Foto\'s, muziek en video gaan niet mee.'),
      doe(T('Prima'), 'hoofd', 'kaartPrima', async () => {
        K.zetStand(uid, { aan: true, home: true })
        K.vanzelf(supabase, uid).catch(e => console.warn('[reservekopie]', e))
        if (await heeftHerstelAan(supabase, uid)) { toon(T('✅ <b>Gelukt!</b> Je vindt het terug bij ☰ > Accountinstellingen > 💾 Reservekopie.')); setTimeout(weg, 5000) }
        else toon(T('🔐 <b>Nog één ding.</b> Zonder herstelcode kun je de kopie op een nieuwe telefoon niet openen.'),
          doe(T('🔐 Herstelcode maken'), 'hoofd', 'kaartHerstel', () => { weg(); openNieuweHerstelcode(supabase, uid) }), doe(T('Later'), '', 'kaartLater', weg))
      }),
      doe(T('Uitzetten'), '', 'kaartUit', () => { K.zetStand(uid, { aan: false }); toon(T('Uitgezet. Er gaat niets naar de server. Aanzetten kan bij ☰ > Accountinstellingen > 💾 Reservekopie.')); setTimeout(weg, 6000) }),
      doe(T('Meer uitleg'), '', 'kaartMeer', () => { location.href = 'privacy.html#reservekopie' }))
    K.zetStand(uid, { gezien: Date.now(), homeGezien: Date.now() })
  }
  plek.appendChild(kaart)
  return kaart
}

// toonNieuwste: meteen de nieuwste kopie laten zien, met alleen je Home aangevinkt (en wat hier nog niet is). Zie leeghome.js.
export function openReservekopie(supabase, uid, { toonNieuwste = false } = {}) {
  if (!uid) return
  const v = maakVel('kopieScherm', T('💾 Reservekopie'))
  const vak = document.createElement('div'); v.kaart.append(vak); v.toon()
  const actief = () => vak.isConnected
  const zeg = (t, fout) => { v.status.textContent = t; v.status.style.color = fout ? '#fca5a5' : 'var(--text)' }
  let kopieen = []

  async function begin(melding, fout) {
    v.zetVast(false); zeg(T('Even kijken…'))
    if (!haalPrivateKeyOp(uid)) { vak.replaceChildren(alinea(T('⚠️ Op dit toestel staat je sleutel niet. Zet die eerst terug met je herstelcode of Face ID (inloggen > Herstel). Daarna kun je je kopie openen.'))); zeg(''); return }
    const stand = K.leesStand(uid)
    const wissel = knop(''); wissel.id = 'kopieWissel'; wissel.setAttribute('role', 'switch')
    const toonWissel = () => { const aan = K.leesStand(uid).aan !== false; wissel.textContent = T('Elke dag vanzelf een kopie') + ': ' + (aan ? T('Aan') : T('Uit')); wissel.setAttribute('aria-checked', String(aan)); wissel.style.background = aan ? '#8b3fd1' : 'rgba(255,255,255,0.08)' }
    if (!stand.gezien || !stand.homeGezien) K.zetStand(uid, { gezien: stand.gezien || Date.now(), homeGezien: stand.homeGezien || Date.now() }) // hier staat de uitleg ook
    toonWissel()
    // Je Home mee of niet: alleen op het toestel waar je Home echt staat
    const metHome = knop(''); metHome.id = 'kopieHome'; metHome.setAttribute('role', 'switch'); metHome.hidden = !deeltHome(localStorage, uid)
    const toonHome = () => { const aan = K.leesStand(uid).home !== false; metHome.textContent = T('Je Home ook meenemen') + ': ' + (aan ? T('Aan') : T('Uit')); metHome.setAttribute('aria-checked', String(aan)); metHome.style.background = aan ? '#8b3fd1' : 'rgba(255,255,255,0.08)' }
    toonHome()
    metHome.onclick = () => {
      const aan = K.leesStand(uid).home === false; K.zetStand(uid, { home: aan }); toonHome()
      zeg(aan ? T('✓ Je Home gaat mee vanaf de volgende kopie.') : T('✓ Vanaf de volgende kopie gaat je Home niet meer mee. In de kopieën hieronder kan hij nog zitten.'))
    }
    if (metHome.hidden) metHome.style.display = 'none'
    const nu = knop(T('Nu een kopie maken'), 'hoofd'); nu.id = 'kopieNu'
    const lijst = document.createElement('div'); lijst.id = 'kopieLijst'
    const waarschuwing = document.createElement('div')
    // Kijkt dit toestel mee met je andere toestel, dan maakt het zelf geen kopieën: anders zitten ze elkaar in de weg
    const volgt = volgtHome(localStorage, uid), enige = knop(T('Ik gebruik nu alleen dit toestel')); enige.id = 'kopieEnige'
    enige.onclick = () => {
      if (!confirm(T('Dan zien je vrienden voortaan de Home van dit toestel, zonder de foto\'s van je andere toestel. En dit toestel maakt voortaan de reservekopieën. Klopt dat?'))) return
      haalMerkjeWeg(localStorage, uid); begin()
    }
    vak.replaceChildren(alinea(T("Raak je je telefoon kwijt, dan krijg je hiermee je geomon, eigen levels, Citera-stad en potjes terug, en je Home met je widgets, naam en bio. Foto's, muziek en video gaan niet mee.")),
      alinea(T('🔒 De kopie wordt op je telefoon versleuteld. Stekky kan hem niet lezen. Hij is hoogstens 1 MB.')), waarschuwing,
      ...(volgt ? [alinea(T('📱 Dit toestel laat de Home van je andere toestel zien. Dat andere toestel maakt de reservekopieën.')), enige] : [wissel, metHome, nu]), lijst)
    if (stand.let === 'mist') waarschuwing.append(alinea(T('⚠️ De kopie van vandaag is niet gemaakt: er mist opeens iets op dit toestel. Klopt dat, maak dan zelf een kopie. Anders kun je hieronder terugzetten.')))
    if (stand.let === 'ander-toestel') waarschuwing.append(alinea(T('⚠️ De kopie van vandaag is niet gemaakt: een ander toestel van jou maakte een nieuwere kopie. Kies welke je wilt houden.')))
    if (stand.let === 'te-groot') waarschuwing.append(alinea(T('⚠️ Je gegevens zijn te groot voor een kopie.')))
    heeftHerstelAan(supabase, uid).then(aan => {
      if (aan || !actief()) return
      const k = knop(T('🔐 Herstelcode maken')); k.id = 'kopieHerstel'; k.onclick = () => { v.dicht(); openNieuweHerstelcode(supabase, uid) }
      waarschuwing.append(alinea(T('⚠️ Je hebt nog geen herstelcode of Face ID-herstel. Zonder kun je de kopie op een nieuwe telefoon niet openen.')), k)
    }).catch(() => {})
    wissel.onclick = async () => {
      if (K.leesStand(uid).aan !== false) { K.zetStand(uid, { aan: false }); toonWissel(); return }
      await maak(nu, true)
    }
    nu.onclick = () => maak(nu)
    if (!(await toonLijst(lijst))) return
    zeg(melding || '', fout)
    if (toonNieuwste && kopieen.length) { bekijk(kopieen[0], true); toonNieuwste = false }
  }

  async function toonLijst(lijst) {
    try { kopieen = await K.haalLijst(supabase, uid) } catch (e) { if (actief()) zeg(foutTekst(e), true); return false }
    const kop = document.createElement('h3'); kop.textContent = T('Op de server'); kop.style.cssText = 'font-size:15px;margin:16px 0 4px;color:var(--text)'
    if (!kopieen.length) { lijst.replaceChildren(kop, alinea(T('Nog geen kopie.'))); return true }
    const weg = knop(T('Alle kopieën weggooien')); weg.id = 'kopieWeg'
    weg.onclick = async () => {
      if (!confirm(T('Alle kopieën op de server weggooien? Wat op je telefoon staat, blijft.'))) return
      zetAan(weg, false)
      try { await K.gooiWeg(supabase, uid); K.zetStand(uid, { aan: false, som: null, server: null, telling: null, let: null }); begin(T('✓ De kopieën zijn weg.')) } catch (e) { zeg(foutTekst(e), true); zetAan(weg, true) }
    }
    lijst.replaceChildren(kop, ...kopieen.map(b => {
      const rij = document.createElement('div'); rij.className = 'kopie-rij'; rij.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:space-between'
      const t = document.createElement('span'); t.style.cssText = 'font-size:14px;line-height:1.4;color:var(--text)'; t.textContent = tijd(b.tijd) + ' · ' + Math.max(1, Math.round(b.maat / 1024)) + ' kB'
      const k = knop(T('Bekijken')); k.style.width = 'auto'; k.style.marginTop = '4px'; k.onclick = () => { zetAan(k, false); bekijk(b) }
      rij.append(t, k); return rij
    }), weg)
    return true
  }

  async function maak(k, zetAanDaarna) {
    // staat er een kopie die niet van dit toestel is, dan eerst vragen
    const s = K.leesStand(uid)
    if (kopieen.length && s.server !== kopieen[0].tijd && !confirm(T('Er staat al een kopie op de server. Nieuwe telefoon? Zet die dan eerst terug. Toch doorgaan en een nieuwe kopie maken van dit toestel?'))) return false
    zetAan(k, false); zeg(T('Bezig…'))
    try {
      const r = await K.maakKopie(supabase, uid)
      if (zetAanDaarna && r.uitslag === 'klaar') K.zetStand(uid, { aan: true })
      if (!actief()) return r.uitslag === 'klaar'
      if (r.uitslag === 'klaar') await begin(T('✓ Kopie gemaakt ({kb} kB).', { kb: Math.max(1, Math.round(r.maat / 1024)) }) + (r.niet.length ? ' ' + T('Dit paste er niet bij: {wat}.', { wat: noem(r.niet) }) : ''))
      else { zeg(r.uitslag === 'leeg' ? T('Er is nog niets om te bewaren.') : r.uitslag === 'te-groot' ? T('⚠️ Je gegevens zijn te groot voor een kopie.') : T('Dit lukte niet. Probeer het later opnieuw.'), true); zetAan(k, true) }
      return r.uitslag === 'klaar'
    } catch (e) { console.warn('[reservekopie]', e); if (actief()) { zeg(foutTekst(e), true); zetAan(k, true) } return false }
  }

  async function bekijk(b, alleenNieuw) {
    zeg(T('Bezig…'))
    let kopie
    try { kopie = await K.haalKopie(supabase, uid, b.plek) } catch (e) { console.warn('[reservekopie]', e); if (actief()) begin(foutTekst(e), true); return }
    if (!actief()) return
    // 31 dec 2026: een vinkje per onderdeel, zodat je op je computer alleen je Home kunt ophalen
    const hier = alleenNieuw ? (await K.verzamel(uid)).telling : {}
    const wat = document.createElement('ul'); wat.id = 'kopieInhoud'; wat.style.cssText = 'margin:0 0 12px;padding:0;list-style:none;font-size:15px;line-height:1.4;color:var(--text)'
    for (const g of K.GROEPEN) if (kopie.delen[g.id]) {
      const li = document.createElement('li'), l = document.createElement('label'), v = document.createElement('input'), t = document.createElement('span')
      l.style.cssText = 'display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer'
      v.type = 'checkbox'; v.value = g.id; v.checked = g.id === 'home' || !hier[g.id]; v.style.cssText = 'width:22px;height:22px;flex-shrink:0;accent-color:#8b3fd1'
      v.onchange = () => zetAan(ja, gekozen().length > 0)
      t.textContent = NAAM[g.id](kopie.telling?.[g.id] || 1); l.append(v, t); li.append(l); wat.append(li)
    }
    const gekozen = () => [...wat.querySelectorAll('input:checked')].map(v => v.value)
    const ja = knop(T('Terugzetten'), 'hoofd'), nee = knop(T('Terug')); ja.id = 'kopieTerugzetten'
    vak.replaceChildren(alinea(T('Kopie van {tijd}', { tijd: tijd(kopie.tijd) })), alinea(T('Hierin zit:')), wat, alinea(T('Terugzetten vervangt wat er nu op dit toestel staat van de aangevinkte onderdelen. Dat kun je niet ongedaan maken.')), ja, nee)
    zeg(''); nee.onclick = () => begin()
    ja.onclick = () => {
      const alleen = gekozen()
      if (!alleen.length) return
      // Je Home op een toestel waar hij nog niet stond: is dit je nieuwe telefoon, of heb je er twee?
      if (alleen.includes('home') && (isTweedeToestel(localStorage, uid) || !heeftHome(localStorage, uid))) vraagToestel(kopie, alleen)
      else zet(kopie, alleen, [ja, nee])
    }
  }

  function vraagToestel(kopie, alleen) {
    const kop = document.createElement('h3'); kop.textContent = T('Gebruik je je andere toestel ook nog?'); kop.style.cssText = 'font-size:16px;margin:0 0 10px;color:var(--text)'
    const beide = knop(T('Ja, ik gebruik ze allebei'), 'hoofd'), een = knop(T('Nee, alleen dit toestel')), terug = knop(T('Terug')); beide.id = 'kopieBeide'; een.id = 'kopieAlleen'
    vak.replaceChildren(kop, alinea(T('Allebei: hier zie je een kopie van je Home. Veranderen doe je op je andere toestel, en je geomon blijven daar. Voor je vrienden verandert er niets.')),
      alinea(T('Alleen dit toestel: je vrienden zien voortaan de Home van dit toestel. Je foto\'s en muziek zet je er zelf weer op.')), beide, een, terug)
    const knoppen = [beide, een, terug]
    // Geomon speel je op één plek: anders raak je iets kwijt of krijg je iets dubbel (zoals bij koppelregels.js)
    beide.onclick = () => zet(kopie, alleen.filter(id => id !== 'geomon'), knoppen, 'beide')
    een.onclick = () => zet(kopie, alleen, knoppen, 'alleen')
    terug.onclick = () => begin()
  }

  async function zet(kopie, alleen, knoppen, toestel) {
    for (const k of knoppen) zetAan(k, false)
    v.zetVast(true); zeg(T('Bezig…'))
    try {
      // Eerst het merkje erop, of pas na afloop eraf: zo gaat er nooit een halve Home naar je vrienden
      if (toestel === 'beide' && !laatVolgen(localStorage, uid)) throw new Error('opslag')
      await K.zetTerug(uid, kopie, { alleen })
      if (toestel === 'alleen') haalMerkjeWeg(localStorage, uid)
      K.zetStand(uid, { server: kopieen[0]?.tijd || null, homeVan: kopieen[0]?.tijd || null })
      // Home staat nog open met je oude geomon: die mag niets meer terugschrijven tot de pagina opnieuw geladen is
      Storage.prototype.setItem = () => {}
      zeg(T('✓ Teruggezet! Stekky gaat opnieuw open…'))
      setTimeout(() => location.reload(), 900)
    } catch (e) { console.warn('[reservekopie]', e); v.zetVast(false); for (const k of knoppen) zetAan(k, true); zeg(T('⚠️ Terugzetten lukte niet helemaal. Probeer het nog een keer.'), true) }
  }
  begin()
}
