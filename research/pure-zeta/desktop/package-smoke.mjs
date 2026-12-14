// Exercise the packaged launcher, not the repository CLI, on each OS.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
const [packageArg,crossPacketArg]=process.argv.slice(2)
const bundle=resolve(packageArg),cross=resolve(crossPacketArg)
const digest=b=>createHash('sha256').update(b).digest('hex')
const manifest=(await readFile(join(bundle,'SHA256SUMS'),'utf8')).trim().split(/\r?\n/)
for(const line of manifest){
 const m=line.match(/^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/)
 assert.ok(m&&!m[2].startsWith('/')&&!m[2].split('/').includes('..'))
 assert.equal(digest(await readFile(join(bundle,m[2]))),m[1])
}
const root=await mkdtemp(join(tmpdir(),'decimal-portable-package-'))
const fixture=Uint8Array.from({length:65537},(_,i)=>(i*73+(i>>>8))&255)
const secret='public desktop regression fixture'
async function run(args,pass=secret,success=true){
 const child=spawn(process.execPath,[join(bundle,'start.mjs'),...args],{stdio:['pipe','pipe','pipe'],cwd:root})
 let stdout='',stderr=''
 child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8')
 child.stdout.on('data',s=>stdout+=s);child.stderr.on('data',s=>stderr+=s)
 child.stdin.on('error',()=>{})
 child.stdin.end(pass+'\n')
 const code=await new Promise((ok,fail)=>{child.once('error',fail);child.once('close',ok)})
 if(!success){assert.notEqual(code,0);return}
 assert.equal(code,0,stderr)
 const result=JSON.parse(stdout.trim().split(/\r?\n/).at(-1))
 assert.equal(result.backends.wasm,2);assert.equal(result.backends.js,0)
}
try{
 const src=join(root,'input file.bin'),enc=join(root,'encrypted file.pz49'),out=join(root,'restored file.bin'),fromLinux=join(root,'cross restored.bin')
 await writeFile(src,fixture)
 await run(['encrypt',src,enc,'2'])
 await run(['decrypt',enc,out,'2'])
 await run(['decrypt',cross,fromLinux,'2'])
 assert.equal(digest(await readFile(out)),digest(fixture))
 assert.equal(digest(await readFile(fromLinux)),digest(fixture))
 await run(['encrypt',src,out,'1'],secret,false)
 assert.equal(digest(await readFile(out)),digest(fixture))
 const wrong=join(root,'wrong.bin')
 await run(['decrypt',enc,wrong,'2'],'wrong',false)
 await assert.rejects(stat(wrong),{code:'ENOENT'})
 console.log('PACKAGE PASS',JSON.stringify({platform:process.platform,arch:process.arch,manifestFiles:manifest.length,bytes:fixture.length,crossPlatform:true}))
}finally{await rm(root,{recursive:true,force:true})}
