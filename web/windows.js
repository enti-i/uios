'use strict';
// Web windows have a normal rectangle, an optional snap zone and a maximized state.
const fullZone=[0,0,1,1],normalBox=f=>Object.fromEntries(['left','top','width','height'].map(k=>[k,f.style[k]]));
const visibleFrames=()=>[...frames.values()].filter(f=>!f.hidden).sort((a,b)=>+b.style.zIndex- +a.style.zIndex);
let lastDesktop=[],layoutUndo=[],dragging=false;
function captionState(f){
 const b=f.querySelector('header [data-a=max]'),max=f.classList.contains('maximized');
 b.title=max?'Restore':'Maximize';b.setAttribute('aria-label',b.title);
 b.innerHTML=sym(max?'copy':'square',15);
}
function normal(f,rect){
 updateHitboxes();
 f.classList.remove('maximized','snapped');delete f.uideRestore;delete f.zone;delete f.beforeSnap;
 Object.assign(f.style,rect);captionState(f);clampFrame(f)
}
function maximize(f){
 if(!f)return;
 f.style.animation='none';
 if(f.uideRestore){
 const r=f.uideRestore;normal(f,r.box);
 if(r.zone){f.beforeSnap=r.normal;f.zone=r.zone;f.classList.add('snapped');fit(f,r.zone)}
 }else{
 f.uideRestore={box:normalBox(f),zone:f.zone,normal:f.beforeSnap};
 f.classList.remove('snapped');f.classList.add('maximized');captionState(f)
 }
 raise(f.dataset.app)
}
function tile(f,r){
 updateHitboxes();
 const original=f.uideRestore?.normal||f.uideRestore?.box||f.beforeSnap||normalBox(f);
 delete f.uideRestore;f.beforeSnap=original;f.zone=r;f.style.animation='none';
 f.classList.remove('maximized');f.classList.add('snapped');fit(f,r);captionState(f)
}
function clampFrame(f){
 if(f.uideRestore)return;
 if(f.zone)return fit(f,f.zone);
 const x=parseFloat(f.style.left),y=parseFloat(f.style.top);
 f.style.left=Math.max(0,Math.min(x,innerWidth-(f.offsetWidth||parseFloat(f.style.width))))+'px';
 f.style.top=Math.max(0,Math.min(y,innerHeight-48-(f.offsetHeight||parseFloat(f.style.height))))+'px'
}
function drag(e,f){
 if(e.button!==0||e.isPrimary===false||dragging||e.target.closest('button'))return;
 const el=e.currentTarget,id=e.pointerId,X=e.clientX,Y=e.clientY,W=innerWidth,H=innerHeight-48;
 const target=$('target'),outline=get('outlineMove',false),edges=!get('noEdges',false);
 let x=X,y=Y,startX=f.offsetLeft,startY=f.offsetTop,width=f.offsetWidth,dx=X-startX,dy=Y-startY;
 let left=startX,top=startY,raf=0,zone=null,started=false,layer=f;
 function paint(){
 raf=0;
 left=Math.max(0,Math.min(W-width,x-dx));top=Math.max(0,Math.min(H-42,y-dy));
 layer.style.transform='translate3d('+Math.round(left-startX)+'px,'+Math.round(top-startY)+'px,0)';
 const next=!edges?null:x<=14||x>=W-14?
 (y<64||y>H-56?layouts[3][(y>H-56?2:0)+(x<=14?0:1)]:layouts[0][x<=14?0:1]):y<=10?fullZone:null;
 if(next!==zone){zone=next;target.style.display=zone?'block':'none';if(zone)fit(target,zone)}
 }
 function move(p){
 if(p.pointerId!==id)return;
 x=p.clientX;y=p.clientY;
 if(!started){
 if(Math.hypot(x-X,y-Y)<4)return;
 started=dragging=true;updateHitboxes();f.style.animation='none';
 if(f.uideRestore||f.zone){
 const ratio=dx/width;
 normal(f,f.uideRestore?.normal||f.uideRestore?.box||f.beforeSnap);
 width=f.offsetWidth;dx=Math.min(width-80,ratio*width);startX=f.offsetLeft;startY=f.offsetTop
 }
 if(outline){
 layer=document.createElement('div');layer.className='moveOutline';
 Object.assign(layer.style,{left:startX+'px',top:startY+'px',width:width+'px',height:f.offsetHeight+'px'});
 document.body.append(layer)
 }
 document.body.classList.add('moving');layer.classList.add('inMotion')
 }
 if(!raf)raf=requestAnimationFrame(paint)
 }
 function end(p){
 if(p.pointerId!==id)return;
 el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);
 el.removeEventListener('pointercancel',end);el.removeEventListener('lostpointercapture',end);
 if(raf)cancelAnimationFrame(raf);
 if(!started)return;
 dragging=false;updateHitboxes();
 if(p.type==='pointerup'){x=p.clientX;y=p.clientY;paint()}
 layer.classList.remove('inMotion');layer.style.transform='';
 if(outline)layer.remove();
 document.body.classList.remove('moving');target.style.display='none';
 if(p.type!=='pointerup')return;
 if(zone===fullZone)maximize(f);
 else if(zone)tile(f,zone);
 else{f.style.left=Math.round(left)+'px';f.style.top=Math.round(top)+'px'}
 }
 el.setPointerCapture(id);el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);
 el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end)
}
function wireWindow(f){
 sizeWatch.observe(f);f.addEventListener('animationend',updateHitboxes);
 const header=f.querySelector('header');
 header.ondragstart=()=>false;
 header.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 e.stopPropagation();if(active!==f.dataset.app)raise(f.dataset.app);act(b.dataset.a)
 };
 for(const b of header.querySelectorAll('button'))b.setAttribute('aria-label',b.title);
 const old=get('geometry',{})[f.dataset.app];
 if(get('rememberSize',false)&&old&&[old.x,old.y,old.w,old.h].every(Number.isFinite)){
 Object.assign(f.style,{left:old.x+'px',top:old.y+'px',width:old.w+'px',height:old.h+'px'})
 }
 clampFrame(f)
}
function storeBox(f){
 if(!get('rememberSize',false))return;
 const b=f.uideRestore?.normal||f.uideRestore?.box||f.beforeSnap||normalBox(f);
 save('geometry',{...get('geometry',{}),[f.dataset.app]:{x:parseFloat(b.left),y:parseFloat(b.top),w:parseFloat(b.width),h:parseFloat(b.height)}})
}
function nextActive(){active=visibleFrames()[0]?.dataset.app||''}
function organize(mode){
 const list=visibleFrames();
 if(!list.length)return notify('Open a UIDE window first');
 layoutUndo=list.map(f=>({f,box:normalBox(f),zone:f.zone,before:f.beforeSnap,restore:f.uideRestore}));
 const cols=Math.ceil(Math.sqrt(list.length)),rows=Math.ceil(list.length/cols);
 list.forEach((f,i)=>{
 if(mode==='cascade'){
 const offset=(list.length-i-1)%8*24;
 normal(f,{left:offset+'px',top:offset+'px',width:Math.round(innerWidth*.67)+'px',height:Math.round((innerHeight-48)*.7)+'px'})
 }else{
 const row=Math.floor(i/cols),count=Math.min(cols,list.length-row*cols);
 tile(f,[(i%cols)/count,row/rows,1/count,1/rows])
 }
 });
 dismiss()
}
function restoreLayout(){
 for(const {f,box,zone,before,restore} of layoutUndo){
 if(!f.isConnected)continue;
 normal(f,box);if(zone){tile(f,zone);f.beforeSnap=before}
 if(restore){f.uideRestore=restore;f.classList.remove('snapped');f.classList.add('maximized');captionState(f)}
 }
 layoutUndo=[];dismiss()
}
function showAll(){
 const list=visibleFrames();
 if(list.length){lastDesktop=list;hideApps();return}
 const back=lastDesktop.filter(f=>f.isConnected);
 for(const f of back.length?back:frames.values())f.hidden=false;
 nextActive();dismiss()
}
function windowKey(key){
 const f=frames.get(active);
 if(key==='desktopToggle'){showAll();return true}
 if(key==='palette'){palette();return true}
 if(key==='grid'){organize('grid');return true}
 if(!['left','right','maximize','minimize','closeWindow','down'].includes(key))return false;
 if(f&&!f.hidden){
 if(key==='maximize')act('max');
 else if(key==='closeWindow')act('close');
 else if(key==='down'&&f.uideRestore)act('max');
 else if(key==='down'&&f.zone)normal(f,f.beforeSnap);
 else if(key==='minimize'||key==='down')act('min');
 else{dismiss();tile(f,layouts[0][key==='left'?0:1])}
 }else if(sessionMode)send('wmKey',key);
 return true
}
function palette(){
 if(menu==='palette')return dismiss();
 menu='palette';fly.className='palette';fly.hidden=false;
 fly.innerHTML='<div class="stack"><input type="text" id="commandQuery" placeholder="Find an app, setting or window action"><div id="commands"></div></div>';
 const q=$('commandQuery');
 const list=[...Object.keys(studioScenes).map(n=>['Wallpaper · '+n,'scene:'+n]),...iconStyles.map(n=>['Icons · '+n,'pack:'+n]),...['Work','Study','Evening'].filter(n=>get('look'+n,null)).map(n=>['Profile · '+n,'useLook:'+n]),['Tile windows','arrange:grid'],['Cascade windows','arrange:cascade'],['Undo layout','undoLayout'],['Show or restore desktop','desktopToggle'],['Maximize or restore','wm:maximize'],['Snap left','wm:left'],['Snap right','wm:right'],['Center window','centerWindow'],['Always on top','topWindow'],['Minimize others','hideOthers'],['Night or day theme','option:dark'],...Object.keys(categories).map(n=>['Settings · '+n,'settings:'+n]),...apps().map(a=>[a.name,'app:'+a.id]),...placeCommands()];
 q.oninput=()=>{$('commands').innerHTML=list.filter(([n])=>q.value.toLowerCase().trim().split(/\s+/).every(word=>n.toLowerCase().includes(word))).slice(0,q.value.trim()?500:30).map(([n,k])=>btn(k,esc(n),'entry')).join('')||'<small>No matches</small>'};
 q.onkeydown=e=>{if(e.key==='Enter')$('commands').querySelector('button')?.click();if(e.key==='ArrowDown'){e.preventDefault();$('commands').querySelector('button')?.focus()}};
 $('commands').onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||q)?.focus()}};
 q.oninput();sync();q.focus()
}
function windowAction(cmd){
 const f=frames.get(active);
 if(cmd.startsWith('wm:'))return windowKey(cmd.slice(3));
 if(cmd.startsWith('arrange:')){organize(cmd.slice(8));return true}
 if(cmd==='undoLayout'){restoreLayout();return true}
 if(cmd==='desktopToggle'){showAll();return true}
 if(cmd==='palette'){palette();return true}
 if(!['centerWindow','topWindow','hideOthers','resetGeometry'].includes(cmd))return false;
 dismiss();
 if(cmd==='resetGeometry'){save('geometry',{});notify('Saved window sizes cleared');return true}
 if(!f)return true;
 if(cmd==='topWindow'){f.classList.toggle('pinned');raise(active)}
 if(cmd==='hideOthers'){lastDesktop=visibleFrames();frames.forEach(w=>w.hidden=w!==f);sync()}
 if(cmd==='centerWindow'){
 normal(f,f.uideRestore?.normal||f.uideRestore?.box||f.beforeSnap||normalBox(f));
 f.style.left=Math.max(0,(innerWidth-f.offsetWidth)/2)+'px';f.style.top=Math.max(0,(innerHeight-48-f.offsetHeight)/2)+'px'
 }
 return true
}
document.addEventListener('keydown',e=>{
 if(e.repeat||e.target.closest('.xterm'))return;
 let key=e.metaKey?({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'maximize',ArrowDown:'down',d:'desktopToggle'})[e.key]:null;
 if(e.ctrlKey&&e.shiftKey&&e.code==='KeyP')key='palette';
 if(e.altKey&&e.key==='F10')key='maximize';
 if(key){e.preventDefault();e.stopImmediatePropagation();windowKey(key)}
},true);

