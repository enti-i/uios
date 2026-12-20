from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'))
 p=b.new_page(viewport={'width':1366,'height':860})
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(2500)
 p.goto(Path('web/index.html').resolve().as_uri())
 p.evaluate("""()=>{openApp('Weather');gotForecast({city:{name:'Example',country:'Test'},data:{current:{temperature_2m:10,apparent_temperature:8,wind_speed_10m:5,relative_humidity_2m:80,is_day:1,time:'2026-01-01T00:00',weather_code:1},daily:{time:Array(7).fill('2026-01-01'),sunrise:Array(7).fill('2026-01-01T08:00'),sunset:Array(7).fill('2026-01-01T17:00'),temperature_2m_min:Array(7).fill(5),temperature_2m_max:Array(7).fill(11),weather_code:Array(7).fill(3),precipitation_probability_max:Array(7).fill(10)},hourly:{time:Array(12).fill('2026-01-01T00:00'),temperature_2m:Array(12).fill(10),weather_code:Array(12).fill(3),precipitation_probability:Array(12).fill(5)}}})}""")
 assert p.locator('.day').count()==7
 p.click('[data-a=unit]');assert '50°' in p.inner_text('.degree')
 p.evaluate("""()=>{openApp('Audio');receive('devices',{sound:{sinks:[{id:10,name:'test',volume:42,active:true}]},wifi:[],bt:[]})}""")
 assert p.locator('input[data-mixer]').input_value()=='42'
 p.evaluate("""()=>{openApp('Network');receive('devices',{wifi:[{id:'00:00:00:00:00:00',name:'test',security:'WPA2',strength:80}],bt:[]})}""")
 p.click('[data-a="join:0"]');assert p.locator('.joinbox input').get_attribute('type')=='password'
 assert not errors,errors
 print('fixture checks passed')
