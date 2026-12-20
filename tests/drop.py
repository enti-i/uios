import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for file in ('web/index.html','preview.html'):
    p=b.new_page(viewport={'width':1366,'height':850})
    p.set_default_timeout(3000)
    p.on('pageerror',lambda e:print(e))
    p.goto(Path(file).resolve().as_uri())
    p.evaluate("act('finish');openApp('Files');browse('Documents')")
    p.wait_for_timeout(450)
    p.locator('.file[title="Welcome.txt"]').drag_to(p.locator('nav [data-a="browse:Downloads"]'))
    assert p.evaluate("virtual.some(f=>f.path==='Downloads/Welcome.txt')"),file
    print(file,'Drag PASS')
