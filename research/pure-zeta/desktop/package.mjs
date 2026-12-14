// Assemble a minimal portable bundle from the reviewed source tree.
import {mkdir,copyFile,readFile,writeFile,readdir,lstat} from 'node:fs/promises'
import {resolve,dirname,join,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const [targetArg,wasmArg]=process.argv.slice(2)
if(!targetArg||!wasmArg)throw Error('Usage: node package.mjs NEW_DIRECTORY COMPILED_WASM')
const target=resolve(targetArg)
try{await lstat(target);throw Error('Destination already exists')}catch(e){if(e.code!=='ENOENT')throw e}
const wasm=await readFile(resolve(wasmArg))
if(!WebAssembly.validate(wasm))throw Error('Invalid WASM')
const files=[
 'apps/pure-zeta/recurrence.mjs','apps/pure-zeta/worker.mjs','apps/pure-zeta/worker-client.mjs','apps/pure-zeta/stream-container.mjs',
 'research/pure-zeta/wasm/wasm-generator.mjs',
 'research/pure-zeta/desktop/core.mjs','research/pure-zeta/desktop/worker.mjs','research/pure-zeta/desktop/cli.mjs'
]
await mkdir(target)
for(const p of files){
 const dest=join(target,p)
 await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,p),dest)
}
await copyFile(new URL('./portable-start.mjs',import.meta.url),join(target,'start.mjs'))
await copyFile(new URL('./PORTABLE-README.md',import.meta.url),join(target,'README.md'))
await writeFile(join(target,'full-engine.wasm'),wasm,{flag:'wx'})
await writeFile(join(target,'start-windows.cmd'),'@echo off\r\ncd /d "%~dp0"\r\nnode "%~dp0start.mjs" %*\r\nif errorlevel 1 pause\r\n')
await writeFile(join(target,'start-mac-linux.sh'),'#!/bin/sh\ncd -- "$(dirname -- "$0")" || exit 1\nexec node ./start.mjs "$@"\n',{mode:0o755})
async function walk(p){
 const out=[]
 for(const e of await readdir(p,{withFileTypes:true})){
  const child=join(p,e.name)
  if(e.isDirectory())out.push(...await walk(child));else if(e.isFile())out.push(child);else throw Error('Unexpected package entry')
 }
 return out
}
const manifest=[]
for(const p of (await walk(target)).sort()){
 const h=createHash('sha256').update(await readFile(p)).digest('hex')
 manifest.push(h+'  '+relative(target,p).replaceAll('\\','/'))
}
await writeFile(join(target,'SHA256SUMS'),manifest.join('\n')+'\n',{flag:'wx'})
console.log('PACKAGE READY',JSON.stringify({files:manifest.length,wasmBytes:wasm.length}))
