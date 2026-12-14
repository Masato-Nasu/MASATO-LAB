// Research CLI. Password is read from stdin, not command line or environment.
import {createInterface} from 'node:readline'
import {Writable} from 'node:stream'
import {readFile} from 'node:fs/promises'
import {availableParallelism} from 'node:os'
import {processFile} from './core.mjs'
async function password(){
  const tty=Boolean(process.stdin.isTTY)
  if(tty)process.stderr.write('Passphrase (hidden): ')
  const mute=new Writable({write(chunk,encoding,callback){callback()}})
  const rl=createInterface({input:process.stdin,output:mute,terminal:tty})
  try{
    for await(const line of rl)return line
    throw Error('missing-passphrase')
  }finally{rl.close();if(tty)process.stderr.write('\n')}
}
const controller=new AbortController()
const cancel=()=>controller.abort(Error('cancelled'))
process.on('SIGINT',cancel);process.on('SIGTERM',cancel)
try{
  const [mode,inputPath,outputPath,workerCount,wasmPath,...rest]=process.argv.slice(2)
  if(!['encrypt','decrypt'].includes(mode)||!inputPath||!outputPath||rest.length)throw Error('Usage: node cli.mjs encrypt|decrypt INPUT OUTPUT [workers 1-4] [local.wasm]')
  const lanes=workerCount===undefined?Math.min(2,availableParallelism()):Number(workerCount)
  const wasm=wasmPath?await readFile(wasmPath):undefined
  process.stderr.write('Experimental cipher. Do not use confidential data. Output must not exist.\n')
  const secret=await password()
  let last=0
  const r=await processFile({mode,inputPath,outputPath,password:secret,lanes,wasm,signal:controller.signal,progress(done,total){
    if(Date.now()-last>=1000||done===total){last=Date.now();process.stderr.write('Progress '+done+'/'+total+' bytes\n')}
  }})
  console.log(JSON.stringify(r))
}catch(e){console.error('Failed: '+(e?.code??e?.message??'unknown'));process.exitCode=1}
finally{process.off('SIGINT',cancel);process.off('SIGTERM',cancel)}
