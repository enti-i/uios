"""Check Files and both utilities with and without bundling."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for src in sys.argv[1:] or ['web/index.html','preview.html']:
    p=b.new_page(viewport={'width':1366,'height':810})
    p.set_default_timeout(3700)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path(src).resolve().as_uri())
    p.evaluate("act('finish');openApp('Files')")
    def click(cmd):p.locator('[data-a="'+cmd+'"]:visible').first.click()
    def shot(app):
        if os.getenv('SHOTS'):
            p.wait_for_timeout(330)
            p.locator('[data-app='+app+']').screenshot(path='/tmp/test503'+app+'.jpg')
    p.keyboard.press('Control+Shift+f')
    p.fill('#fileQuery','.jpg')
    p.wait_for_selector('#foundFiles .resultName')
    assert p.locator('.utilityRow').count()==3
    assert p.locator('[data-app="File Search"]').count()==0
    p.select_option('#searchRoot','Documents')
    assert p.locator('.utilityRow').count()==0
    p.select_option('#searchRoot','.')
    p.select_option('#searchOrder','Largest')
    assert 'Aurora.jpg' in p.locator('.resultName').first.inner_text()
    shot('Files')
    click('locateFile:0')
    assert p.inner_text('#filePeek strong')=='Aurora.jpg'
    click('app:Storage')
    p.wait_for_selector('#usageData .resultName')
    shot('Storage')
    click('usageFolder:Documents')
    p.locator('.file').first.click()
    p.locator('.file').last.click(modifiers=['Control'])
    click('comparePair')
    assert 'removed' in p.inner_text('#diffStatus')
    p.fill('#side0','UIOS\nFiles\nCalculator')
    p.fill('#side1','UIOS\nFiles\nStorage\nCompare')
    assert p.inner_text('#diffStatus')=='2 added · 1 removed'
    shot('Compare')
    click('swapPair')
    assert p.inner_text('#diffStatus')=='1 added · 2 removed'
    p.check('#changesOnly')
    assert p.locator('#diffRows>div').count()==3
    p.evaluate("openApp('File Search')")
    p.fill('#fileQuery','Welcome')
    click('findNow')
    click('openFound:0')
    assert 'practice' in p.input_value('#practiceText')
    assert not errors,errors
    print(src,'Integrated search, Storage and Compare PASS')
    p.close()
