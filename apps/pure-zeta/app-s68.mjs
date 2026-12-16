import {translate as t} from './language.mjs'
const $=id=>document.getElementById(id)
const form=$('experiment'), fields=$('controls'), source=$('source'), key=$('password'), output=$('output'), result=$('result'), copy=$('copy'), cancel=$('cancel'), tabs=[$('encrypt-tab'),$('decrypt-tab')]
const drafts={encrypt:'',decrypt:''}
let mode='encrypt', active=null, status=['','']
function setStatus(ja,en=ja){status=[ja,en];$('status').textContent=t(...status)}
function updateLanguage(){
  $('source-label').textContent=mode==='encrypt'?t('文章','Message'):t('暗号文（16進数）','Ciphertext (hex)')
  source.placeholder=mode==='encrypt'?t('ここに文章を入力','Type your message'):t('完全な暗号文を貼り付け','Paste the complete ciphertext')
  $('submit').textContent=mode==='encrypt'?t('暗号化','Encrypt'):t('復号','Decrypt')
  for(const opt of key.options)opt.textContent=t('公開試験鍵 '+opt.value,'Public test key '+opt.value)
  $('status').textContent=t(...status)
}
for(let i=1;i<=12;i++)key.add(new Option(String(i),String(i)))
document.addEventListener('pure-zeta-language',updateLanguage);updateLanguage()
function resetOutput(){result.hidden=true;output.value='';copy.hidden=true;$('details').hidden=true;$('payload').value='';$('seed').value=''}
function busy(v){fields.disabled=v;for(const tab of tabs)tab.disabled=v;cancel.hidden=!v}
function selectTab(next){
  if(active||mode===next)return
  drafts[mode]=source.value
  if(mode==='encrypt'&&!result.hidden)drafts.decrypt=output.value
  mode=next;source.value=drafts[mode]
  const chosen=tabs.find(tab=>tab.id===mode+'-tab')
  for(const tab of tabs){tab.setAttribute('aria-selected',String(tab===chosen));tab.tabIndex=tab===chosen?0:-1}
  $('panel').setAttribute('aria-labelledby',chosen.id);resetOutput();setStatus('');updateLanguage()
}
for(const [i,tab] of tabs.entries()){
  tab.addEventListener('click',()=>selectTab(i?'decrypt':'encrypt'))
  tab.addEventListener('keydown',e=>{const j={ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[e.key];if(!Number.isInteger(j)||active)return;e.preventDefault();selectTab(j?'decrypt':'encrypt');tabs[j].focus()})
}
function finish(){active?.terminate();active=null;busy(false)}
form.addEventListener('submit',e=>{
  e.preventDefault();if(active)return;resetOutput()
  if(mode==='encrypt'&&new TextEncoder().encode(source.value).length>1024){setStatus('UTF-8で1,024バイト以下の文章を入力してください。','Use at most 1,024 UTF-8 bytes.');return}
  if(mode==='decrypt'&&(source.value.length>5000||!source.value.trim())){setStatus('S68の完全な暗号文を入力してください。','Enter the complete S68 ciphertext.');return}
  try{
    active=new Worker(new URL('./mdl68-worker.mjs?v=1',import.meta.url),{type:'module'});busy(true);setStatus('計算中…','Working…')
    active.onmessage=({data:r})=>{
      finish()
      if(!r.ok){setStatus('処理を拒否しました。鍵・暗号文・入力を確認してください。','Rejected. Check the key, ciphertext and input.');return}
      output.value=r.output;result.hidden=false;copy.hidden=false
      if(mode==='encrypt'){
        $('payload').value=r.payload;$('seed').value=r.seed;$('details').hidden=false
        setStatus('暗号化成功（'+r.size+' B → '+(r.size+146)+' B）','Encrypted ('+r.size+' B → '+(r.size+146)+' B)')
      }else setStatus('復号・認証・初期値照合に成功しました。','Decrypted, authenticated and seed verified.')
      output.focus()
    }
    active.onerror=()=>{finish();setStatus('計算に失敗しました。','Calculation failed.')}
    active.postMessage({mode,source:source.value,key:key.value})
  }catch{finish();setStatus('このブラウザーでは処理できません。','Unable to process in this browser.')}
})
cancel.addEventListener('click',()=>{finish();setStatus('中止しました。','Cancelled.')})
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);setStatus('結果をコピーしました。','Copied.')}catch{output.focus();output.select();setStatus('端末のコピー操作を使ってください。','Use your device’s copy command.')}})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
