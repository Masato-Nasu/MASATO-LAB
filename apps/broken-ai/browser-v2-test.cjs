const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files=new Set(['index.html','style.css','engine.js','app.js','local-llm.js','llm-worker.js','icon.png','cover.png']);
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png'};
const pageCSP="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const workerCSP="default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com; worker-src 'self' blob:; object-src 'none'; base-uri 'none'";
const server=http.createServer((req,res)=>{let name=req.url==='/'?'index.html':req.url.replace(/^\//,'').split('?')[0];if(!files.has(name)){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':MIME[path.extname(name)],'Content-Security-Policy':name==='llm-worker.js'?workerCSP:pageCSP});res.end(fs.readFileSync(path.join(__dirname,name)));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan']});
 try{
 let p=await b.newPage({viewport:{width:1280,height:900},locale:'ja-JP'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.waitForSelector('#modelSelect');assert.equal(await p.locator('#modelSelect').inputValue(),'standard');assert(await p.locator('#send').isDisabled());
 console.log('GPU feature:',await p.evaluate(async()=>{let adapter=false;try{adapter=!!(await navigator.gpu?.requestAdapter())}catch{}return {gpu:!!navigator.gpu,adapter}}));
 await p.screenshot({path:'/tmp/cni-desktop.png',fullPage:true});
 await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:'/tmp/cni-mobile.png',fullPage:true});
 await p.locator('#modelSelect').selectOption('classic');await p.locator('#prompt').fill('人工知能についてどう思いますか？');await p.locator('#send').click();await p.waitForFunction(()=>document.querySelector('#turn').textContent==='01');
 await p.reload();assert.equal(await p.locator('#turn').textContent(),'01');assert.equal(await p.locator('#modelSelect').inputValue(),'classic');await p.locator('#diagnosticToggle').click();await p.locator('#restart').click();assert.equal(await p.locator('.message.bot').count(),1);
 p.on('dialog',d=>d.accept());await p.locator('#reset').click();assert.equal(await p.locator('#turn').textContent(),'00');assert.equal(errors.length,0);
 await p.close();
 // Only mock inference worker protocol; the browser, UI, CSP, state and persistence are real.
 p=await b.newPage({viewport:{width:390,height:844},locale:'ja-JP'});await p.addInitScript(()=>{if(!navigator.gpu)Object.defineProperty(navigator,'gpu',{value:{},configurable:true})});
 await p.route('**/llm-worker.js',route=>route.fulfill({contentType:'application/javascript',body:`self.onmessage=e=>{const m=e.data,s=(type,x={})=>self.postMessage({id:m.id,type,...x});if(m.type==='load'){s('progress',{progress:.5,text:'mock model loading'});s('ready',{model:'TEST-LLM'})}if(m.type==='generate'){if(!m.request.messages[0].content.includes('故障')&&!m.request.messages[0].content.includes('Fault')){s('error',{message:'missing prompt'});return}let txt='ご質問に答えます。話題に沿った回答です。最後の理由だけが少しずれています。';s('chunk',{text:txt.slice(0,10)});s('chunk',{text:txt.slice(10)});s('done',{text:txt})}}`}));
 await p.goto(url);await p.locator('#loadModel').click();await p.waitForFunction(()=>document.querySelector('#modelStatus').textContent.includes('TEST-LLM'));
 await p.locator('#prompt').fill('人工知能の発展で人間の創造性はどう変わりますか？');await p.locator('#send').click();await p.waitForFunction(()=>document.querySelector('#turn').textContent==='01');
 assert((await p.locator('.message.bot .message-content').last().textContent()).includes('少しずれています'));assert(await p.locator('#send').isEnabled());
 await p.locator('#language').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');
 await p.locator('#modelSelect').selectOption('light');assert(await p.locator('#send').isDisabled());await p.locator('#loadModel').click();await p.waitForFunction(()=>document.querySelector('#modelStatus').textContent.includes('TEST-LLM'));
 await p.locator('#loadModel').click();assert(await p.locator('#send').isDisabled());console.log('PASS: real Chromium layout, classic generation, persistence, reset, English, mock local LLM loading/streaming/model switch/unload. No live model inference asserted.');
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
