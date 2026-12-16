'use strict';
document.addEventListener('DOMContentLoaded',()=>{
  const ref=eventRef(),form=$('visitor'),submit=$('submit'),status=$('status');
  const eligible=refPattern.test(ref)&&validAPI();
  if(refPattern.test(ref))$('event').textContent=ref;
  if(!eligible){setStatus(status,refPattern.test(ref)?'Registration service is not connected.':'Please scan the QR code provided at your exhibition.');return;}
  submit.disabled=false;
  const transport=backgroundAvailable();
  let navigationPending=false;
  let busy=false,visitorRef='';
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!form.reportValidity())return;
    busy=true;submit.disabled=true;submit.textContent='Submitting registration…';setStatus(status,'Please wait while we confirm your registration.',true);
    try{
      const payload={...Object.fromEntries(new FormData(form)),action:'register',exhibition:ref};
      if(!await transport){navigationPending=true;legacyPost(payload);return;}
      const response=await apiRequest(payload);
      if(response.ok&&visitorPattern.test(response.data?.visitorRef)&&response.data.visitorRef.startsWith(ref+'-V')){
        visitorRef=response.data.visitorRef;form.reset();$('registration').hidden=true;$('success').hidden=false;$('visitorRef').textContent=visitorRef;$('copyStatus').textContent='';window.scrollTo({top:0,behavior:'instant'});
      }else{setStatus(status,response.message||'Registration was not confirmed. Please ask the exhibition desk.');}
    }catch(err){navigationPending=false;setStatus(status,err.message);}
    finally{if(!navigationPending){busy=false;submit.disabled=false;submit.textContent='Complete registration';}}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted&&navigationPending){navigationPending=false;busy=false;submit.disabled=false;submit.textContent='Complete registration';setStatus(status,'');}});
  $('another').onclick=()=>{$('success').hidden=true;$('registration').hidden=false;setStatus(status,'');$('name').focus();};
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(visitorRef);$('copyStatus').textContent='Reference copied.';}catch{$('copyStatus').textContent='Could not copy automatically. Please select and copy the reference above.';}};
});
