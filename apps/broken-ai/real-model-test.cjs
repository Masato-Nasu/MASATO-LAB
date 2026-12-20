/* Live smoke test — runs the unmodified inference worker against official downloads.
 * Optional CNI_MODEL_FIXTURES and CNI_RUNTIME_FIXTURE use local copies of the official
 * q4f32_1 model and runtime for network-isolated tests. A software GPU is opt-in. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files=new Set(['index.html','style.css','engine.js','app.js','local-llm.js','llm-worker.js','icon.png','cover.png']);
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.json':'application/json','.wasm':'application/wasm','.bin':'application/octet-stream','.txt':'text/plain'};
const fixtures=process.env.CNI_MODEL_FIXTURES, runtime=process.env.CNI_RUNTIME_FIXTURE;
assert.equal(Boolean(fixtures),Boolean(runtime),'Set both fixture variables, or neither.');
const pageCSP="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const workerCSP="default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src "+(fixtures?"'self'":"https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com")+"; worker-src 'self' blob:; object-src 'none'; base-uri 'none'";
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 let file;
 if(files.has(name))file=path.join(__dirname,name);
 else if(fixtures&&name==='test-runtime.js')file=runtime;
 else if(fixtures&&/^test-model\/(?:resolve\/main\/)?[\w.-]+$/.test(name))file=path.join(fixtures,path.basename(name));
 if(!file||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Content-Security-Policy':name==='llm-worker.js'?workerCSP:pageCSP,...(name==='llm-worker.js'&&fixtures?{}:{'Content-Length':fs.statSync(file).size})});
 if(name==='llm-worker.js'&&fixtures){
  const source=fs.readFileSync(file,'utf8').replace("const RUNTIME='https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';","const RUNTIME=self.location.origin+'/test-runtime.js';").replace("engine=new M.MLCEngine({initProgressCallback:","if(precision!=='q4f32_1'||size!=='0.5B')throw Error('Fixtures require 0.5B q4f32_1');\n   engine=new M.MLCEngine({appConfig:{model_list:[{...M.prebuiltAppConfig.model_list.find(x=>x.model_id===modelId),model:self.location.origin+'/test-model/',model_lib:self.location.origin+'/test-model/model.wasm'}]},initProgressCallback:");
  return res.end(source);
 }
 fs.createReadStream(file).pipe(res);
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/',args=process.env.WEBGPU_SOFTWARE==='1'?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan']:[];
 const b=await chromium.launch({headless:process.env.HEADLESS!=='0',...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args});
 try{
  const p=await b.newPage({locale:'ja-JP'});p.on('pageerror',e=>console.error('PAGE ERROR',e.message));p.on('requestfailed',r=>console.error('REQUEST FAILED',r.url().split('?')[0],r.failure()?.errorText));
  await p.goto(url);
  const gpu=await p.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return{available:!!a,f16:!!a?.features.has('shader-f16')}});
  console.log('WebGPU:',gpu,'; sources:',fixtures?'local official fixtures':'live official providers');assert(gpu.available,'No WebGPU adapter');
  await p.locator('#modelSelect').selectOption(process.env.CNI_MODEL==='standard'?'standard':'light');
  await p.locator('#loadModel').click();
  const deadline=Date.now()+Number(process.env.CNI_LOAD_TIMEOUT_MS||600000);
  let last='';
  while(Date.now()<deadline){
   const st=await p.locator('#modelStatus').textContent();
   if(st!==last){console.log(st);last=st}
   assert(!(await p.locator('#modelStatus').evaluate(e=>e.classList.contains('error'))),st);
   if(await p.locator('#send').isEnabled())break;
   await wait(1000);
  }
  assert(await p.locator('#send').isEnabled(),'MODEL LOAD TIMEOUT');
  console.log('PASS: live model loaded.');
  await p.locator('#prompt').fill(process.env.CNI_TEST_PROMPT||'こんにちは。短く一文で答えてください。');
  await p.locator('#send').click();
  const generationDeadline=Date.now()+Number(process.env.CNI_GENERATION_TIMEOUT_MS||360000);
  const reply=p.locator('.message.bot .message-content').last();let partial='';
  while(Date.now()<generationDeadline){
   const st=await p.locator('#modelStatus').textContent();
   assert(!(await p.locator('#modelStatus').evaluate(e=>e.classList.contains('error'))),st);
   const now=await reply.textContent();
   if(now!==partial){partial=now;console.log('Streaming:',partial.slice(-200))}
   if(await p.locator('#turn').textContent()==='01'){
    assert(partial.trim().length>0,'Empty model response');console.log('PASS: real generated response:',partial);return;
   }
   await wait(4000);
  }
  throw Error('GENERATION TIMEOUT; streamed '+partial.length+' characters.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
