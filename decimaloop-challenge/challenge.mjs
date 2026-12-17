import {initLanguage} from './language.mjs';
const $=id=>document.getElementById(id);
const locale=initLanguage(),t=locale.t;
const endpoint='/api/decimaloop-challenge';
const form=$('report-form'),btn=$('submit'),status=$('submit-status'),proof=$('proof');
let service='checking',submission='',reportId='',submitting=false;
const serviceMessages={
 checking:['報告機能の状態を確認しています…','Checking report availability…'],
 open:['報告受付中','Reporting open'],
 unavailable:['現在報告機能を確認できません。後ほどお試しください。','Reporting temporarily unavailable. Please try again later.']
};
const submissionMessages={
 verifying:['照合中…','Verifying…'],
 accepted:['報告を受け付けました。ID: ','Report received. ID: '],
 invalid:['証明コードが一致しません。','Incorrect proof code.'],
 invalidFormat:['証明コードを16進数64桁で入力してください。','Enter a proof code of 64 hexadecimal characters.'],
 rate:['時間をおいて再度お試しください。','Please try again later.'],
 failed:['送信できませんでした。もう一度お試しください。','Report not saved. Please try again.'],
 network:['通信に失敗しました。','Network error.']
};
function renderStatus(){
 $('service-state').textContent=t(...serviceMessages[service]);
 status.textContent=submission?t(...submissionMessages[submission])+(submission==='accepted'?reportId:''):'';
 btn.disabled=service!=='open'||submitting;
}
locale.onChange(()=>{proof.setCustomValidity('');renderStatus()});
proof.addEventListener('input',()=>{proof.setCustomValidity('');if(submission==='invalidFormat'){submission='';renderStatus()}});
proof.addEventListener('invalid',()=>{proof.setCustomValidity(t(...submissionMessages.invalidFormat));submission='invalidFormat';renderStatus()});
async function refresh(){
 try {
  const r=await fetch(endpoint,{cache:'no-store'}),data=await r.json();
  if(!r.ok||!data.ok)throw Error('unavailable');
  $('report-count').textContent=String(data.count)+(data.more?'+':'');
  service='open';
 }catch{
  service='unavailable';
 }
 renderStatus();
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(service!=='open'||submitting||!form.reportValidity())return;
 submitting=true;submission='verifying';renderStatus();
 const fd=new FormData(form);
 try{
  const r=await fetch(endpoint,{method:'POST',referrerPolicy:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({proof:fd.get('proof'),name:fd.get('name'),contact:fd.get('contact'),method:fd.get('method'),publishName:fd.get('publishName')==='yes'})});
  const d=await r.json();
  if(r.ok&&d.ok){form.reset();proof.setCustomValidity('');submission='accepted';reportId=String(d.id);await refresh();}
  else if(r.status===401)submission='invalid';
  else if(r.status===429)submission='rate';
  else submission='failed';
 }catch{submission='network'}
 finally{submitting=false;renderStatus();}
});
renderStatus();
refresh();
