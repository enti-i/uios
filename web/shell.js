
'use strict';
const $=id=>document.getElementById(id),root=document.documentElement;
const native=window.webkit?.messageHandlers?.uide;
const get=(k,f)=>{try{return JSON.parse(localStorage[k])??f}catch{return f}};
const save=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch{}return v};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6',power:'M12 2v10M6 5a9 9 0 1 0 12 0',wifi:'M2 8q10-9 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 20h.1',sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q6 7 0 14',battery:'M2 7h18v10H2zM22 10v4M5 10h10v4H5z',view:'M2 4h14v14H2zM19 7h3v14H8',bt:'M5 6l13 11-6 5V2l6 5L5 18',sun:'M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M12 1v2M12 21v2M1 12h2M21 12h2',moon:'M20 15Q9 17 9 3A9 9 0 1 0 20 15Z',up:'M5 15l7-7 7 7',bell:'M4 18h16l-2-4V9a6 6 0 1 0-12 0v5zM10 21h4'};
const g=k=>`<svg class="glyph" viewBox="0 0 24 24"><path d="${glyphs[k]}"/></svg>`;
const built=['Files','Photos','Media Player','Text Editor','Browser','Notes','Calendar','Terminal','Settings','Calculator','Clock','Tasks','Monitor','Weather','Network','Audio','Bluetooth','Paint','Capture','Office','Store','Welcome','Colors','Convert','Assistant','Focus','World Clock','Text Tools','Board','Storage','Workspaces','Compare'];
const icon=k=>{const local=built.includes(k)||k==='Start'||k==='File manager';const a=local?null:catalog.find(a=>a.id===k);const key=k;if(local)k=iconPrefix()+(k==='File manager'?'Files':k);const src=local?`icons/${k==='File manager'?'Files':k}.svg`:a?.icon?.startsWith('data:image/png;base64,')?a.icon:'icons/App.svg';return `<img alt="" data-icon="${esc(key)}" src="${esc(src)}">`};
const isOrbit=w=>/^(org\.uios\.orbit|uide-browser|orbit[.]py)([.]desktop)?$/i.test(w.desktop||w.app||'');
const isPulse=w=>/^(org\.uios\.pulse|uide-player)([.]desktop)?$/i.test(w.desktop||w.app||'');
const windowIcon=w=>icon(isPulse(w)?'Media Player':isOrbit(w)?'Browser':w.desktop||w.app);
const btn=(a,t,c='',title='')=>`<button data-a="${esc(a)}" class="${c}" title="${esc(title)}">${t}</button>`;
let displayInfo=[];
let state={},wins=[],catalog=[],user='Local user',notes=get('notes',''),menu='',z=5,active='',page=0,all=false,more=false,weather=get('weather','Weather'),accent='',files={path:'.',items:[]};
let recent=get('recent',[]),counts=get('counts',{}),alerts=[],dnd=get('dnd',false),selected=new Date(),calOpen=true;
const frames=new Map(),fly=$('fly'),desk=$('desk');
const layouts=[[[0,0,.5,1],[.5,0,.5,1]],[[0,0,.7,1],[.7,0,.3,1]],[[0,0,1/3,1],[1/3,0,1/3,1],[2/3,0,1/3,1]],[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]]];
function send(k,v=null){if(native)native.postMessage(JSON.stringify([k,v]));else if(!['ready','overlay'].includes(k))notify('Desktop session required', 'Open UIDE from the Linux login screen for this control.')}
function theme(){
 root.classList.toggle('light',!get('dark',false));root.classList.toggle('classic',get('classic',false));
 root.style.setProperty('--accent',accent?(get('dark',false)?accent:`color-mix(in srgb,${accent},black 33%)`):'')
}
function notify(title,body=''){
 alerts.unshift({title,body,time:new Date().toLocaleTimeString()});alerts.length=Math.min(50,alerts.length);
 if(!dnd){$('toast').innerHTML=`<strong>${esc(title)}</strong><p>${esc(body)}</p>`;$('toast').hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('toast').hidden=true,get('longToast',false)?8000:3200)}
 if(menu==='alerts')center()
}
function receive(k,v){
 if(k==='uiUpdate'){updateReceived(v);return}
 if(k==='usage'){drawUsage(v);return}if(k==='pair'){loadPair(v);return}
 if(k==='matches'){searchResults(v);return}if(event4(k,v))return;
 if(k==='init'){if(v.keyboard)save('keyboardLayout',v.keyboard)}
 if(k==='windows'){
 const same=wins.length===v.length&&v.every((w,i)=>['id','title','desktop','app','focus','ws','maxed'].every(k=>w[k]===wins[i][k]));
 wins=v;if(same)return
 }
 if(k==='photo'){showNativePhoto(v);return}
 if(k==='sessions'){menu='accounts';fly.className='accounts';fly.hidden=false;fly.innerHTML='<div class="stack"><h2>Switch user</h2>'+v.map(([id,n])=>btn('switchTo:'+id,sym('user')+esc(n))).join('')+'<p class="sub">To start a new login, save your work and sign out.</p>'+btn('power:Log out','Sign out')+btn('cancel','Cancel')+'</div>';sync();return}
 if(k==='term'){term?.write(Uint8Array.from(atob(v),c=>c.charCodeAt(0)));return}
 if(k==='termEnd'){term?.writeln('\r\n[Shell exited]');return}
 if(k==='devices'){devices={...devices,...v};redrawDevices()}
 if(k==='installed'){installed=v;storeStatus='';if(frames.has('Store'))storeApp()}
 if(k==='init'){if(v.windowed)document.body.classList.add('preview');else if(v.scene)save('scene',v.scene);catalog=v.apps;showDesktop();user=v.user;notes=v.notes;accent=v.accent;applyPrefs();if(!get('welcomed',false))openApp('Welcome');if(menu==='start')start();flowStart()}
 if(k==='status'){state={...state,...v};if(menu==='quick'&&!sub&&!document.querySelector('input:active'))quick();monitor()}
 if(k==='windows'){wins=v;if(menu==='tasks')tasks()}
 if(k==='desktop'){context(v[0],v[1],document.body,v[2]);return}
 if(k==='key'){if(windowKey(v))return;if(built.includes(v)){openApp(v);return}if(v==='switch'&&menu==='switch')cycle();else toggle(v)}
 if(k==='filePeek'){showPeek(v);return}
 if(k==='latestFiles'){timelineFiles=v;drawLatest();return}
 if(k==='files'){if(native&&v.path!==locationPath)return;files=v;selection.clear();showFiles();if(v.path==='.')send('latestFiles')}
 
 if(k==='places') {places=v;if(frames.has('Files'))showFiles()}
 if(k==='forecast')gotForecast(v);
 if(k==='cities')cityList(v);
 if(k==='weatherError'){weatherMessage=v;weatherApp()}
 if(k==='accent'){accent=v;applyPrefs()}
 if(k==='airplane')state.airplane=v;
 if(k==='weather'){weather=save('weather',v);notify('Weather',v);if(frames.has('Weather'))render('Weather')}
 if(k==='error'){if(storeStatus){storeStatus=v;if(frames.has('Store'))storeApp()}notify('UIDE',v)}
 if(k==='notification')notify(v[0],v[1])
 bar()
}
function sync(){
 updateHitboxes();
 const open=!banner.hidden||!ctx.hidden||!!menu||[...frames.values()].some(f=>!f.hidden);
 document.body.classList.toggle('overlay',open);if(sync.last!==open){sync.last=open;send('overlay',open)}bar()
}
function hideApps(){frames.forEach(f=>f.hidden=true);active='';dismiss()}
function dismiss(){menu='';fly.hidden=true;fly.innerHTML='';sync()}
function toggle(v){
 if(menu===v)return dismiss();if(v==='quick')sub='';
 menu=v;fly.className=v;fly.hidden=false;fly.scrollTop=0;all=more=false;page=0;
 ({start,quick,alerts:center,tasks,snap:picker,switch:switcher,power,overflow}[v]||dismiss)();sync()
}
function tick(){
 const d=new Date();if($('time')&&(tick.sec!==d.getSeconds()||!$('time').firstChild)){tick.sec=d.getSeconds();$('time').innerHTML=studioClock(d)}
 if($('clock'))$('clock').textContent=d.toLocaleTimeString();
 if($('watch'))$('watch').textContent=((elapsed+(since?Date.now()-since:0))/1000).toFixed(1)+' s'
}
function bar(){
 $('weather').innerHTML=btn('app:Weather',icon('Weather')+`<span class="clip">${esc(weather.slice(0,22))}</span>`);
 const offset=$('dock').scrollLeft; $('dock').innerHTML=btn('menu:start',icon('Start'),menu==='start'?'active':'','Start')+btn('search',g('search')+' Search','search')+btn('menu:tasks',g('view'),'','Task View')+
 [...new Set(['Files','Browser','Terminal','Notes','Settings',...get('pins',[]),...frames.keys()])].filter(a=>a!=='Browser'||!wins.some(isOrbit)).map(a=>btn('dock:'+a,icon(a),frames.has(a)?'running '+(active===a&&!frames.get(a).hidden?'active':''):'',a)).join('')+
 wins.map(w=>btn('focus:'+w.id,windowIcon(w),'running '+(w.focus?'active':''),w.title)).join('');
 $('dock').scrollLeft=offset; $('tray').innerHTML=btn('menu:overflow',g('up'),'','More')+btn('menu:quick',g('wifi')+g('bt')+g('sound')+g('battery'),'','Quick settings • '+(state.battery||''))+btn('menu:alerts','<span id="time"></span>'+ (alerts.length?g('bell'):''), '','Notifications and calendar')+btn('desktopToggle','','peek','Show / restore desktop');tick()
}
function apps(){return [...built.map(id=>({name:id==='Browser'?'Orbit Browser':id==='Media Player'?'Pulse Media Player':id,id})),...catalog.filter(a=>!['org.uios.Orbit.desktop','org.uios.Pulse.desktop'].includes(a.id))]}
function item(a,grid=false){return btn('app:'+a.id,icon(a.id)+`<span class="clip">${esc(a.name)}</span>`,grid?'app':'entry',a.name)}
function start(){
 fly.innerHTML=`<div><input id="query" type="text" placeholder="Search apps, recent files and the web" autocomplete="off"><section id="results" class="stack"></section><div class="foot between"><button data-a="account" class="row" title="Switch account"><b class="avatar">${esc(user[0].toUpperCase())}</b>${esc(user)}</button>${btn('power',g('power'),'','Power')}</div></div>`;
 $('query').oninput=()=>{page=0;results()};$('query').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('[data-a^="app:"],[data-a^="file:"],[data-a="web"]')?.click()};
 results()
}
function results(){
 const q=$('query').value.trim().toLowerCase(),list=apps(),res=$('results');
 if(all||q){
 let filtered=list.filter(a=>a.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 res.innerHTML=`<div class="between"><h2>${q?'Results':'All apps'}</h2>${btn('back','‹ Back')}</div><div style="max-height:430px;overflow:auto">${filtered.map(a=>item(a)).join('')+recent.filter(p=>p.toLowerCase().includes(q)).map(p=>btn('file:'+p,icon('Files')+esc(p.split('/').pop()),'entry')).join('')}</div>`+(q?btn('web',g('search')+' Search the web for “'+esc(q)+'”'):'');return
 }
 const recommended=list.slice().sort((a,b)=>(counts[b.id]||0)-(counts[a.id]||0));
 const rec=recent.map(p=>btn('file:'+p,icon('Files')+`<span class="clip">${esc(p.split('/').pop())}<br><small>Recent file</small></span>`,'entry')).concat(recommended.map(a=>btn('app:'+a.id,icon(a.id)+`<span class="clip">${esc(a.name)}<br><small>${counts[a.id]?'Opened '+counts[a.id]+' times':'Get started'}</small></span>`,'entry')));
 const pages=Math.ceil(list.length/18);
 res.innerHTML=`<div class="between"><h2>Pinned <small style="font-size:11px;opacity:.65">UIOS · ${native?'UIDE 4 RC5':'Preview '+PREVIEW_LABEL}</small></h2>${btn('all','All apps  ›')}</div><div class="grid">${list.slice(page*18,page*18+18).map(a=>item(a,true)).join('')}</div><div class="pages">${pages>1?btn('prev','⌃')+`<small>${page+1}</small>`+btn('next','⌄'):''}</div><div class="between"><h2>Recommended</h2>${btn('more',more?'Less':'More  ›')}</div><div class="list">${rec.slice(0,more?14:6).join('')}</div>`
}
function power(){fly.innerHTML='<div class="stack"><h2>Power</h2>'+['Lock','Sleep','Restart','Shut down','Log out'].map(a=>btn('power:'+a,a)).join('')+'</div>'}
function overflow(){fly.innerHTML='<div class="stack"><h2>System</h2>'+['Network','Bluetooth','Audio','Monitor','Settings'].map(a=>item({id:a,name:a})).join('')+'</div>'}
function calendar(){
 let y=selected.getFullYear(),m=selected.getMonth(),off=(new Date(y,m,1).getDay()+6)%7;
 return `<div class="stack"><div class="between">${btn('month:-1','‹')}<b>${selected.toLocaleDateString([],{month:'long',year:'numeric'})}</b>${btn('month:1','›')}</div><div class="days">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(off)+Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>btn('day:'+(i+1),i+1,i+1===selected.getDate()?'on':'')).join('')}</div>${btn('today','Today')}</div>`
}
function center(){
 fly.innerHTML=`<div class="stack"><div class="between"><h2>Notifications</h2>${btn('clear','Clear all')}</div><div style="max-height:220px;overflow:auto">${alerts.map(a=>`<div class="card"><small>${esc(a.time)}</small><p><strong>${esc(a.title)}</strong></p>${esc(a.body)}</div>`).join('')||'<p class="card">No new notifications</p>'}</div>${btn('collapse',new Date().toLocaleDateString([],{dateStyle:'full'})+(calOpen?'  ⌃':'  ⌄'))}${calOpen?calendar():''}</div>`
}
function tasks(){
 fly.innerHTML=`<div class="stack"><div class="between"><h2>Windows</h2>${btn('palette','Commands')}</div><div class="row wrap">${btn('arrange:grid','Tile')}${btn('arrange:cascade','Cascade')}${btn('undoLayout','Undo layout')}${btn('desktopToggle','Show / restore')}</div>${labSession?'':'<h2>Workspaces</h2><div class="row">'+Array.from({length:9},(_,i)=>btn('workspace:'+(i+1),i+1)).join('')+'</div>'}<h2>Windows</h2>${wins.map(w=>'<div class="row">'+btn('focus:'+w.id,windowIcon(w)+esc(w.title),'entry')+btn('nativeMin:'+w.id,'─','','Minimize')+btn('nativeMax:'+w.id,'▢','','Maximize / restore')+btn('kill:'+w.id,'✕','','Close')+'</div>').join('')}${[...frames.keys()].map(a=>item({id:a,name:a})).join('')||(!wins.length?'No open windows':'')}</div>`
}
let choice=0;
function switcher(){
 const web=visibleFrames().map(f=>f.dataset.app).filter(a=>a!==active).concat([...frames.keys()].filter(a=>frames.get(a).hidden),active?[active]:[]);const list=wins.filter(w=>!w.focus).concat(wins.filter(w=>w.focus));
 fly.innerHTML='<div class="row">'+(web.map(a=>btn("app:"+a,icon(a)+esc(a),"app")).join("")+list.map(w=>btn('focus:'+w.id,windowIcon(w)+`<span class="clip">${esc(w.title.slice(0,26))}</span>`,'app')).join('')||'No open windows')+'</div>';
 choice=-1;cycle()
}
function cycle(){const cards=fly.querySelectorAll('button');if(cards.length){choice=(choice+1)%cards.length;cards[choice].focus()}}
function picker(){
 fly.innerHTML='<div class="stack"><h2>Snap layout</h2><div class="list">'+layouts.map((l,i)=>'<div class="layout">'+l.map((r,j)=>`<button title="Zone ${j+1}" data-a="snap:${i},${j}" style="width:calc(${r[2]*100}% - 4px);height:calc(${r[3]*100}% - 2px)"></button>`).join('')+'</div>').join('')+'</div>'
}


let since=0,elapsed=0,display='0',operand=null,op='',replace=true;
function openApp(a){
 if(a==='File Search'){openApp('Files');return startFind()}
 if(a==='Settings'&&!frames.has(a))settingsPage='Home';
 if(a==='File manager')a='Files';
 counts[a]=(counts[a]||0)+1;save('counts',counts);
 if(!built.includes(a)||a==='Browser'||(a==='Media Player'&&native)){
 hideApps();send(built.includes(a)?'system':'launch',a);return
 }
 dismiss();
 if(!frames.has(a)){
 const f=document.createElement('article');f.className='window';f.dataset.app=a;
 const w=Math.min(a==='Files'?1030:a==='Calculator'?405:['Calendar','Board','Workspaces','Storage','Compare'].includes(a)?790:['Files','Settings','Weather','Terminal','Paint','Network','Bluetooth','Audio','Office','Notes','Store'].includes(a)?886:670,innerWidth-16),h=Math.min(a==='Files'?684:['Welcome','Calculator','Calendar','Board','Workspaces','Storage','Compare','Assistant','Weather','Settings','Files','Terminal','Paint','Network','Bluetooth','Audio','Office','Notes','Store'].includes(a)?618:490,innerHeight-65);
 Object.assign(f.style,{left:Math.min(innerWidth-w,(innerWidth-w)/2+frames.size*15)+'px',top:Math.max(4,(innerHeight-h-48)/2)+'px',width:w+'px',height:h+'px'});
 f.innerHTML=`<header>${icon(a)}<strong>${a==='Monitor'?'System Monitor':a}</strong>${btn('min',sym('minus',17),'','Minimize')}${btn('max',sym('square',15),'','Maximize')}${btn('close',sym('x',18),'close','Close')}</header><div class="content"></div>`;
 frames.set(a,f);desk.append(f);wireWindow(f);f.onpointerdown=()=>{if(active!==a)raise(a)};
 const header=f.querySelector('header');header.onpointerdown=e=>drag(e,f);header.ondblclick=e=>{if(!e.target.closest('button'))maximize(f)};
 const max=header.querySelector('[data-a=max]');let timer;
 max.onmouseenter=()=>{if(get('snapHover',false))timer=setTimeout(()=>{if(f.isConnected&&!f.hidden&&menu!=='snap'){raise(a);toggle('snap')}},650)};
 max.onmouseleave=max.onpointerdown=()=>clearTimeout(timer);
 render(a);placeWindow(a,get('launch:'+a,'Default'))
 }
 raise(a)
}
function raise(a){const f=frames.get(a);if(!f)return;if(z>8000){z=5;[...frames.values()].sort((a,b)=>a.style.zIndex-b.style.zIndex).forEach(w=>w.style.zIndex=++z+(w.classList.contains('pinned')?10000:0))}active=a;f.hidden=false;f.style.zIndex=++z+(f.classList.contains('pinned')?10000:0);sync()}
function fit(f,[x,y,w,h]){
 Object.assign(f.style,{left:x*innerWidth+'px',top:y*(innerHeight-48)+'px',width:w*innerWidth+'px',height:h*(innerHeight-48)+'px'})
}
function content(a){return frames.get(a)?.querySelector('.content')}
function render(a){
 const c=content(a);
 if(render4(a))return;
 if(['Photos','Media Player','Text Editor'].includes(a))return extraApp(a);
 if(a==='Weather')return weatherApp();
 if(a==='Settings')return settings();
 if(a==='Welcome')return welcome();
 if(a==='Office')return office();
 if(a==='Capture')return captureApp();
 if(a==='Store'){storeApp();if(native)send('store',['list','']);return}
 if(a==='Paint')return paintApp();
 if(a==='Terminal')return terminalApp();
 if(['Network','Audio','Bluetooth'].includes(a))return settings(a)
 if(a==='Colors'){
 c.innerHTML='<div class="stack"><h2>Color picker</h2><input style="width:100%;height:220px" type="color" value="#0078d4"><input readonly type="text" value="#0078d4"></div>';
 c.querySelector('input').oninput=e=>c.querySelector('[readonly]').value=e.target.value;return
 }
 if(a==='Convert')return unitStudio(c);
 if(a==='Files'){browse(files.path);return}
 if(a==='Notes')return notebookApp();
 if(a==='Clock'){c.innerHTML=`<div class="stack"><h1 id="clock"></h1><p>${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</p><div class="card stack"><h2>Stopwatch</h2><h1 id="watch"></h1><div class="row">${btn('watch',since?'Pause':'Start','primary')}${btn('resetwatch','Reset')}</div></div></div>`;tick();return}
 if(a==='Tasks'){c.innerHTML=`<div class="stack"><h1>My tasks</h1><div class="row"><input style="flex:1" id="task" type="text" placeholder="New task">${btn('add','Add','primary')}</div>${get('tasks',[]).map((t,i)=>`<div class="between card">${btn('done:'+i,t.done?'✓':'○')}<span style="flex:1;text-decoration:${t.done?'line-through':'none'}">${esc(t.name)}</span>${btn('remove:'+i,'×')}</div>`).join('')}</div>`;$('task').onkeydown=e=>{if(e.key==='Enter')act('add')};return}
 if(a==='Monitor'){monitor();return}
}
function monitor(){
 const c=content('Monitor');if(!c)return;
 c.innerHTML=`<div class="stack"><h1>System Monitor</h1>${state.kernel?`<p>Linux ${esc(state.kernel)} · 1 minute load ${state.load}</p>${['ram','disk'].map(k=>`<div class="card between">${k.toUpperCase()} <progress max="100" value="${state[k]}"></progress>${state[k]}%</div>`).join('')}`:'Hardware data requires the desktop session.'}<h2>Native windows</h2>${wins.map(w=>`<div class="between"><span class="clip">${esc(w.title)}</span>${btn('kill:'+w.id,'Close')}</div>`).join('')}</div>`
}
function act(cmd){
 if(utilityAction(cmd))return;
 if(menu==='palette'&&cmd!=='palette')dismiss();if(windowAction(cmd)||extraAction(cmd))return;
 if(flowAction(cmd)||updateAction(cmd)||studioAction(cmd)||act4(cmd))return;
 if(extended(cmd))return;
 const [k,...rest]=cmd.split(':'),v=rest.join(':'),f=frames.get(active);
 switch(k){
 case 'menu':toggle(v);break;
 case 'search':if(menu!=='start')toggle('start');$('query').focus();break;
 case 'all':all=true;results();break;
 case 'back':all=false;$('query').value='';results();break;
 case 'more':more=!more;results();break;
 case 'prev':case 'next':{let n=Math.ceil(apps().length/18);page=(page+n+(k==='next'?1:-1))%n;results();break}
 case 'web':send('web',$('query').value);hideApps();break;
 case 'app':openApp(v);break;
 case 'dock':if(v===active&&f&&!f.hidden){f.hidden=true;nextActive();dismiss()}else openApp(v);break;
 case 'min':if(!f)break;f.hidden=true;nextActive();dismiss();break;
 case 'max':dismiss();maximize(f);break;
 case 'close':if(!f)break;if(active==='Terminal')endTerminal();if(active==='Files')endFind();if(active==='Compare')pairJob++;storeBox(f);sizeWatch.unobserve(f);f.remove();frames.delete(active);nextActive();dismiss();break;
 case 'power':if(!v)toggle('power');else if(v==='Lock'){hideApps();send('system',v)}else fly.innerHTML=`<div class="stack"><h2>${esc(v)}?</h2>${btn('confirm:'+v,v,'primary')}${btn('cancel','Cancel')}</div>`;break;
 case 'confirm':hideApps();send('system',v);break;
 case 'cancel':dismiss();break;
 case 'focus':case 'workspace':hideApps();send(k,Number(v));break;
 case 'kill':send('close',Number(v));break;
 case 'snap':{let [i,j]=v.split(','),rect=layouts[i][j];dismiss();if(f&&!f.hidden){tile(f,rect);}else send('snap',rect);break}
 case 'media':send(k,v);break;
 case 'clear':alerts=[];center();bar();break;
 case 'collapse':calOpen=!calOpen;center();break;
 case 'today':case 'month':case 'day':
 if(k==='today')selected=new Date();else if(k==='day')selected.setDate(+v);else selected=new Date(selected.getFullYear(),selected.getMonth()+Number(v),1);
 if(menu==='alerts')center();if(frames.has('Calendar'))render('Calendar');break;
 case 'calc':calculate(v);break;
 case 'watch':if(!since)since=Date.now();else{elapsed+=Date.now()-since;since=0}render('Clock');break;
 case 'resetwatch':since=elapsed=0;render('Clock');break;
 case 'add':case 'done':case 'remove':{
 let t=get('tasks',[]);if(k==='done')t[v].done=!t[v].done;else if(k==='remove')t.splice(+v,1);else if($('task').value.trim())t.push({name:$('task').value.trim(),done:false});save('tasks',t);render('Tasks');break}
 case 'dir':browse(v);break;
 case 'file':recent=save('recent',[v,...recent.filter(p=>p!==v)].slice(0,20));hideApps();send('open',v);break;
 case 'wall':if(sessionMode){save('scene','Custom');flowExample('Live')}send(k,v);break;case 'reset':studioAction('scene:Flow');break
 }
}
document.onclick=e=>{
 const b=e.target.closest('button');
 if(b&&b.dataset.a){
 const host=b.closest('article.window');
 if(host&&active!==host.dataset.app)raise(host.dataset.app);
 return act(b.dataset.a)}
 if(!e.target.closest('#fly,#bar')){if(menu)dismiss();else if(!e.target.closest('.window'))hideApps()}
};
document.oninput=e=>{const k=e.target.dataset.level;if(k){e.target.nextSibling.value=e.target.value+'%';e.target.title=e.target.value+'%';clearTimeout(e.target.timer);e.target.timer=setTimeout(()=>send(k,+e.target.value),90)}};
document.onkeydown=e=>{
 if(e.target.closest('.xterm'))return;
 if(active==='Files'&&!menu&&e.key==='Escape'&&$('findPanel')){endFind();return}
 if(active==='Files'&&!menu&&e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();if(e.shiftKey)startFind();else ($('fileQuery')||$('findfiles'))?.select();return}
 if(e.key==='Escape'){if(menu)dismiss();else hideApps()}
 if(menu==='switch'&&e.key==='Tab'){e.preventDefault();cycle()}
 if(e.target.matches('input,textarea,select'))return;
 if(active==='Files'&&!menu&&!$('findPanel'))fileKeys(e);
 if(active==='Calculator'&&!menu&&!e.ctrlKey&&!e.metaKey){
 const k=({'*':'×','/':'÷','-':'−',Enter:'=',Backspace:'⌫',Delete:'C',',':'.'})[e.key]||e.key;
 if('0123456789.+×÷−=%⌫C'.split('').includes(k)){e.preventDefault();calculate(k)}
 }
};
document.onkeyup=e=>{if(menu==='switch'&&e.key==='Alt')fly.querySelectorAll('button')[choice]?.click()};
window.onresize=()=>{frames.forEach(clampFrame);updateHitboxes()};

const sym=(s,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbolPaths[s]||symbolPaths.circle}</svg>`;
const tool=(a,i,t)=>btn(a,sym(i),'tool',t);
const row=(i,t,desc,end='')=>`<div class="setting">${sym(i,21)}<div><strong>${esc(t)}</strong><small>${esc(desc)}</small></div>${end}</div>`;
const toggleBtn=(k,v,enabled=true)=>`<button role="switch" aria-checked="${!!v}" ${enabled?'':'disabled'} data-a="${k}" class="switcher ${v?'checked':''}"><i></i></button>`;
let sub='',settingsPage='Home',devices={wifi:[],bt:[],outputs:[]},places=[],viewName='Settings';
const categories={Home:'house',Updates:'refresh-cw',Windows:'panels-top-left',Connections:'plug',Personalization:'palette',Taskbar:'panel-bottom',Effects:'sparkles',Profiles:'layers',Placement:'layout-grid',Network:'wifi',Bluetooth:'bluetooth',Audio:'volume-2',Display:'monitor',Keyboard:'keyboard',Power:'battery-charging',Notifications:'bell',Accessibility:'accessibility',Privacy:'shield-check',Icons:'shapes',About:'info'};
const colors=['#146ee0','#7046de','#c53887','#c54129','#008775','#057fa2'];
function applyPrefs(){
 theme();applyStudio();let col=get('color','');if(/^#[a-f0-9]{6}$/i.test(col))root.style.setProperty('--accent',col);
 for(const key of ['contrast','reduce','big','solid','seconds','hideWeather','mono'])root.classList.toggle(key,get(key,false));
 bar()
}
const available=k=>k==='dnd'||k==='dark'||(native&&state[k]!=null);
const val=k=>k==='dnd'?dnd:k==='dark'?get('dark',false):state[k];
const tiles={wifi:['wifi','Wi-Fi','Network'],bluetooth:['bluetooth','Bluetooth','Bluetooth'],airplane:['plane','Airplane'],night:['moon','Night light'],performance:['gauge','Performance','Power'],dnd:['bell-off','Quiet mode'],dark:['contrast','Dark mode'],mic:['mic-off','Mute mic'],mute:['volume-x','Mute audio']};
function sliders(keys){
 return keys.map(k=>`<label class="row range">${sym(k==='volume'?'volume-2':'sun')}<input type="range" min="${k==='volume'?0:2}" aria-label="${k}" data-level="${k}" value="${state[k]??0}" ${!available(k)?'disabled':''}><output>${available(k)?state[k]+'%':'—'}</output></label>`).join('')
}
function quick(){
 if(sub){fly.innerHTML=`<div class="stack"><div class="row">${tool('sub:','arrow-left','Back')}<h2>${esc(sub)}</h2>${tool('scan','refresh-cw','Refresh')}</div>${devicePanel(sub)}${btn('settings:'+sub,'More settings')}</div>`;return}
 fly.innerHTML=`<div class="stack"><div class="between"><h2>Control Center</h2>${tool('settings:Personalization','settings','Settings')}</div>
 <div class="qtiles">${Object.entries(tiles).map(([k,[i,label,page]])=>`<div class="qt ${val(k)?'enabled':''}"><button data-a="toggle:${k}" ${available(k)?'':'disabled'} title="${available(k)?label:'Requires a supported Linux service'}">${sym(i,21)}<span>${label}</span></button>${page?tool('sub:'+page,'chevron-right','Manage '+page):''}</div>`).join('')}</div>
 <div class="card between"><div class="row clip">${sym('music-2')}<span class="clip">${esc(state.music||'No media')}</span></div><div class="row">${['previous','play-pause','next'].map((a,i)=>tool('media:'+a,['skip-back','play','skip-forward'][i],a)).join('')}</div></div>
 ${sliders(['brightness','volume'])}<div class="between"><div class="row">${sym('battery-charging')} ${esc(state.battery||'—')}</div>${btn('sub:Audio','Output '+sym('chevron-right'))}${tool('menu:alerts','bell','Notifications')}${tool('menu:power','power','Power')}</div>${native?'':'<small>Preview · device controls need Linux.</small>'}</div>`
}
function devicePanel(page){
 const empty=text=>`<p class="card sub">${native?text:'Connect to Linux by running the windowed app. Hardware controls are unavailable in this preview.'}</p>`;
 if(page==='Network')return `<div class="stack">${row('wifi','Wi-Fi',state.ssid||'No active Wi-Fi connection',toggleBtn('toggle:wifi',state.wifi,available('wifi')))}<div class="between"><h3>Available networks</h3>${tool('scan','refresh-cw','Scan networks')}</div><div class="netlist">${devices.wifi.map((n,i)=>row(n.active?'wifi':'radio',n.name,`${n.strength}% · ${n.security||'Open'}`,btn('join:'+i,n.active?'Disconnect':'Connect'))).join('')||empty('No networks found. Turn Wi-Fi on and scan again.')}</div><div class="joinbox"></div>${row('globe','Connection details',devices.ip||'No address reported')}</div>`;
 if(page==='Bluetooth')return `<div class="stack">${row('bluetooth','Bluetooth','Discovery and connections',toggleBtn('toggle:bluetooth',state.bluetooth,available('bluetooth')))}${btn('scan','Scan for devices')}${devices.bt.map((b,i)=>row('headphones',b.name,b.paired?'Paired':'Nearby',btn('bt:'+i,b.connected?'Disconnect':b.paired?'Connect':'Pair'))).join('')||empty('No Bluetooth devices found.')}${native?btn('native:Bluetooth','Advanced pairing…'):''}</div>`;
 if(page==='Audio')return mixer();
 if(page==='Power')return `<div class="stack">${row('battery-charging','Battery',state.battery||'No battery reported')}${['power-saver','balanced','performance'].map(p=>btn('profile:'+p,p.replace('-',' '),p===state.profile?'primary':'')).join('')}<small>${state.profile?'Active profile · '+esc(state.profile):'Requires a supported power profile service.'}</small>${btn('menu:power','Power options')}</div>`;
 return ''
}
function redrawDevices(){
 if(menu==='quick'&&sub&&!fly.querySelector('.joinbox input'))quick();
 for(let a of ['Network','Audio','Bluetooth','Settings']){
 const pane=content(a)?.querySelector('[data-dev]');if(pane&&!pane.querySelector('.joinbox input'))pane.innerHTML=devicePanel(pane.dataset.dev)
 }
}
function settings(a='Settings'){
 const c=content(a);if(!c)return;
 const page=a==='Settings'?settingsPage:a;
 const opt=(key,i,label,desc)=>row(i,label,desc,toggleBtn('option:'+key,get(key,false)));
 let html='';
 if(['Network','Bluetooth','Audio','Power'].includes(page)){
 html=`<div data-dev="${page}">${devicePanel(page)}</div>`;if(native)send('devices',page)
 }
 if(page==='Home')html=homeSettings();
 if(page==='Updates')html=updatesPage();
 if(['Taskbar','Effects','Profiles'].includes(page))html=studioPage(page,opt);
 if(page==='Placement')html=placePage();
 if(page==='Windows')html=opt('outlineMove','square-dashed','Outline while dragging','Move just the border on slower GPUs')+opt('noEdges','panel-top','Disable edge snapping','Keep free placement at the screen edges')+opt('rememberSize','save','Remember size and position','Save normal geometry when closing built-in apps')+btn('resetGeometry','Clear saved positions')+row('command','Command palette','Ctrl + Shift + P or Super + K',btn('palette','Open'))+opt('snapHover','layout-grid','Snap suggestions','Hover over Maximize to choose a layout')+opt('noDesktop','eye-off','Hide desktop icons','Files stay in your Desktop folder')+opt('showDots','eye','Show hidden desktop entries','Include dotfiles')+row('keyboard','Window shortcuts','Super + Up maximizes · Super + M minimizes · Super + F toggles fullscreen');
 if(page==='Connections')html=row('calendar','Google Calendar','Desktop OAuth · primary calendar',btn('app:Calendar','Open'))+row('sparkles','Assistant','Google, Groq or OpenRouter · session key',btn('app:Assistant','Open'))+row('shopping-bag','Flathub','Applications installed for your account',btn('app:Store','Open'));
 if(page==='Personalization')html=stylePicker()+`
 ${opt('dark','moon','Dark appearance','Change shell and built-in apps')}
 <div class="setting">${sym('palette')}<div><strong>Accent</strong><small>Automatic or custom</small></div><div class="row swatches">${btn('color:','Auto')}${colors.map(x=>`<button data-a="color:${x}" aria-label="${x}" style="background:${x}">${get('color','')===x?'✓':''}</button>`).join('')}</div></div>
 ${opt('classic','align-left','Left-aligned taskbar','Move the app dock to the left')}${opt('hideWeather','cloud','Hide weather','Remove the weather button')}${opt('seconds','clock','Show seconds','Taskbar clock')}${btn('reset','Restore original wallpaper')}`;
 if(page==='Display')html=zoomPanel()+displayPanel()+sliders(['brightness'])+row('moon','Night light','Warmer colors after dark',toggleBtn('toggle:night',state.night,available('night')))+row('monitor','Window size',innerWidth+' × '+innerHeight+' logical pixels')+opt('solid','layers','Opaque panels','Reduce transparency');
 if(page==='Keyboard')html=keyboardPanel();
 if(page==='Accessibility')html=opt('reduce','activity','Reduce motion','Disable shell transitions')+opt('big','type','Larger text','Increase base text size')+opt('contrast','contrast','High contrast','Strengthen outlines and text')+opt('mono','palette','Grayscale','Desaturate the web interface');
 if(page==='Notifications')html=opt('longToast','clock','Longer banners','Keep messages visible for eight seconds')+row('bell-off','Do not disturb','Keep history without toast banners',toggleBtn('toggle:dnd',dnd))+row('bell','Notification history',alerts.length+' messages',btn('clearHistory','Clear all'));
 if(page==='Privacy')html=row('history','Recent files & launches','Clear recommendations and usage counts',btn('forget','Clear'))+row('map-pin','Weather location','Remove saved city and cached forecast',btn('forgetWeather','Forget'))+row('shield','Local data','Notes and tasks stay on this device. Weather sync checks Open-Meteo every 30 minutes while Dynamic Flow and a location are enabled.');
 if(page==='About')html=`<div class="brand">${icon('Start')}<h1>UIOS · ${native?'UIDE 4 RC5':'Preview '+PREVIEW_LABEL}</h1></div>`+row('user','Account',user)+row('cpu','Platform',state.kernel?'Linux '+state.kernel:'Browser preview')+row('monitor','Graphics','Web interface · '+(native?'WebKitGTK':'browser'))+row('shapes','Icons','UIDE + Lucide · ISC license')+btn('app:Monitor','System Monitor');
 if(page==='Icons')html=`<input type="text" placeholder="Search ${Object.keys(symbolPaths).length} symbols" id="iconSearch"><div class="symbols"></div>`;
 c.innerHTML=`<div class="split">${a==='Settings'?`<nav><div class="row identity">${icon('Start')}<b>${esc(user)}</b></div><input id="findSetting" type="text" placeholder="Find a setting">${Object.entries(categories).map(([k,i])=>btn('settings:'+k,sym(i)+k,k===page?'chosen':'')).join('')}</nav>`:''}<div class="pane stack"><h1>${page}</h1>${html}</div></div>`;
 if(a==='Settings'){
 const q=$('findSetting');q.oninput=()=>{for(const b of c.querySelectorAll('nav button'))b.hidden=!(b.textContent+' '+(settingWords[b.textContent]||'')).toLowerCase().includes(q.value.toLowerCase())};
 q.onkeydown=e=>{if(e.key==='Enter')c.querySelector('nav button:not([hidden])')?.click()};
 c.querySelector('nav .chosen')?.scrollIntoView({block:'nearest'});
 }
 if(page==='Icons'){const q=$('iconSearch');q.oninput=()=>{c.querySelector('.symbols').innerHTML=Object.keys(symbolPaths).filter(n=>n.includes(q.value.toLowerCase())).slice(0,120).map(n=>`<span title="${n}">${sym(n,24)}<small>${n}</small></span>`).join('')};q.oninput()}
}
let forecast=get('forecast',null),cities=[],weatherMessage='',unit=get('unit','C');
const temp=x=>x==null?'—':Math.round(unit==='C'?x:x*1.8+32)+'°';
const sky=n=>n===0?['Clear','sun']:n<3?['Partly cloudy','cloud-sun']:n===3?['Overcast','cloud']:n<50?['Fog','cloud-fog']:n<60?['Drizzle','cloud-drizzle']:n<70?['Rain','cloud-rain']:n<80||n===85||n===86?['Snow','snowflake']:n<90?['Showers','cloud-rain']:['Thunderstorms','cloud-lightning'];
function weatherApp(){
 const c=content('Weather');if(!c)return;
 let card=`<div class="sky emptySky">${sym('cloud-sun',74)}<h1>Weather</h1><p>Search for a town or city to see the next seven days.</p></div>`;
 if(forecast){
 const {data,city,at}=forecast,{current:x,daily:d,hourly:h}=data,[desc,i]=sky(x.weather_code);
 const from=Math.max(0,h.time.findIndex(t=>t.slice(0,13)===x.time.slice(0,13)));
 card=`<div class="sky ${x.is_day?'':'evening'}"><div class="between"><div><h2>${esc(city.name)} · ${esc(city.country||'')}</h2><div class="degree">${temp(x.temperature_2m)}</div><h2>${desc}</h2><p>Feels like ${temp(x.apparent_temperature)} · H ${temp(d.temperature_2m_max[0])} L ${temp(d.temperature_2m_min[0])}</p></div>${sym(i,102)}</div></div>
 <div class="hourly">${h.time.slice(from,from+12).map((t,j)=>`<div><small>${esc(t.slice(-5))}</small>${sym(sky(h.weather_code[from+j])[1],24)}<b>${temp(h.temperature_2m[from+j])}</b><small>${h.precipitation_probability[from+j]??'–'}%</small></div>`).join('')}</div>
 <div class="forecast"><div class="card"><h3>7-day forecast</h3>${d.time.map((t,j)=>`<div class="day">${j?new Date(t+'T12:00').toLocaleDateString('en',{weekday:'short'}):'Today'}${sym(sky(d.weather_code[j])[1])}<small>${d.precipitation_probability_max[j]??'–'}%</small><span>${temp(d.temperature_2m_min[j])}</span><b>${temp(d.temperature_2m_max[j])}</b></div>`).join('')}</div><div class="stack">${[['droplets','Humidity',x.relative_humidity_2m+'%'],['wind','Wind',x.wind_speed_10m+' km/h'],['sunrise','Sunrise',esc(d.sunrise[0]?.slice(-5)||'—')],['sunset','Sunset',esc(d.sunset[0]?.slice(-5)||'—')]].map(([i,l,v])=>row(i,l,v)).join('')}</div></div><small>Last retrieved ${new Date(at).toLocaleString()} · Times local to ${esc(city.name)}</small>`
 }
 c.innerHTML=`<div class="stack"><div class="row"><input type="text" id="city" style="flex:1" placeholder="Search city" value="${esc(get('city',''))}">${tool('weather','search','Search')}${tool('flowSetup','locate-fixed','Choose location')}${forecast?tool('refreshWeather','refresh-cw','Refresh'):''}${btn('unit','°'+unit)}</div><div id="weatherStatus">${esc(weatherMessage)}</div>${card}<small>Weather by Open-Meteo · Locations by GeoNames · Searches send city names and selected coordinates to Open-Meteo.</small></div>`;
 $('city').onkeydown=e=>{if(e.key==='Enter')act('weather')}
}
function cityList(v){cities=v.results||[];weatherMessage=cities.length?'':'No city found. Try a different spelling.';weatherApp();if(cities.length&&$('weatherStatus'))$('weatherStatus').innerHTML=cities.map((a,i)=>btn('city:'+i,sym('map-pin')+esc([a.name,a.admin1,a.country].filter(Boolean).join(', ')),'entry')).join('')}
function gotForecast(v,quiet=false){
 if(!v.data?.current||!v.data.daily||!v.data.hourly){weatherMessage='Forecast unavailable';weatherApp();return}
 if(JSON.stringify(v.data).includes('<')||JSON.stringify(v.data).includes('>')){weatherMessage='Invalid forecast';weatherApp();return}
 forecast=save('forecast',{...v,at:Date.now()});weatherMessage='';weather=save('weather',v.city.name+' '+temp(v.data.current.temperature_2m));if(!quiet||document.activeElement?.id!=='city')weatherApp();bar();flowPaint()
}
let term,fitAddon,termObserver;
function endTerminal(){termObserver?.disconnect();term?.dispose();term=null;if(native)send('termStop')}
function terminalApp(){
 const c=content('Terminal');
 c.innerHTML=`<div class="terminalWrap"><div class="between"><b>UIDE Terminal</b><div class="row">${tool('termCopy','copy','Copy Ctrl+Shift+C')}${tool('termPaste','clipboard','Paste Ctrl+Shift+V')}${tool('termSmaller','minus','Smaller text')}${tool('termBigger','plus','Larger text')}${tool('termClear','eraser','Clear')}${tool('termRestart','refresh-cw','Restart shell')}</div></div><div class="console"></div></div>`;
 term=new Terminal({cursorBlink:true,fontSize:15,fontFamily:'monospace',scrollback:5000,theme:{background:'#0f1625',foreground:'#e7f2ff',cursor:'#64ceff',selectionBackground:'#36538a'}});
 fitAddon=new FitAddon.FitAddon();term.loadAddon(fitAddon);const div=c.querySelector('.console');term.open(div);
 term.attachCustomKeyEventHandler(e=>{
 if(e.ctrlKey&&e.shiftKey&&['KeyC','KeyV'].includes(e.code)){
 if(e.type==='keydown'){e.preventDefault();act(e.code==='KeyC'?'termCopy':'termPaste')}return false}
 return true});
 term.onResize(({rows,cols})=>{if(native)send('termSize',[rows,cols])});
 termObserver=new ResizeObserver(()=>{if(div.clientWidth)fitAddon.fit()});termObserver.observe(div);
 if(native){send('termStart');term.onData(s=>send('termInput',s))}
 else{term.writeln('\x1b[96mUIDE Terminal\x1b[0m\r\nA real shell is available in the Linux app.\r\nBrowser preview cannot execute OS commands.')}
 requestAnimationFrame(()=>{fitAddon.fit();term?.focus()})
}
function paintApp(){
 const c=content('Paint'),tools=['pencil','eraser','minus','square','circle','type','pipette'];
 c.innerHTML=`<div class="paint"><div class="row brushbar">${tools.map(i=>tool('brush:'+i,i,i)).join('')}<input type="color" value="#0866da" aria-label="Color"><input type="range" min="1" max="60" value="6" aria-label="Brush size">${tool('undo','undo','Undo')}${tool('redo','redo','Redo')}${tool('wipe','trash-2','Clear canvas')}${tool('openImage','image','Import')}${tool('saveImage','download','Save PNG')}<input type="file" accept="image/png,image/jpeg,image/webp" hidden></div><div class="row palette">${['#111827','#ffffff','#64748b','#df324e','#ff912e','#ffcf33','#1db17a','#1acadb','#1379ff','#653edb','#ea52a0'].map(x=>`<button data-a="ink:${x}" style="background:${x}" title="${x}"></button>`).join('')}<input type="text" placeholder="Text to place" aria-label="Text"></div><canvas width="1280" height="720"></canvas><small id="paintInfo">1280 × 720 · Save before closing</small></div>`;
 const cv=c.querySelector('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true}),color=c.querySelector('[type=color]'),width=c.querySelector('[type=range]'),file=c.querySelector('[type=file]');
 let mode='pencil',undo=[],redo=[],origin,last,base;
 const snapshot=()=>ctx.getImageData(0,0,cv.width,cv.height),restore=b=>ctx.putImageData(b,0,0);
 function checkpoint(){undo.push(snapshot());if(undo.length>14)undo.shift();redo=[]}
 function wipe(){ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height)}
 function point(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]}
 function draw(e){
 const [x,y]=point(e),[a,b]=origin;ctx.lineWidth=+width.value;ctx.lineCap='round';ctx.strokeStyle=ctx.fillStyle=mode==='eraser'?'white':color.value;ctx.beginPath();
 if(mode==='pencil'||mode==='eraser'){ctx.moveTo(...last);ctx.lineTo(x,y);last=[x,y]}
 else{restore(base);if(mode==='minus'){ctx.moveTo(a,b);ctx.lineTo(x,y)}if(mode==='square')ctx.rect(a,b,x-a,y-b);if(mode==='circle')ctx.ellipse((a+x)/2,(b+y)/2,Math.abs(a-x)/2,Math.abs(b-y)/2,0,0,Math.PI*2);if(mode==='type'){ctx.font=12+Number(width.value)*3+'px sans-serif';ctx.fillText(c.querySelector('[type=text]').value,x,y)}}
 ctx.stroke()
 }
 cv.onpointerdown=e=>{origin=last=point(e);if(mode==='pipette'){color.value='#'+Array.from(ctx.getImageData(...origin,1,1).data.slice(0,3)).map(x=>x.toString(16).padStart(2,'0')).join('');return}checkpoint();base=undo.at(-1);cv.setPointerCapture(e.pointerId);draw(e)};
 cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))draw(e)};
 file.onchange=async()=>{if(!file.files[0])return;const im=await createImageBitmap(file.files[0]);checkpoint();wipe();let scale=Math.min(cv.width/im.width,cv.height/im.height);ctx.drawImage(im,0,0,im.width*scale,im.height*scale);im.close()};
 c.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;e.stopPropagation();const [k,v]=b.dataset.a.split(':');
 if(k==='brush'){mode=v;c.querySelectorAll('.brushbar button').forEach(t=>t.classList.toggle('chosen',t===b))}
 if(k==='ink')color.value=v;
 if(k==='undo'&&undo.length){redo.push(snapshot());restore(undo.pop())}
 if(k==='redo'&&redo.length){undo.push(snapshot());restore(redo.pop())}
 if(k==='wipe'){checkpoint();wipe()}
 if(k==='openImage')file.click();
 if(k==='saveImage'){if(native)send('savePNG',cv.toDataURL());else{const link=document.createElement('a');link.download='UIDE-Paint.png';link.href=cv.toDataURL();link.click()}}
 };wipe();c.querySelector('button').click()
}
const now=()=>Date.now()/1000;
let virtual=get('practice',[{path:'Videos',dir:true},...Object.keys({Flow:1,Aurora:1,Ember:1}).map((scene,i)=>({path:'Pictures/'+scene+'.jpg',scene,mtime:now()-[530,8500,26000][i]})),{path:'Documents/Project notes.md',text:'# UIOS\n\nExplore Dynamic Flow, Orbit and Pulse.',mtime:now()-2800},{path:'Downloads/Colors.csv',text:'Sky,#1274ed\nLagoon,#12cbbf',mtime:now()-8000},{path:'Documents',dir:true},{path:'Pictures',dir:true},{path:'Downloads',dir:true},{path:'Music',dir:true},{path:'Documents/Welcome.txt',text:'This is a practice folder. Run the Linux app to browse your home directory.'}]);
let selection=new Set(),clipFiles=null,historyStack=[],future=[],sortBy=get('fileSort','name'),reverse=get('fileReverse',false),queryFiles='',hiddenFiles=get('hidden',false),gridFiles=get('gridFiles',true),shown=[],locationPath='.';
const baseName=p=>p.split('/').pop(),parentOf=p=>p.split('/').slice(0,-1).join('/')||'.',joinPath=(p,n)=>p==='.'?n:p+'/'+n;
const sizeText=n=>n==null?'—':n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB';
const fileSymbol=f=>f.dir?'folder':/\.(jpg|jpeg|webp|png|gif)$/i.test(f.name)?'image':/\.(mp3|wav|flac)$/i.test(f.name)?'music':/\.(mkv|mp4|mov)$/i.test(f.name)?'film':/\.(zip|tar|gz|7z)$/i.test(f.name)?'file-archive':/\.(js|py|html|css|rs)$/i.test(f.name)?'file-code':'file-text';
function browse(p,record=true){
 endFind();
 if(record&&p!==files.path){historyStack.push(files.path);future=[]}
 selection.clear();queryFiles='';fileFilter='All';locationPath=p;
 if(p==='.'&&!native)timelineFiles=virtual.filter(f=>!f.dir&&!f.path.split('/').some(v=>v.startsWith('.'))).sort((a,b)=>(b.mtime||0)-(a.mtime||0)).slice(0,8).map(f=>({...f,name:baseName(f.path)}));
 if(native){send('files',p);return}
 files={path:p,items:virtual.filter(f=>parentOf(f.path)===p).map(f=>({...f,name:baseName(f.path),size:practiceSize(f)}))};showFiles()
}
let fileFilter='All',fileAnchor=-1,inspectFiles=false,revealFile='',peekId=0;
let savedPlaces=get('savedPlaces',[]),timelineFiles=[];
const folderArt={Documents:['file-text','#428aff'],Downloads:['arrow-down-to-line','#14b695'],Pictures:['image','#9873ed'],Music:['music','#f05d89'],Videos:['film','#ef8039'],Desktop:['monitor','#348dc4']};
function fileKind(f){
 if(f.dir)return 'Folders';
 if(/\.(png|jpe?g|bmp|gif|webp|svg|avif)$/i.test(f.name))return 'Images';
 if(/\.(mp[34]|mov|m4a|flac|mkv|ogg|wav|webm|avi)$/i.test(f.name))return 'Media';
 if(/\.(md|txt|docx?|pptx?|xlsx?|od[tps]|pdf|rtf|csv)$/i.test(f.name))return 'Documents';
 return 'Other'
}
function fileArt(f){
 if(f.dir){
 const [shape,color]=Object.hasOwn(folderArt,f.name)?folderArt[f.name]:['folder','#f8a627'];
 return '<i class="folderArt" style="--folder:'+color+'">'+sym(shape,22)+'</i>'
 }
 if(!native&&f.scene&&Object.hasOwn(studioScenes,f.scene))return '<img class="shotArt" alt="" src="'+studioScenes[f.scene]+'">';
 const ext=f.name.includes('.')?f.name.split('.').pop().slice(0,5).toUpperCase():'';
 return '<i class="docArt '+fileKind(f)+'">'+sym(fileSymbol(f),24)+'<b>'+esc(ext)+'</b></i>'
}
function fileTime(t){
 if(!t)return '';
 const d=new Date(t*1000);
 return d.toDateString()===new Date().toDateString()?d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(undefined,{month:'short',day:'numeric',...(d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})
}
function showFiles(){
 const c=content('Files');if(!c)return;
 const path=files.path,crumbs=path==='.'?[]:path.split('/');
 fileTabs[tabIndex]=path;
 const dirs=native?places:['Documents','Downloads','Pictures','Music','Videos'];
 const place=(p,i)=>btn('browse:'+p,sym(i,17)+'<span class="clip">'+esc(p==='.'?'Home':baseName(p))+'</span>',p===path?'chosen':'',p);
 const pins=savedPlaces.map((p,i)=>'<div class="pinRow">'+place(p,'pin')+tool('unpinDir:'+i,'x','Unpin')+'</div>').join('');
 const tabs=fileTabs.map((t,i)=>'<div class="tabPair '+(tabIndex===i?'chosen':'')+'">'+btn('fileTab:'+i,sym(t==='.'?'house':'folder',15)+'<span class="clip">'+esc(t==='.'?'Home':baseName(t))+'</span>','',t)+(fileTabs.length>1?tool('closeFileTab:'+i,'x','Close tab'):'')+'</div>').join('');
 c.innerHTML=`<div class="split explorer">
 <nav>${place('.','house')}${btn('app:File Search',sym('search',17)+'Search files','', 'Ctrl+Shift+F')}
 ${pins?'<small>Pinned</small>'+pins:''}<small>Places</small>
 ${dirs.map(p=>place(p,folderArt[p]?.[0]||'folder')).join('')}
 <small>Tools</small>${btn('app:Storage',sym('hard-drive',17)+'Storage')}${btn('app:Compare',sym('file-diff',17)+'Compare')}
 <div class="navEnd">${native?btn('nativeTrash',sym('trash-2',17)+'Trash')+btn('externalFolder',sym('external-link',17)+'Open externally'):'<small>Preview · Local examples</small>'}</div></nav>
 <div class="pane filesPane">
 <div class="tabline">${tabs}${tool('newFileTab','plus','New tab')}</div>
 <div class="row routes">${tool('prevDir','arrow-left','Back')}${tool('nextDir','arrow-right','Forward')}${tool('parent','arrow-up','Up')}${tool('reloadDir','refresh-cw','Reload')}
 <div class="crumbs">${btn('browse:.','Home')}${crumbs.map((n,i)=>sym('chevron-right',14)+btn('browse:'+crumbs.slice(0,i+1).join('/'),esc(n))).join('')}</div>
 <input id="findfiles" type="text" placeholder="Search this folder" aria-label="Search this folder" value="${esc(queryFiles)}">${tool('wideSearch','search','Search in subfolders · Ctrl+Shift+F')}</div>
 <div class="row filebar"><div id="fileTools"></div><div class="viewTools">${tool('showHidden',hiddenFiles?'eye':'eye-off','Hidden files')}
 ${tool('fileview',gridFiles?'list':'layout-grid','Change view')}<select id="sort" aria-label="Sort"><option value="name">Name</option><option value="size">Size</option><option value="mtime">Modified</option></select>${tool('reverse',reverse?'arrow-up-wide-narrow':'arrow-down-wide-narrow','Reverse sort')}</div></div>
 <div id="filePrompt"></div><div id="kinds"></div><div class="fileBody"><div id="items"></div><section id="filePeek" hidden></section></div><div id="fileFoot" class="between"></div></div></div>`;
 if(pendingFind)startFind();
 fileDrag(c);$('sort').value=sortBy;$('sort').onchange=e=>{sortBy=save('fileSort',e.target.value);drawFiles()};
 $('findfiles').oninput=e=>{queryFiles=e.target.value;selection.clear();drawFiles()};
 c.querySelector('.crumbs').scrollLeft=99999;
 c.querySelector('.tabPair.chosen')?.scrollIntoView({block:'nearest',inline:'nearest'});
 drawFiles()
}
function fileTools(){
 const n=selection.size,p=[...selection][0],f=shown.find(x=>x.path===p),pin=f?.dir?p:files.path;
 $('fileTools').innerHTML=(n?
 (n===2&&shown.filter(f=>selection.has(f.path)).every(textCandidate)?btn('comparePair',sym('file-diff',17)+' Compare','newDir'):'')+
 (n===1?tool('openSelected','folder-open','Open')+tool('rename','pencil','Rename')+tool('info','info','Properties'):'')+
 tool('copy','copy','Copy')+tool('cut','scissors','Cut')+tool('trash','trash-2',native?'Move to Trash':'Remove example')
 :btn('create:folder',sym('folder-plus',17)+' Folder','newDir')+tool('create:file','file-plus','New file'))+
 (clipFiles?tool('paste','clipboard-paste','Paste'):'')+
 (pin!=='.'&&(!n||n===1&&f?.dir)?tool('pinDir',savedPlaces.includes(pin)?'pin-off':'pin',savedPlaces.includes(pin)?'Unpin':'Pin folder'):'')+
 (n===1?tool('peek','panel-right','Preview · Space'):'');
}
function renderPeek(){
 const box=$('filePeek'),id=++peekId;
 const f=shown.find(x=>selection.has(x.path));
 box.hidden=!inspectFiles||selection.size!==1||!f;
 if(box.hidden){box.innerHTML='';return}
 box.innerHTML='<div class="between"><b>Preview</b>'+tool('peek','x','Close preview')+'</div><div class="peekIcon">'+fileArt(f)+'</div><strong>'+esc(f.name)+'</strong><small>'+esc(f.dir?'Folder':sizeText(f.size))+' · '+esc(fileTime(f.mtime))+'</small><div id="peekData"></div>'+btn('openSelected','Open','primary');
 if(native)send('filePeek',[id,f.path]);
 else showPeek({id,text:f.dir?virtual.filter(i=>parentOf(i.path)===f.path).map(i=>baseName(i.path)).join('\n')||'Empty folder':f.text||''})
}
function showPeek(v){
 const el=$('peekData');if(v.id!==peekId||!el)return;
 if(v.image){const img=new Image();img.src='data:image/jpeg;base64,'+v.image;el.append(img)}
 else el.textContent=v.text||''
}
function fileDrag(c){
 let paths=null,over=null;
 function clear(){over?.classList.remove('fileDrop');over=null}
 function target(e){
  const node=e.target.closest('.file,[data-a^="browse:"],[data-a^="fileTab:"],[data-a="parent"]');
  if(!node||!paths)return null;
  const cmd=node.dataset.a||'',f=shown[Number(node.dataset.index)];
  const dest=f?.dir?f.path:cmd.startsWith('browse:')?cmd.slice(7):cmd.startsWith('fileTab:')?fileTabs[+cmd.slice(8)]:cmd==='parent'?parentOf(files.path):null;
  if(!dest||dest===files.path||paths.some(p=>dest===p||dest.startsWith(p+'/')))return null;
  return {node,dest}
 }
 c.ondragstart=e=>{
  const node=e.target.closest('.file');if(!node)return;
  const src=shown[+node.dataset.index];
  paths=selection.has(src.path)?[...selection]:[src.path];
  e.dataTransfer.effectAllowed='copyMove';
  e.dataTransfer.setData('text/plain',paths.join('\n'));
  const uris=paths.map(p=>shown.find(f=>f.path===p)?.uri).filter(Boolean);
  if(uris.length)e.dataTransfer.setData('text/uri-list',uris.join('\r\n'));
 };
 c.ondragover=e=>{
  clear();const t=target(e);if(!t)return;
  e.preventDefault();e.dataTransfer.dropEffect=e.ctrlKey?'copy':'move';
  over=t.node;over.classList.add('fileDrop')
 };
 c.ondragleave=e=>{if(!c.contains(e.relatedTarget))clear()};
 c.ondragend=()=>{clear();paths=null};
 c.ondrop=e=>{
  e.preventDefault();const t=target(e);clear();if(!t)return;
  const items=paths;paths=null;
  fileOp(e.ctrlKey?'copy':'cut','',t.dest,items)
 }
}
function drawFiles(){
 const area=$('items');if(!area)return;
 const list=files.items.filter(f=>(hiddenFiles||!f.name.startsWith('.'))&&f.name.toLowerCase().includes(queryFiles.toLowerCase()));
 const kinds=['All','Folders','Documents','Images','Media','Other'];
 const stats=Object.fromEntries(kinds.map(k=>[k,k==='All'?list.length:list.filter(f=>fileKind(f)===k).length]));
 $('kinds').innerHTML=kinds.filter(k=>stats[k]||k===fileFilter||k==='All').map(k=>btn('filterFiles:'+k,k+' <small>'+stats[k]+'</small>',fileFilter===k?'activeKind':'')).join('');
 shown=list.filter(f=>fileFilter==='All'||fileKind(f)===fileFilter).sort((a,b)=>Number(!!b.dir)-Number(!!a.dir)||(reverse?-1:1)*(sortBy==='name'?a.name.localeCompare(b.name,undefined,{numeric:true}):(a[sortBy]||0)-(b[sortBy]||0)));
 if(revealFile){selection=new Set(shown.filter(f=>f.path===revealFile).map(f=>f.path));revealFile=''}
 fileAnchor=-1;
 area.className=gridFiles?'filegrid':'filelist';
 area.innerHTML=shown.map((f,i)=>{
 const start=i===0||shown[i-1].dir!==f.dir;
 return (start?'<h3 class="fileGroup">'+(f.dir?'Folders':'Files')+'</h3>':'')+`<button draggable="true" class="file ${selection.has(f.path)?'chosen':''}" data-index="${i}" title="${esc(f.name)}">${fileArt(f)}<span class="clip">${esc(f.name)}</span>${gridFiles?'':`<small>${f.dir?'Folder':sizeText(f.size)}</small><small>${esc(fileTime(f.mtime))}</small>`}</button>`
 }).join('')||'<div class="emptyFiles">'+sym('folder-search',34)+'<b>'+(queryFiles||fileFilter!=='All'?'No matching items':'This folder is empty')+'</b>'+btn(queryFiles||fileFilter!=='All'?'clearFiles':'create:folder',queryFiles||fileFilter!=='All'?'Clear filters':'New folder')+'</div>';
 if(files.path==='.'&&!queryFiles&&fileFilter==='All'){
  area.insertAdjacentHTML('beforeend','<section id="lastFiles"></section>');drawLatest()
 }
 area.querySelector('.file.chosen')?.scrollIntoView({block:'nearest'});
 if(openAfterReveal){const open=selection.has(openAfterReveal);openAfterReveal='';if(open)fileOpen()}
 area.onclick=e=>{
  const b=e.target.closest('.file');
  if(!b){if(!e.target.closest('button')){selection.clear();drawFiles()}return}
  const i=+b.dataset.index,f=shown[i];
  if(!e.ctrlKey&&!e.metaKey)selection.clear();
  if(e.shiftKey&&fileAnchor>=0){
   for(let j=Math.min(fileAnchor,i);j<=Math.max(fileAnchor,i);j++)selection.add(shown[j].path)
  }else{fileAnchor=i;if(selection.has(f.path))selection.delete(f.path);else selection.add(f.path)}
  area.querySelectorAll('.file').forEach(x=>x.classList.toggle('chosen',selection.has(shown[+x.dataset.index].path)));
  $('filePrompt').innerHTML='';fileFoot()
 };
 area.ondblclick=e=>{if(e.target.closest('.file'))fileOpen()};
 fileFoot()
}
function drawLatest(){
 const area=$('lastFiles');if(!area)return;
 area.innerHTML=timelineFiles.length?'<h3 class="fileGroup">Recently modified</h3>'+timelineFiles.map((f,i)=>btn('reveal:'+i,fileArt(f)+'<span class="clip">'+esc(f.name)+'</span><small class="clip">'+esc(parentOf(f.path)==='.'?'Home':parentOf(f.path))+'</small><small>'+esc(fileTime(f.mtime))+'</small>','latest',f.path)).join(''):''
}
function fileFoot(){
 fileTools();renderPeek();
 const picked=shown.filter(f=>selection.has(f.path));
 $('fileFoot').innerHTML=`<small>${shown.length} items${selection.size?' · '+selection.size+' selected'+(picked.every(f=>!f.dir&&f.size!=null)?' · '+sizeText(picked.reduce((n,f)=>n+f.size,0)):''):''} ${clipFiles?'· '+clipFiles.paths.length+' on clipboard':''}</small><div class="row">${selection.size===1?btn('openSelected','Open','primary'):''}${native&&selection.size===1&&/\.(png|jpe?g|webp)$/i.test([...selection][0])?btn('wall:'+[...selection][0],'Set wallpaper'):''}</div>`
}
function fileOpen(){
 const p=[...selection][0],f=shown.find(x=>x.path===p);if(!f)return;
 if(f.dir)return browse(p);
 if(native&&/\.(png|jpe?g|webp|gif|bmp)$/i.test(p)){openApp('Photos');send('photo',p);return}
 if(native)return act('file:'+p);
 if(f.scene)return showNativePhoto({name:f.name,url:studioScenes[f.scene]});
 $('filePrompt').innerHTML=`<div class="card stack"><b>${esc(f.name)}</b><textarea id="practiceText" style="height:84px">${esc(f.text||'')}</textarea>${btn('savePractice','Save')}</div>`
}
function fileKeys(e){
 if(e.ctrlKey&&e.key==='f') {e.preventDefault();$('findfiles')?.focus();return}
 if(e.key===' '&&selection.size===1){e.preventDefault();act('peek');return}
 let cmd=({'F2':'rename','Delete':'trash','Enter':'openSelected','Backspace':'parent'})[e.key];
 if(e.ctrlKey)cmd=({c:'copy',x:'cut',v:'paste',a:'selectAll',h:'showHidden'})[e.key];
 if(cmd){e.preventDefault();act(cmd)}
}
function fileOp(op,name='',folder=files.path,dropped=null){
 const paths=op==='paste'?clipFiles.paths:(dropped||[...selection]),kind=op==='paste'?clipFiles.mode:op;
 if(['folder','file','rename'].includes(kind)&&(!name.trim()||name.includes('/')||['.','..'].includes(name)))return notify('Enter a valid name');
 const payload={kind,paths,folder,name,refresh:files.path};
 if(native){send('change',payload)}
 else{
 let temp=virtual.slice();
 try{
 const add=f=>{if(temp.some(x=>x.path===f.path))throw Error('Name already exists');temp.push(f)};
 if(['folder','file'].includes(kind))add({path:joinPath(files.path,name),dir:kind==='folder',mtime:now()});
 else for(const p of paths){
 const group=temp.filter(x=>x.path===p||x.path.startsWith(p+'/')),dest=joinPath(folder,kind==='rename'?name:baseName(p));
 if(kind!=='trash'){if(dest.startsWith(p+'/'))throw Error('Cannot move into itself');for(const x of group)add({...x,path:dest+x.path.slice(p.length)})}
 if(kind!=='copy')temp=temp.filter(x=>!group.includes(x))
 }
 virtual=save('practice',temp);browse(files.path,false)
 }catch(e){notify('Files',e.message);return}
 }
 if(op==='paste'&&kind==='cut'){clipFiles=null;if(!native)fileFoot()}
}


let installed=[],storeStatus='',pending='',noteId='',notebook=get('notebook',[]),tabsNotes=[],fileTabs=['.'],tabIndex=0;
function mixer(){
 const audio=devices.sound||{};
 return `<div class="stack"><div class="between"><h2>Sound mixer</h2>${tool('scan','refresh-cw','Refresh')}</div>${sliders(['volume'])}${['sinks','sources','sink-inputs','source-outputs'].map((list,i)=>`<h3>${['Playback devices','Microphones','App volume','Recording apps'][i]}</h3>${(audio[list]||[]).map(d=>{
 const kind=list.slice(0,-1),addr=kind+':'+d.id;
 return `<div class="card stack"><div class="between"><b class="clip">${esc(d.name)}</b>${i<2?btn('snd:default:'+addr,d.active?'Default':'Set default',d.active?'chosen':''):`<select data-route="${addr}">${(audio[i===2?'sinks':'sources']||[]).map(a=>`<option value="${a.id}" ${a.id===d.route?'selected':''}>${esc(a.name)}</option>`).join('')}</select>`}</div><div class="row range">${tool('snd:mute:'+addr,d.muted?'volume-x':'volume-2','Toggle mute')}${d.volume==null?'':`<input type="range" min="0" max="100" data-mixer="${addr}" aria-label="Volume" value="${d.volume}"><output>${d.volume}%</output>`}</div></div>`
 }).join('')||'<small>No active devices or streams</small>'}`).join('')}<small>Linux audio routing via PipeWire and PulseAudio compatibility.</small></div>`
}
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.route||el.dataset.mixer){const [kind,id]=(el.dataset.route||el.dataset.mixer).split(':');send('sound',[kind,el.dataset.route?'route':'volume',id,+el.value])}});
document.addEventListener('input',e=>{if(e.target.dataset.mixer)e.target.nextSibling.value=e.target.value+'%'});
function download(title,data,ext){
 if(native){send('export',[title,data,ext]);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=title+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function notebookApp(){
 const c=content('Notes');if(!c)return;
 if(!notebook.length)notebook=[{id:'first',title:'My first note',text:notes,at:Date.now()}];
 const n=notebook.find(x=>x.id===noteId)||notebook[0];noteId=n.id;
 if(!tabsNotes.includes(noteId))tabsNotes.push(noteId);
 c.innerHTML=`<div class="split"><nav>${btn('newNote',sym('plus')+' New note','primary')}<input id="noteFilter" type="text" placeholder="Find notes"><div id="noteList"></div></nav><div class="pane stack"><div class="tabline">${tabsNotes.map(id=>btn('note:'+id,esc(notebook.find(x=>x.id===id)?.title||'Untitled'),id===noteId?'chosen':'')+tool('tabClose:'+id,'x','Close tab')).join('')}</div><div class="row"><input type="text" id="noteTitle" style="flex:1;font-size:21px" placeholder="Untitled">${tool('pinNote','pin','Pin note')}${tool('exportNote','download','Export Markdown')}${tool('removeNote','trash-2','Remove')}</div><div class="row">${['bold','italic','heading','list','list-checks','code'].map(i=>tool('format:'+i,i,i)).join('')}</div><textarea id="noteBody" style="height:auto;flex:1;min-height:180px" placeholder="Write here…"></textarea><small id="wordCount"></small></div></div>`;
 $('noteTitle').value=n.title;$('noteBody').value=n.text;
 const draw=()=>{$('noteList').innerHTML=notebook.filter(x=>(x.title+' '+x.text).toLowerCase().includes($('noteFilter').value.toLowerCase())).sort((a,b)=>(+!!b.pin)-(+!!a.pin)||b.at-a.at).map(x=>btn('note:'+x.id,`<div class="clip"><b>${x.pin?'★ ':''}${esc(x.title||'Untitled')}</b><br><small>${esc(x.text.slice(0,38))}</small></div>`,x===n?'chosen':'')).join('');$('wordCount').textContent=(n.text.match(/\S+/g)||[]).length+' words · '+new Date(n.at).toLocaleString()};
 $('noteFilter').oninput=draw;$('noteBody').oninput=$('noteTitle').oninput=()=>{n.text=$('noteBody').value;n.title=$('noteTitle').value;n.at=Date.now();save('notebook',notebook);draw();c.querySelector('.tabline .chosen').textContent=n.title||'Untitled'};draw()
}
const storeApps=[['Firefox','org.mozilla.firefox','Browser'],['LibreOffice','org.libreoffice.LibreOffice','Office suite'],['GIMP','org.gimp.GIMP','Photo editing'],['VLC','org.videolan.VLC','Media player'],['Krita','org.kde.krita','Illustration'],['Inkscape','org.inkscape.Inkscape','Vector graphics'],['Audacity','org.audacityteam.Audacity','Audio editing'],['OBS Studio','com.obsproject.Studio','Screen recording'],['Blender','org.blender.Blender','3D design'],['Kdenlive','org.kde.kdenlive','Video editing']];
function captureApp(){
 content('Capture').innerHTML=`<div class="stack"><div class="hero"><h1>Screenshot</h1>${sym('scan',55)}</div><select id="captureMode"><option value="region">Select a region</option><option value="screen">All displays</option><option value="window">Focused native window</option></select><label>Delay <select id="delay">${[0,3,5,10].map(n=>`<option value="${n}">${n} seconds</option>`).join('')}</select></label><label><input id="cursor" type="checkbox"> Include pointer</label><label><input id="toClip" type="checkbox" checked> Also copy to clipboard</label>${btn('capture','Take screenshot','primary')}<small>Requires a UIDE login session. Saved in Pictures. Use Paint to import and annotate the image.</small>${btn('app:Paint','Open Paint')}</div>`
}
let officePage='Write',slideIndex=0;
function office(){
 const c=content('Office'),slides=get('slides',['Your first slide']),cells=get('cells',{});
 const table=Array.from({length:18},(_,y)=>'<tr><th>'+(y+1)+'</th>'+[...'ABCDEFGH'].map(x=>`<td><input data-cell="${x+(y+1)}" value="${esc(cells[x+(y+1)]||'')}"></td>`).join('')+'</tr>').join('');
 c.innerHTML=`<div class="stack"><div class="between"><div class="row">${['Write','Sheets','Slides'].map(x=>btn('office:'+x,x,x===officePage?'chosen':'')).join('')}</div>${tool('officeExport','download','Export')}${btn('suite','LibreOffice ↗')}</div>${officePage==='Write'?`<textarea id="writer" style="min-height:400px;font:18px/1.7 Georgia;padding:35px" placeholder="Start writing…"></textarea>`:officePage==='Sheets'?`<small>18 rows × 8 columns · Numeric totals below</small><div class="scroll"><table><thead><tr><th></th>${[...'ABCDEFGH'].map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${table}</tbody><tfoot></tfoot></table></div>`:`<div class="row">${slides.map((x,i)=>btn('slide:'+i,i+1,i===slideIndex?'chosen':'')).join('')}${btn('addSlide','+')}</div><textarea class="slide" id="slide"></textarea>`}</div>`;
 if($('writer')){$('writer').value=get('writer','');$('writer').oninput=e=>save('writer',e.target.value)}
 if($('slide')){$('slide').value=slides[slideIndex];$('slide').oninput=e=>{slides[slideIndex]=e.target.value;save('slides',slides)}}
 const sum=()=>{c.querySelector('tfoot').innerHTML='<tr><th>Σ</th>'+[...'ABCDEFGH'].map(x=>'<th>'+Object.entries(cells).filter(([k])=>k[0]===x).reduce((a,[k,v])=>a+(Number(v)||0),0)+'</th>').join('')+'</tr>'};
 if(c.querySelector('table')){sum();c.querySelectorAll('[data-cell]').forEach(x=>x.oninput=()=>{cells[x.dataset.cell]=x.value;save('cells',cells);sum()})}
}
function confirmAction(title,text,yes){
 pending=yes;menu='confirm';fly.hidden=false;fly.className='confirm';fly.innerHTML=`<div class="stack"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row">${btn('cancel','Cancel')}${btn('accept','Continue','primary')}</div></div>`;sync()
}
function extended(cmd){
 const [k,v,x,y]=cmd.split(':'),arg=cmd.slice(k.length+1),n=notebook.find(a=>a.id===noteId);
 switch(k){
 case 'accept':{const fn=pending;pending=null;dismiss();if(fn)fn();break}
 case 'finish':save('flowAsked',true);save('welcomed',true);act('close');toggle('start');break;
 case 'account':if(native)send('sessionList');else notify('UIDE','Account switching requires a login session.');break;
 case 'switchTo':hideApps();send('switchUser',v);break;
 case 'option':save(v,!get(v,false));studioRefresh();break;
 case 'color':save('color',v);studioRefresh();break;
 case 'settings':openApp('Settings');settingsPage=v;settings();if(v==='Display'&&sessionMode)send('displayInfo');break;
 case 'keyboardSet':{const k=$('keyboardLayout').value;if(sessionMode)send('keyboardSet',k);else notify('Keyboard','Change layout in the host desktop');break}
 case 'displayRefresh':send('displayInfo');break;
 case 'displayApply':{const box=$('display-'+v);const data=Object.fromEntries([...box.querySelectorAll('[data-field]')].map(e=>[e.dataset.field,e.value]));send('displayApply',{name:displayInfo[+v].name,...data});break}
 case 'displayKeep':send('displayKeep');break;
 case 'displayUndo':send('displayUndo');break;
 case 'nativeMax':hideApps();send('nativeMax',Number(v));break;
 case 'nativeMin':dismiss();send('nativeMin',Number(v));break;
 case 'clearHistory':alerts=[];bar();settings();break;
 case 'forget':counts=save('counts',{});recent=save('recent',[]);notify('History cleared');break;

 case 'weather':if($('city').value.trim())requestWeather(save('city',$('city').value.trim()));break;
 case 'city':requestWeather(cities[+v]);break;
 case 'refreshWeather':requestWeather(forecast.city);break;
 case 'unit':unit=save('unit',unit==='C'?'F':'C');if(forecast){weather=save('weather',forecast.city.name+' '+temp(forecast.data.current.temperature_2m));bar()}weatherApp();break;
 case 'sub':sub=v;if(native&&v)send('devices',v);quick();break;
 case 'toggle':
 if(v==='dnd')dnd=save('dnd',!dnd);
 else if(v==='dark'){save('dark',!get('dark',false));applyPrefs()}
 else send(v,!state[v]);
 if(menu==='quick')quick();else if(active==='Settings')settings();break;
 case 'scan':{const p=sub||((active==='Settings')?settingsPage:active);send('devices',p==='Network'?'Scan':p==='Bluetooth'?'Discover':p);break}
 case 'join':{const net=devices.wifi[+v];if(net.active||!net.security||net.security==='--')send('wifiJoin',[net.id,'',net.active]);else{const parent=(menu?fly:content(active)).querySelector('.joinbox');parent.innerHTML=`<p>${esc(net.name)}</p><div class="row"><input type="password" autocomplete="off" placeholder="Wi-Fi password">${btn('wifiPass:'+v,'Connect')}</div>`;parent.querySelector('input').focus()}break}
 case 'wifiPass':{const field=(menu?fly:content(active)).querySelector('.joinbox input');send('wifiJoin',[devices.wifi[+v].id,field.value,false]);field.value='';field.parentNode.remove();break}
 case 'bt':{const b=devices.bt[+v];send('bt',[b.id,b.connected?'disconnect':b.paired?'connect':'pair']);break}
 case 'profile':send('profile',v);break;
 case 'snd':send('sound',[x,v,+y,0]);break;
 case 'native':hideApps();send('system',v);break;
 case 'termClear':term.clear();term.focus();break;
 case 'termRestart':confirmAction('Restart terminal','The current shell will close.',()=>{endTerminal();terminalApp()});break;
 case 'termBigger':case 'termSmaller':term.options.fontSize=Math.max(9,Math.min(32,term.options.fontSize+(k==='termBigger'?1:-1)));fitAddon.fit();term.focus();break;
 case 'capture':{const spec=[+$('delay').value,$('captureMode').value,$('cursor').checked,$('toClip').checked];hideApps();send('capture',spec);break}
 case 'store':{const [title,id]=storeApps[+v];const run=()=>{storeStatus='Working on '+title+'…';storeApp();send('store',[x,id])};if(x==='run')run();else confirmAction(x+' '+title+'?',x==='install'?'Add Flathub if needed and install this app for your account.':'Change your user Flatpak installation.',run);break}
 case 'newNote':noteId=String(Date.now());notebook.unshift({id:noteId,at:Date.now(),title:'',text:''});save('notebook',notebook);notebookApp();$('noteTitle').focus();break;
 case 'note':noteId=v;notebookApp();break;
 case 'tabClose':tabsNotes=tabsNotes.filter(t=>t!==v);if(noteId===v)noteId=tabsNotes.at(-1)||'';notebookApp();break;
 case 'pinNote':n.pin=!n.pin;save('notebook',notebook);notebookApp();break;
 case 'removeNote':confirmAction('Delete note?','This cannot be undone.',()=>{notebook=save('notebook',notebook.filter(t=>t!==n));tabsNotes=tabsNotes.filter(t=>t!==n.id);notes='';notebookApp()});break;
 case 'exportNote':download(n.title||'Note',n.text,'md');break;
 case 'format':{const t=$('noteBody'),z={bold:'**',italic:'*',heading:'# ',list:'- ','list-checks':'- [ ] ',code:'`'}[v];t.setRangeText(z+t.value.slice(t.selectionStart,t.selectionEnd)+(['bold','italic','code'].includes(v)?z:''),t.selectionStart,t.selectionEnd,'end');t.oninput();t.focus();break}
 case 'office':officePage=v;office();break;
 case 'suite':send('office',({Write:'writer',Sheets:'calc',Slides:'impress'})[officePage]);if(native)hideApps();break;
 case 'slide':slideIndex=+v;office();break;
 case 'addSlide':{let s=get('slides',['Your first slide']);slideIndex=s.push('')-1;save('slides',s);office();break}
 case 'officeExport':{
 if(officePage==='Write')download('Document',get('writer',''),'txt');
 if(officePage==='Slides')download('Slides','<!doctype html><meta charset="utf-8"><style>body{margin:0}section{white-space:pre-wrap;display:grid;place-items:center;height:100vh;background:#153476;color:white;font:5vw system-ui;break-after:page}</style>'+get('slides',[]).map(s=>'<section>'+esc(s)+'</section>').join(''),'html');
 if(officePage==='Sheets'){const cells=get('cells',{});download('Sheet',Array.from({length:18},(_,y)=>[...'ABCDEFGH'].map(x=>'"'+(cells[x+(y+1)]||'').replace(/^\s*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"').join(',')).join('\n'),'csv')}break}
 case 'peek':inspectFiles=!inspectFiles;renderPeek();break;
 case 'filterFiles':fileFilter=v;selection.clear();drawFiles();break;
 case 'clearFiles':fileFilter='All';queryFiles='';$('findfiles').value='';selection.clear();drawFiles();break;
 case 'pinDir':case 'unpinDir':{
 const path=k==='unpinDir'?savedPlaces[+v]:shown.find(f=>f.dir&&selection.has(f.path))?.path||files.path;
 if(path&&path!=='.')savedPlaces=save('savedPlaces',savedPlaces.includes(path)?savedPlaces.filter(x=>x!==path):[...savedPlaces,path]);
 showFiles();break}
 case 'reveal':{const f=timelineFiles[+v];if(f){revealFile=f.path;inspectFiles=true;browse(parentOf(f.path))}break}
 case 'browse':browse(arg);break;
 case 'newFileTab':tabIndex=fileTabs.push('.')-1;browse('.',false);break;
 case 'fileTab':tabIndex=+v;browse(fileTabs[tabIndex],false);break;
 case 'closeFileTab':if(fileTabs.length>1){fileTabs.splice(+v,1);if(+v<tabIndex)tabIndex--;tabIndex=Math.min(tabIndex,fileTabs.length-1);browse(fileTabs[tabIndex],false)}break;
 case 'prevDir':if(historyStack.length){future.push(files.path);browse(historyStack.pop(),false)}break;
 case 'nextDir':if(future.length){historyStack.push(files.path);browse(future.pop(),false)}break;
 case 'parent':browse(parentOf(files.path));break;
 case 'reloadDir':browse(files.path,false);break;
 case 'externalFolder':case 'nativeTrash':hideApps();send(k,files.path);break;
 case 'showHidden':hiddenFiles=save('hidden',!hiddenFiles);showFiles();break;
 case 'fileview':gridFiles=save('gridFiles',!gridFiles);showFiles();break;
 case 'reverse':reverse=save('fileReverse',!reverse);drawFiles();break;
 case 'selectAll':selection=new Set(shown.map(f=>f.path));drawFiles();break;
 case 'openSelected':fileOpen();break;
 case 'copy':case 'cut':if(selection.size){clipFiles={mode:k,paths:[...selection]};fileFoot()}break;
 case 'paste':if(clipFiles)fileOp('paste');break;
 case 'trash':if(selection.size)confirmAction(native?'Move to Trash?':'Remove practice items?',selection.size+' selected items',()=>fileOp('trash'));break;
 case 'info':{let f=shown.find(x=>selection.has(x.path));if(f)$('filePrompt').innerHTML=row(fileSymbol(f),f.path,(f.dir?'Folder':sizeText(f.size))+' · '+(f.mtime?new Date(f.mtime*1000).toLocaleString():''),tool('clearPrompt','x','Close'));break}
 case 'clearPrompt':$('filePrompt').innerHTML='';break;
 case 'rename':case 'create':if(k==='rename'&&selection.size!==1){notify('Select one item');break}
 $('filePrompt').innerHTML=`<div class="row"><input id="filename" type="text" placeholder="Name" value="${esc(k==='rename'?baseName([...selection][0]):'')}">${btn('applyFile:'+(v||k),'Save','primary')}${btn('clearPrompt','Cancel')}</div>`;$('filename').focus();$('filename').onkeydown=e=>{if(e.key==='Enter')act('applyFile:'+(v||k))};break;
 case 'applyFile':fileOp(v,$('filename').value);break;
 case 'savePractice':Object.assign(virtual.find(x=>selection.has(x.path)),{text:$('practiceText').value,mtime:now()});save('practice',virtual);browse(files.path,false);break;
 default:return false
 }
 return true
}

const ctx=document.createElement('div');ctx.id='contextMenu';ctx.hidden=true;document.body.append(ctx);
let ctxApp='',targetText;
function context(x,y,el,name=null){
 const file=el.closest('.file'),frame=el.closest('.window'),shortcut=el.closest('[data-a^="app:"],[data-a^="dock:"]');
 let opts=[];
 if(frame)raise(frame.dataset.app);
 const nativeButton=el.closest('[data-a^="focus:"]'),di=el.closest('[data-di]');
 if(nativeButton){
 const id=nativeButton.dataset.a.slice(6),w=wins.find(t=>t.id===+id);
 opts=[['activate:'+id,'arrow-up-right','Show window']];if(w&&isOrbit(w))opts.push(['app:Browser','plus','New Orbit window']);
 if(w?.ws!=='__i3_scratch')opts.push(['nativeMin:'+id,'minus','Minimize'],['nativeMax:'+id,'square',w?.maxed?'Restore':'Maximize']);
 opts.push(null,['kill:'+id,'x','Close window'])
 }else if(name||di){
 const i=di?+di.dataset.di:desktopItems.findIndex(x=>x.name===name);
 opts=[['deskOpen:'+i,'folder-open','Open'],['deskTrash:'+i,'trash-2','Move to Trash']]
 }else if(el.closest('.console'))opts=[['termCopy','copy','Copy'],['termPaste','clipboard','Paste'],['termClear','eraser','Clear']];
 else if(file||el.closest('#items')){
 if(file){const p=shown[+file.dataset.index].path;if(!selection.has(p)){selection=new Set([p]);drawFiles()}}
 else selection.clear();
 opts=file?[['openSelected','folder-open','Open'],['peek','panel-right','Preview'],...(shown[+file.dataset.index].dir?[['pinDir','pin','Toggle pin']]:[]),['copy','copy','Copy'],['cut','scissors','Cut'],['rename','pencil','Rename'],['info','info','Properties'],['trash','trash-2',native?'Move to Trash':'Remove']]:[['create:folder','folder-plus','New folder'],['create:file','file-plus','New file'],['paste','clipboard','Paste'],['selectAll','list-checks','Select all'],['showHidden','eye','Hidden files'],['reloadDir','refresh-cw','Refresh']]
 }else if(el.matches('input[type=text],textarea')){
 targetText=el;opts=[['textSelect','text-select','Select all'],['textCopy','copy','Copy'],['textCut','scissors','Cut'],['textPaste','clipboard','Paste']]
 }else if(shortcut){
 ctxApp=shortcut.dataset.a.split(':').slice(1).join(':');
 opts=[['app:'+ctxApp,'arrow-up-right','Open'],[get('pins',[]).includes(ctxApp)?'unpin':'pin','pin','Toggle taskbar pin']];
 if(placeApps.includes(ctxApp))opts.push(['place:'+ctxApp+':Left half','panel-left','Open left'],['place:'+ctxApp+':Right half','panel-right','Open right']);
 if(frames.has(ctxApp))opts.push(['ctxMin','minus','Minimize'],['ctxMax','square',frames.get(ctxApp).uideRestore?'Restore':'Maximize'],null,['closeApp','x','Close window'])
 }else if(el.closest('#bar'))opts=[['menu:tasks','panels-top-left','Task view'],['app:Monitor','activity','System Monitor'],['option:classic','align-left','Toggle alignment'],['settings:Taskbar','settings','Taskbar settings']];
 else if(el.closest('canvas'))opts=[['paintUndo','undo','Undo'],['paintRedo','redo','Redo'],['paintSave','download','Save PNG']];
 else if(frame)opts=[['min','minus','Minimize'],['max','square','Maximize / restore'],['menu:snap','layout-grid','Snap layout'],['centerWindow','align-center','Center window'],['topWindow','pin',frame.classList.contains('pinned')?'Unpin window':'Always on top'],['hideOthers','eye-off','Minimize others'],['arrange:grid','grid-2x2','Tile windows'],['close','x','Close']];
 else opts=[['app:File Search','search','Find files'],['app:Workspaces','layers','Workspaces'],['palette','command','Command palette'],['desktopToggle','monitor','Show / restore desktop'],['newDesk:link','link','New shortcut'],['newDesk:folder','folder-plus','New folder'],['newDesk:file','file-plus','New file'],null,['app:Files','folder','Files'],['app:Terminal','terminal','Open Terminal'],['app:Notes','notebook','Notes'],['app:Capture','scan','Screenshot'],null,['settings:Display','monitor','Display settings'],['settings:Personalization','palette','Personalize'],['toggle:dark','moon','Switch theme'],null,['menu:power','power','Power']];
 ctx.innerHTML=opts.map(o=>o?btn(o[0],sym(o[1])+o[2]):'<hr>').join('');
 ctx.hidden=false;ctx.style.left=Math.max(0,Math.min(x,innerWidth-ctx.offsetWidth-5))+'px';ctx.style.top=Math.max(0,Math.min(y,innerHeight-ctx.offsetHeight-5))+'px';send('overlay',true);sync.last=true;updateHitboxes()
}
document.addEventListener('contextmenu',e=>{e.preventDefault();context(e.clientX,e.clientY,e.target)});
document.addEventListener('pointerdown',e=>{if(!ctx.hidden&&!ctx.contains(e.target)){ctx.hidden=true;sync()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ctx.hidden){e.stopImmediatePropagation();ctx.hidden=true;sync()}},true);
ctx.onclick=async e=>{
 e.stopPropagation();const b=e.target.closest('button');if(!b)return;
 const key=b.dataset.a;ctx.hidden=true;
 if(key==='pin'||key==='unpin'){const p=get('pins',[]);save('pins',key==='pin'?[...p,ctxApp]:p.filter(a=>a!==ctxApp))}
 else if(key==='closeApp'){raise(ctxApp);act('close')}
 else if(key.startsWith('paint'))content('Paint').querySelector('[data-a="'+({paintUndo:'undo',paintRedo:'redo',paintSave:'saveImage'})[key]+'"]').click();
 else if(key.startsWith('text')){
 targetText.focus();
 if(key==='textSelect')targetText.select();
 else if(key==='textPaste'){try{targetText.setRangeText(await navigator.clipboard.readText());targetText.dispatchEvent(new Event('input',{bubbles:true}))}catch{notify('Use Ctrl+V to paste')}}
 else document.execCommand(key==='textCut'?'cut':'copy')
 }else act(key);
 sync()
};


function keyboardPanel(){return row('keyboard','Keyboard layout','Applies to the UIDE Wayland session',`<select id="keyboardLayout">${Object.entries({at:'Deutsch (Österreich)',de:'Deutsch (Deutschland)',us:'English (US)',gb:'English (UK)',tr:'Türkçe'}).map(([k,n])=>`<option value="${k}" ${get('keyboardLayout','at')===k?'selected':''}>${n}</option>`).join('')}</select>`)+btn('keyboardSet','Apply layout','primary')+'<p class="sub">In window mode, change the layout in your host desktop.</p>'}
