from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 p=b.new_page(viewport={'width':1366,'height':768})
 p.set_default_timeout(2600)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print('ERROR',e)))
 p.goto(Path('web/index.html').resolve().as_uri())
 def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
 def shot(a):
  p.wait_for_timeout(300);p.screenshot(path='tests/'+a+'.png')
 def app(a):
  p.evaluate('(a)=>openApp(a)',a)
  p.wait_for_timeout(260)
 click('welcomeStep:1');click('welcomeStep:2');click('finish');p.keyboard.press('Escape')
 for a in ['Settings','Files','Calculator','Store','Assistant','Calendar','Focus','Text Tools','World Clock','Photos','Media Player','Text Editor','Terminal']:
  app(a)
  p.evaluate('Promise.all(document.getAnimations().filter(a=>a.animationName==="open").map(a=>a.finished))');original=p.locator('article').bounding_box()
  click('max')
  assert p.locator('article').bounding_box()==dict(x=0,y=0,width=1366,height=720),a
  click('min');click('dock:'+a);click('max');p.wait_for_timeout(270)
  assert p.locator('article').bounding_box()==original,(a,original,p.locator('article').bounding_box())
  if a=='Calculator':
   for k in ['2','0','0','+','1','0','%','=']:click('calc:'+k)
   assert p.inner_text('#display')=='220'
   click('calcMode:Scientific');shot(a);click('calcMode:History');click('reuse:0')
  if a=='Calendar':
   p.fill('#eventName','Review');click('createEvent');assert 'Review' in p.inner_text('article')
   shot(a)
  if a in ['Store','Assistant']:shot(a)
  click('close')
 p.mouse.click(100,300,button='right');click('newDesk:link');p.select_option('#deskApp','Calculator');click('saveDesk:link')
 p.click('[data-di="0"]');p.locator('[data-a="dock:Calculator"]').click(button='right');click('ctxMax')
 assert p.locator('.maximized').count()
 p.locator('[data-a="dock:Calculator"]').click(button='right');click('closeApp')
 assert p.locator('article').count()==0
 p.evaluate("""()=>{sessionMode=true;receive('windows',[{id:17,title:'App',app:'App',deco:{height:30},rect:{x:1,y:0,width:900},focus:true}]);}""")
 p.locator('[data-a="focus:17"]').click(button='right');assert 'Close window' in p.inner_text('#contextMenu')
 p.keyboard.press('Escape')
 app('Settings');click('settings:Display')
 p.evaluate("""()=>{receive('displayInfo',['DP-1','HDMI-1'].map((name,i)=>({name,make:'Monitor',rect:{x:1536*i,y:0,width:1536,height:864},transform:'normal',scale:1.25,current_mode:{width:1920,height:1080,refresh:60000},modes:[]})));}""")
 shot('Display')
 assert p.locator('[data-field=scale]').first.input_value()=='1.25'
 p.evaluate("receive('displayPending',true)");assert p.is_visible('#keepScreen')
 p.evaluate("receive('displayPending',false)");click('max');p.set_viewport_size(dict(width=700,height=500));p.wait_for_timeout(100)
 assert p.locator('article').bounding_box()['height']==452
 assert not errors,errors
 print('UI4 PASS')
