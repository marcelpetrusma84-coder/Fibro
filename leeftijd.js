// leeftijd.js (v1, 28 nov 2026, Marcel) - ben je 18 of ouder? Voor alles met casino-tokens.
//
// In gewone woorden: je geboortejaar staat in je account (ingevuld bij het aanmelden). Net als bij de minimumleeftijd
// van 16 telt alleen het jaar: dit jaar min je geboortejaar is 18 of meer = volwassen. Onder de 18 zie je de
// casino-widget niet en speel je de casinospellen zonder tokens. De server controleert het nog een keer
// (sql/casino-volwassen.sql), dus wie hier iets aan verandert, krijgt toch geen tokens.
//
//   geboortejaar({ storage })        het jaar uit je inlog op dit toestel, of null
//   isVolwassenJaar(jaar, nuJaar)    true / false
//   benIkVolwassen({ storage, nu })  true, false, of null als het niet bekend is (niet ingelogd)
// 31 dec 2026: alleen je eigen leeftijd telt. Van een ander kom je hier nooit iets te weten (dusty van Tweakers).
export const VOLWASSEN = 18

export function geboortejaar({ storage } = {}) {
  if (storage === undefined) { try { storage = globalThis.localStorage } catch (e) { storage = null } }
  try {
    for (let i = 0; i < (storage?.length || 0); i++) {
      const k = storage.key(i)
      if (!k || !k.startsWith('sb-') || !k.endsWith('-auth-token')) continue
      const j = JSON.parse(storage.getItem(k))?.user?.user_metadata?.geboortejaar
      const n = Number(j)
      if (Number.isInteger(n) && n >= 1900 && n <= 2100) return n
    }
  } catch (e) {}
  return null
}

export const isVolwassenJaar = (jaar, nuJaar = new Date().getFullYear()) =>
  Number.isInteger(jaar) && Number.isInteger(nuJaar) && nuJaar - jaar >= VOLWASSEN

export function benIkVolwassen({ storage, nu = () => Date.now() } = {}) {
  const j = geboortejaar({ storage })
  return j === null ? null : isVolwassenJaar(j, new Date(nu()).getFullYear())
}
