const refPattern = /^JEWELISTA-[A-Z0-9]+(?:-[A-Z0-9]+)*-20\d{2}-\d{3,}$/;
function eventRef() { return new URLSearchParams(location.search).get('exhibition') || ''; }
function validAPI() { return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(window.JEWELISTA_API); }
function connectForm(form) {
  const status = document.getElementById('status');
  if (!validAPI()) {status.textContent='Setup required: add the Apps Script /exec URL in config.js.';return false;}
  form.action = window.JEWELISTA_API;
  form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=false);
  form.addEventListener('submit',()=>{form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=true);status.textContent='Please wait…';});
  window.addEventListener('pageshow',()=>{form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=false);status.textContent='';});
  return true;
}
