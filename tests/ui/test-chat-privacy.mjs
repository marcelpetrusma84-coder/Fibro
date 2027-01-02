import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { maakChatPrivacy } from '../../chat-privacy.js'
import { leesApp } from '../tools/chatcode.mjs'
class Element {
  constructor(rect = {}) { this.dataset={}; this.style={}; this.attrs=new Map(); this.events=new Map();this.children=[];this.hidden=false;this.inert=false;this.className='';this.rect={left:0,right:480,top:0,bottom:40,width:480,height:40,...rect};this.classList={contains:c=>this.className.split(' ').includes(c)} }
  getBoundingClientRect(){return this.rect}
  get childNodes(){return this.children}
  setAttribute(k,v){this.attrs.set(k,String(v))}
  addEventListener(k,f){const a=this.events.get(k)||[];a.push(f);this.events.set(k,a)}
  removeEventListener(k,f){this.events.set(k,(this.events.get(k)||[]).filter(g=>g!==f))}
  emit(k,event={preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true}}){for(const f of this.events.get(k)||[])f(event);return event}
  appendChild(c){this.children.push(c);c.parent=this;return c}
  contains(n){return this===n || this.children.some(c=>c.contains(n))}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}
  querySelector(){return this.badge}
}
const frames=new Map();let sequence=0, observers=[]
const win=new Element();win.innerHeight=800;win.visualViewport=new Element()
win.requestAnimationFrame=f=>{frames.set(++sequence,f);return sequence};win.cancelAnimationFrame=id=>frames.delete(id)
win.MutationObserver=class{constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){this.off=true}}
win.ResizeObserver=win.MutationObserver
const doc={body:new Element(),defaultView:win,createElement:()=>new Element()}
const button=new Element();button.ownerDocument=doc;button.badge=new Element()
const name=new Element({left:110,right:300,top:14,bottom:36,width:190,height:22}),avatar=new Element(),status=new Element()
name.appendChild({nodeType:3,nodeValue:'Ankie'})
const header=new Element({bottom:60,height:60}),messages=new Element({top:60,bottom:700,height:640});messages.id='messages'
const composer=new Element({top:700,bottom:800,height:100})
const row=(id,top,bottom,own=false)=>{const e=new Element({top,bottom,height:bottom-top});e.dataset.mid=id;e.className='msg-row'+(own?' out':'');const b=e.appendChild(new Element());b.appendChild({nodeType:3,nodeValue:'Mijn bericht 123',contains(n){return this===n}});return e}
const shown=r=>Object.hasOwn(r.dataset,'chatPrivacyOnthuld')
const eye=r=>r.children.find(c=>c.className==='chat-privacy-onthul')
messages.children=[row('a1',80,160),row('a2',170,260)]
const api=maakChatPrivacy({knop:button,berichten:messages,kop:header,naam:name,avatar,status,invoer:composer,doc})
function flush(){const tasks=[...frames.values()];frames.clear();tasks.forEach(f=>f())}
function change(){observers[0].fn();flush()}
function cycle(){button.emit('click');flush()}
assert.equal(button.disabled,true)
api.kiesGesprek('ankie');assert.equal(messages.inert,true);assert.ok(Object.hasOwn(messages.dataset,'chatPrivacyLaden'))
api.gesprekGereed('verkeerde-chat');assert.equal(button.disabled,true,'oud laadantwoord opent geen andere chat')
api.gesprekGereed('ankie');assert.equal(button.disabled,false);assert.equal(messages.inert,false)
cycle()
assert.equal(api.stand(),1);assert.equal(messages.dataset.chatPrivacy,'1');assert.equal(messages.inert,false)
assert.equal(messages.children[0].inert,true);assert.equal(messages.children[1].children[0].inert,true)
assert.equal(name.dataset.chatPrivacyKop,undefined);assert.equal(api.glas.hidden,true)
let last=messages.children.at(-1), toggler=eye(last)
const event=toggler.emit('click');flush()
assert.ok(event.prevented && event.stopped,'onthullen opent geen onderliggende link of foto')
assert.ok(shown(last));assert.equal(last.children[0].inert,false)
assert.equal(eye(last),toggler,'in stand 1 blijft het oog staan na onthullen')
toggler.emit('click');flush();assert.ok(!shown(last));assert.equal(last.children[0].inert,true)
toggler.emit('click');flush();assert.ok(shown(last))
messages.children.push(row('a3',270,340));change()
assert.ok(!shown(last));assert.equal(last.inert,true);assert.equal(eye(last),undefined,'vorige bericht wordt weer afgeschermd')
last=messages.children.at(-1);assert.ok(eye(last));assert.ok(!shown(last))
eye(last).emit('click');flush();assert.ok(shown(last))
// Zelfde ID bij opnieuw renderen behoudt de handmatige keuze.
messages.children=messages.children.map(r=>row(r.dataset.mid,r.rect.top,r.rect.bottom));change()
assert.ok(shown(messages.children.at(-1)))
cycle();assert.equal(api.stand(),2);assert.equal(name.dataset.chatPrivacyKop,'2');assert.equal(api.glas.hidden,false)
const before=api.glas.style.height
messages.children.push(row('a4',350,420));change()
assert.equal(api.glas.style.height,before,'nieuwe berichten laten de glasplaat niet meegroeien')
last=messages.children.at(-1);assert.equal(last.children[0].inert,true);eye(last).emit('click');flush();assert.ok(shown(last))
messages.children=messages.children.map(r=>row(r.dataset.mid,r.rect.top,r.rect.bottom));change()
assert.equal(api.glas.style.height,before);assert.ok(shown(messages.children.at(-1)))
cycle();assert.equal(api.stand(),3);assert.ok(shown(messages.children.at(-1)));assert.equal(eye(messages.children.at(-1)),undefined)
const old=messages.children.at(-1)
messages.children.push(row('a5',430,490));change()
assert.ok(shown(messages.children.at(-1)));assert.ok(!shown(old));assert.equal(old.inert,true,'stand 3 houdt alleen het nieuwste automatisch helder')
messages.children.push(row('a6',500,560,true));change()
assert.ok(shown(messages.children.at(-1)),'ook een eigen nieuwste bericht is automatisch leesbaar')
cycle();assert.equal(api.stand(),4);assert.equal(api.glas.hidden,true);assert.equal(name.dataset.chatPrivacyKop,'4')
assert.notEqual(name.children[0].nodeValue,'Ankie','ook de naam wordt gehusseld')
last=messages.children.at(-1);assert.ok(!shown(last));assert.ok(eye(last),'stand 4 onthult de laatste pas na tikken')
assert.notEqual(last.children[0].children[0].nodeValue,'Mijn bericht 123','stand 4 toont gehusselde letters in plaats van de echte tekst')
eye(last).emit('click');flush();assert.ok(shown(last));assert.ok(eye(last),'ook in stand 4 blijft het oog naast de ballon staan')
assert.equal(last.children[0].children[0].nodeValue,'Mijn bericht 123','onthullen herstelt de originele tekst exact')
eye(last).emit('click');flush();assert.ok(!shown(last),'stand 4 kan het nieuwste bericht opnieuw vervagen')
assert.notEqual(last.children[0].children[0].nodeValue,'Mijn bericht 123')
eye(last).emit('click');flush();assert.ok(shown(last))
messages.children.push(row('a7',570,620));change()
assert.ok(!shown(last));assert.ok(!shown(messages.children.at(-1)));assert.ok(eye(messages.children.at(-1)))
// Tijdens wisselen blijft de oude inhoud verborgen; standen zijn per gesprek.
api.kiesGesprek('tommy');assert.ok(Object.hasOwn(messages.dataset,'chatPrivacyLaden'))
messages.children=[row('t1',90,200)];api.gesprekGereed('tommy');flush()
assert.equal(api.stand(),0);assert.equal(messages.inert,false);assert.equal(api.glas.hidden,true)
api.kiesGesprek('ankie');messages.children=[row('a1',80,160),row('a7',270,340)]
api.gesprekGereed('ankie');flush();assert.equal(api.stand(),4)
cycle();assert.equal(api.stand(),0);assert.equal(messages.inert,false);assert.equal(button.attrs.get('aria-pressed'),'false')
assert.ok(messages.children.every(r=>!r.inert && !eye(r) && !shown(r)))
assert.ok(messages.children.every(r=>r.children[0].children[0].nodeValue==='Mijn bericht 123'),'uitzetten herstelt alle oorspronkelijke teksten')
assert.equal(name.dataset.chatPrivacyKop,undefined);assert.equal(api.glas.hidden,true)
assert.equal(name.children[0].nodeValue,'Ankie')
// Afmetingen en scroll kunnen de vaste glasgrens niet over de invoer heen trekken.
cycle();cycle();assert.equal(api.stand(),2)
messages.children.forEach(r=>{r.rect.top-=400;r.rect.bottom-=400});messages.emit('scroll');flush()
assert.equal(api.glas.style.height,'51px')
api.kiesGesprek(null);flush();assert.equal(button.disabled,true)
api.stop();assert.equal(doc.body.children.length,0);assert.ok(observers.every(o=>o.off));assert.equal(frames.size,0)
const chat=leesApp('chat.html')
assert.match(chat, /id="buzzBtn"[\s\S]*?<\/button>\s*<button[^>]*id="chatPrivacyKnop"/)
assert.match(chat,/chatPrivacy\.kiesGesprek\(vriendId\)/);assert.match(chat,/chatPrivacy\.gesprekGereed\(vriendId\)/)
assert.match(chat,/chat-privacy-slash-kruis/)
assert.match(readFileSync(new URL('../../icoonthema.js',import.meta.url),'utf8'),/privacy:\s*'👁️'/)
console.log('Chatprivacy: vier actieve standen, oog aan/uit, hervervagen bij nieuw bericht, glasgrens, gesprekswissels en opruimen: OK')
