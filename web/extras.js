'use strict';
function extraApp(a){
 const c=content(a);let urls=[],index=0,zoom=1,angle=0,timer=null;
 const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
 c.innerHTML='<div class="extra"><div class="extraTools"></div><div class="extraStage"></div><small class="extraStatus"></small></div>';
 const tools=c.querySelector('.extraTools'),stage=c.querySelector('.extraStage'),status=c.querySelector('.extraStatus');
 const input=document.createElement('input');input.type='file';input.multiple=a==='Photos';input.accept=a==='Photos'?'image/*':a==='Media Player'?'audio/*,video/*':'.txt,.md,.json,.csv,.log,.js,.css,.html,text/*';input.hidden=true;c.append(input);tools.append(button('Open files',()=>input.click()));
 if(a==='Photos'){
 const img=document.createElement('img');stage.append(img);img.alt='Choose an image';
 const draw=()=>{if(!urls.length)return;img.src=urls[index].url;img.style.transform=`scale(${zoom}) rotate(${angle}deg)`;status.textContent=`${urls[index].name} · ${index+1}/${urls.length} · ${Math.round(zoom*100)}%`};
 const step=n=>{if(urls.length){index=(index+n+urls.length)%urls.length;zoom=1;angle=0;draw()}};
 for(const [label,fn] of [['Previous',()=>step(-1)],['Next',()=>step(1)],['−',()=>{zoom=Math.max(.25,zoom-.25);draw()}],['+',()=>{zoom=Math.min(5,zoom+.25);draw()}],['Rotate',()=>{angle+=90;draw()}],['Fit',()=>{zoom=1;angle=0;draw()}],['Slideshow',()=>{if(timer){clearInterval(timer);timer=null}else timer=setInterval(()=>{if(!c.isConnected){clearInterval(timer);return}step(1)},3000)}]])tools.append(button(label,fn));
 c.loadPhoto=v=>{urls.push(v);index=urls.length-1;draw()};input.onchange=()=>{urls.forEach(x=>{if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url)});urls=Array.from(input.files,f=>({name:f.name,url:URL.createObjectURL(f)}));index=0;zoom=1;angle=0;draw()};
 }else if(a==='Media Player'){
 const video=document.createElement('video');video.controls=true;stage.append(video);status.textContent='Open a local audio or video file';let url;
 input.onchange=()=>{if(!input.files.length)return;if(url)URL.revokeObjectURL(url);video.src=url=URL.createObjectURL(input.files[0]);status.textContent=input.files[0].name;video.play().catch(()=>{})};tools.append(button('Loop',()=>{video.loop=!video.loop;status.textContent='Loop '+(video.loop?'on':'off')}));
 }else{
 const text=document.createElement('textarea');text.placeholder='Start typing…';text.spellcheck=false;stage.append(text);let name='Untitled.txt';text.value=get('editorDraft','');const update=()=>{save('editorDraft',text.value);status.textContent=name+' · '+text.value.length+' characters'};text.oninput=update;input.onchange=async()=>{if(input.files[0]){name=input.files[0].name;text.value=await input.files[0].text();update()}};tools.append(button('New',()=>{if(!text.value||confirm('Clear current document?')){text.value='';name='Untitled.txt';update()}}),button('Save as',()=>{const n=prompt('Filename',name);if(n){const u=URL.createObjectURL(new Blob([text.value],{type:'text/plain'}));const link=document.createElement('a');link.href=u;link.download=n;link.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}}));update();
 }
}
function showNativePhoto(v){openApp('Photos');content('Photos').loadPhoto(v)}
