'use strict';
// Standalone PDF writer; all processing is in the reader's browser.
// No uploaded data, API keys, remote PDF service, or dependencies.
async function downloadSanaPdf(first,last,signal,onProgress,save=true){
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>400||last<first||Math.ceil(first/200)!==Math.ceil(last/200))throw new RangeError('Invalid volume range');
 const wmm=190,hmm=260,dpi=160,wp=538.582677,hp=737.007874;
 const w=Math.round(wmm*dpi/25.4),h=Math.round(hmm*dpi/25.4);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{alpha:false});
 const num=last-first+1,parts=[],offsets=[0],enc=new TextEncoder();let cursor=0;
 const add=value=>{const bytes=typeof value==='string'?enc.encode(value):value;parts.push(bytes);cursor+=bytes.byteLength;};
 const obj=(id,body)=>{offsets[id]=cursor;add(id+' 0 obj\n');add(body);add('\nendobj\n');};
 const stream=(id,dict,bytes)=>{offsets[id]=cursor;add(id+' 0 obj\n<< '+dict+' /Length '+bytes.byteLength+' >>\nstream\n');add(bytes);add('\nendstream\nendobj\n');};
 const ensure=()=>{if(signal?.aborted)throw new DOMException('Cancelled','AbortError');};
 add('%PDF-1.4\n%');add(new Uint8Array([0xe2,0xe3,0xcf,0xd3,10]));
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+num+' /Kids [ '+Array.from({length:num},(_,i)=>(3+i*3)+' 0 R').join(' ')+' ] >>');
 onProgress?.(0,num);
 for(let n=first;n<=last;n++){
  ensure();
  const img=new Image();img.decoding='async';
  const file='pages/'+String(n).padStart(3,'0')+'.svg';
  try{
   await new Promise((resolve,reject)=>{
    const abort=()=>{img.src='';reject(new DOMException('Cancelled','AbortError'));};
    const clean=()=>signal?.removeEventListener('abort',abort);
    img.onload=()=>{clean();resolve();};img.onerror=()=>{clean();reject(new Error('Page unavailable: '+n));};
    signal?.addEventListener('abort',abort,{once:true});img.src=file;
   });
   ensure();
   ctx.fillStyle='#eee2c5';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
   const jpg=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PDF image conversion failed')),'image/jpeg',.91));
   const bytes=new Uint8Array(await jpg.arrayBuffer());ensure();
   const i=n-first,pid=3+i*3,iid=pid+1,cid=pid+2;
   obj(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+wp+' '+hp+'] /Resources << /XObject << /Im0 '+iid+' 0 R >> >> /Contents '+cid+' 0 R >>');
   stream(iid,'/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes);
   stream(cid,'',enc.encode('q '+wp+' 0 0 '+hp+' 0 0 cm /Im0 Do Q\n'));
   onProgress?.(i+1,num);
  }finally{img.src='';}
  if(n%5===0)await new Promise(r=>setTimeout(r,0));
 }
 ensure();const total=3+num*3;const xref=cursor;
 add('xref\n0 '+total+'\n0000000000 65535 f \n');
 for(let i=1;i<total;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const result=new Blob(parts,{type:'application/pdf'});
 canvas.width=canvas.height=1;
 if(save){
  const u=URL.createObjectURL(result),a=document.createElement('a');
  a.href=u;a.download='SANA-ENCYCLOPAEDIA-SANA-'+String(first).padStart(3,'0')+'-'+String(last).padStart(3,'0')+'.pdf';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
 }
 return result;
}
