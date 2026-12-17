import {translate as t} from './language.mjs?v=x004'
import {safeName,isPdfHeader,outputName,checkHeader,sizeLabel} from './file-workflow.mjs?v=x004'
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
 $('legacy-wrap').hidden=mode!=='decrypt'||raw.checked
 if(raw.checked)$('legacy').checked=false
 const a=selectedFile(),p=$('file-info');p.hidden=!a;p.textContent=a?t('選択中：','Selected: ')+a.name+' / '+sizeLabel(a.size)+(carry?t('（直前の暗号化結果）',' (previous encrypted result)'):''):''
 $('file-label').textContent=mode==='encrypt'?t('暗号化するファイル（任意）','File to encrypt (optional)'):t('復号する暗号ファイル（.DCML）','Encrypted file to decrypt (.DCML)')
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
 $('legacy').checked=false; mode=next;source.value=drafts[mode];file.value='';carry=null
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
 renderInput();setStatus('直前の暗号ファイルを選択しました。同じ合言葉で復号してください。','Previous encrypted file selected. Decrypt with the same passphrase.')
 $('submit').focus()
})
function finish(){active?.terminate();active=null;busy(false)}
function showError(code){
 const s=String(code||'')
 if(s==='original-pdf')setStatus('元のPDFではなく、暗号化した .DCML ファイルを選択してください。','Select the encrypted .DCML file, not the original PDF.')
 else if(s==='format'||s.includes('ヘッダー'))setStatus('対応する暗号ファイルではありません。 .DCML ファイルを選び直してください。','Unsupported encrypted file. Select the .DCML file.')
 else if(s==='truncated'||s==='length'||s.includes('長さ'))setStatus('暗号ファイルの長さが不正です。保存が完了した .DCML ファイルを選択してください。','Invalid file length. Select a fully downloaded .DCML file.')
 else if(s==='storage-quota')setStatus('端末のブラウザー保存容量が不足しています。','Insufficient browser storage.')
 else if(s.includes('storage')||s==='NotReadableError')setStatus('一時保存・読み込みに失敗しました。端末の保存領域を確認してください。','Temporary storage or reading failed. Check browser storage.')
 else if(s.includes('認証')||s.includes('authentication')||s.includes('初期値')||s.includes('seed mismatch'))setStatus('復号できません。同じ合言葉・鍵方式を使い、暗号ファイルが完全か確認してください。','Decryption rejected. Check the same passphrase/key mode and the complete ciphertext.')
 else setStatus('処理を拒否しました。合言葉・鍵・暗号文・入力を確認してください。','Rejected. Check the passphrase, key, ciphertext and input.')
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(active||fields.disabled)return
 const legacy=mode==='decrypt'&&!raw.checked&&$('legacy').checked
 const modern=!legacy&&!raw.checked
 const marker='44434d4c58303034'
 const overhead=modern?154:146
 let text=source.value
 const chosen=selectedFile();let selected=chosen?(chosen.blob||chosen):null
 if(key.readOnly||!key.value){setStatus('合言葉または秘密鍵を入力してください。','Enter a passphrase or secret key.');return}
 if(raw.checked&&!/^[0-9a-fA-F]{128}$/.test(key.value)){setStatus('128桁の16進秘密鍵を入力してください。','Enter 128 hexadecimal digits.');return}
 if(selected&&selected.size>LIMIT+(mode==='decrypt'?overhead:0)){setStatus('ファイル上限は10 GB（暗号ファイルは+最大154バイト）です。','File limit: 10 GB (+up to 154 bytes for encrypted files).');return}
 const large=!!selected&&selected.size>MAX+(mode==='decrypt'?overhead:0)
 if(large&&(!navigator.storage?.getDirectory||!globalThis.crypto?.randomUUID)){showError('storage-unavailable');return}
 if(!selected&&mode==='encrypt'&&new TextEncoder().encode(source.value).length>MAX){setStatus('UTF-8で32 KiB以下の文章を入力してください。','Use at most 32 KiB of UTF-8 text.');return}
 if(!selected&&mode==='decrypt'&&(source.value.length>2*(MAX+overhead)+4096||!source.value.trim())){setStatus('完全な暗号文を入力してください。','Enter the complete ciphertext.');return}
 if(!raw.checked&&(!key.value.isWellFormed?.()&&typeof key.value.isWellFormed==='function'||new TextEncoder().encode(key.value).length>4096)){setStatus('合言葉はUTF-8で4,096バイト以内にしてください。','Use at most 4096 UTF-8 bytes.');return}
 const current=++job,operation=mode,name=chosen?.name,useWasm=true
 if(!saved)clearView()
 busy(true);engine=useWasm?'loading':'JavaScript';renderEngine();setStatus('計算中…','Working…')
 try{
  if(operation==='decrypt'){
   const id=selected?Array.from(new Uint8Array(await selected.slice(0,8).arrayBuffer()),b=>b.toString(16).padStart(2,'0')).join(''):text.replace(/\s/g,'').slice(0,16).toLowerCase()
   if(job!==current)return
   if(modern&&id==='4d444c3638000001'||!modern&&id===marker){
    finish();setStatus('鍵方式を確認してください。X004は両方のチェックを外し、旧版は「旧S68」または直接鍵を選びます。','Check the key mode. Clear both options for X004. For older data select Legacy S68 or direct key.');return
   }
   if(modern&&id===marker){
    if(selected)selected=selected.slice(8)
    else text=text.replace(/\s/g,'').slice(16)
   }else if(modern){finish();showError(id.startsWith('25504446')?'original-pdf':'format');return}
  }
  if(selected&&operation==='decrypt'){const header=new Uint8Array(await selected.slice(0,16).arrayBuffer());if(job!==current)return;const err=checkHeader(header,selected.size);if(err){finish();showError(err);return}}
  const fileBytes=selected&&!large?await selected.arrayBuffer():null
  if(job!==current)return
  stage=large?'mdl68-stage-'+crypto.randomUUID():null
  active=new Worker(new URL(legacy?'./s72/worker.mjs':'./s72/worker-x004.mjs',import.meta.url),{type:'module'})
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
     if(modern&&operation==='encrypt')blob=new Blob(['DCMLX004',blob],{type:'application/octet-stream'})
     const filename=outputName(name,operation,pdf)
     const url=URL.createObjectURL(blob)
     if(completedStage){stageNames.add(completedStage);stageUrls.set(completedStage,url)}
     clearView();saved={stageName:completedStage,blob,operation,url};nameField.value=filename;download.href=url
     result.hidden=false;output.hidden=true;$('output-label').hidden=true;renderSaved()
    }else{clearView();output.value=(modern&&operation==='encrypt'?marker:'')+r.output;result.hidden=false;copy.hidden=false}
    stage=null;finish()
    if(operation==='encrypt'){$('payload').value=r.payload;$('seed').value=r.seed;$('details').hidden=false;setStatus('暗号化成功（'+r.size+' B → '+(r.size+overhead)+' B）'+(selected?'。下の保存ボタンを押してください。':''),'Encrypted ('+r.size+' B → '+(r.size+overhead)+' B)'+(selected?'. Use the save button below.':''))}
    else setStatus(selected?'復号・認証成功。下の保存ボタンで復元ファイルを保存してください。':'復号・認証・初期値照合に成功しました。',selected?'Decrypted and authenticated. Use the save button to save the restored file.':'Decrypted, authenticated and seed verified.')
    if(saved)download.focus();else output.focus()
   }catch(err){if(job===current){stage=null;if(completedStage)stageNames.add(completedStage);finish();showError(err.message||'storage-output')}}
  }
  active.onerror=()=>{if(job===current){const failed=stage;stage=null;finish();void cleanupFailed(failed);setStatus('計算に失敗しました。','Calculation failed.')}}
  const message={mode:operation,source:selected?'':text,fileBytes,key:key.value,raw:raw.checked}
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

fields.disabled=false;document.getElementById('boot')?.remove()
