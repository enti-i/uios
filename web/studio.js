'use strict';
const studioScenes={Flow:typeof flowURL==='string'?flowURL:'Flow.jpg',Aurora:'Aurora.jpg',Ember:'Ember.jpg'};
const iconStyles=['Flow','Prism','Ink'];
const iconPrefix=(pack=get('pack','Flow'))=>iconStyles.slice(1).includes(pack)?pack+'-':'';
const effectKeys=['flat','squareCorners','accentBorder','noMica','largeTargets','underlineLinks','focusRing','largePointer'];
const dockKeys=['classic','hideWeather','hideSearch','hideTasks','hidePeek','tinyDock','seconds','weekday','isoDate','noDate','longToast'];
const profileKeys=[...effectKeys,...dockKeys,'dark','contrast','reduce','solid','big','mono','outlineMove','rememberSize','noEdges','snapHover','noDesktop','showDots'];
const sceneName=()=>Object.hasOwn(studioScenes,get('scene','Flow'))?get('scene','Flow'):'Flow';
function applyStudio(){
 const name=sceneName();
 flowPaint();
 for(const k of [...effectKeys,...dockKeys])root.classList.toggle(k,get(k,false));
 if(!accent&&name!=='Flow')root.style.setProperty('--accent',name==='Aurora'?(get('dark',false)?'#67e9d8':'#00796c'):(get('dark',false)?'#ffa581':'#b74221'));
}
function studioClock(d){
 const mode=get('hourCycle','Auto');
 const time=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',...(mode==='Auto'?{}:{hour12:mode==='12h'}),...(get('seconds',false)?{second:'2-digit'}:{})});
 const date=get('isoDate',false)?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):d.toLocaleDateString();
 return time+(get('noDate',false)?'':'<br>'+(get('weekday',false)?d.toLocaleDateString([],{weekday:'short'})+' ':'')+date)
}
function studioChoice(cmd,name,art,current){
 return '<button class="sample" data-a="'+cmd+name+'" aria-pressed="'+(current===name)+'">'+art+'<span>'+name+(current===name?' ✓':'')+'</span></button>'
}
function stylePicker(){
 const pack=get('pack','Flow'),scene=get('scene','Flow');
 return '<div class="between"><strong>Wallpaper'+(scene==='Custom'?' · Custom':'')+'</strong>'+btn('app:Files','Browse files')+'</div><div class="samples">'+
 Object.keys(studioScenes).map(n=>studioChoice('scene:',n,'<img alt="" src="'+studioScenes[n]+'">',scene)).join('')+
 '</div>'+flowCard()+'<div class="between"><strong>App icons</strong><small>31 built-in apps + Start</small></div><div class="samples">'+
 iconStyles.map(n=>studioChoice('pack:',n,'<div>'+['Files','Settings','Photos'].map(a=>'<img alt="" src="'+(typeof embeddedIcons==='undefined'?'icons/'+iconPrefix(n)+a+'.svg':embeddedIcons[iconPrefix(n)+a])+'">').join('')+'</div>',pack)).join('')+
 '</div>'+row('pipette','Custom accent','Applies across UIDE','<input aria-label="Custom accent" id="customTint" type="color" value="'+esc(get('color','')||'#0078d4')+'">')
}
function studioPage(page,opt){
 if(page==='Taskbar')return row('clock','Clock format','Local time',['Auto','12h','24h'].map(n=>btn('hours:'+n,n,get('hourCycle','Auto')===n?'chosen':'')).join(''))+
 [['classic','align-left','Left alignment','The dock takes the weather position'],['hideWeather','cloud','Hide weather','Keep more space for apps'],['hideSearch','search','Hide search','Search remains available in Start'],['hideTasks','layers','Hide Task View','Use the taskbar context menu instead'],['hidePeek','monitor','Hide desktop strip','Remove the right-edge shortcut'],['tinyDock','grid-2x2','Compact icons','More space for running apps'],['seconds','clock','Show seconds','Update the clock every second'],['weekday','calendar','Show weekday','Add the short day name'],['isoDate','calendar-days','ISO date','Year-month-day'],['noDate','clock','Time only','Hide the date line']].map(x=>opt(...x)).join('');
 if(page==='Effects')return [['flat','layers','Disable shadows','Flatter windows and menus'],['squareCorners','square','Square corners','Built-in windows'],['accentBorder','palette','Accent frame','Outline windows in your accent color'],['noMica','image','Disable wallpaper tint','Skip the blurred window backdrop'],['largeTargets','mouse-pointer','Wide caption buttons','Larger hit areas for window controls'],['underlineLinks','underline','Underline links','Highlight clickable text links'],['focusRing','focus','Keyboard focus ring','Stronger focus indicator'],['largePointer','mouse-pointer','Crosshair pointer','Precision cursor on buttons'],['solid','layers','Opaque surfaces','Reduce transparency'],['reduce','activity','Reduced motion','Skip transitions']].map(x=>opt(...x)).join('');
 return '<p class="sub">Save your look, taskbar, accessibility and window preferences on this device. Personal photo files are excluded.</p>'+['Work','Study','Evening'].map(n=>{
 const p=get('look'+n,null);
 return row('layers',n,p?[p.scene||'Keep wallpaper',p.pack,p.dark?'Dark':'Light'].join(' · '):'Empty',btn('saveLook:'+n,p?'Replace':'Save')+(p?btn('useLook:'+n,'Apply','primary')+btn('dropLook:'+n,'Delete'):''))
 }).join('')+row('rotate-ccw','Original appearance','Keep saved profiles, apps and documents',btn('lookDefault','Restore'))
}
function studioRefresh(){
 const pane=content('Settings')?.querySelector('.pane'),y=pane?.scrollTop||0;
 applyPrefs();showDesktop();
 if(!native&&content('Welcome'))welcome();
 for(const img of document.querySelectorAll('img[data-icon]'))img.outerHTML=icon(img.dataset.icon);
 if(pane){settings();content('Settings').querySelector('.pane').scrollTop=y}
}
function switchScene(n){
 if(!Object.hasOwn(studioScenes,n))return;
 save('scene',n);accent='';if(sessionMode)send('scene',n);flowExample('Live');flowPoll()
}
function studioAction(cmd){
 const [k,v]=cmd.split(':');
 if(k==='place'&&placeApps.includes(v)){openApp(v);placeWindow(v,cmd.split(':')[2]);return true}
 if(k==='clearRules'){for(const a of placeApps)localStorage.removeItem('launch:'+a);settings();return true}
 if(k==='scene')switchScene(v);
 else if(k==='pack'&&iconStyles.includes(v))save('pack',v);
 else if(k==='hours')save('hourCycle',v);
 else if(k==='saveLook'){
 const p={scene:get('scene','Flow')==='Custom'?null:sceneName(),pack:get('pack','Flow'),hourCycle:get('hourCycle','Auto'),color:get('color','')};
 for(const n of profileKeys)p[n]=get(n,false);
 save('look'+v,p)
 }else if(k==='dropLook')localStorage.removeItem('look'+v);
 else if(k==='useLook'||k==='lookDefault'){
 const p=k==='useLook'?get('look'+v,null):{scene:'Flow'};if(!p)return true;
 for(const n of profileKeys)save(n,p[n]===true);
 save('pack',p.pack||'Flow');save('color',p.color||'');save('hourCycle',p.hourCycle||'Auto');
 if(p.scene)switchScene(p.scene)
 }else return false;
 studioRefresh();return true
}
document.addEventListener('change',e=>{if(e.target.id==='customTint'){save('color',e.target.value);studioRefresh()}});

