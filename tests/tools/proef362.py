# Screenshotprivacy is een zichtbaar verzoek: nooit technische blokkade claimen.
# Lokale fixture met twee fictieve deelnemers op hetzelfde echte verzoekmodel.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
try:
    with sync_playwright() as p:
        b=browser(p)
        for breedte in (360,1280):
            ctx=context(b,breed=breedte,hoog=850,has_touch=breedte==360)
            q=nieuwe_pagina(ctx,'screenshotverzoek')
            q.goto(BASIS+'tests/fixtures/chat-privacy-preview.html')
            q.wait_for_function("() => !!window.previewScreenshot && !document.getElementById('screenshotVerzoekKnop').disabled")
            check(q.evaluate("() => document.getElementById('chatPrivacyKnop').nextElementSibling.id==='screenshotVerzoekKnop'"),'screenshoticoon staat naast het oog')
            check(q.evaluate("() => document.querySelector('.emoji-toggle-row').scrollWidth<=document.body.clientWidth"),'alle acht knoppen passen op mobiel')
            q.click('#screenshotVerzoekKnop')
            check(q.locator('#screenshotVerzoekDialoog').is_visible(),'icoon opent het venster met schakelaar')
            check('niet technisch geblokkeerd' in q.locator('#screenshotVerzoekUitleg').inner_text(),'duidelijke uitleg: dit is een verzoek, geen blokkade')
            q.check('#screenshotVerzoekToggle')
            check(wacht(q,"() => document.getElementById('screenshotVerzoekStatus').textContent.includes('aangekomen')"),'ontvangst wordt pas na de bevestiging getoond')
            q.click('#screenshotVerzoekSluit')
            check(not q.locator('#screenshotVerzoekDialoog').is_visible(),'sluitkruis sluit het venster')
            q.click('#demoScreenshotVriend')
            check(wacht(q,"() => !document.getElementById('screenshotVerzoekMelding').hidden"),'verzoek van andere deelnemer verschijnt duidelijk in de chat')
            check('niet technisch geblokkeerd' in q.locator('#screenshotVerzoekMelding').inner_text(),'ook de ontvanger ziet de beperking')
            q.click('#screenshotVerzoekKnop');q.uncheck('#screenshotVerzoekToggle');q.click('#screenshotVerzoekSluit')
            check(q.locator('#screenshotVerzoekMelding').is_visible(),'eigen schakelaar uit wist het verzoek van de ander niet')
            q.select_option('#demoVriend','tommy')
            check(q.locator('#screenshotVerzoekMelding').is_hidden(),'verzoek verschijnt niet in een ander gesprek')
            q.select_option('#demoVriend','ankie')
            check(q.locator('#screenshotVerzoekMelding').is_visible(),'terug naar de eigen chat herstelt het verzoek')
            q.select_option('#demoThema','nostalgia')
            check(q.locator('#screenshotVerzoekKnop .icoon-nostalgia').inner_text()=='📸','Nostalgia heeft een eigen screenshoticoon')
            q.select_option('#demoThema','modern')
            check(q.locator('#screenshotVerzoekKnop>svg').is_visible(),'Modern toont het lijnicoon')
            q.click('#demoScreenshotVriend')
            check(wacht(q,"() => document.getElementById('screenshotVerzoekMelding').hidden"),'intrekken van het andere verzoek verwijdert de melding')
            q.close();ctx.close()
        b.close()
except Exception as e:
    check(False,str(e))
finally:
    klaar()
