'use strict';
document.addEventListener('DOMContentLoaded',()=>{
  const ref=eventRef(),form=$('visitor'),submit=$('submit'),status=$('status');
  // Reject letters, emoji and symbols in numeric fields, including hardware keyboards and paste.
  function restrictDigits(el,max){
    const clean=value=>String(value).replace(/[^0-9]/g,'');
    el.addEventListener('beforeinput',e=>{if(e.inputType==='insertText'&&e.data&&/[^0-9]/.test(e.data))e.preventDefault();});
    el.addEventListener('input',()=>{const v=clean(el.value).slice(0,max);if(el.value!==v)el.value=v;});
    el.addEventListener('paste',e=>{
      const raw=e.clipboardData?.getData('text');if(raw==null)return;
      e.preventDefault();let digits=clean(raw);
      if(max===10&&digits.length===12&&digits.startsWith('91'))digits=digits.slice(2);
      const start=el.selectionStart??el.value.length,end=el.selectionEnd??start;
      const next=el.value.slice(0,start)+digits+el.value.slice(end);
      if(next.length>max)return;el.value=next;el.setSelectionRange(start+digits.length,start+digits.length);
    });
  }
  restrictDigits($('mobile'),10);
  const eligible=refPattern.test(ref)&&validAPI();
  if(!eligible){setStatus($('entryNotice'),refPattern.test(ref)?'Registration service is not connected.':'Please scan the QR code provided at your exhibition.');return;}
  submit.disabled=false;
  const addBox=$('additionalMobileBox'), list=$('additionalMobileList'), add=$('addMobile');
  let extraId=0;
  function updateAdd(){add.disabled=list.children.length>=4;}
  add.onclick=()=>{
    if(list.children.length>=4)return;
    const row=document.createElement('div');row.className='extra-mobile';
    const id='extraMobile'+(++extraId);
    const label=document.createElement('label');label.htmlFor=id;label.textContent='Additional mobile number (optional)';
    const field=document.createElement('div');field.className='extra-mobile-row';
    const input=document.createElement('input');
    input.id=id;input.type='tel';input.inputMode='numeric';input.pattern='[0-9]{10}';input.maxLength=10;input.placeholder='Enter 10-digit mobile number';input.autocomplete='off';input.dataset.extraMobile='1';
    restrictDigits(input,10);
    const remove=document.createElement('button');remove.type='button';remove.className='remove-mobile';remove.textContent='Remove';remove.onclick=()=>{row.remove();updateAdd();};
    field.append(input,remove);row.append(label,field);list.append(row);updateAdd();input.focus();
  };
  const capabilities=apiRequest({action:'ping'},{timeout:12000}).then(r=>({bridge:true,extended:r.ok===true&&Array.isArray(r.data?.features)&&r.data.features.includes('additionalMobiles')&&r.data.features.includes('freePostalCode')})).catch(()=>({bridge:false,extended:false}));
  capabilities.then(mode=>{addBox.hidden=!mode.extended;});
  let navigationPending=false;
  let busy=false,visitorRef='';
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!form.reportValidity())return;
    busy=true;submit.disabled=true;submit.textContent='Submitting registration…';setStatus(status,'Please wait while we confirm your registration.',true);
    try{
      const payload={...Object.fromEntries(new FormData(form)),action:'register',exhibition:ref};
      const mode=await capabilities;
      const extras=Array.from(list.querySelectorAll('[data-extra-mobile]'),el=>el.value.trim()).filter(Boolean);
      if(new Set([payload.mobile,...extras]).size!==1+extras.length)throw new Error('Enter each mobile number only once.');
      if(mode.extended)payload.extraMobiles=extras.join(',');
      else if(extras.length||(payload.pin.trim()&&!/^\d{6}$/.test(payload.pin.trim())))throw new Error('The registration service is awaiting an update. Please ask the exhibition desk.');
      if(!mode.bridge){navigationPending=true;legacyPost(payload);return;}
      const response=await apiRequest(payload);
      if(response.ok&&visitorPattern.test(response.data?.visitorRef)&&response.data.visitorRef.startsWith(ref+'-V')){
        visitorRef=response.data.visitorRef;form.reset();list.replaceChildren();updateAdd();$('registration').hidden=true;$('success').hidden=false;$('visitorRef').textContent=visitorRef;$('copyStatus').textContent='';window.scrollTo({top:0,behavior:'instant'});
      }else{setStatus(status,response.message||'Registration was not confirmed. Please ask the exhibition desk.');}
    }catch(err){navigationPending=false;setStatus(status,err.message);}
    finally{if(!navigationPending){busy=false;submit.disabled=false;submit.textContent='Complete registration';}}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted&&navigationPending){navigationPending=false;busy=false;submit.disabled=false;submit.textContent='Complete registration';setStatus(status,'');}});
  $('another').onclick=()=>{$('success').hidden=true;$('registration').hidden=false;setStatus(status,'');$('name').focus();};
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(visitorRef);$('copyStatus').textContent='Reference copied.';}catch{$('copyStatus').textContent='Could not copy automatically. Please select and copy the reference above.';}};
});
