import {translate as t} from './language.mjs'
const $=id=>document.getElementById(id)
const form=$('experiment'),fields=$('controls'),source=$('source'),key=$('password'),raw=$('raw-key'),file=$('source-file'),output=$('output'),result=$('result'),copy=$('copy'),cancel=$('cancel'),download=$('download'),tabs=[$('encrypt-tab'),$('decrypt-tab')]
const MAX=32768,LIMIT=10_000_000_000,drafts={encrypt:'',decrypt:''}
let mode='encrypt',active=null,status=['',''],saved=null,job=0,stage=null,engine=null
function setStatus(ja,en=ja){status=[ja,en];$('status').textContent=t(...status)}
function renderEngine(){const p=$('engine-status');p.hidden=!engine;p.textContent=engine==='WASM'?t('計算エンジン：WASM','Engine: WASM'):engine==='fallback'?t('WASMを利用できないためJavaScriptで処理します。','WASM unavailable; using JavaScript.'):engine==='JavaScript'?t('計算エンジン：JavaScript','Engine: JavaScript'):t('WASMを初期化中…','Initializing WASM…')}
function updateLanguage(){
  renderEngine()
  $('source-label').textContent=mode==='encrypt'?t('文章','Message'):t('暗号文（16進数）','Ciphertext (hex)')
  source.placeholder=mode==='encrypt'?t('ここに文章を入力','Type your message'):t('完全な暗号文を貼り付け','Paste the complete ciphertext')
  $('submit').textContent=mode==='encrypt'?t('暗号化','Encrypt'):t('復号','Decrypt')
  $('key-label').textContent=raw.checked?t('512bit秘密鍵（128桁の16進数）','512-bit secret key (128 hex digits)'):t('合言葉','Passphrase')
  key.placeholder=raw.checked?'128 hex digits':''
  $('status').textContent=t(...status)
}
document.addEventListener('pure-zeta-language',updateLanguage);raw.addEventListener('change',()=>{key.value='';updateLanguage()});updateLanguage()
async function removeStage(name){
  if(!name)return true;
  for(const delay of [0,200,500,1000]){
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay))
    try{const root=await navigator.storage.getDirectory();await root.removeEntry(name);return true}
    catch(e){if(e.name==='NotFoundError')return true}
  }
  return false
}
function discardSaved(){
  if(saved?.stageName){const name=saved.stageName;void removeStage(name).then(ok=>{if(!ok)setStatus('一時ファイルを削除できませんでした。サイトの保存データを確認してください。','Could not remove temporary file. Check site storage.')})}
}
function resetOutput(){engine=null;renderEngine();discardSaved();$('discard-output').hidden=true;result.hidden=true;output.value='';output.hidden=false;copy.hidden=true;download.hidden=true;saved=null;$('details').hidden=true;$('payload').value='';$('seed').value=''}
function busy(v){fields.disabled=v;for(const tab of tabs)tab.disabled=v;cancel.hidden=!v}
function selectTab(next){
  if(active||fields.disabled||mode===next)return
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
  if(selected&&selected.size>LIMIT+(mode==='decrypt'?146:0)){setStatus('ファイル上限は10 GB（暗号ファイルは+146バイト）です。','File limit: 10 GB (+146 bytes for encrypted files).');return}
  const large=!!selected&&selected.size>MAX+(mode==='decrypt'?146:0)
  if(large&&!$('large-file').checked){setStatus('32 KiBを超えるファイルには大容量実験モードを選択してください。','Enable experimental large-file mode for files above 32 KiB.');return}
  if(large&&(!navigator.storage?.getDirectory||!globalThis.crypto?.randomUUID)){setStatus('このブラウザーは大容量処理に必要な保存機能に対応していません。','This browser lacks the storage features needed for large files.');return}
  if(!selected&&mode==='encrypt'&&new TextEncoder().encode(source.value).length>MAX){setStatus('UTF-8で32 KiB以下の文章を入力してください。','Use at most 32 KiB of UTF-8 text.');return}
  if(!selected&&mode==='decrypt'&&(source.value.length>2*(MAX+146)+4096||!source.value.trim())){setStatus('S68の完全な暗号文を入力してください。','Enter the complete S68 ciphertext.');return}
  const current=++job,operation=mode,name=selected?.name,useWasm=$('wasm-mode').checked
  busy(true);engine=useWasm?'loading':'JavaScript';renderEngine();setStatus('計算中…','Working…')
  try{
    const fileBytes=selected&&!large?await selected.arrayBuffer():null
    if(job!==current)return
    stage=large?'mdl68-stage-'+crypto.randomUUID():null
    active=new Worker(new URL(useWasm?'./s72/worker.mjs':large?'./mdl68-worker-stream.mjs':'./mdl68-worker-v2.mjs',import.meta.url),{type:'module'})
    active.onmessage=({data:r})=>{
      if(job!==current)return
      if(r.engineStatus){engine=r.engine==='WASM'?'WASM':'fallback';renderEngine();return}
      if(r.progress){
        const names={seed:['初期値生成','Generating initial value'],keys:['子鍵生成','Generating child keys'],auth:['認証確認','Verifying authentication'],transform:['変換','Transforming']}
        const label=names[r.phase]||['計算','Calculating'];const pc=r.total?Math.floor(100*r.done/r.total):100
        setStatus(label[0]+'… '+pc+'%',label[1]+'… '+pc+'%');return
      }
      finish()
      const completedStage=stage;stage=null
      if(!r.ok){
        if(completedStage)void removeStage(completedStage)
        if(r.error==='storage-quota')setStatus('端末のブラウザー保存容量が不足しています。','Insufficient browser storage.')
        else if(r.error==='storage-unavailable'||r.error==='storage-write')setStatus('ブラウザーの保存機能に問題があります。','Browser storage is unavailable or failed.')
        else setStatus('処理を拒否しました。合言葉・鍵・暗号文・入力を確認してください。','Rejected. Check the passphrase, key, ciphertext and input.')
        return
      }
      result.hidden=false
      if(r.file instanceof ArrayBuffer||r.file instanceof Blob){
        saved={stageName:completedStage,blob:r.file instanceof Blob?r.file:new Blob([r.file],{type:'application/octet-stream'}),name:operation==='encrypt'?name+'.mdl':(name.endsWith('.mdl')?name.slice(0,-4)||'restored.bin':'restored.bin')}
        output.hidden=true;download.hidden=false;$('discard-output').hidden=!saved.stageName
      }else{output.value=r.output;copy.hidden=false}
      if(operation==='encrypt'){
        $('payload').value=r.payload;$('seed').value=r.seed;$('details').hidden=false
        setStatus('暗号化成功（'+r.size+' B → '+(r.size+146)+' B）','Encrypted ('+r.size+' B → '+(r.size+146)+' B)')
      }else setStatus('復号・認証・初期値照合に成功しました。','Decrypted, authenticated and seed verified.')
      if(saved)download.focus();else output.focus()
    }
    active.onerror=()=>{if(job===current){const failed=stage;stage=null;finish();if(failed)void removeStage(failed);setStatus('計算に失敗しました。','Calculation failed.')}}
    const message={mode:operation,source:selected?'':source.value,fileBytes,key:key.value,raw:raw.checked}
    if(large)active.postMessage({mode:operation,selected,key:key.value,raw:raw.checked,stageName:stage});else active.postMessage(message,fileBytes?[fileBytes]:[])
  }catch{if(job===current){const failed=stage;stage=null;finish();if(failed)void removeStage(failed);setStatus('このブラウザーでは処理できません。','Unable to process in this browser.')}}
})
cancel.addEventListener('click',async()=>{job++;const aborted=stage;stage=null;finish();setStatus('中止しました。','Cancelled.');if(aborted&&!await removeStage(aborted))setStatus('中止しましたが一時ファイルを削除できませんでした。','Cancelled, but temporary file could not be removed.')})
$('discard-output').addEventListener('click',async()=>{const name=saved?.stageName;if(!name)return;const ok=await removeStage(name);if(ok){saved=null;resetOutput();setStatus('一時保存データを削除しました。','Temporary output removed.')}else setStatus('一時ファイルを削除できませんでした。','Could not remove temporary file.')})
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);setStatus('結果をコピーしました。','Copied.')}catch{output.focus();output.select();setStatus('端末のコピー操作を使ってください。','Use your device’s copy command.')}})
download.addEventListener('click',()=>{if(!saved)return;const url=URL.createObjectURL(saved.blob),a=document.createElement('a');a.href=url;a.download=saved.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
