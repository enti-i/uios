"""Files interactions in the unbundled shell and in the downloadable HTML."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for src in ('web/index.html','preview.html'):
    p=b.new_page(viewport={'width':1366,'height':810})
    p.set_default_timeout(3000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path(src).resolve().as_uri())
    if src=='preview.html':p.click('.pv-pages [data-a="app:Files"]')
    else:p.evaluate("act('finish');openApp('Files')")
    def command(cmd):p.locator('[data-app=Files] [data-a="'+cmd+'"]').first.click()
    p.locator('.latest').first.click()
    assert p.inner_text('#filePeek strong')=='Flow.jpg'
    p.keyboard.press('Space')
    assert not p.is_visible('#filePeek')
    p.locator('.file').first.click()
    p.locator('.file').last.click(modifiers=['Shift'])
    assert p.locator('.file.chosen').count()==3
    command('filterFiles:Images')
    p.keyboard.press('Control+f')
    p.keyboard.type('ember')
    assert p.locator('.file').count()==1
    command('pinDir')
    command('newFileTab')
    command('fileTab:0')
    assert p.locator('.file').count()==3
    command('fileview')
    p.locator('.file').first.dblclick()
    p.wait_for_selector('[data-app=Photos] img')
    p.reload()
    p.evaluate("act('finish');openApp('Files')")
    command('unpinDir:0')
    assert not p.locator('[data-a="unpinDir:0"]').count()
    assert not errors,errors
    print(src,'Files OK')
    p.close()
