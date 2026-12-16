'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const f=$('admin'),create=$('create'),refresh=$('refresh'),status=$('adminStatus'),listStatus=$('listStatus');
 if(!validAPI()){setStatus(status,'Registration service is not configured.');return;}
 create.disabled=refresh.disabled=false;
 const transport=backgroundAvailable();
 let navigating=false;
 let busy=false,requestId=makeId();
 function loading(on){busy=on;create.disabled=refresh.disabled=on;}
 function renderEvents(events){
  const valid=Array.isArray(events)?events.filter(e=>refPattern.test(e.ref)):[];
  $('eventList').replaceChildren();$('eventList').classList.toggle('empty',!valid.length);
  $('totals').hidden=false;$('totalEvents').textContent=String(valid.length);$('totalVisitors').textContent=String(valid.reduce((sum,e)=>sum+(Number.isSafeInteger(e.count)&&e.count>=0?e.count:0),0));
  if(!valid.length){$('eventList').textContent='No exhibitions created yet.';return;}
  for(const e of valid){
    const row=document.createElement('div');row.className='event-summary';
    const left=document.createElement('div'),title=document.createElement('div'),meta=document.createElement('div'),qr=document.createElement('a');
    title.className='event-title';title.textContent=e.name||e.ref;meta.className='meta';meta.textContent=[e.ref,e.city,e.date,e.status].filter(Boolean).join(' · ');
    qr.href=localURL('qr.html',e.ref);qr.target='_blank';qr.rel='noopener';qr.textContent='Generate / print QR';left.append(title,meta,qr);
    const right=document.createElement('div');right.className='event-count';const n=Number.isSafeInteger(e.count)&&e.count>=0?e.count:0;right.textContent=String(n);const label=document.createElement('div');label.className='meta';label.textContent='Visitors';right.append(label);row.append(left,right);$('eventList').append(row);
  }
 }
 async function loadEvents(key){setStatus(listStatus,'Loading exhibition counts…',true);if(!await transport){navigating=true;legacyPost({action:'list',key});return;}const r=await apiRequest({action:'list',key});if(!r.ok)throw new Error(r.message||'Could not load exhibitions.');renderEvents(r.data?.events);setStatus(listStatus,'');}
 window.addEventListener('pageshow',e=>{if(e.persisted&&navigating){navigating=false;loading(false);setStatus(status,'');setStatus(listStatus,'');}});
 refresh.onclick=async()=>{if(busy||!$('key').reportValidity())return;loading(true);try{await loadEvents($('key').value);}catch(e){navigating=false;setStatus(listStatus,e.message);}finally{if(!navigating)loading(false);}};
 f.addEventListener('submit',async e=>{
   e.preventDefault();if(busy||!f.reportValidity())return;
   const key=$('key').value;loading(true);setStatus(status,'Creating your exhibition…',true);
   try{
     const payload={...Object.fromEntries(new FormData(f)),action:'create',requestId};
     if(!await transport){navigating=true;legacyPost(payload);return;}
     const r=await apiRequest(payload);
     if(!r.ok||!refPattern.test(r.data?.exhibitionRef||''))throw new Error(r.message||'Exhibition creation was not confirmed.');
     const ref=r.data.exhibitionRef;$('createdRef').textContent=ref;$('createdQR').href=localURL('qr.html',ref);$('createdForm').href=localURL('index.html',ref);$('created').hidden=false;
     requestId=makeId();$('eventName').value='';$('eventCity').value='';$('startDate').value='';setStatus(status,'');
     try{await loadEvents(key);}catch(err){setStatus(listStatus,err.message);}
   }catch(err){navigating=false;setStatus(status,err.message);}finally{if(!navigating)loading(false);}
 });
});
