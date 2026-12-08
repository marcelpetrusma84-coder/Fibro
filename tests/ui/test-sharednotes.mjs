import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const bron = await readFile(new URL('../../sharednotes-data.js', import.meta.url), 'utf8')
const { maakSharedNotesClient, SHAREDNOTES_THEMAS } = await import('data:text/javascript;base64,' + Buffer.from(bron).toString('base64'))
assert.deepEqual(SHAREDNOTES_THEMAS, ['supermarkt', 'scrumboard', 'bouwmarkt'])
const uid = 'aaaaaaaa-0000-4000-8000-000000000001'
const lijst = { id: 'bbbbbbbb-0000-4000-8000-000000000001', versie: 7 }
const calls = []
let antwoord = { data: [], error: null }
const client = maakSharedNotesClient({ async rpc(naam, args) { calls.push({ naam, args: structuredClone(args) }); return antwoord } }, uid)
await client.laad(); await client.vrienden()
assert.equal(calls[0].naam, 'sharednotes_overzicht')
assert.equal(calls[1].naam, 'sharednotes_vrienden')
for (const call of calls) assert.equal(call.args.p_ik, uid)

// Een onbekende netwerkuitkomst mag een rij of verschuiving bij opnieuw proberen niet verdubbelen.
antwoord = { data: null, error: { message: 'network unavailable' } }
await assert.rejects(() => client.wijzig(lijst, { soort: 'verplaatsen', id: 'item', richting: 'omlaag' }))
assert.equal(client.heeftOnzekereWijziging(), true)
const origineel = calls.at(-1)
assert.equal(origineel.args.p_versie, 7)
assert.match(origineel.args.p_aanvraag, /^[0-9a-f-]{36}$/)
const aantal = calls.length
await assert.rejects(() => client.maak('Nog een lijst', 'supermarkt'))
assert.equal(calls.length, aantal, 'geen tweede mutatie zolang de eerste onzeker is')
antwoord = { data: { ...lijst, versie: 8 }, error: null }
assert.equal((await client.opnieuw()).versie, 8)
assert.deepEqual(calls.at(-1), origineel, 'precies dezelfde aanvraag, versie en actie hergebruiken')
assert.equal(client.heeftOnzekereWijziging(), false)

// Een afgewezen stale write wordt niet automatisch op een nieuwe stand toegepast.
antwoord = { data: null, error: { code: '40001', message: 'List changed' } }
await assert.rejects(() => client.wijzig(lijst, { soort: 'tekst', id: 'item', tekst: 'oude tekst' }))
assert.equal(client.heeftOnzekereWijziging(), false)
assert.equal(await client.opnieuw(), null)
antwoord = { data: null, error: { code: '42501', message: 'Access denied' } }
await assert.rejects(() => client.wijzig(lijst, { soort: 'delen', vrienden: [] }))
assert.equal(client.heeftOnzekereWijziging(), false)

