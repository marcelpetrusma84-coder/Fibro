import assert from 'node:assert/strict'
import { maakBeslotenGroep } from '../../groep-besloten.js'
class Element {
  constructor() { this.children=[]; this.listeners={}; this.attrs={}; this.style={}; this.hidden=false; this.disabled=false; this.classList={toggle(){}} }
  replaceChildren(...v) { this.children=v }
  append(...v) { this.children.push(...v) }
  setAttribute(k,v) { this.attrs[k]=v }
  addEventListener(k,f) { this.listeners[k]=f }
  async click() { if (!this.disabled) await this.listeners.click?.() }
}
const ids=new Map(), root={body:new Element(), getElementById(id){ if(!ids.has(id))ids.set(id,new Element());return ids.get(id) },createElement:()=>new Element(),createElementNS:()=>new Element()}
const prev=globalThis.document; globalThis.document=root
try {
 const leden=[{id:'a',naam:'Ankie',rol:'beheerder'},{id:'b',naam:'Bram',rol:'lezer'}]
 const basis={aantal:2,leden_ids:['a','b'],ronde_id:'ronde1'}
 let staat={...basis,actief:false,besloten:false,stemmen:[]}, owner=true, ik='a', acties=[], berichten=[]
 const rpc=async(naam,args)=>{
  acties.push([naam,args]);
  if(naam==='groep_besloten_start')staat={...basis,actief:true,besloten:false,gestart_op:'ronde1',stemmen:[]}
  if(naam==='groep_besloten_stem_ronde')staat={...staat,stemmen:[{user_id:ik,akkoord:args.p_akkoord}]}
  if(naam==='groep_besloten_finaliseer_ronde')staat={...staat,actief:false,besloten:true}
  return {data:staat}
 }
 const ui=maakBeslotenGroep({rpc,context:()=>({groepId:'g',leden,owner,ik}),naamVan:l=>l.naam,meld:t=>berichten.push(t),wijziging(){},root,T:(s,v={})=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k])})
 await ui.laad(); assert.equal(root.getElementById('beslotenStart').hidden,false)
 await root.getElementById('beslotenStart').click()
 assert.equal(root.getElementById('beslotenPrompt').hidden,false)
 assert.equal(root.getElementById('beslotenFinalize').disabled,true)
 const partjes=root.getElementById('beslotenPromptRad').children[0].children.filter(x=>(x.attrs.class||'').includes('besloten-deel'))
 assert.ok(partjes[0].listeners.click); assert.ok(!partjes[1].listeners.click,'Een ander zijn partje mag niet aanklikbaar zijn')
 await root.getElementById('beslotenPromptAkkoord').click()
 assert.deepEqual(acties.at(-1),['groep_besloten_stem_ronde',{p_groep:'g',p_akkoord:true,p_ronde:'ronde1'}])
 assert.equal(root.getElementById('beslotenPrompt').hidden,true)
 assert.equal(root.getElementById('beslotenFinalize').disabled,true)
 staat={...staat,stemmen:[{user_id:'a',akkoord:true},{user_id:'b',akkoord:true},{user_id:'vreemde',akkoord:true}]}
 await ui.laad(); assert.equal(root.getElementById('beslotenFinalize').disabled,false)
 await root.getElementById('beslotenFinalize').click(); assert.equal(root.getElementById('beslotenFrame').hidden,false)
 owner=false; ik='b'; await ui.laad(); assert.equal(root.getElementById('beslotenStart').hidden,true);assert.equal(root.getElementById('beslotenFinalize').hidden,true)
 ui.stop(); assert.equal(berichten.length,0)
 console.log('besloten-groep: eigen stem, unanimiteit, owneracties en eindstatus gecontroleerd')
} finally { globalThis.document=prev }
