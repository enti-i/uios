"""Portable preview on first run, upgrade from a previous HTML, and same-build updates."""
from pathlib import Path
import os,json,hashlib
from playwright.sync_api import sync_playwright
src=Path('preview.html')
manifest=json.loads(Path('updates.json').read_text())
rev=manifest['preview']['revision']
version=f"{manifest['build']}.{rev}"
assert hashlib.sha256(src.read_bytes()).hexdigest()==manifest['preview']['sha256']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for width,lang in [(1366,'de-AT'),(390,'en-GB')]:
    p=b.new_page(viewport={'width':width,'height':768},locale=lang)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(4800)
    def click(cmd):p.locator('[data-a="'+cmd+'"]:visible').first.click()
    p.goto(src.resolve().as_uri())
    assert version in p.title() and version in p.inner_text('.pv-identity')
    assert p.evaluate("content('Welcome').clientWidth>=content('Welcome').scrollWidth")
    click('flowDemo:Snow');assert p.evaluate('root.dataset.sky')=='Snow'
    click('flowDemo:Live')
    click('finish')
    assert version in p.inner_text('#results')
    p.evaluate("save('previewSeen','0');save('scene','Ember');save('pack','Ink')")
    p.reload()
    assert version in p.inner_text('.pv-identity')
    assert p.evaluate("[get('scene'),get('pack')]")==['Ember','Ink']
    click('previewFlow');click('flowDemo:Sunset')
    assert p.evaluate("root.dataset.flow==='Sunset' && get('pack')==='Ink'")
    click('settings:Updates')
    assert version in p.inner_text('.update-hero')
    manifest['preview']['revision']=rev+1
    def fulfill(route):
        if route.request.url.endswith('updates.json'):route.fulfill(json=manifest,headers={'Access-Control-Allow-Origin':'*'})
        elif 'preview.html?v=' in route.request.url:route.fulfill(body=src.read_bytes(),headers={'Access-Control-Allow-Origin':'*'})
        else:route.abort()
    p.route('**/*',fulfill)
    click('checkUIOS')
    p.wait_for_selector('[data-a="applyUIOS"]')
    with p.expect_download() as job:click('applyUIOS')
    assert job.value.path().read_bytes()==src.read_bytes()
    assert not errors,errors
    p.close()
    print('Preview',version,lang,width,'PASS')
 b.close()
