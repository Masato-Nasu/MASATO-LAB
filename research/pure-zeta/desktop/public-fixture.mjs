import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {processFile} from './core.mjs'
const [dir,wasmPath]=process.argv.slice(2)
await mkdir(dir,{recursive:true})
const src=join(dir,'public-fixture.bin'),dst=join(dir,'public-fixture.pz49')
await writeFile(src,Uint8Array.from({length:65537},(_,i)=>(i*73+(i>>>8))&255),{flag:'wx'})
const r=await processFile({mode:'encrypt',inputPath:src,outputPath:dst,password:'public desktop regression fixture',lanes:2,wasm:await readFile(wasmPath)})
if(r.backends.wasm!==2)throw Error('WASM fixture generation failed')
