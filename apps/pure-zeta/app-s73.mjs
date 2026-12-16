import {translate as t} from './language.mjs'
import {safeName,isPdfHeader,outputName,checkHeader,sizeLabel} from './file-workflow.mjs'
const $=id=>document.getElementById(id)
const form=$('experiment'),fields=$('controls'),source=$('source'),key=$('password'),raw=$('raw-key'),file=$('source-file'),output=$('output'),result=$('result'),copy=$('copy'),cancel=$('cancel'),download=$('download'),nameField=$('output-name'),tabs=[$('encrypt-tab'),$('decrypt-tab')]
function resetKey(){key.value='';key.defaultValue='';key.readOnly=true}
resetKey()
key.addEventListener('focus',()=>{if(key.readOnly){key.value='';key.readOnly=false}})
window.addEventListener('pageshow',e=>{if(e.persisted){resetKey();if(document.activeElement===key)key.blur()}else if(key.readOnly)key.value=''})
const MAX=32768,LIMIT=10_000_000_000,drafts={encrypt:'',decrypt:''}
let mode='encrypt',active=null,status=['',''],saved=null,carry=null,job=0,stage=null,engine=null
const stageNames=new Set(),stageUrls=new Map()
function setStatus(ja,en=ja){status=[ja,en];$('status').textContent=t(...status)}
function renderEngine(){const p=$('engine-status');p.hidden=!engine;p.textContent=engine==='WASM'?t('計算エンジン：WASM','Engine: WASM'):engine==='fallback'?t('WASMを利用できないためJavaScriptで処理します。','WASM unavailable; using JavaScript.'):engine==='JavaScript'?t('計算エンジン：JavaScript','Engine: JavaScript'):t('WASMを初期化中…','Initializing WASM…')}
function selectedFile(){return carry||file.files[0]||null}
function renderInput(){
 const a=selectedFile(),p=$('file-info');p.hidden=!a;p.textContent=a?t('選択中：','Selected: ')+a.name+' / '+sizeLabel(a.size)+(carry?t('（直前の暗号化結果）',' (previous encrypted result)'):''):''
 $('file-label').textContent=mode==='encrypt'?t('暗号化するファイル（任意）','File to encrypt (optional)'):t('復号する暗号ファイル（.mdl）','Encrypted file to decrypt (.mdl)')
}
function renderSaved(){
 const info=$('output-info'),p=$('file-result');p.hidden=!saved
 if(saved){
  info.textContent=(saved.operation==='encrypt'?t('暗号化済みファイル：','Encrypted file: '):t('復元済みファイル：','Restored file: '))+safeName(nameField.value)+' / '+sizeLabel(saved.blob.size)
  download.download=safeName(nameField.value);download.textContent=saved.operation==='encrypt'?t('暗号ファイルを保存','Save encrypted file'):t('復元ファイルを保存','Save restored file')
  $('try-decrypt').hidden=saved.operation!=='encrypt'
 }
 $('discard-output').hidden=!stageNames.size
 $('discard-output').disabled=fields.disabled
 $('try-decrypt').disabled=fields.disabled
}
function updateLanguage(){
 renderEngine();renderInput();renderSaved()
 $('source-label').textContent=mode==='encrypt'?t('文章','Message'):t('暗号文（16進数）','Ciphertext (hex)')
 source.placeholder=mode==='encrypt'?t('ここに文章を入力','Type your message'):t('完全な暗号文を貼り付け','Paste the complete ciphertext')
 $('submit').textContent=mode==='encrypt'?t('暗号化','Encrypt'):t('復号','Decrypt')
 $('key-label').textContent=raw.checked?t('512bit秘密鍵（128桁の16進数）','512-bit secret key (128 hex digits)'):t('合言葉','Passphrase')
 key.placeholder=raw.checked?'128 hex digits':''
 $('status').textContent=t(...status)
}
document.addEventListener('pure-zeta-language',updateLanguage);raw.addEventListener('change',()=>{key.value='';updateLanguage()});nameField.addEventListener('input',renderSaved);updateLanguage()
async function removeStage(name){
 if(!name)return true
 for(const delay of [0,200,500,1000]){
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay))
  try{const root=await navigator.storage.getDirectory();await root.removeEntry(name);return true}catch(e){if(e.name==='NotFoundError')return true}
 }
 return false
}
async function cleanupFailed(name){if(name&&!await removeStage(name)){stageNames.add(name);renderSaved()}}
function clearView(){
 saved=null;result.hidden=true;output.value='';output.hidden=false;$('output-label').hidden=false;copy.hidden=true
 download.removeAttribute('href');nameField.value='';$('details').hidden=true;$('payload').value='';$('seed').value='';renderSaved()
}
function busy(v){fields.disabled=v;for(const tab of tabs)tab.disabled=v;cancel.hidden=!v;renderSaved()}
function selectTab(next){
 if(active||fields.disabled||mode===next)return
 drafts[mode]=source.value
 if(mode==='encrypt'&&!result.hidden&&!saved)drafts.decrypt=output.value
 mode=next;source.value=drafts[mode];file.value='';carry=null
 const chosen=tabs.find(tab=>tab.id===mode+'-tab')
 for(const tab of tabs){tab.setAttribute('aria-selected',String(tab===chosen));tab.tabIndex=tab===chosen?0:-1}
 $('panel').setAttribute('aria-labelledby',chosen.id)
 if(!saved)clearView()
 setStatus('');updateLanguage()
}
for(const [i,tab] of tabs.entries()){
 tab.addEventListener('click',()=>selectTab(i?'decrypt':'encrypt'))
 tab.addEventListener('keydown',e=>{const j={ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[e.key];if(!Number.isInteger(j)||fields.disabled)return;e.preventDefault();selectTab(j?'decrypt':'encrypt');tabs[j].focus()})
}
file.addEventListener('change',()=>{carry=null;renderInput();if(!saved)clearView();setStatus(file.files.length?'選択したファイルを使用します。':'',file.files.length?'The selected file will be used.':'')})
$('clear-file').addEventListener('click',()=>{file.value='';carry=null;renderInput();setStatus('')})
$('try-decrypt').addEventListener('click',()=>{
 if(fields.disabled||!saved||saved.operation!=='encrypt')return
 const prev=saved;const name=safeName(nameField.value);selectTab('decrypt');file.value='';source.value=''
 carry={name,size:prev.blob.size,stageName:prev.stageName,blob:prev.blob}
 if(carry.size>MAX+146)$('large-file').checked=true
 renderInput();setStatus('直前の暗号ファイルを選択しました。同じ合言葉で復号してください。','Previous encrypted file selected. Decrypt with the same passphrase.')
 $('submit').focus()
})
function finish(){active?.terminate();active=null;busy(false)}
function showError(code){
 const s=String(code||'')
 if(s==='original-pdf')setStatus('元のPDFではなく、暗号化した .mdl ファイルを選択してください。','Select the encrypted .mdl file, not the original PDF.')
 else if(s==='format'||s.includes('ヘッダー'))setStatus('S68形式の暗号ファイルではありません。 .mdl ファイルを選び直してください。','Not an S68 encrypted file. Select the .mdl file.')
 else if(s==='truncated'||s==='length'||s.includes('長さ'))setStatus('暗号ファイルの長さが不正です。保存が完了した .mdl ファイルを選択してください。','Invalid file length. Select a fully downloaded .mdl file.')
 else if(s==='storage-quota')setStatus('端末のブラウザー保存容量が不足しています。','Insufficient browser storage.')
 else if(s.includes('storage')||s==='NotReadableError')setStatus('一時保存・読み込みに失敗しました。端末の保存領域を確認してください。','Temporary storage or reading failed. Check browser storage.')
 else if(s.includes('認証')||s.includes('authentication')||s.includes('初期値')||s.includes('seed mismatch'))setStatus('復号できません。同じ合言葉・鍵方式を使い、暗号ファイルが完全か確認してください。','Decryption rejected. Check the same passphrase/key mode and the complete ciphertext.')
 else setStatus('処理を拒否しました。合言葉・鍵・暗号文・入力を確認してください。','Rejected. Check the passphrase, key, ciphertext and input.')
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(active||fields.disabled)return
 const chosen=selectedFile(),selected=chosen?(chosen.blob||chosen):null
 if(key.readOnly||!key.value){setStatus('合言葉または秘密鍵を入力してください。','Enter a passphrase or secret key.');return}
 if(raw.checked&&!/^[0-9a-fA-F]{128}$/.test(key.value)){setStatus('128桁の16進秘密鍵を入力してください。','Enter 128 hexadecimal digits.');return}
 if(selected&&selected.size>LIMIT+(mode==='decrypt'?146:0)){setStatus('ファイル上限は10 GB（暗号ファイルは+146バイト）です。','File limit: 10 GB (+146 bytes for encrypted files).');return}
 const large=!!selected&&selected.size>MAX+(mode==='decrypt'?146:0)
 if(large&&!$('large-file').checked){setStatus('32 KiBを超えるファイルには大容量実験モードを選択してください。','Enable experimental large-file mode for files above 32 KiB.');return}
 if(large&&(!navigator.storage?.getDirectory||!globalThis.crypto?.randomUUID)){showError('storage-unavailable');return}
 if(!selected&&mode==='encrypt'&&new TextEncoder().encode(source.value).length>MAX){setStatus('UTF-8で32 KiB以下の文章を入力してください。','Use at most 32 KiB of UTF-8 text.');return}
 if(!selected&&mode==='decrypt'&&(source.value.length>2*(MAX+146)+4096||!source.value.trim())){setStatus('S68の完全な暗号文を入力してください。','Enter the complete S68 ciphertext.');return}
 const current=++job,operation=mode,name=chosen?.name,useWasm=$('wasm-mode').checked
 if(!saved)clearView()
 busy(true);engine=useWasm?'loading':'JavaScript';renderEngine();setStatus('計算中…','Working…')
 try{
  if(selected&&operation==='decrypt'){const header=new Uint8Array(await selected.slice(0,16).arrayBuffer());if(job!==current)return;const err=checkHeader(header,selected.size);if(err){finish();showError(err);return}}
  const fileBytes=selected&&!large?await selected.arrayBuffer():null
  if(job!==current)return
  stage=large?'mdl68-stage-'+crypto.randomUUID():null
  active=new Worker(new URL(useWasm?'./s72/worker.mjs':large?'./mdl68-worker-stream.mjs':'./mdl68-worker-v2.mjs',import.meta.url),{type:'module'})
  active.onmessage=async({data:r})=>{
   if(job!==current)return
   if(r.engineStatus){engine=r.engine==='WASM'?'WASM':'fallback';renderEngine();return}
   if(r.progress){const labels={seed:['初期値生成','Generating initial value'],keys:['子鍵生成','Generating child keys'],auth:['認証確認','Verifying authentication'],transform:['変換','Transforming']};const label=labels[r.phase]||['計算','Calculating'];const pc=r.total?Math.floor(100*r.done/r.total):100;setStatus(label[0]+'… '+pc+'%',label[1]+'… '+pc+'%');return}
   const completedStage=stage
   active?.terminate();active=null
   if(!r.ok){stage=null;finish();void cleanupFailed(completedStage);showError(r.error);return}
   try{
    if(selected){
     let blob
     if(completedStage){const root=await navigator.storage.getDirectory();blob=await (await root.getFileHandle(completedStage)).getFile()}
     else if(r.file instanceof ArrayBuffer)blob=new Blob([r.file],{type:'application/octet-stream'})
     else if(r.file instanceof Blob)blob=r.file
     else throw Error('storage-output')
     if(job!==current)return
     const expected=operation==='encrypt'?selected.size+146:selected.size-146
     if(blob.size!==expected)throw Error('storage-output-length')
     let pdf=false
     if(operation==='decrypt')pdf=isPdfHeader(new Uint8Array(await blob.slice(0,5).arrayBuffer()))
     if(job!==current)return
     if(pdf)blob=blob.slice(0,blob.size,'application/pdf')
     const filename=outputName(name,operation,pdf)
     const url=URL.createObjectURL(blob)
     if(completedStage){stageNames.add(completedStage);stageUrls.set(completedStage,url)}
     clearView();saved={stageName:completedStage,blob,operation,url};nameField.value=filename;download.href=url
     result.hidden=false;output.hidden=true;$('output-label').hidden=true;renderSaved()
    }else{clearView();output.value=r.output;result.hidden=false;copy.hidden=false}
    stage=null;finish()
    if(operation==='encrypt'){$('payload').value=r.payload;$('seed').value=r.seed;$('details').hidden=false;setStatus('暗号化成功（'+r.size+' B → '+(r.size+146)+' B）'+(selected?'。下の保存ボタンを押してください。':''),'Encrypted ('+r.size+' B → '+(r.size+146)+' B)'+(selected?'. Use the save button below.':''))}
    else setStatus(selected?'復号・認証成功。下の保存ボタンで復元ファイルを保存してください。':'復号・認証・初期値照合に成功しました。',selected?'Decrypted and authenticated. Use the save button to save the restored file.':'Decrypted, authenticated and seed verified.')
    if(saved)download.focus();else output.focus()
   }catch(err){if(job===current){stage=null;if(completedStage)stageNames.add(completedStage);finish();showError(err.message||'storage-output')}}
  }
  active.onerror=()=>{if(job===current){const failed=stage;stage=null;finish();void cleanupFailed(failed);setStatus('計算に失敗しました。','Calculation failed.')}}
  const message={mode:operation,source:selected?'':source.value,fileBytes,key:key.value,raw:raw.checked}
  if(large)active.postMessage({mode:operation,selected,key:key.value,raw:raw.checked,stageName:stage});else active.postMessage(message,fileBytes?[fileBytes]:[])
 }catch(err){if(job===current){const failed=stage;stage=null;finish();void cleanupFailed(failed);showError(err.name==='NotReadableError'?err.name:err.message)}}
})
cancel.addEventListener('click',async()=>{job++;const aborted=stage;stage=null;finish();setStatus('中止しました。','Cancelled.');await cleanupFailed(aborted)})
$('discard-output').addEventListener('click',async()=>{
 if(fields.disabled||!stageNames.size||!confirm(t('必要なファイルの保存は完了しましたか？ 一時保存データを削除します。','Have you finished saving all needed files? Remove temporary outputs?')))return
 busy(true)
 for(const n of [...stageNames]){if(await removeStage(n)){stageNames.delete(n);const u=stageUrls.get(n);if(u)URL.revokeObjectURL(u);stageUrls.delete(n);if(carry?.stageName===n){carry=null;renderInput()}if(saved?.stageName===n)clearView()}}
 finish();setStatus(stageNames.size?'一部の一時データを削除できませんでした。':'一時保存データを削除しました。',stageNames.size?'Some temporary outputs could not be removed.':'Temporary outputs removed.')
})
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);setStatus('結果をコピーしました。','Copied.')}catch{output.focus();output.select();setStatus('端末のコピー操作を使ってください。','Use your device’s copy command.')}})
download.addEventListener('click',e=>{if(!saved){e.preventDefault();return}setStatus('保存を開始しました。端末の「ダウンロード」またはブラウザーのダウンロード履歴で確認してください。','Download requested. Check Downloads or your browser download history.')})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
