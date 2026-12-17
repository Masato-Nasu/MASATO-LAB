const $=id=>document.getElementById(id);
const endpoint='/api/decimaloop-challenge';
const form=$('report-form'),btn=$('submit'),status=$('submit-status');
async function refresh(){
 try {
  const r=await fetch(endpoint,{cache:'no-store'}),data=await r.json();
  if(!r.ok||!data.ok)throw Error('unavailable');
  $('report-count').textContent=String(data.count)+(data.more?'+':'');
  $('service-state').textContent='報告受付中 / Reporting open';btn.disabled=false;
 }catch{
  $('service-state').textContent='現在報告機能を確認できません。後ほどお試しください。 / Reporting temporarily unavailable.';
  btn.disabled=true;
 }
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!form.reportValidity())return;
 btn.disabled=true;status.textContent='照合中 / Verifying…';
 const fd=new FormData(form);
 try{
  const r=await fetch(endpoint,{method:'POST',referrerPolicy:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({proof:fd.get('proof'),name:fd.get('name'),contact:fd.get('contact'),method:fd.get('method'),publishName:fd.get('publishName')==='yes'})});
  const d=await r.json();
  if(r.ok&&d.ok){form.reset();status.textContent='報告を受け付けました / Report received. ID: '+d.id;await refresh();}
  else if(r.status===401)status.textContent='証明コードが一致しません / Incorrect proof code.';
  else if(r.status===429)status.textContent='時間をおいて再度お試しください / Please try again later.';
  else status.textContent='送信できませんでした / Report not saved. Please try again.';
 }catch{status.textContent='通信に失敗しました / Network error.'}
 finally{btn.disabled=false;}
});
refresh();
