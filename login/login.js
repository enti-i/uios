'use strict';
const by=id=>document.getElementById(id),entry=by('entry'),session=by('session'),bridge=window.webkit?.messageHandlers?.greeter;
let stage='user',busy=false;
function clock(){let d=new Date();document.querySelector('time').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});by('date').textContent=d.toLocaleDateString([],{dateStyle:'full'})}
clock();setInterval(clock,10000);
function show(data){
 if(data.accounts){
  by('accounts').replaceChildren();session.replaceChildren();
  data.sessions.forEach((s,i)=>session.add(new Option(s,String(i))));
  data.accounts.forEach(name=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{if(!busy){entry.value=name;document.querySelector('form').requestSubmit()}};by('accounts').append(b)});
  by('mode').textContent='UIDE · Local sign-in'
 }
 stage=data.stage||'user';busy=false;
 entry.value='';entry.type=stage==='secret'?'password':'text';entry.autocomplete=stage==='secret'?'new-password':'off';
 entry.disabled=by('submit').disabled=false;
 by('greet').textContent=data.name||'Sign in';by('avatar').textContent=(data.name||'U')[0].toUpperCase();
 by('label').textContent=data.prompt||'Username';by('info').textContent=data.message||'';
 by('accounts').hidden=stage!=='user';by('back').hidden=stage==='user';session.disabled=stage!=='user';entry.focus()
}
function submit(action){
 if(!bridge||busy)return;busy=true;
 bridge.postMessage(JSON.stringify([action,entry.value,session.selectedIndex]));entry.value='';entry.disabled=by('submit').disabled=true;
}
by('back').onclick=()=>submit('cancel');
document.querySelector('form').onsubmit=e=>{e.preventDefault();submit('continue')};
entry.disabled=by('submit').disabled=true;
if(bridge)bridge.postMessage('ready');else by('info').textContent='Preview only. No credentials accepted.';
