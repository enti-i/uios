'use strict';
let labSession=false,shellZoom=1,sessionMode=false, deadline=0, desktopItems=get('demoDesktop',[]);
const settingWords={Updates:'GitHub versions download update UIOS upgrade',Display:'monitor resolution brightness scaling scale screen rotation refresh night',Windows:'desktop maximize snap icons',Keyboard:'language input layout',Audio:'speaker microphone volume',Placement:'app launch positions window rules resize tile',Taskbar:'dock tray weather alignment search clock date seconds',Profiles:'save restore theme presets',Effects:'shadows border corners transparency motion',Personalization:'wallpaper weather location flow city icons style background appearance wallpaper color accent dark taskbar',Connections:'google calendar ai groq assistant',Network:'wifi internet',Accessibility:'motion text contrast'};
const node=id=>{const el=document.createElement('div');el.id=id;document.body.append(el);return el};
const surface=node('desktopItems'),banner=node('keepScreen');
banner.hidden=true;
function showDesktop(){
 const pref=[get('noDesktop',false),get('showDots',false),iconPrefix()];
 if(sessionMode){surface.innerHTML='';send('desktopPrefs',pref);return}
 surface.innerHTML=desktopItems.map((d,i)=>pref[0]||(!pref[1]&&d.name.startsWith('.'))?'':`<button data-di="${i}" data-a="deskOpen:${i}">${icon(d.link|| (d.dir?'Files':'Text Editor'))}<span>${esc(d.name.replace(/\.uide$/,''))}</span></button>`).join('')
}
function deskOpen(i){
 const d=desktopItems[i];if(!d)return;
 if(d.link){if(apps().some(a=>a.id===d.link))openApp(d.link);else notify('Shortcut target unavailable');return}
 if(d.symlink){hideApps();send('desktopLink',d.path);return}
 if(d.dir){if(!frames.has('Files')){files={path:d.path,items:[]};openApp('Files')}else{openApp('Files');browse(d.path)}}
 else if(/\.(png|jpe?g|gif|webp|bmp)$/i.test(d.name)&&native)send('photo',d.path);
 else if(native)act('file:'+d.path);else openApp('Text Editor')
}
function createDesk(k){
 menu='newDesk';fly.hidden=false;fly.className='confirm';
 fly.innerHTML=`<div class="stack"><h2>New ${k==='link'?'shortcut':k}</h2>${k==='link'?'<select id="deskApp">'+apps().map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select>':''}<input type="text" id="deskName" placeholder="Name">${btn('saveDesk:'+k,'Create','primary')}${btn('cancel','Cancel')}</div>`;
 if($('deskApp')){const a=$('deskApp');a.onchange=()=>$('deskName').value=a.selectedOptions[0].textContent;a.onchange()}
 sync();$('deskName').focus();$('deskName').onkeydown=e=>{if(e.key==='Enter')act('saveDesk:'+k)}
}
function homeSettings(){
 return `<div class="hero"><div><h1>UIOS</h1><p>UIDE 4 · ${esc(user)}</p></div>${icon('Start')}</div>`+['Personalization','Updates','Taskbar','Profiles','Effects','Display','Windows','Connections','Keyboard','Audio'].map(a=>row(categories[a],a,settingWords[a].split(' ').slice(0,3).join(' · '),tool('settings:'+a,'chevron-right','Open'))).join('')
}
function zoomPanel(){
 if(!native)return '';
 return row('zoom-in','UIDE scale','Taskbar and built-in apps · saved separately for window mode',`<select id="uiZoom">${[.8,.9,1,1.1,1.25,1.5,1.75,2].map(n=>'<option value="'+n+'" '+(n===shellZoom?'selected':'')+'>'+Math.round(n*100)+'%</option>').join('')}</select>`)
}
document.addEventListener('change',e=>{if(e.target.id==='uiZoom')send('zoom',Number(e.target.value))});
function displayPanel(){
 if(labSession)return row('monitor','Labwc displays','Manage monitor resolution and scale in wdisplays',btn('labDisplay','Open displays'));
 if(!sessionMode)return row('monitor','Window mode','Monitor settings are controlled by your current desktop. Sign in to UIOS to change them.');
 const opts=(arr,v,label=x=>x)=>arr.map(x=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(label(x))}</option>`).join('');
 const mode=m=>m?m.width+'x'+m.height+'@'+(m.refresh/1000).toFixed(3)+'Hz':'';
 const minX=Math.min(...displayInfo.map(o=>o.rect.x)),minY=Math.min(...displayInfo.map(o=>o.rect.y));
 const width=Math.max(...displayInfo.map(o=>o.rect.x+o.rect.width))-minX,height=Math.max(...displayInfo.map(o=>o.rect.y+o.rect.height))-minY;
 const scale=Math.min(440/width,136/height);
 return `<div class="between"><small>Saved per monitor setup · 20 second preview</small>${btn('displayRefresh','Detect')}</div>`+(displayInfo.length?`<div class="map"><div style="width:${width*scale}px;height:${height*scale}px">${displayInfo.map(({rect:r},i)=>`<button data-a="locate:${i}" style="left:${(r.x-minX)*scale}px;top:${(r.y-minY)*scale}px;width:${r.width*scale}px;height:${r.height*scale}px">${i+1}</button>`).join('')}</div></div>`:'')+displayInfo.map((o,i)=>{
 const modes=[...new Set([mode(o.current_mode),...(o.modes||[]).map(mode)])];
 return `<div class="card stack screen" id="display-${i}"><h2>${i+1} · ${esc([o.name,o.make,o.model].filter(Boolean).join(' '))}</h2>
 <label>Resolution and refresh<select data-field="mode">${opts(modes,mode(o.current_mode),x=>x.replace('@',' · ')||'Automatic')}</select></label>
 <label>Scale<select data-field="scale">${opts([...new Set([.75,1,1.25,1.5,1.75,2,2.25,2.5,3,o.scale])].sort((a,b)=>a-b),o.scale,n=>+(n*100).toFixed(2)+'%')}</select></label>
 <label>Rotation<select data-field="transform">${opts([...new Set(['normal','90','180','270',o.transform])],o.transform)}</select></label>
 <div class="row wrap">X <input type="number" data-field="x" value="${o.rect.x}"> Y <input type="number" data-field="y" value="${o.rect.y}">${i?btn('rightOf:'+i,'Right of previous'):''}</div>
 ${btn('displayApply:'+i,'Preview changes','primary')}</div>`
 }).join('')
}
setInterval(()=>{if($('remaining'))$('remaining').textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000))+'s'},250);
function event4(k,v){
 if(k==='init'){labSession=!!v.lab;shellZoom=v.zoom||1;sessionMode=!v.windowed;showDesktop()}
 if(k==='zoom'){shellZoom=v;updateHitboxes();if(settingsPage==='Display')settings();return true}
 if(k==='keyboardSaved'){save('keyboardLayout',v);notify('Keyboard','Layout saved · '+v);return true}
 if(k==='displayInfo'){displayInfo=v;if(settingsPage==='Display')settings();return true}
 if(k==='displayPending'){
 deadline=Date.now()+20000;banner.hidden=!v;
 banner.innerHTML=v?'Keep display changes? <b id="remaining">20s</b>'+btn('displayKeep','Keep','primary')+btn('displayUndo','Revert'):'';
 if(v)openApp('Settings');sync();return true
 }
 if(k==='desktopItems'){desktopItems=v;showDesktop();return true}
 if(k==='desktopOpen'){deskOpen(v);return true}
 if(k==='paste'){pasteTerminal(v);return true}
 if(k==='askResult'||k==='askError'){
 aiBusy=false;if(k==='askResult')historyAI.push({role:'assistant',content:String(v)});else{historyAI.pop();notify('Assistant',v)}
 drawChat();return true
 }
 if(k==='googleResult'||k==='googleError'){
 googleBusy=false;
 if(k==='googleResult'){googleState=v;if(v.connected&&v.month!==monthKey())syncGoogle('list')}
 else notify('Google Calendar',v);
 if(content('Calendar'))agenda();return true
 }
 return false
}
function pasteTerminal(text){
 const current=term;if(!current)return;
 const paste=()=>{if(current===term){current.focus();current.paste(text)}};
 if(/[\r\n\x1b]/.test(text))confirmAction('Paste into Terminal?',text.slice(0,320)+' · Line breaks may execute commands.',paste);
 else paste()
}
function act4(cmd){
 const [k,v]=cmd.split(':');
 switch(k){
 case 'labDisplay':hideApps();send('labDisplay');break;
 case 'ctxMin':case 'ctxMax':raise(ctxApp);act(k==='ctxMax'?'max':'min');break;
 case 'activate':hideApps();send('activate',+v);break;
 case 'locate':$('display-'+v).scrollIntoView({block:'nearest'});break;
 case 'rightOf':{const r=displayInfo[v-1].rect,b=$('display-'+v);b.querySelector('[data-field=x]').value=r.x+r.width;b.querySelector('[data-field=y]').value=r.y;break}
 case 'deskOpen':deskOpen(+v);break;
 case 'newDesk':createDesk(v);break;
 case 'saveDesk':{
 const n=$('deskName').value.trim(),link=$('deskApp')?.value||'';
 if(!n||n.includes('/')||['.','..'].includes(n)){notify('Invalid name');break}
 if(native)send('desktopChange',[v,n,link]);
 else{desktopItems.push({name:n,link,dir:v==='folder',path:n});save('demoDesktop',desktopItems);showDesktop()}
 dismiss();break}
 case 'deskTrash':{const d=desktopItems[v];if(!d)break;
 confirmAction('Move to Trash?',d.name,()=>{if(native)send('desktopChange',['trash',d.name,'']);else{desktopItems=desktopItems.filter(i=>i!==d);save('demoDesktop',desktopItems);showDesktop()}});break}
 case 'termCopy':if(term?.hasSelection()){if(native)send('termCopy',term.getSelection());else navigator.clipboard.writeText(term.getSelection()).catch(()=>notify('Clipboard unavailable'))}else notify('Select terminal text first');break;
 case 'termPaste':if(native)send('termPaste');else navigator.clipboard.readText().then(pasteTerminal).catch(()=>notify('Clipboard unavailable'));break;
 case 'today':case 'day':case 'month':setTimeout(()=>{if(googleState.connected&&googleState.month!==monthKey())syncGoogle('list')});return false;
 case 'syncGoogle':syncGoogle(v);break;
 case 'createEvent':addEvent();break;
 case 'removeEvent':save('events',get('events',[]).filter(t=>t.id!==+v));agenda();break;
 case 'aiSend':askAI();break;
 case 'aiClear':if(!aiBusy){historyAI=[];aiKey='';assistant()}break;
 case 'focusStart':startTimer();break;
 case 'focusStop':clearInterval(focusTick);focusTick=0;focusEnd=0;focusApp();break;
 case 'calcMode':calcMode=v;calcUI();break;
 case 'reuse':operand=null;op='';calcMode='Standard';display=get('mathHistory',[])[v].result;replace=true;calcUI();break;
 case 'clearMath':save('mathHistory',[]);calcUI();break;
 case 'storeView':storeView=v;storeApp();break;
 case 'welcomeStep':welcomeStep=+v;welcome();break;
 case 'welcomeTheme':save('dark',v==='dark');applyPrefs();welcome();break;
 default:return false
 }
 return true
}
let calcMode='Standard',memory=0;
function calcUI(){
 const science=calcMode==='Scientific';
 content('Calculator').innerHTML=`<div class="stack maths"><div class="row">${['Standard','Scientific','History'].map(m=>btn('calcMode:'+m,m,m===calcMode?'chosen':'')).join('')}</div>
 <small id="formula">${operand??''} ${op} ${memory?' · M '+memory:''}</small><output id="display" class="display">${display}</output>
 ${calcMode==='History'?get('mathHistory',[]).map((x,i)=>btn('reuse:'+i,esc(x.expr+' = '+x.result))).join('')+btn('clearMath','Clear history'):
 '<div class="grid calc">'+((science?'sin cos tan π ln log √ x² ':'')+'MC MR M+ M− C ⌫ % ÷ 7 8 9 × 4 5 6 − 1 2 3 + ± 0 . =').split(' ').map(k=>btn('calc:'+k,k,k==='='?'primary':'')).join('')+'</div>'}
 ${science?'<small>Angles in degrees · operations in input order</small>':''}</div>`
}
function calculate(k){
 let n=Number(display),expr='';
 const fmt=x=>Number.isFinite(x)?String(+x.toPrecision(13)):'Error';
 if(k==='C'||!Number.isFinite(n)){operand=null;op='';replace=true;display='0';n=0;if(k!=='C'&&!/^[0-9.]$/.test(k))return calcUI()}
 if(/^[0-9.]$/.test(k)){
 if(replace){display='0';replace=false}
 if(k==='.'&&!display.includes('.'))display+='.';
 if(k!=='.'&&display.length<16)display=display==='0'?k:display+k
 }else if(k==='⌫'){display=replace?'0':display.slice(0,-1).replace(/^−?$|^-$/,'0');replace=false}
 else if(k==='MC')memory=0;
 else if(k==='MR'){display=fmt(memory);replace=false}
 else if(k==='M+'||k==='M−'){memory+=k==='M+'?n:-n;replace=true}
 else if(['+','−','×','÷','='].includes(k)){
 if(op&&operand!==null&&!replace){
 expr=operand+' '+op+' '+display;
 n={'+':operand+n,'−':operand-n,'×':operand*n,'÷':operand/n}[op];
 display=fmt(n)
 }
 operand=k==='='||!Number.isFinite(n)?null:n;op=operand===null?'':k;replace=true
 }else if(k!=='C'){
 const rad=n*Math.PI/180;
 const value={'±':-n,'%':(op==='+'||op==='−'?operand:1)*n/100,'√':Math.sqrt(n),'x²':n*n,π:Math.PI,sin:Math.sin(rad),cos:Math.cos(rad),tan:Math.abs(Math.cos(rad))<1e-14?NaN:Math.tan(rad),ln:Math.log(n),log:Math.log10(n)}[k];
 expr=k+'('+display+')';display=fmt(value);replace=false
 }
 if(expr&&display!=='Error')save('mathHistory',[{expr,result:display},...get('mathHistory',[])].slice(0,80));
 if(calcMode==='History'){calcMode='Standard';return calcUI()}
 $('display').textContent=display;$('formula').textContent=(operand??'')+' '+op+(memory?' · M '+memory:'')
}
const pad=x=>String(x).padStart(2,'0'),dateKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),monthKey=()=>dateKey(selected).slice(0,7);
let googleBusy=false,googleState={connected:false,events:[]};
function syncGoogle(op,event=null){
 if(!native||googleBusy)return;
 googleBusy=true;send('google',[op,monthKey(),event]);if(content('Calendar'))agenda()
}
function agenda(){
 const date=dateKey(selected),items=[...get('events',[]),...googleState.events].sort((a,b)=>a.start.localeCompare(b.start));
 const on=(d,e)=>e.start.slice(0,10)<=d&&e.end>d+'T00:00';
 content('Calendar').innerHTML=`<div class="agenda"><div>${calendar()}<hr><div class="row wrap">${googleBusy?'Waiting for Google…':googleState.connected?btn('syncGoogle:list','Refresh')+btn('syncGoogle:off','Disconnect'):native?btn('syncGoogle:connect',sym('calendar')+' Connect Google Calendar'):'Google sync available in UIOS'}</div><small>${googleState.connected?'Primary calendar · '+esc(googleState.month):'Local events stay on this device. Google requires an OAuth client in ~/.config/uide/google.json.'}</small></div>
 <div class="stack"><h2>${selected.toLocaleDateString([],{weekday:'long',day:'numeric',month:'long'})}</h2>
 ${items.filter(e=>on(date,e)).map(e=>row(e.google?'cloud':'calendar',e.title,(e.start.length===10?'All day':e.start.slice(11)+' – '+e.end.slice(11))+(e.google?' · Google':''),e.google?'':tool('removeEvent:'+e.id,'trash-2','Remove'))).join('')||'<p class="sub">No plans yet</p>'}
 <input type="text" id="eventName" placeholder="Add an event"><div class="row wrap"><input type="time" value="09:00" id="eventStart"> – <input type="time" value="10:00" id="eventEnd"></div>
 <select id="eventDest"><option>Local</option>${googleState.connected?'<option>Google</option>':''}</select>${btn('createEvent','Add event','primary')}</div></div>`;
 content('Calendar').querySelectorAll('.days button').forEach((b,i)=>b.classList.toggle('eventDay',items.some(e=>on(monthKey()+'-'+pad(i+1),e))))
}
function addEvent(){
 const title=$('eventName').value.trim(),d=dateKey(selected)+'T',start=d+$('eventStart').value,end=d+$('eventEnd').value;
 if(!title||start.length!==16||end.length!==16||start>=end)return notify('Enter a title and a valid time range');
 const event={title,start,end,id:Date.now()};
 if($('eventDest').value==='Google')syncGoogle('add',event);else{save('events',[...get('events',[]),event]);agenda()}
}
const models={Google:'gemini-2.5-flash',Groq:'llama-3.3-70b-versatile',OpenRouter:'openrouter/auto'};
let aiProvider=get('aiProvider','Google'),aiKey='',historyAI=[],aiBusy=false;
function assistant(){
 content('Assistant').innerHTML=`<div class="stack ai"><div class="between"><h2>UIOS Assistant</h2>${btn('aiClear','Clear chat & key')}</div><div class="row wrap"><select id="provider" ${aiBusy?'disabled':''}>${Object.keys(models).map(n=>'<option '+(n===aiProvider?'selected':'')+'>'+n+'</option>').join('')}</select><input id="model" type="text" placeholder="Model ID"><input type="password" id="keyAI" autocomplete="off" placeholder="API key"></div><small>Session only · Sends up to 16 messages to the selected provider. Usage may cost money.</small>
 <div class="stack" id="chat"></div><div class="row"><textarea id="question" placeholder="Ask a question · Shift + Enter for a new line"></textarea>${btn('aiSend',sym('send'),'primary','Send')}</div></div>`;
 $('provider').onchange=e=>{aiProvider=save('aiProvider',e.target.value);aiKey='';historyAI=[];assistant()};
 $('model').value=get('model'+aiProvider,models[aiProvider]);$('keyAI').value=aiKey;
 $('question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();askAI()}};drawChat()
}
function drawChat(){
 if(!$('chat'))return;
 $('chat').innerHTML=historyAI.map(m=>`<div class="card ${m.role}">${esc(m.content)}</div>`).join('')+(aiBusy?'<small>Thinking…</small>':'')||'<div class="hero"><h1>How can I help?</h1>'+sym('sparkles',46)+'</div>';
 $('chat').scrollTop=$('chat').scrollHeight
}
function askAI(){
 if(aiBusy)return;
 const q=$('question').value.trim(),model=$('model').value.trim();
 aiKey=$('keyAI').value.trim();
 if(!native)return notify('Open the UIOS desktop to connect');
 if(!aiKey||!model||!q)return notify('Enter a key, model and message');
 save('model'+aiProvider,model);historyAI.push({role:'user',content:q});
 $('question').value='';aiBusy=true;drawChat();send('ask',[aiProvider,aiKey,model,historyAI.slice(-16)])
}
let focusEnd=0,focusTick=0;
function startTimer(){
 const minutes=Number($('minutes').value);
 if(!(minutes>=1&&minutes<=180))return notify('Choose 1–180 minutes');
 clearInterval(focusTick);focusEnd=Date.now()+minutes*60000;focusApp();
 focusTick=setInterval(()=>{if(Date.now()>=focusEnd){clearInterval(focusTick);focusEnd=0;notify('Focus','Session complete');if(content('Focus'))focusApp()}else updateFocus()},500)
}
function updateFocus(){
 const s=Math.ceil((focusEnd-Date.now())/1000);if($('remainingFocus')&&focusEnd)$('remainingFocus').textContent=pad(Math.floor(s/60))+':'+pad(s%60)
}
function focusApp(){
 content('Focus').innerHTML=`<div class="stack"><div class="hero"><h1 id="remainingFocus">Focus timer</h1>${sym('timer',50)}</div><label>Minutes <input type="number" id="minutes" min="1" max="180" value="25"></label>${btn('focusStart',focusEnd?'Restart':'Start','primary')}${btn('focusStop','Reset')}<small>The timer continues while the desktop is running.</small></div>`;updateFocus()
}
function render4(a){
 if(a==='Storage')storageApp();
 else if(a==='Compare')compareApp();
 else if(a==='Board')projectBoard();
 else if(a==='Workspaces')scenes();
 else if(a==='Calendar')agenda();
 else if(a==='Assistant')assistant();
 else if(a==='Calculator')calcUI();
 else if(a==='Focus')focusApp();
 else if(a==='World Clock')zoneStudio(content(a));
 else if(a==='Text Tools'){
 content(a).innerHTML='<div class="stack"><div class="row wrap" id="transforms"></div><textarea style="height:260px" id="textTools" placeholder="Paste text here"></textarea><small id="statText"></small></div>';
 const t=$('textTools');t.oninput=()=>$('statText').textContent=t.value.length+' characters · '+(t.value.match(/\S+/g)||[]).length+' words';
 for(const [name,fn] of Object.entries({'Uppercase':s=>s.toUpperCase(),'Lowercase':s=>s.toLowerCase(),'Sort lines':s=>s.split('\n').sort().join('\n'),'Unique lines':s=>[...new Set(s.split('\n'))].join('\n'),'Format JSON':s=>JSON.stringify(JSON.parse(s),null,2)})){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{try{t.value=fn(t.value);t.oninput()}catch{notify('Invalid JSON')}};$('transforms').append(b)
 }
 }else return false;
 return true
}
function previewHome(){
 const de=flowGerman();
 const tr=(en,ger)=>de?ger:en;
 const label=flowDE;
 const loc=flowPlace();
 const on=flowOn();
 const modes=Object.entries(flowSamples).map(([v,i])=>
  '<button class="sky-pick" data-a="flowDemo:'+v+'" aria-pressed="'+((flowDemo||'Live')===v)+'">'+sym(i,19)+'<span>'+(de?label[v]:v)+'</span></button>').join('');
 const version='UIOS · Preview '+PREVIEW_LABEL;
 if(de)frames.get('Welcome').querySelector('header strong').textContent='Willkommen';
 const hero='<div class="pv-hero"><div class="pv-identity">'+icon('Start')+'<b>'+version+'</b></div>'+
  '<div><h1>Dynamic Flow</h1><div class="pv-conditions" data-flow-caption>'+esc(flowCaption())+'</div></div></div>';
 const selector=on?'<div class="pv-controls">'+modes+'</div>':
  '<div class="pv-tools">'+btn('previewFlow',tr('Turn on Dynamic Flow','Dynamic Flow aktivieren'),'primary')+'</div>';
 const mode=tr('Try a sky for 30 seconds','Wetter für 30 Sekunden testen');
 const headline=on?mode:tr('You have a different wallpaper selected.','Ein anderer Hintergrund ist aktiv.');
 const city=loc&&flowWeather()?(loc.name==='Current location'?tr('Current location','Aktueller Standort'):loc.name):tr('Choose a location','Standort wählen');
 const cards='<div class="pv-pages">'+
  btn('app:Files',sym('folder-open',22)+'<span><b>Files</b><small>'+tr('Search & tools','Suche & Tools')+'</small></span>'+sym('chevron-right',17))+
  btn('flowSetup',sym('map-pin',22)+'<span><b>'+esc(city)+'</b><small>'+tr('Local time & weather','Ortszeit und Wetter')+'</small></span>'+sym('chevron-right',17))+
  btn('settings:Updates',sym('refresh-cw',22)+'<span><b>Updates</b><small>GitHub · enti-i/uios</small></span>'+sym('chevron-right',17))+'</div>';
 const themes=['light','dark'].map(t=>btn('welcomeTheme:'+t,sym(t==='dark'?'moon':'sun',17),
  get('dark',false)===(t==='dark')?'chosen':'',t==='dark'?tr('Dark','Dunkel'):tr('Light','Hell'))).join('');
 const actions='<div class="pv-tools"><div class="pv-theme">'+themes+'</div><div class="pv-next">'+
  btn('welcomeStep:1',tr('Setup','Einrichten'))+btn('finish',tr('Open desktop','Zum Desktop')+sym('arrow-right',16),'primary')+'</div></div>';
 content('Welcome').innerHTML='<div class="pv-home">'+hero+'<div class="pv-section"><div class="between"><strong>'+headline+'</strong>'+
  btn('settings:Personalization',sym('sliders-horizontal',17),'',tr('Personalization','Anpassen'))+'</div>'+selector+'</div>'+cards+actions+'</div>'
}
let welcomeStep=0;
function welcome(){
 if(!native&&welcomeStep===0)return previewHome();
 const pages=[['Welcome to UIOS','Meet your desktop, UIDE 4.','Choose a look'],['Your workspace','Make room for what matters.','Set up your desktop'],['Ready to go','Press Super + Space to open Start.','Explore your apps']];
 const [title,subtitle,label]=pages[welcomeStep];
 const cards=welcomeStep===0?['light','dark'].map(t=>btn('welcomeTheme:'+t,sym(t==='dark'?'moon':'sun',24)+(t==='dark'?'Dark':'Light'),get('dark',false)===(t==='dark')?'chosen':'')).join(''):
 (welcomeStep===1?['Display','Keyboard','Windows','Personalization']:['Calendar','Assistant','Store','Files']).map(a=>btn((welcomeStep===1?'settings:':'app:')+a,(welcomeStep===1?sym(categories[a]):icon(a))+a)).join('');
 content('Welcome').innerHTML=`<div class="stack"><div class="hero intro"><div>${icon('Start')}<h1>${title}</h1><p>${subtitle}</p></div></div><div class="between"><h2>${label}</h2><small>${welcomeStep+1} / 3</small></div><div class="cards">${cards}</div>${welcomeStep===0&&flowOn()?row('cloud-sun','Dynamic Flow',flowPlace()&&flowWeather()?flowPlace().name:flowWeather()?'Choose a city for daylight and weather':'Clock only',btn('flowSetup','Set location')):''}<div class="between">${welcomeStep?btn('welcomeStep:'+(welcomeStep-1),'Back'):btn('finish','Skip setup')}${welcomeStep===2?btn('finish','Get started','primary'):btn('welcomeStep:'+(welcomeStep+1),'Next →','primary')}</div></div>`
}
storeApps.push(['Thunderbird','org.mozilla.Thunderbird','Email'],['Signal','org.signal.Signal','Messaging'],['Flatseal','com.github.tchx84.Flatseal','Permissions'],['Bottles','com.usebottles.bottles','Windows apps'],['Disk Usage Analyzer','org.gnome.baobab','Disk usage'],['PDF Arranger','com.github.jeromerobert.pdfarranger','Organize PDFs'],['HandBrake','fr.handbrake.ghb','Video conversion'],['Obsidian','md.obsidian.Obsidian','Notes'],['Steam','com.valvesoftware.Steam','Games'],['Spotify','com.spotify.Client','Music']);
let storeView='Discover',storeQuery='';
function storeApp(){
 const c=content('Store');if(!c)return;
 c.innerHTML=`<div class="stack"><div class="hero"><div><h1>UIOS Store</h1><p>Curated for your desktop</p></div>${sym('shopping-bag',52)}</div><div class="row wrap">${['Discover','Creative','Work','Installed'].map(n=>btn('storeView:'+n,n,storeView===n?'chosen':'')).join('')}<input type="text" id="storeSearch" placeholder="Find an app"></div><small>User Flatpaks · Installing adds Flathub if needed. Installed shows catalog matches.</small><p>${esc(storeStatus)}</p><div id="storeList" class="cards"></div></div>`;
 const search=$('storeSearch');search.value=storeQuery;
 search.oninput=()=>{
 storeQuery=search.value;
 $('storeList').innerHTML=storeApps.map(([name,id,desc],i)=>{
 const has=installed.includes(id),category=[2,4,5,6,7,8,9,16].includes(i)?'Creative':'Work';
 if(![category,'Discover',has?'Installed':''].includes(storeView)||![name,id,desc].join(' ').toLowerCase().includes(storeQuery.toLowerCase()))return '';
 return `<div class="card stack"><div class="row">${catalog.some(a=>a.id===id+'.desktop')?icon(id+'.desktop'):sym(['globe','file-text','image','play','brush','pen-tool','headphones','video','box','film','mail','message-circle','shield','app-window','hard-drive','file','clapperboard','notebook','gamepad','music'][i],27)}<div><b>${name}</b><br><small>${desc}</small></div></div><small class="clip" title="${id}">${id}</small><div class="row wrap">${(has?['run','update','uninstall']:['install']).map(op=>btn('store:'+i+':'+op,op,'chosen')).join('')}</div></div>`
 }).join('')||'<small>No matching apps</small>'
 };search.oninput()
}
applyPrefs();showDesktop();bar();setInterval(tick,200);send('ready');
if(!native){document.body.classList.add('preview');const fresh=get('previewSeen','')!==PREVIEW_LABEL;
 if(get('welcomed',false)&&!fresh)toggle('start');else openApp('Welcome');
 save('previewSeen',PREVIEW_LABEL);flowStart()}
