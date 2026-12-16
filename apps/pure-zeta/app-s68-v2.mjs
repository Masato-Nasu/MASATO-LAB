import {translate as t} from './language.mjs'
const $=id=>document.getElementById(id)
const form=$('experiment'),fields=$('controls'),source=$('source'),key=$('password'),raw=$('raw-key'),file=$('source-file'),output=$('output'),result=$('result'),copy=$('copy'),cancel=$('cancel'),download=$('download'),tabs=[$('encrypt-tab'),$('decrypt-tab')]
const MAX=32768,drafts={encrypt:'',decrypt:''}
let mode='encrypt',active=null,status=['',''],saved=null,job=0
function setStatus(ja,en=ja){status=[ja,en];$('status').textContent=t(...status)}
function updateLanguage(){
  $('source-label').textContent=mode==='encrypt'?t('文章','Message'):t('暗号文（16進数）','Ciphertext (hex)')
  source.placeholder=mode==='encrypt'?t('ここに文章を入力','Type your message'):t('完全な暗号文を貼り付け','Paste the complete ciphertext')
  $('submit').textContent=mode==='encrypt'?t('暗号化','Encrypt'):t('復号','Decrypt')
  $('key-label').textContent=raw.checked?t('512bit秘密鍵（128桁の16進数）','512-bit secret key (128 hex digits)'):t('合言葉','Passphrase')
  key.placeholder=raw.checked?'128 hex digits':''
  $('status').textContent=t(...status)
}
document.addEventListener('pure-zeta-language',updateLanguage);raw.addEventListener('change',()=>{key.value='';updateLanguage()});updateLanguage()
function resetOutput(){result.hidden=true;output.value='';output.hidden=false;copy.hidden=true;download.hidden=true;saved=null;$('details').hidden=true;$('payload').value='';$('seed').value=''}
function busy(v){fields.disabled=v;for(const tab of tabs)tab.disabled=v;cancel.hidden=!v}
function selectTab(next){
  if(active||mode===next)return
  drafts[mode]=source.value
  if(mode==='encrypt'&&!result.hidden&&!output.hidden)drafts.decrypt=output.value
  mode=next;source.value=drafts[mode];file.value=''
  const chosen=tabs.find(tab=>tab.id===mode+'-tab')
  for(const tab of tabs){tab.setAttribute('aria-selected',String(tab===chosen));tab.tabIndex=tab===chosen?0:-1}
  $('panel').setAttribute('aria-labelledby',chosen.id);resetOutput();setStatus('');updateLanguage()
}
for(const [i,tab] of tabs.entries()){
  tab.addEventListener('click',()=>selectTab(i?'decrypt':'encrypt'))
  tab.addEventListener('keydown',e=>{const j={ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[e.key];if(!Number.isInteger(j)||active)return;e.preventDefault();selectTab(j?'decrypt':'encrypt');tabs[j].focus()})
}
file.addEventListener('change',()=>{resetOutput();if(file.files.length)setStatus('選択ファイルを使用します。文章欄は無視されます。','The selected file takes priority over the text field.');else setStatus('')})
$('clear-file').addEventListener('click',()=>{file.value='';resetOutput();setStatus('')})
function finish(){active?.terminate();active=null;busy(false)}
form.addEventListener('submit',async e=>{
  e.preventDefault();if(active||fields.disabled)return;resetOutput()
  const selected=file.files[0]
  if(!key.value){setStatus('合言葉または秘密鍵を入力してください。','Enter a passphrase or secret key.');return}
  if(raw.checked&&!/^[0-9a-fA-F]{128}$/.test(key.value)){setStatus('128桁の16進秘密鍵を入力してください。','Enter 128 hexadecimal digits.');return}
  if(selected&&selected.size>MAX+(mode==='decrypt'?146:0)){setStatus('上限は32 KiB（復号用は+146バイト）です。','Limit: 32 KiB (+146 bytes for decryption).');return}
  if(!selected&&mode==='encrypt'&&new TextEncoder().encode(source.value).length>MAX){setStatus('UTF-8で32 KiB以下の文章を入力してください。','Use at most 32 KiB of UTF-8 text.');return}
  if(!selected&&mode==='decrypt'&&(source.value.length>2*(MAX+146)+4096||!source.value.trim())){setStatus('S68の完全な暗号文を入力してください。','Enter the complete S68 ciphertext.');return}
  const current=++job,operation=mode,name=selected?.name
  busy(true);setStatus('計算中…','Working…')
  try{
    const fileBytes=selected?await selected.arrayBuffer():null
    if(job!==current)return
    active=new Worker(new URL('./mdl68-worker-v2.mjs',import.meta.url),{type:'module'})
    active.onmessage=({data:r})=>{
      if(job!==current)return
      finish()
      if(!r.ok){setStatus('処理を拒否しました。合言葉・鍵・暗号文・入力を確認してください。','Rejected. Check the passphrase, key, ciphertext and input.');return}
      result.hidden=false
      if(r.file instanceof ArrayBuffer){
        saved={blob:new Blob([r.file],{type:'application/octet-stream'}),name:operation==='encrypt'?name+'.mdl':(name.endsWith('.mdl')?name.slice(0,-4)||'restored.bin':'restored.bin')}
        output.hidden=true;download.hidden=false
      }else{output.value=r.output;copy.hidden=false}
      if(operation==='encrypt'){
        $('payload').value=r.payload;$('seed').value=r.seed;$('details').hidden=false
        setStatus('暗号化成功（'+r.size+' B → '+(r.size+146)+' B）','Encrypted ('+r.size+' B → '+(r.size+146)+' B)')
      }else setStatus('復号・認証・初期値照合に成功しました。','Decrypted, authenticated and seed verified.')
      if(saved)download.focus();else output.focus()
    }
    active.onerror=()=>{if(job===current){finish();setStatus('計算に失敗しました。','Calculation failed.')}}
    const message={mode:operation,source:selected?'':source.value,fileBytes,key:key.value,raw:raw.checked}
    active.postMessage(message,fileBytes?[fileBytes]:[])
  }catch{if(job===current){finish();setStatus('このブラウザーでは処理できません。','Unable to process in this browser.')}}
})
cancel.addEventListener('click',()=>{job++;finish();setStatus('中止しました。','Cancelled.')})
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);setStatus('結果をコピーしました。','Copied.')}catch{output.focus();output.select();setStatus('端末のコピー操作を使ってください。','Use your device’s copy command.')}})
download.addEventListener('click',()=>{if(!saved)return;const url=URL.createObjectURL(saved.blob),a=document.createElement('a');a.href=url;a.download=saved.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
