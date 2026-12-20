"""RC5 preview and unbundled shell regression checks."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for source in ['web/index.html','preview.html']:
    p=b.new_page(viewport={'width':1366,'height':850})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:140]) if m.type=='error' else None)
    p.set_default_timeout(3500)
    p.goto(Path(source).resolve().as_uri())
    def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
    click('finish');click('app:Settings');click('settings:Personalization')
    for scene,pack in [('Ember','Ink'),('Flow','Flow'),('Aurora','Prism')]:
        click('scene:'+scene);click('pack:'+pack)
        assert p.evaluate('sceneName()')==scene
        assert p.evaluate('''async () => {
            const img=new Image();
            img.src=studioScenes[sceneName()];
            await img.decode();
            return [img.naturalWidth,img.naturalHeight]
        }''')==[3840,2160]
        assert p.evaluate("get('pack','Flow')")==pack
        p.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth)')
    click('settings:Taskbar');click('hours:24h');click('option:hideSearch')
    assert not p.locator('#dock .search').is_visible()
    click('settings:Profiles');click('saveLook:Work');click('lookDefault');click('useLook:Work')
    click('settings:Placement');p.select_option('[data-position=Notes]','Maximize')
    p.reload();p.wait_for_selector('#dock')
    assert p.evaluate("[sceneName(),iconPrefix(),get('hourCycle'),get('hideSearch')]")==['Aurora','Prism-','24h',True]
    p.evaluate("openApp('Notes')")
    assert p.locator('[data-app=Notes]').bounding_box()['height']==802
    click('max');click('close')
    p.evaluate('palette()');p.fill('#commandQuery','Notes right half');click('place:Notes:Right half')
    assert p.locator('[data-app=Notes]').bounding_box()['x']==683
    print(source,p.evaluate("""()=>{
     const commands=placeCommands();
     for(const where of Object.keys(placements)){
      placeWindow('Notes',where);
      const box=frames.get('Notes').getBoundingClientRect();
      if(box.bottom>innerHeight-47||box.right>innerWidth+1||box.left<0)throw Error(where);
     }
     let pairs=0;
     for(const [g,u] of Object.entries(measures))for(const a of Object.keys(u))for(const b of Object.keys(u)){
      if(a===b)continue;
      const result=measure(g,measure(g,100,a,b),b,a);
      if(!(Math.abs(result-100)<1e-8))throw Error(g+a+b);
      pairs++;
     }
     return [new Set(commands.map(c=>c[1])).size,Object.keys(measures).length,pairs]
    }"""))
    p.evaluate("openApp('Convert')");p.select_option('#quantity','Temperature');p.fill('#amount','100')
    assert p.inner_text('#converted')=='212 °F'
    p.click('#swapUnits');p.fill('#amount','32');assert p.inner_text('#converted')=='0 °C'
    p.evaluate("openApp('World Clock')");p.select_option('#zoneList','UTC');p.click('#pinZone')
    assert p.locator('#zoneCards time').count()==7
    p.fill('#planTime','2026-02-01T10:20');p.click('#liveTime')
    p.locator('#zoneCards button').first.click()
    assert p.locator('#zoneCards time').count()==6
    assert not errors,errors
    p.close()
 print('Studio PASS')
