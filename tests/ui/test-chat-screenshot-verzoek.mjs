import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maakScreenshotVerzoek,SCREENSHOT_EVENT} from '../../chat-screenshot-verzoek.js'
const handlers=new Map(), presence=new Map(), paginas=new Map(),queue=[],history=[]
let offline=false, nr=0
function maak(ik){
 return maakScreenshotVerzoek({
  maakId:()=>ik+'-'+(++nr),
  stuurNaar:async(id,event,data)=>{assert.equal(event,SCREENSHOT_EVENT);if(offline)return 'niet-open';queue.push({id,van:ik,data});history.push({id,van:ik,data});return 'ok'},
  opBericht:(e,fn)=>{handlers.set(ik,fn);return()=>handlers.delete(ik)},
  opOnline:fn=>{presence.set(ik,fn);return()=>presence.delete(ik)},
  opNieuwePagina:fn=>{paginas.set(ik,fn);return()=>paginas.delete(ik)}
 })
}
function flush(){let guard=0;while(queue.length){assert.ok(++guard<100,'geen eindeloze synchronisatielus');const m=queue.shift();handlers.get(m.id)?.(m.data,m.van)}}
const a=maak('a'),b=maak('b')
a.kiesGesprek('b');b.kiesGesprek('a');flush()
assert.equal(a.info().eigen,false);assert.equal(b.info().ander,false)
a.zet(true);flush()
assert.equal(a.info().eigen,true);assert.equal(a.info().bezorgd,true)
assert.equal(b.info().ander,true);assert.equal(b.info().eigen,false,'verzoek van vriend verandert nooit jouw eigen schakelaar')
b.zet(true);flush();a.zet(false);flush()
assert.equal(a.info().ander,true);assert.equal(a.info().eigen,false)
assert.equal(b.info().ander,false);assert.equal(b.info().eigen,true,'ieder kan zijn eigen verzoek intrekken')
a.zet(true);const token=a.info().token;a.zet(false)
handlers.get('a')({type:'ontvangen',token},'b');assert.equal(a.info().bezorgd,false,'oude bevestiging bevestigt geen nieuwere wijziging')
flush();assert.equal(a.info().bezorgd,true)
offline=true;a.zet(true);assert.equal(a.info().bezorgd,false)
offline=false;presence.get('a')({id:'b',online:true});flush()
assert.equal(a.info().bezorgd,true);assert.equal(b.info().ander,true,'opnieuw verbinden deelt het verzoek opnieuw')
a.kiesGesprek('c');flush()
assert.equal(a.info().eigen,false);assert.equal(a.info().ander,false)
a.zet(true);flush();assert.equal(a.info().bezorgd,false,'verstuurd zonder ondersteunende andere app is geen bevestiging')
a.kiesGesprek('b');flush();assert.equal(a.info().eigen,true);assert.equal(a.info().ander,true)
for(const data of [null,[],{type:'stand',aan:'false',token:'x'},{type:'ontvangen',token:'onbekend'},{type:'stand',aan:false,token:'x'.repeat(101)}])handlers.get('a')(data,'b')
assert.equal(a.info().ander,true,'ongeldige signalen veranderen de stand niet')
paginas.get('a')('b');flush();assert.equal(a.info().bezorgd,true)
a.kiesGesprek(null);flush();assert.equal(a.info().gesprek,null)
a.stop();b.stop();assert.equal(handlers.size,0);assert.equal(presence.size,0);assert.equal(paginas.size,0)
const html=readFileSync(new URL('../../chat.html',import.meta.url),'utf8')
assert.match(html,/id="chatPrivacyKnop"[^\n]*<\/button>\s*<button[^>]*id="screenshotVerzoekKnop"/)
assert.match(html,/Screenshots worden niet technisch geblokkeerd/)
assert.doesNotMatch(html,/Screenshot geblokkeerd|Screenshot toestemming|screenshotAllowed/,'geen fictieve blokkade of lokale toestemming als beveiliging presenteren')
assert.match(html,/screenshotVerzoek\.kiesGesprek\(vriendId\)/)
assert.ok(history.every(m=>!('tekst' in m.data)),'geen chatinhoud in het privacykanaal')
console.log('Screenshotprivacyverzoek: twee deelnemers, aparte eigen voorkeur, ontvangst, offline/herverbinden, oude signalen en eerlijke uitleg: OK')
