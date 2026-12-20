"""Capture browser-preview screens. Set CHROMIUM to override Playwright's browser."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
out=base/'docs/screenshots'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport={'width':1366,'height':850},locale='en-GB', timezone_id='Europe/Vienna')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:170]) if msg.type=='error' else None)
    p.set_default_timeout(4000)
    p.clock.set_fixed_time('2026-12-20T12:15:00Z')
    p.goto((base/'preview.html').as_uri())
    def snap(name):
        p.mouse.move(2,2)
        p.wait_for_timeout(450)
        assert p.evaluate("getComputedStyle(document.body).backgroundImage.startsWith('url(')")
        assert p.evaluate('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)'),name
        p.screenshot(path=out/(name+'.jpg'),quality=92)
    def click(cmd):p.locator('[data-a="'+cmd+'"]:visible').first.click()
    p.wait_for_selector('[data-app=Welcome]')
    snap('welcome')
    click('finish')
    snap('start')
    click('app:Settings')
    click('settings:Personalization')
    click('scene:Aurora')
    click('pack:Prism')
    snap('settings')
    click('close')
    p.evaluate("openApp('Files')")
    snap('files')
    p.evaluate("act('scene:Ember');act('pack:Ink')")
    click('close')
    p.evaluate("openApp('Board')")
    for title,stage in [('Test the window controls',2),('Review the icon set',1),('Publish the preview',0),('Check the keyboard layout',0),('Write setup instructions',2)]:
        p.fill('#cardTitle',title)
        click('addCard')
        for _ in range(stage):click('nextCard:'+str(p.evaluate("get('projectCards',[]).length-1")))
    p.evaluate("openApp('Calendar');act('arrange:grid')")
    p.fill('#eventName','Release review')
    click('createEvent')
    snap('workspace')
    p.evaluate("hideApps();save('dark',true);applyPrefs();openApp('Store')")
    snap('store')
    p.evaluate("hideApps();toggle('quick')")
    snap('controls')
    assert not errors,errors
    print('Preview loaded and interacted with successfully')
