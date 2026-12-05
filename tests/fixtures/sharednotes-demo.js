// Alleen voor de lokale preview/browsertest. Geen verzoeken aan de echte database of vrienden.
export const PERSONEN = {
  ik: 'aaaaaaaa-0000-4000-8000-000000000001', ankie: 'aaaaaaaa-0000-4000-8000-000000000002',
  jan: 'aaaaaaaa-0000-4000-8000-000000000003', supermarkt: 'bbbbbbbb-0000-4000-8000-000000000001',
  scrumboard: 'bbbbbbbb-0000-4000-8000-000000000002', bouwmarkt: 'bbbbbbbb-0000-4000-8000-000000000003',
}
const KEY = 'sharednotes-voorbeeld-v1'
const vrienden = [{ id: PERSONEN.ik, naam: 'Jij' }, { id: PERSONEN.ankie, naam: 'Ankie' }, { id: PERSONEN.jan, naam: 'Jan' }]
function begin() {
  const lijst = (thema, titel, teksten) => ({ id: PERSONEN[thema], eigenaar: PERSONEN.ik, titel, thema,
    versie: 0, deelnemers: vrienden.slice(0,2), verzoeken: [], regels: teksten.map((tekst,i) => ({ id: crypto.randomUUID(), tekst,
      afvinkbaar: i !== 4, klaar: i === 2, vervallen: i === 3 })) })
  return { aanvragen: [], lijsten: [
    lijst('supermarkt', 'Voor de hele week', ['Vers brood van de bakker', 'Tomaten, mozzarella en verse basilicum voor de pastasalade van zaterdag', 'Havermelk', 'Chips voor vanavond', 'Als de aardbeien mooi zijn: twee bakjes meenemen', 'Koffiebonen']),
    lijst('scrumboard', 'Samen aan Stekky', ['Nieuwe widget uitwerken', 'Mobiele weergave controleren met het hele team', 'Eerste ontwerp bespreken', 'Oude opzet gebruiken', 'Ideeën voor de volgende ronde verzamelen']),
    lijst('bouwmarkt', 'Werkplaats · zaterdag', ['Schuurpapier korrel 120 en 240', 'Houtlijm voor de eiken planken', 'Twee stevige hoekbeugels', 'Meetlint en potlood', 'Olie voor de afwerking']),
  ] }
}
export function maakVoorbeeldBackend(uid, storage = localStorage) {
  const fout = (code, message) => ({ data: null, error: { code, message } })
  return { async rpc(naam, p) {
    let data
    try { data = JSON.parse(storage.getItem(KEY) || 'null') } catch { data = null }
    data ||= begin()
    storage.setItem(KEY, JSON.stringify(data))
    const toegang = l => l.eigenaar === uid || l.deelnemers.some(m => m.id === uid)
    const snapshot = l => {
      const kopie = structuredClone(l)
      kopie.regels = kopie.regels.filter(r => !r.verwijderd_op || l.eigenaar === uid)
      kopie.verzoeken = (kopie.verzoeken || []).filter(v => v.gebruiker === uid || l.eigenaar === uid)
      return kopie
    }
    if (p.p_ik !== uid) return fout('42501','Authentication required')
    if (naam === 'sharednotes_overzicht') return { data: data.lijsten.filter(toegang).map(snapshot), error: null }
    if (naam === 'sharednotes_vrienden') return { data: vrienden.filter(p => p.id !== uid), error: null }
    if (naam === 'sharednotes_maken') {
      const bestaat = data.lijsten.find(l => l.id === p.p_id)
      if (bestaat) return { data: structuredClone(bestaat), error: null }
      const nieuw = { id: p.p_id, titel: p.p_titel, thema: p.p_thema, eigenaar: uid, versie: 0,
        regels: [], deelnemers: vrienden.filter(p => p.id === uid) }
      data.lijsten.unshift(nieuw); storage.setItem(KEY, JSON.stringify(data))
      return { data: structuredClone(nieuw), error: null }
    }
    const l = data.lijsten.find(l => l.id === p.p_lijst)
    if (!l || !toegang(l)) return fout('42501','Access denied')
    if (data.aanvragen.includes(p.p_aanvraag)) return { data: snapshot(l), error: null }
    if (p.p_versie !== l.versie) return fout('40001','List changed')
    const a = p.p_actie, i = l.regels.findIndex(r => r.id === a.id), r = l.regels[i]
    l.verzoeken ||= []
    if (a.soort === 'verzoeken') {
      if (l.eigenaar === uid) return fout('22023','Owner does not request')
      const doel = l.regels.find(regel => regel.id === a.regel)
      if (!doel || doel.verwijderd_op || !a.verzoek) return fout('40001','Item missing')
      if (!l.verzoeken.some(v => v.regel === doel.id && v.gebruiker === uid)) {
        l.verzoeken.push({ id: a.verzoek, regel: doel.id, gebruiker: uid,
          naam: vrienden.find(p => p.id === uid)?.naam, status: 'open', tijd: new Date().toISOString() })
      }
    } else if (a.soort === 'beslissen') {
      if (l.eigenaar !== uid) return fout('42501','Owner only')
      const v = l.verzoeken.find(v => v.id === a.verzoek && v.status === 'open')
      if (!v || typeof a.waarde !== 'boolean') return fout('40001','Request missing')
      v.status = a.waarde ? 'ja' : 'nee'
    } else if (a.soort === 'toevoegen') l.regels.push({ id:a.id, tekst:a.tekst, afvinkbaar:a.afvinkbaar, klaar:false, vervallen:false })
    else if (a.soort === 'delen') {
      if (l.eigenaar !== uid) return fout('42501','Owner only')
      l.deelnemers = vrienden.filter(p => p.id === uid || a.vrienden.includes(p.id))
    } else if (a.soort === 'lijst') {
      if (l.eigenaar !== uid || Object.hasOwn(a,'thema')) return fout('42501','Owner only; theme is fixed')
      l.titel = a.titel || l.titel
    }
    else if (!r) return fout('40001','Item missing')
    else if (r.verwijderd_op && !['herstellen','verbergen'].includes(a.soort)) return fout('40001','Item deleted')
    else if (a.soort === 'verplaatsen') {
      const richting = a.richting === 'omhoog' ? -1 : 1
      let j = i + richting
      while (j >= 0 && j < l.regels.length && l.regels[j].verwijderd_op) j += richting
      if (j >= 0 && j < l.regels.length) [l.regels[i], l.regels[j]] = [l.regels[j], l.regels[i]]
    } else if (a.soort === 'verwijderen') {
      if (l.eigenaar !== uid && !l.verzoeken.some(v => v.regel === r.id && v.gebruiker === uid && v.status === 'ja')) return fout('42501','Owner only')
      r.verwijderd_op = new Date().toISOString(); r.verwijderd_door = uid
      r.verwijderd_naam = vrienden.find(p => p.id === uid)?.naam
      r.beheerder_verborgen = l.eigenaar === uid
      l.verzoeken = l.verzoeken.filter(v => v.regel !== r.id)
    } else if (a.soort === 'herstellen' || a.soort === 'verbergen') {
      if (l.eigenaar !== uid) return fout('42501','Owner only')
      if (!r.verwijderd_op) return fout('22023','Item is not deleted')
      if (a.soort === 'herstellen') {
        r.verwijderd_op = null; r.verwijderd_door = null; r.verwijderd_naam = null; r.beheerder_verborgen = false
        l.verzoeken = l.verzoeken.filter(v => v.regel !== r.id)
      } else r.beheerder_verborgen = a.waarde
    }
    else if (a.soort === 'tekst') r.tekst = a.tekst
    else if (a.soort === 'klaar') { r.klaar=a.waarde; if (r.klaar) r.vervallen=false }
    else if (a.soort === 'vervallen') { r.vervallen=a.waarde; if (r.vervallen) r.klaar=false }
    else if (a.soort === 'afvinkbaar') { r.afvinkbaar=a.waarde; if (!r.afvinkbaar) r.klaar=false }
    else return fout('22023','Invalid action')
    l.versie++; data.aanvragen.push(p.p_aanvraag); storage.setItem(KEY, JSON.stringify(data))
    return { data: snapshot(l), error: null }
  } }
}
