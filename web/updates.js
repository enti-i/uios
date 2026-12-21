'use strict';
const UIOS_BUILD=501;
const PREVIEW_REVISION=1;
const PREVIEW_LABEL=UIOS_BUILD+'.'+PREVIEW_REVISION;
const UIOS_CHANNEL='https://raw.githubusercontent.com/enti-i/uios/main/';
let updateInfo={status:'idle',message:'Check for published updates from GitHub.'};
let checkedAt=get('uiosChecked',0);
const isUpdating=()=>['checking','verifying','downloading','installing'].includes(updateInfo.status);
function updatesPage(){
 const u=updateInfo,busy=isUpdating(),preview=!native,offer=u.status==='available';
 const graphic=busy?'loader-circle':u.status==='current'||u.status==='installed'?'circle-check':u.status==='error'?'circle-alert':offer?'download':'refresh-cw';
 const check='<button class="primary" data-a="checkUIOS" '+(busy||u.status==='installed'?'disabled':'')+'>'+sym('refresh-cw',16)+'Check for updates</button>';
 return '<section class="update-hero">'+icon('Start')+'<div><strong>UIOS</strong><span>UIDE 4 · Build '+UIOS_BUILD+(preview?' · Preview '+PREVIEW_LABEL:' · Desktop')+'</span></div></section>'+
 '<div class="update-card '+(busy?'busy':'')+'"><div class="geo-row">'+sym(graphic,28)+'<div class="update-text" role="status"><strong>'+esc(u.message)+'</strong><small>'+(checkedAt?'Last checked '+esc(new Date(checkedAt).toLocaleString()):'No checks yet')+'</small></div></div>'+
 (busy?'<progress aria-label="Update progress"></progress>':'')+
 (offer?'<div class="update-offer"><b>'+(preview?'Preview '+u.build+'.'+u.revision:'Build '+u.build)+' · '+(u.size/1048576).toFixed(1)+' MiB</b><p>'+esc(u.notes)+'</p>'+btn('applyUIOS',sym('download',16)+(preview?'Download new preview':'Install update'),'primary')+'</div>':'')+
 '<div class="geo-row">'+check+(preview&&!busy&&!offer?btn('downloadPreview',sym('download',16)+' Latest preview'):'')+'</div></div>'+
 row('git-branch','Stable channel','GitHub · enti-i/uios · main')+
 row(preview?'globe':'shield-check',preview?'Preview updates':'Installation',preview?'The browser downloads a verified HTML file. Open it to try the latest build. No system files change.':'UIOS verifies the published SHA-256 checksum. Confirm installation in the terminal, then sign out and back in.')+
 row('cloud-sun','Dynamic Flow','Wallpaper, location and local weather',btn('settings:Personalization','Personalize'))
}
function updateReceived(info){
 updateInfo=info;
 if(['available','current'].includes(info.status))checkedAt=save('uiosChecked',Date.now());
 if(content('Settings')&&settingsPage==='Updates'){
  const pane=content('Settings').querySelector('.pane');if(pane)pane.innerHTML='<h1>Updates</h1>'+updatesPage()
 }else if(['installed','error','available'].includes(info.status))notify('UIOS Update',info.message)
}
async function previewManifest(){
 const r=await fetch(UIOS_CHANNEL+'updates.json',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error();
 const v=await r.json(),p=v.preview;
 if(v.schema!==1||!Number.isSafeInteger(v.build)||v.build<1||v.build>99999999||typeof v.notes!=='string'||v.notes.length>700||
    !Number.isInteger(p?.bytes)||p.bytes<=0||p.bytes>32*1024*1024||!/^[a-f0-9]{64}$/.test(p.sha256))throw Error();
 const revision=Number.isSafeInteger(p.revision)&&p.revision>=0?p.revision:0;
 return {build:v.build,revision,size:p.bytes,digest:p.sha256,notes:p.notes||v.notes}
}
async function previewCheck(download=false){
 updateReceived({status:'checking',message:'Checking GitHub…'});
 try{
  const result=await previewManifest();
  const newer=result.build>UIOS_BUILD||(result.build===UIOS_BUILD&&result.revision>PREVIEW_REVISION);
  if(download&&(newer||result.build===UIOS_BUILD&&result.revision===PREVIEW_REVISION))return downloadHTML(result);
  updateReceived(newer?{...result,status:'available',message:'A new preview is available.'}:{status:'current',message:'Your preview is up to date.'})
 }catch{updateReceived({status:'error',message:'GitHub unavailable. Check your connection and try again.'})}
}
async function downloadHTML(info){
 updateReceived({status:'downloading',message:'Downloading preview from GitHub…'});
 try{
  const response=await fetch(UIOS_CHANNEL+'preview.html?v='+info.build+'.'+info.revision,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(65000)});
  if(!response.ok)throw Error();
  const data=await response.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  if(data.byteLength!==info.size||sha!==info.digest)throw Error();
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type:'text/html'}));link.download='UIOS-Flow-'+info.build+'.'+info.revision+'.html';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  updateReceived({status:'downloaded',message:'Preview verified. Open the downloaded HTML file.'})
 }catch{updateReceived({status:'error',message:'Could not download and verify this preview. Check again later.'})}
}
function updateAction(cmd){
 if(!['checkUIOS','applyUIOS','downloadPreview'].includes(cmd))return false;
 if(isUpdating())return true;
 if(cmd==='checkUIOS'){
  if(native){updateReceived({status:'checking',message:'Checking GitHub…'});send('updateUIOS','check')}
  else previewCheck()
 }else if(cmd==='downloadPreview'&&!native)previewCheck(true);
 else if(cmd==='applyUIOS'&&updateInfo.status==='available'){
  if(!native)downloadHTML(updateInfo);
  else confirmAction('Install UIOS build '+updateInfo.build+'?','This updates the desktop from enti-i/uios. Save your work. A terminal will open for package and administrator prompts.',()=>{
   updateReceived({status:'downloading',message:'Preparing verified update…'});send('updateUIOS','install')
  })
 }
 return true
}