// A transparent shell must not eat clicks on other applications.
let hitFrame=0,hitCache='';
function updateHitboxes(){
 if(!sessionMode||hitFrame)return;
 hitFrame=requestAnimationFrame(()=>{
 hitFrame=0;
 const boxes=menu||!ctx.hidden||!banner.hidden||dragging?null:visibleFrames().map(f=>{
 const r=f.getBoundingClientRect();
 return [Math.floor(r.x),Math.floor(r.y),Math.ceil(r.width),Math.ceil(r.height)]
 });
 const encoded=JSON.stringify(boxes);
 if(hitCache!==encoded){hitCache=encoded;send('hitboxes',boxes)}
 })
}
const sizeWatch=new ResizeObserver(updateHitboxes);

let searchJob=0,searchRows=[];
function fileSearch(){
 const c=content('File Search');
 c.innerHTML=`<div class="stack"><div class="hero"><div><h1>File Search</h1><p>Search names in your home folder</p></div>${sym('search',42)}</div><div class="row wrap"><input type="text" style="flex:1" id="fileQuery" placeholder="Type at least two characters"><select id="searchRoot"><option value=".">Home</option>${places.map(n=>'<option>'+esc(n)+'</option>').join('')}</select>${btn('findNow','Search','primary')}</div><small id="foundCount">Skips hidden folders and symbolic links · up to 150 matches</small><div class="stack" id="foundFiles"></div></div>`;
 $('fileQuery').onkeydown=e=>{if(e.key==='Enter')runSearch()};
 $('fileQuery').focus()
}
function runSearch(){
 const q=$('fileQuery').value.trim(),dir=$('searchRoot').value;
 if(q.length<2||q.length>120)return notify('Use 2–120 characters');
 $('foundCount').textContent='Searching…';$('foundFiles').innerHTML='';searchJob++;
 if(native)send('findFiles',[searchJob,q,dir]);
 else searchResults([searchJob,virtual.filter(v=>v.path.toLowerCase().includes(q.toLowerCase())).map(v=>({...v,name:baseName(v.path)})),false])
}
function searchResults([id,list,partial]){
 if(id!==searchJob||!$('foundFiles'))return;
 searchRows=list;
 $('foundCount').textContent=list.length+' matches'+(partial?' · partial results, narrow your search':'');
 $('foundFiles').innerHTML=list.map((d,i)=>row(fileSymbol(d),d.name,d.path,tool('locateFile:'+i,'folder-open','Show in Files')+tool('openFound:'+i,'arrow-up-right','Open'))).join('')
}
function projectBoard(){
 const items=get('projectCards',[]);
 content('Board').innerHTML=`<div class="stack"><div class="between"><h1>Project board</h1><small>${items.filter(t=>t.stage===2).length} / ${items.length} complete</small></div>
 <div class="row wrap"><input type="text" id="cardTitle" style="flex:1" placeholder="New task"><input id="cardDate" type="date">${btn('addCard','Add','primary')}</div>
 <div class="board">${['To do','In progress','Done'].map((name,n)=>`<section class="stack"><h2>${name}</h2>${items.map((t,i)=>t.stage===n?`<div class="card stack"><b>${esc(t.title)}</b><small>${esc(t.date||'No due date')}</small><div class="row">${n?tool('backCard:'+i,'arrow-left','Previous stage'):''}${n<2?tool('nextCard:'+i,'arrow-right','Next stage'):''}${tool('removeCard:'+i,'trash-2','Delete')}</div></div>`:'').join('')}</section>`).join('')}</div></div>`;
 $('cardTitle').onkeydown=e=>{if(e.key==='Enter')act('addCard')}
}
function saveScene(){
 const name=$('sceneName').value.trim(),list=visibleFrames().filter(f=>f.dataset.app!=='Workspaces');
 if(!name||!list.length)return notify('Enter a name and open at least one other built-in app');
 const apps=list.reverse().map(f=>{
 const box=f.uideRestore?.normal||f.uideRestore?.box||f.beforeSnap||normalBox(f);
 return {app:f.dataset.app,box,zone:f.zone,max:!!f.uideRestore,pin:f.classList.contains('pinned')}
 });
 save('scenes',[{name,apps},...get('scenes',[])].slice(0,20));scenes()
}
function openScene(i){
 const scene=get('scenes',[])[i];if(!scene)return;
 hideApps();
 for(const a of scene.apps){
 if(!built.includes(a.app)||a.app==='Browser'||(native&&a.app==='Media Player'))continue;
 openApp(a.app);
 const f=frames.get(a.app);f.classList.toggle('pinned',a.pin);
 normal(f,a.box);if(a.zone)tile(f,a.zone);if(a.max)maximize(f);else raise(a.app)
 }
}
function scenes(){
 content('Workspaces').innerHTML=`<div class="stack"><div class="hero"><div><h1>Workspaces</h1><p>Save your UIDE window layouts</p></div>${sym('panels-top-left',42)}</div>
 <div class="row"><input type="text" placeholder="Workspace name" id="sceneName" style="flex:1">${btn('saveScene','Save layout','primary')}</div>
 <small>Stores app names, positions, pins and sizes. Documents and terminal sessions are not copied. Opening a layout hides other UIDE windows.</small>
 ${get('scenes',[]).map((s,i)=>row('layout-grid',s.name,s.apps.map(a=>a.app).join(' · '),btn('openScene:'+i,'Open')+tool('deleteScene:'+i,'trash-2','Delete layout'))).join('')}</div>`
}
function extraAction(cmd){
 const [k,v]=cmd.split(':');
 if(k==='findNow')runSearch();
 else if(k==='openFound'||k==='locateFile'){
 const d=searchRows[v];if(!d)return true;
 if(k==='openFound'&&!d.dir){if(native&&/\.(jpe?g|png|gif|webp|bmp)$/i.test(d.name))send('photo',d.path);else if(native)act('file:'+d.path);else openApp('Text Editor')}
 else{openApp('Files');browse(k==='locateFile'?parentOf(d.path):d.path)}
 }else if(['addCard','nextCard','backCard','removeCard'].includes(k)){
 const cards=get('projectCards',[]);
 if(k==='addCard'){
 const title=$('cardTitle').value.trim();if(!title)return true;
 cards.push({title,date:$('cardDate').value,stage:0})
 }else if(k==='removeCard')cards.splice(+v,1);
 else cards[v].stage+=k==='nextCard'?1:-1;
 save('projectCards',cards);projectBoard()
 }else if(k==='saveScene')saveScene();
 else if(k==='openScene')openScene(+v);
 else if(k==='deleteScene'){save('scenes',get('scenes',[]).filter((_,i)=>i!==+v));scenes()}
 else return false;
 return true
}