// Linear units are expressed in the base unit of each group.
const measures={
 Length:{km:1000,mi:1609.344,m:1,cm:.01,mm:.001,'µm':1e-6,nm:1e-9,in:.0254,ft:.3048,yd:.9144,nmi:1852},
 Temperature:{'°C':1,'°F':5/9,K:1},
 Mass:{kg:1,lb:.45359237,g:.001,mg:1e-6,'µg':1e-9,t:1000,oz:.028349523125,stone:6.35029318,'US ton':907.18474},
 Area:{'m²':1,'ft²':.09290304,'cm²':.0001,'mm²':1e-6,'km²':1e6,'mi²':1609.344**2,'in²':.0254**2,'yd²':.9144**2,ha:10000,acre:4046.8564224},
 Volume:{L:1,mL:.001,'m³':1000,'cm³':.001,'ft³':28.316846592,'US gal':3.785411784,'UK gal':4.54609,'US cup':.2365882365,'US fl oz':.0295735295625,'US tbsp':.01478676478125,'US tsp':.00492892159375},
 Speed:{'km/h':1/3.6,mph:.44704,'m/s':1,'ft/s':.3048,kn:1852/3600,'cm/s':.01},
 Time:{min:60,h:3600,s:1,ms:.001,'µs':1e-6,ns:1e-9,day:86400,week:604800},
 Pressure:{bar:1e5,psi:6894.757293168,Pa:1,kPa:1000,MPa:1e6,hPa:100,atm:101325,Torr:101325/760},
 Energy:{kWh:36e5,J:1,kJ:1e3,MJ:1e6,Wh:3600,cal:4.184,kcal:4184,'BTU (IT)':1055.05585262},
 Power:{W:1,kW:1e3,mW:.001,MW:1e6,'hp (mechanical)':745.69987158227,PS:735.49875},
 Angle:{deg:Math.PI/180,rad:1,turn:2*Math.PI,grad:Math.PI/200,arcmin:Math.PI/10800,arcsec:Math.PI/648000},
 Data:{GB:1e9,GiB:2**30,bit:.125,B:1,kB:1000,MB:1e6,TB:1e12,KiB:1024,MiB:2**20,TiB:2**40},
 Frequency:{Hz:1,kHz:1e3,MHz:1e6,GHz:1e9,THz:1e12,rpm:1/60},
 Force:{N:1,lbf:4.4482216152605,kN:1000,mN:.001,kgf:9.80665,dyn:1e-5},
 'Data rate':{'Mbit/s':1e6,'MB/s':8e6,'bit/s':1,'kbit/s':1000,'Gbit/s':1e9,'GB/s':8e9,'MiB/s':8*2**20}
};
function measure(group,x,a,b){
 const u=measures[group],bias=n=>group!=='Temperature'?0:n==='°F'?32:n==='K'?273.15:0;
 const base=(x-bias(a))*u[a];
 if(group==='Temperature'&&base< -273.150000001)return NaN;
 return base/u[b]+bias(b)
}
function unitStudio(c){
 c.innerHTML='<div class="stack"><h2>Unit converter</h2><select aria-label="Quantity" id="quantity"></select><div class="row wrap"><select id="unitIn" aria-label="From"></select><button id="swapUnits" title="Swap units">⇄</button><select id="unitOut" aria-label="To"></select></div><input type="number" step="any" value="1" aria-label="Amount" id="amount"><div class="card"><small>Result</small><h1 style="user-select:text;overflow-wrap:anywhere" aria-live="polite" id="converted"></h1></div><strong>All equivalents</strong><div id="allUnits" class="grid"></div></div>';
 const q=$('quantity'),a=$('unitIn'),b=$('unitOut'),x=$('amount');
 const options=obj=>Object.keys(obj).map(n=>'<option>'+esc(n)+'</option>').join('');
 q.innerHTML=options(measures);
 if(Object.hasOwn(measures,get('quantity','')))q.value=get('quantity','');
 function draw(){
 const format=n=>{const y=measure(q.value,x.valueAsNumber,a.value,n);return Number.isFinite(y)?Number(y.toPrecision(12))+' '+n:'—'};
 $('converted').textContent=format(b.value);
 $('allUnits').innerHTML=Object.keys(measures[q.value]).map(n=>'<button title="Set target" style="overflow-wrap:anywhere">'+esc(format(n))+'</button>').join('');
 [...$('allUnits').children].forEach((el,i)=>el.onclick=()=>{b.selectedIndex=i;draw()});
 save('pair'+q.value,[a.value,b.value])
 }
 function setup(){
 save('quantity',q.value);a.innerHTML=b.innerHTML=options(measures[q.value]);b.selectedIndex=1;
 const pair=get('pair'+q.value,[]);
 if(pair.length===2&&pair.every(n=>Object.hasOwn(measures[q.value],n)))[a.value,b.value]=pair;
 draw()
 }
 q.onchange=setup;a.onchange=b.onchange=x.oninput=draw;
 $('swapUnits').onclick=()=>{[a.value,b.value]=[b.value,a.value];draw()};setup()
}
function zoneStudio(c){
 const fallback=['Europe/Vienna','Europe/London','Europe/Istanbul','Asia/Tokyo','America/New_York','Australia/Sydney'];
 const zones=[...new Set(['UTC',...fallback,...(Intl.supportedValuesOf?.('timeZone')||[])])].sort();
 let saved=get('zonePins',fallback).filter(z=>zones.includes(z));
 c.innerHTML='<div class="stack"><h2>World clock</h2><div class="row wrap"><input type="search" id="cityFilter" placeholder="Find a city"><select aria-label="Time zone" id="zoneList" style="max-width:100%"></select><button id="pinZone">Add</button></div><div class="row wrap"><label>Plan in local time <input type="datetime-local" id="planTime"></label><button id="liveTime">Now</button></div><div id="zoneCards" class="stack"></div></div>';
 const list=$('zoneList'),q=$('cityFilter'),cards=$('zoneCards'),plan=$('planTime');
 const label=z=>z.replaceAll('_',' ');
 function filter(){list.innerHTML=zones.filter(z=>label(z).toLowerCase().includes(q.value.toLowerCase())&&!saved.includes(z)).map(z=>'<option value="'+z+'">'+label(z)+'</option>').join('');$('pinZone').disabled=!list.value}
 function tickZones(){
 if(!cards.isConnected){clearInterval(timer);return}
 const d=plan.value?new Date(plan.value):new Date();
 if(!Number.isFinite(d.getTime()))return;
 cards.querySelectorAll('time').forEach((el,i)=>el.textContent=d.toLocaleString([],{timeZone:saved[i],weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',timeZoneName:'short'}))
 }
 function draw(){
 cards.innerHTML=saved.map(z=>row('clock',label(z),'','<time></time><button title="Remove">×</button>')).join('');
 cards.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{saved.splice(i,1);draw()});
 save('zonePins',saved);filter();tickZones()
 }
 const timer=setInterval(tickZones,1000);
 q.oninput=filter;plan.oninput=tickZones;$('liveTime').onclick=()=>{plan.value='';tickZones()};
 $('pinZone').onclick=()=>{if(list.value){saved.unshift(list.value);draw()}};draw()
}

// Both the command palette and per-app launch rules use logical work-area fractions.
const placements={
 Maximize:null,'Left half':[0,0,.5,1],'Right half':[.5,0,.5,1],
 'Top left':[0,0,.5,.5],'Top right':[.5,0,.5,.5],
 'Bottom left':[0,.5,.5,.5],'Bottom right':[.5,.5,.5,.5],
 'Left third':[0,0,1/3,1],'Middle third':[1/3,0,1/3,1],'Right third':[2/3,0,1/3,1],
 'Wide left':[0,0,.7,1],'Wide right':[.3,0,.7,1],
 'Narrow left':[0,0,.3,1],'Narrow right':[.7,0,.3,1]
};
const placeApps=built.filter(n=>n!=='Browser'&&!(native&&n==='Media Player')).sort();
function placeWindow(a,where){
 const f=frames.get(a);
 if(!f||!Object.hasOwn(placements,where))return;
 if(where==='Maximize'){if(!f.uideRestore)maximize(f)}
 else tile(f,placements[where])
}
function placeCommands(){
 return placeApps.flatMap(a=>Object.keys(placements).map(n=>[a+' · '+n,'place:'+a+':'+n]))
}
function placePage(){
 return '<p class="sub">Choose where each built-in window opens next time. Default follows the Windows settings. Find temporary layouts in the command palette.</p>'+btn('clearRules','Reset launch positions')+placeApps.map(a=>'<div class="setting">'+icon(a)+'<div>'+a+'</div><select aria-label="'+a+' launch position" data-position="'+a+'">'+['Default',...Object.keys(placements)].map(n=>'<option '+(get('launch:'+a,'Default')===n?'selected':'')+'>'+n+'</option>').join('')+'</select></div>').join('')
}
document.addEventListener('change',e=>{
 const a=e.target.dataset.position;
 if(placeApps.includes(a))save('launch:'+a,e.target.value)
});
