# Chatprivacy: vier actieve standen, handmatig laatste bericht, vast glas en beide icoonthema's.
# Alleen een lokale fixture met verzonnen berichten; geen account of echte serverberichten.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def open_voorbeeld(ctx):
    q=nieuwe_pagina(ctx, 'chatprivacy')
    q.goto(BASIS+'tests/fixtures/chat-privacy-preview.html')
    q.wait_for_function("() => !!window.previewPrivacy && !document.getElementById('chatPrivacyKnop').disabled")
    return q

try:
    with sync_playwright() as p:
        b=browser(p)
        for breedte in (360,1280):
            ctx=context(b,breed=breedte,hoog=850,has_touch=breedte==360)
            q=open_voorbeeld(ctx)
            def druk(selector):
                doel=q.locator(selector)
                if breedte==360: doel.tap()
                else: doel.click()
            check(q.evaluate("() => document.getElementById('buzzBtn').nextElementSibling.id==='chatPrivacyKnop'"),'oogknop staat direct naast Buzz')
            check(q.evaluate("() => document.querySelector('.emoji-toggle-row').scrollWidth<=document.body.clientWidth"),'toolbar past ook op een telefoon')
            druk('#chatPrivacyKnop')
            check(q.evaluate("() => getComputedStyle(document.querySelector('.msg-row')).filter.includes('blur') && document.querySelector('.msg-row').inert"),'1: bestaande berichten vervaagd en niet bedienbaar')
            check(q.evaluate("() => getComputedStyle(document.getElementById('chatNaam')).filter==='none' && document.querySelector('.chat-privacy-glass').hidden"),'1: naam blijft helder; nog geen glas')
            q.evaluate("() => {const a=document.createElement('a');a.href='#privacy-test';a.textContent=' testlink';document.querySelector('.msg-row:last-child .bubble').appendChild(a)}")
            druk('.msg-row:last-child .chat-privacy-onthul')
            check(q.evaluate("() => document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld') && !location.hash"),'eerste tik onthult alleen het bericht, zonder de link te openen')
            check(q.locator('.msg-row:last-child .chat-privacy-onthul').is_visible(),'het oog blijft staan om zelf weer te vervagen')
            druk('.msg-row:last-child .chat-privacy-onthul')
            check(q.evaluate("() => !document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld')"),'nogmaals op het oog: bericht weer vervaagd')
            druk('.msg-row:last-child .chat-privacy-onthul')
            druk('#demoNieuw')
            check(wacht(q,"() => !document.querySelector('.msg-row:nth-last-child(2)').hasAttribute('data-chat-privacy-onthuld') && !!document.querySelector('.msg-row:last-child .chat-privacy-onthul')"),'volgend bericht vervaagt het vorige en heeft een eigen oog')
            druk('#chatPrivacyKnop')
            check(wacht(q,"() => !document.querySelector('.chat-privacy-glass').hidden"),'2: glazen laag zichtbaar')
            check(q.evaluate("() => getComputedStyle(document.getElementById('chatNaam')).filter.includes('blur')"),'2: de naam bovenaan is onleesbaar')
            before=q.locator('.chat-privacy-glass').bounding_box()
            druk('#demoNieuw')
            check(wacht(q,"""() => {
              const g=document.querySelector('.chat-privacy-glass').getBoundingClientRect();
              const n=document.querySelector('.msg-row:last-child').getBoundingClientRect();
              return g.bottom<=n.top+1 && !!document.querySelector('.msg-row:last-child .chat-privacy-onthul');
            }"""),'nieuwe berichten liggen vervaagd buiten de vaste glasgrens')
            check(q.locator('.chat-privacy-glass').bounding_box()['height']<=before['height']+1,'de glasplaat groeit niet mee met nieuwe berichten')
            druk('.msg-row:last-child .chat-privacy-onthul')
            check(q.evaluate("() => getComputedStyle(document.querySelector('.msg-row:last-child .bubble')).filter==='none'"),'tik maakt alleen dit nieuwe bericht leesbaar')
            druk('#chatPrivacyKnop')
            druk('#demoNieuw')
            check(wacht(q,"() => document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld') && !document.querySelector('.msg-row:nth-last-child(2)').hasAttribute('data-chat-privacy-onthuld')"),'3: alleen het nieuwste bericht wordt automatisch helder')
            originele_tekst=q.locator('.msg-row:last-child .bubble-content').inner_text()
            druk('#chatPrivacyKnop')
            check(q.locator('.msg-row:last-child .bubble-content').inner_text()!=originele_tekst,'4: verborgen tekst bevat gehusselde letters')
            check(q.evaluate("""() => {
              const rij=document.querySelector('.msg-row:last-child'), bub=rij.querySelector('.bubble');
              return window.previewPrivacy.stand()===4 && document.querySelector('.chat-privacy-glass').hidden
                && !rij.hasAttribute('data-chat-privacy-onthuld') && getComputedStyle(rij).filter==='none'
                && getComputedStyle(bub).filter==='none' && getComputedStyle(bub).color==='rgba(0, 0, 0, 0)'
                && getComputedStyle(bub).textShadow!=='none';
            }"""),'4: alleen de tekst subtiel vervaagd; ballon en achtergrond blijven scherp')
            check(q.locator('#chatPrivacyKnop .chat-privacy-slash-kruis').is_visible(),'4: tweede diagonale streep kruist het oog')
            druk('.msg-row:last-child .chat-privacy-onthul')
            check(q.evaluate("() => document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld')"),'4: laatste bericht pas helder na aantikken')
            check(q.locator('.msg-row:last-child .bubble-content').inner_text()==originele_tekst,'4: aantikken herstelt de echte tekst exact')
            check(q.locator('.msg-row:last-child .chat-privacy-onthul').is_visible(),'4: het oog blijft naast het leesbare bericht staan')
            druk('.msg-row:last-child .chat-privacy-onthul')
            check(q.evaluate("() => !document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld')"),'4: met hetzelfde oog het bericht opnieuw vervagen')
            druk('.msg-row:last-child .chat-privacy-onthul')
            druk('#demoNieuw')
            check(wacht(q,"() => !document.querySelector('.msg-row:nth-last-child(2)').hasAttribute('data-chat-privacy-onthuld') && !document.querySelector('.msg-row:last-child').hasAttribute('data-chat-privacy-onthuld')"),'4: bij volgend bericht vervaagt het vorige weer')
            q.fill('#msgInput','Invoerveld blijft leesbaar')
            check(q.evaluate("() => getComputedStyle(document.getElementById('msgInput')).filter==='none'"),'invoerveld en oogknop blijven helder')
            q.select_option('#demoThema','nostalgia')
            check(q.locator('#chatPrivacyKnop .icoon-nostalgia').inner_text()=='👁️','Nostalgia toont het kleurrijke oog')
            check(q.evaluate("() => getComputedStyle(document.querySelector('#chatPrivacyKnop .icoon-nostalgia'),'::before').transform!=='none'"),'4: Nostalgia heeft ook de extra diagonale streep')
            q.select_option('#demoThema','modern')
            check(q.locator('#chatPrivacyKnop>svg').is_visible(),'Modern toont het lijnicoon weer')
            q.select_option('#demoVriend','tommy')
            check(q.evaluate("() => window.previewPrivacy.stand()===0 && document.querySelector('.chat-privacy-glass').hidden"),'ieder gesprek heeft zijn eigen stand')
            q.select_option('#demoVriend','ankie')
            check(q.evaluate("() => window.previewPrivacy.stand()===4"),'teruggaan herstelt de afgeschermde chat')
            druk('#chatPrivacyKnop')
            check(q.evaluate("() => window.previewPrivacy.stand()===0 && getComputedStyle(document.querySelector('.msg-row')).filter==='none' && !document.querySelector('.msg-row').inert && !document.getElementById('messages').inert"),'5: alle berichten weer helder en bedienbaar')
            check(q.evaluate("() => getComputedStyle(document.getElementById('chatNaam')).filter==='none'"),'5: naam ook weer helder')
            q.close();ctx.close()
        b.close()
except Exception as e:
    check(False,str(e))
finally:
    klaar()
