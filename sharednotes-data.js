// SharedNotes: serverbewaring, versiecontrole en veilig opnieuw proberen na een netwerkfout.
// Alle inhoud en deelnemers komen van RPC's die zelf de toegangsrechten controleren.
export const SHAREDNOTES_THEMAS = ['supermarkt', 'scrumboard', 'bouwmarkt']

export function maakSharedNotesClient(supabase, uid) {
  if (!supabase?.rpc || !uid) throw new Error('Aanmelden is nodig voor SharedNotes.')
  let mislukt = null

  async function vraag(naam, args) {
    const { data, error } = await supabase.rpc(naam, { ...args, p_ik: uid })
    if (error) throw error
    return data
  }
  async function schrijf(naam, args) {
    if (mislukt) throw new Error('Probeer eerst de vorige wijziging opnieuw.')
    try { return await vraag(naam, args) }
    catch (e) {
      // SQL-fouten zijn definitief geweigerd. Alleen een onzekere netwerkuitkomst krijgt dezelfde aanvraag terug.
      if (!/^(22|23|40|42|53|54|P0)/.test(e.code || '')) mislukt = { naam, args }
      throw e
    }
  }
  return {
    laad: () => vraag('sharednotes_overzicht', {}),
    vrienden: () => vraag('sharednotes_vrienden', {}),
    maak: (titel, thema) => schrijf('sharednotes_maken', { p_id: crypto.randomUUID(), p_titel: titel, p_thema: thema }),
    wijzig: (lijst, actie) => schrijf('sharednotes_wijzigen', {
      p_lijst: lijst.id, p_versie: lijst.versie, p_aanvraag: crypto.randomUUID(), p_actie: actie,
    }),
    heeftOnzekereWijziging: () => Boolean(mislukt),
    async opnieuw() {
      if (!mislukt) return null
      const { naam, args } = mislukt
      try {
        const data = await vraag(naam, args)
        mislukt = null
        return data
      } catch (e) {
        if (/^(22|23|40|42|53|54|P0)/.test(e.code || '')) mislukt = null
        throw e
      }
    },
  }
}
