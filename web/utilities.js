'use strict';
// Files owns the search surface. Never apply responses from an earlier search.
let searchJob=0,searchRows=[],searchTimer,pendingFind=false,openAfterReveal='';
function endFind(){
 clearTimeout(searchTimer);searchJob++;pendingFind=false;
 $('findPanel')?.remove()
}
function startFind(){
 const pane=content('Files')?.querySelector('.filesPane');
 if(!pane){pendingFind=true;return}
 if($('fileQuery'))return $('fileQuery').select();
 pendingFind=false;
 const roots=[...new Set(['.',files.path,...savedPlaces,...(native?places:['Documents','Pictures','Downloads','Music','Videos'])])];
 pane.insertAdjacentHTML('beforeend',`<section id="findPanel" class="stack">
 <div class="between"><h2>Search files</h2>${btn('endFind',sym('arrow-left',16)+' Back to folder','','Esc')}</div>
 <div class="row wrap"><input type="search" id="fileQuery" aria-label="File name" maxlength="120" placeholder="File or folder name" value="${esc(queryFiles)}">
 <select aria-label="Search in" id="searchRoot">${roots.map(p=>'<option value="'+esc(p)+'">'+esc(p==='.'?'Home':p)+'</option>').join('')}</select>
 ${btn('findNow','Search','primary')}</div>
 <div class="row wrap"><select id="searchKind" aria-label="File type">${['All','Documents','Images','Media','Folders','Other'].map(n=>'<option>'+n+'</option>').join('')}</select>
 <select id="searchOrder" aria-label="Sort results"><option>Name</option><option>Newest</option><option>Largest</option></select>
 <small id="foundCount" role="status">Enter at least 2 characters · includes subfolders</small></div>
 <div id="foundFiles"></div></section>`);
 const inp=$('fileQuery');
 inp.onkeydown=e=>{if(e.key==='Enter')runSearch()};
 inp.oninput=()=>{clearTimeout(searchTimer);searchJob++;searchRows=[];$('foundFiles').replaceChildren();$('foundCount').textContent='…';searchTimer=setTimeout(runSearch,380)};
 $('searchRoot').onchange=runSearch;
 $('searchKind').onchange=$('searchOrder').onchange=drawMatches;
 inp.select();if(inp.value)runSearch()
}
const practiceSize=f=>f.scene?({Flow:1135657,Aurora:2374246,Ember:1937065})[f.scene]:new Blob([f.text||'']).size;
function practiceRows(dir){
 return virtual.filter(v=>(dir==='.'||v.path.startsWith(dir+'/'))&&!v.path.split('/').some(n=>n.startsWith('.')||['node_modules','__pycache__'].includes(n))).map(v=>({...v,name:baseName(v.path),size:v.dir?0:practiceSize(v)}))
}
let partialFind=false;
function runSearch(){
 clearTimeout(searchTimer);if(!$('fileQuery'))return;
 const q=$('fileQuery').value.trim(),dir=$('searchRoot').value;
 const id=++searchJob;searchRows=[];partialFind=false;$('foundFiles').replaceChildren();
 if(q.length<2){$('foundCount').textContent='Enter at least 2 characters';return}
 $('foundCount').textContent='Searching…';
 if(native)return send('findFiles',[id,q,dir]);
 const rows=practiceRows(dir).filter(v=>v.name.toLowerCase().includes(q.toLowerCase()));
 searchResults([id,rows.slice(0,150),rows.length>150])
}
function searchResults([id,list,partial]){
 if(id!==searchJob||!$('foundFiles'))return;
 searchRows=list;partialFind=partial;drawMatches()
}
function drawMatches(){
 const type=$('searchKind').value,order=$('searchOrder').value;
 searchRows.sort((a,b)=>order==='Name'?a.name.localeCompare(b.name):order==='Newest'?(b.mtime||0)-(a.mtime||0):b.size-a.size);
 const rows=searchRows.map((f,i)=>type==='All'||fileKind(f)===type?resultRow(f,i,'locateFile'):'').filter(Boolean);
 $('foundCount').textContent=rows.length+' matches'+(partialFind?' · Partial results, narrow your search':'');
 $('foundFiles').innerHTML=rows.join('')||'<div class="emptyFiles">Try a different name, type or location.</div>'
}
function resultRow(f,i,cmd){
 return '<div class="utilityRow">'+btn((cmd==='locateFile'?'openFound':cmd)+':'+i,fileArt(f)+'<span class="clip">'+esc(f.name)+'<small class="clip">'+esc(f.path)+'</small></span>','resultName',f.path)+'<small>'+(f.dir?'Folder':sizeText(f.size))+'</small>'+tool(cmd+':'+i,'folder-open','Show in Files')+'</div>'
}
function revealResult(f,open=false){
 if(!f)return;
 openApp('Files');
 if(f.dir&&open)return browse(f.path);
 revealFile=f.path;openAfterReveal=open?f.path:'';inspectFiles=!open;
 browse(parentOf(f.path))
}
let usageJob=0,usageRows=[];
function storageApp(){
 content('Storage').innerHTML=`<div class="stack"><div class="between"><h1>Storage</h1>${btn('rescan',sym('refresh-cw',16)+' Refresh')}</div>
 <small>${native?'Visible files in Home · logical sizes · links excluded':'Local examples · preview only'}</small><div class="stack" id="usageData">Scanning…</div></div>`;
 const id=++usageJob;
 if(native)return send('usage',id);
 const rows=practiceRows('.').filter(f=>!f.dir).sort((a,b)=>b.size-a.size),sizes=new Map();
 for(const f of rows){const key=f.path.includes('/')?f.path.split('/')[0]:'.';sizes.set(key,(sizes.get(key)||0)+f.size)}
 drawUsage({id,groups:[...sizes],rows:rows.slice(0,20),count:rows.length,total:rows.reduce((s,f)=>s+f.size,0)})
}
function drawUsage({id,groups,rows,count,total,partial}){
 if(!$('usageData')||id!==usageJob)return;
 usageRows=rows;
 const colors=['#3086ef','#1bbca3','#9665e6','#ee9750','#e15a92','#8791a8'];
 groups.sort((a,b)=>b[1]-a[1]);
 const top=groups.slice(0,5);
 if(groups.length>5)top.push([null,groups.slice(5).reduce((n,g)=>n+g[1],0)]);
 $('usageData').innerHTML=`<section class="card stack"><div class="between"><h1>${sizeText(total)}</h1><span>${count} files</span></div>
 ${partial?'<strong>Partial scan · time, entry or access limit reached</strong>':''}
 <div class="usageBar">${top.map(([,n],i)=>'<i style="background:'+colors[i]+';width:'+100*n/(total||1)+'%"></i>').join('')}</div>
 ${top.map(([dir,n],i)=>{const label='<i style="background:'+colors[i]+'"></i><span class="clip">'+esc(dir==null?'Other folders':dir==='.'?'Home files':dir)+'</span><b>'+sizeText(n)+'</b>';return dir==null?'<div class="usageKey">'+label+'</div>':btn('usageFolder:'+dir,label,'usageKey')}).join('')}</section>
 <h2>Largest files</h2>${rows.map((f,i)=>resultRow(f,i,'usageShow')).join('')||'No visible files'}`
}
const textCandidate=f=>!f.dir&&/\.(md|txt|csv|json|html|css|py|js|rs|log|toml|xml|yaml|yml|sh)$/i.test(f.name);
let pairJob=0;
function compareApp(){
 content('Compare').innerHTML=`<div class="stack"><div class="between"><h1>Compare</h1>${btn('swapPair',sym('arrow-left-right',16)+' Swap')}</div>
 <small>Paste text or select two text files in Files. Up to 64 KiB and 1,000 lines each.</small>
 <div class="pairGrid">${['Original','Revision'].map((n,i)=>'<label><b class="clip" id="label'+i+'">'+n+'</b><textarea id="side'+i+'" placeholder="'+n+'" spellcheck="false"></textarea></label>').join('')}</div>
 <div class="row wrap">${btn('diffNow','Compare lines','primary')}<label><input id="trimPair" type="checkbox"> Ignore edge spaces</label><label><input id="changesOnly" type="checkbox"> Changes only</label></div>
 <strong id="diffStatus" role="status"></strong><div id="diffRows"></div></div>`;
 for(const id of ['side0','side1','trimPair','changesOnly'])$(id).oninput=()=>{pairJob++;diffLines()}
}
function comparePair(){
 const filesToRead=shown.filter(f=>selection.has(f.path));
 if(filesToRead.length!==2||!filesToRead.every(textCandidate))return;
 openApp('Compare');const id=++pairJob;
 if(native){$('diffStatus').textContent='Reading…';send('pair',[id,filesToRead.map(f=>f.path)])}
 else loadPair({id,rows:filesToRead})
}
function loadPair({id,rows,error}){
 if(id!==pairJob||!$('side0'))return;
 if(error){$('diffStatus').textContent=error;return}
 rows.forEach((f,i)=>{$('side'+i).value=f.text||'';$('label'+i).textContent=f.name});
 diffLines()
}
function diffLines(){
 const a=$('side0').value,b=$('side1').value;
 const lines=s=>s?s.split('\n'):[];
 const x=lines(a),y=lines(b),m=x.length,n=y.length;
 $('diffRows').replaceChildren();
 if(Math.max(m,n)>1000||Math.max(new Blob([a]).size,new Blob([b]).size)>65536){$('diffStatus').textContent='Too large · use shorter text';return}
 const clean=s=>$('trimPair').checked?s.trim():s;
 const p=x.map(clean),q=y.map(clean);
 // Longest common subsequence keeps unchanged lines aligned after insertions.
 const dp=Array.from({length:m+1},()=>new Uint16Array(n+1));
 for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i][j]=p[i]===q[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0,out='';
 function line(cls,num,s){out+='<div class="'+cls+'"><small>'+num+'</small><code>'+esc(s)+'</code></div>'}
 while(i<m||j<n){
  if(i<m&&j<n&&p[i]===q[j]){if(!$('changesOnly').checked)line('',i+1,x[i]);i++;j++}
  else if(i<m&&(j===n||dp[i+1][j]>=dp[i][j+1])){line('del','− '+(i+1),x[i]);i++}
  else{line('add','+ '+(j+1),y[j]);j++}
 }
 $('diffRows').innerHTML=out;
 $('diffStatus').textContent=m===n&&m===dp[0][0]?'Identical':(n-dp[0][0])+' added · '+(m-dp[0][0])+' removed'
}
function utilityAction(cmd){
 const [k,v]=cmd.split(':');
 switch(k){
 case 'wideSearch':startFind();break;
 case 'endFind':endFind();$('findfiles')?.focus();break;
 case 'findNow':runSearch();break;
 case 'openFound':case 'locateFile':revealResult(searchRows[v],k==='openFound');break;
 case 'rescan':storageApp();break;
 case 'usageFolder':openApp('Files');browse(cmd.slice(12));break;
 case 'usageShow':revealResult(usageRows[v]);break;
 case 'comparePair':comparePair();break;
 case 'swapPair':for(const [id,key] of [['side','value'],['label','textContent']]){const a=$(id+0),b=$(id+1);[a[key],b[key]]=[b[key],a[key]]}pairJob++;diffLines();break;
 case 'diffNow':diffLines();break;
 default:return false
 }
 return true
}
