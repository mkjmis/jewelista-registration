'use strict';
const refPattern = /^JEWELISTA-[A-Z0-9]+(?:-[A-Z0-9]+)*-20\d{2}-\d{3,}$/;
const visitorPattern = /^JEWELISTA-[A-Z0-9]+(?:-[A-Z0-9]+)*-20\d{2}-\d{3,}-V\d{4,}$/;
const $ = id=>document.getElementById(id);
const validAPI = ()=>/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(window.JEWELISTA_API);
const eventRef=()=>new URLSearchParams(location.search).get('exhibition')||'';
function setStatus(el,message,info=false){el.textContent=message;el.hidden=!message;el.classList.toggle('info',info);}
function localURL(page,ref){const u=new URL(page,location.href);if(ref)u.searchParams.set('exhibition',ref);return u.href;}
function makeId(){return crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');}
function safeGoogleOrigin(origin){return origin==='https://script.google.com'||/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/i.test(origin);}
// Native POST targets a hidden frame. No opaque "no-cors" success or URL query with personal data.
function apiRequest(values,{timeout=50000}={}){
  return new Promise((resolve,reject)=>{
    if(!validAPI()){reject(new Error('The registration service is not configured. Please contact the exhibition desk.'));return;}
    const id=makeId(), frame=document.createElement('iframe');frame.name='jewelista_'+id.replace(/-/g,'');frame.className='bridge-frame';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
    const post=document.createElement('form');post.method='POST';post.action=window.JEWELISTA_API;post.target=frame.name;post.hidden=true;post.autocomplete='off';
    let timer,finished=false;
    function teardown(){clearTimeout(timer);window.removeEventListener('message',receive);post.remove();frame.remove();}
    function finish(fn,v){if(finished)return;finished=true;teardown();fn(v);}
    function receive(e){
      if(!safeGoogleOrigin(e.origin))return;
      const d=e.data;
      if(!d||d.type!=='JEWELISTA_API_V2'||d.requestId!==id||typeof d.ok!=='boolean')return;
      finish(resolve,d);
    }
    const all={...values,bridge:'1',bridgeRequestId:id};
    for(const [k,v] of Object.entries(all)){const el=document.createElement('input');el.type='hidden';el.name=k;el.value=String(v??'');post.appendChild(el);}
    window.addEventListener('message',receive);
    document.body.append(frame,post);
    timer=setTimeout(()=>finish(reject,new Error('We could not confirm the response. Your request may already have been saved. Check with the exhibition desk before submitting again.')),timeout);
    try{post.submit();}catch(err){finish(reject,new Error('Unable to send your request. Please try again.'));}
  });
}

// Probe the service without writing any data. Older deployments return a
// normal error page; a V2 deployment returns a correlated bridge response.
// If no bridge response arrives, use the existing verified navigation path.
// Never repeat a real write through a second transport after a timeout.
let backgroundCheck;
function backgroundAvailable(){
  if(!backgroundCheck) backgroundCheck=apiRequest({action:'ping'},{timeout:12000}).then(()=>true,()=>false);
  return backgroundCheck;
}
function legacyPost(values){
  if(!validAPI())throw new Error('Registration service is not connected.');
  const post=document.createElement('form');post.method='POST';post.action=window.JEWELISTA_API;post.target='_self';post.hidden=true;post.autocomplete='off';
  for(const [k,v] of Object.entries(values)){const input=document.createElement('input');input.type='hidden';input.name=k;input.value=String(v??'');post.appendChild(input);}
  document.body.append(post);post.submit();
}
