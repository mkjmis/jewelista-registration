'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 try{const ref=eventRef();if(!refPattern.test(ref))throw new Error('Invalid exhibition reference. Open the QR link from your exhibition panel.');
 const url=localURL('index.html',ref);$('ref').textContent=ref;$('url').textContent=url;
 const model=new window.QRModel(-1,0);model.addData(url);model.make();const n=model.getModuleCount(),quiet=4,s=8,canvas=$('qr');canvas.width=canvas.height=(n+quiet*2)*s;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(model.isDark(r,c))ctx.fillRect((c+quiet)*s,(r+quiet)*s,s,s);
 $('download').href=canvas.toDataURL('image/png');$('download').download=ref+'-QR.png';$('download').hidden=false;$('open').href=url;$('open').hidden=false;$('print').disabled=false;$('print').onclick=()=>window.print();
 }catch(e){setStatus($('status'),e.message);}
});