// Ook lijstaanmaak houdt bij een verloren antwoord dezelfde id vast.
antwoord = { data: null, error: { message: 'connection closed' } }
await assert.rejects(() => client.maak('Boodschappen', 'supermarkt'))
const aanmaak = calls.at(-1)
antwoord = { data: { id: aanmaak.args.p_id }, error: null }
await client.opnieuw()
assert.deepEqual(calls.at(-1), aanmaak)
assert.throws(() => maakSharedNotesClient({}, uid))
assert.throws(() => maakSharedNotesClient({ rpc() {} }, ''))
// De preview gebruikt dezelfde acties: controleer vooral de grens tussen beheerder en deelnemer.
const demoBron = await readFile(new URL('../fixtures/sharednotes-demo.js', import.meta.url), 'utf8')
const { maakVoorbeeldBackend, PERSONEN } = await import('data:text/javascript;base64,' + Buffer.from(demoBron).toString('base64'))
let opslag
const storage = { getItem: () => opslag, setItem: (_, waarde) => { opslag = waarde } }
const eigenaar = maakSharedNotesClient(maakVoorbeeldBackend(PERSONEN.ik, storage), PERSONEN.ik)
const deelnemer = maakSharedNotesClient(maakVoorbeeldBackend(PERSONEN.ankie, storage), PERSONEN.ankie)
let lijstNu = (await deelnemer.laad()).find(l => l.id === PERSONEN.supermarkt)
const weg = lijstNu.regels[1]
// Een deelnemer mag niet zelf verwijderen: eerst toestemming vragen aan de beheerder.
await assert.rejects(() => deelnemer.wijzig(lijstNu, { soort: 'verwijderen', id: weg.id }), e => e.code === '42501')
const verzoek = crypto.randomUUID()
lijstNu = await deelnemer.wijzig(lijstNu, { soort: 'verzoeken', regel: weg.id, verzoek })
assert.equal(lijstNu.verzoeken.length, 1, 'deelnemer ziet zijn eigen verzoek')
assert.equal(lijstNu.verzoeken[0].status, 'open')
const beheerderNu = (await eigenaar.laad()).find(l => l.id === PERSONEN.supermarkt)
assert.equal(beheerderNu.verzoeken.length, 1, 'beheerder krijgt het verzoek')
assert.equal(beheerderNu.verzoeken[0].naam, 'Ankie')
await assert.rejects(() => eigenaar.wijzig(beheerderNu, { soort: 'verzoeken', regel: weg.id, verzoek: crypto.randomUUID() }), e => e.code === '22023')
// De beheerder geeft toestemming; pas daarna mag de deelnemer verwijderen.
let beheerderLijst = await eigenaar.wijzig(beheerderNu, { soort: 'beslissen', verzoek, waarde: true })
assert.equal(beheerderLijst.verzoeken[0].status, 'ja')
lijstNu = (await deelnemer.laad()).find(l => l.id === PERSONEN.supermarkt)
assert.equal(lijstNu.verzoeken[0].status, 'ja', 'deelnemer leest permission granted')
lijstNu = await deelnemer.wijzig(lijstNu, { soort: 'verwijderen', id: weg.id })
assert.equal(lijstNu.regels.length, 5, 'verwijderde tekst ontbreekt in het antwoord voor de deelnemer')
assert.equal(JSON.stringify(await deelnemer.laad()).includes(weg.id), false)
await assert.rejects(() => deelnemer.wijzig(lijstNu, { soort: 'herstellen', id: weg.id }), e => e.code === '42501')
await assert.rejects(() => deelnemer.wijzig(lijstNu, { soort: 'verbergen', id: weg.id, waarde: true }), e => e.code === '42501')
// Een geweigerd verzoek laat de regel staan.
const blijft = lijstNu.regels.find(r => r.id !== weg.id)
const verzoek2 = crypto.randomUUID()
lijstNu = await deelnemer.wijzig(lijstNu, { soort: 'verzoeken', regel: blijft.id, verzoek: verzoek2 })
beheerderLijst = (await eigenaar.laad()).find(l => l.id === PERSONEN.supermarkt)
beheerderLijst = await eigenaar.wijzig(beheerderLijst, { soort: 'beslissen', verzoek: verzoek2, waarde: false })
assert.equal(beheerderLijst.verzoeken.find(v => v.id === verzoek2).status, 'nee')
lijstNu = (await deelnemer.laad()).find(l => l.id === PERSONEN.supermarkt)
assert.equal(lijstNu.verzoeken.find(v => v.id === verzoek2).status, 'nee', 'deelnemer leest permission denied')
await assert.rejects(() => deelnemer.wijzig(lijstNu, { soort: 'verwijderen', id: blijft.id }), e => e.code === '42501')
lijstNu = (await eigenaar.laad()).find(l => l.id === PERSONEN.supermarkt)
assert.equal(lijstNu.regels.find(r => r.id === weg.id).verwijderd_naam, 'Ankie')
assert.equal(lijstNu.regels.find(r => r.id === weg.id).beheerder_verborgen, false)
lijstNu = await eigenaar.wijzig(lijstNu, { soort: 'verbergen', id: weg.id, waarde: true })
assert.equal(lijstNu.regels.find(r => r.id === weg.id).beheerder_verborgen, true)
lijstNu = await eigenaar.wijzig(lijstNu, { soort: 'herstellen', id: weg.id })
assert.equal(lijstNu.regels.find(r => r.id === weg.id).verwijderd_op, null)
assert.equal((await deelnemer.laad()).find(l => l.id === PERSONEN.supermarkt).regels.length, 6)
lijstNu = await eigenaar.wijzig(lijstNu, { soort: 'verwijderen', id: weg.id })
assert.equal(lijstNu.regels.find(r => r.id === weg.id).beheerder_verborgen, true, 'eigen verwijdering meteen verborgen')
console.log('PASS SharedNotes: accountcontrole, herhaalbare mutaties en aanmaak, geen overschrijving na een conflict of toegangsweigering.')
console.log('PASS SharedNotes: verwijderaar zichtbaar voor beheerder, verbergen en herstellen, geen historie of beheerrechten voor deelnemers.')
