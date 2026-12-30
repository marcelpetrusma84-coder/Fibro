// sleutelbewaren.js - je chatsleutel en je herstelcode nooit kwijtraken door haperend internet (30 dec 2026, na de
// controle van dusty van Tweakers).
//
// In gewone woorden: met je chatsleutel lees je je berichten. Op de server staat alleen het openbare deel. Lukte het
// inloggen maar half, dan dacht Stekky soms "er is nog geen sleutel" en maakte een nieuwe. Dan was de oude weg, en waren
// je oude berichten niet meer te lezen. En een herstelcode kwam in beeld zonder te kijken of hij wel bewaard was.
// De regels hier:
//   - weten we niet zeker of er al een sleutel is, dan doen we niets (de volgende keer inloggen weer proberen);
//   - staat er een sleutel op dit toestel, dan gooien we die nooit weg: we zetten zijn openbare deel op de server;
//   - een nieuwe sleutel gaat alleen naar de server als daar nog echt niets staat;
//   - een herstelcode krijg je pas te zien als hij bewaard is.
//
//   zorgVoorSleutel(supabase, uid)  -> 'compleet' | 'mist' (niet op dit toestel) | 'nieuw' | 'aangevuld' | 'onbekend'
//   maakEnBewaarHerstelcode(supabase, uid, privateKeyB64) -> de code, of een fout als het bewaren niet lukte
// Test: tests/security/test-sleutelbewaren.mjs en tests/tools/proef535.py
import { genereerKeypair, slaPrivateKeyOp, haalPrivateKeyOp, wisPrivateKey, eigenPubliekeSleutel, versleutelPrivateKey, maakHerstelSleutel } from './crypto.js?v=183'

const WACHT = [500, 1500]      // na een fout nog twee keer proberen
const HOOGUIT = 8000           // nooit langer wachten op een antwoord (dan is het 'onbekend')
const slaap = ms => new Promise(r => setTimeout(r, ms))
const opTijd = belofte => Promise.race([belofte, slaap(HOOGUIT).then(() => ({ data: null, error: new Error('te lang') }))])

// Vraag of bewaar iets; na een fout nog een paar keer. Geeft altijd { data, error }.
async function probeer(vraag, wacht = WACHT) {
  let uit = null
  for (let i = 0; i <= wacht.length; i++) {
    if (i) await slaap(wacht[i - 1])
    try { uit = await opTijd(vraag()) } catch (e) { uit = { data: null, error: e } }
    if (uit && !uit.error) return uit
  }
  return uit
}

const haalPubliek = (supabase, uid, wacht) => probeer(() => supabase.from('profiles').select('public_key').eq('id', uid).maybeSingle(), wacht)

export async function zorgVoorSleutel(supabase, uid, { wacht = WACHT } = {}) {
  try {
    const lokaal = haalPrivateKeyOp(uid)
    const { data, error } = await haalPubliek(supabase, uid, wacht)
    // Een fout, of geen rij: dan weten we het niet. (Geen rij kan ook een verlopen inlog zijn.)
    if (error || !data) { console.warn('[sleutel] profiel niet kunnen lezen, niets veranderd'); return 'onbekend' }
    if (data.public_key) return lokaal ? 'compleet' : 'mist'

    // Op de server staat nog geen openbare sleutel
    let publiek, nieuw = false
    if (lokaal) publiek = await eigenPubliekeSleutel(lokaal)
    else {
      const paar = await genereerKeypair()
      slaPrivateKeyOp(uid, paar.privateKeyB64) // eerst op dit toestel: lukt dat niet, dan gaat er ook niets naar de server
      publiek = paar.publicKeyB64; nieuw = true
    }
    // Alleen als er nog steeds niets staat (een ander toestel kan net eerder geweest zijn)
    const gezet = await probeer(() => supabase.from('profiles').update({ public_key: publiek }).eq('id', uid).is('public_key', null).select('id'), wacht)
    if (gezet.error) return 'onbekend' // misschien toch aangekomen: de sleutel blijft op dit toestel, volgende keer verder
    if (Array.isArray(gezet.data) && gezet.data.length) return nieuw ? 'nieuw' : 'aangevuld'
    const nu = await haalPubliek(supabase, uid, wacht)
    if (nu.error || !nu.data || !nu.data.public_key) return 'onbekend'
    if (nu.data.public_key === publiek) return nieuw ? 'nieuw' : 'aangevuld' // de eerste poging was toch aangekomen
    if (nieuw) { wisPrivateKey(uid); return 'mist' }
    return 'onbekend'
  } catch (e) {
    console.error('[sleutel] controleren mislukt', e)
    return 'onbekend'
  }
}

export async function maakEnBewaarHerstelcode(supabase, uid, privateKeyB64, { wacht = WACHT } = {}) {
  const code = maakHerstelSleutel()
  const blob = await versleutelPrivateKey(privateKeyB64, code)
  const { error } = await probeer(() => supabase.from('sleutel_kluis').upsert({ user_id: uid, blob }), wacht)
  if (error) throw Object.assign(new Error('herstelcode niet bewaard'), { code: 'niet-bewaard', oorzaak: error })
  return code
}
