// Bounded reads may retry transient failures; writes never retry automatically.
const SCHEMA = new Set(['42703', '42P01', 'PGRST202', 'PGRST204', 'PGRST205'])
if (globalThis.window) window.FIBRO_EN = Object.assign(window.FIBRO_EN || {}, {
  "De serverupdate voor groepsinstellingen ontbreekt. De Owner kan de update laten uitvoeren.": "The group settings server update is missing. The Owner can arrange the update.",
  "Je hebt geen toestemming voor deze wijziging. De groepsgegevens worden vernieuwd.": "You do not have permission to make this change. The group details are being refreshed.",
  "De groep of akkoordronde is veranderd. Bekijk de vernieuwde gegevens en probeer opnieuw.": "The group or approval round has changed. Check the refreshed details and try again.",
  "De verbinding is onderbroken. Je gegevens blijven staan. Probeer opnieuw zodra je verbinding hebt.": "The connection was interrupted. Your details are kept. Try again when you are connected.",
  "Je kunt de groepsinstellingen bekijken. Alleen de Owner kan ze wijzigen.": "You can view the group settings. Only the Owner can change them.",
  "Wacht tot de groepsgegevens zijn vernieuwd.": "Wait until the group details have been refreshed.",
  "Vrienden konden niet worden geladen. Controleer je verbinding en probeer opnieuw.": "Friends could not be loaded. Check your connection and try again.",
})
export const ontbrekendeGroepsUpdate = error => SCHEMA.has(error?.code)
export async function groepVerzoek(doe, { lezen = false, timeout = 8000, wacht = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  for (let poging = 0; ; poging++) {
    const abort = new AbortController()
    let timer
    let antwoord
    try {
      antwoord = await Promise.race([
        Promise.resolve().then(() => doe(abort.signal)),
        new Promise(resolve => { timer = setTimeout(() => { abort.abort(); resolve({ error: { code: 'TIMEOUT', message: 'request timeout' } }) }, timeout) }),
      ])
      antwoord ??= { error: { code: 'EMPTY', message: 'empty response' } }
    } catch (error) { antwoord = { error: { code: error.code || 'NETWORK', message: error.message } } }
    finally { clearTimeout(timer) }
    const code = antwoord.error ? (antwoord.error.code || 'NETWORK') : null
    const tijdelijk = code && !ontbrekendeGroepsUpdate(antwoord.error) && !['42501', '22023', '28000', 'PGRST301'].includes(code)
    if (!lezen || !tijdelijk || poging >= 2) return antwoord
    await wacht(250 * (poging + 1))
  }
}
export function groepsFout(error, T = s => s) {
  if (ontbrekendeGroepsUpdate(error)) return T('De serverupdate voor groepsinstellingen ontbreekt. De Owner kan de update laten uitvoeren.')
  if (error?.code === '42501') return T('Je hebt geen toestemming voor deze wijziging. De groepsgegevens worden vernieuwd.')
  if (error?.code === '22023') return T('De groep of akkoordronde is veranderd. Bekijk de vernieuwde gegevens en probeer opnieuw.')
  return T('De verbinding is onderbroken. Je gegevens blijven staan. Probeer opnieuw zodra je verbinding hebt.')
}
