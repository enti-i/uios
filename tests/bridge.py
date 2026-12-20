"""Simulate WebKit's native event bridge in Chromium."""
from playwright.sync_api import sync_playwright
import os,json
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 p=b.new_page(viewport={'width':1366,'height':768})
 p.set_default_timeout(3200)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script("""window.actions=[];window.webkit={messageHandlers:{uide:{postMessage(msg){actions.push(JSON.parse(msg))}}}}""")
 p.goto(Path('web/index.html').resolve().as_uri())
 def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
 def emit(k,v):p.evaluate('([k,v])=>receive(k,v)',[k,v])
 def last(k):return p.evaluate('k=>actions.filter(a=>a[0]===k).at(-1)',k)
 emit('init',dict(windowed=False,apps=[],user='Demo',notes='',accent='',zoom=1.25))
 click('finish');click('app:Settings');click('settings:Display')
 assert p.input_value('#uiZoom')=='1.25'
 p.select_option('#uiZoom','1.5')
 assert last('zoom')==['zoom',1.5]
 emit('zoom',1.5)
 emit('displayInfo',[dict(name='DP-1',scale=1.25,current_mode=dict(width=1920,height=1080,refresh=60000),transform='normal',rect=dict(x=0,y=0,width=1536,height=864))])
 click('displayApply:0')
 assert last('displayApply')[1]['mode']=='1920x1080@60.000Hz'
 emit('displayPending',True);click('displayKeep');assert last('displayKeep')
 emit('displayPending',False);click('close')
 p.evaluate("openApp('Assistant')")
 p.fill('#keyAI','test-only');p.fill('#question','Hello');click('aiSend')
 assert last('ask')[1][3][0]['content']=='Hello'
 assert 'test-only' not in p.evaluate('JSON.stringify(localStorage)')
 emit('askResult','<b>hello</b>')
 assert '<b>hello</b>' in p.inner_text('#chat')
 click('close')
 p.evaluate("openApp('Terminal')");click('termPaste');emit('paste','example\n')
 assert p.is_visible('#fly')
 click('cancel');emit('paste','hello');p.wait_for_timeout(150)
 assert last('termInput')==['termInput','hello']
 click('close')
 assert not errors,errors
 print('Bridge PASS')
 p.evaluate("openApp('Browser')")
 assert last('system')==['system','Browser']
 p.evaluate("openApp('Media Player')")
 assert last('system')==['system','Media Player']
 emit('windows',[dict(id=10,desktop='org.uios.Orbit.desktop',app='org.uios.Orbit',focus=True,title='Orbit',ws='labwc')])
 assert p.locator('[data-a="focus:10"]').count()==1
 assert not p.locator('[data-a="dock:Browser"]').count()
 p.locator('[data-a="focus:10"]').click(button='right')
 click('app:Browser')
 assert last('system')==['system','Browser']
 assert not errors,errors
 print('Orbit and Pulse shell dispatch PASS')
