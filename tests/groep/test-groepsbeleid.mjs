import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { beleid, geldigeRang, geldigeRolWijziging, bloedStatus } from '../../groep-beleid.js'
import { groepVerzoek, groepsFout } from '../../groep-verzoek.js'
import { bundel } from '../tools/groep-instellingen-bouw.mjs'
assert.equal(bloedStatus().versie,'0.0.30','De echte Blood-code moet geladen zijn')
const manifest=JSON.parse(readFileSync(new URL('../../blood/groups/build.json',import.meta.url)))
for (const [file, hash] of Object.entries(manifest.hashes)) {
  const raw=readFileSync(new URL('../../'+file,import.meta.url))
  assert.equal(createHash('sha256').update(file.endsWith('.wasm')?raw:raw.toString().replace(/\r\n/g,'\n')).digest('hex'),hash,file)
}
assert.equal(readFileSync(new URL('../../sql/groep-instellingen-herstel.sql',import.meta.url),'utf8').replace(/\r\n/g,'\n'),bundel(),'De zelfstandige migratie moet uit de bronmigraties volgen')
for (const rol of [undefined,'vreemde','beheerder','lid','lezer']) for (const gereed of [true,false])
for (const actief of [true,false]) for (const besloten of [true,false]) for (const coherent of [true,false])
for (let totaal=0;totaal<8;totaal++) for (let akkoord=0;akkoord<9;akkoord++) {
  const p=beleid({rol,gereed,actief,besloten,totaal,akkoord,coherent})
  assert.equal(Boolean(p&16),rol==='beheerder'&&gereed&&actief&&!besloten&&coherent&&totaal>0&&akkoord===totaal)
  assert.equal(Boolean(p&4),gereed&&['beheerder','lid'].includes(rol))
  assert.equal(Boolean(p&2),gereed&&rol==='beheerder')
}
for (const n of [-1,0,1,14,15,0.5,NaN,Infinity,2**32+1]) assert.equal(geldigeRang(n),Number.isInteger(n)&&n>=0&&n<=14)
assert(!geldigeRolWijziging('beheerder','beheerder','lezer',false))
assert(!geldigeRolWijziging('lid','lid','lezer',false))
assert(geldigeRolWijziging('beheerder','lid','lezer',false))
let calls=0
const retry=await groepVerzoek(()=>++calls<3?{error:{code:'NETWORK'}}:{data:42},{lezen:true,wacht:async()=>{}})
assert.equal(retry.data,42);assert.equal(calls,3)
calls=0
await groepVerzoek(()=>{calls++;return {error:{code:'NETWORK'}}},{wacht:async()=>{}})
assert.equal(calls,1,'Een write mag niet dubbel uitgevoerd worden')
calls=0
await groepVerzoek(()=>{calls++;return {error:{code:'PGRST202'}}},{lezen:true,wacht:async()=>{}})
assert.equal(calls,1,'Een ontbrekende migratie wordt niet blind opnieuw geprobeerd')
assert.equal((await groepVerzoek(()=>new Promise(()=>{}),{timeout:5})).error.code,'TIMEOUT')
assert.equal((await groepVerzoek(()=>{throw Error('offline')})).error.code,'NETWORK')
assert(!groepsFout({code:'PGRST205'}).includes('Laden lukte niet'))
console.log('groepsbeleid: echte Blood-WASM, eindige toestanden, artefact, veilige invoer, begrensde reads en enkelvoudige writes goed')
