'use strict';
// Flow shares one forecast, one city and one timer with Weather. Never request
// position at boot. An explicit button is the only way to enable geolocation.
const FLOW_TTL=30*60*1000, FLOW_STALE=3*60*60*1000;
const flowOn=()=>get('scene','Flow')==='Flow' && get('dynamicFlow',true);
const validPlace=c=>c && typeof c.name==='string' && Number.isFinite(c.latitude) &&
 Math.abs(c.latitude)<=90 && Number.isFinite(c.longitude) && Math.abs(c.longitude)<=180;
let flowDemo='',flowTimer,flowKey='',flowLayer='',flowStatus='',flowResults=[],flowSeq=0;
let climateJob=0,climateController=null,flowRetry=0,flowBusy=false,flowStarted=false;
const flowPlace=()=>validPlace(forecast?.city)?forecast.city:null;
const flowWeather=()=>get('flowWeather',true);
const flowSamples={Live:'refresh-cw',Sunrise:'sunrise',Day:'sun',Sunset:'sunset',Night:'moon',Rain:'cloud-rain',Snow:'snowflake',Fog:'cloud-fog',Storm:'cloud-lightning'};
function flowNow(now=Date.now(),demo=flowDemo){
 const city=flowPlace(),data=forecast?.data, use=flowWeather()&&city;
 let clock=new Date(now),parts;
 if(use&&data.timezone){
  try{
   parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:data.timezone,hourCycle:'h23',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(clock).map(p=>[p.type,p.value]));
  }catch{}
 }
 const iso=parts?[parts.year,parts.month,parts.day].join('-'):[clock.getFullYear(),String(clock.getMonth()+1).padStart(2,'0'),String(clock.getDate()).padStart(2,'0')].join('-');
 const minute=parts?Number(parts.hour)*60+Number(parts.minute):clock.getHours()*60+clock.getMinutes();
 const day=use?data.daily.time.indexOf(iso):-1;
 const solar=(s,f)=>typeof s==='string'&&/T\d\d:\d\d/.test(s)?Number(s.slice(11,13))*60+Number(s.slice(14,16)):f;
 const rise=solar(day>=0&&data.daily.sunrise[day],390),set=solar(day>=0&&data.daily.sunset[day],1110);
 const fresh=use&&now-forecast.at>=0&&now-forecast.at<FLOW_STALE;
 let phase=minute<rise-42||minute>=set+48?'Night':minute<rise+66?'Sunrise':minute<set-62?'Day':'Sunset';
 if(fresh&&day>=0&&(!data.daily.sunrise[day]||!data.daily.sunset[day]))phase=data.current.is_day?'Day':'Night';
 const n=fresh?data.current.weather_code:null;
 let effect=n==null?'':n>=95?'Storm':n===85||n===86||(n>=71&&n<=77)?'Snow':n>=51?'Rain':n>=45?'Fog':n===3?'Cloudy':n>0?'Clouds':'Clear';
 if(demo){phase=['Sunrise','Sunset','Night','Day'].includes(demo)?demo:'Day';effect=demo===phase?'Clear':demo}
 const x=demo?.5:Math.min(1,Math.max(0,Math.round((minute-rise)/Math.max(1,set-rise)*40)/40));
 return {phase,effect,x,fresh,minute,iso};
}
// The texture contains light and weather only. The original 4K render stays
// untouched, with the same transparent overlay under desktop icons on GTK.
function flowTexture({phase,effect,x}){
 const c=document.createElement('canvas'),w=c.width=1280,h=c.height=720,g=c.getContext('2d');
 const fill=v=>{g.fillStyle=v;g.fillRect(0,0,w,h)};
 function haze(x,y,r,col){
  const v=g.createRadialGradient(x*w,y*h,0,x*w,y*h,r*w);
  v.addColorStop(0,col);v.addColorStop(1,col.slice(0,7)+'00');fill(v)
 }
 const shade=g.createLinearGradient(0,0,0,h);
 const stops={Sunrise:['#63468680','#ffad717a','#f6748252'],Day:['#468fff14','#ffffff00','#1641ad0c'],
  Sunset:['#2a1056bd','#ea647f89','#45114e94'],Night:['#020524ed','#0b1552b9','#050627dc']}[phase];
 stops.forEach((v,i)=>shade.addColorStop(i/2,v));fill(shade);
 if(phase==='Night')haze(.72,.15,.43,'#6582e04f');
 if(phase==='Sunrise')haze(.11,.35,.64,'#ffdea4ef');
 if(phase==='Sunset')haze(.92,.44,.55,'#ff963ccf');
 if(phase==='Day')haze(.12+x*.76,-.07,.42,effect==='Clear'?'#ffedac99':'#d7f0ff52');
 const tones={Clouds:'#526b9540',Cloudy:'#374f7e82',Rain:'#14294b92',Snow:'#b6ddff52',Fog:'#b1c6de76',Storm:'#0a0c36ae'};
 if(tones[effect])fill(tones[effect]);
 if(effect==='Storm')haze(.23,.18,.6,'#a488ff75');
 const mist=effect==='Fog'||effect==='Cloudy'||effect==='Clouds';
 if(mist){haze(.16,.27,.54,'#ffffff8a');haze(.84,effect==='Fog'?.65:.12,.48,'#d7deee96')}
 if(phase==='Night'&&mist)fill('#06153573');
 let seed=2145;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const rain=effect==='Rain'||effect==='Storm',snow=effect==='Snow';
 if(rain||snow||phase==='Night'&&!mist){
  g.lineCap='round';
  for(let i=0;i<(rain?640:snow?450:260);i++){
   const a=rand()*w,b=rand()*h,s=rand();
   g.beginPath();
   if(rain){
    g.strokeStyle='rgba(194,229,255,'+(.065+s*.22)+')';g.lineWidth=.55+s*.68;
    g.moveTo(a,b);g.lineTo(a-3-7*s,b+7+s*19);g.stroke()
   }else{
    g.fillStyle='rgba(246,251,255,'+(snow?.23+.68*s:.06+.64*s*(1-b/h))+')';
    g.arc(a,b,.38+(snow?2.45:.94)*s*s,0,Math.PI*2);g.fill()
   }
  }
 }
 return c.toDataURL('image/png')
}
function flowPaint(){
 const model=flowNow(),on=flowOn(),key=on?[model.phase,model.effect,model.x,sessionMode].join(':'):'off';
 if(flowKey!==key){
  flowKey=key;flowLayer=on?flowTexture(model):'';
  root.style.setProperty('--atmos',on?'url("'+flowLayer+'")':'none');
  if(sessionMode)send('flowLayer',flowLayer?flowLayer.split(',')[1]:'');
 }
 const base='url("'+studioScenes[sceneName()]+'")';
 root.style.setProperty('--wall',base);
 root.dataset.flow=on?model.phase:'Off';root.dataset.sky=on?model.effect:'';
 document.querySelectorAll('[data-flow-caption]').forEach(status=>status.textContent=flowCaption(model));
}
const flowGerman=()=>!native&&(document.documentElement.lang==='de'||navigator.language?.startsWith('de'));
const flowDE={Live:'Live',Sunrise:'Morgen',Day:'Tag',Sunset:'Abend',Night:'Nacht',Rain:'Regen',Snow:'Schnee',Fog:'Nebel',Storm:'Gewitter',Clouds:'Wolkig',Cloudy:'Bedeckt',Clear:'Klar'};
function flowCaption(m=flowNow()){
 const de=flowGerman();
 if(!flowOn())return de?'Originalbild':'Original wallpaper';
 const time=String(Math.floor(m.minute/60)).padStart(2,'0')+':'+String(m.minute%60).padStart(2,'0');
 const clock=de?'Nur Uhrzeit':'Clock only';
 const place=de&&flowPlace()?.name==='Current location'?'Aktueller Standort':flowPlace()?.name;
 const desc=m.fresh?place:flowWeather()&&flowPlace()?'Offline · '+clock:clock;
 return [flowDemo?(de?'Vorschau':'Preview'):time,de?flowDE[m.phase]:m.phase,de?flowDE[m.effect]:m.effect,flowDemo?'':desc].filter(Boolean).join(' · ')
}
function flowForm(){
 return '<div class="geo-entry"><div class="geo-row">'+btn('flowLocate',sym('locate-fixed',17)+' Use location')+
  '<input type="text" data-flow-city autocomplete="off" placeholder="Town or city" aria-label="Town or city" maxlength="86">'+
  btn('flowSearch',sym('search',17),'primary','Find city')+'</div><small>Location is optional. City searches and approximate coordinates go to Open-Meteo. Saved on this device.</small><div data-flow-results role="status"></div></div>'
}
function flowCard(){
 if(get('scene','Flow')!=='Flow')return '';
 const on=flowOn(),place=flowPlace();
 return '<div class="flow-block">'+row('sun-moon','Dynamic Flow','Follows local daylight and weather',toggleBtn('flowToggle',on))+
 (on?'<div class="flow-detail"><div class="flow-cover"><div><strong>Flow</strong><span data-flow-caption>'+esc(flowCaption())+'</span></div></div>'+
 '<div class="flow-presets">'+Object.entries(flowSamples).map(([v,i])=>'<button title="'+v+'" aria-pressed="'+((flowDemo||'Live')===v)+'" data-a="flowDemo:'+v+'">'+sym(i,17)+v+'</button>').join('')+'</div>'+
 '<small>Try a look for 30 seconds. Live follows the clock and the selected location.</small>'+
 row('cloud-sun','Weather sync',place?place.name+' · '+(flowWeather()?'every 30 min':'paused'):'Choose a location or use the clock only',toggleBtn('flowWeather',flowWeather()))+
 (flowWeather()?flowForm():'')+
 (place?'<div class="geo-row">'+(flowWeather()?btn('flowRefresh',sym('refresh-cw',16)+' Refresh'):'')+btn('forgetWeather','Forget location')+'</div>':'')+
 '<small data-flow-status>'+esc(flowStatus||'Weather by Open-Meteo · Locations by GeoNames')+'</small></div>':'')+'</div>'
}
function flowMessage(s,results=[]){
 flowStatus=s;flowResults=results;
 document.querySelectorAll('[data-flow-results]').forEach(el=>{
  el.innerHTML='<small>'+esc(s)+'</small>'+results.map((c,i)=>btn('flowChoose:'+i,sym('map-pin',16)+esc([c.name,c.admin1,c.country].filter(Boolean).join(', ')),'entry')).join('')
 });
 document.querySelectorAll('[data-flow-status]').forEach(el=>el.textContent=results.length?'':s)
}
function flowDialog(){
 menu='flowSetup';fly.hidden=false;fly.className='flow-setup';
 fly.innerHTML='<div class="flow-cover"><div><strong>Flow</strong><span>'+esc(flowCaption())+'</span></div></div><div class="stack"><h2>Weather for your desktop</h2><p>Choose your location to match Flow to sunrise, sunset and the weather.</p>'+flowForm()+btn('flowClock','Use clock only')+'</div>';
 sync()
}
function flowRefreshUI(){
 flowPaint();
 if(!native&&content('Welcome'))welcome();
 if(settingsPage==='Personalization'&&content('Settings')){
  const pane=content('Settings').querySelector('.pane'),scroll=pane?.scrollTop;
  settings();if(scroll)content('Settings').querySelector('.pane').scrollTop=scroll
 }
}
function flowExample(look){
 clearTimeout(flowTimer);flowDemo=look==='Live'?'':look;
 if(flowDemo)flowTimer=setTimeout(()=>flowExample('Live'),30000);
 flowPaint();
 document.querySelectorAll('[data-a^="flowDemo:"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==='flowDemo:'+(flowDemo||'Live')))
}
function flowPoll(){
 flowPaint();
 if(!flowOn()||!flowWeather()||!flowPlace()||flowBusy||Date.now()<flowRetry||!navigator.onLine)return;
 if(Date.now()-forecast.at>=FLOW_TTL||Date.now()<forecast.at)requestWeather(flowPlace(),'background')
}
function flowStart(){
 if(flowStarted)return;flowStarted=true;
 flowPoll();setInterval(flowPoll,60000);
 window.addEventListener('online',()=>{flowRetry=0;flowPoll()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)flowPoll()});
 if(flowOn()&&flowWeather()&&!flowPlace()&&get('welcomed',false)&&!content('Welcome')&&!get('flowAsked',false)){
  save('flowAsked',true);flowDialog()
 }
}
function flowFocusCity(msg){
 flowMessage(msg);
 const element=document.querySelector('#fly [data-flow-city]')||content('Settings')?.querySelector('[data-flow-city]');
 element?.focus()
}
function locateFlow(){
 const id=++flowSeq;
 const failure=()=>{if(id===flowSeq)flowFocusCity('Location unavailable. Enter your town or city instead.')};
 if(!navigator.geolocation){failure();return}
 flowMessage('Finding your approximate location…');
 if(native)send('requestLocation');
 navigator.geolocation.getCurrentPosition(p=>{
  if(id!==flowSeq)return;
  requestWeather({name:'Current location',latitude:+p.coords.latitude.toFixed(2),longitude:+p.coords.longitude.toFixed(2)},'flow')
 },failure,{enableHighAccuracy:false,maximumAge:600000,timeout:10000})
}
function flowAction(cmd){
 const [k,v]=cmd.split(':');
 if(k==='previewFlow'&&!native){
  save('dynamicFlow',true);switchScene('Flow');studioRefresh();welcome()
 }else if(k==='flowSetup')flowDialog();
 else if(k==='flowLocate')locateFlow();
 else if(k==='flowSearch'){
  const name=(document.querySelector('#fly [data-flow-city]')||content('Settings')?.querySelector('[data-flow-city]'))?.value.trim();
  if(name?.length>=2)requestWeather(name,'flow');else flowFocusCity('Enter at least two characters.')
 }else if(k==='flowChoose'){if(flowResults[v])requestWeather(flowResults[v],'flow')}
 else if(k==='flowDemo'&&Object.hasOwn(flowSamples,v))flowExample(v);
 else if(['flowWeather','flowToggle','flowClock','forgetWeather'].includes(k)){
  cancelClimate();flowStatus='';flowResults=[];save('flowAsked',true);
  if(k==='flowToggle')save('dynamicFlow',!get('dynamicFlow',true));
  if(k==='flowWeather')save('flowWeather',!flowWeather());
  if(k==='flowClock'){save('flowWeather',false);dismiss();if(content('Welcome'))welcome()}
  if(k==='forgetWeather'){
   forecast=null;cities=[];weather='Weather';weatherMessage='';
   for(const name of ['forecast','city','weather'])localStorage.removeItem(name);
   weatherApp();bar()
  }
  flowExample('Live');flowRefreshUI();flowPoll()
 }else if(k==='flowRefresh'&&flowPlace())requestWeather(flowPlace(),'flow');
 else return false;
 return true
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches('[data-flow-city]')){e.preventDefault();flowAction('flowSearch')}
});
function cancelClimate(){
 flowSeq++;climateJob++;climateController?.abort();flowBusy=false;flowRetry=0
}
async function requestWeather(city,source='weather'){
 const search=typeof city==='string',fromApp=source==='weather',auto=source==='background';
 if(!search&&!validPlace(city))return;
 cancelClimate();const job=climateJob,controller=climateController=new AbortController();
 flowBusy=true;
 const status=msg=>{if(fromApp){weatherMessage=msg;weatherApp()}else if(auto){flowStatus=msg;const el=document.querySelector('[data-flow-status]');if(el)el.textContent=msg}else flowMessage(msg)};
 if(!auto)status('Loading…');
 const stop=setTimeout(()=>controller.abort(),12000);
 const url=search?'https://geocoding-api.open-meteo.com/v1/search?count=6&name='+encodeURIComponent(city):
  'https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:city.latitude.toFixed(2),longitude:city.longitude.toFixed(2),timezone:'auto',forecast_days:7,current:'temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,sunrise,sunset',hourly:'temperature_2m,weather_code,precipitation_probability'});
 try{
  const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(job!==climateJob)return;
  if(search){
   const results=(data.results||[]).filter(validPlace).slice(0,6);
   if(fromApp)cityList({results});else flowMessage(results.length?'Select your town or city':'No results. Try another spelling.',results);
   return
  }
  if(!Number.isFinite(data.current?.temperature_2m)||!Number.isInteger(data.current?.weather_code)||
     typeof data.current?.time!=='string'||!['time','sunrise','sunset','temperature_2m_max','temperature_2m_min','precipitation_probability_max','weather_code'].every(k=>Array.isArray(data.daily?.[k])&&data.daily[k].length)||
     !['time','temperature_2m','weather_code','precipitation_probability'].every(k=>Array.isArray(data.hourly?.[k])&&data.hourly[k].length)||
     /[<>]/.test(JSON.stringify(data)))throw Error();
  const place={name:city.name,country:city.country||'',latitude:+city.latitude.toFixed(2),longitude:+city.longitude.toFixed(2)};
  if(source==='flow')save('flowWeather',true);
  save('flowAsked',true);save('city',place.name);
  gotForecast({city:place,data},auto);flowStatus='Updated '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · Open-Meteo';
  if(!auto){flowExample('Live');flowRefreshUI();if(menu==='flowSetup')dismiss();if(native&&content('Welcome'))welcome()}
  else status(flowStatus);
 }catch{
  if(job!==climateJob)return;
  flowRetry=Date.now()+5*60000;
  status('Open-Meteo unavailable. '+(flowNow().fresh?'Using recent weather.':'Using the clock.')+' Try again later.')
 }finally{clearTimeout(stop);if(job===climateJob)flowBusy=false}
}
