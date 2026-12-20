from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'))
 p=b.new_page(viewport={'width':1440,'height':920})
 p.set_default_timeout(2200)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print('ERROR',e)))
 p.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'web/index.html').resolve().as_uri())
 def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
 def app(a):
  p.evaluate('(a)=>openApp(a)',a)
  p.wait_for_timeout(310)
 def shot(a):
  p.wait_for_timeout(370);p.screenshot(path='tests/'+a+'.png')
 if p.locator('#intro').count():p.click('#enterUIDE')
 shot('Welcome')
 click('finish');click('app:Settings');shot('Settings');click('settings:Personalization');click('option:dark');click('option:dark');click('settings:Icons');p.fill('#iconSearch','cloud');click('close')
 app('Files');p.locator('#items').click(button='right',position={'x':55,'y':180});click('create:folder');p.fill('#filename','Testing');click('applyFile:folder')
 p.locator('.file').filter(has_text='Testing').click(button='right');shot('Files');p.locator('#contextMenu [data-a=rename]').click();p.fill('#filename','Renamed');click('applyFile:rename')
 assert p.locator('.file').filter(has_text='Renamed').count()
 click('newFileTab');click('browse:Documents');click('fileTab:0');click('close')
 app('Notes');click('newNote');p.fill('#noteTitle','Project');p.fill('#noteBody','abc');click('format:bold');click('close')
 app('Paint');p.mouse.move(600,415);p.mouse.down();p.mouse.move(700,525);p.mouse.up();click('undo');click('redo');click('close')
 app('Office');click('office:Sheets');p.locator('[data-cell=A1]').fill('4');assert p.locator('tfoot').inner_text().find('4')>=0;click('office:Slides');click('addSlide');click('close')
 for a in ['Store','Welcome','Capture','Audio','Network','Bluetooth','Terminal','Weather','Calculator','Clock','Tasks','Calendar','Monitor','Colors','Convert']:
  app(a);click('close')
 click('menu:quick');shot('Control');click('toggle:dnd');click('sub:Audio');p.keyboard.press('Escape')
 p.mouse.click(100,300,button='right');p.locator('#contextMenu [data-a="app:Terminal"]').click();click('close')
 assert not errors,errors
 p.goto(Path('login/index.html').resolve().as_uri());shot('Login');assert p.locator('#entry').is_disabled()
 print('OK')
