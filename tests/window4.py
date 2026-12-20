from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 p=b.new_page(viewport={'width':1280,'height':720})
 p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(Path('web/index.html').resolve().as_uri())
 p.wait_for_timeout(450)
 a=p.locator('article').first
 def move(x,y):
  h=a.locator('header').bounding_box()
  p.mouse.move(h['x']+75,h['y']+15);p.mouse.down()
  p.mouse.move(x,y,steps=6);p.mouse.up()
 def geom():return a.bounding_box()
 def direct():a.locator('header [data-a=max]').click()
 full={'x':0,'y':0,'width':1280,'height':672}
 orig=geom()
 move(420,3);assert geom()==full,geom()
 direct();assert geom()==orig,geom()
 for _ in range(3):
  direct();assert geom()==full,geom()
  direct();assert geom()==orig,geom()
 a.locator('header').dblclick(position={'x':66,'y':20});assert geom()==full
 move(520,312);assert geom()['width']==orig['width']
 move(0,315);assert geom()['width']==640
 direct();assert geom()==full
 direct();assert geom()['width']==640
 p.evaluate('receive("key","maximize")');assert geom()==full
 p.evaluate('receive("key","down")');assert geom()['width']==640
 p.evaluate('receive("key","down")');assert geom()['width']==orig['width']
 p.evaluate("save('outlineMove',true)")
 move(405,270);assert not p.locator('.moveOutline').count()
 p.evaluate("openApp('Settings');openApp('Calculator');act('arrange:grid')")
 assert p.locator('.snapped').count()==3
 p.evaluate("act('undoLayout');act('topWindow')")
 assert p.locator('.pinned').count()==1
 p.evaluate("act('desktopToggle')");assert p.locator('article:visible').count()==0
 p.evaluate("act('desktopToggle')");assert p.locator('article:visible').count()==3
 p.keyboard.press('Control+Shift+P');p.fill('#commandQuery','World Clock');p.keyboard.press('Enter')
 assert p.locator('[data-app="World Clock"]').count()
 assert not errors,errors
 print('Edge drag, title clicks, double click, unsnap, grid, undo, pin, peek and palette PASS')
 p.evaluate("openApp('Board')")
 p.fill('#cardTitle','Finish');p.click('[data-a=addCard]');p.click('[data-a="nextCard:0"]')
 assert p.evaluate("get('projectCards',[])[0].stage")==1
 p.evaluate("openApp('Workspaces')");p.fill('#sceneName','Dev');p.click('[data-a=saveScene]');p.click('[data-a="openScene:0"]')
 assert p.locator('[data-app=Board]').is_visible()
 p.evaluate("openApp('File Search')");p.fill('#fileQuery','Welcome');p.click('[data-a=findNow]')
 assert 'Welcome.txt' in p.inner_text('#foundFiles')
 assert not errors,errors
 print('Board, layouts and file search PASS')
