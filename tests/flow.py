"""Exercise both front ends with deterministic location, weather and GitHub responses."""
from pathlib import Path
import os,json,hashlib
from playwright.sync_api import sync_playwright
site='https://raw.githubusercontent.com/enti-i/uios/main/'
test_html=b'<!doctype html><title>Test</title>'
forecast={'timezone':'Europe/Vienna','current':{'temperature_2m':5,'is_day':1,'weather_code':61,'time':'2026-12-21T11:00','wind_speed_10m':10,'relative_humidity_2m':45},
'daily':{'time':['2026-12-21']*7,'sunrise':['2026-12-21T07:51']*7,'sunset':['2026-12-21T16:21']*7,'temperature_2m_min':[2]*7,'temperature_2m_max':[6]*7,'precipitation_probability_max':[42]*7,'weather_code':[61]*7},
'hourly':{'time':['2026-12-21T11:00']*12,'weather_code':[61]*12,'temperature_2m':[6]*12,'precipitation_probability':[60]*12}}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for source in ['web/index.html','preview.html']:
    p=b.new_page(viewport={'width':1366,'height':852},locale='en-GB',timezone_id='UTC')
    p.clock.set_fixed_time('2026-12-21T10:00:00Z')
    p.set_default_timeout(4400)
    errors=[];requests=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
    p.add_init_script("""Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok,fail)=>window.allowLocation?ok({coords:{latitude:47.1234,longitude:13.3451}}):fail()}})""")
    def handle(route):
        url=route.request.url
        requests.append(url)
        if 'geocoding-api' in url:r={'results':[{'name':'Vienna','latitude':48.21,'longitude':16.37,'country':'Austria'}]}
        elif 'api.open-meteo' in url:r=forecast
        elif 'updates.json' in url:
            r={'schema':1,'build':504,'notes':'Updated UIOS','preview':{'bytes':len(test_html),'sha256':hashlib.sha256(test_html).hexdigest()}}
        else:return route.fulfill(body=test_html,headers={'Access-Control-Allow-Origin':'*'})
        route.fulfill(json=r,headers={'Access-Control-Allow-Origin':'*'})
    p.route('**/*',lambda route:handle(route) if route.request.url.startswith('https://') else route.continue_())
    p.goto(Path(source).resolve().as_uri())
    def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
    def wait(expr):
        for _ in range(55):
            if p.evaluate(expr):return
            p.wait_for_timeout(70)
        raise AssertionError((expr,errors,requests))
    def snap(name):
        if source=='preview.html' and os.environ.get('FLOW_SHOTS'):p.screenshot(path='/tmp/'+name+'.jpg',quality=84)
    assert not requests
    snap('welcome')
    click('flowSetup');click('flowLocate')
    assert 'Enter your town' in p.inner_text('[data-flow-results]')
    p.fill('[data-flow-city]','Vienna');p.press('[data-flow-city]','Enter');click('flowChoose:0')
    wait("get('forecast')?.city.name==='Vienna'")
    assert p.evaluate("root.dataset.sky==='Rain' && flowNow().minute===660")
    assert p.evaluate("[6,15,21].map(h=>flowNow(Date.UTC(2026,11,21,h,55)).phase)")==['Sunrise','Sunset','Night']
    assert p.evaluate("flowNow(Date.now()+4*3600000).effect")==''
    click('finish');click('app:Settings');click('settings:Personalization')
    snap('settings')
    click('flowDemo:Snow');snap('snow')
    assert p.evaluate("root.dataset.sky==='Snow'")
    click('flowDemo:Night')
    p.evaluate("hideApps()");snap('night')
    p.evaluate("openApp('Settings')");click('flowDemo:Live')
    click('flowWeather');assert p.evaluate("!flowWeather() && !root.dataset.sky")
    click('flowWeather');click('flowToggle')
    assert p.evaluate("root.dataset.flow==='Off'")
    click('flowToggle');click('scene:Aurora')
    assert p.evaluate("!flowOn() && !flowLayer")
    click('scene:Flow')
    p.reload();wait("flowStarted&&flowNow().effect==='Rain'")
    assert len(requests)==2
    p.evaluate("act('settings:Personalization');window.allowLocation=true")
    click('flowLocate')
    wait("forecast.city.name==='Current location'")
    assert 'latitude=47.12&longitude=13.35' in requests[-1]
    click('forgetWeather');assert p.evaluate("!forecast && !get('forecast',null) && !root.dataset.sky")
    click('settings:Updates');snap('updates')
    click('checkUIOS');p.wait_for_selector('[data-a=applyUIOS]');snap('newbuild')
    with p.expect_download() as job:click('applyUIOS')
    assert job.value.path().read_bytes()==test_html
    assert not errors,errors
    print(source,'Flow and preview updates PASS')
    p.close()
 b.close()
